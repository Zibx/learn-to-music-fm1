#!/bin/sh
# after ./build.sh --host: every page opened in every language, every page to play and song played, the controls
cd "$(dirname "$0")/.." || exit 1
O=$(mktemp -d); H=build/host/formo_host; rc=0
node tests/gen_tour.js > "$O/tour.txt"; for n in 1 2 3; do node tests/gen_tour.js $n > "$O/tour$n.txt"; done; node tests/gen_play.js > "$O/play.txt"; for n in 0 1 2 3; do node tests/gen_play.js $n > "$O/songs$n.txt"; done; node tests/gen_fun.js > "$O/fun.txt"; cp tests/basic.txt tests/short.txt tests/set.txt "$O/"
for t in tour tour1 tour2 tour3 play songs0 songs1 songs2 songs3 fun basic short set; do mkdir "$O/$t"; $H "$O/$t.txt" "$O/$t" > "$O/$t.log" 2>&1 & eval "p_$t=$!"; done
for t in tour tour1 tour2 tour3 play songs0 songs1 songs2 songs3 fun basic short set; do eval "wait \$p_$t" && echo "$t ok" || { rc=1; echo "$t failed"; grep -m5 FAIL "$O/$t.log"; }; done
echo "$O"; exit $rc
