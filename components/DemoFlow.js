import { useState, useEffect } from 'react';
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseUnits } from 'viem';

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

const contractABI = [
  "function createGroup(string memory _ensName, address[] memory _members, uint256 _autoSettleThreshold) external returns (uint256)",
  "function addExpense(uint256 groupId, uint256 amount, string memory description) external",
  "function setUserENS(string memory _ensName) external"
];

export default function DemoFlow({ currentStep, setCurrentStep, demoData, setDemoData, userAddress }) {
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Demo accounts for the presentation
  const demoAccounts = [
    { address: userAddress, ens: 'alice.eth' },
    { address: '0x8ba1f109551bD432803012645Hac136c9c1619b2', ens: 'bob.eth' },
    { address: '0x1234567890123456789012345678901234567890', ens: 'charlie.eth' }
  ];

  // Wagmi v2 contract writing
  const { writeContract, isPending, error } = useWriteContract();

  const setENS = () => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: contractABI,
      functionName: 'setUserENS',
      args: ['alice.eth'],
    }, {
      onSuccess: () => {
        setStatusMessage('✅ ENS name set successfully!');
        setTimeout(() => setCurrentStep(2), 2000);
        setIsLoading(false);
      },
      onError: (error) => {
        setStatusMessage(`❌ Error: ${error.message}`);
        setIsLoading(false);
      }
    });
  };

  const createGroup = () => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: contractABI,
      functionName: 'createGroup',
      args: [
        'dinner-gang.eth',
        demoAccounts.map(acc => acc.address),
        parseUnits('15', 6) // 15 USDC threshold
      ],
    }, {
      onSuccess: (data) => {
        setStatusMessage('✅ Group created successfully!');
        setDemoData(prev => ({
          ...prev,
          groupId: 1, // Assuming first group
          members: demoAccounts
        }));
        setTimeout(() => setCurrentStep(3), 2000);
        setIsLoading(false);
      },
      onError: (error) => {
        setStatusMessage(`❌ Error: ${error.message}`);
        setIsLoading(false);
      }
    });
  };

  const addExpense = () => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: contractABI,
      functionName: 'addExpense',
      args: [
        demoData.groupId || 1,
        parseUnits('60', 6), // 60 USDC
        'Fancy dinner at ETH Delhi'
      ],
    }, {
      onSuccess: () => {
        setStatusMessage('✅ Expense added! Agent is now monitoring...');
        setDemoData(prev => ({
          ...prev,
          expenses: [...prev.expenses, {
            amount: '60',
            description: 'Fancy dinner at ETH Delhi',
            payer: 'alice.eth'
          }]
        }));
        setTimeout(() => setCurrentStep(4), 3000);
        setIsLoading(false);
      },
      onError: (error) => {
        setStatusMessage(`❌ Error: ${error.message}`);
        setIsLoading(false);
      }
    });
  };

  const handleStepAction = async () => {
    setIsLoading(true);
    setStatusMessage('Processing...');

    switch (currentStep) {
      case 1:
        setENS();
        break;
      case 2:
        createGroup();
        break;
      case 3:
        addExpense();
        break;
      case 4:
        // Simulate agent settlement trigger
        await simulateAgentSettlement();
        break;
      default:
        setIsLoading(false);
    }
  };

  const simulateAgentSettlement = async () => {
    try {
      setStatusMessage('🤖 Agent detected high debt...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setStatusMessage('🔍 Checking settlement requirements...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Call our x402 API
      const response = await fetch(`http://localhost:3001/api/group/1/settlement/${demoAccounts[1].address}`);
      
      if (response.status === 402) {
        const paymentData = await response.json();
        setStatusMessage('💰 X402 Payment Required - Settlement triggered!');
        
        setDemoData(prev => ({
          ...prev,
          settlements: [...prev.settlements, {
            from: 'bob.eth',
            to: 'alice.eth',
            amount: '20',
            status: 'pending'
          }]
        }));
        
        setTimeout(() => setCurrentStep(5), 2000);
      } else {
        setStatusMessage('ℹ️ No settlement needed at this time');
      }
    } catch (error) {
      setStatusMessage(`❌ Settlement check failed: ${error.message}`);
    }
    
    setIsLoading(false);
  };

  const resetDemo = () => {
    setCurrentStep(1);
    setDemoData({
      groupId: null,
      members: [],
      expenses: [],
      settlements: []
    });
    setStatusMessage('');
  };

  const getStepContent = () => {
    switch (currentStep) {
      case 1:
        return {
          title: "Set Your ENS Name",
          description: "First, let's set your ENS name for human-readable payments",
          buttonText: "Set alice.eth",
          info: "This assigns 'alice.eth' to your wallet address for easy identification"
        };
      case 2:
        return {
          title: "Create Payment Group",
          description: "Create a group with ENS names for easy expense splitting",
          buttonText: "Create dinner-gang.eth",
          info: "Members: alice.eth, bob.eth, charlie.eth | Auto-settle threshold: $15"
        };
      case 3:
        return {
          title: "Add Group Expense",
          description: "Add an expense that will trigger the settlement agent",
          buttonText: "Add $60 Dinner Bill",
          info: "Split: $20 each | Bob will owe $20 (above $15 threshold)"
        };
      case 4:
        return {
          title: "Agent Detects Settlement",
          description: "Watch the agent automatically detect and trigger settlement",
          buttonText: "Trigger Agent Scan",
          info: "Agent monitors balances and triggers x402 when threshold exceeded"
        };
      case 5:
        return {
          title: "Settlement Complete!",
          description: "The agentic payment system successfully processed the settlement",
          buttonText: "Reset Demo",
          info: "X402 protocol initiated payment from bob.eth to alice.eth"
        };
      default:
        return {
          title: "Demo Complete",
          description: "Agentic group payments demonstration finished",
          buttonText: "Start Over",
          info: ""
        };
    }
  };

  const stepContent = getStepContent();

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-3xl font-bold text-gray-800">
            Live Demo
          </h2>
          <div className="text-sm text-gray-500">
            Step {currentStep} of 5
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / 5) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Current Step */}
      <div className="mb-8">
        <h3 className="text-2xl font-semibold text-gray-800 mb-3">
          {stepContent.title}
        </h3>
        <p className="text-gray-600 mb-4">
          {stepContent.description}
        </p>
        
        {stepContent.info && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-blue-800 text-sm">
              💡 {stepContent.info}
            </p>
          </div>
        )}

        <button
          onClick={currentStep === 5 ? resetDemo : handleStepAction}
          disabled={isLoading || !CONTRACT_ADDRESS}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Processing...' : stepContent.buttonText}
        </button>

        {!CONTRACT_ADDRESS && (
          <p className="text-red-500 text-sm mt-2">
            ⚠️ Contract not deployed. Run deployment first.
          </p>
        )}
      </div>

      {/* Status Message */}
      {statusMessage && (
        <div className="mb-6">
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-700">{statusMessage}</p>
          </div>
        </div>
      )}

      {/* Demo Data Display */}
      {(demoData.members.length > 0 || demoData.expenses.length > 0 || demoData.settlements.length > 0) && (
        <div className="border-t border-gray-200 pt-6">
          <h4 className="text-lg font-semibold mb-4">Demo State</h4>
          
          {/* Group Members */}
          {demoData.members.length > 0 && (
            <div className="mb-4">
              <h5 className="font-medium text-gray-800 mb-2">Group Members:</h5>
              <div className="flex flex-wrap gap-2">
                {demoData.members.map((member, i) => (
                  <span key={i} className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                    {member.ens}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Expenses */}
          {demoData.expenses.length > 0 && (
            <div className="mb-4">
              <h5 className="font-medium text-gray-800 mb-2">Expenses:</h5>
              {demoData.expenses.map((expense, i) => (
                <div key={i} className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm">
                  <strong>{expense.payer}</strong> paid ${expense.amount}: {expense.description}
                </div>
              ))}
            </div>
          )}

          {/* Settlements */}
          {demoData.settlements.length > 0 && (
            <div className="mb-4">
              <h5 className="font-medium text-gray-800 mb-2">Agent Settlements:</h5>
              {demoData.settlements.map((settlement, i) => (
                <div key={i} className="bg-blue-50 border border-blue-200 rounded p-3 text-sm">
                  <strong>{settlement.from}</strong> → <strong>{settlement.to}</strong>: ${settlement.amount}
                  <span className={`ml-2 px-2 py-1 rounded text-xs ${
                    settlement.status === 'pending' ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {settlement.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
