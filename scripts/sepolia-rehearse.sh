#!/usr/bin/env bash
# Runs the whole Sepolia sequence (deploy, flow) on a throwaway fork of Base Sepolia. Writes nothing onchain.
set -euo pipefail
cd "$(dirname "$0")/.."
[ ! -d "$HOME/.local/foundry-1.10.1" ] || PATH="$HOME/.local/foundry-1.10.1:$PATH"
PORT=${PORT:-8562}
anvil --fork-url https://sepolia.base.org --chain-id 84532 --port "$PORT" --silent &
ANVIL=$!
trap 'kill $ANVIL 2>/dev/null || true' EXIT
for _ in $(seq 40); do cast chain-id --rpc-url "http://127.0.0.1:$PORT" >/dev/null 2>&1 && break; sleep 0.5; done
# Anvil's dev account stands in for the deployer so the rehearsal needs no ETH.
export REHEARSE="http://127.0.0.1:$PORT"
cast rpc anvil_setBalance "$(set -a; . ./.env; set +a; cast wallet address "$KEEPER_KEY")" 0x56BC75E2D63100000 --rpc-url "$REHEARSE" >/dev/null
./scripts/sepolia-deploy.sh
(cd web && SEPOLIA_RPC_URL="$REHEARSE" node --env-file=../.env keeper/sepolia-flow.mjs ../deployments/rehearsal.json ../.progress/sepolia-flow-rehearsal.json)
