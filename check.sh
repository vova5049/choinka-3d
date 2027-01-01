#!/bin/bash
set -eu
cd "$(dirname "$0")"
python3 pack.py
node tests/geometry.js
node tests/letters.js
node tests/cert.js
node tests/scan.js
tmp=$(mktemp -d)
cc -std=c11 -Wall -Werror -fsanitize=undefined tests/budget.c -lm -o "$tmp/budget"
"$tmp/budget"
trap 'rm -rf "$tmp"' EXIT
cc -std=c11 -Wall -Werror -fsanitize=undefined tests/render.c -lm -o "$tmp/render"
"$tmp/render"
cc -std=c11 -Wall -Werror -fsanitize=undefined tests/spatial.c -lm -o "$tmp/spatial"
"$tmp/spatial" > "$tmp/colors"
node tests/spatial.js "$tmp/colors"
cc -std=c11 -Wall -Werror -fsanitize=undefined tests/aa.c -lm -o "$tmp/aa"
"$tmp/aa" > "$tmp/aa-colors"
node tests/aa.js "$tmp/aa-colors"
cc -std=c11 -Wall -Werror -fsanitize=undefined tests/movie.c -lm -o "$tmp/movie"
"$tmp/movie"
python3 tests/discovery.py
python3 tests/budget.py
python3 tests/browser.py
python3 tests/jezyki.py
python3 tests/gallery.py
python3 tests/mapa3d.py
python3 tests/capture.py
