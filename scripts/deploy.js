const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying GroupSettlementAgent to Polygon Amoy...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  const GroupSettlementAgent = await ethers.getContractFactory("GroupSettlementAgent");
  const contract = await GroupSettlementAgent.deploy();

  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  console.log("GroupSettlementAgent deployed to:", contractAddress);
  
  // Save deployment info
  const fs = require('fs');
  const deploymentInfo = {
    address: contractAddress,
    deployer: deployer.address,
    network: "polygon-amoy",
    deployedAt: new Date().toISOString()
  };
  
  fs.writeFileSync('./contract-address.json', JSON.stringify(deploymentInfo, null, 2));
  console.log("Deployment info saved to contract-address.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

