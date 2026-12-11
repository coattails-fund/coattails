// Deploys Coattails from the Foundry build output and registers every buyable market.
import { readFileSync } from "node:fs";
import { privateKeyToAccount } from "viem/accounts";
import { USDC, treasuryAbi } from "../lib/abi.mjs";
import { client, data, mined, need, root, wallet } from "./env.mjs";

const artifact = JSON.parse(readFileSync(root + "../contracts/out/Coattails.sol/Coattails.json"));
const usdc = (name, fallback) => BigInt(Math.round(Number(process.env[name] || fallback) * 1e6));

const w = wallet("KEEPER_KEY");
const attestor = privateKeyToAccount(need("ATTESTOR_KEY")).address;
const me = w.account.address;
const hash = await w.deployContract({
  abi: artifact.abi,
  bytecode: artifact.bytecode.object,
  args: [USDC, me, me, attestor, usdc("MAX_PER_BUY", 10), usdc("MAX_PER_DAY", 100), Number(process.env.MAX_BASIS_BPS || 100)],
});
const { contractAddress } = await mined(hash);
console.log("deploy tx", hash);
for (const m of data("markets.json").markets) {
  await mined(await w.writeContract({ address: contractAddress, abi: treasuryAbi, functionName: "setMarket", args: [m.token, m.pool, m.feed] }));
  console.log("market", m.symbol);
}
console.log(`TREASURY=${contractAddress}`);
