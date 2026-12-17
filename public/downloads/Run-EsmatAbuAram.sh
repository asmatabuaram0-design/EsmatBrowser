#!/bin/bash
# ============================================================
#  Esmat Abu Aram Website - Run Locally (macOS / Linux)
#  v2026.1.4
# ============================================================
set -e
cd "$(dirname "$0")"
echo "============================================================"
echo "  Esmat Abu Aram Website - Run Locally"
echo "============================================================"
echo ""
if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js not found! Install from https://nodejs.org"
  exit 1
fi
node -v
echo ""
if [ ! -d "node_modules" ]; then
  echo "[1/2] Installing dependencies - first time only, please wait..."
  npm install
else
  echo "[1/2] Dependencies already installed - skipping npm install"
fi
echo ""
echo "[2/2] Starting website at http://localhost:3000"
echo "Press Ctrl + C to stop the server."
echo ""
npm run dev
