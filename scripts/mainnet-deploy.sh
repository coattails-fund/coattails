#!/usr/bin/env bash
# Deploys to Base mainnet, writes TREASURY into .env and the host, then redeploys the app.
# REHEARSE=http://127.0.0.1:8545 runs the deploy on a fork and writes nothing.
set -euo pipefail
cd "$(dirname "$0")/.."
# Base's B20 tokens need Foundry 1.10; use it when it sits beside an older global install.
[ ! -d "$HOME/.local/foundry-1.10.1" ] || PATH="$HOME/.local/foundry-1.10.1:$PATH"
VERCEL_CONFIG="${VERCEL_CONFIG:-$HOME/.vercel-profiles/kamal2}"
get() { grep -E "^$1=" .env | head -1 | cut -d= -f2- || true; }
[ -n "${REHEARSE:-}" ] || [ -z "$(get TREASURY)" ] || { echo "TREASURY is already set in .env: nothing to do"; exit 1; }
RPC="${REHEARSE:-https://mainnet.base.org}"
LOG=$(mktemp)
(cd contracts && forge build)
(cd web && RPC_URL="$RPC" node --env-file=../.env keeper/deploy.mjs) | tee "$LOG"
ADDRESS=$(grep -E '^TREASURY=' "$LOG" | cut -d= -f2)
[[ "$ADDRESS" =~ ^0x[0-9a-fA-F]{40}$ ]] || { echo "no address found, see $LOG"; exit 1; }
[ "$(cast code "$ADDRESS" --rpc-url "$RPC")" != "0x" ] || { echo "no code at $ADDRESS"; exit 1; }
echo "TREASURY=$ADDRESS"
[ -z "${REHEARSE:-}" ] || { echo "rehearsal: .env and host left unchanged"; exit 0; }
if grep -q "^TREASURY=" .env; then sed -i '' "s/^TREASURY=.*/TREASURY=$ADDRESS/" .env; else printf '\nTREASURY=%s\n' "$ADDRESS" >> .env; fi
cd web
printf %s "$ADDRESS" | vercel env add TREASURY production --force --global-config "$VERCEL_CONFIG"
vercel deploy --prod --yes --global-config "$VERCEL_CONFIG"
