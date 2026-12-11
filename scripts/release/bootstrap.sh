#!/bin/sh
# edz installer bootstrap (macOS / Linux). Fetch -> verify sha256 -> hand off to install.sh.
#
# POSIX sh on purpose (no bash arrays, no [[ ]]): macOS ships bash 3.2 under GPLv3,
# so a bash-only script would break on stock macOS. Same delegation shape as
# bootstrap.ps1 -- resolve a version pointer, verify integrity, then let install.sh
# do the real work. This script never edits PATH, the shell profile, or the browser.
#
# Hard platform constraint: CI builds only windows-x64 and macos-universal
# (see .github/workflows/release.yml). There is NO Linux artifact, so this script
# refuses on Linux rather than downloading something that cannot run.
#
# ASCII-only on purpose: avoids locale/encoding surprises in a shell script.
#
# Usage:
#   sh bootstrap.sh              # latest published (non-draft) release
#   sh bootstrap.sh v0.1.0       # a specific tag
#   curl -fsSL <url>/bootstrap.sh | sh
#   EDZ_TARGET=v0.1.0 curl -fsSL <url>/bootstrap.sh | sh
#
# Note: /releases/latest EXCLUDES drafts and prereleases. A draft Release is
# invisible here until it is published.

set -eu

OWNER="dearxuecom"
REPO="edz-man"
# Overridable for testing against a fixture server, and for enterprise mirrors.
# Do NOT point this at an untrusted host: it decides what binary you install.
API="${EDZ_API:-https://api.github.com/repos/${OWNER}/${REPO}}"
API=$(printf '%s' "$API" | sed 's#/*$##')
DOWNLOAD_DIR="${EDZ_DOWNLOAD_DIR:-${HOME}/.edz/downloads}"
UA="edz-bootstrap"

# --- 0. resolve target -------------------------------------------------------
TARGET="${1:-${EDZ_TARGET:-latest}}"
TARGET=$(printf '%s' "$TARGET" | tr -d '[:space:]')

case "$TARGET" in
  latest) ;;
  v[0-9]*|[0-9]*) ;;
  *)
    echo "ERROR: invalid target '${TARGET}'. Use 'latest' or a release tag like 'v0.1.0'." >&2
    exit 2
    ;;
esac

# --- 1. platform -------------------------------------------------------------
OS=$(uname -s)
case "$OS" in
  Darwin) ASSET_PATTERN="edz-.*-macos-universal\\.zip" ;;
  Linux)
    echo "ERROR: no Linux build of edz is published." >&2
    echo "       CI builds windows-x64 and macos-universal only" >&2
    echo "       (.github/workflows/release.yml). Build from source instead:" >&2
    echo "         cargo build -p edz-cli --release" >&2
    exit 1
    ;;
  *)
    echo "ERROR: unsupported platform '${OS}'. Use bootstrap.ps1 on Windows." >&2
    exit 1
    ;;
esac

# --- 2. transport ------------------------------------------------------------
# Prefer curl; fall back to wget. Both are used with TLS verification on --
# never -k / --no-check-certificate.
if command -v curl >/dev/null 2>&1; then
  fetch() { # fetch <url> -> stdout
    curl -fsSL -H "Accept: application/vnd.github+json" -H "User-Agent: ${UA}" "$1"
  }
  fetch_to() { # fetch_to <url> <outfile>
    curl -fsSL -H "Accept: application/vnd.github+json" -H "User-Agent: ${UA}" \
      -o "$2" "$1"
  }
elif command -v wget >/dev/null 2>&1; then
  fetch() {
    wget -q -O - --header="Accept: application/vnd.github+json" \
      --header="User-Agent: ${UA}" "$1"
  }
  fetch_to() {
    wget -q -O "$2" --header="Accept: application/vnd.github+json" \
      --header="User-Agent: ${UA}" "$1"
  }
else
  echo "ERROR: neither curl nor wget found. Install one and retry." >&2
  exit 1
fi

# sha256 helper: macOS ships shasum, Linux ships sha256sum.
sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -d' ' -f1
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | cut -d' ' -f1
  else
    echo ""
  fi
}

# --- 3. resolve release (no JSON parser assumed: grep the fields out) --------
if [ "$TARGET" = "latest" ]; then
  REL_URL="${API}/releases/latest"
else
  case "$TARGET" in
    v*) REL_URL="${API}/releases/tags/${TARGET}" ;;
    *)  REL_URL="${API}/releases/tags/v${TARGET}" ;;
  esac
fi

REL_JSON=$(fetch "$REL_URL" 2>/dev/null) || {
  echo "ERROR: failed to resolve release '${TARGET}'." >&2
  echo "" >&2
  echo "A 404 here usually means one of:" >&2
  echo "  - the repository is still private (anonymous requests get 404, not 403)" >&2
  echo "  - the latest release is still a DRAFT (/releases/latest skips drafts)" >&2
  echo "  - the tag does not exist" >&2
  exit 1
}

# tag_name: take the first occurrence (it is the release's own tag).
VERSION=$(printf '%s' "$REL_JSON" \
  | tr ',' '\n' \
  | grep '"tag_name"' \
  | head -1 \
  | sed 's/.*"tag_name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/')

if [ -z "$VERSION" ]; then
  echo "ERROR: could not parse tag_name from the release payload." >&2
  exit 1
fi
echo "Resolved release: ${VERSION}"

# --- 4. locate the platform asset + checksums.txt ----------------------------
# assets[] is an array of objects; pull out name/browser_download_url pairs.
# We match on the asset name pattern, then grab the browser_download_url that
# belongs to the same object by scanning name/url pairs in document order.
ASSET_NAME=""
ASSET_URL=""
CHECKSUMS_URL=""
PREV_NAME=""

while IFS='|' read -r kind val; do
  case "$kind" in
    name)
      PREV_NAME="$val"
      if printf '%s' "$val" | grep -Eq "$ASSET_PATTERN"; then
        ASSET_NAME="$val"
      fi
      ;;
    browser_download_url)
      # The url token that FOLLOWS a matching name belongs to that same asset
      # object (GitHub emits name before browser_download_url within each asset).
      if [ -n "$ASSET_NAME" ] && [ -z "$ASSET_URL" ] && [ "$PREV_NAME" = "$ASSET_NAME" ]; then
        ASSET_URL="$val"
      fi
      if [ "$PREV_NAME" = "checksums.txt" ] && [ -z "$CHECKSUMS_URL" ]; then
        CHECKSUMS_URL="$val"
      fi
      ;;
  esac
done <<EOF
$(printf '%s' "$REL_JSON" | tr ',' '\n' \
    | grep -E '"(name|browser_download_url)"' \
    | sed -E 's/.*"(name|browser_download_url)"[[:space:]]*:[[:space:]]*"([^"]*)".*/\1|\2/')
EOF

if [ -z "$ASSET_URL" ]; then
  echo "ERROR: no asset matching '${ASSET_PATTERN}' in release ${VERSION}." >&2
  echo "       Assets present:" >&2
  printf '%s' "$REL_JSON" | tr ',' '\n' | grep '"name"' | sed 's/^/         /' >&2
  exit 1
fi

mkdir -p "$DOWNLOAD_DIR"
ZIP_PATH="${DOWNLOAD_DIR}/${ASSET_NAME}"

cleanup() {
  rm -f "$ZIP_PATH" "${DOWNLOAD_DIR}/checksums-${VERSION}.txt" 2>/dev/null || true
  rm -rf "${DOWNLOAD_DIR}/stage-${VERSION}" 2>/dev/null || true
}
trap cleanup EXIT

# --- 5. download -------------------------------------------------------------
fetch_to "$ASSET_URL" "$ZIP_PATH" || {
  echo "ERROR: failed to download ${ASSET_NAME}." >&2
  exit 1
}
echo "Downloaded ${ASSET_NAME} ($(du -h "$ZIP_PATH" | cut -f1 | tr -d '[:space:]'))"

ACTUAL=$(sha256_of "$ZIP_PATH")
if [ -z "$ACTUAL" ]; then
  echo "WARNING: no sha256sum/shasum available -- integrity NOT verified." >&2
else
  if [ -n "$CHECKSUMS_URL" ]; then
    SUMS_PATH="${DOWNLOAD_DIR}/checksums-${VERSION}.txt"
    if fetch_to "$CHECKSUMS_URL" "$SUMS_PATH"; then
      EXPECTED=$(grep -E "^[0-9a-fA-F]{64}[[:space:]]+\*?${ASSET_NAME}[[:space:]]*$" "$SUMS_PATH" \
        | head -1 | cut -d' ' -f1 | tr 'A-F' 'a-f')
      if [ -z "$EXPECTED" ]; then
        echo "ERROR: checksums.txt has no entry for ${ASSET_NAME}." >&2
        exit 1
      fi
      if [ "$ACTUAL" != "$EXPECTED" ]; then
        echo "ERROR: checksum verification failed for ${ASSET_NAME}" >&2
        echo "         expected ${EXPECTED}" >&2
        echo "         actual   ${ACTUAL}" >&2
        exit 1
      fi
      echo "Checksum OK  ${ACTUAL}"
    else
      # Fail CLOSED: if checksums.txt exists in the release but cannot be
      # fetched, integrity cannot be verified -- refuse rather than install.
      # Parity with bootstrap.ps1, which failed open here before a fixture test
      # caught it. Only an ABSENT checksums.txt asset is non-fatal (below).
      echo "ERROR: could not fetch checksums.txt, so integrity cannot be verified." >&2
      echo "       Refusing to install an unverified binary." >&2
      exit 1
    fi
  else
    echo "WARNING: release ${VERSION} ships no checksums.txt -- integrity NOT verified." >&2
    echo "WARNING: sha256 was ${ACTUAL}" >&2
  fi
fi

# --- 6. expand and hand off to install.sh ------------------------------------
STAGE="${DOWNLOAD_DIR}/stage-${VERSION}"
rm -rf "$STAGE"
mkdir -p "$STAGE"

# bsdtar (macOS) and GNU tar both handle zip via -xf on modern versions;
# macOS `unzip` is always present, so prefer it when available.
if command -v unzip >/dev/null 2>&1; then
  unzip -q -o "$ZIP_PATH" -d "$STAGE"
else
  tar -xf "$ZIP_PATH" -C "$STAGE" 2>/dev/null || {
    echo "ERROR: no unzip and tar could not read the zip." >&2
    exit 1
  }
fi

INSTALLER="${STAGE}/install.sh"
if [ ! -f "$INSTALLER" ]; then
  echo "ERROR: install.sh missing from the archive (layout changed?)." >&2
  exit 1
fi

chmod 755 "$INSTALLER" 2>/dev/null || true
echo "Running install.sh..."
# install.sh decides its own DEST and clears the macOS quarantine flag.
# `|| INSTALL_EXIT=$?` is required: under `set -e` a bare failing call would exit
# here and skip both the error message and the trap-driven cleanup ordering.
INSTALL_EXIT=0
sh "$INSTALLER" || INSTALL_EXIT=$?

if [ "$INSTALL_EXIT" -ne 0 ]; then
  echo "ERROR: installation failed (exit code ${INSTALL_EXIT})." >&2
  exit "$INSTALL_EXIT"
fi

# --- 7. done -----------------------------------------------------------------
echo ""
echo "edz installed. Open a NEW terminal, then:"
echo ""
echo "    edz doctor --json          # full D1-D13 environment check"
echo "    edz bridge serve --daemon  # start the local bridge"
echo ""
echo "Chrome extension: install from the Chrome Web Store (preferred),"
echo "or load it unpacked from the edz-ads-extension-*.zip in the release."
echo ""
