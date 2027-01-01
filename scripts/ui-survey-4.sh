#!/bin/bash
# Investigate blank search page + redo palette test.
set -u
B="agent-browser"
BASE="https://shareonweb.vercel.app"
$B close >/dev/null 2>&1 || true
$B set viewport 1440 900 >/dev/null
$B set media light >/dev/null

echo "=== SEARCH PAGE ==="
$B open "$BASE/search/compress-images" >/dev/null
$B wait --load networkidle >/dev/null 2>&1
$B wait 2500 >/dev/null
$B screenshot /tmp/shots/search-2.png >/dev/null && echo "shot search-2"
echo "--- errors:"
$B errors 2>/dev/null | head -20
echo "--- console:"
$B console 2>/dev/null | head -20
echo "--- snapshot head:"
$B snapshot -c 2>/dev/null | head -25

echo "=== PALETTE ==="
$B open "$BASE/" >/dev/null
$B wait --load networkidle >/dev/null 2>&1
$B press Control+k >/dev/null 2>&1
$B wait 700 >/dev/null
$B snapshot -i -c 2>/dev/null | head -8
$B find role textbox click 2>/dev/null || true
$B type "compress" >/dev/null 2>&1
$B wait 1000 >/dev/null
$B screenshot /tmp/shots/palette-typed2.png >/dev/null && echo "shot palette-typed2"
$B close >/dev/null 2>&1
