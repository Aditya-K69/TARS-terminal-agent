#!/usr/bin/env sh
# Change this to your GitHub repo
REPO="Aditya-K69/TARS-terminal-agent"
set -eu

case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) echo "Unsupported OS" >&2; exit 1 ;;
esac
case "$(uname -m)" in
  arm64|aarch64) arch=arm64 ;;
  x86_64) arch=x64 ;;
  *) echo "Unsupported CPU" >&2; exit 1 ;;
esac

mkdir -p "$HOME/.local/bin"
curl -fSL "https://github.com/$REPO/releases/latest/download/tars-$os-$arch" -o "$HOME/.local/bin/tars.tmp"
chmod +x "$HOME/.local/bin/tars.tmp"
mv "$HOME/.local/bin/tars.tmp" "$HOME/.local/bin/tars"
echo "Installed to ~/.local/bin/tars (make sure that folder is in your PATH)"