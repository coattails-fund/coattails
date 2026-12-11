// Creates the dedicated hot wallet and the attestor key in ../.env (gitignored). Prints addresses only.
import { appendFileSync, chmodSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

const path = new URL("../../.env", import.meta.url).pathname;
execFileSync("git", ["check-ignore", "-q", path]); // throws if .env would be committed
const have = existsSync(path) ? readFileSync(path, "utf8") : "";
for (const name of ["KEEPER_KEY", "ATTESTOR_KEY"]) {
  let key = have.match(new RegExp(`^${name}=(0x[0-9a-fA-F]{64})$`, "m"))?.[1];
  if (!key) appendFileSync(path, `${name}=${(key = generatePrivateKey())}\n`, { mode: 0o600 });
  console.log(name.replace("_KEY", "").toLowerCase().padEnd(9), privateKeyToAccount(key).address);
}
chmodSync(path, 0o600);
