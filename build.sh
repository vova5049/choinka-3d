#!/bin/bash
set -eu
cd "$(dirname "$0")"
if ! command -v idf.py >/dev/null; then
 export IDF_TOOLS_PATH=$HOME/.espressif/tools
 . ~/.espressif/v6.1.1/esp-idf/export.sh
fi
export IDF_TARGET=esp32c6
python3 pack.py
sed 's/<html lang="pl">/<html lang="pl" data-xiao>/' Choinka.html | gzip -n -9 > main/panel.gz
idf.py build
idf.py merge-bin -o choinka-c6.bin
cp build/choinka-c6.bin Choinka-C6.bin
cp build/choinka.bin Aktualizacja-C6.bin
python3 pack.py
