// Local fork only: writes a USDC balance for the keeper with anvil cheatcodes, then pays the treasury
// through the same fund() call any fee source uses.
import { encodeAbiParameters, keccak256, parseAbiParameters, stringToHex, toHex } from "viem";
import { USDC, erc20Abi, treasuryAbi } from "../lib/abi.mjs";
import { client, mined, need, rpcUrl, wallet } from "./env.mjs";

if (!/127\.0\.0\.1|localhost/.test(rpcUrl)) throw new Error("fund-fork only runs against a local anvil fork");
const w = wallet("KEEPER_KEY");
const treasury = need("TREASURY");
const amount = BigInt(Math.round(Number(process.argv[2] || 100) * 1e6));
// FiatToken keeps balances in the mapping at storage slot 9.
const slot = keccak256(encodeAbiParameters(parseAbiParameters("address, uint256"), [w.account.address, 9n]));
await client.request({ method: "anvil_setStorageAt", params: [USDC, slot, toHex(amount, { size: 32 })] });
await mined(await w.writeContract({ address: USDC, abi: erc20Abi, functionName: "approve", args: [treasury, amount] }));
const hash = await w.writeContract({ address: treasury, abi: treasuryAbi, functionName: "fund", args: [amount, stringToHex("coin-fees", { size: 32 })] });
await mined(hash);
console.log("funded", Number(amount) / 1e6, "USDC", hash);
