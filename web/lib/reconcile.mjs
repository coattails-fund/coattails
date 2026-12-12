// The reconcile report: onchain purchases and fundings against the parsed filings and token balances.
import { getAbiItem, hexToString, trim } from "viem";
import { USDC, erc20Abi, treasuryAbi } from "./abi.mjs";

export async function reconcile(client, treasury, trades, markets, usdcToken = USDC) {
  const blockNumber = await client.getBlockNumber();
  const read = (address, abi, functionName, args) => client.readContract({ address, abi, functionName, args, blockNumber });
  const [purchases, fundings, usdcBalance, usdcWithdrawn] = await Promise.all([
    read(treasury, treasuryAbi, "purchases"),
    read(treasury, treasuryAbi, "fundings"),
    read(usdcToken, erc20Abi, "balanceOf", [treasury]),
    read(treasury, treasuryAbi, "withdrawn", [usdcToken]),
  ]);

  const txAt = async (block, event, match) => {
    const logs = await client.getLogs({ address: treasury, event: getAbiItem({ abi: treasuryAbi, name: event }), fromBlock: block, toBlock: block });
    return logs.find(match)?.transactionHash ?? null;
  };

  const buys = await Promise.all(
    purchases.map(async (p) => {
      const filing = trades.find((t) => Number(t.docId) === p.docId && t.row === p.row);
      const problems = [];
      if (!filing) problems.push("no such filing line");
      else {
        if (filing.type !== "P") problems.push("filing line is not a purchase");
        if (filing.token?.toLowerCase() !== p.token.toLowerCase()) problems.push("token differs from the filed ticker");
        if (filing.pdfSha256 !== p.pdfSha256) problems.push("filing PDF hash differs");
      }
      return {
        ...p,
        filing,
        problems,
        tx: await txAt(p.blockNumber, "Bought", (l) => l.args.docId === p.docId && l.args.row === p.row),
      };
    }),
  );

  const received = await Promise.all(
    fundings.map(async (f) => ({
      ...f,
      label: hexToString(trim(f.source, { dir: "right" })),
      tx: await txAt(f.blockNumber, "Funded", (l) => l.args.source === f.source && l.args.amount === f.amount),
    })),
  );

  const symbols = new Map([...markets.map((m) => [m.token, m.symbol]), ...buys.map((b) => [b.token, b.filing?.symbol])].map(([t, s]) => [t.toLowerCase(), { token: t, symbol: s }]));
  const holdings = (
    await Promise.all(
      [...symbols.values()].map(async ({ token, symbol }) => {
        const [balance, balanceUI, withdrawn] = await Promise.all([
          read(token, erc20Abi, "balanceOf", [treasury]),
          read(token, erc20Abi, "balanceOfUI", [treasury]),
          read(treasury, treasuryAbi, "withdrawn", [token]),
        ]);
        const bought = buys.filter((b) => b.token.toLowerCase() === token.toLowerCase()).reduce((s, b) => s + b.tokensOut, 0n);
        return { token, symbol, balance, balanceUI, bought, withdrawn, ok: balance + withdrawn >= bought };
      }),
    )
  ).filter((h) => h.balance > 0n || h.bought > 0n);

  const funded = received.reduce((s, f) => s + f.amount, 0n);
  const spent = buys.reduce((s, b) => s + b.usdcSpent, 0n);
  // USDC sent with a plain transfer instead of fund(). Negative means money left without a record.
  const direct = usdcBalance + spent + usdcWithdrawn - funded;
  const usdc = { funded, direct, spent, withdrawn: usdcWithdrawn, balance: usdcBalance, ok: direct >= 0n };
  const ok = usdc.ok && holdings.every((h) => h.ok) && buys.every((b) => b.problems.length === 0);
  return { blockNumber, treasury, buys, fundings: received, holdings, usdc, ok };
}
