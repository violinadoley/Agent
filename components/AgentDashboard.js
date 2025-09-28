import { useState, useEffect } from 'react';

export default function AgentDashboard() {
  const [agentActivity, setAgentActivity] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [agentStats, setAgentStats] = useState({
    settlementsTriggered: 0,
    expensesProcessed: 0,
    uptime: 0,
    isRunning: false
  });

  useEffect(() => {
    // Connect to WebSocket for real-time agent activity
    let ws;
    
    const connectWebSocket = () => {
      try {
        ws = new WebSocket('ws://localhost:3002');
        
        ws.onopen = () => {
          console.log('🔌 Connected to agent activity feed');
          setIsConnected(true);
          addActivity({
            action: 'Dashboard Connected',
            details: 'Real-time monitoring active',
            timestamp: new Date().toISOString()
          });
        };
        
        ws.onmessage = (event) => {
          const activity = JSON.parse(event.data);
          addActivity(activity);
        };
        
        ws.onclose = () => {
          console.log('🔌 Disconnected from agent activity feed');
          setIsConnected(false);
          // Attempt to reconnect after 3 seconds
          setTimeout(connectWebSocket, 3000);
        };
        
        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setIsConnected(false);
        };
      } catch (error) {
        console.error('Failed to connect to agent feed:', error);
        setIsConnected(false);
      }
    };

    connectWebSocket();

    // Fetch agent stats periodically
    const statsInterval = setInterval(fetchAgentStats, 5000);

    return () => {
      if (ws) {
        ws.close();
      }
      clearInterval(statsInterval);
    };
  }, []);

  const addActivity = (activity) => {
    setAgentActivity(prev => {
      const newActivity = [{
        ...activity,
        id: Date.now() + Math.random(),
        timestamp: activity.timestamp || new Date().toISOString()
      }, ...prev.slice(0, 19)]; // Keep only latest 20 activities
      return newActivity;
    });
  };

  const fetchAgentStats = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/agent-activity');
      if (response.ok) {
        const activities = await response.json();
        // Update stats based on recent activities
        const settlementsTriggered = activities.filter(a => 
          a.action === 'Settlement Required' || a.action === 'X402 Payment Required'
        ).length;
        const expensesProcessed = activities.filter(a => 
          a.action === 'Expense Detected'
        ).length;
        
        setAgentStats(prev => ({
          ...prev,
          settlementsTriggered,
          expensesProcessed,
          isRunning: true
        }));
      }
    } catch (error) {
      console.warn('Failed to fetch agent stats:', error);
    }
  };

  const getActivityIcon = (action) => {
    switch (action) {
      case 'Agent Started':
      case 'Server Started':
        return '🚀';
      case 'Expense Detected':
        return '💰';
      case 'Settlement Required':
      case 'X402 Payment Required':
        return '⚡';
      case 'High Debt Detected':
        return '⚠️';
      case 'Settlement Opportunity':
        return '🎯';
      case 'Scanning Groups':
        return '🔍';
      case 'Settlement Confirmed':
        return '✅';
      case 'Agent Connected':
      case 'Dashboard Connected':
        return '🔌';
      case 'Checking Settlement':
        return '🤖';
      case 'Triggering X402':
        return '📡';
      default:
        return '📝';
    }
  };

  const getActivityColor = (action) => {
    switch (action) {
      case 'Settlement Required':
      case 'X402 Payment Required':
      case 'High Debt Detected':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'Settlement Confirmed':
      case 'Agent Started':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'Expense Detected':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'Settlement Opportunity':
        return 'text-purple-600 bg-purple-50 border-purple-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const clearActivity = () => {
    setAgentActivity([]);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold text-gray-800">
          🤖 Settlement Agent
        </h3>
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
          <span className="text-sm text-gray-500">
            {isConnected ? 'Live' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Agent Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-600">
            {agentStats.settlementsTriggered}
          </div>
          <div className="text-sm text-blue-800">
            Settlements Triggered
          </div>
        </div>
        <div className="bg-green-50 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-600">
            {agentStats.expensesProcessed}
          </div>
          <div className="text-sm text-green-800">
            Expenses Processed
          </div>
        </div>
      </div>

      {/* Status */}
      <div className="mb-4">
        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
          agentStats.isRunning 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {agentStats.isRunning ? '🟢 Agent Active' : '🔴 Agent Inactive'}
        </div>
      </div>

      {/* Activity Log */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-lg font-semibold text-gray-800">Activity Log</h4>
          <button
            onClick={clearActivity}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            Clear
          </button>
        </div>
        
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {agentActivity.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">🤖</div>
              <p>Waiting for agent activity...</p>
              {!isConnected && (
                <p className="text-sm mt-2">
                  Make sure the server is running on port 3001
                </p>
              )}
            </div>
          ) : (
            agentActivity.map((activity) => (
              <div
                key={activity.id}
                className={`border rounded-lg p-3 ${getActivityColor(activity.action)}`}
              >
                <div className="flex items-start space-x-2">
                  <span className="text-lg">{getActivityIcon(activity.action)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">
                        {activity.action}
                      </p>
                      <span className="text-xs opacity-75">
                        {formatTime(activity.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs mt-1 opacity-80">
                      {activity.details}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Manual Controls */}
      <div className="border-t border-gray-200 pt-4">
        <h5 className="text-sm font-semibold text-gray-700 mb-2">Manual Controls</h5>
        <div className="space-y-2">
          <button
            onClick={() => addActivity({
              action: 'Manual Trigger',
              details: 'Demo settlement check initiated',
              timestamp: new Date().toISOString()
            })}
            className="w-full text-left px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            🔄 Trigger Settlement Check
          </button>
          <button
            onClick={() => window.open('http://localhost:3001/health', '_blank')}
            className="w-full text-left px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            🏥 Check Server Health
          </button>
        </div>
      </div>
    </div>
  );
}

