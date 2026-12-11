"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccount, useSwitchChain, useWriteContract } from "wagmi";
import { waitForTransactionReceipt } from "wagmi/actions";
import { base } from "wagmi/chains";
import { parseUnits, stringToHex } from "viem";
import { USDC, erc20Abi, treasuryAbi } from "../../lib/abi.mjs";
import { DATA_SUFFIX, config } from "@/lib/wagmi";
import { WalletPicker } from "./WalletPicker";

export function Fund({ treasury }: { treasury?: `0x${string}` }) {
  const { isConnected, chainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const router = useRouter();
  const [amount, setAmount] = useState("5");
  const [source, setSource] = useState("community");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!treasury) return;
    setBusy(true);
    try {
      const value = parseUnits(amount, 6);
      if (value < 1_000_000n) throw new Error("The smallest payment is 1 USDC");
      const label = stringToHex(source.trim() || "community", { size: 32 });
      const step = async (name: string, tx: Promise<`0x${string}`>) => {
        setStatus(`${name}: confirm in your wallet`);
        const hash = await tx;
        setStatus(`${name}: waiting for Base`);
        const receipt = await waitForTransactionReceipt(config, { hash });
        if (receipt.status !== "success") throw new Error(`${name} reverted: ${hash}`);
        return hash;
      };
      await step("Approve", writeContractAsync({ address: USDC, abi: erc20Abi, functionName: "approve", args: [treasury, value], dataSuffix: DATA_SUFFIX, chainId: base.id }));
      const hash = await step("Pay in", writeContractAsync({ address: treasury, abi: treasuryAbi, functionName: "fund", args: [value, label], dataSuffix: DATA_SUFFIX, chainId: base.id }));
      setStatus(`Received. Transaction ${hash}`);
      router.refresh();
    } catch (e) {
      setStatus((e as { shortMessage?: string }).shortMessage ?? (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="pay"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label>
        <span>Amount, USDC</span>
        <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <div className="chips" role="group" aria-label="Quick amounts">
        {["5", "25", "100"].map((v) => (
          <button type="button" key={v} aria-pressed={amount === v} onClick={() => setAmount(v)}>
            {v}
          </button>
        ))}
      </div>
      <label>
        <span>Source label, shown in the public table</span>
        <input value={source} maxLength={31} onChange={(e) => setSource(e.target.value)} />
      </label>
      {!isConnected ? (
        <WalletPicker className="btn" />
      ) : !treasury ? (
        <button className="btn" type="button" disabled>
          Payments open at mainnet launch
        </button>
      ) : chainId !== base.id ? (
        <button className="btn" type="button" onClick={() => switchChain({ chainId: base.id })}>
          Switch to Base
        </button>
      ) : (
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Paying in" : "Approve and pay in"}
        </button>
      )}
      <p className="pay-status" role="status">
        {status}
      </p>
    </form>
  );
}
