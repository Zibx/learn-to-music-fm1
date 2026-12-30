#!/bin/sh
# app/site.sh X.Y [PACKAGE] OUT: the pages the blog serves as /fm1/ (installer, browser version, words, the package) into
# OUT. PACKAGE: the release's own, from GitHub; without it one is built here
set -e
cd "$(dirname "$0")"
V=$1; OUT=$(eval "echo \${$#}"); [ $# = 3 ] && PKG=$2 || PKG=build/formo-$V.fwsc
[ $# = 3 ] || ./build.sh --release "$V"
./build.sh --web --release "$V"
B="${FM1_BASE:-$PWD/../base}"; PY="$B/.venv/bin/python"; [ -x "$PY" ] || PY=python3
"$PY" "$B/tools/make_site.py" "$PWD" "$PKG" "$V" build/site
URL=$(sed -n 's/^site = "\(.*\)"/\1/p' fm1.toml)
echo "<!doctype html><meta charset=utf-8><title>Formo: learn to music</title><meta http-equiv=refresh content=\"0;url=$URL\"><a href=\"$URL\">Formo: learn to music</a>" > build/site/index.html
# inside the post's frame: only the panel and its bar, in the blog's theme (dark unless it says light)
sed -i 's#</head>#<script>if (self !== top) { const r = document.documentElement, p = parent.document.documentElement, t = () => { r.dataset.theme = p.dataset.theme || "dark"; }; r.classList.add("framed"); t(); new MutationObserver(t).observe(p, { attributeFilter: ["data-theme"] }); }</script><style>.framed body { padding: 0; background: none; } .framed body > header, .framed .speak { display: none; }</style></head>#' build/site/emu/index.html
mkdir -p build/site/img; cp docs/img/*.png build/site/img/
node ../course/bundle.js; mkdir -p build/site/course; cp ../course/fm1-course.html build/site/course/index.html
mkdir -p "$OUT"; cp -r build/site/. "$OUT"; rm -f "$OUT/.nojekyll"
