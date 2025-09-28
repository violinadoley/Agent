import { http } from 'wagmi'
import { polygonAmoy } from 'wagmi/chains'
import { getDefaultConfig } from 'connectkit'

// Define Polygon Amoy chain configuration
const polygonAmoyChain = {
  ...polygonAmoy,
  id: 80002,
  name: 'Polygon Amoy Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'MATIC',
    symbol: 'MATIC',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc-amoy.polygon.technology/'],
    },
  },
  blockExplorers: {
    default: { 
      name: 'PolygonScan', 
      url: 'https://amoy.polygonscan.com' 
    },
  },
  testnet: true,
}

// Create config using ConnectKit's getDefaultConfig for Wagmi v2
const config = getDefaultConfig({
  // Required
  appName: 'Agentic Group Payments',
  appDescription: 'Automated group payment settlement using x402 on Polygon with ENS',
  appUrl: 'http://localhost:3000',
  appIcon: 'https://avatars.githubusercontent.com/u/37784886',
  
  // WalletConnect Project ID
  walletConnectProjectId: process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || '',
  
  // Chains
  chains: [polygonAmoyChain],
  
  // Transports (Wagmi v2 approach)
  transports: {
    [polygonAmoyChain.id]: http('https://rpc-amoy.polygon.technology/'),
  },
})

export { config }
