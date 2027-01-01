#!/bin/bash
# One-shot UI survey: boot dev server, warm routes, screenshot key surfaces.
set -u
cd /home/z/my-project
mkdir -p /tmp/shots

setsid nohup npx next dev -p 3000 > /tmp/dev.log 2>&1 < /dev/null &
SERVER_PID=$!

# Poll until home responds 200 (first Turbopack compile can be slow)
code=000
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 90 http://localhost:3000/ 2>/dev/null)
  [ "$code" = "200" ] && break
  sleep 5
done
echo "home: $code"
[ "$code" != "200" ] && { tail -30 /tmp/dev.log; exit 1; }

# Warm the routes we want to photograph (dev compiles on demand)
for p in /tools /themes /blog /a11y-color-pairs /search; do
  c=$(curl -s -o /dev/null -w "%{http_code}" --max-time 120 "http://localhost:3000$p")
  echo "warm $p: $c"
done

B="agent-browser"
$B close >/dev/null 2>&1 || true

shoot() { # $1 url  $2 name  $3 w  $4 h
  $B set viewport "$3" "$4" >/dev/null
  $B open "http://localhost:3000$1" >/dev/null
  $B wait --load networkidle >/dev/null 2>&1
  $B wait 1200 >/dev/null
  $B screenshot "/tmp/shots/$2.png" >/dev/null && echo "shot $2"
}

# Desktop pass
shoot "/" home-desktop 1440 900
shoot "/tools" tools-desktop 1440 900
shoot "/themes" themes-desktop 1440 900
shoot "/a11y-color-pairs" tool-desktop 1440 900

# Mobile pass
shoot "/" home-mobile 375 812
shoot "/a11y-color-pairs" tool-mobile 375 812
shoot "/tools" tools-mobile 375 812

$B close >/dev/null 2>&1
kill $SERVER_PID 2>/dev/null
ls -la /tmp/shots/
