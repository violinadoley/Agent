#!/bin/bash

# 🚀 Agentic Group Payments - Quick Demo Setup
# ETH Delhi 2025 Hackathon

echo "🤖 Agentic Group Payments - ETH Delhi 2025"
echo "========================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm not found. Please install npm first."
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "⚙️ Setting up environment file..."
    cp env.example .env.local
    echo "⚠️  Please configure .env.local with your:"
    echo "   - PRIVATE_KEY (for contract deployment)"
    echo "   - NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID (optional)"
    echo ""
    echo "📝 Opening .env.local for editing..."
    if command -v code &> /dev/null; then
        code .env.local
    elif command -v nano &> /dev/null; then
        nano .env.local
    elif command -v vi &> /dev/null; then
        vi .env.local
    else
        echo "Please edit .env.local manually"
    fi
    
    echo ""
    read -p "Press Enter after configuring .env.local..."
fi

# Compile smart contracts
echo "🔨 Compiling smart contracts..."
npx hardhat compile

# Check if contract is deployed
if [ -z "$CONTRACT_ADDRESS" ] && [ ! -f contract-address.json ]; then
    echo "🚀 Deploying smart contract to Polygon Amoy..."
    echo "⚠️  Make sure you have MATIC tokens in your wallet for gas fees!"
    echo "💰 Get testnet MATIC at: https://faucet.polygon.technology/"
    echo ""
    read -p "Press Enter to deploy contract (or Ctrl+C to cancel)..."
    
    npx hardhat run scripts/deploy.js --network polygon-amoy
    
    if [ -f contract-address.json ]; then
        CONTRACT_ADDR=$(cat contract-address.json | grep -o '"address":"[^"]*' | cut -d'"' -f4)
        echo "✅ Contract deployed at: $CONTRACT_ADDR"
        echo "📝 Updating environment files..."
        echo "CONTRACT_ADDRESS=$CONTRACT_ADDR" >> .env.local
        echo "NEXT_PUBLIC_CONTRACT_ADDRESS=$CONTRACT_ADDR" >> .env.local
    else
        echo "❌ Contract deployment failed. Please check your configuration."
        exit 1
    fi
else
    echo "✅ Contract already deployed"
fi

echo ""
echo "🎯 Starting demo services..."
echo ""
echo "This will start:"
echo "  - X402 Settlement Server (port 3001)"
echo "  - WebSocket Agent Feed (port 3002)"  
echo "  - Settlement Monitoring Agent"
echo "  - Next.js Frontend (port 3000)"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down services..."
    kill $SERVER_PID $FRONTEND_PID 2>/dev/null
    exit 0
}
trap cleanup EXIT INT TERM

# Start backend server with agent
echo "🚀 Starting X402 server and settlement agent..."
npm run server &
SERVER_PID=$!

# Wait for server to start
sleep 3

# Check if server is running
if curl -s http://localhost:3001/health > /dev/null; then
    echo "✅ Backend server running on http://localhost:3001"
else
    echo "❌ Backend server failed to start"
    exit 1
fi

# Start frontend
echo "🎨 Starting frontend..."
npm run dev &
FRONTEND_PID=$!

# Wait for frontend to start
sleep 5

echo ""
echo "🎉 Demo is ready!"
echo ""
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:3001"
echo "🏥 Health Check: http://localhost:3001/health"
echo "📊 Agent Activity: http://localhost:3001/api/agent-activity"
echo ""
echo "🎬 Demo Instructions:"
echo "1. Open http://localhost:3000 in your browser"
echo "2. Connect your wallet (make sure you're on Polygon Amoy)"
echo "3. Follow the 5-step demo process:"
echo "   - Set ENS name (alice.eth)"
echo "   - Create group (dinner-gang.eth)"  
echo "   - Add expense ($60 dinner)"
echo "   - Watch agent detect settlement"
echo "   - See x402 payment triggered"
echo ""
echo "⏱️  Total demo time: ~4 minutes"
echo "🏆 Perfect for hackathon judging!"
echo ""
echo "Press Ctrl+C to stop all services"

# Keep script running
wait

