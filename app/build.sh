#!/bin/sh
# ./build.sh [--host | --web | --release X.Y]: the course's tables, then fm1-base's build (FM1_BASE, default the submodule base/)
set -e
cd "$(dirname "$0")"
B="${FM1_BASE:-$PWD/../base}"
node gen_course.js
B="$(cd "$B" && pwd)"
PY="$B/.venv/bin/python"; [ -x "$PY" ] || PY=python3
exec "$PY" "$B/tools/build.py" "$PWD" "$@"
