import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { ConnectKitButton } from 'connectkit';
import AgentDashboard from '../components/AgentDashboard';
import GroupManager from '../components/GroupManager';
import DemoFlow from '../components/DemoFlow';

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

const contractABI = [
  "function createGroup(string memory _ensName, address[] memory _members, uint256 _autoSettleThreshold) external returns (uint256)",
  "function addExpense(uint256 groupId, uint256 amount, string memory description) external",
  "function getGroupInfo(uint256 groupId) external view returns (string, address[], uint256, bool, uint256)",
  "function getGroupBalance(uint256 groupId, address member) external view returns (int256)",
  "function setUserENS(string memory _ensName) external",
  "function getUserENS(address user) external view returns (string)",
  "event GroupCreated(uint256 indexed groupId, string ensName, address[] members)",
  "event ExpenseAdded(uint256 indexed groupId, address indexed payer, uint256 amount, string description)",
  "event SettlementRequired(uint256 indexed groupId, address indexed debtor, address indexed creditor, uint256 amount)"
];

export default function Home() {
  const { address, isConnected } = useAccount();
  const [currentStep, setCurrentStep] = useState(1);
  const [demoData, setDemoData] = useState({
    groupId: null,
    members: [],
    expenses: [],
    settlements: []
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            🤖 Agentic Group Payments
          </h1>
          <p className="text-xl text-gray-600 mb-6">
            Automated settlement using x402 on Polygon with ENS naming
          </p>
          <div className="flex justify-center">
            <ConnectKitButton />
          </div>
        </header>

        {/* Main Content */}
        {isConnected ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Demo Flow */}
            <div className="lg:col-span-2">
              <DemoFlow 
                currentStep={currentStep}
                setCurrentStep={setCurrentStep}
                demoData={demoData}
                setDemoData={setDemoData}
                userAddress={address}
              />
            </div>

            {/* Agent Dashboard */}
            <div className="lg:col-span-1">
              <AgentDashboard />
            </div>
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="bg-white rounded-xl shadow-lg p-8 max-w-md mx-auto">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Connect Your Wallet
              </h2>
              <p className="text-gray-600 mb-6">
                Connect to Polygon Amoy testnet to start the demo
              </p>
              <ConnectKitButton />
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="text-center mt-16 pt-8 border-t border-gray-200">
          <div className="flex justify-center space-x-8 text-sm text-gray-500">
            <div>
              <strong>ENS Integration:</strong> Human-readable names
            </div>
            <div>
              <strong>X402 Protocol:</strong> Micropayment settlements
            </div>
            <div>
              <strong>Polygon Amoy:</strong> Low-cost transactions
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
