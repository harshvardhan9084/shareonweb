#!/bin/bash
# Visual survey of the production site (same code as local main).
set -u
mkdir -p /tmp/shots
B="agent-browser"
BASE="https://shareonweb.vercel.app"
$B close >/dev/null 2>&1 || true

shoot() { # $1 path  $2 name  $3 w  $4 h
  $B set viewport "$3" "$4" >/dev/null
  $B open "$BASE$1" >/dev/null
  $B wait --load networkidle >/dev/null 2>&1
  $B wait 1500 >/dev/null
  $B screenshot "/tmp/shots/$2.png" >/dev/null && echo "shot $2"
}

shoot "/" home-desktop 1440 900
shoot "/tools" tools-desktop 1440 900
shoot "/themes" themes-desktop 1440 900
shoot "/a11y-color-pairs" tool-desktop 1440 900
shoot "/" home-mobile 375 812
shoot "/a11y-color-pairs" tool-mobile 375 812
shoot "/tools" tools-mobile 375 812
shoot "/blog" blog-desktop 1440 900
$B close >/dev/null 2>&1
ls -la /tmp/shots/
