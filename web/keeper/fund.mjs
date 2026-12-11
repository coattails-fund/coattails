// Pays USDC from the keeper wallet into the treasury through fund(), the call any fee source uses.
// Against a local anvil fork it first writes the wallet a USDC balance with anvil cheatcodes.
// Usage: node --env-file=../.env keeper/fund.mjs <usdc> [source-label]
import { encodeAbiParameters, keccak256, parseAbiParameters, stringToHex, toHex } from "viem";
import { USDC, erc20Abi, treasuryAbi } from "../lib/abi.mjs";
import { client, mined, need, rpcUrl, wallet } from "./env.mjs";

const w = wallet("KEEPER_KEY");
const treasury = need("TREASURY");
const amount = BigInt(Math.round(Number(process.argv[2] || 100) * 1e6));
if (/127\.0\.0\.1|localhost/.test(rpcUrl)) {
  // FiatToken keeps balances in the mapping at storage slot 9.
  const slot = keccak256(encodeAbiParameters(parseAbiParameters("address, uint256"), [w.account.address, 9n]));
  await client.request({ method: "anvil_setStorageAt", params: [USDC, slot, toHex(amount, { size: 32 })] });
}
await mined(await w.writeContract({ address: USDC, abi: erc20Abi, functionName: "approve", args: [treasury, amount] }));
const hash = await w.writeContract({ address: treasury, abi: treasuryAbi, functionName: "fund", args: [amount, stringToHex(process.argv[3] || "coin-fees", { size: 32 })] });
await mined(hash);
console.log("funded", Number(amount) / 1e6, "USDC", hash);
