#!/bin/sh
# edz installer (macOS / Linux).
#
# Does three things and nothing else:
#   1. clears the macOS quarantine flag (downloaded unsigned binaries are blocked by Gatekeeper)
#   2. copies the edz binary into a directory on your PATH
#   3. installs the agent skill stub (edz skills install)
#
# It never touches your browser, never logs in anywhere, never deletes anything.
# ASCII-only on purpose: avoids any locale/encoding surprises in a shell script.
set -eu

SRC=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
OS=$(uname -s)

if [ ! -f "$SRC/edz" ]; then
  echo "ERROR: edz binary not found next to this script ($SRC/edz)" >&2
  exit 1
fi

# --- 1. macOS quarantine -----------------------------------------------------
# A binary downloaded from the internet carries com.apple.quarantine; Gatekeeper
# then refuses to run it. Removing the flag is the supported way to run an
# unsigned CLI. We deliberately do NOT re-sign: an ad-hoc `codesign -s -` would
# REPLACE a valid Developer ID signature and break notarization.
if [ "$OS" = "Darwin" ]; then
  xattr -dr com.apple.quarantine "$SRC/edz" 2>/dev/null || true
  echo "ok  quarantine flag cleared"
fi

# --- 2. install the binary ---------------------------------------------------
if [ -w "/usr/local/bin" ]; then
  DEST="/usr/local/bin"
else
  DEST="$HOME/.local/bin"
  mkdir -p "$DEST"
fi

cp "$SRC/edz" "$DEST/edz"
chmod 755 "$DEST/edz"
echo "ok  installed to $DEST/edz"

case ":$PATH:" in
  *":$DEST:"*) ;;
  *)
    echo ""
    echo "NOTE: $DEST is not on your PATH. Add it to your shell profile:"
    echo "      export PATH=\"$DEST:\$PATH\""
    ;;
esac

# --- 3. install the agent skill stub ----------------------------------------
"$DEST/edz" skills install || {
  echo "WARN: skill stub install failed (non-fatal). Retry later: $DEST/edz skills install" >&2
}

# --- next steps --------------------------------------------------------------
echo ""
echo "Done. Remaining manual steps:"
echo ""
echo "  1. Install the Chrome extension -- PREFERRED: Chrome Web Store."
echo "     Search \"EDZ\" on the Chrome Web Store, or open the link given by your"
echo "     eleace contact. Store installs auto-update and need no Developer mode."
echo ""
echo "     FALLBACK (offline / no store access): load it unpacked instead --"
echo "     unzip the edz-ads-extension-*.zip in this folder, open chrome://extensions,"
echo "     enable Developer mode, click 'Load unpacked', pick the unzipped folder."
echo "     NOTE: Chrome does NOT hot-reload unpacked extensions. After any rebuild"
echo "     you must click the reload icon on chrome://extensions."
echo ""
echo "  2. Start the local bridge (needed for the import popup):"
echo "     edz bridge serve --daemon"
echo ""
echo "  3. Check everything:"
echo "     edz doctor --json"
echo ""
echo "The bridge and the extension authenticate by Origin only, so a store-installed"
echo "extension works with this CLI unchanged. They are versioned independently;"
echo "run edz doctor --json if behaviour looks off."
echo ""
echo "Stop the bridge any time with: edz bridge stop"
