#!/bin/bash
# Palette typing test done right: focus the input by role, then type.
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
$B find role textbox click --name "Type a command, a tool name, or a session code…" >/dev/null 2>&1 || $B click @input >/dev/null 2>&1 || true
$B type "compress" >/dev/null 2>&1
$B wait 1000 >/dev/null
$B screenshot /tmp/shots/palette-typed2.png >/dev/null && echo "shot palette-typed2"
$B snapshot -i -c 2>/dev/null | head -40
$B close >/dev/null 2>&1
