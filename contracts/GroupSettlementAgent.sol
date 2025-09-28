// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract GroupSettlementAgent {
    struct Group {
        string ensName;
        address[] members;
        mapping(address => int256) balances; // positive = owes, negative = is owed
        uint256 autoSettleThreshold; // in wei (USDC has 6 decimals)
        bool autoSettleEnabled;
        uint256 totalExpenses;
        bool exists;
    }
    
    struct Expense {
        uint256 groupId;
        address payer;
        uint256 amount;
        string description;
        uint256 timestamp;
    }
    
    mapping(uint256 => Group) public groups;
    mapping(address => string) public userENSNames;
    mapping(uint256 => Expense[]) public groupExpenses;
    
    uint256 public nextGroupId = 1;
    
    event GroupCreated(uint256 indexed groupId, string ensName, address[] members);
    event ExpenseAdded(uint256 indexed groupId, address indexed payer, uint256 amount, string description);
    event SettlementRequired(uint256 indexed groupId, address indexed debtor, address indexed creditor, uint256 amount);
    event BalanceUpdated(uint256 indexed groupId, address indexed member, int256 newBalance);
    event UserENSSet(address indexed user, string ensName);
    
    modifier groupExists(uint256 groupId) {
        require(groups[groupId].exists, "Group does not exist");
        _;
    }
    
    modifier onlyGroupMember(uint256 groupId) {
        require(isGroupMember(groupId, msg.sender), "Not a group member");
        _;
    }
    
    function createGroup(
        string memory _ensName,
        address[] memory _members,
        uint256 _autoSettleThreshold
    ) external returns (uint256) {
        require(_members.length > 1, "Group must have at least 2 members");
        require(_autoSettleThreshold > 0, "Auto settle threshold must be positive");
        
        uint256 groupId = nextGroupId++;
        Group storage newGroup = groups[groupId];
        
        newGroup.ensName = _ensName;
        newGroup.members = _members;
        newGroup.autoSettleThreshold = _autoSettleThreshold;
        newGroup.autoSettleEnabled = true;
        newGroup.totalExpenses = 0;
        newGroup.exists = true;
        
        // Initialize all balances to 0
        for (uint i = 0; i < _members.length; i++) {
            newGroup.balances[_members[i]] = 0;
        }
        
        emit GroupCreated(groupId, _ensName, _members);
        return groupId;
    }
    
    function setUserENS(string memory _ensName) external {
        userENSNames[msg.sender] = _ensName;
        emit UserENSSet(msg.sender, _ensName);
    }
    
    function addExpense(
        uint256 groupId,
        uint256 amount,
        string memory description
    ) external groupExists(groupId) onlyGroupMember(groupId) {
        require(amount > 0, "Amount must be positive");
        
        Group storage group = groups[groupId];
        uint256 splitAmount = amount / group.members.length;
        uint256 remainder = amount % group.members.length;
        
        // Record the expense
        groupExpenses[groupId].push(Expense({
            groupId: groupId,
            payer: msg.sender,
            amount: amount,
            description: description,
            timestamp: block.timestamp
        }));
        
        // Update balances: everyone owes their split, payer gets credited
        for (uint i = 0; i < group.members.length; i++) {
            address member = group.members[i];
            if (member != msg.sender) {
                // Member owes their split
                group.balances[member] += int256(splitAmount);
                emit BalanceUpdated(groupId, member, group.balances[member]);
            }
        }
        
        // Payer gets credited for the full amount minus their own split
        group.balances[msg.sender] -= int256(amount - splitAmount - remainder);
        emit BalanceUpdated(groupId, msg.sender, group.balances[msg.sender]);
        
        group.totalExpenses += amount;
        
        emit ExpenseAdded(groupId, msg.sender, amount, description);
        
        // Check if auto-settlement is needed
        if (group.autoSettleEnabled) {
            checkAndTriggerSettlement(groupId);
        }
    }
    
    function checkAndTriggerSettlement(uint256 groupId) public groupExists(groupId) {
        Group storage group = groups[groupId];
        
        for (uint i = 0; i < group.members.length; i++) {
            address debtor = group.members[i];
            int256 balance = group.balances[debtor];
            
            if (balance >= int256(group.autoSettleThreshold)) {
                // Find the member who is owed the most money
                address creditor = findLargestCreditor(groupId);
                if (creditor != address(0) && creditor != debtor) {
                    emit SettlementRequired(groupId, debtor, creditor, uint256(balance));
                }
            }
        }
    }
    
    function findLargestCreditor(uint256 groupId) internal view returns (address) {
        Group storage group = groups[groupId];
        address largestCreditor = address(0);
        int256 largestCredit = 0;
        
        for (uint i = 0; i < group.members.length; i++) {
            address member = group.members[i];
            int256 balance = group.balances[member];
            
            if (balance < largestCredit) {
                largestCredit = balance;
                largestCreditor = member;
            }
        }
        
        return largestCreditor;
    }
    
    function settleDebt(
        uint256 groupId,
        address debtor,
        address creditor,
        uint256 amount
    ) external groupExists(groupId) {
        require(isGroupMember(groupId, debtor), "Debtor not in group");
        require(isGroupMember(groupId, creditor), "Creditor not in group");
        require(amount > 0, "Amount must be positive");
        
        Group storage group = groups[groupId];
        
        // Verify debtor owes at least this amount
        require(group.balances[debtor] >= int256(amount), "Insufficient debt");
        
        // Verify creditor is owed at least this amount
        require(group.balances[creditor] <= -int256(amount), "Creditor not owed enough");
        
        // Update balances
        group.balances[debtor] -= int256(amount);
        group.balances[creditor] += int256(amount);
        
        emit BalanceUpdated(groupId, debtor, group.balances[debtor]);
        emit BalanceUpdated(groupId, creditor, group.balances[creditor]);
    }
    
    function isGroupMember(uint256 groupId, address user) public view returns (bool) {
        Group storage group = groups[groupId];
        for (uint i = 0; i < group.members.length; i++) {
            if (group.members[i] == user) {
                return true;
            }
        }
        return false;
    }
    
    function getGroupBalance(uint256 groupId, address member) external view returns (int256) {
        return groups[groupId].balances[member];
    }
    
    function getGroupMembers(uint256 groupId) external view returns (address[] memory) {
        return groups[groupId].members;
    }
    
    function getGroupInfo(uint256 groupId) external view returns (
        string memory ensName,
        address[] memory members,
        uint256 autoSettleThreshold,
        bool autoSettleEnabled,
        uint256 totalExpenses
    ) {
        Group storage group = groups[groupId];
        return (
            group.ensName,
            group.members,
            group.autoSettleThreshold,
            group.autoSettleEnabled,
            group.totalExpenses
        );
    }
    
    function getGroupExpenses(uint256 groupId) external view returns (Expense[] memory) {
        return groupExpenses[groupId];
    }
    
    function getUserENS(address user) external view returns (string memory) {
        return userENSNames[user];
    }
}

