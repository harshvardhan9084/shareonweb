#!/bin/bash
# Palette test with exact ref interaction.
set -u
B="agent-browser"
BASE="https://shareonweb.vercel.app"
$B close >/dev/null 2>&1 || true
$B set viewport 1440 900 >/dev/null
$B set media light >/dev/null
$B open "$BASE/" >/dev/null
$B wait --load networkidle >/dev/null 2>&1
$B press Control+k >/dev/null 2>&1
$B wait 700 >/dev/null
$B click @e104 >/dev/null 2>&1 || true
$B wait 300 >/dev/null
$B type @e104 "compress" >/dev/null 2>&1
$B wait 1200 >/dev/null
$B screenshot /tmp/shots/palette-typed3.png >/dev/null && echo "shot palette-typed3"
echo "--- palette options after typing:"
$B snapshot -i -c 2>/dev/null | sed -n '1,25p'
$B close >/dev/null 2>&1
