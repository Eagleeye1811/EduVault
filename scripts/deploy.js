import { network } from "hardhat";
import { ethers } from "ethers";

async function main() {
  const { ethers: hreEthers } = await network.create();

  const [deployer] = await hreEthers.getSigners();

  console.log("Deploying EduVaultSBT with account:", deployer.address);
  console.log(
    "Account balance:",
    ethers.formatEther(await hreEthers.provider.getBalance(deployer.address)),
    "ETH"
  );

  const contract = await hreEthers.deployContract("EduVaultSBT");
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("EduVaultSBT deployed to:", address);
  console.log("Admin set to:", deployer.address);

  console.log("\nUpdate your .env / client/.env with:");
  console.log(`REACT_APP_CONTRACT_ADDRESS=${address}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
