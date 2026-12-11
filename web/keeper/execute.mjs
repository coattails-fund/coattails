// Mirrors disclosed purchases that have a market and have not been bought yet.
// The attestor signs each filing line; the keeper submits it. The contract enforces the rest.
import { privateKeyToAccount } from "viem/accounts";
import { USDC, erc20Abi, filingTypes, treasuryAbi } from "../lib/abi.mjs";
import { client, data, dataSuffix, mined, need, wallet } from "./env.mjs";

const treasury = need("TREASURY");
const attestor = privateKeyToAccount(need("ATTESTOR_KEY"));
const w = wallet("KEEPER_KEY");
const usdcIn = BigInt(Math.round(Number(process.env.BUY_USDC || 5) * 1e6));
const limit = Number(process.env.MAX_BUYS || 50);
const markets = new Set(data("markets.json").markets.map((m) => m.token));
const read = (address, abi, functionName, args) => client.readContract({ address, abi, functionName, args });

const queue = data("trades.json")
  .trades.filter((t) => t.type === "P" && markets.has(t.token))
  .sort((a, b) => b.filed.localeCompare(a.filed) || b.traded.localeCompare(a.traded));

let bought = 0;
for (const t of queue) {
  if (bought >= limit) break;
  const docId = Number(t.docId);
  const key = await read(treasury, treasuryAbi, "filingKey", [docId, t.row]);
  if (await read(treasury, treasuryAbi, "executed", [key])) continue;
  if ((await read(USDC, erc20Abi, "balanceOf", [treasury])) < usdcIn) {
    console.log("treasury is out of USDC");
    break;
  }
  const { timestamp } = await client.getBlock();
  const filing = { docId, row: t.row, token: t.token, maxUsdc: usdcIn, deadline: Number(timestamp) + 86_400, pdfSha256: t.pdfSha256 };
  const signature = await attestor.signTypedData({
    domain: { name: "Coattails", version: "1", chainId: client.chain.id, verifyingContract: treasury },
    types: filingTypes,
    primaryType: "Filing",
    message: filing,
  });
  const call = { address: treasury, abi: treasuryAbi, functionName: "buy", args: [filing, signature, usdcIn] };
  try {
    await client.simulateContract({ ...call, account: w.account });
  } catch (e) {
    const reason = e.cause?.data?.errorName ?? e.shortMessage;
    console.log("skip", t.symbol, t.member, t.docId, t.row, reason);
    if (reason === "OverDayCap") break;
    continue;
  }
  // Headroom over the estimate: the first write to a new storage slot after the swap can exceed it.
  const gas = await client.estimateContractGas({ ...call, account: w.account, dataSuffix });
  const hash = await w.writeContract({ ...call, gas: (gas * 13n) / 10n });
  await mined(hash);
  bought++;
  console.log("bought", t.symbol, t.member, `filing ${t.docId} line ${t.row}`, hash);
}
console.log(`${bought} purchases mirrored`);
