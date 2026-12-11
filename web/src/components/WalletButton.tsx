"use client";
import { useAccount, useDisconnect, useSwitchChain } from "wagmi";
import { base } from "wagmi/chains";
import { WalletPicker } from "./WalletPicker";

export function WalletButton() {
  const { address, isConnected, chainId } = useAccount();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  if (!isConnected) return <WalletPicker className="btn small" />;
  if (chainId !== base.id)
    return (
      <button className="btn small" onClick={() => switchChain({ chainId: base.id })}>
        Switch to Base
      </button>
    );
  return (
    <button className="btn quiet small" onClick={() => disconnect()} title="Disconnect this wallet">
      {address?.slice(0, 6)}…{address?.slice(-4)}
    </button>
  );
}
