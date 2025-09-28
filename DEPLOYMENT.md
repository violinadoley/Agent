# Agentic Group Payments - Deployment Guide

## 🚀 Complete Deployment Instructions for ETH Delhi 2025 Hackathon

### Prerequisites

1. **Node.js** (v18 or higher)
2. **Polygon Amoy Testnet** setup
3. **MATIC tokens** for gas fees
4. **WalletConnect Project ID** (optional, but recommended)

### Step 1: Environment Setup

1. Copy the environment file:
```bash
cp env.example .env.local
```

2. Configure your `.env.local` file:
```bash
# Polygon Amoy Configuration
PRIVATE_KEY=your_private_key_here_without_0x_prefix
POLYGONSCAN_API_KEY=your_polygonscan_api_key_here

# RPC URLs
POLYGON_AMOY_RPC=https://rpc-amoy.polygon.technology/
ETHEREUM_MAINNET_RPC=https://ethereum.publicnode.com

# X402 Configuration
X402_FACILITATOR_URL=https://api.coinbase.com/x402
USDC_TOKEN_ADDRESS=0x41e94eb019c0762f9bfcf9fb1e58725bfb0e7582

# Frontend Configuration
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your_wallet_connect_project_id
NEXT_PUBLIC_POLYGON_AMOY_RPC=https://rpc-amoy.polygon.technology/

# ENS Configuration  
ENS_RESOLVER_ADDRESS=0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e
```

### Step 2: Get Polygon Amoy Testnet MATIC

1. **Add Polygon Amoy to MetaMask:**
   - Network Name: Polygon Amoy Testnet
   - RPC URL: https://rpc-amoy.polygon.technology/
   - Chain ID: 80002
   - Currency Symbol: MATIC
   - Block Explorer: https://amoy.polygonscan.com

2. **Get Testnet MATIC:**
   - Visit: https://faucet.polygon.technology/
   - Select "Polygon Amoy"
   - Enter your wallet address
   - Request tokens

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Deploy Smart Contract

1. **Compile the contract:**
```bash
npx hardhat compile
```

2. **Deploy to Polygon Amoy:**
```bash
npx hardhat run scripts/deploy.js --network polygon-amoy
```

3. **Update environment with contract address:**
```bash
# Add to .env.local
CONTRACT_ADDRESS=0x_your_deployed_contract_address
NEXT_PUBLIC_CONTRACT_ADDRESS=0x_your_deployed_contract_address
```

### Step 5: Start the Backend Services

1. **Start the X402 server with agent:**
```bash
npm run server
```

This starts:
- X402 payment server on port 3001
- WebSocket server on port 3002
- Settlement monitoring agent

### Step 6: Start the Frontend

```bash
npm run dev
```

The demo will be available at: http://localhost:3000

### Step 7: Demo Verification

1. **Check server health:**
   - Visit: http://localhost:3001/health
   - Should return: `{"status":"healthy","contract":true,"provider":true}`

2. **Verify WebSocket connection:**
   - Open browser dev tools
   - Check for "Connected to agent activity feed" in console

3. **Test the demo flow:**
   - Connect wallet to Polygon Amoy
   - Follow the 5-step demo process
   - Watch agent activity in real-time

## 🎯 Quick Demo Setup (3-Hour Hackathon Version)

For the hackathon presentation, you can use these pre-configured demo accounts:

```javascript
// Demo ENS mappings (automatically configured)
const demoAccounts = [
  { address: 'your_wallet_address', ens: 'alice.eth' },
  { address: '0x8ba1f109551bD432803012645Hac136c9c1619b2', ens: 'bob.eth' },
  { address: '0x1234567890123456789012345678901234567890', ens: 'charlie.eth' }
];
```

## 🏆 Hackathon Judging Points

### ENS Integration:
✅ Human-readable names for all payment interactions
✅ ENS resolution for group members
✅ Fallback naming system for non-ENS addresses

### X402 Protocol:
✅ Proper HTTP 402 Payment Required responses
✅ Micropayment settlement flows
✅ Automated payment instructions generation

### Polygon Integration:
✅ Smart contracts deployed on Amoy testnet
✅ Low-cost transaction processing
✅ Real-time blockchain event monitoring

### Agentic Functionality:
✅ Autonomous settlement monitoring
✅ Threshold-based payment triggers
✅ Real-time decision making without human intervention

## 🐛 Troubleshooting

### Common Issues:

1. **"Contract not initialized" error:**
   - Ensure `CONTRACT_ADDRESS` is set in environment
   - Verify contract was deployed successfully

2. **WebSocket connection failed:**
   - Check if server is running on port 3001
   - Verify no other services are using ports 3001/3002

3. **Transaction fails:**
   - Ensure you have MATIC for gas fees
   - Check you're connected to Polygon Amoy (Chain ID: 80002)

4. **ENS resolution fails:**
   - Demo uses local ENS storage for testing
   - Mainnet ENS used as fallback

### Reset Demo State:

```bash
# Stop all services
npm run stop

# Clear any cached data
rm -rf .next/cache

# Restart services
npm run server &
npm run dev
```

## 📊 Performance Metrics

The system tracks:
- Settlement agent uptime
- Number of settlements triggered
- Expenses processed
- Average response time for x402 requests

View real-time metrics at: http://localhost:3001/api/agent-activity

## 🎬 Demo Script for Judges

1. **Introduction (30 seconds):**
   "This is an agentic group payment system that combines ENS, x402, and Polygon"

2. **Step 1 - ENS Setup (30 seconds):**
   "First, we set alice.eth as our human-readable identity"

3. **Step 2 - Group Creation (45 seconds):**
   "Create dinner-gang.eth group with alice.eth, bob.eth, charlie.eth"

4. **Step 3 - Expense Addition (45 seconds):**
   "Add $60 dinner expense - automatically splits to $20 each"

5. **Step 4 - Agentic Settlement (90 seconds):**
   "Agent detects bob.eth owes $20 > $15 threshold and triggers x402 settlement"

6. **Conclusion (30 seconds):**
   "Complete automation - no human intervention needed for settlement detection and payment processing"

**Total Demo Time: 4 minutes**

