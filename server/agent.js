const { ethers } = require('ethers');
const { ENSManager } = require('../lib/ens');
require('dotenv').config();

class SettlementAgent {
    constructor() {
        this.provider = new ethers.JsonRpcProvider(process.env.POLYGON_AMOY_RPC);
        this.contractAddress = process.env.CONTRACT_ADDRESS;
        this.ensManager = new ENSManager();
        this.isRunning = false;
        this.monitoringInterval = null;
        this.eventListeners = [];
        
        // Contract ABI for agent operations
        this.contractABI = [
            "function getGroupBalance(uint256 groupId, address member) external view returns (int256)",
            "function getGroupMembers(uint256 groupId) external view returns (address[])",
            "function getGroupInfo(uint256 groupId) external view returns (string, address[], uint256, bool, uint256)",
            "function checkAndTriggerSettlement(uint256 groupId) external",
            "event SettlementRequired(uint256 indexed groupId, address indexed debtor, address indexed creditor, uint256 amount)",
            "event ExpenseAdded(uint256 indexed groupId, address indexed payer, uint256 amount, string description)",
            "event BalanceUpdated(uint256 indexed groupId, address indexed member, int256 newBalance)"
        ];
        
        // Initialize contract if address is available
        if (this.contractAddress) {
            this.contract = new ethers.Contract(this.contractAddress, this.contractABI, this.provider);
        }
        
        // Settings
        this.settings = {
            monitoringInterval: 30000, // 30 seconds
            settlementThreshold: ethers.parseUnits('10', 6), // 10 USDC
            maxRetries: 3,
            batchSize: 5 // Process max 5 settlements at once
        };
        
        // Statistics
        this.stats = {
            settlementsTriggered: 0,
            expensesProcessed: 0,
            lastActivity: null,
            uptime: Date.now()
        };
    }
    
    // Broadcast activity to connected clients via callback
    broadcastActivity(activity) {
        const fullActivity = {
            ...activity,
            timestamp: new Date().toISOString(),
            agentId: 'settlement-agent'
        };
        
        this.stats.lastActivity = fullActivity;
        
        // Call external broadcast function if available
        if (this.activityCallback) {
            this.activityCallback(fullActivity);
        }
        
        console.log(`🤖 [${fullActivity.timestamp}] ${activity.action}: ${activity.details}`);
    }
    
    // Set callback for broadcasting activity
    setActivityCallback(callback) {
        this.activityCallback = callback;
    }
    
    // Start the settlement monitoring agent
    async startMonitoring() {
        if (this.isRunning) {
            console.log('🤖 Settlement agent is already running');
            return;
        }
        
        if (!this.contract) {
            throw new Error('Contract not initialized. Set CONTRACT_ADDRESS environment variable.');
        }
        
        this.isRunning = true;
        console.log('🚀 Starting Settlement Agent...');
        
        this.broadcastActivity({
            action: 'Agent Started',
            details: 'Settlement monitoring agent is now active'
        });
        
        // Start listening to blockchain events
        await this.startEventListening();
        
        // Start periodic monitoring
        this.startPeriodicMonitoring();
        
        console.log(`✅ Settlement Agent active - monitoring every ${this.settings.monitoringInterval / 1000}s`);
    }
    
    // Stop the settlement monitoring
    async stopMonitoring() {
        if (!this.isRunning) {
            return;
        }
        
        this.isRunning = false;
        
        // Clear monitoring interval
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        // Remove event listeners
        this.eventListeners.forEach(listener => {
            this.contract.off(listener.event, listener.handler);
        });
        this.eventListeners = [];
        
        this.broadcastActivity({
            action: 'Agent Stopped',
            details: 'Settlement monitoring agent has been stopped'
        });
        
        console.log('🛑 Settlement Agent stopped');
    }
    
    // Start listening to smart contract events
    async startEventListening() {
        // Listen for new expenses
        const expenseHandler = async (groupId, payer, amount, description) => {
            this.stats.expensesProcessed++;
            
            const payerENS = await this.ensManager.resolveENS(payer);
            const amountUSDC = ethers.formatUnits(amount, 6);
            
            this.broadcastActivity({
                action: 'Expense Detected',
                details: `${payerENS} added $${amountUSDC} expense: "${description}"`
            });
            
            // Trigger settlement check for this group
            await this.processGroupSettlement(groupId.toString());
        };
        
        // Listen for settlement requirements
        const settlementHandler = async (groupId, debtor, creditor, amount) => {
            const debtorENS = await this.ensManager.resolveENS(debtor);
            const creditorENS = await this.ensManager.resolveENS(creditor);
            const amountUSDC = ethers.formatUnits(amount, 6);
            
            this.broadcastActivity({
                action: 'Settlement Required',
                details: `${debtorENS} owes $${amountUSDC} to ${creditorENS} - triggering x402 flow`
            });
            
            // Trigger x402 settlement flow
            await this.triggerX402Settlement(groupId.toString(), debtor, creditor, amount);
        };
        
        // Register event listeners
        this.contract.on('ExpenseAdded', expenseHandler);
        this.contract.on('SettlementRequired', settlementHandler);
        
        // Store references for cleanup
        this.eventListeners.push(
            { event: 'ExpenseAdded', handler: expenseHandler },
            { event: 'SettlementRequired', handler: settlementHandler }
        );
        
        console.log('👂 Agent listening for blockchain events');
    }
    
    // Start periodic monitoring for settlements
    startPeriodicMonitoring() {
        this.monitoringInterval = setInterval(async () => {
            try {
                await this.scanAllGroupsForSettlements();
            } catch (error) {
                console.error('🚨 Periodic monitoring error:', error);
                this.broadcastActivity({
                    action: 'Monitoring Error',
                    details: `Error during periodic scan: ${error.message}`
                });
            }
        }, this.settings.monitoringInterval);
    }
    
    // Scan all groups for potential settlements
    async scanAllGroupsForSettlements() {
        this.broadcastActivity({
            action: 'Scanning Groups',
            details: 'Checking all groups for settlement opportunities'
        });
        
        // For demo purposes, scan groups 1-10
        // In production, you'd maintain a list of active groups
        const groupIds = Array.from({ length: 10 }, (_, i) => i + 1);
        
        for (const groupId of groupIds) {
            try {
                await this.processGroupSettlement(groupId.toString());
            } catch (error) {
                // Group might not exist, continue to next
                if (!error.message.includes('Group does not exist')) {
                    console.warn(`Error processing group ${groupId}:`, error.message);
                }
            }
        }
    }
    
    // Process settlement for a specific group
    async processGroupSettlement(groupId) {
        try {
            // Get group information
            const [ensName, members, autoSettleThreshold, autoSettleEnabled] = 
                await this.contract.getGroupInfo(parseInt(groupId));
            
            if (!autoSettleEnabled) {
                return; // Skip if auto-settlement is disabled
            }
            
            // Check each member's balance
            for (const member of members) {
                const balance = await this.contract.getGroupBalance(parseInt(groupId), member);
                
                if (balance >= autoSettleThreshold) {
                    const memberENS = await this.ensManager.resolveENS(member);
                    const amountUSDC = ethers.formatUnits(balance, 6);
                    
                    this.broadcastActivity({
                        action: 'High Debt Detected',
                        details: `${memberENS} owes $${amountUSDC} in group "${ensName}"`
                    });
                    
                    // Find best creditor for settlement
                    const creditor = await this.findOptimalCreditor(groupId, members, member);
                    if (creditor) {
                        const creditorENS = await this.ensManager.resolveENS(creditor);
                        this.broadcastActivity({
                            action: 'Settlement Opportunity',
                            details: `Optimal settlement: ${memberENS} → ${creditorENS}`
                        });
                        
                        // Trigger the x402 settlement
                        await this.triggerX402Settlement(groupId, member, creditor, balance);
                    }
                }
            }
        } catch (error) {
            console.warn(`Group ${groupId} processing failed:`, error.message);
        }
    }
    
    // Find the optimal creditor for settlement
    async findOptimalCreditor(groupId, members, debtor) {
        let bestCreditor = null;
        let largestCredit = 0n;
        
        for (const member of members) {
            if (member !== debtor) {
                const balance = await this.contract.getGroupBalance(parseInt(groupId), member);
                if (balance < 0 && (-balance) > largestCredit) {
                    largestCredit = -balance;
                    bestCreditor = member;
                }
            }
        }
        
        return bestCreditor;
    }
    
    // Trigger x402 settlement flow
    async triggerX402Settlement(groupId, debtor, creditor, amount) {
        try {
            this.stats.settlementsTriggered++;
            
            const debtorENS = await this.ensManager.resolveENS(debtor);
            const creditorENS = await this.ensManager.resolveENS(creditor);
            
            this.broadcastActivity({
                action: 'Triggering X402',
                details: `Initiating payment request for ${debtorENS} → ${creditorENS}`
            });
            
            // Make request to our x402 server
            const response = await fetch(`http://localhost:3001/api/group/${groupId}/settlement/${debtor}`);
            
            if (response.status === 402) {
                const paymentInstructions = await response.json();
                
                this.broadcastActivity({
                    action: 'X402 Payment Required',
                    details: `Payment instructions generated for ${ethers.formatUnits(amount, 6)} USDC`
                });
                
                // In a real implementation, you might:
                // 1. Send push notification to debtor
                // 2. Email payment instructions
                // 3. Display in UI
                // 4. Automatically execute if pre-authorized
                
                return paymentInstructions;
            } else {
                this.broadcastActivity({
                    action: 'No Settlement Needed',
                    details: `Settlement check returned: ${response.status}`
                });
            }
        } catch (error) {
            console.error('X402 settlement error:', error);
            this.broadcastActivity({
                action: 'Settlement Error',
                details: `Failed to trigger x402 settlement: ${error.message}`
            });
        }
    }
    
    // Get agent statistics
    getStats() {
        return {
            ...this.stats,
            uptime: Date.now() - this.stats.uptime,
            isRunning: this.isRunning,
            contractAddress: this.contractAddress
        };
    }
    
    // Manual settlement trigger (for testing/demo)
    async manualSettlementTrigger(groupId) {
        this.broadcastActivity({
            action: 'Manual Trigger',
            details: `Manually checking group ${groupId} for settlements`
        });
        
        await this.processGroupSettlement(groupId);
    }
}

module.exports = SettlementAgent;

