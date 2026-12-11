"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, useAccount, useDisconnect, useSwitchChain, useWriteContract } from "wagmi";
import { waitForTransactionReceipt } from "wagmi/actions";
import { base } from "wagmi/chains";
import { parseUnits, stringToHex } from "viem";
import { USDC, erc20Abi, treasuryAbi } from "../../lib/abi.mjs";
import { DATA_SUFFIX, config } from "@/lib/wagmi";
import { WalletPicker } from "./WalletPicker";

const queryClient = new QueryClient();

export function Fund({ treasury }: { treasury?: `0x${string}` }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <Form treasury={treasury} />
      </QueryClientProvider>
    </WagmiProvider>
  );
}

function Form({ treasury }: { treasury?: `0x${string}` }) {
  const { address, isConnected, chainId } = useAccount();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const [amount, setAmount] = useState("5");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!treasury) return;
    setBusy(true);
    try {
      const value = parseUnits(amount, 6);
      if (value < 1_000_000n) throw new Error("The smallest payment is 1 USDC");
      const step = async (label: string, tx: Promise<`0x${string}`>) => {
        setStatus(`${label}: confirm in your wallet`);
        const hash = await tx;
        setStatus(`${label}: waiting for Base`);
        const receipt = await waitForTransactionReceipt(config, { hash });
        if (receipt.status !== "success") throw new Error(`${label} reverted: ${hash}`);
        return hash;
      };
      await step("Approve", writeContractAsync({ address: USDC, abi: erc20Abi, functionName: "approve", args: [treasury, value], dataSuffix: DATA_SUFFIX, chainId: base.id }));
      const hash = await step("Pay in", writeContractAsync({ address: treasury, abi: treasuryAbi, functionName: "fund", args: [value, stringToHex("community", { size: 32 })], dataSuffix: DATA_SUFFIX, chainId: base.id }));
      setStatus(`Received. Transaction ${hash}`);
    } catch (e) {
      setStatus((e as { shortMessage?: string }).shortMessage ?? (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!isConnected)
    return (
      <div className="row">
        <WalletPicker className="connect" />
      </div>
    );
  return (
    <div>
      <div className="row">
        <label>
          USDC <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        {!treasury ? (
          <button disabled>Payments open with the mainnet launch</button>
        ) : chainId === base.id ? (
          <button disabled={busy} onClick={send}>Pay into the treasury</button>
        ) : (
          <button onClick={() => switchChain({ chainId: base.id })}>Switch to Base</button>
        )}
        <button onClick={() => disconnect()} title="Disconnect">{address?.slice(0, 6)}…{address?.slice(-4)} · disconnect</button>
      </div>
      <p className="status" role="status">{status}</p>
    </div>
  );
}
