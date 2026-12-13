#!/usr/bin/env bash
set -euo pipefail

root="$(pwd)"
checkout="$root/.smartcollege-demo"
revision=f0402e82239c1c6cd13da2af42a81933eaf62d80
patch="$root/portfolio-preview/render-smartcollege/smartcollege.patch"

git init -q "$checkout"
git -C "$checkout" fetch --depth=1 https://github.com/farhanisthis/SmartCollege.git "$revision"
git -C "$checkout" checkout -q --force --detach FETCH_HEAD
git -C "$checkout" apply --unidiff-zero "$patch"

export MONGOMS_DOWNLOAD_DIR="$checkout/mongo-binaries"
npm ci --prefix "$checkout/client" --include=dev
npm ci --prefix "$checkout/server" --include=dev
VITE_API_URL= VITE_PORTFOLIO_BASE=/smartcollege-workspace npm run build --prefix "$checkout/client" -- --mode selfhosted --base /smartcollege-static/
npm run build --prefix "$checkout/server"
