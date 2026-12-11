import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { Attribution } from "ox/erc8021";

export const root = new URL("..", import.meta.url).pathname;
export const data = (name) => JSON.parse(readFileSync(root + "data/" + name));
export const rpcUrl = process.env.RPC_URL || "https://mainnet.base.org";
export const need = (name) => {
  const v = process.env[name];
  if (!v) throw new Error(`set ${name} in .env`);
  return v;
};

const transport = http(rpcUrl, { retryCount: 6, retryDelay: 800, timeout: 60_000 });
export const client = createPublicClient({ chain: base, transport, pollingInterval: 500 });

// ERC-8021 Builder Code suffix on every write transaction.
const code = process.env.NEXT_PUBLIC_BUILDER_CODE;
export const dataSuffix = code ? Attribution.toDataSuffix({ codes: [code] }) : undefined;

export const wallet = (keyName) => createWalletClient({ account: privateKeyToAccount(need(keyName)), chain: base, transport, dataSuffix });

export async function mined(hash) {
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`transaction reverted: ${hash}`);
  return receipt;
}
