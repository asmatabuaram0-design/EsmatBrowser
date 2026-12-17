#!/bin/bash
# ============================================================
#  Esmat Abu Aram Anti-Detect Browser - macOS Installer
#  v2026.1.4 - Free Forever $0
#  (c) 2026 Esmat Abu Aram
# ============================================================
set -e
APP_NAME="EsmatAbuAram"
INSTALL_DIR="$HOME/Desktop/$APP_NAME"
VERSION="v2026.1.4"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "============================================================"
echo "  Esmat Abu Aram Anti-Detect Browser - Installer"
echo "  $VERSION - Free Forever \$0"
echo "============================================================"
echo ""
echo "[1/4] Creating install folder: $INSTALL_DIR"
mkdir -p "$INSTALL_DIR"

echo "[2/4] Copying configuration files..."
cp -f "$SCRIPT_DIR/EsmatAbuAram-Config-v2026.1.4.json" "$INSTALL_DIR/config.json" 2>/dev/null || echo "  (config.json will be created below)"
cp -f "$SCRIPT_DIR/EsmatAbuAram-README-v2026.1.4.txt" "$INSTALL_DIR/README.txt" 2>/dev/null || true
cp -f "$SCRIPT_DIR/EsmatAbuAram-Launcher.html" "$INSTALL_DIR/EsmatAbuAram-Launcher.html" 2>/dev/null || true

# Fallback: create config if not copied
if [ ! -f "$INSTALL_DIR/config.json" ]; then
  cat > "$INSTALL_DIR/config.json" <<'JSON'
{"app":"Esmat Abu Aram","version":"2026.1.4","price":0,"free_forever":true}
JSON
fi

echo "[3/4] Creating launcher alias..."
cat > "$INSTALL_DIR/Esmat Abu Aram.command" <<'CMD'
#!/bin/bash
open "$HOME/Desktop/EsmatAbuAram/EsmatAbuAram-Launcher.html"
CMD
chmod +x "$INSTALL_DIR/Esmat Abu Aram.command"

echo "[4/4] Verifying installation..."
ls -la "$INSTALL_DIR"
echo ""
echo "  SUCCESS - Installation complete!"
echo "  Opening Esmat Abu Aram Launcher..."
open "$INSTALL_DIR/EsmatAbuAram-Launcher.html" 2>/dev/null || echo "  Open manually: $INSTALL_DIR/EsmatAbuAram-Launcher.html"
echo ""
echo "============================================================"
echo "  Esmat Abu Aram (c) 2026 - Free Forever"
echo "============================================================"
