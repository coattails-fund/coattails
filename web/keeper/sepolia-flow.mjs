// Runs the treasury's core flow on Base Sepolia as real transactions against the test assets
// that scripts/sepolia-deploy.sh deployed: fund, attested filing buys, guards, reconcile.
// Usage: node --env-file=../.env keeper/sepolia-flow.mjs [deployments.json] [steps.json]
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, formatUnits, http, parseAbi, parseEventLogs, stringToHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { erc20Abi, filingTypes, treasuryAbi } from "../lib/abi.mjs";
import { buyQueue } from "../lib/queue.mjs";
import { reconcile } from "../lib/reconcile.mjs";
import { data, need, root } from "./env.mjs";

const rpc = process.env.SEPOLIA_RPC_URL || "https://sepolia.base.org";
const dep = JSON.parse(readFileSync(process.argv[2] || root + "../deployments/base-sepolia.json"));
const stepsFile = process.argv[3] || root + "../.progress/sepolia-flow.json";
const explorer = "https://sepolia.basescan.org";

const transport = http(rpc, { retryCount: 6, retryDelay: 800, timeout: 60_000 });
const client = createPublicClient({ chain: baseSepolia, transport, pollingInterval: 1000 });
const keeper = privateKeyToAccount(need("KEEPER_KEY"));
const attestor = privateKeyToAccount(need("ATTESTOR_KEY"));
const wallet = createWalletClient({ account: keeper, chain: baseSepolia, transport });
const treasury = dep.treasury;
const usd = (v) => formatUnits(v, 6);
const read = (address, abi, functionName, args) => client.readContract({ address, abi, functionName, args });

const poolAbi = parseAbi(["function setPrice(uint256)", "function priceE8() view returns (uint256)"]);

const steps = [];
async function send(label, proves, request) {
  const hash = await wallet.writeContract(request);
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(label + " reverted: " + hash);
  steps.push({ step: label, tx: hash, link: explorer + "/tx/" + hash, block: Number(receipt.blockNumber), proves });
  console.log(label, hash, "block", receipt.blockNumber);
  return receipt;
}
async function mustRevert(label, proves, call) {
  try {
    await client.simulateContract({ ...call, account: keeper });
  } catch (e) {
    const reason = (e.cause?.data?.errorName !== "Error" && e.cause?.data?.errorName) || e.cause?.reason || e.shortMessage;
    const block = Number(await client.getBlockNumber());
    steps.push({ step: label, tx: null, link: null, block, proves: proves + " Reverts with " + reason + "." });
    console.log(label, "reverts:", reason);
    return reason;
  }
  throw new Error(label + ": call did not revert");
}

// Test token per filed ticker, so the real filing lines map onto the Sepolia test assets.
const bySymbol = new Map(dep.markets.map((m) => ["t" + m.symbol.slice(1), m]));
const origin = data("markets.json").markets;
const markets = origin.filter((m) => bySymbol.has("t" + m.symbol.replace(/c$/, ""))).map((m) => {
  const t = bySymbol.get("t" + m.symbol.replace(/c$/, ""));
  return { ...m, symbol: t.symbol, token: t.token, feed: t.feed, pool: t.pool };
});
const mainnetToSepolia = new Map(origin.map((m) => [m.token, markets.find((x) => x.symbol === "t" + m.symbol.replace(/c$/, ""))]).filter(([, v]) => v));
const trades = data("trades.json").trades.map((t) => {
  const m = mainnetToSepolia.get(t.token);
  return m ? { ...t, token: m.token, symbol: m.symbol } : t;
});
const queue = buyQueue(trades, markets);
const lines = markets.map((m) => queue.filter((t) => t.token === m.token)).map((l) => l[0]);
const spare = queue.filter((t) => t.token === markets[0].token)[1];

const filingFor = async (t, maxUsdc, signer = attestor) => {
  const { timestamp } = await client.getBlock();
  const filing = { docId: Number(t.docId), row: t.row, token: t.token, maxUsdc, deadline: Number(timestamp) + 86_400, pdfSha256: t.pdfSha256 };
  const signature = await signer.signTypedData({
    domain: { name: "Coattails", version: "1", chainId: baseSepolia.id, verifyingContract: treasury },
    types: filingTypes,
    primaryType: "Filing",
    message: filing,
  });
  return { filing, signature };
};
const buyCall = (filing, signature, usdcIn) => ({ address: treasury, abi: treasuryAbi, functionName: "buy", args: [filing, signature, usdcIn] });

console.log("treasury", treasury, "keeper", keeper.address, "attestor onchain", await read(treasury, treasuryAbi, "attestor"));
if ((await read(treasury, treasuryAbi, "attestor")).toLowerCase() !== attestor.address.toLowerCase()) throw new Error("attestor mismatch");

// 1. Fund through fund(amount, source).
const fundAmount = 100_000_000n;
const before = await read(dep.testUSD, erc20Abi, "balanceOf", [treasury]);
await send("approve test USD", "The treasury may pull test USD from the funding wallet.", { address: dep.testUSD, abi: erc20Abi, functionName: "approve", args: [treasury, fundAmount] });
await send("fund(100 tUSD, coin-fees)", "Money in through fund(): a Funded event and a fundings() record labelled coin-fees.", { address: treasury, abi: treasuryAbi, functionName: "fund", args: [fundAmount, stringToHex("coin-fees", { size: 32 })] });
const after = await read(dep.testUSD, erc20Abi, "balanceOf", [treasury]);
if (after - before !== fundAmount) throw new Error("treasury balance did not rise by the funded amount");
console.log("treasury tUSD", usd(before), "->", usd(after));

// 2. Attested filing lines, submitted by the keeper; the treasury buys.
const usdcIn = 5_000_000n;
const bought = [];
for (const t of lines) {
  const { filing, signature } = await filingFor(t, usdcIn);
  const call = buyCall(filing, signature, usdcIn);
  await client.simulateContract({ ...call, account: keeper });
  const gas = await client.estimateContractGas({ ...call, account: keeper });
  const receipt = await send("buy " + t.symbol + " (" + t.member + ", filing " + t.docId + " line " + t.row + ")", "The attestor's EIP-712 signature on the filing line was accepted and the treasury swapped tUSD for " + t.symbol + " at or under NAV; Bought carries the PDF hash.", { ...call, gas: (gas * 13n) / 10n });
  const [ev] = parseEventLogs({ abi: treasuryAbi, logs: receipt.logs, eventName: "Bought" });
  const bal = await read(t.token, erc20Abi, "balanceOf", [treasury]);
  if (!ev || ev.args.docId !== filing.docId || ev.args.pdfSha256 !== t.pdfSha256 || bal !== ev.args.tokensOut) throw new Error("Bought event or balance does not match for " + t.symbol);
  bought.push({ t, filing, signature, ev: ev.args, bal });
  console.log("Bought", t.symbol, "spent", usd(ev.args.usdcSpent), "tUSD, tokens", formatUnits(ev.args.tokensOut, 8), "nav", formatUnits(ev.args.navAnswer, 8), "treasury balance", formatUnits(bal, 8));
}
steps.push({ step: "read back: Bought events and treasury token balances", tx: null, link: null, block: Number(await client.getBlockNumber()), proves: bought.map((b) => b.t.symbol + " " + formatUnits(b.bal, 8) + " held, " + usd(b.ev.usdcSpent) + " tUSD spent at NAV " + formatUnits(b.ev.navAnswer, 8)).join("; ") });

// 3. Guards, each an eth_call that reverts.
const first = bought[0];
await mustRevert("guard: same filing line submitted twice", "A filing line is spent once: " + first.t.symbol + " line " + first.t.row + " of filing " + first.t.docId + " cannot be bought again.", buyCall(first.filing, first.signature, usdcIn));
const intruder = await filingFor(spare, usdcIn, keeper);
await mustRevert("guard: signature from a wallet that is not the attestor", "Only the attestor's signature moves treasury money.", buyCall(intruder.filing, intruder.signature, usdcIn));
const over = await filingFor(spare, 50_000_000n);
await mustRevert("guard: buy over the per-buy cap", "A signed line cannot spend past maxPerBuy (10 tUSD).", buyCall(over.filing, over.signature, 11_000_000n));

// 4. Price held to NAV: the pool quotes 5% over the feed, the swap must not fill. Restore the price after.
const m0 = markets[0];
const nav = await read(m0.pool, poolAbi, "priceE8");
await send("test pool " + m0.symbol + " quotes NAV +5%", "Test setup: the pool price moves 5% above the NAV feed.", { address: m0.pool, abi: poolAbi, functionName: "setPrice", args: [(nav * 105n) / 100n] });
const fresh = await filingFor(spare, usdcIn);
await mustRevert("guard: pool price 5% above NAV", "The treasury refuses to pay above the NAV feed plus 1%: the swap hits the price limit and reverts, no money moves.", buyCall(fresh.filing, fresh.signature, usdcIn));
await send("test pool " + m0.symbol + " back to NAV", "Test teardown: the pool price returns to the NAV feed.", { address: m0.pool, abi: poolAbi, functionName: "setPrice", args: [nav] });
if ((await read(m0.pool, poolAbi, "priceE8")) !== nav) throw new Error("pool price not restored");

// 5. Reconcile.
const report = await reconcile(client, treasury, trades, markets, dep.testUSD);
console.log("reconcile at block", report.blockNumber);
for (const f of report.fundings) console.log(" received", usd(f.amount), "tUSD", f.label, f.tx);
for (const b of report.buys) console.log(" bought", formatUnits(b.tokensOut, 8), b.filing?.symbol, "for", usd(b.usdcSpent), "tUSD", b.filing?.member, b.problems.join("; ") || "reconciled", b.tx);
for (const h of report.holdings) console.log(" holds", formatUnits(h.balanceUI, 8), h.symbol, h.ok ? "reconciled" : "SHORT");
console.log(" tUSD funded", usd(report.usdc.funded), "+ direct", usd(report.usdc.direct), "= spent", usd(report.usdc.spent), "+ withdrawn", usd(report.usdc.withdrawn), "+ held", usd(report.usdc.balance));
console.log(report.ok ? "RECONCILED" : "MISMATCH");
steps.push({ step: "reconcile (web/lib/reconcile.mjs)", tx: null, link: null, block: Number(report.blockNumber), proves: (report.ok ? "RECONCILED" : "MISMATCH") + ": " + report.buys.length + " purchases each matched to a filing line, token and PDF hash; " + report.holdings.map((h) => formatUnits(h.balanceUI, 8) + " " + h.symbol).join(", ") + " held; tUSD funded " + usd(report.usdc.funded) + " = spent " + usd(report.usdc.spent) + " + held " + usd(report.usdc.balance) + "." });
writeFileSync(stepsFile, JSON.stringify({ treasury, steps, buys: report.buys.map((b) => ({ symbol: b.filing?.symbol, member: b.filing?.member, docId: b.docId, row: b.row, tx: b.tx, pdfSha256: b.pdfSha256, usdcSpent: b.usdcSpent.toString(), tokensOut: b.tokensOut.toString() })) }, null, 2));
process.exit(report.ok ? 0 : 1);
