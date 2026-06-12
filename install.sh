#!/usr/bin/env sh
# Install the /factory skill for Claude Code by symlinking this checkout into
# ~/.claude/skills/factory. Re-run safe; pass --copy to copy instead of symlink.
set -eu

SRC="$(cd "$(dirname "$0")" && pwd)"
DEST="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}/factory"
MODE="link"

[ "${1:-}" = "--copy" ] && MODE="copy"

mkdir -p "$(dirname "$DEST")"

if [ -e "$DEST" ] || [ -L "$DEST" ]; then
  printf '%s already exists. Remove it and re-run, or install manually.\n' "$DEST" >&2
  exit 1
fi

if [ "$MODE" = "copy" ]; then
  cp -R "$SRC" "$DEST"
  echo "Copied skill to $DEST"
else
  ln -s "$SRC" "$DEST"
  echo "Symlinked $DEST -> $SRC"
fi

echo "Done. Restart Claude Code and type /factory."
