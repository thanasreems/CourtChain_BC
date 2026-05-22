const hre = require("hardhat");

async function main() {
  const JusticeChain = await hre.ethers.getContractFactory("JusticeChain");
  const justiceChain = await JusticeChain.deploy();

  await justiceChain.waitForDeployment();

  console.log("JusticeChain deployed to:", await justiceChain.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
