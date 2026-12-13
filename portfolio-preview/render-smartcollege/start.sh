#!/usr/bin/env bash
set -euo pipefail

checkout="$(pwd)/.smartcollege-demo"
export MONGOMS_DOWNLOAD_DIR="$checkout/mongo-binaries"
export PORTFOLIO_PORT="${PORT:?Render must supply a service port}"
export PORTFOLIO_ORIGIN=https://farhanisthis.online
export PORTFOLIO_BIND=0.0.0.0
export PORTFOLIO_IDLE_MS=300000

exec node "$checkout/server/demo/portfolio.mjs"
