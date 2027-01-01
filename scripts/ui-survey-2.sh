#!/bin/bash
# Interactive survey: dark mode, command palette, search results.
set -u
mkdir -p /tmp/shots
B="agent-browser"
BASE="https://shareonweb.vercel.app"
$B close >/dev/null 2>&1 || true

# --- Dark mode pass ---
$B set viewport 1440 900 >/dev/null
$B set media dark >/dev/null
$B open "$BASE/" >/dev/null
$B wait --load networkidle >/dev/null 2>&1
$B wait 1200 >/dev/null
$B screenshot /tmp/shots/home-dark.png >/dev/null && echo "shot home-dark"
$B open "$BASE/a11y-color-pairs" >/dev/null
$B wait --load networkidle >/dev/null 2>&1
$B wait 1200 >/dev/null
$B screenshot /tmp/shots/tool-dark.png >/dev/null && echo "shot tool-dark"

# --- Command palette (light) ---
$B set media light >/dev/null
$B open "$BASE/" >/dev/null
$B wait --load networkidle >/dev/null 2>&1
$B press Control+k >/dev/null 2>&1
$B wait 800 >/dev/null
$B screenshot /tmp/shots/palette-open.png >/dev/null && echo "shot palette-open"
$B type "compress" >/dev/null 2>&1
$B wait 900 >/dev/null
$B screenshot /tmp/shots/palette-typed.png >/dev/null && echo "shot palette-typed"
$B press Escape >/dev/null 2>&1

# --- Search results page ---
$B open "$BASE/?s=compress%20images" >/dev/null
$B wait --load networkidle >/dev/null 2>&1
$B wait 1200 >/dev/null
$B screenshot /tmp/shots/search-results.png >/dev/null && echo "shot search-results"
$B get url
$B close >/dev/null 2>&1
ls /tmp/shots/
