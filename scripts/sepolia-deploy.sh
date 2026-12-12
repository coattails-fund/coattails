#!/usr/bin/env bash
# Deploys the test assets and the treasury to Base Sepolia and writes deployments/base-sepolia.json.
# REHEARSE=http://127.0.0.1:8562 runs the same deploy against a fork and writes deployments/rehearsal.json.
set -euo pipefail
cd "$(dirname "$0")/.."
[ ! -d "$HOME/.local/foundry-1.10.1" ] || PATH="$HOME/.local/foundry-1.10.1:$PATH"
set -a; . ./.env; set +a
RPC="${REHEARSE:-https://sepolia.base.org}"
OUT=deployments/base-sepolia.json
[ -z "${REHEARSE:-}" ] || OUT=deployments/rehearsal.json
mkdir -p deployments
(cd contracts && forge script script/DeploySepolia.s.sol --rpc-url "$RPC" --broadcast --slow --non-interactive)
RUN=contracts/broadcast/DeploySepolia.s.sol/84532/run-latest.json
jq '[.transactions[] | select(.transactionType=="CREATE") | .contractAddress] as $a | {
  chainId: 84532,
  testUSD: $a[0], treasury: $a[1],
  markets: [
    {symbol: "tNVDA", token: $a[2], feed: $a[3], pool: $a[4]},
    {symbol: "tAMZN", token: $a[5], feed: $a[6], pool: $a[7]}
  ]}' "$RUN" > "$OUT"
echo "wrote $OUT"; cat "$OUT"
