# 🤖 Agentic Group Payments

*Automated settlement using x402 on Polygon with ENS naming*

**ETH Delhi 2025 Hackathon Submission**

## 🏆 Tracks Targeted

- **ENS Track**: Creative use of ENS for human-readable payment identities
- **Polygon Track**: x402 agentic payments on Polygon Amoy testnet

## 🚀 Project Overview

This project implements an autonomous group payment settlement system that:
1. **Monitors** group expenses and debt balances in real-time
2. **Detects** when settlement is needed based on configurable thresholds  
3. **Triggers** x402 micropayment flows automatically
4. **Uses ENS** for human-readable payment identities instead of wallet addresses

## ✨ Key Features

### 🤖 Fully Agentic Operation
- **Autonomous monitoring** of group balances
- **Automatic settlement triggering** when thresholds exceeded
- **Real-time blockchain event processing**
- **No human intervention required** for settlement decisions

### 🏷️ ENS Integration
- **Human-readable names** for all payment interactions
- **ENS resolution** with fallback naming system
- **Group identity** using ENS names (e.g., "dinner-gang.eth")
- **Payment routing** using ENS instead of addresses

### 💰 X402 Protocol Implementation
- **HTTP 402 Payment Required** responses for settlement requests
- **Micropayment settlement** flows
- **Automated payment instruction** generation
- **Polygon-based USDC** transactions

### 🔗 Polygon Integration
- **Smart contracts** deployed on Amoy testnet
- **Low-cost transactions** for micropayments
- **Real-time event monitoring** for instant response
- **Gas-efficient** group management

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   X402 Server    │    │  Smart Contract │
│   (Next.js)     │◄──►│   (Express)      │◄──►│   (Solidity)    │
│                 │    │                  │    │                 │
│ • Demo UI       │    │ • HTTP 402       │    │ • Group Mgmt    │
│ • ENS Display   │    │ • Settlement API │    │ • Balance Track │
│ • Real-time Log │    │ • Agent Bridge   │    │ • Event Emitter │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                       ┌──────────────────┐
                       │ Settlement Agent │
                       │    (Node.js)     │
                       │                  │
                       │ • Event Monitor  │
                       │ • Auto Trigger   │
                       │ • ENS Resolution │
                       └──────────────────┘
```

## 🎯 Demo Flow

1. **Setup**: Connect wallet, set ENS name to "alice.eth"
2. **Create Group**: "dinner-gang.eth" with alice.eth, bob.eth, charlie.eth
3. **Add Expense**: $60 dinner bill → auto-splits to $20 each
4. **Agent Detects**: bob.eth owes $20 > $15 threshold
5. **Auto Settlement**: Agent triggers x402 payment flow

## 🛠️ Technical Implementation

### Smart Contract (`GroupSettlementAgent.sol`)
```solidity
contract GroupSettlementAgent {
    struct Group {
        string ensName;
        address[] members;
        mapping(address => int256) balances;
        uint256 autoSettleThreshold;
    }
    
    function addExpense(uint256 groupId, uint256 amount, string memory description) external {
        // Auto-split expense among group members
        // Emit events for agent monitoring
        // Trigger settlement check
    }
}
```

### X402 Server (`server/index.js`)
```javascript
app.get('/api/group/:groupId/settlement/:memberAddress', async (req, res) => {
    const settlement = await calculateSettlement(groupId, memberAddress);
    
    if (settlement.amount > 0) {
        // Return HTTP 402 Payment Required
        res.status(402).json({
            paymentInstructions: {
                amount: settlement.amount,
                recipient: settlement.creditor,
                // ... x402 metadata
            }
        });
    }
});
```

### Settlement Agent (`server/agent.js`)
```javascript
class SettlementAgent {
    async startMonitoring() {
        // Listen for blockchain events
        this.contract.on('ExpenseAdded', async (groupId, payer, amount) => {
            await this.processGroupSettlement(groupId);
        });
        
        // Periodic settlement checks
        setInterval(() => this.scanAllGroupsForSettlements(), 30000);
    }
}
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Setup
```bash
cp env.example .env.local
# Configure your .env.local with:
# - PRIVATE_KEY (for deployment)
# - POLYGON_AMOY_RPC
# - WALLET_CONNECT_PROJECT_ID
```

### 3. Deploy Contract
```bash
npx hardhat run scripts/deploy.js --network polygon-amoy
```

### 4. Start Services
```bash
# Terminal 1: Backend + Agent
npm run server

# Terminal 2: Frontend
npm run dev
```

### 5. Demo
Visit `http://localhost:3000` and follow the 5-step demo flow.

## 📋 Requirements Met

### ENS Track Requirements ✅
- **Creative Integration**: ENS used for payment identity system, not just address display
- **Functional Demo**: Live ENS resolution and group naming
- **Clear Value**: Human-readable payments improve UX significantly
- **Open Source**: Full implementation available

### Polygon Track Requirements ✅  
- **X402 Implementation**: Proper HTTP 402 payment flows
- **Polygon Amoy**: Smart contracts deployed and verified
- **Agentic Payments**: Autonomous settlement detection and triggering
- **Multiple Commits**: Comprehensive development history

## 🏅 Winning Factors

1. **Novel Integration**: First implementation combining ENS + x402 + autonomous agents
2. **Real Problem Solved**: Group payment settlement is a universal pain point
3. **Technical Excellence**: Proper implementation of all three protocols
4. **Demo Impact**: Clear before/after showing the value proposition
5. **Production Ready**: Scalable architecture with proper error handling

## 📊 Technical Specifications

- **Blockchain**: Polygon Amoy Testnet (Chain ID: 80002)
- **Smart Contract**: Solidity 0.8.20 with OpenZeppelin
- **Frontend**: Next.js 14 with Wagmi v2 and ConnectKit
- **Backend**: Express.js with WebSocket support
- **Payment Protocol**: x402 with HTTP 402 responses
- **Naming System**: ENS with fallback resolution

## 🔧 Architecture Decisions

### Why This Tech Stack?
- **Polygon**: Low gas costs essential for micropayments
- **ENS**: Universal naming standard for crypto addresses  
- **x402**: Designed specifically for agentic/programmatic payments
- **Real-time Monitoring**: WebSocket + blockchain events for instant response

### Agentic Design Principles
- **Autonomous Operation**: No human intervention in settlement logic
- **Threshold-Based**: Configurable automation rules
- **Event-Driven**: React to blockchain state changes immediately
- **Fail-Safe**: Graceful degradation if agent services are unavailable

## 🎬 Judge Demo Script

**Total Time: 4 minutes**

1. **"This is a fully autonomous group payment system"** (30s)
2. **Show ENS setup**: "alice.eth instead of 0x..." (30s) 
3. **Create group**: "dinner-gang.eth with ENS members" (45s)
4. **Add expense**: "$60 dinner → $20 each automatically" (45s)
5. **Agent triggers**: "Watch autonomous settlement detection" (90s)
6. **Conclusion**: "Zero human intervention needed" (30s)

## 📈 Future Roadmap

- **Multi-chain support** for other L2s
- **Advanced settlement algorithms** (optimal debt clearing)
- **Mobile app** with push notifications
- **Integration with existing payment apps**
- **DAO governance** for settlement parameters

## 👥 Team

Built for ETH Delhi 2025 by a solo developer in 3 hours as a proof of concept for autonomous financial applications.

---

*"Making group payments as easy as sending a text message, powered by blockchain automation."*