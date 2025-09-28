const express = require('express');
const cors = require('cors');
const { ethers } = require('ethers');
const WebSocket = require('ws');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage for demo (replace with database in production)
const pendingSettlements = new Map();
const groupData = new Map();
const agentActivityLog = [];

// WebSocket server for real-time agent activity
const wss = new WebSocket.Server({ port: 3002 });

// Broadcast to all connected clients
function broadcastAgentActivity(activity) {
    agentActivityLog.push({
        ...activity,
        timestamp: new Date().toISOString()
    });
    
    const message = JSON.stringify(activity);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
    
    console.log('🤖 Agent Activity:', activity.action, activity.details);
}

// Initialize blockchain connection
const provider = new ethers.JsonRpcProvider(process.env.POLYGON_AMOY_RPC);
const contractAddress = process.env.CONTRACT_ADDRESS;

// Contract ABI (minimal for demo)
const contractABI = [
    "function getGroupBalance(uint256 groupId, address member) external view returns (int256)",
    "function getGroupMembers(uint256 groupId) external view returns (address[])",
    "function getGroupInfo(uint256 groupId) external view returns (string, address[], uint256, bool, uint256)",
    "function getUserENS(address user) external view returns (string)",
    "function settleDebt(uint256 groupId, address debtor, address creditor, uint256 amount) external",
    "event SettlementRequired(uint256 indexed groupId, address indexed debtor, address indexed creditor, uint256 amount)"
];

let contract;
if (contractAddress) {
    contract = new ethers.Contract(contractAddress, contractABI, provider);
}

// Generate unique payment ID
function generatePaymentId() {
    return 'pay_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
}

// ENS resolution helper
async function resolveENS(address) {
    try {
        // First try to get from contract storage
        if (contract) {
            const ensName = await contract.getUserENS(address);
            if (ensName && ensName.length > 0) {
                return ensName;
            }
        }
        
        // Fallback to mainnet ENS
        const mainnetProvider = new ethers.JsonRpcProvider(process.env.ETHEREUM_MAINNET_RPC);
        const resolved = await mainnetProvider.lookupAddress(address);
        return resolved || `user-${address.slice(0, 6)}.eth`;
    } catch (error) {
        console.warn('ENS resolution failed:', error.message);
        return `user-${address.slice(0, 6)}.eth`;
    }
}

// Calculate optimal settlement for a group member
async function calculateSettlement(groupId, memberAddress) {
    if (!contract) {
        throw new Error('Contract not initialized');
    }
    
    try {
        const balance = await contract.getGroupBalance(groupId, memberAddress);
        const members = await contract.getGroupMembers(groupId);
        
        // If member owes money (positive balance)
        if (balance > 0) {
            // Find the member who is owed the most
            let largestCreditor = null;
            let largestCredit = 0n;
            
            for (const member of members) {
                if (member !== memberAddress) {
                    const memberBalance = await contract.getGroupBalance(groupId, member);
                    if (memberBalance < largestCredit) {
                        largestCredit = memberBalance;
                        largestCreditor = member;
                    }
                }
            }
            
            if (largestCreditor && largestCredit < 0) {
                const settlementAmount = balance < (-largestCredit) ? balance : (-largestCredit);
                
                return {
                    amount: settlementAmount,
                    creditor: largestCreditor,
                    creditorENS: await resolveENS(largestCreditor),
                    debtorENS: await resolveENS(memberAddress)
                };
            }
        }
        
        return { amount: 0n };
    } catch (error) {
        console.error('Settlement calculation error:', error);
        throw error;
    }
}

// Core x402 endpoint - returns 402 Payment Required when settlement is needed
app.get('/api/group/:groupId/settlement/:memberAddress', async (req, res) => {
    try {
        const { groupId, memberAddress } = req.params;
        
        broadcastAgentActivity({
            action: 'Checking Settlement',
            details: `Scanning group ${groupId} for member ${memberAddress.slice(0, 6)}...`
        });
        
        const settlement = await calculateSettlement(parseInt(groupId), memberAddress);
        
        if (settlement.amount > 0) {
            const paymentId = generatePaymentId();
            
            // Store pending settlement
            pendingSettlements.set(paymentId, {
                groupId: parseInt(groupId),
                debtor: memberAddress,
                creditor: settlement.creditor,
                amount: settlement.amount.toString(),
                debtorENS: settlement.debtorENS,
                creditorENS: settlement.creditorENS,
                timestamp: Date.now()
            });
            
            broadcastAgentActivity({
                action: 'Settlement Required',
                details: `${settlement.debtorENS} owes ${ethers.formatUnits(settlement.amount, 6)} USDC to ${settlement.creditorENS}`
            });
            
            // Return 402 Payment Required - the x402 standard
            res.status(402).json({
                paymentId: paymentId,
                message: 'Payment required to settle group debt',
                paymentInstructions: {
                    facilitator: process.env.X402_FACILITATOR_URL,
                    amount: ethers.formatUnits(settlement.amount, 6), // Convert from wei to USDC
                    currency: 'USDC',
                    recipient: settlement.creditor,
                    recipientENS: settlement.creditorENS,
                    tokenAddress: process.env.USDC_TOKEN_ADDRESS,
                    chainId: 80002, // Polygon Amoy
                    metadata: {
                        groupId: groupId,
                        purpose: 'Group debt settlement',
                        debtorENS: settlement.debtorENS,
                        creditorENS: settlement.creditorENS,
                        agentAction: 'auto-settlement'
                    }
                }
            });
        } else {
            res.json({ 
                message: 'No settlement required',
                balance: '0'
            });
        }
    } catch (error) {
        console.error('Settlement check error:', error);
        res.status(500).json({ error: 'Failed to check settlement requirements' });
    }
});

// X402 payment verification endpoint
app.post('/api/verify-payment/:paymentId', async (req, res) => {
    try {
        const { paymentId } = req.params;
        const { transactionHash, paymentProof } = req.body;
        
        const settlement = pendingSettlements.get(paymentId);
        if (!settlement) {
            return res.status(404).json({ error: 'Payment not found' });
        }
        
        broadcastAgentActivity({
            action: 'Verifying Payment',
            details: `Checking transaction ${transactionHash?.slice(0, 10)}...`
        });
        
        // Verify transaction on blockchain
        if (transactionHash) {
            try {
                const receipt = await provider.getTransactionReceipt(transactionHash);
                if (receipt && receipt.status === 1) {
                    // Update smart contract with settlement
                    broadcastAgentActivity({
                        action: 'Settlement Confirmed',
                        details: `${settlement.debtorENS} → ${settlement.creditorENS} payment verified on-chain`
                    });
                    
                    pendingSettlements.delete(paymentId);
                    
                    res.json({
                        status: 'confirmed',
                        message: `Settlement between ${settlement.debtorENS} and ${settlement.creditorENS} confirmed`,
                        transactionHash: transactionHash
                    });
                } else {
                    res.status(400).json({ error: 'Transaction failed or not found' });
                }
            } catch (error) {
                console.error('Transaction verification error:', error);
                res.status(400).json({ error: 'Failed to verify transaction' });
            }
        } else {
            res.status(400).json({ error: 'Transaction hash required' });
        }
    } catch (error) {
        console.error('Payment verification error:', error);
        res.status(500).json({ error: 'Payment verification failed' });
    }
});

// Get group information
app.get('/api/group/:groupId', async (req, res) => {
    try {
        const { groupId } = req.params;
        
        if (!contract) {
            return res.status(500).json({ error: 'Contract not initialized' });
        }
        
        const [ensName, members, autoSettleThreshold, autoSettleEnabled, totalExpenses] = 
            await contract.getGroupInfo(parseInt(groupId));
        
        // Get balances for all members
        const memberBalances = {};
        for (const member of members) {
            const balance = await contract.getGroupBalance(parseInt(groupId), member);
            const ensName = await resolveENS(member);
            memberBalances[member] = {
                balance: balance.toString(),
                ensName: ensName
            };
        }
        
        res.json({
            groupId: parseInt(groupId),
            ensName,
            members,
            memberBalances,
            autoSettleThreshold: autoSettleThreshold.toString(),
            autoSettleEnabled,
            totalExpenses: totalExpenses.toString()
        });
    } catch (error) {
        console.error('Get group error:', error);
        res.status(500).json({ error: 'Failed to get group information' });
    }
});

// Get pending settlements
app.get('/api/pending-settlements', (req, res) => {
    const settlements = Array.from(pendingSettlements.entries()).map(([id, data]) => ({
        id,
        ...data
    }));
    res.json(settlements);
});

// Get agent activity log
app.get('/api/agent-activity', (req, res) => {
    res.json(agentActivityLog.slice(-50)); // Return last 50 activities
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy',
        contract: !!contract,
        provider: !!provider,
        timestamp: new Date().toISOString()
    });
});

// WebSocket connection handler
wss.on('connection', (ws) => {
    console.log('🔌 Agent activity client connected');
    
    // Send recent activity to new client
    ws.send(JSON.stringify({
        action: 'Agent Connected',
        details: 'Settlement monitoring active',
        timestamp: new Date().toISOString()
    }));
    
    ws.on('close', () => {
        console.log('🔌 Agent activity client disconnected');
    });
});

// Start server
app.listen(port, () => {
    console.log(`🚀 X402 Settlement Server running on port ${port}`);
    console.log(`🔌 WebSocket server running on port 3002`);
    console.log(`🏥 Health check: http://localhost:${port}/health`);
    
    if (contract) {
        console.log(`📝 Contract connected: ${contractAddress}`);
    } else {
        console.log('⚠️  Contract not initialized - set CONTRACT_ADDRESS in environment');
    }
    
    broadcastAgentActivity({
        action: 'Server Started',
        details: 'X402 settlement agent is now monitoring for payment requirements'
    });
});

module.exports = app;

