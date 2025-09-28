const app = require('./index');
const SettlementAgent = require('./agent');
require('dotenv').config();

// Initialize the settlement agent
const agent = new SettlementAgent();

// Set up agent activity callback to broadcast to WebSocket clients
const server = require('./index');

// Connect agent activity to the main server's broadcast function
agent.setActivityCallback((activity) => {
  // The main server already handles WebSocket broadcasting
  console.log('Agent activity:', activity.action, activity.details);
});

// Start the settlement agent
async function startAgent() {
  try {
    console.log('🚀 Starting Settlement Agent...');
    await agent.startMonitoring();
    console.log('✅ Settlement Agent is now monitoring blockchain events');
  } catch (error) {
    console.error('❌ Failed to start Settlement Agent:', error.message);
    console.log('⚠️  Server will continue without agent monitoring');
  }
}

// Graceful shutdown handling
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  try {
    await agent.stopMonitoring();
    console.log('✅ Settlement Agent stopped');
  } catch (error) {
    console.error('Error stopping agent:', error);
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, shutting down...');
  try {
    await agent.stopMonitoring();
    console.log('✅ Settlement Agent stopped');
  } catch (error) {
    console.error('Error stopping agent:', error);
  }
  process.exit(0);
});

// Export agent for use in main server
module.exports = agent;

// Start the agent if this file is run directly
if (require.main === module) {
  startAgent();
}

