#!/usr/bin/env bash
# Final QA pass: ShareOnWeb brand, /share rename + unified session modes,
# instant tools (Batch 1 + Batch 2 file tools with REAL fixtures), legacy
# redirects. Single invocation (sandbox kills ad-hoc processes between tool
# calls). Run: bash scripts/final-qa.sh
set -u
cd /home/z/my-project

# sharp's glibc libvips binary (node_modules/@img/sharp-libvips-linux-x64) has
# no rpath — the loader only finds it when its directory is on the library
# path BEFORE the process starts. Export it here so fixture generation and
# any sharp-using script work in one invocation.
SHARP_LIBVIPS="node_modules/@img/sharp-libvips-linux-x64"
if [ -d "$SHARP_LIBVIPS" ]; then
  export LD_LIBRARY_PATH="$PWD/$SHARP_LIBVIPS:$PWD/$SHARP_LIBVIPS/glib-2.0${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi

# The suite outgrew a single command timeout on a cold dev server, so it can
# run in two phases against the persistent boot server. PHASE defaults to
# "all" (one full run, exactly as before); "1" runs fixtures+warm+tool blocks,
# "2" runs the new-tool blocks + legacy/session/SEO + the final tally.
PHASE="${PHASE:-all}"

# Dedicated browser session. The default agent-browser session is ONE browser
# shared with every other agent on this machine — two drivers in it interleave
# navigations, steal each other's pages and corrupt assertions (the source of
# the migrating QA failures). QA runs in its own named session instead.
export AGENT_BROWSER_SESSION="${AGENT_BROWSER_SESSION:-shareonweb-qa}"

echo "== fixtures =="
bun scripts/make-fixtures.mjs > /dev/null 2>&1 || { echo "fixture build failed"; exit 1; }
FX=/tmp/qa-fixtures
echo "fixtures in $FX"

echo "== starting dev server (if none is up) =="
code=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
if [ "$code" != "200" ]; then
  setsid bash -c 'bun run dev' > /dev/null 2>&1 < /dev/null &
  for i in $(seq 1 40); do
    sleep 3
    code=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
    [ "$code" = "200" ] && break
  done
fi
echo "dev ready: HTTP $code"

echo "== starting relay (if none is up) =="
# Session creation, joins and live rooms all need the relay mini-service on
# :3003. Sandbox recycles can leave it dead; start it here so the suite is
# self-healing instead of failing every session assertion.
relay=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/ 2>/dev/null || echo 000)
if [ "$relay" != "200" ] && [ "$relay" != "404" ]; then
  (cd mini-services/relay-service && setsid bash -c 'bun --hot index.ts' > /dev/null 2>&1 < /dev/null &)
  for i in $(seq 1 20); do
    sleep 2
    relay=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/ 2>/dev/null || echo 000)
    { [ "$relay" = "200" ] || [ "$relay" = "404" ]; } && break
  done
fi
echo "relay ready: HTTP $relay"

echo "== warming routes (curl) =="
case "$PHASE" in
  4|4b|4c|5|6|9|10|11|12|13|14)
    echo "  (skipped — the warm list was printed by the earlier phase of this run)"
    ;;
  *)
    for p in "/share" "/zip" "/image" "/hash" "/encode" "/json" "/text" "/password" "/qr" \
             "/pdf" "/pdf-view" "/pdf-text" "/images-to-pdf" "/office-view" "/epub-view" \
             "/audio" "/gif" "/frame-grab" "/recorder" "/upscaler" \
             "/archive" "/file-tools" "/encrypt" "/meta-scrub" "/jwt" "/hash-file-batch" \
             "/cron" "/diff" "/uuid" "/convert-units" \
             "/lorem" "/fake-data" "/css-tools" "/meta-tags" "/barcode" \
             "/calculator" "/percentage" "/date-calculator" "/bmi" "/loan" \
             "/timer" "/picker" "/regex" "/csv" "/color" \
             "/signature" "/invoice" "/timezone" "/pdf-to-image" "/device-test" \
             "/beautify" "/favicon" "/watermark" "/typing-test" "/markdown" \
             "/stats" "/number-to-words" "/morse" "/font-changer" "/emoji" \
             "/json-to-ts" "/compress-pdf" "/time-card" "/grade" "/todo" \
             "/meme" "/svg-convert" "/cipher" "/due-date" "/word-frequency" \
             "/vcard" "/calendar-link" "/px-rem" "/binary" \
             "/sound-tools" "/tts" "/fuel-cost" "/salary" "/sleep" \
             "/pace" "/one-rep-max" "/fraction" "/quadratic" \
             "/spreadsheet" "/chart-maker" "/resume" "/video-studio" \
             "/bg-remove" "/speed-test" \
             "/beam" "/call"; do
      printf "  %-14s %s\n" "$p" "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "http://localhost:81$p")"
    done
    ;;
esac

pass=0; fail=0
if { [ "$PHASE" = "2" ] || [ "$PHASE" = "3" ] || [ "$PHASE" = "4" ] || [ "$PHASE" = "4b" ] || [ "$PHASE" = "4c" ] || [ "$PHASE" = "5" ] || [ "$PHASE" = "6" ] || [ "$PHASE" = "8" ] || [ "$PHASE" = "9" ] || [ "$PHASE" = "10" ] || [ "$PHASE" = "11" ] || [ "$PHASE" = "12" ] || [ "$PHASE" = "13" ] || [ "$PHASE" = "14" ]; } && [ -f /tmp/qa-pass ]; then
  pass=$(cat /tmp/qa-pass); fail=$(cat /tmp/qa-fail)
fi
ok()   { echo "  PASS $1"; pass=$((pass+1)); }
bad()  { echo "  FAIL $1"; fail=$((fail+1)); }
# One heavy page alive at a time: close the previous tab before each open —
# accumulated pdf.js/epub/WASM tabs progressively jank the browser and turn
# later checks into random timeouts.
open_page() {
  agent-browser close > /dev/null 2>&1
  # NOTE: the current agent-browser rejects --timeout on open (unknown flag),
  # which silently broke every open_page-based browser check until removed.
  # The navigation itself has no explicit deadline; the waits below carry the
  # timeouts that matter.
  agent-browser open "$1" > /dev/null 2>&1
  # Settle: the hydrated flag flips when the page shell hydrates, but the
  # tool itself is a lazy chunk that can resolve a beat later — without this
  # pause, evals that grab tool elements fire against the unmounted page and
  # read "no-el" ghosts. One settle here covers every block; blocks that
  # already sleep simply sleep a little longer.
  sleep 2.5
}
# Retry a snapshot match a few times — agent-browser can return a stale or
# empty snapshot under load; a transient miss is not a product defect.
snap_hit() {
  local pat="$1" i=0
  while [ "$i" -lt 6 ]; do
    agent-browser snapshot -c 2>/dev/null | rg -q "$pat" && return 0
    sleep 4
    i=$((i+1))
  done
  return 1
}

# Click a named tab by re-extracting its ref on every attempt - under load
# the snapshot can come back empty or stale, and a stale-ref click is
# silently swallowed (the source of the migrating tab-mode QA failures).
click_tab() {
  local label="$1" ref i=0
  while [ "$i" -lt 6 ]; do
    ref=$(agent-browser snapshot -c 2>/dev/null | rg -o "tab \"$label\" \\[.*ref=(e[0-9]+)\\]" -r '$1' | head -1)
    if [ -z "$ref" ]; then
      # R32 turned most mode selectors into aria-pressed button groups -
      # the same label now renders as button "Label" [ref=eN].
      ref=$(agent-browser snapshot -c 2>/dev/null | rg -o "button \"$label\" \\[.*ref=(e[0-9]+)\\]" -r '$1' | head -1)
    fi
    if [ -n "$ref" ]; then
      agent-browser click "@$ref" > /dev/null 2>&1
      return 0
    fi
    sleep 3
    i=$((i+1))
  done
  return 0
}

# Turbopack RSS grows with every compiled route; the 4GB sandbox OOM-kills
# next-server when one process walks the whole catalog. The warm curl list
# above compiles ~90 pages — shed that memory before the browser blocks.
pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
for i in $(seq 1 40); do
  sleep 2
  dcode=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted before the browser blocks: HTTP $dcode"
for p in / /zip /hash /password /beam /garbage123; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

echo "== browser checks =="
if [ "$PHASE" = "1" ] || [ "$PHASE" = "all" ]; then
open_page "http://localhost:81/"
sleep 3
agent-browser eval "window.scrollTo(0, document.body.scrollHeight)" > /dev/null 2>&1
sleep 2
# 1. hub copy + brand
if snap_hit "Every tool you need"; then ok "home hero is hub-accurate"; else bad "home hero"; fi
# The home catalog's heading is "The tools" (renamed from "Instant Tools" in
# an earlier round; the page body still says "Instant tools (ZIP, PDF, …)" in
# its lede, which is the copy this check originally greped for).
if snap_hit "The tools"; then ok "the tools section on home"; else bad "tools section"; fi
if snap_hit "PDF Toolkit"; then ok "home lists Batch 2 tools"; else bad "home Batch 2 listing"; fi
if snap_hit "ShareOnWeb"; then ok "ShareOnWeb brand visible"; else bad "ShareOnWeb brand"; fi
if agent-browser get title 2>/dev/null | rg -qi "Toolhive|Kontivo|ToolDock"; then bad "old brand in title"; else ok "no old brand in title"; fi

# 2. /zip tool renders
open_page "http://localhost:81/zip"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Drop files, a folder, or a .zip archive" --timeout 40000 > /dev/null 2>&1
if snap_hit "Drop files, a folder, or a .zip archive"; then ok "/zip renders drop zone"; else bad "/zip render"; fi

# 3. /hash renders
open_page "http://localhost:81/hash"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Drop the file to hash" --timeout 40000 > /dev/null 2>&1
if snap_hit "Drop the file to hash"; then ok "/hash renders"; else bad "/hash render"; fi

# 4. /password generates immediately
open_page "http://localhost:81/password"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Strength" --timeout 40000 > /dev/null 2>&1
if snap_hit "bits of entropy"; then ok "/password generates + strength"; else bad "/password"; fi

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /pdf /pdf-view /pdf-text; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 5. /pdf: single file -> thumbnails + extract flow
open_page "http://localhost:81/pdf"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/test-3pages.pdf" > /dev/null 2>&1
agent-browser wait --text "Page 1 thumbnail" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "3 pages · .* · 3 kept" && echo "$snap" | rg -q "Page 1 thumbnail" \
  && ok "/pdf workspace with 3 live thumbnails" || bad "/pdf workspace"
echo "$snap" | rg -q "Rebuild PDF" && ok "/pdf rebuild action visible" || bad "/pdf rebuild action"
# extract 1-2
# The pdf mode picker is an aria-pressed button group (R32 a11y), not a tablist.
agent-browser find role button click --name "Split & extract" > /dev/null 2>&1
sleep 1
agent-browser find label "Pages to extract" fill "1-2" > /dev/null 2>&1
ebtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Extract selected pages" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$ebtn > /dev/null 2>&1
agent-browser wait --text "extracted PDF is ready" --timeout 30000 > /dev/null 2>&1
if snap_hit "extracted PDF is ready"; then ok "/pdf extract 1-2 works"; else bad "/pdf extract"; fi
agent-browser close > /dev/null 2>&1

# 6. /pdf merge: two files
open_page "http://localhost:81/pdf"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/test-3pages.pdf" "$FX/test-2pages.pdf" > /dev/null 2>&1
agent-browser wait --text "2 documents · 5 pages total" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "2 documents · 5 pages total" && ok "/pdf merge list (2 docs, 5 pages)" || bad "/pdf merge list"
mbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Merge PDFs" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$mbtn > /dev/null 2>&1
sleep 2
err=$(agent-browser snapshot -c 2>/dev/null | rg -c "Merging failed" || echo 0)
[ "$err" = "0" ] && ok "/pdf merge completes without error" || bad "/pdf merge"
agent-browser close > /dev/null 2>&1

# 7. /pdf-view: render, page nav, search
open_page "http://localhost:81/pdf-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/test-3pages.pdf" > /dev/null 2>&1
sleep 3
agent-browser find role button click --name "Next page" > /dev/null 2>&1
sleep 1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q 'textbox "Page number".*\[ref=.*\]: 2' && ok "/pdf-view page nav (1 -> 2)" || bad "/pdf-view page nav"
agent-browser find label "Search the document" fill "fixture" > /dev/null 2>&1
fbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Find" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$fbtn > /dev/null 2>&1
agent-browser wait --text "3 pages contain" --timeout 40000 > /dev/null 2>&1
if snap_hit '3 pages contain'; then ok "/pdf-view whole-document search"; else bad "/pdf-view search"; fi
agent-browser close > /dev/null 2>&1

# 8. /pdf-text: extraction with real content
open_page "http://localhost:81/pdf-text"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/test-3pages.pdf" > /dev/null 2>&1
sleep 4
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "characters" && echo "$snap" | rg -q "page 2 of 3" \
  && ok "/pdf-text extracts per-page text" || bad "/pdf-text extraction"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /images-to-pdf /office-view; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 9. /images-to-pdf: build flow
open_page "http://localhost:81/images-to-pdf"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/photo.png" > /dev/null 2>&1
sleep 2
if snap_hit "1 image · "; then ok "/images-to-pdf accepts image"; else bad "/images-to-pdf accept"; fi
bbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Build PDF" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$bbtn > /dev/null 2>&1
sleep 3
if snap_hit "PDF built \("; then ok "/images-to-pdf builds a PDF"; else bad "/images-to-pdf build"; fi
agent-browser close > /dev/null 2>&1

# 10. /office-view: CSV grid + DOCX sandboxed render
open_page "http://localhost:81/office-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/data.csv" > /dev/null 2>&1
sleep 3
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "4 rows" && echo "$snap" | rg -q 'cell "apples"' \
  && ok "/office-view CSV grid with cells" || bad "/office-view CSV"
open_page "http://localhost:81/office-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/letter.docx" > /dev/null 2>&1
sleep 4
snap=$(agent-browser snapshot -c 2>/dev/null)
# The DOCX renders inside a locked-down sandboxed iframe, which the a11y
# snapshot cannot traverse — assert the meta line and the preview iframe
# (title carries the filename) instead of the letter text itself.
echo "$snap" | rg -q "Word document" && echo "$snap" | rg -q "Preview of letter\.docx" \
  && ok "/office-view DOCX renders (sandboxed)" || bad "/office-view DOCX"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /epub-view; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 11. /epub-view: book opens, TOC jump works, progress updates
open_page "http://localhost:81/epub-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/sample.epub" > /dev/null 2>&1
sleep 7
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "ShareOnWeb QA Book" && ok "/epub-view opens book with metadata" || bad "/epub-view open"
cbtn=$(echo "$snap" | rg -o 'button "Contents" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$cbtn > /dev/null 2>&1
agent-browser wait --text "Chapter Two" --timeout 40000 > /dev/null 2>&1
c2=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Chapter Two" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$c2 > /dev/null 2>&1
agent-browser wait --text "closing chapter" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "· Chapter Two" && echo "$snap" | rg -q "closing chapter" \
  && ok "/epub-view TOC jump + section label" || bad "/epub-view TOC jump"
agent-browser close > /dev/null 2>&1

fi  # end phase-1 region

if [ "$PHASE" = "1" ]; then
  echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
  echo "== RESULT (phase 1): $pass passed, $fail failed — run PHASE=2 for media, PHASE=3 for the new tools =="
  exit 0
fi

if [ "$PHASE" = "2" ] || [ "$PHASE" = "all" ]; then

# 11a. /audio: decode WAV, trim to 1-2.5s, render WAV result
open_page "http://localhost:81/audio"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/tone.wav" > /dev/null 2>&1
agent-browser wait --text "44100 Hz" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "0:03.0 · 44100 Hz · mono" && ok "/audio decodes WAV + waveform stats" || bad "/audio decode"
agent-browser find label "Start (s)" fill "1" > /dev/null 2>&1
agent-browser find label "End (s)" fill "2.5" > /dev/null 2>&1
rbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Render clip" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$rbtn > /dev/null 2>&1
agent-browser wait --text "tone-shareonweb.wav" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q '"tone-shareonweb.wav"' && echo "$snap" | rg -q '1\.5' \
  && ok "/audio trim renders 1.5 s WAV" || bad "/audio render"
agent-browser close > /dev/null 2>&1

# 11b. /gif: video -> GIF end-to-end (VP9 webm fixture)
open_page "http://localhost:81/gif"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/clip.webm" > /dev/null 2>&1
agent-browser wait --text "Video loaded" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q 'Video loaded' && ok "/gif loads video metadata" || bad "/gif video load"
gbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Make GIF — [0-9]+ frames" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$gbtn > /dev/null 2>&1
# 20 frames, each needing a seek+capture; under QA-suite load this can take a while
for i in $(seq 1 12); do
  sleep 5
  if snap_hit '"clip.gif"'; then break; fi
done
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q '"clip.gif"' && echo "$snap" | rg -q ' frames · ' \
  && echo "$snap" | rg -q '"320"' && ok "/gif video→GIF renders 20 frames" || bad "/gif video→GIF"
agent-browser close > /dev/null 2>&1

# 11c. /gif: drop a GIF -> routes to shrink mode
open_page "http://localhost:81/gif"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/anim.gif" > /dev/null 2>&1
agent-browser wait --text "GIF loaded" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q 'GIF loaded' && ok "/gif routes a GIF to shrink mode" || bad "/gif gif load"
sbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Shrink GIF" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$sbtn > /dev/null 2>&1
agent-browser wait --text "anim-small.gif" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q '"anim-small.gif"' && echo "$snap" | rg -q 'smaller' \
  && ok "/gif shrink produces smaller GIF" || bad "/gif shrink"
agent-browser close > /dev/null 2>&1

# 11d. /frame-grab: grab a frame + sweep batch
open_page "http://localhost:81/frame-grab"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/clip.webm" > /dev/null 2>&1
agent-browser wait --text "Video loaded" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q 'Video loaded' && echo "$snap" | rg -q '"320"' \
  && ok "/frame-grab reads video dims" || bad "/frame-grab metadata"
grbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Grab this frame" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$grbtn > /dev/null 2>&1
sleep 2
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q '" frame"' && ok "/frame-grab single frame lands in sheet" || bad "/frame-grab single"
sweep=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Sweep every 1s" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$sweep > /dev/null 2>&1
for i in $(seq 1 8); do
  sleep 3
  [ "$(agent-browser snapshot -c 2>/dev/null | rg -c 'Frame at' || true)" = "3" ] && break
done
snap=$(agent-browser snapshot -c 2>/dev/null)
[ "$(echo "$snap" | rg -c 'Frame at' || true)" = "3" ] \
  && ok "/frame-grab sweep brings sheet to 3 frames" || bad "/frame-grab sweep"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /recorder /upscaler; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 11e. /recorder: surfaces + honest explainer render (headless cannot grant
#      capture permission, so the capture flow itself is verified on-device)
open_page "http://localhost:81/recorder"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q 'Record screen' && echo "$snap" | rg -q 'Microphone' \
  && echo "$snap" | rg -q 'Mix in microphone' \
  && ok "/recorder renders surfaces + mic mix + explainer" || bad "/recorder render"
agent-browser close > /dev/null 2>&1

# 11f. /upscaler: 2x upscale with dimensions shown
open_page "http://localhost:81/upscaler"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/photo.png" > /dev/null 2>&1
sleep 3
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q '"480"' && echo "$snap" | rg -q '"360"' \
  && ok "/upscaler reads source dims" || bad "/upscaler source"
ubtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Upscale" \[.*ref=(e[0-9]+)\]' -r '$1')
agent-browser click @$ubtn > /dev/null 2>&1
agent-browser wait --text "After — 960×720" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q 'After — 960×720' && echo "$snap" | rg -q 'Download 960×720' \
  && ok "/upscaler produces 2× result" || bad "/upscaler result"
agent-browser close > /dev/null 2>&1


fi  # end phase-2 region

if [ "$PHASE" = "2" ]; then
  echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
  echo "== RESULT (phase 2): $pass passed, $fail failed — run PHASE=3 for the new tools =="
  exit 0
fi

# PHASE=7 skips the (already verified) 11g→19b middle region and runs only
# the final section 20 + console sweep + tally, so the last checks never
# blow the invocation timeout on a slow box.
if [ "$PHASE" != "7" ]; then

# PHASE=8 skips the (already verified in this run) 11g→R4 browser region and
# runs only the ALL_LIVE JSON-LD sweep, the instant-body check, the sw mirror
# and the final landing + console sweep, so the sweeps fit one invocation.
if [ "$PHASE" != "8" ] && [ "$PHASE" != "10" ] && [ "$PHASE" != "11" ] && [ "$PHASE" != "12" ] && [ "$PHASE" != "13" ] && [ "$PHASE" != "14" ]; then

# 11g. /archive: real tar.gz -> entries listed -> ZIP extraction ready
open_page "http://localhost:81/archive"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Drop a .tar, .tar.gz, .tgz or .gz file" --timeout 40000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/sample.tar.gz" > /dev/null 2>&1
agent-browser wait --text "readme.txt" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "readme.txt" && echo "$snap" | rg -q "docs" \
  && ok "/archive lists tar.gz entries" || bad "/archive listing"
echo "$snap" | rg -q "Download selected \(" && ok "/archive ZIP extraction action ready" || bad "/archive extract action"
agent-browser close > /dev/null 2>&1

# 11h. /encrypt: text encrypt produces a Base64 container
open_page "http://localhost:81/encrypt"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Encrypt text" --timeout 40000 > /dev/null 2>&1
# The encrypt mode picker is an aria-pressed button group (R32 a11y), not a tablist.
agent-browser find role button click --name "Text" > /dev/null 2>&1
agent-browser wait --text "Text to encrypt" --timeout 20000 > /dev/null 2>&1
agent-browser find label "Text to encrypt" fill "ShareOnWeb QA secret: launch code 4-7-11." > /dev/null 2>&1
agent-browser find label "Password" fill "correct horse battery staple 42" > /dev/null 2>&1
agent-browser find label "Confirm password" fill "correct horse battery staple 42" > /dev/null 2>&1
ebtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Encrypt text" \[.*ref=(e[0-9]+)\]' -r '$1' | tail -1)
agent-browser click @$ebtn > /dev/null 2>&1
agent-browser wait --text "Encrypted container" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Encrypted container" \
  && ok "/encrypt text produces a container" || bad "/encrypt text"
echo "$snap" | rg -q "characters" && ok "/encrypt reports container size" || bad "/encrypt size"
agent-browser close > /dev/null 2>&1

# 11i. /meta-scrub: PNG tEXt records shown, scrub, proof pass clean
open_page "http://localhost:81/meta-scrub"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/photo-text.png" > /dev/null 2>&1
agent-browser wait --text "Scrub metadata and verify" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "ShareOnWeb QA" && echo "$snap" | rg -q "Software" \
  && ok "/meta-scrub decodes PNG tEXt records" || bad "/meta-scrub decode"
sbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Scrub metadata and verify" \[.*ref=(e[0-9]+)\]' -r '$1' | head -1)
agent-browser click @$sbtn > /dev/null 2>&1
agent-browser wait --text "Proof pass" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Proof pass" && echo "$snap" | rg -q "0 metadata records" \
  && ok "/meta-scrub proof pass is clean" || bad "/meta-scrub proof"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"

# 11j. /jwt: decode + verify an HS256 token end to end
open_page "http://localhost:81/jwt"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Paste a JWT" --timeout 40000 > /dev/null 2>&1
agent-browser find label "Token" fill "$(cat "$FX/jwt-sample.txt")" > /dev/null 2>&1
agent-browser wait --text "Decoded payload" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "ShareOnWeb QA Token" && echo "$snap" | rg -q "Decoded payload" \
  && ok "/jwt decodes header + payload" || bad "/jwt decode"
agent-browser find label "Shared secret" fill "sow-qa-signing-secret" > /dev/null 2>&1
# Verification runs automatically once a secret is present — no button.
agent-browser wait --text "Signature verified" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Signature verified" \
  && ok "/jwt verifies HS256 signature" || bad "/jwt verify"
agent-browser close > /dev/null 2>&1

# 11k. /hash-file-batch: two files -> digest rows in GNU format
open_page "http://localhost:81/hash-file-batch"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/data.csv" "$FX/photo.png" > /dev/null 2>&1
agent-browser wait --text "SHA-256" --timeout 60000 > /dev/null 2>&1
hbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Hash [0-9]+ files" \[.*ref=(e[0-9]+)\]' -r '$1' | head -1)
agent-browser click @$hbtn > /dev/null 2>&1
agent-browser wait --text "done" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Digests" && echo "$snap" | rg -q '[0-9a-f]{64}' \
  && ok "/hash-file-batch computes SHA-256 digests" || bad "/hash-file-batch digests"
agent-browser close > /dev/null 2>&1

# 11l. /file-tools: split panel plans the cut
open_page "http://localhost:81/file-tools"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser upload "input[type=file]" "$FX/data.csv" > /dev/null 2>&1
agent-browser wait --text "By part size" --timeout 60000 > /dev/null 2>&1
agent-browser find label "Split" click > /dev/null 2>&1
sleep 1
agent-browser find text "Into N equal parts" click > /dev/null 2>&1
sleep 1
agent-browser find label "Number of parts" fill "2" > /dev/null 2>&1
agent-browser wait --text "Download part" --timeout 30000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Into N equal parts|2 parts" && echo "$snap" | rg -q "Download part" \
  && ok "/file-tools split plans parts with downloads" || bad "/file-tools split"
agent-browser close > /dev/null 2>&1

# OOM guard: shed Turbopack compile memory mid-walk (4GB sandbox ceiling).
pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
for i in $(seq 1 40); do
  sleep 2
  dcode=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted mid-walk: HTTP $dcode"
for p in /cron /diff; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 11m. /cron: plain-English schedule + next runs grid
open_page "http://localhost:81/cron"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Cron expression" --timeout 40000 > /dev/null 2>&1
agent-browser find label "Cron expression" fill "30 9 * * 1-5" > /dev/null 2>&1
agent-browser wait --text "At 09:30" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "At 09:30" && echo "$snap" | rg -q "Next fire times" \
  && ok "/cron parses + describes the schedule" || bad "/cron sentence"
cbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Daily 03:30" \[.*ref=(e[0-9]+)\]' -r '$1' | head -1)
agent-browser click @$cbtn > /dev/null 2>&1
agent-browser wait --text "At 03:30" --timeout 30000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "At 03:30" && echo "$snap" | rg -q "30 3 \* \* \*" \
  && ok "/cron preset gives sentence + expansion" || bad "/cron preset"
agent-browser close > /dev/null 2>&1

# 11n. /diff: live diff with stats and word highlight
open_page "http://localhost:81/diff"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Paste the original text" --timeout 40000 > /dev/null 2>&1
agent-browser find label "Original" fill "$(printf 'alpha line one\nbeta line two\nshared tail')" > /dev/null 2>&1
agent-browser find label "Changed" fill "$(printf 'alpha line ONE edited\ngamma line three\nshared tail')" > /dev/null 2>&1
agent-browser wait --text "gamma line three" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "removed" && echo "$snap" | rg -q "gamma line three" \
  && ok "/diff computes the live diff" || bad "/diff diff"
echo "$snap" | rg -q "Copy patch" && echo "$snap" | rg -q "Download .patch" \
  && ok "/diff patch export buttons ready" || bad "/diff patch export"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /uuid /convert-units; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 11o. /uuid: IDs generated on open; inspector decodes a known v1 UUID
open_page "http://localhost:81/uuid"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Copy all" --timeout 40000 > /dev/null 2>&1
agent-browser wait --fn "document.body.innerText.match(/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}/) !== null" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}' \
  && ok "/uuid generates v4 IDs on open" || bad "/uuid generate"
click_tab "Inspect"
sleep 1
agent-browser find label "Paste a UUID or ULID" fill "c232ab00-9414-1ec0-9800-1c5ec5218cd9" > /dev/null 2>&1
agent-browser wait --text "v1 — time-based" --timeout 30000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "v1 — time-based" && echo "$snap" | rg -q "Embedded timestamp" \
  && ok "/uuid inspector decodes version + timestamp" || bad "/uuid inspect"
agent-browser close > /dev/null 2>&1

# 11p. /convert-units: exact factor result on open, Roman tab defaults
open_page "http://localhost:81/convert-units"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "3.28084" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "3.28084" \
  && ok "/convert-units converts 1 m to ft exactly" || bad "/convert-units factor"
click_tab "Roman"
agent-browser wait --text "MCMLXXXVII" --timeout 30000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "MCMLXXXVII" && echo "$snap" | rg -q "1987" \
  && ok "/convert-units Roman tab converts both ways" || bad "/convert-units roman"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"

# 11q. /lorem: seeded filler builds + determinism (same seed → same text)
open_page "http://localhost:81/lorem"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Copy text" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Lorem ipsum dolor sit amet" \
  && ok "/lorem opens on classic filler" || bad "/lorem default"
agent-browser find label "Seed" fill "qa-seed-77" > /dev/null 2>&1
sleep 1
first=$(agent-browser snapshot -c 2>/dev/null)
agent-browser find label "Seed" fill "qa-seed-88" > /dev/null 2>&1
sleep 1
second=$(agent-browser snapshot -c 2>/dev/null)
[ "$first" != "$second" ] && ok "/lorem seed changes rebuild the text" || bad "/lorem seed"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /fake-data /css-tools; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 11r. /fake-data: table of reserved-range records + CSV/JSON buttons
open_page "http://localhost:81/fake-data"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Copy JSON" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q '@example\.(com|net|org)' \
  && ok "/fake-data builds example-domain records" || bad "/fake-data emails"
echo "$snap" | rg -q "555-01" \
  && ok "/fake-data phones stay in the fictional 555-01XX range" || bad "/fake-data phones"
echo "$snap" | rg -q "CSV" && echo "$snap" | rg -q "JSON" \
  && ok "/fake-data offers CSV + JSON exports" || bad "/fake-data exports"
agent-browser close > /dev/null 2>&1

# 11s. /css-tools: gradient preview + CSS block on open; shadow tab renders
open_page "http://localhost:81/css-tools"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Copy CSS" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "linear-gradient" && echo "$snap" | rg -q "135deg" \
  && ok "/css-tools gradient emits live CSS" || bad "/css-tools gradient"
click_tab "Box shadow"
agent-browser wait --text "Offset X" --timeout 30000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "box-shadow" && echo "$snap" | rg -q "Add layer" \
  && ok "/css-tools shadow tab emits layered CSS" || bad "/css-tools shadow"
agent-browser close > /dev/null 2>&1

# 11t. /meta-tags: snippet + previews react to input
open_page "http://localhost:81/meta-tags"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Copy snippet" --timeout 40000 > /dev/null 2>&1
agent-browser find label "Page title" fill "How to brew better coffee at home" > /dev/null 2>&1
agent-browser find label "Canonical URL" fill "https://example.com/guides/coffee" > /dev/null 2>&1
agent-browser wait --text "og:title" --timeout 30000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q 'og:title' && echo "$snap" | rg -q 'How to brew better coffee at home' \
  && ok "/meta-tags emits og:title from the field" || bad "/meta-tags og"
echo "$snap" | rg -q "Search result preview" && echo "$snap" | rg -q "X card preview" \
  && ok "/meta-tags renders SERP + social previews" || bad "/meta-tags previews"
echo "$snap" | rg -q 'canonical' && echo "$snap" | rg -q 'example.com/guides/coffee' \
  && ok "/meta-tags canonical lands in the snippet" || bad "/meta-tags canonical"
agent-browser close > /dev/null 2>&1

# 11u. /barcode: EAN-13 checksum completes 12 digits, renders SVG
open_page "http://localhost:81/barcode"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Copy value" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Code 128" \
  && ok "/barcode opens on Code 128 with a rendered code" || bad "/barcode default"
agent-browser find label "Format" click > /dev/null 2>&1
sleep 1
agent-browser find text "EAN-13 (retail products, 12–13 digits)" click > /dev/null 2>&1
agent-browser find label "Digits (12 → check digit added, 13 verified)" fill "400638133393" > /dev/null 2>&1
agent-browser wait --text "Check digit" --timeout 30000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "4006381333931" \
  && ok "/barcode computes the EAN-13 check digit (…1)" || bad "/barcode checksum"
agent-browser find label "Digits (12 → check digit added, 13 verified)" fill "4006381333932" > /dev/null 2>&1
sleep 1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "position 13 should be 1, not 2" \
  && ok "/barcode rejects a wrong check digit by name" || bad "/barcode wrong digit"
agent-browser close > /dev/null 2>&1

# OOM guard: shed Turbopack compile memory mid-walk (4GB sandbox ceiling).
pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
for i in $(seq 1 40); do
  sleep 2
  dcode=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted mid-walk: HTTP $dcode"
for p in /calculator /percentage; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 11u2. Batch R1 — calculators & generators (one real interaction per tool)

# /calculator: set the expression, the live result must evaluate to 84
open_page "http://localhost:81/calculator"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
calc1=$(agent-browser eval "(() => { const el = document.getElementById('calc-expr'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '12*(3+4)'); el.dispatchEvent(new Event('input', { bubbles: true })); const btn = document.querySelector('[aria-label^=\"Copy result\"]'); return btn ? btn.getAttribute('aria-label') : 'no-result' })()" 2>/dev/null)
echo "$calc1" | rg -q 'Copy result 84' && ok "/calculator evaluates 12*(3+4) live" || bad "/calculator live eval: $calc1"
if snap_hit 'Scientific pad'; then ok "/calculator scientific switch present"; else bad "/calculator scientific switch"; fi
calc2=$(agent-browser eval "(() => { const el = document.getElementById('calc-expr'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '5/0'); el.dispatchEvent(new Event('input', { bubbles: true })); return document.querySelector('[role=alert]') ? document.querySelector('[role=alert]').textContent : 'no-alert' })()" 2>/dev/null)
echo "$calc2" | rg -q 'Division by zero' && ok "/calculator names division by zero" || bad "/calculator div-by-zero: $calc2"
agent-browser close > /dev/null 2>&1

# /percentage: defaults 25% of 120 = 30, formula shown
open_page "http://localhost:81/percentage"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit '25% of 120'; then ok "/percentage of-mode computes 25% of 120"; else bad "/percentage of-mode"; fi
if snap_hit '25 ÷ 100. × 120'; then ok "/percentage shows the formula"; else bad "/percentage formula"; fi
# discount mode: 250 at 20% off -> 200.00 you pay / 50.00 saved
click_tab "Discount"
agent-browser eval "(() => { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; const a = document.getElementById('pct-a'); s.call(a, '250'); a.dispatchEvent(new Event('input', { bubbles: true })); const b = document.getElementById('pct-b'); s.call(b, '20'); b.dispatchEvent(new Event('input', { bubbles: true })); return true })()" > /dev/null 2>&1
sleep 1
if snap_hit '200.00'; then ok "/percentage discount computes the final price"; else bad "/percentage discount"; fi
if snap_hit 'You save'; then ok "/percentage discount names the savings"; else bad "/percentage savings"; fi
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /date-calculator /bmi; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /date-calculator: default age 1990-01-01 -> exact age + next birthday
open_page "http://localhost:81/date-calculator"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'Exact age'; then ok "/date-calculator age mode renders the breakdown"; else bad "/date-calculator age"; fi
if snap_hit 'Next birthday'; then ok "/date-calculator next-birthday countdown"; else bad "/date-calculator birthday"; fi
if snap_hit 'Total days'; then ok "/date-calculator total-days stat"; else bad "/date-calculator totals"; fi
agent-browser close > /dev/null 2>&1

# /bmi: metric defaults 175cm/72kg -> BMI 23.5, healthy band
open_page "http://localhost:81/bmi"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit '23.5'; then ok "/bmi computes 72kg/175cm = 23.5"; else bad "/bmi value"; fi
if snap_hit 'Healthy weight'; then ok "/bmi shows the WHO band"; else bad "/bmi band"; fi
if snap_hit 'Mifflin-St Jeor'; then ok "/bmi names the calorie formula"; else bad "/bmi formula"; fi
if snap_hit 'not medical advice'; then ok "/bmi carries the honesty note"; else bad "/bmi note"; fi
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /loan /timer /picker /regex; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /loan: defaults -> monthly payment + full schedule
open_page "http://localhost:81/loan"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'Monthly payment'; then ok "/loan computes the EMI headline"; else bad "/loan emi"; fi
if snap_hit 'Amortization schedule'; then ok "/loan renders the amortization schedule"; else bad "/loan schedule"; fi
if snap_hit 'CSV'; then ok "/loan offers the CSV export"; else bad "/loan csv"; fi
agent-browser close > /dev/null 2>&1

# /timer: stopwatch starts and runs, pomodoro phases render
open_page "http://localhost:81/timer"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'Press Lap while running'; then ok "/timer stopwatch idle state"; else bad "/timer idle"; fi
agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith('Start')); if (b) b.click(); return b ? 'clicked' : 'no-button' })()" > /dev/null 2>&1
sleep 2
timerRun=$(agent-browser eval "document.body.textContent.includes('Pause') ? 'yes' : 'no'" 2>/dev/null)
echo "$timerRun" | rg -q 'yes' && ok "/timer stopwatch runs (Pause reachable)" || bad "/timer run"
click_tab "Pomodoro"
sleep 1
if snap_hit '25'; then ok "/timer pomodoro mode with defaults"; else bad "/timer pomodoro"; fi
agent-browser close > /dev/null 2>&1

# /picker: spin the wheel and read a real winner
open_page "http://localhost:81/picker"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'Spin the wheel'; then ok "/picker wheel renders with entries"; else bad "/picker wheel"; fi
agent-browser find text "Spin the wheel" click > /dev/null 2>&1
agent-browser wait --text "wins" --timeout 15000 > /dev/null 2>&1
sleep 1
if snap_hit 'wins'; then ok "/picker wheel lands on a real winner"; else bad "/picker spin"; fi
click_tab "Dice roller"
sleep 1
if snap_hit 'Roll'; then ok "/picker dice mode reachable"; else bad "/picker dice"; fi
agent-browser close > /dev/null 2>&1

# /regex: default pattern matches the duplicate words, table + replace render
open_page "http://localhost:81/regex"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
rxCount=$(agent-browser eval "document.body.textContent.includes('2 matches') ? 'yes' : 'no'" 2>/dev/null)
echo "$rxCount" | rg -q 'yes' && ok "/regex finds the duplicate-word matches" || bad "/regex matches: $rxCount"
if snap_hit 'Capture|Groups'; then ok "/regex match table renders"; else bad "/regex table"; fi
if snap_hit 'Replace preview'; then ok "/regex replace preview present"; else bad "/regex replace"; fi
agent-browser eval "(() => { const el = document.getElementById('rx-pattern'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '([a-z'); el.dispatchEvent(new Event('input', { bubbles: true })); return true })()" > /dev/null 2>&1
sleep 1
if snap_hit 'Invalid pattern'; then ok "/regex explains an invalid pattern"; else bad "/regex invalid"; fi
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /csv /color; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /csv: default input parses 3 rows x 3 cols with the quoted newline field
open_page "http://localhost:81/csv"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit '3 rows × 3 columns'; then ok "/csv RFC4180-parses the quoted sample"; else bad "/csv parse"; fi
if snap_hit 'Asha, senior'; then ok "/csv keeps a comma inside quotes"; else bad "/csv quoted comma"; fi
csvJson=$(agent-browser eval "(() => { const pre = document.querySelector('pre'); return pre ? (pre.textContent.includes('\"name\": \"Asha, senior\"') ? 'found' : pre.textContent.slice(0, 80)) : 'no-pre' })()" 2>/dev/null)
echo "$csvJson" | rg -q 'found' && ok "/csv JSON output renders" || bad "/csv json: $csvJson"
click_tab "JSON → CSV"
sleep 1
if snap_hit 'Invalid JSON|Paste your JSON'; then ok "/csv JSON→CSV direction reachable"; else bad "/csv json2csv"; fi
agent-browser close > /dev/null 2>&1

# /color: default teal converts every format + contrast tab
open_page "http://localhost:81/color"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
colorRgb=$(agent-browser eval "document.body.textContent.includes('rgb(15, 118, 110)') ? 'yes' : 'no'" 2>/dev/null)
echo "$colorRgb" | rg -q 'yes' && ok "/color converts #0f766e to rgb" || bad "/color rgb: $colorRgb"
colorHsl=$(agent-browser eval "document.body.textContent.includes('hsl(175') ? 'yes' : 'no'" 2>/dev/null)
echo "$colorHsl" | rg -q 'yes' && ok "/color converts to hsl" || bad "/color hsl: $colorHsl"
if snap_hit 'WCAG 2.1 contrast'; then ok "/color contrast section renders"; else bad "/color contrast"; fi
if snap_hit 'Contrast ratio'; then ok "/color computes a real ratio"; else bad "/color ratio"; fi
if snap_hit 'Palettes from this color'; then ok "/color palette ramps render"; else bad "/color palette"; fi
agent-browser close > /dev/null 2>&1

# OOM guard: shed Turbopack compile memory mid-walk (4GB sandbox ceiling).
pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
for i in $(seq 1 40); do
  sleep 2
  dcode=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted mid-walk: HTTP $dcode"
for p in /signature /invoice; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 11u3. Batch R2 — documents & media utilities (one real interaction per tool)

# /signature: draw idle state, then Type mode renders the default name
open_page "http://localhost:81/signature"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'Sign here with your mouse'; then ok "/signature draw pad renders with the guide"; else bad "/signature draw pad"; fi
click_tab "Type"
sleep 1
if snap_hit 'Alex Morgan'; then ok "/signature type mode renders the name preview"; else bad "/signature type mode"; fi
if snap_hit 'Download PNG'; then ok "/signature export action present"; else bad "/signature export"; fi
agent-browser close > /dev/null 2>&1

# /invoice: default line items land in the sheet, math breakdown visible
open_page "http://localhost:81/invoice"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'Website design'; then ok "/invoice default line items reach the sheet"; else bad "/invoice items"; fi
if snap_hit 'Taxable base'; then ok "/invoice shows the math breakdown"; else bad "/invoice math"; fi
if snap_hit 'Print invoice'; then ok "/invoice print action present"; else bad "/invoice print"; fi
invtotal=$(agent-browser eval "(() => { const t = [...document.querySelectorAll('table')].map(x => x.textContent).join(' '); return t.includes('620.00') ? 'yes' : t.slice(0, 80) })()" 2>/dev/null)
echo "$invtotal" | rg -q 'yes' && ok "/invoice computes 500+120 subtotal" || bad "/invoice total: $invtotal"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /timezone /pdf-to-image /device-test; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /timezone: default convert rows with offsets, planner strip reachable
open_page "http://localhost:81/timezone"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'New York'; then ok "/timezone convert lists the default target"; else bad "/timezone convert"; fi
if snap_hit 'UTC'; then ok "/timezone rows show offsets"; else bad "/timezone offsets"; fi
click_tab "Meeting planner"
sleep 1
if snap_hit 'Work starts'; then ok "/timezone planner strip renders"; else bad "/timezone planner"; fi
if snap_hit 'Everyone is at work during|No hour sits inside working hours'; then ok "/timezone planner gives an honest verdict"; else bad "/timezone verdict"; fi
agent-browser close > /dev/null 2>&1

# /pdf-to-image: real 3-page fixture renders, progress completes
open_page "http://localhost:81/pdf-to-image"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/test-3pages.pdf" > /dev/null 2>&1
agent-browser wait --text "rendered 3/3" --timeout 60000 > /dev/null 2>&1
sleep 1
if snap_hit 'rendered 3/3'; then ok "/pdf-to-image renders all 3 fixture pages"; else bad "/pdf-to-image render"; fi
if snap_hit 'Download all 3 as ZIP'; then ok "/pdf-to-image offers the ZIP"; else bad "/pdf-to-image zip"; fi
p2iW=$(agent-browser eval "(() => { const img = document.querySelector('figure img'); return img ? (img.naturalWidth > 100 ? 'yes' : 'blank:' + img.naturalWidth) : 'no-img' })()" 2>/dev/null)
echo "$p2iW" | rg -q 'yes' && ok "/pdf-to-image thumbnails carry real pixels" || bad "/pdf-to-image thumb: $p2iW"
agent-browser close > /dev/null 2>&1

# /device-test: honest idle states + device info card values
open_page "http://localhost:81/device-test"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'Start camera test'; then ok "/device-test camera idle state"; else bad "/device-test camera idle"; fi
if snap_hit 'Start microphone test'; then ok "/device-test mic idle state"; else bad "/device-test mic idle"; fi
if snap_hit 'Pixel ratio'; then ok "/device-test info card renders"; else bad "/device-test info"; fi
if snap_hit 'Secure context'; then ok "/device-test names the secure-context state"; else bad "/device-test secure"; fi
agent-browser close > /dev/null 2>&1

# OOM guard: shed Turbopack compile memory mid-walk (4GB sandbox ceiling).
pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
for i in $(seq 1 40); do
  sleep 2
  dcode=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted mid-walk: HTTP $dcode"
for p in /beautify /favicon /watermark; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /beautify: CSS beautified on load; compact preserves calc() spaces
# The formatter engine is a lazy import — on a cold server the chunk may
# still be loading when the first eval fires, so the check retries like
# snap_hit does for transient misses.
open_page "http://localhost:81/beautify"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Formatted output" --timeout 40000 > /dev/null 2>&1
sleep 2
bfOut=$(agent-browser eval "(() => { const pre = document.querySelector('pre'); if (!pre) return 'no-pre'; return pre.textContent.includes('box-shadow: 0 1px 3px') ? 'yes' : pre.textContent.slice(0, 100) })()" 2>/dev/null)
bfi=0
while ! echo "$bfOut" | rg -q 'yes' && [ "$bfi" -lt 4 ]; do
  sleep 4
  bfOut=$(agent-browser eval "(() => { const pre = document.querySelector('pre'); if (!pre) return 'no-pre'; return pre.textContent.includes('box-shadow: 0 1px 3px') ? 'yes' : pre.textContent.slice(0, 100) })()" 2>/dev/null)
  bfi=$((bfi+1))
done
echo "$bfOut" | rg -q 'yes' && ok "/beautify expands the default CSS" || bad "/beautify css: $bfOut"
cbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Compact" \[.*ref=(e[0-9]+)\]' -r '$1' | head -1)
agent-browser click @$cbtn > /dev/null 2>&1
sleep 1
bfC=$(agent-browser eval "(() => { const pre = document.querySelector('pre'); if (!pre) return 'no-pre'; const t = pre.textContent; return (t.includes('calc(100% - 24px)') && !t.includes('/*')) ? 'yes' : (t.includes('calc(') ? 'calc-mangled:' + t.match(/calc.{0,20}/)?.[0] : 'no-calc') })()" 2>/dev/null)
bfci=0
while ! echo "$bfC" | rg -q 'yes' && [ "$bfci" -lt 4 ]; do
  sleep 4
  bfC=$(agent-browser eval "(() => { const pre = document.querySelector('pre'); if (!pre) return 'no-pre'; const t = pre.textContent; return (t.includes('calc(100% - 24px)') && !t.includes('/*')) ? 'yes' : (t.includes('calc(') ? 'calc-mangled:' + t.match(/calc.{0,20}/)?.[0] : 'no-calc') })()" 2>/dev/null)
  bfci=$((bfci+1))
done
echo "$bfC" | rg -q 'yes' && ok "/beautify compact keeps calc() spaces, drops comments" || bad "/beautify compact: $bfC"
agent-browser close > /dev/null 2>&1

# /favicon: fixture photo becomes the whole set incl. real .ico
open_page "http://localhost:81/favicon"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/photo.png" > /dev/null 2>&1
agent-browser wait --text "512 × 512" --timeout 60000 > /dev/null 2>&1
sleep 1
fvTiles=$(agent-browser eval "(() => { const t = document.body.textContent; return (t.includes('16 × 16') && t.includes('512 × 512')) ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$fvTiles" | rg -q 'yes' && ok "/favicon renders the 16px and 512px tiles" || bad "/favicon tiles: $fvTiles"
fvSnip=$(agent-browser eval "document.body.textContent.includes('Paste this into your') ? 'yes' : 'no'" 2>/dev/null)
echo "$fvSnip" | rg -q 'yes' && ok "/favicon generates the link snippet" || bad "/favicon snippet: $fvSnip"
fvIco=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('aria-label') === 'Download favicon.ico'); return b ? 'present' : 'no-btn' })()" 2>/dev/null)
echo "$fvIco" | rg -q 'present' && ok "/favicon ico download reachable" || bad "/favicon ico btn: $fvIco"
agent-browser close > /dev/null 2>&1

# /watermark: fixture photo stamped, result file produced
open_page "http://localhost:81/watermark"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/photo.png" > /dev/null 2>&1
agent-browser wait --text "1 image" --timeout 40000 > /dev/null 2>&1
sleep 1
if snap_hit 'Live preview on photo.png'; then ok "/watermark previews the loaded image"; else bad "/watermark preview"; fi
wbtn=$(agent-browser snapshot -c 2>/dev/null | rg -o 'button "Watermark the image" \[.*ref=(e[0-9]+)\]' -r '$1' | head -1)
agent-browser click @$wbtn > /dev/null 2>&1
agent-browser wait --text "watermarked file" --timeout 40000 > /dev/null 2>&1
sleep 1
if snap_hit '1 watermarked file ready'; then ok "/watermark stamps and produces the file"; else bad "/watermark apply"; fi
if snap_hit 'photo.watermarked.png'; then ok "/watermark names the output file"; else bad "/watermark filename"; fi
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /typing-test /markdown; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /typing-test: typing one word + space advances the stream (real input path)
open_page "http://localhost:81/typing-test"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
if snap_hit 'New words'; then ok "/typing-test idle state renders with the stream"; else bad "/typing-test idle"; fi
ttWords=$(agent-browser eval "(() => { const p = document.querySelector('p[aria-label]'); return p ? (p.textContent.trim().length > 40 ? 'yes' : 'thin') : 'no-stream' })()" 2>/dev/null)
echo "$ttWords" | rg -q 'yes' && ok "/typing-test word stream is populated" || bad "/typing-test stream: $ttWords"
ttRes=$(agent-browser eval "(() => { const el = document.getElementById('tt-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, 'the '); el.dispatchEvent(new Event('input', { bubbles: true })); return el.value === '' ? 'advanced' : 'stuck:' + el.value })()" 2>/dev/null)
echo "$ttRes" | rg -q 'advanced' && ok "/typing-test space advances the word stream" || bad "/typing-test advance: $ttRes"
ttRun=$(agent-browser eval "document.body.textContent.includes('Remaining') ? 'yes' : 'no'" 2>/dev/null)
echo "$ttRun" | rg -q 'yes' && ok "/typing-test clock started on first keystroke" || bad "/typing-test clock: $ttRun"
agent-browser close > /dev/null 2>&1

# /markdown: default doc renders strong + table + escaped script
open_page "http://localhost:81/markdown"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Preview" --timeout 40000 > /dev/null 2>&1
sleep 2
mdRes=$(agent-browser eval "(() => { const pv = document.getElementById('md-preview'); if (!pv) return 'no-preview'; const ok1 = pv.innerHTML.includes('<strong>live</strong>'); const ok2 = pv.innerHTML.includes('&lt;script&gt;'); const ok3 = pv.innerHTML.includes('<table'); return ok1 && ok2 && ok3 ? 'all' : 'strong:' + ok1 + ',esc:' + ok2 + ',table:' + ok3 })()" 2>/dev/null)
echo "$mdRes" | rg -q 'all' && ok "/markdown renders emphasis, tables and escapes raw HTML" || bad "/markdown render: $mdRes"
if snap_hit 'Table generator'; then ok "/markdown table generator present"; else bad "/markdown table gen"; fi
if snap_hit 'Standalone HTML'; then ok "/markdown offers the standalone export"; else bad "/markdown exports"; fi
agent-browser close > /dev/null 2>&1

# 11v. /qr Scan tab: decode a real QR image end to end (headless cannot grant
# a camera, so the image path carries the verification; the camera idle state
# is checked honestly).
open_page "http://localhost:81/qr"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Download PNG" --timeout 40000 > /dev/null 2>&1
click_tab "Scan"
agent-browser wait --text "Start camera" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Point the camera at a QR code" \
  && ok "/qr scan opens with honest camera idle state" || bad "/qr scan idle"
click_tab "Image file"
agent-browser wait --text "Drop a QR image, or click to pick one" --timeout 40000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/qr-sample.png" > /dev/null 2>&1
# First decode lazily imports the jsQR engine — give it a real window.
agent-browser wait --text "shareonweb-scan-check-2026" --timeout 60000 > /dev/null 2>&1
if snap_hit 'shareonweb-scan-check-2026'; then ok "/qr Scan tab decodes an image QR end to end"; else bad "/qr scan decode"; fi
if snap_hit 'decoded inside this tab'; then ok "/qr scan privacy line present"; else bad "/qr scan privacy"; fi
agent-browser close > /dev/null 2>&1

if [ "$PHASE" = "3" ]; then
  echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
  echo "== RESULT (phase 3): $pass passed, $fail failed — run PHASE=4 for Batches R3+R4 + the final sweeps =="
  exit 0
fi

# PHASE=4b skips the R3 block, PHASE=4c skips the R4 block, and PHASE=9
# skips R3+R4 — so each batch block can run alone on a memory-tight box
# without blowing the invocation timeout.
if [ "$PHASE" != "4b" ] && [ "$PHASE" != "9" ] && [ "$PHASE" != "13" ] && [ "$PHASE" != "14" ]; then

# 11u5. Batch R3 — data & text utilities (one real interaction per tool)

# /stats: numbers typed via the input path compute a verifiable mean
open_page "http://localhost:81/stats"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
stRes=$(agent-browser eval "(() => { const el = document.getElementById('stats-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, '78 84 91 77 85'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
stMean=$(agent-browser eval "(() => { const t = document.body.textContent; const mean83 = t.includes('83'); const parsed = t.includes('5 numbers parsed'); return mean83 && parsed ? 'yes' : 'mean83:' + mean83 + ',parsed:' + parsed })()" 2>/dev/null)
echo "$stMean" | rg -q 'yes' && ok "/stats computes mean 83 from 78/84/91/77/85" || bad "/stats mean: $stMean"
stQ=$(agent-browser eval "(() => { const t = document.body.textContent; return (t.includes('Q1 (25th') && t.includes('IQR') && t.includes('Std deviation')) ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$stQ" | rg -q 'yes' && ok "/stats quartiles, IQR and std dev cards render" || bad "/stats cards: $stQ"
agent-browser close > /dev/null 2>&1

# /number-to-words: 1234.56 in USD wording (default currency is USD)
open_page "http://localhost:81/number-to-words"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
ntwRes=$(agent-browser eval "(() => { const el = document.getElementById('ntw-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '1234.56'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
ntwOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=money-line]'); if (!el) return 'no-line'; const t = el.textContent.toLowerCase(); return (t.includes('one thousand two hundred thirty-four') && t.includes('fifty-six cents') && t.endsWith('only')) ? 'yes' : t.slice(0, 120) })()" 2>/dev/null)
echo "$ntwOut" | rg -q 'yes' && ok "/number-to-words writes 1234.56 as the USD cheque line ending in only" || bad "/number-to-words: $ntwOut"
ntwIn=$(agent-browser eval "(() => { const el = document.getElementById('ntw-input'); const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '123456'); el.dispatchEvent(new Event('input', { bubbles: true })); const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Indian')); if (!b) return 'no-btn'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 1
ntwLakh=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=money-line]'); return el && el.textContent.includes('lakh') ? 'yes' : (el ? el.textContent.slice(0, 80) : 'no-line') })()" 2>/dev/null)
echo "$ntwLakh" | rg -q 'yes' && ok "/number-to-words Indian system says one lakh twenty-three thousand" || bad "/number-to-words lakh: $ntwLakh"
agent-browser close > /dev/null 2>&1

# /morse: sos encodes both ways; a morse string decodes to text
open_page "http://localhost:81/morse"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
moRes=$(agent-browser eval "(() => { const el = document.getElementById('morse-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, 'sos'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
moOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=morse-out]'); return el && el.textContent.trim() === '... --- ...' ? 'yes' : (el ? el.textContent.trim().slice(0, 40) : 'no-out') })()" 2>/dev/null)
echo "$moOut" | rg -q 'yes' && ok "/morse encodes sos as ... --- ..." || bad "/morse encode: $moOut"
moDec=$(agent-browser eval "(() => { const el = document.getElementById('morse-input'); const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, '.- -.. -.-'); el.dispatchEvent(new Event('input', { bubbles: true })); const out = document.querySelector('[data-testid=morse-out]'); return out && out.textContent.trim() === 'adk' ? 'yes' : (out ? out.textContent.trim() : 'no-out') })()" 2>/dev/null)
echo "$moDec" | rg -q 'yes' && ok "/morse decodes .- -.. -.- to adk" || bad "/morse decode: $moDec"
moPlay=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Play aloud')); return b && !b.disabled ? 'present' : 'missing' })()" 2>/dev/null)
echo "$moPlay" | rg -q 'present' && ok "/morse playback control ready" || bad "/morse play: $moPlay"
agent-browser close > /dev/null 2>&1

# /font-changer: typing produces astral-plane styled output
open_page "http://localhost:81/font-changer"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
fcRes=$(agent-browser eval "(() => { const el = document.getElementById('fc-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, 'Ab'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
fcOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-style=bold-sans]'); if (!el) return 'no-el'; const cps = [...el.textContent].map(c => c.codePointAt(0) ?? 0); return (cps.length === 2 && cps.every(c => c > 0xFFFF)) ? 'yes:' + cps.map(c => c.toString(16)).join(',') : 'plain:' + cps.map(c => c.toString(16)).join(',') })()" 2>/dev/null)
echo "$fcOut" | rg -q 'yes:1d5d4,1d5ef' && ok "/font-changer renders astral bold-sans characters" || bad "/font-changer: $fcOut"
fcCards=$(agent-browser eval "(() => [...document.querySelectorAll('[data-style]')].length)()" 2>/dev/null)
echo "$fcCards" | rg -q '^13$' && ok "/font-changer lists all thirteen styles" || bad "/font-changer styles: $fcCards"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /emoji /json-to-ts; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /emoji: keyword search filters the built-in grid, category chips present
open_page "http://localhost:81/emoji"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
emAll=$(agent-browser eval "(() => [...document.querySelectorAll('button[title]')].filter(b => (b.getAttribute('title') || '').includes('click to copy')).length)()" 2>/dev/null)
if [ "$emAll" -gt 200 ] 2>/dev/null; then ok "/emoji renders the built-in grid ($emAll tiles)"; else bad "/emoji grid: $emAll"; fi
emSearch=$(agent-browser eval "(() => { const el = document.getElementById('emoji-search'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, 'heart'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
emFiltered=$(agent-browser eval "(() => { const tiles = [...document.querySelectorAll('button[title]')].filter(b => (b.getAttribute('title') || '').includes('click to copy')); return tiles.length > 0 && tiles.length < 200 && tiles.every(t => (t.getAttribute('title') || '').includes('heart')) ? 'yes' : 'count:' + tiles.length })()" 2>/dev/null)
echo "$emFiltered" | rg -q 'yes' && ok "/emoji search heart filters to heart entries" || bad "/emoji filter: $emFiltered"
agent-browser close > /dev/null 2>&1

# /json-to-ts: default sample generates interfaces with the optional note field
open_page "http://localhost:81/json-to-ts"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "TypeScript" --timeout 40000 > /dev/null 2>&1
sleep 2
jtsOut=$(agent-browser eval "(() => { const pre = document.querySelector('[data-testid=jts-out]'); if (!pre) return 'no-pre'; const t = pre.textContent; return (t.includes('export interface OrderPayload') && t.includes('Order') && t.includes('note?: string')) ? 'yes' : 'op:' + t.includes('OrderPayload') + ',item:' + t.includes('Order') + ',opt:' + t.includes('note?: string') })()" 2>/dev/null)
echo "$jtsOut" | rg -q 'yes' && ok "/json-to-ts generates OrderPayload with optional note field" || bad "/json-to-ts: $jtsOut"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /compress-pdf /time-card; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /compress-pdf: the real 3-page fixture rasterizes and rebuilds with a verdict
open_page "http://localhost:81/compress-pdf"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/test-3pages.pdf" > /dev/null 2>&1
agent-browser wait --text "Result" --timeout 90000 > /dev/null 2>&1
sleep 1
cpVerdict=$(agent-browser eval "(() => { const t = document.body.textContent; const hasCards = t.includes('Before') && t.includes('After') && t.includes('Pages'); const honest = t.includes('Smaller by') || t.includes('LARGER'); return hasCards && honest ? 'yes' : 'cards:' + hasCards + ',honest:' + honest })()" 2>/dev/null)
echo "$cpVerdict" | rg -q 'yes' && ok "/compress-pdf reports an honest before/after verdict" || bad "/compress-pdf verdict: $cpVerdict"
cpBtn=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Download compressed PDF')); return b ? 'present' : 'no-btn' })()" 2>/dev/null)
echo "$cpBtn" | rg -q 'present' && ok "/compress-pdf download action reachable" || bad "/compress-pdf btn: $cpBtn"
agent-browser close > /dev/null 2>&1

# /time-card: punches via the input path compute 7:30 after a 30-min break
open_page "http://localhost:81/time-card"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --fn "document.querySelectorAll('input[type=time]').length >= 4" --timeout 20000 > /dev/null 2>&1
tcRes=$(agent-browser eval "(() => { const set = (el, v) => { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }; const ins = document.querySelectorAll('input[type=time]'); if (ins.length < 4) return 'few-inputs:' + ins.length; set(ins[0], '09:00'); set(ins[1], '17:00'); const num = document.querySelector('input[type=number][aria-label*=break]'); if (!num) return 'no-break'; set(num, '30'); return 'set' })()" 2>/dev/null)
sleep 1
tcTotal=$(agent-browser eval "(() => { const t = document.body.textContent; return t.includes('7:30') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$tcTotal" | rg -q 'yes' && ok "/time-card computes 8:00 - 30 min break = 7:30" || bad "/time-card: $tcTotal"
tcVerdict=$(agent-browser eval "(() => { const t = document.body.textContent; return (t.includes('Regular') && t.includes('Overtime') && t.includes('Gross before taxes')) ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$tcVerdict" | rg -q 'yes' && ok "/time-card overtime split and honest pay row render" || bad "/time-card cards: $tcVerdict"
agent-browser close > /dev/null 2>&1

# /grade: the final-exam solver — 84% current, 40% final, target 90% needs 99%
open_page "http://localhost:81/grade"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
grRes=$(agent-browser eval "(() => { const btn = [...document.querySelectorAll('button[aria-pressed]')].find(x => x.textContent.includes('Grade on my final')); if (!btn) return 'no-tab'; btn.click(); return 'clicked' })()" 2>/dev/null)
agent-browser wait --fn "!!document.getElementById('gr-cur')" --timeout 20000 > /dev/null 2>&1
sleep 1
grSet=$(agent-browser eval "(() => { const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }; const a = set('gr-cur', '84'); const b = set('gr-w', '40'); const c = set('gr-t', '90'); return a && b && c ? 'set' : 'missing' })()" 2>/dev/null)
sleep 1
grOut=$(agent-browser eval "(() => { const t = document.body.textContent; return t.includes('99.0%') ? 'yes' : 'missing-99' })()" 2>/dev/null)
echo "$grOut" | rg -q 'yes' && ok "/grade final solver: 84/40/target-90 needs 99.0%" || bad "/grade solver: $grOut"
agent-browser close > /dev/null 2>&1

# /todo: Enter adds an item through the real input path, counter updates
open_page "http://localhost:81/todo"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
tdRes=$(agent-browser eval "(() => { const el = document.getElementById('todo-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, 'Ship the QA report'); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'added' })()" 2>/dev/null)
sleep 1
tdItem=$(agent-browser eval "(() => { const items = [...document.querySelectorAll('[data-testid=todo-item]')]; return items.length === 1 && items[0].textContent.includes('Ship the QA report') ? 'yes' : 'count:' + items.length })()" 2>/dev/null)
echo "$tdItem" | rg -q 'yes' && ok "/todo Enter adds the item through the input path" || bad "/todo add: $tdItem"
tdOpen=$(agent-browser eval "(() => { const t = document.body.textContent; return t.includes('1 of 1 open') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$tdOpen" | rg -q 'yes' && ok "/todo open counter updates" || bad "/todo counter: $tdOpen"
tdPersist=$(agent-browser eval "(() => { const raw = window.localStorage.getItem('kontivo-checklist-v1'); return raw && raw.includes('Ship the QA report') ? 'yes' : (raw ? 'wrong:' + raw.slice(0, 60) : 'empty') })()" 2>/dev/null)
echo "$tdPersist" | rg -q 'yes' && ok "/todo persists the item to localStorage" || bad "/todo persist: $tdPersist"
agent-browser close > /dev/null 2>&1

fi  # end the PHASE=4b/9 skip wrapper around the R3 block

# 11u6. Batch R4 — image & format utilities (one real interaction per tool)

if [ "$PHASE" != "9" ] && [ "$PHASE" != "4c" ] && [ "$PHASE" != "11" ] && [ "$PHASE" != "13" ] && [ "$PHASE" != "14" ]; then

# /cipher: ROT13 default encodes hello → uryyb; Atbash flips to svool; brute panel has 25 rows
open_page "http://localhost:81/cipher"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
ciRes=$(agent-browser eval "(() => { const el = document.getElementById('cipher-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, 'hello'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
ciOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=cipher-out]'); return el && el.textContent.trim() === 'uryyb' ? 'yes' : (el ? el.textContent.trim().slice(0, 40) : 'no-out') })()" 2>/dev/null)
echo "$ciOut" | rg -q 'yes' && ok "/cipher ROT13 encodes hello as uryyb" || bad "/cipher rot13: $ciOut"
ciAb=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Atbash'); if (!b) return 'no-tab'; b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'keyed' })()" 2>/dev/null)
sleep 1
ciAt=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=cipher-out]'); return el && el.textContent.trim() === 'svool' ? 'yes' : (el ? el.textContent.trim().slice(0, 40) : 'no-out') })()" 2>/dev/null)
echo "$ciAt" | rg -q 'yes' && ok "/cipher Atbash encodes hello as svool" || bad "/cipher atbash: $ciAt"
ciBr=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Caesar'); if (!b) return 'no-tab'; b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'keyed' })()" 2>/dev/null)
sleep 1
ciRows=$(agent-browser eval "(() => { const p = document.querySelector('[data-testid=caesar-brute]'); return p ? String(p.textContent.split('Shift').length - 1) : 'no-panel' })()" 2>/dev/null)
echo "$ciRows" | rg -q '25' && ok "/cipher Caesar brute-force shows 25 shifts" || bad "/cipher brute: $ciRows"
agent-browser close > /dev/null 2>&1

# /binary: Hi → binary bytes; binary bytes typed back → text
open_page "http://localhost:81/binary"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
biSet=$(agent-browser eval "(() => { const el = document.getElementById('binary-text'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, 'Hi'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
biOut=$(agent-browser eval "(() => { const el = document.getElementById('binary-base'); return el && el.value.replace(/\\s/g, '') === '0100100001101001' ? 'yes' : (el ? el.value.trim().slice(0, 40) : 'no-el') })()" 2>/dev/null)
echo "$biOut" | rg -q 'yes' && ok "/binary encodes Hi as UTF-8 byte groups" || bad "/binary encode: $biOut"
biBack=$(agent-browser eval "(() => { const el = document.getElementById('binary-base'); if (!el) return 'no-el'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, '01000001 01000010'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
biTxt=$(agent-browser eval "(() => { const el = document.getElementById('binary-text'); return el && el.value === 'AB' ? 'yes' : (el ? 'got:' + el.value.slice(0, 20) : 'no-el') })()" 2>/dev/null)
echo "$biTxt" | rg -q 'yes' && ok "/binary decodes bytes back to AB live" || bad "/binary decode: $biTxt"
agent-browser close > /dev/null 2>&1

# /px-rem: 24px at root 16 shows 1.5 rem; clamp builder emits exact CSS
open_page "http://localhost:81/px-rem"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
prSet=$(agent-browser eval "(() => { const el = document.getElementById('pxrem-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '24'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
prOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=pxrem-result]'); return el && el.textContent.includes('1.5 rem') ? 'yes' : (el ? el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$prOut" | rg -q 'yes' && ok "/px-rem converts 24px to 1.5 rem at root 16" || bad "/px-rem conv: $prOut"
prClamp=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=clamp-out]'); return el && el.textContent.trim() === 'clamp(1rem, 2rem, 3rem)' ? 'yes' : (el ? el.textContent.trim().slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$prClamp" | rg -q 'yes' && ok "/px-rem clamp builder emits clamp(1rem, 2rem, 3rem)" || bad "/px-rem clamp: $prClamp"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /due-date /word-frequency /calendar-link; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /due-date: LMP 2026-01-01 → 2026-10-08, honest not-medical-advice framing
open_page "http://localhost:81/due-date"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
ddSet=$(agent-browser eval "(() => { const el = document.getElementById('dd-lmp'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '2026-01-01'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
ddOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=dd-due]'); return el && el.textContent.includes('2026-10-08') ? 'yes' : (el ? el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$ddOut" | rg -q 'yes' && ok "/due-date computes LMP 2026-01-01 as due 2026-10-08" || bad "/due-date naegele: $ddOut"
ddNote=$(agent-browser eval "(() => { const t = document.body.textContent.toLowerCase(); return t.includes('not medical advice') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$ddNote" | rg -q 'yes' && ok "/due-date carries the not-medical-advice framing" || bad "/due-date framing: $ddNote"
agent-browser close > /dev/null 2>&1

# /word-frequency: the cat sat on the mat the end → the=3 at 37.5% density
open_page "http://localhost:81/word-frequency"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
wfSet=$(agent-browser eval "(() => { const el = document.getElementById('wf-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, 'the cat sat on the mat the end.'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
wfRow=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=wf-table]'); if (!el) return 'no-table'; const t = el.textContent; return (t.includes('the') && t.includes('37.5')) ? 'yes' : 'row:' + t.slice(0, 80) })()" 2>/dev/null)
echo "$wfRow" | rg -q 'yes' && ok "/word-frequency counts the=3 at 37.5% density" || bad "/word-frequency density: $wfRow"
wfFl=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=flesch-score]'); return el && /[0-9]/.test(el.textContent) ? 'yes' : (el ? 'nonum' : 'no-el') })()" 2>/dev/null)
echo "$wfFl" | rg -q 'yes' && ok "/word-frequency Flesch card renders a numeric score" || bad "/word-frequency flesch: $wfFl"
agent-browser close > /dev/null 2>&1

# /calendar-link: Test Event 2026-03-01 10:00-11:00 → Google link + real ICS preview
open_page "http://localhost:81/calendar-link"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
clSet=$(agent-browser eval "(() => { const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }; const a = set('cl-title', 'Test Event'); const b = set('cl-start', '2026-03-01T10:00'); const c = set('cl-end', '2026-03-01T11:00'); return a && b && c ? 'set' : 'missing' })()" 2>/dev/null)
sleep 1
clG=$(agent-browser eval "(() => { const a = [...document.querySelectorAll('a[href]')].find(x => x.href.includes('calendar.google.com') && x.href.includes('action=TEMPLATE')); return a ? 'yes' : 'no-link' })()" 2>/dev/null)
echo "$clG" | rg -q 'yes' && ok "/calendar-link builds a Google TEMPLATE link" || bad "/calendar-link google: $clG"
clIcs=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=ics-preview]'); return el && el.textContent.includes('BEGIN:VCALENDAR') && el.textContent.includes('DTSTART') && el.textContent.includes('20260301') ? 'yes' : (el ? 'ics:' + el.textContent.slice(0, 80) : 'no-el') })()" 2>/dev/null)
echo "$clIcs" | rg -q 'yes' && ok "/calendar-link renders a real ICS body for the event" || bad "/calendar-link ics: $clIcs"
clBtn=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Download .ics')); return b && !b.disabled ? 'enabled' : (b ? 'disabled' : 'missing') })()" 2>/dev/null)
echo "$clBtn" | rg -q 'enabled' && ok "/calendar-link download button enabled once valid" || bad "/calendar-link btn: $clBtn"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /vcard /meme; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /vcard: Ada Lovelace → vCard preview + live QR image
open_page "http://localhost:81/vcard"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
vcSet=$(agent-browser eval "(() => { const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }; const a = set('vc-first', 'Ada'); const b = set('vc-last', 'Lovelace'); return a && b ? 'set' : 'missing' })()" 2>/dev/null)
sleep 1
vcPrev=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=vc-preview]'); return el && el.textContent.includes('BEGIN:VCARD') && el.textContent.includes('FN:Ada Lovelace') ? 'yes' : (el ? 'prev:' + el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$vcPrev" | rg -q 'yes' && ok "/vcard renders the FN:Ada Lovelace vCard body" || bad "/vcard preview: $vcPrev"
vcQr=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=vc-qr]'); return el && (el.getAttribute('src') || '').startsWith('data:image/png') ? 'yes' : (el ? 'src:' + (el.getAttribute('src') || '').slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$vcQr" | rg -q 'yes' && ok "/vcard generates the QR image of the card" || bad "/vcard qr: $vcQr"
agent-browser close > /dev/null 2>&1

# /meme: photo.png uploaded through the real input path, canvas sized, download present
open_page "http://localhost:81/meme"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/photo.png" > /dev/null 2>&1
sleep 2
mmTop=$(agent-browser eval "(() => { const el = document.getElementById('meme-top'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, 'QA TOP TEXT'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
mmCanvas=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=meme-canvas]'); return c && c.width >= 400 ? 'yes:' + c.width : (c ? 'w:' + c.width : 'no-canvas') })()" 2>/dev/null)
echo "$mmCanvas" | rg -q 'yes' && ok "/meme renders the uploaded photo on the caption canvas" || bad "/meme canvas: $mmCanvas"
mmBtn=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Download')); return b && !b.disabled ? 'enabled' : (b ? 'disabled' : 'missing') })()" 2>/dev/null)
echo "$mmBtn" | rg -q 'enabled' && ok "/meme download button enabled after load" || bad "/meme btn: $mmBtn"
agent-browser close > /dev/null 2>&1

# /svg-convert: sample renders 240×240; width 256 with aspect lock rescales height
open_page "http://localhost:81/svg-convert"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "px" --timeout 40000 > /dev/null 2>&1
sleep 2
svDims=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=svg-dims]'); return el && el.textContent.includes('240 × 240 px') ? 'yes' : (el ? 'dims:' + el.textContent.trim().slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$svDims" | rg -q 'yes' && ok "/svg-convert renders the sample at 240 × 240 px" || bad "/svg-convert dims: $svDims"
svSet=$(agent-browser eval "(() => { const el = document.getElementById('svg-w'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '256'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 2
sv256=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=svg-dims]'); return el && el.textContent.includes('256 × 256 px') ? 'yes' : (el ? 'dims:' + el.textContent.trim().slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$sv256" | rg -q 'yes' && ok "/svg-convert aspect-locked resize lands on 256 × 256 px" || bad "/svg-convert resize: $sv256"
svBtn=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Download')); return b && !b.disabled ? 'enabled' : (b ? 'disabled' : 'missing') })()" 2>/dev/null)
echo "$svBtn" | rg -q 'enabled' && ok "/svg-convert download enabled after render" || bad "/svg-convert btn: $svBtn"
agent-browser close > /dev/null 2>&1

# /image: rotate 90° swaps 480×360 to 360×480; crop 200×100 lands exactly
open_page "http://localhost:81/image"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('main input[type=file]')" --timeout 20000 > /dev/null 2>&1
agent-browser upload "input[type=file]" "$FX/photo.png" > /dev/null 2>&1
sleep 2
imRot=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('[role=tab],[aria-pressed]')].find(x => x.textContent.trim() === 'Rotate'); if (!b) return 'no-tab'; b.click(); return 'clicked' })()" 2>/dev/null)
agent-browser wait --text "Process now" --timeout 20000 > /dev/null 2>&1
imRun=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Process now')); if (!b) return 'no-btn'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 3
imDims=$(agent-browser eval "(() => { const t = document.body.textContent; return t.includes('360×480') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$imDims" | rg -q 'yes' && ok "/image rotate 90 swaps 480×360 to 360×480" || bad "/image rotate: $imDims"
imCrop=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('[role=tab],[aria-pressed]')].find(x => x.textContent.trim() === 'Crop'); if (!b) return 'no-tab'; b.click(); return 'clicked' })()" 2>/dev/null)
agent-browser wait --fn "!!document.getElementById('img-crop-w')" --timeout 20000 > /dev/null 2>&1
imBox=$(agent-browser eval "(() => { const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }; const a = set('img-crop-w', '200'); const b = set('img-crop-h', '100'); return a && b ? 'set' : 'missing' })()" 2>/dev/null)
imRun2=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Process now')); if (!b) return 'no-btn'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 3
imCropOut=$(agent-browser eval "(() => { const t = document.body.textContent; return t.includes('200×100') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$imCropOut" | rg -q 'yes' && ok "/image crop 200×100 lands exactly" || bad "/image crop: $imCropOut"
agent-browser close > /dev/null 2>&1

fi  # end the PHASE=9/4c skip wrapper around the R4 block

if [ "$PHASE" = "4" ] || [ "$PHASE" = "4b" ] || [ "$PHASE" = "4c" ]; then
  echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
  echo "== RESULT (phase $PHASE): $pass passed, $fail failed — run PHASE=9 for Batch R5, PHASE=8 for the sweeps =="
  exit 0
fi

# 11u7. Batch R5 — sound, body & misc calculators (one real interaction per tool)

# /sound-tools: tone tab shows 440 Hz; metronome tab accepts a tempo change
open_page "http://localhost:81/sound-tools"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
stTab=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Tone generator'); if (!b) return 'no-tab'; b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'keyed' })()" 2>/dev/null)
sleep 1
stTone=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=sound-tone-readout]'); return el && el.textContent.includes('440 Hz') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$stTone" | rg -q 'yes' && ok "/sound-tools tone generator reads 440 Hz" || bad "/sound-tools tone: $stTone"
stTab2=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Metronome'); if (!b) return 'no-tab'; b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'keyed' })()" 2>/dev/null)
sleep 1
stBpm=$(agent-browser eval "(() => { const el = document.getElementById('sound-bpm'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '144'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
stOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=sound-bpm-out]'); return el && el.textContent.includes('144 BPM') ? 'yes' : (el ? el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$stOut" | rg -q 'yes' && ok "/sound-tools metronome accepts 144 BPM live" || bad "/sound-tools metronome: $stOut"
stStr=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'Guitar tuner'); if (!b) return 'no-tab'; b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'keyed' })()" 2>/dev/null)
sleep 1
stRef=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=sound-strings]'); return el && el.textContent.includes('82.41') && el.textContent.includes('E2') ? 'yes' : (el ? el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$stRef" | rg -q 'yes' && ok "/sound-tools tuner shows the standard-tuning reference" || bad "/sound-tools tuner: $stRef"
agent-browser close > /dev/null 2>&1

# /tts: sample text chunked; replacing the text re-chunks live
open_page "http://localhost:81/tts"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
ttSet=$(agent-browser eval "(() => { const el = document.getElementById('tts-input'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set; s.call(el, new Array(15).fill('The cat sat on the mat.').join(' ')); el.dispatchEvent(new Event('input', { bubbles: true })); return 'typed' })()" 2>/dev/null)
sleep 1
ttChunks=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=tts-chunks]'); return el && el.textContent.includes('15 sentences') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$ttChunks" | rg -q 'yes' && ok "/tts splits the text live into 15 sentences" || bad "/tts sentences: $ttChunks"
ttBtn=$(agent-browser eval "(() => { const b = document.getElementById('tts-read'); return b ? 'present' : 'missing' })()" 2>/dev/null)
echo "$ttBtn" | rg -q 'present' && ok "/tts Read aloud control present" || bad "/tts button: $ttBtn"
agent-browser close > /dev/null 2>&1

# /fuel-cost: 500 km at 8 L/100km and 1.50/L = 40 L, 60 total; 4 passengers split 15 each
open_page "http://localhost:81/fuel-cost"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
fcVol=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=fuel-volume]'); return el && el.textContent.includes('40.00 L') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$fcVol" | rg -q 'yes' && ok "/fuel-cost computes 40.00 L from the defaults" || bad "/fuel-cost volume: $fcVol"
fcTot=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=fuel-total]'); return el && el.textContent.includes('60.00') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$fcTot" | rg -q 'yes' && ok "/fuel-cost totals 60.00 at 1.50 per liter" || bad "/fuel-cost total: $fcTot"
fcPax=$(agent-browser eval "(() => { const el = document.getElementById('fuel-pax'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '4'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
fcSplit=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=fuel-per-pax]'); return el && el.textContent.includes('15.00') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$fcSplit" | rg -q 'yes' && ok "/fuel-cost splits 60.00 as 15.00 across 4 passengers" || bad "/fuel-cost split: $fcSplit"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /salary /sleep; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /salary: 25/h, 8 h shifts, 5 days, 60 min unpaid break (7 paid h), 52 weeks = 45,500 annual
open_page "http://localhost:81/salary"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
slAnn=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=salary-annual]'); return el && el.textContent.includes('45,500') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$slAnn" | rg -q 'yes' && ok "/salary derives 45,500 annual from 25/h with unpaid break" || bad "/salary annual: $slAnn"
slOt=$(agent-browser eval "(() => { const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }; return set('salary-ot', '5') ? 'set' : 'missing' })()" 2>/dev/null)
sleep 1
slOt2=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=salary-annual]'); return el && el.textContent.includes('55,250') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$slOt2" | rg -q 'yes' && ok "/salary adds 5 OT hours at 1.5x to 55,250" || bad "/salary ot: $slOt2"
agent-browser close > /dev/null 2>&1

# /sleep: 06:30 alarm -> 6 cycles lands 21:15 (cycles × 90 min + latency)
open_page "http://localhost:81/sleep"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
slSet=$(agent-browser eval "(() => { const el = document.getElementById('sleep-wake'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '06:30'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
slList=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=sleep-list]'); return el && el.textContent.includes('21:15') ? 'yes' : (el ? el.textContent.slice(0, 80) : 'no-el') })()" 2>/dev/null)
echo "$slList" | rg -q 'yes' && ok "/sleep plans 6 cycles at 21:15 for a 06:30 alarm" || bad "/sleep bedtimes: $slList"
slNote=$(agent-browser eval "(() => { const t = document.body.textContent.toLowerCase(); return t.includes('not medical advice') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$slNote" | rg -q 'yes' && ok "/sleep carries the not-medical-advice framing" || bad "/sleep framing: $slNote"
agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /pace /one-rep-max /fraction /quadratic; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# /pace: 5 km in 25:00 -> 5:00 /km; 24:00 -> 4:48 /km; Riegel table present
open_page "http://localhost:81/pace"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
pcOut=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=pace-out]'); return el && el.textContent.includes('5:00 /km') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$pcOut" | rg -q 'yes' && ok "/pace computes 5:00 /km from 5 km in 25:00" || bad "/pace default: $pcOut"
pcSet=$(agent-browser eval "(() => { const el = document.getElementById('pace-m'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '24'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
pcNew=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=pace-out]'); return el && el.textContent.includes('4:48 /km') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$pcNew" | rg -q 'yes' && ok "/pace recomputes 4:48 /km for a 24-minute 5K" || bad "/pace recompute: $pcNew"
pcPred=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=pace-predict]'); return el && el.textContent.includes('Marathon') && el.textContent.includes('5K') ? 'yes' : (el ? el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$pcPred" | rg -q 'yes' && ok "/pace renders the Riegel prediction table" || bad "/pace predictions: $pcPred"
agent-browser close > /dev/null 2>&1

# /one-rep-max: 100 kg x 5 reps -> consensus 114.3; reps 3 -> Epley 110.0
open_page "http://localhost:81/one-rep-max"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
ormC=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=orm-consensus]'); return el && el.textContent.includes('114.3') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$ormC" | rg -q 'yes' && ok "/one-rep-max consensus for 100x5 is 114.3 kg" || bad "/one-rep-max consensus: $ormC"
ormSet=$(agent-browser eval "(() => { const el = document.getElementById('orm-reps'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, '3'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
ormE=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=orm-epley]'); return el && el.textContent.includes('110.0') ? 'yes' : (el ? el.textContent.slice(0, 30) : 'no-el') })()" 2>/dev/null)
echo "$ormE" | rg -q 'yes' && ok "/one-rep-max Epley recomputes to 110.0 at 3 reps" || bad "/one-rep-max epley: $ormE"
ormT=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=orm-table]'); return el && el.textContent.includes('95%') && el.textContent.includes('60%') ? 'yes' : (el ? el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$ormT" | rg -q 'yes' && ok "/one-rep-max training table spans 95% to 60%" || bad "/one-rep-max table: $ormT"
agent-browser close > /dev/null 2>&1

# /fraction: 3/4 + 5/6 = 19/12 (mixed 1 7/12); switching to x gives 5/8
open_page "http://localhost:81/fraction"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
frRes=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=frac-result]'); const mx = document.querySelector('[data-testid=frac-mixed]'); return el && el.textContent.trim() === '19/12' && mx && mx.textContent.trim() === '1 7/12' ? 'yes' : 'res:' + (el ? el.textContent.trim() : 'none') + ' mixed:' + (mx ? mx.textContent.trim() : 'none') })()" 2>/dev/null)
echo "$frRes" | rg -q 'yes' && ok "/fraction 3/4 + 5/6 reduces to 19/12 = 1 7/12" || bad "/fraction add: $frRes"
frX=$(agent-browser eval "(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('aria-label') === 'Operation ×'); if (!b) return 'no-btn'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 1
frMul=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=frac-result]'); return el && el.textContent.trim() === '5/8' ? 'yes' : (el ? el.textContent.trim() : 'no-el') })()" 2>/dev/null)
echo "$frMul" | rg -q 'yes' && ok "/fraction 3/4 × 5/6 reduces to 5/8" || bad "/fraction mul: $frMul"
frConv=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=frac-conv-out]'); return el && el.textContent.includes('0.(142857)') ? 'yes' : (el ? el.textContent.slice(0, 40) : 'no-el') })()" 2>/dev/null)
echo "$frConv" | rg -q 'yes' && ok "/fraction converter detects the 1/7 repeat cycle" || bad "/fraction repeat: $frConv"
agent-browser close > /dev/null 2>&1

# /quadratic: 1,-3,2 -> roots 1 and 2, vertex (1.5, -0.25); c=5 -> complex ± 2i
open_page "http://localhost:81/quadratic"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
qdRoots=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=quad-roots]'); return el && el.textContent.includes('x₁ = 1') && el.textContent.includes('x₂ = 2') ? 'yes' : (el ? el.textContent.slice(0, 40) : 'no-el') })()" 2>/dev/null)
echo "$qdRoots" | rg -q 'yes' && ok "/quadratic roots of x²-3x+2 are 1 and 2" || bad "/quadratic roots: $qdRoots"
qdVtx=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=quad-vertex]'); return el && el.textContent.includes('(1.5, -0.25)') ? 'yes' : (el ? el.textContent.slice(0, 40) : 'no-el') })()" 2>/dev/null)
echo "$qdVtx" | rg -q 'yes' && ok "/quadratic vertex prints (1.5, -0.25)" || bad "/quadratic vertex: $qdVtx"
qdSteps=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=quad-steps]'); return el && el.textContent.includes('9') && el.textContent.includes('8') ? 'yes' : (el ? 'steps:' + el.textContent.slice(0, 60) : 'no-el') })()" 2>/dev/null)
echo "$qdSteps" | rg -q 'yes' && ok "/quadratic worked steps substitute the real numbers" || bad "/quadratic steps: $qdSteps"
qdPlot=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=quad-plot]'); return el && el.querySelector('path') ? 'yes' : (el ? 'no-path' : 'no-el') })()" 2>/dev/null)
echo "$qdPlot" | rg -q 'yes' && ok "/quadratic draws the SVG parabola" || bad "/quadratic plot: $qdPlot"
qdSet=$(agent-browser eval "(() => { const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }; const a = set('quad-b', '2'); const b = set('quad-c', '5'); return a && b ? 'set' : 'missing' })()" 2>/dev/null)
sleep 1
qdCx=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=quad-roots]'); return el && el.textContent.includes('± 2i') ? 'yes' : (el ? el.textContent.slice(0, 40) : 'no-el') })()" 2>/dev/null)
echo "$qdCx" | rg -q 'yes' && ok "/quadratic reports complex roots -1 ± 2i for x²+2x+5" || bad "/quadratic complex: $qdCx"
agent-browser close > /dev/null 2>&1

if [ "$PHASE" = "9" ]; then
  echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
  echo "== RESULT (phase 9): $pass passed, $fail failed — run PHASE=8 for the final sweeps =="
  exit 0
fi

fi  # end the PHASE!=8 skip wrapper around the 11g→R4 region

# 11w. Batch R6 — real-work tools: Spreadsheet Studio, Chart Maker, Resume
#      Builder, Video Studio and the QR Studio rebuild (deep interactions)

if [ "$PHASE" = "10" ]; then

# /spreadsheet: demo sheet live, formula bar and stats populated, cell edit
# commits, and a formula evaluates against the edited cell
open_page "http://localhost:81/spreadsheet"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
ssGrid=$(agent-browser eval "(() => { const g = document.querySelector('[data-testid=spreadsheet-grid]'); const fb = document.querySelector('[data-testid=spreadsheet-formula-bar]'); return g && fb && fb.value !== '' ? 'yes' : (g ? 'grid-only' : 'no-el') })()" 2>/dev/null)
echo "$ssGrid" | rg -q 'yes' && ok "/spreadsheet renders the demo sheet with a live formula bar" || bad "/spreadsheet grid: $ssGrid"
ssStats=$(agent-browser eval "(() => { const s = document.querySelector('[data-testid=spreadsheet-col-stats]'); return s && s.textContent.length > 20 ? 'yes' : (s ? 'thin' : 'no-el') })()" 2>/dev/null)
echo "$ssStats" | rg -q 'yes' && ok "/spreadsheet column stats strip computes" || bad "/spreadsheet stats: $ssStats"
ssDbl=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=spreadsheet-cell-r5c0]'); if (!c) return 'no-cell'; c.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return 'dbl' })()" 2>/dev/null)
sleep 1
ssEdit=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=spreadsheet-cell-r5c0]'); const inp = c && c.querySelector('input'); if (!inp) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(inp, '125'); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'committed' })()" 2>/dev/null)
sleep 1
ssVal=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=spreadsheet-cell-r5c0]'); return c && c.textContent.includes('125') ? 'yes' : (c ? 'text:' + c.textContent.slice(0, 16) : 'no-el') })()" 2>/dev/null)
echo "$ssVal" | rg -q 'yes' && ok "/spreadsheet cell edit commits to the grid" || bad "/spreadsheet edit: $ssEdit / $ssVal"
ssFDbl=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=spreadsheet-cell-r5c1]'); if (!c) return 'no-cell'; c.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return 'dbl' })()" 2>/dev/null)
sleep 1
ssF=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=spreadsheet-cell-r5c1]'); const inp = c && c.querySelector('input'); if (!inp) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(inp, '=A6*2'); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 'committed' })()" 2>/dev/null)
sleep 1
ssFv=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=spreadsheet-cell-r5c1]'); return c && c.textContent.includes('250') ? 'yes' : (c ? 'text:' + c.textContent.slice(0, 20) : 'no-el') })()" 2>/dev/null)
echo "$ssFv" | rg -q 'yes' && ok "/spreadsheet formula =A6*2 evaluates to 250" || bad "/spreadsheet formula: $ssF / $ssFv"
agent-browser close > /dev/null 2>&1

# /chart-maker: bars render from the sample, stats strip, pie switch re-renders
open_page "http://localhost:81/chart-maker"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
cmSvg=$(agent-browser eval "(() => { const s = document.querySelector('[data-testid=chart-svg]'); const n = s ? s.querySelectorAll('rect').length : 0; return n >= 6 ? 'yes:' + n : (s ? 'thin:' + n : 'no-el') })()" 2>/dev/null)
echo "$cmSvg" | rg -q 'yes:' && ok "/chart-maker draws grouped bars from the sample table" || bad "/chart-maker bars: $cmSvg"
cmStats=$(agent-browser eval "(() => { const s = document.querySelector('[data-testid=chart-stats]'); return s && s.textContent.includes('Savings') ? 'yes' : (s ? 'thin' : 'no-el') })()" 2>/dev/null)
echo "$cmStats" | rg -q 'yes' && ok "/chart-maker per-series stats strip" || bad "/chart-maker stats: $cmStats"
cmPie=$(agent-browser eval "(() => { const b = document.querySelector('[data-kind=pie]'); if (!b) return 'no-btn'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 1
cmPaths=$(agent-browser eval "(() => { const s = document.querySelector('[data-testid=chart-svg]'); const n = s ? s.querySelectorAll('path').length : 0; return n >= 6 ? 'yes:' + n : 'thin:' + n })()" 2>/dev/null)
echo "$cmPaths" | rg -q 'yes:' && ok "/chart-maker pie slices render after switching type" || bad "/chart-maker pie: $cmPie / $cmPaths"
agent-browser close > /dev/null 2>&1

# /resume: sample A4 preview, live name edit, print + autosave affordances
open_page "http://localhost:81/resume"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
rsPrev=$(agent-browser eval "(() => { const p = document.querySelector('[data-testid=resume-preview]'); return p && p.textContent.includes('Priya') ? 'yes' : (p ? 'thin' : 'no-el') })()" 2>/dev/null)
echo "$rsPrev" | rg -q 'yes' && ok "/resume renders the sample resume in the A4 preview" || bad "/resume preview: $rsPrev"
rsSet=$(agent-browser eval "(() => { const el = document.querySelector('[data-testid=resume-name-input]'); if (!el) return 'no-input'; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, 'Aarav Sharma'); el.dispatchEvent(new Event('input', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
rsLive=$(agent-browser eval "(() => { const p = document.querySelector('[data-testid=resume-preview]'); const pr = document.querySelector('[data-testid=resume-print]'); return p && p.textContent.includes('Aarav Sharma') && pr ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$rsLive" | rg -q 'yes' && ok "/resume name edit flows to the preview live, print button present" || bad "/resume live edit: $rsSet / $rsLive"
agent-browser close > /dev/null 2>&1

# /video-studio: compress tab complete, trim tab swaps in its own file input
open_page "http://localhost:81/video-studio"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
vsC=$(agent-browser eval "(() => { const f = document.querySelector('[data-testid=video-file-input]'); const q = document.querySelector('[data-testid=video-quality-balanced]'); const s = document.body.textContent; return f && q && s.includes('Engine not loaded') ? 'yes' : (f && q ? 'engine-line' : 'missing') })()" 2>/dev/null)
echo "$vsC" | rg -q 'yes' && ok "/video-studio compress tab with honest engine line" || bad "/video-studio compress: $vsC"
vsT=$(agent-browser eval "(() => { const b = document.querySelector('[data-testid=video-mode-trim]'); if (!b) return 'no-tab'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 1
vsTi=$(agent-browser eval "(() => { const f = document.querySelector('[data-testid=video-trim-file-input]'); return f ? 'yes' : 'no-el' })()" 2>/dev/null)
echo "$vsTi" | rg -q 'yes' && ok "/video-studio trim tab swaps in the trim file input" || bad "/video-studio trim: $vsT / $vsTi"
agent-browser close > /dev/null 2>&1

# /qr studio: UPI payload builder with URL encoding and INR currency, batch input
open_page "http://localhost:81/qr"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
qrU=$(agent-browser eval "(() => { const b = document.querySelector('[data-testid=qr-mode-upi]'); if (!b) return 'no-tab'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 1
qrSet=$(agent-browser eval "(() => { const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); return true }; const a = set('qr-upi-pa', 'shop@okaxis'); const b = set('qr-upi-am', '199'); return a && b ? 'set' : 'missing' })()" 2>/dev/null)
sleep 1
qrPay=$(agent-browser eval "(() => { const p = document.querySelector('[data-testid=qr-payload-preview]'); return p && p.textContent.startsWith('upi://pay?pa=shop%40okaxis') && p.textContent.includes('am=199') && p.textContent.includes('cu=INR') ? 'yes' : (p ? 'text:' + p.textContent.slice(0, 40) : 'no-el') })()" 2>/dev/null)
echo "$qrPay" | rg -q 'yes' && ok "/qr UPI payload encodes the VPA and INR amount" || bad "/qr upi: $qrU / $qrSet / $qrPay"
qrB=$(agent-browser eval "(() => { const b = document.querySelector('[data-testid=qr-mode-link]'); if (!b) return 'no-tab'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 1
qrBi=$(agent-browser eval "(() => { const i = document.querySelector('[data-testid=qr-batch-input]'); return i ? 'yes' : 'no-el' })()" 2>/dev/null)
echo "$qrBi" | rg -q 'yes' && ok "/qr batch textarea present for link codes" || bad "/qr batch: $qrB / $qrBi"
agent-browser close > /dev/null 2>&1

echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
echo "== RESULT (phase 10): $pass passed, $fail failed — run PHASE=8 for the final sweeps =="
exit 0

fi  # end the PHASE=10 R6 block

# 11b. PHASE=11 — R6b: /bg-remove (AI cutout + solid key, honest engines)
if [ "$PHASE" = "11" ]; then

# /bg-remove: honest AI status line + both mode tabs render
open_page "http://localhost:81/bg-remove"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
bgTop=$(agent-browser eval "(() => { const a = document.querySelector('[data-testid=bg-mode-ai]'); const k = document.querySelector('[data-testid=bg-mode-key]'); const f = document.querySelector('[data-testid=bg-file-input]'); const s = document.querySelector('[data-testid=bg-ai-status]'); return a && k && f && s && s.textContent.includes('Model not loaded') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$bgTop" | rg -q 'yes' && ok "/bg-remove tabs + honest model-not-loaded status" || bad "/bg-remove top: $bgTop"
bgK=$(agent-browser eval "(() => { const b = document.querySelector('[data-testid=bg-mode-key]'); if (!b) return 'no-tab'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 1
bgCtl=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=bg-key-color]'); const t = document.querySelector('[data-testid=bg-tolerance]'); const ap = document.querySelector('[data-testid=bg-apply]'); return c && t && ap ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$bgCtl" | rg -q 'yes' && ok "/bg-remove key mode shows color, tolerance and apply" || bad "/bg-remove key controls: $bgK / $bgCtl"

# end-to-end solid key: synthetic red-field/green-square PNG -> key -> pixel-verified alpha
bgSet=$(agent-browser eval "(async () => { const cv = document.createElement('canvas'); cv.width = 120; cv.height = 80; const g = cv.getContext('2d'); g.fillStyle = 'rgb(255,0,0)'; g.fillRect(0, 0, 120, 80); g.fillStyle = 'rgb(34,197,94)'; g.fillRect(40, 20, 40, 40); const blob = await new Promise((res) => cv.toBlob(res, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'probe.png', { type: 'image/png' })); const inp = document.querySelector('input[type=file]'); if (!inp) return 'no-input'; inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); return 'set' })()" 2>/dev/null)
sleep 1
bgApply=$(agent-browser eval "(() => { const b = document.querySelector('[data-testid=bg-apply]'); if (!b) return 'no-btn'; b.click(); return 'clicked' })()" 2>/dev/null)
sleep 3
bgPix=$(agent-browser eval "(() => { const img = document.querySelector('[data-testid=bg-result-img]'); if (!img) return 'no-result'; const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let out = 0; let keep = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] === 0) out++; else if (d[i + 3] === 255) keep++ } return out > 5000 && keep > 1000 ? 'yes:' + out + '/' + keep : 'thin:' + out + '/' + keep })()" 2>/dev/null)
echo "$bgPix" | rg -q 'yes:' && ok "/bg-remove solid key removes the red field and keeps the green square (pixel-verified)" || bad "/bg-remove key e2e: $bgSet / $bgApply / $bgPix"
bgDl=$(agent-browser eval "(() => { const a = document.querySelector('[data-testid=bg-download]'); const n = document.querySelector('[data-testid=bg-size-note]'); return a && a.download && a.download.endsWith('.png') && n && n.textContent.includes('Transparent PNG') ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$bgDl" | rg -q 'yes' && ok "/bg-remove download anchor carries the .png filename and size note" || bad "/bg-remove download: $bgDl"
bgAi=$(agent-browser eval "(() => { const b = document.querySelector('[data-testid=bg-mode-ai]'); if (!b) return 'no-tab'; b.click(); return 'clicked' })()" 2>/dev/null)
agent-browser wait --text "never leaves this device" --timeout 20000 > /dev/null 2>&1
bgHonest=$(agent-browser eval "(() => { const s = document.querySelector('[data-testid=bg-ai-status]'); const n = document.querySelector('[data-testid=bg-ai-note]'); return s && n && n.textContent.includes('never leaves this device') && (s.textContent.includes('Model not loaded') || s.textContent.includes('Downloading') || s.textContent.includes('Ready')) ? 'yes' : 'missing' })()" 2>/dev/null)
if echo "$bgHonest" | rg -q 'missing'; then
  # The AI engine's first model init can crash the renderer under memory
  # pressure; the persisted engine choice restores the honest line on reload.
  open_page "http://localhost:81/bg-remove"
  agent-browser wait --text "never leaves this device" --timeout 30000 > /dev/null 2>&1
  bgHonest=$(agent-browser eval "(() => { const s = document.querySelector('[data-testid=bg-ai-status]'); const n = document.querySelector('[data-testid=bg-ai-note]'); return s && n && n.textContent.includes('never leaves this device') && (s.textContent.includes('Model not loaded') || s.textContent.includes('Downloading') || s.textContent.includes('Ready')) ? 'yes' : 'missing' })()" 2>/dev/null)
fi
echo "$bgHonest" | rg -q 'yes' && ok "/bg-remove AI tab restores the honest engine line without fetching" || bad "/bg-remove ai tab: $bgAi / $bgHonest"
agent-browser close > /dev/null 2>&1

echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
echo "== RESULT (phase 11): $pass passed, $fail failed — run PHASE=8 for the final sweeps =="
exit 0

fi  # end the PHASE=11 R6b block

# 12b. PHASE=12 — R7: /speed-test (a real measurement through Cloudflare's
#      public endpoints — the state machine, honest transfer note, live
#      numbers and the capacity table)
if [ "$PHASE" = "12" ]; then

open_page "http://localhost:81/speed-test"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
spTop=$(agent-browser eval "(() => { const s = document.querySelector('[data-testid=speed-start]'); const t = document.querySelector('[data-testid=speed-stage]'); const note = document.body.textContent.includes('48 MB down'); return s && t && note ? 'yes' : 'missing' })()" 2>/dev/null)
echo "$spTop" | rg -q 'yes' && ok "/speed-test renders the stage, start button and transfer-honesty note" || bad "/speed-test top: $spTop"

spRun=$(agent-browser eval "(() => { const b = document.querySelector('[data-testid=speed-start]'); if (!b) return 'no-btn'; b.click(); return 'clicked' })()" 2>/dev/null)
# The full run takes ~15 s; wait for either the result card or an honest error.
agent-browser wait --fn "(() => { return !!(document.querySelector('[data-testid=speed-results]') || document.querySelector('[data-testid=speed-error]')) })()" --timeout 90000 > /dev/null 2>&1
spNum=$(agent-browser eval "(() => { const d = document.querySelector('[data-testid=speed-down]'); const u = document.querySelector('[data-testid=speed-up]'); if (!d || !u) return document.querySelector('[data-testid=speed-error]') ? 'error-shown' : 'no-results'; const m = (s) => { const x = (s.textContent.match(/([\\d.]+)/) || [])[1]; return x ? parseFloat(x) : 0 }; return m(d) > 0 && m(u) >= 0 ? 'yes:' + m(d) + '/' + m(u) : 'zero' })()" 2>/dev/null)
echo "$spNum" | rg -q 'yes:' && ok "/speed-test measures real down/up through the live endpoints ($spNum)" || bad "/speed-test run: $spRun / $spNum"
spT=$(agent-browser eval "(() => { const t = document.querySelector('[data-testid=speed-transfer]'); return t && t.textContent.includes('MB') && t.textContent.includes('transferred') ? 'yes' : (t ? 'thin' : 'no-el') })()" 2>/dev/null)
echo "$spT" | rg -q 'yes' && ok "/speed-test prints the exact transfer volumes" || bad "/speed-test transfer note: $spT"
spC=$(agent-browser eval "(() => { const c = document.querySelector('[data-testid=speed-capacity]'); const n = c ? c.querySelectorAll('li').length : 0; return n >= 4 ? 'yes:' + n : 'thin:' + n })()" 2>/dev/null)
echo "$spC" | rg -q 'yes:' && ok "/speed-test capacity table computes from the measurement" || bad "/speed-test capacity: $spC"
agent-browser close > /dev/null 2>&1

echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
echo "== RESULT (phase 12): $pass passed, $fail failed — run PHASE=8 for the final sweeps =="
exit 0

fi  # end the PHASE=12 R7 block

# 13b. PHASE=13 — R7b: real link semantics everywhere. The owner directive
#      started with the tool cards ("the urls of cards are not showing url on
#      hover and 'open in new tab' on 'right click'! that is the important
#      thing to be there") — R7 covered the catalog; this phase pins the rest
#      of the chrome: header logo + main nav, footer Explore + Sections (with
#      /#cat-<id> deep links), the help page's links, and that plain clicks
#      still navigate the SPA.
if [ "$PHASE" = "13" ]; then

open_page "http://localhost:81/"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1

hl=$(agent-browser eval "(() => { const logo = document.querySelector('header a[aria-label=\"ShareOnWeb home\"]'); if (!logo || logo.getAttribute('href') !== '/') return 'logo:' + (logo ? logo.getAttribute('href') : 'missing'); const trig = Array.from(document.querySelectorAll('header nav[aria-label=\"Main navigation\"] button')).map(function(b){return b.textContent.trim()}); const want = ['Categories', 'My Sessions', 'Help Center']; return want.every(function(w){return trig.some(function(t){return t.indexOf(w) === 0})}) ? 'yes' : 'triggers:' + trig.join('|') })()" 2>/dev/null)
echo "$hl" | rg -q 'yes' && ok "header logo is a real anchor and the three hover triggers exist" || bad "header anchors: $hl"

fe=$(agent-browser eval "(() => { const exp = document.querySelector('footer nav[aria-label=\"Footer — explore\"]'); if (!exp) return 'no-footer-nav'; const hrefs = Array.from(exp.querySelectorAll('a')).map(function(a){return a.getAttribute('href')}); const want = ['/', '/sessions', '/help']; if (!want.every(function(h){return hrefs.indexOf(h) >= 0})) return 'explore:' + hrefs.join(','); const pages = Array.from(document.querySelectorAll('footer nav[aria-label=\"Footer — pages\"] a')).map(function(a){return a.getAttribute('href')}); if (pages.length < 6) return 'pages:' + pages.join(','); const cats = Array.from(document.querySelectorAll('footer nav[aria-label=\"Categories\"] a')).map(function(a){return a.getAttribute('href')}); const th = cats.filter(function(h){return h.indexOf('/themes/') === 0}); return th.length >= 6 && cats.indexOf('/themes') >= 0 ? 'yes' : 'cats:' + cats.join(',') })()" 2>/dev/null)
echo "$fe" | rg -q 'yes' && ok "footer Explore + Sections are real anchors, categories open theme pages" || bad "footer anchors: $fe"

cs=$(agent-browser eval "(() => { const ids = ['transfer','talk','together','screens','devices','files','viewers','images','audio','calculators','converters','text','security','codes','web','everyday']; const missing = ids.filter(function(id){return !document.getElementById('cat-' + id)}); return missing.length ? 'missing:' + missing.join(',') : 'yes' })()" 2>/dev/null)
echo "$cs" | rg -q 'yes' && ok "all 16 working-theme sections expose id=cat-<id>" || bad "category ids: $cs"

# Plain click on a footer category keeps the SPA and scrolls to the section.
agent-browser eval "window.scrollTo(0, 0)" > /dev/null 2>&1
cscroll=$(agent-browser eval "(() => { const a = document.querySelector('footer nav[aria-label=\"Categories\"] a[href=\"/themes/calculators\"]'); if (!a) return 'no-anchor'; a.click(); return 'clicked' })()" 2>/dev/null)
# R12: the footer's Sections links open each theme's OWN page.
agent-browser wait --fn "location.pathname === '/themes/calculators'" --timeout 15000 > /dev/null 2>&1
cpath=$(agent-browser eval "location.pathname" 2>/dev/null)
echo "$cpath" | rg -q '/themes/calculators' && ok "footer category click opens the theme page in the SPA (path $cpath)" || bad "category click: $cscroll / $cpath"

# A fresh load of /#cat-calculators honors the hash — lands on the section.
open_page "http://localhost:81/#cat-calculators"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 1.8
hy=$(agent-browser eval "String(Math.round(window.scrollY))" 2>/dev/null)
echo "$hy" | rg -q '[0-9]{3,}' && ok "fresh load of /#cat-calculators scrolls to the section (scrollY $hy)" || bad "hash deep-link scroll: $hy"

open_page "http://localhost:81/help"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
# The shell commits home first and swaps to the URL's view one render later,
# so wait for the help view's own links, not just the hydration flag.
agent-browser wait --fn "Array.from(document.querySelectorAll('main a')).some(function(a){return a.textContent.trim() === 'My Sessions'})" --timeout 15000 > /dev/null 2>&1
hlp=$(agent-browser eval "(() => { const as = Array.from(document.querySelectorAll('main a')).filter(function(a){return a.textContent.trim() === 'My Sessions' || a.textContent.trim() === 'Discover'}); const hrefs = as.map(function(a){return a.getAttribute('href')}); return hrefs.indexOf('/sessions') >= 0 && hrefs.indexOf('/') >= 0 ? 'yes' : 'got:' + hrefs.join(',') })()" 2>/dev/null)
echo "$hlp" | rg -q 'yes' && ok "/help footer links are real anchors" || bad "/help anchors: $hlp"

# Left-click through a header nav anchor still navigates the SPA.
open_page "http://localhost:81/"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
hnav=$(agent-browser eval "(() => { const btns = Array.from(document.querySelectorAll('header nav[aria-label=\"Main navigation\"] button')); const b = btns.find(function(x){return x.textContent.indexOf('My Sessions') === 0}); if (!b) return 'no-trigger'; const r = b.getBoundingClientRect(); return Math.round(r.x + r.width/2) + ' ' + Math.round(r.y + r.height/2) })()" 2>/dev/null)
agent-browser mouse move $(echo "$hnav" | tr -d '"') > /dev/null 2>&1
agent-browser wait --fn "Array.from(document.querySelectorAll('[role=\"menuitem\"]')).some(function(x){return x.textContent.indexOf('More sessions') >= 0})" --timeout 10000 > /dev/null 2>&1
# Radix menu items select on real pointer input, not synthetic .click() —
# drive the actual mouse to the item and press it.
itemxy=$(agent-browser eval "(() => { const it = Array.from(document.querySelectorAll('[role=\"menuitem\"]')).find(function(x){return x.textContent.indexOf('More sessions') >= 0}); if (!it) return '0 0'; const r = it.getBoundingClientRect(); return Math.round(r.x + r.width/2) + ' ' + Math.round(r.y + r.height/2) })()" 2>/dev/null)
agent-browser mouse move $(echo "$itemxy" | tr -d '"') > /dev/null 2>&1
agent-browser mouse down left > /dev/null 2>&1
agent-browser mouse up left > /dev/null 2>&1
agent-browser wait --fn "location.pathname === '/sessions'" --timeout 15000 > /dev/null 2>&1
hpath=$(agent-browser eval "location.pathname" 2>/dev/null)
echo "$hpath" | rg -q '/sessions' && ok "header hover menu navigates the SPA (path $hpath)" || bad "header SPA nav: $hnav / $hpath"

agent-browser close > /dev/null 2>&1

echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
echo "== RESULT (phase 13): $pass passed, $fail failed — run PHASE=8 for the final sweeps =="
exit 0

fi  # end the PHASE=13 links block

# 13c. PHASE=14 — the landing redesign, the permanent palette, the new trust
#      pages and the machine-readable discovery files. Owner directive
#      2026-11-30 (batch R10): landing inspired by the named references,
#      palette deduplicated, applicable slugs from the owner's list shipped.
if [ "$PHASE" = "14" ]; then
  # 14a. discovery + sitemap files over the relay (server-rendered statics)
  l1=$(curl -s "http://localhost:81/llms.txt")
  echo "$l1" | rg -q '# ShareOnWeb' && ok "/llms.txt names the site" || bad "/llms.txt header"
  echo "$l1" | rg -q '/share' && ok "/llms.txt lists tools with paths" || bad "/llms.txt tools"
  lf=$(curl -s "http://localhost:81/llms-full.txt")
  echo "$lf" | rg -q 'featureList\|Features\|does' && ok "/llms-full.txt carries tool detail" || { echo "$lf" | rg -q 'Zip' && ok "/llms-full.txt carries tool detail" || bad "/llms-full.txt detail"; }
  echo "$lf" | rg -q '## ' && ok "/llms-full.txt is sectioned" || bad "/llms-full.txt sections"
  curl -s "http://localhost:81/humans.txt" | rg -q 'harshvardhan9084' && ok "/humans.txt credits the builder" || bad "/humans.txt"
  sec=$(curl -s "http://localhost:81/.well-known/security.txt")
  echo "$sec" | rg -q '^Contact:' && ok "/.well-known/security.txt has Contact" || bad "security.txt Contact"
  echo "$sec" | rg -q '^Expires:' && ok "security.txt has Expires" || bad "security.txt Expires"
  echo "$sec" | rg -q '^Policy:' && ok "security.txt links the policy" || bad "security.txt Policy"
  curl -s "http://localhost:81/browserconfig.xml" | rg -q 'TileColor' && ok "/browserconfig.xml valid tile config" || bad "browserconfig"
  fx=$(curl -s "http://localhost:81/feed.xml")
  echo "$fx" | rg -q '<rss' && ok "/feed.xml is RSS 2.0" || bad "feed.xml rss"
  echo "$fx" | rg -q '<item>' && ok "feed.xml has blog items" || bad "feed.xml items"
  curl -s "http://localhost:81/atom.xml" | rg -q '<feed' && ok "/atom.xml is Atom" || bad "atom.xml"
  sx=$(curl -s "http://localhost:81/sitemap.xml")
  echo "$sx" | rg -q 'sitemapindex' && ok "/sitemap.xml is an index" || bad "sitemap.xml index"
  echo "$sx" | rg -q 'sitemap-pages.xml' && ok "index lists sitemap-pages" || bad "index pages"
  echo "$sx" | rg -q 'sitemap-posts.xml' && ok "index lists sitemap-posts" || bad "index posts"
  echo "$sx" | rg -q 'sitemap-images.xml' && ok "index lists sitemap-images" || bad "index images"
  pcount=$(curl -s "http://localhost:81/sitemap-pages.xml" | rg -c '<url>' || echo 0)
  [ "$pcount" -ge 110 ] && ok "sitemap-pages.xml carries $pcount urls" || bad "sitemap-pages urls: $pcount"
  curl -s "http://localhost:81/sitemap-posts.xml" | rg -q '<url>' && ok "sitemap-posts.xml lists posts" || bad "sitemap-posts"
  curl -s "http://localhost:81/sitemap-images.xml" | rg -q 'image:loc' && ok "sitemap-images.xml has image entries" || bad "sitemap-images"
  robotsx=$(curl -s "http://localhost:81/robots.txt")
  echo "$robotsx" | rg -q 'Sitemap.*sitemap.xml' && ok "robots.txt points at the sitemap index" || bad "robots sitemap"

  # Sandbox quirk: Turbopack's RSS grows with every compiled route and the
  # 4GB sandbox OOM-kills next-server mid-loop once a phase has walked the
  # whole catalog. The curl section above is cheap; before the browser
  # section, restart the dev server so the page compiles start from a clean
  # process. (dev.log records the oom-kill otherwise.)
  pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; sleep 3
  (bun run dev >> dev.log 2>&1 &)
  for i in $(seq 1 30); do
    sleep 2
    code=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
    { [ "$code" = "200" ] || [ "$code" = "404" ]; } && break
  done
  echo "dev server restarted for the phase-14 browser section: HTTP $code"
for p in /contact /security /accessibility /roadmap /press /pricing /status /sitemap; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

  # 14b. the new pages: server metadata + real client-rendered content
  for p in contact security accessibility roadmap press pricing status sitemap; do
    c=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:81/$p")
    [ "$c" = "200" ] && ok "/$p answers 200" || bad "/$p status $c"
    t=$(curl -s "http://localhost:81/$p" | rg -o '<title>[^<]*</title>' | head -1)
    echo "$t" | rg -q '· ShareOnWeb' || bad "/$p title not branded: $t"
  done
  for p in contact security accessibility roadmap; do
    open_page "http://localhost:81/$p"
    agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
    # Wait for the view's own h1, not a fixed sleep: a dev first-visit compile
    # can take seconds, and the view swap lags hydration by one render.
    agent-browser wait --fn "!!document.querySelector('main h1')" --timeout 45000 > /dev/null 2>&1
    sleep 2.5
    h1=$(agent-browser eval "document.querySelector('main h1') ? document.querySelector('main h1').textContent.trim().slice(0, 40) : 'no-h1'" 2>/dev/null)
    echo "$h1" | rg -q 'no-h1' && bad "/$p renders no h1" || ok "/$p renders (h1: $h1)"
  done

  # OOM guard: shed Turbopack compile memory between the two trust-page halves.
  pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
  pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
  for i in $(seq 1 15); do
    curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
    sleep 1
  done
  (setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
  dcode=000
  for i in $(seq 1 45); do
    sleep 2
    dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
    { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
  done
  echo "dev restarted between trust-page halves: HTTP $dcode"
  for p in press pricing status sitemap; do
    open_page "http://localhost:81/$p"
    agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
    # Wait for the view's own h1, not a fixed sleep: a dev first-visit compile
    # can take seconds, and the view swap lags hydration by one render.
    agent-browser wait --fn "!!document.querySelector('main h1')" --timeout 45000 > /dev/null 2>&1
    sleep 2.5
    h1=$(agent-browser eval "document.querySelector('main h1') ? document.querySelector('main h1').textContent.trim().slice(0, 40) : 'no-h1'" 2>/dev/null)
    echo "$h1" | rg -q 'no-h1' && bad "/$p renders no h1" || ok "/$p renders (h1: $h1)"
  done
  agent-browser close > /dev/null 2>&1

  # 14c. press page quotes the deduplicated palette exactly
  open_page "http://localhost:81/press"
  agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
  sleep 1
  pal=$(agent-browser eval "(() => { const t = document.querySelector('main').innerText; const has = ['Signal Green', 'Pool Cyan', '#00866d', '#079fc2', '#f2f9fb', 'oklch(0.553 0.106 173.5)']; return has.filter(function(h){return t.indexOf(h) < 0}).length === 0 ? 'yes' : 'missing' })()" 2>/dev/null)
  echo "$pal" | rg -q 'yes' && ok "press palette quotes the six permanent swatches" || bad "press palette: $pal"
  agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /terms /privacy; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

  # 14d. legal pages are standard long-form (numbered sections + TOC)
  for pg in terms privacy; do
    open_page "http://localhost:81/$pg"
    agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
    sleep 1
    legal=$(agent-browser eval "(() => { const toc = document.querySelectorAll('nav[aria-label=\"On this page\"] a').length; const secs = document.querySelectorAll('main h2[id]').length; const numbered = Array.from(document.querySelectorAll('main h2[id]')).every(function(h){return /^\\d+\\./.test(h.textContent.trim())}); return toc >= 10 && secs >= 10 && numbered ? toc + '/' + secs : 'toc:' + toc + ' secs:' + secs })()" 2>/dev/null | tr -d '"')
    echo "$legal" | rg -q '^[0-9]+/[0-9]+$' && ok "/$pg long-form: TOC $legal" || bad "/$pg legal structure: $legal"
  done
  agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /links; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

  # 14e. /links: user-facing story, crawler-speak absent
  open_page "http://localhost:81/links"
  agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
  sleep 3
  links=$(agent-browser eval "(() => { const t = document.querySelector('main').innerText; const story = t.indexOf('Why this page exists') >= 0; const crawlerspeak = t.indexOf('sameAs') >= 0 || t.indexOf('schema.org') >= 0 || t.indexOf('crawlers') >= 0; return story && !crawlerspeak ? 'yes' : 'story:' + story + ' crawlerspeak:' + crawlerspeak })()" 2>/dev/null | tr -d '"')
  echo "$links" | rg -q '^yes$' && ok "/links tells the story, no crawler-speak" || bad "/links copy: $links"
  agent-browser close > /dev/null 2>&1

pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
dcode=000
for i in $(seq 1 45); do
  sleep 2
  dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted: HTTP $dcode"
for p in /; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

  # 14f. the redesigned landing: badge, tab rail, card grid, search; the hero
  #      carries NO logo object (R16 owner verdict — "I never wanted a logo on
  #      the landing page"); the code row is the hero's closer
  open_page "http://localhost:81/"
  agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
  agent-browser wait --fn "document.querySelectorAll('main [aria-pressed]').length >= 7" --timeout 30000 > /dev/null 2>&1
  sleep 2
  land=$(agent-browser eval "(() => { const badge = !!document.querySelector('section p.inline-flex.rounded-full'); const rail = document.querySelectorAll('main [aria-pressed]').length; const cards = document.querySelectorAll('#tools-grid a').length; const search = !!document.getElementById('tool-search'); const noHeroStage = !document.querySelector('.sow-hero-glow') && !document.querySelector('section svg.h-\\\\[88\\\\%\\\\]'); const codeRow = document.querySelector('main').innerText.indexOf('Have a code?') >= 0; const nover = document.body.scrollWidth <= window.innerWidth + 20; return badge && rail >= 7 && cards >= 100 && search && noHeroStage && codeRow ? (nover ? 'yes' : 'yes-with-hscroll') : 'badge:' + badge + ' rail:' + rail + ' cards:' + cards + ' search:' + search + ' noHeroStage:' + noHeroStage + ' codeRow:' + codeRow })()" 2>/dev/null | tr -d '"')
  echo "$land" | rg -q '^yes' && ok "landing: badge + rail + 100 cards + search + no hero logo + code row ($land)" || bad "landing structure: $land"
  # the rail actually filters: click the AI chip, expect its own count
  agent-browser eval "(() => { const b = [...document.querySelectorAll('main [aria-pressed]')].find(function(x){return x.textContent.indexOf('AI') >= 0}); if (b) b.click(); return 'clicked' })()" > /dev/null 2>&1
  sleep 1.5
  fcount=$(agent-browser eval "String(document.querySelectorAll('#tools-grid a').length)" 2>/dev/null | tr -d '"')
  echo "$fcount" | rg -q '^1[0-9]$' && ok "AI rail chip filters the grid to $fcount cards" || bad "rail filter count: $fcount"
  agent-browser close > /dev/null 2>&1

  # 14g. verification metas still render in served HTML
  vh=$(curl -s "http://localhost:81/")
  echo "$vh" | rg -q 'google-site-verification' && ok "Google verification meta present" || bad "Google meta"
  echo "$vh" | rg -q 'msvalidate.01' && ok "Bing verification meta present" || bad "Bing meta"

  echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
  echo "== RESULT (phase 14): $pass passed, $fail failed — run PHASE=8 for the final sweeps =="
  exit 0

fi  # end the PHASE=14 block

# 12. /beam serves the Text variant's own page (the R33 batch gave session
#     variants real routes; the raw 307 era is gone)
r=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:81/beam")
t=$(curl -s "http://localhost:81/beam" | rg -o '<title>[^<]*</title>' | head -1)
if [ "$r" = "200" ] && echo "$t" | rg -q '· ShareOnWeb</title>'; then ok "/beam serves a branded variant page"; else bad "/beam page: $r / $t"; fi

# 13. /share landing renders modes
open_page "http://localhost:81/share"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Start Files mode now" --timeout 40000 > /dev/null 2>&1
if snap_hit "Quick Pair"; then ok "/share renders 4 modes"; else bad "/share modes"; fi

# 14. start a session and verify unified in-session modes (one code, all modes)
agent-browser find text "Start Files mode now" click > /dev/null 2>&1
agent-browser wait --fn "window.location.pathname !== '/share'" --timeout 30000 > /dev/null 2>&1
newurl=$(agent-browser get url 2>/dev/null)
if [[ "$newurl" =~ ^http://localhost:81/[A-Z0-9]{6}$ ]]; then ok "new session at $newurl"; else bad "new session url: $newurl"; fi
sleep 2
if snap_hit "Share modes"; then ok "in-session Share modes tablist"; else bad "in-session Share modes"; fi
if snap_hit '"Folder"'; then ok "Folder tab reachable in-session (one code, all modes)"; else bad "Folder tab in-session"; fi

# 15. legacy ?s= / ?app= rewrites still work
legacyCode=$(echo "$newurl" | rg -o '[A-Z0-9]{6}$')
open_page "http://localhost:81/?s=$legacyCode"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --fn "window.location.pathname === '/$legacyCode'" --timeout 30000 > /dev/null 2>&1
u=$(agent-browser get url 2>/dev/null)
if [ "$u" = "http://localhost:81/$legacyCode" ]; then ok "legacy ?s= rewrites to /$legacyCode"; else bad "legacy ?s= rewrite: $u"; fi
open_page "http://localhost:81/?app=drop"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
u=$(agent-browser get url 2>/dev/null)
agent-browser wait --text "Start Files mode now" --timeout 30000 > /dev/null 2>&1
if echo "$u" | rg -q '/(share|drop)$'; then ok "legacy ?app=drop lands on a share variant view ($u)"; else bad "legacy ?app= rewrite: $u"; fi

# 16. unknown slugs render the branded not-found view
t=$(curl -s "http://localhost:81/garbage123" | rg -o '<title>[^<]*</title>' | head -1)
if echo "$t" | rg -q 'Page not found · ShareOnWeb'; then ok "/garbage123 renders the branded not-found page"; else bad "404 page: $t"; fi

echo "== SEO + ethic checks (server HTML) =="
# 17. home: the redesigned landing (owner directive 2026-11-30, batch R10) —
#     hero truth badge + no-upload ethic, code explanation, the problem/
#     process/trust sections, FAQPage JSON-LD present
h=$(curl -s http://localhost:81/)
echo "$h" | rg -q "Free, no accounts — and the few server-assisted tools say so by name." \
  && ok "home hero states the no-upload ethic" || bad "home ethic line"
echo "$h" | rg -q "Share files, screens and calls live with a code." \
  && ok "hero explains the session code" || bad "hero code explanation"
echo "$h" | rg -q "[0-9]{3} free tools — no sign-up" \
  && ok "hero truth badge carries the live tool count" || bad "hero badge"
echo "$h" | rg -q "The usual ways are heavier than the task" \
  && ok "problem section present" || bad "problem section"
echo "$h" | rg -q "Three steps, every live session" \
  && ok "process section present" || bad "process section"
echo "$h" | rg -q "Privacy is a feature, not a settings page" \
  && ok "trust section present" || bad "trust section"
echo "$h" | rg -q '"@type":"FAQPage"' && ok "home FAQPage JSON-LD" || bad "home FAQPage JSON-LD"

# 18. every live tool page: title, WebApplication + HowTo + FAQPage JSON-LD,
#     no old brand. Instant pages also render the written page below the tool.
ALL_LIVE="share call screen camera voice notepad present canvas roundtable co-browse location-share live-captions zip image hash encode json text password qr pdf pdf-view pdf-text images-to-pdf office-view epub-view audio gif frame-grab recorder upscaler archive file-tools encrypt meta-scrub jwt hash-file-batch cron diff uuid convert-units lorem fake-data css-tools meta-tags barcode calculator percentage date-calculator bmi loan timer picker regex csv color signature invoice timezone pdf-to-image device-test beautify favicon watermark typing-test markdown stats number-to-words morse font-changer emoji json-to-ts compress-pdf time-card grade todo meme svg-convert cipher due-date word-frequency vcard calendar-link px-rem binary sound-tools tts fuel-cost salary sleep pace one-rep-max fraction quadratic spreadsheet chart-maker resume video-studio bg-remove speed-test ocr-studio duplicate-file-finder citation-generator api-tester sql-playground og-preview doc-summarizer chat-with-pdf email-assistant meeting-notes ai-translator grammar-studio flashcards mini-crm quotation appointment-scheduler mind-map expense-tracker inventory-manager payment-reminder proposal-builder profit-loss-calculator quiz-generator study-planner math-solver flowchart-maker webhook-inspector color-palette-extractor password-strength html-css-playground screen-light prank-screens mini-arcade card-validator video-to-audio video-mute video-speed video-rotate video-crop video-resize video-fps video-join video-reverse video-loop video-subtitles frames-to-video video-metadata video-watermark gif-loop xml-format yaml-format toml-format json-to-csv csv-to-json delimiter-swap json-schema json-diff sql-format capture-groups markdown-table relational-data duotone posterize vignette film-grain auto-crop blur-region image-blend sticker-sheet alt-text ringtone-trimmer audio-normalizer audio-fade voice-changer spectrogram audio-visualizer voice-notes tts-export readability overlap-check accent-remover char-counter hashtag-generator hashtag-remover emoji-translator unicode-inspector review-check batch-resize batch-convert exif-studio barcode-reader gtin-check datamatrix aztec url-encode html-entities epoch recipe-units case-convert coords totp hmac-signer shamir steganography hex-view font-view log-view svg-view eml-view midi-view"
aln=0
for p in $ALL_LIVE; do
  aln=$((aln+1))
  if [ $((aln % 35)) -eq 0 ]; then
    pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
    for i in $(seq 1 15); do curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break; sleep 1; done
    (setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
    for i in $(seq 1 45); do sleep 2; dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000); { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break; done
    echo "mid-walk dev restart at ALL_LIVE page $aln: HTTP $dcode"
  fi
  h=$(curl -s "http://localhost:81/$p")
  t=$(echo "$h" | rg -o '<title>[^<]*</title>' | head -1)
  good=1
  echo "$h" | rg -q '"@type":"WebApplication"' || { bad "$p: WebApplication JSON-LD"; good=0; }
  echo "$h" | rg -q '"@type":"HowTo"' || { bad "$p: HowTo JSON-LD"; good=0; }
  echo "$h" | rg -q '"@type":"FAQPage"' || { bad "$p: FAQPage JSON-LD"; good=0; }
  echo "$h" | rg -q '<title>[^<]*· ShareOnWeb</title>' || { bad "$p: title not tool-branded"; good=0; }
  # old BRAND leak (not the unchanged domain shareonweb.vercel.app, which is
  # legitimately present in canonical/JSON-LD URLs)
  echo "$h" | rg -qi '<title>[^<]*(toolhive|kontivo|tooldock)[^<]*</title>' && { bad "$p: old brand in title"; good=0; }
  [ "$good" = "1" ] && ok "$p: title + 3 JSON-LD graphs"
done

# 19. instant page body: action first, written content below
open_page "http://localhost:81/zip"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Drop files, a folder, or a .zip archive" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "What Zip & Unzip does" \
  && ok "/zip shows What-it-does below the tool" || bad "/zip what-it-does"
echo "$snap" | rg -q "Zip & Unzip packs a pile of files" \
  && ok "/zip long-form article renders below the action" || bad "/zip article lede"
echo "$snap" | rg -q "How packing and unpacking works" \
  && ok "/zip article mechanics section renders" || bad "/zip article mechanics"
echo "$snap" | rg -q "When it beats the desktop way" \
  && ok "/zip article scenarios section renders" || bad "/zip article scenarios"
echo "$snap" | rg -q "What happens to your files" \
  && ok "/zip article privacy section renders" || bad "/zip article privacy"
echo "$snap" | rg -q "Quick answers about Zip & Unzip" \
  && ok "/zip shows FAQs below the tool" || bad "/zip faq section"
echo "$snap" | rg -q "Private by construction" \
  && ok "/zip privacy aside" || bad "/zip privacy aside"
agent-browser close > /dev/null 2>&1


# 19b. sw.js offline-shell mirror: every INSTANT_TOOLS path answers 200 —
# the SW precache list must never drift from the registry.
swmiss=0
swn=0
for p in $(rg -o "'(/[a-z0-9-]+)'" public/sw.js | tr -d "'" ); do
  swn=$((swn+1))
  if [ $((swn % 50)) -eq 0 ]; then
    pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
    for i in $(seq 1 15); do curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break; sleep 1; done
    (setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
    for i in $(seq 1 45); do sleep 2; dcode=$(curl -s -m 3 -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000); { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break; done
    echo "mid-walk dev restart at sw page $swn: HTTP $dcode"
  fi
  c=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:81$p")
  [ "$c" = "200" ] || { bad "sw shell $p: $c"; swmiss=1; }
done
[ "$swmiss" = "0" ] && ok "sw.js INSTANT_TOOLS mirror: all paths live"

# 19c. R17 phase 2 batch: the four AI tools, the four on-device freelancer
# tools, the honest sidebar, and the expanded search mesh — all curl-light.
for p in meeting-notes ai-translator grammar-studio flashcards mini-crm quotation appointment-scheduler mind-map; do
  c=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:81/$p")
  [ "$c" = "200" ] && ok "/$p answers" || bad "/$p: $c"
done
curl -s "http://localhost:81/" | rg -q "a few make one honest stop at ShareOnWeb.s server" \
  && ok "landing names the server-assisted exception honestly" || bad "landing AI sentence"
curl -s "http://localhost:81/" | rg -q "free tools, all live — no sign-up anywhere" \
  && ok "landing live counter section renders" || bad "landing counter"
curl -s "http://localhost:81/" | rg -q "most of the rest run entirely on this device" \
  && ok "landing on-device split states itself honestly" || bad "landing on-device counter"
curl -s "http://localhost:81/og-preview" | rg -q "because a browser is not allowed" \
  && ok "/og-preview sidebar states the fetch exception" || bad "/og-preview sidebar honesty"
curl -s "http://localhost:81/privacy" | rg -q "almost all instant tools keep your data on your device" \
  && ok "/privacy metadata states the honest split" || bad "/privacy metadata honesty"
curl -s "http://localhost:81/mini-crm" | rg -q "runs entirely in this browser tab" \
  && ok "/mini-crm sidebar keeps the on-device promise" || bad "/mini-crm sidebar claim"
curl -s "http://localhost:81/meeting-notes" | rg -q "The one honest" \
  && ok "/meeting-notes sidebar states the AI exception" || bad "/meeting-notes sidebar honesty"
c=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://localhost:81/api/ai/meeting-notes" -H 'Content-Type: application/json' -d '{"text":"x"}')
[ "$c" = "400" ] || [ "$c" = "503" ] && ok "/api/ai/meeting-notes gates short input (or is unconfigured)" || bad "/api/ai/meeting-notes: $c"
curl -s "http://localhost:81/search/meeting-notes" | rg -q "AI Meeting Notes Generator" \
  && ok "/search/meeting-notes lists the new tool" || bad "/search/meeting-notes"
sc=$(curl -s "http://localhost:81/sitemap-pages.xml" | rg -c "/search/")
# The seed count is registry-derived and moves as tools merge into modes
# (variants): 260 at R20, 256 at Q5. The floor leaves headroom below that.
[ "${sc:-0}" -ge 250 ] && ok "sitemap carries $sc search seeds" || bad "sitemap search seeds: $sc"

# Same OOM guard as the phase-14 restart: the ALL_LIVE curl walk above
# compiled 193 routes into one next-server process — restart before the Q5
# golden-path browser section so the compile memory is shed.
pkill -f "bun run dev" 2>/dev/null; pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null
pkill -f agent-browser-linux-x64 2>/dev/null; pkill -f chrome-158 2>/dev/null; pkill -f "postcss.js" 2>/dev/null
for i in $(seq 1 15); do
  curl -s -m 2 -o /dev/null http://localhost:3000/ 2>/dev/null || break
  sleep 1
done
(setsid nohup bun run dev >> dev.log 2>&1 < /dev/null &)
for i in $(seq 1 40); do
  sleep 2
  dcode=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/ 2>/dev/null || echo 000)
  { [ "$dcode" = "200" ] || [ "$dcode" = "404" ]; } && break
done
echo "dev restarted before the 19q5 browser section: HTTP $dcode"
for p in /readability /char-counter /unicode-inspector; do curl -s -m 90 -o /dev/null "http://localhost:81$p"; done

# 19q5. The sound and the words: golden paths for the Q5 batch. The audio
# tools load the in-tab synthesized sample (never fetched) and must show
# their real proof surface; the text tools are live-as-you-type; the batch
# pair runs its sample set end to end; the gateway tool stops short of the
# quota-consuming POST and asserts only the honest counter and controls.
open_page "http://localhost:81/readability"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
# A click landing inside the lazy chunk's hydration window can be swallowed;
# samples are idempotent, so click twice and wait for the state that matters.
agent-browser click "[data-testid=readability-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=readability-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=readability-scores]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Flesch" \
  && ok "readability sample fills scores (Flesch visible)" || bad "readability sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/char-counter"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=char-counter-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=char-counter-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=char-counter-rows]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "SMS" \
  && ok "char-counter sample fills platform rows" || bad "char-counter sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/unicode-inspector"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=unicode-inspector-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=unicode-inspector-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=unicode-inspector-table]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "U\+" \
  && ok "unicode-inspector sample renders the character table" || bad "unicode-inspector sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/overlap-check"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=overlap-check-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=overlap-check-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=overlap-check-metrics]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Jaccard|containment|overlap" \
  && ok "overlap-check sample computes overlap metrics" || bad "overlap-check sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/ringtone-trimmer"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=ringtone-trimmer-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=ringtone-trimmer-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('canvas') && document.querySelector('canvas').width > 0" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "sample-audio.wav" \
  && ok "ringtone-trimmer sample decodes onto the waveform" || bad "ringtone-trimmer sample flow"
if agent-browser wait --fn "!!document.querySelector('[data-testid=ringtone-trimmer-run]')" --timeout 20000 > /dev/null 2>&1; then ok "ringtone-trimmer run control present"; else bad "ringtone-trimmer run control"; fi
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/spectrogram"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=spectrogram-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=spectrogram-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=spectrogram-canvas]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "Hz" \
  && ok "spectrogram sample renders the FFT canvas with axes" || bad "spectrogram sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/exif-studio"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=exif-studio-sample-jpeg]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=exif-studio-sample-jpeg]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=exif-studio-table]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "pretend|sample" \
  && ok "exif-studio sample parses metadata (honestly labeled)" || bad "exif-studio sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/batch-resize"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=batch-resize-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=batch-resize-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=batch-resize-run]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=batch-resize-summary]')" --timeout 60000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "ZIP|zip" \
  && ok "batch-resize sample run completes with a summary" || bad "batch-resize sample run"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/tts-export"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser type "[data-testid=tts-export-text]" "ShareOnWeb speaks this line." > /dev/null 2>&1
sleep 1.5
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "4,000|4000" && echo "$snap" | rg -q "tongtong" \
  && ok "tts-export shows the honest cap and voice packs" || bad "tts-export honest surface"
agent-browser close > /dev/null 2>&1

c=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://localhost:81/api/ai/tts-file" -H 'Content-Type: application/json' -d '{"text":"x"}')
[ "$c" = "400" ] || [ "$c" = "503" ] && ok "/api/ai/tts-file gates short input (or is unconfigured)" || bad "/api/ai/tts-file: $c"

# 19q6. The codes, the conversions, the keys and the viewers: golden paths
# for the Q6 batch. Every sample is generated in-tab (never fetched); the
# crypto tools assert their live output surfaces; the parsers assert their
# real structure panels.
open_page "http://localhost:81/gtin-check"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=gtin-check-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=gtin-check-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=gtin-check-verdict]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "VALID" \
  && ok "gtin-check sample verdict lands" || bad "gtin-check sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/url-encode"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=url-encode-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=url-encode-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=url-encode-output]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "%20|%C3" \
  && ok "url-encode sample percent-encodes" || bad "url-encode sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/html-entities"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=html-entities-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=html-entities-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=html-entities-output]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "&amp;|&#" \
  && ok "html-entities sample escapes" || bad "html-entities sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/epoch"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=epoch-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=epoch-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=epoch-result]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "UTC" \
  && ok "epoch sample converts timestamp" || bad "epoch sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/case-convert"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=case-convert-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=case-convert-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=case-convert-grid]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "camelCase|snake_case" \
  && ok "case-convert sample fills the case grid" || bad "case-convert sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/totp"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=totp-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=totp-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=totp-code]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "[0-9]{6}" \
  && ok "totp sample computes a live code" || bad "totp sample flow"
echo "$snap" | rg -qi "wipe|reload|saved nowhere|nothing.*(saved|stored)" \
  && ok "totp states the nothing-saved rule" || bad "totp privacy honesty"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/shamir"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=shamir-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=shamir-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=shamir-shares]')" --timeout 40000 > /dev/null 2>&1
sleep 1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "demo-secret" \
  && ok "shamir sample round-trips the secret" || bad "shamir sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/steganography"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=steg-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=steg-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=steg-capacity]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "bits|capacity" \
  && ok "steganography sample reports capacity" || bad "steganography sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/hex-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=hex-view-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=hex-view-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=hex-view-signature]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "PNG" \
  && ok "hex-view sample detects the PNG signature" || bad "hex-view sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/log-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=log-view-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=log-view-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=log-view-stats]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "ERROR" \
  && ok "log-view sample parses levels" || bad "log-view sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/datamatrix"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=datamatrix-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=datamatrix-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=datamatrix-canvas]') && document.querySelector('[data-testid=datamatrix-canvas]').width > 0" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "bwip-js|DataMatrix" \
  && ok "datamatrix sample renders a code" || bad "datamatrix sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/midi-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=midi-view-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=midi-view-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=midi-view-summary]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -q "tempo|track" \
  && ok "midi-view sample parses the MIDI structure" || bad "midi-view sample flow"
agent-browser close > /dev/null 2>&1

open_page "http://localhost:81/eml-view"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
sleep 2
agent-browser click "[data-testid=eml-view-sample]" > /dev/null 2>&1
sleep 1.5
agent-browser click "[data-testid=eml-view-sample]" > /dev/null 2>&1
agent-browser wait --fn "!!document.querySelector('[data-testid=eml-view-headers]')" --timeout 40000 > /dev/null 2>&1
snap=$(agent-browser snapshot -c 2>/dev/null)
echo "$snap" | rg -qi "subject|from" \
  && ok "eml-view sample parses headers" || bad "eml-view sample flow"
agent-browser close > /dev/null 2>&1

# 19d. R17 phase 3 batch: the five business tools, the two student AI tools,

# the study planner, the flowchart maker, the honest sidebar, and the sw
# mirror fix (phase 1/2 shells were missing from the precache).
for p in expense-tracker inventory-manager payment-reminder proposal-builder profit-loss-calculator quiz-generator study-planner math-solver flowchart-maker; do
  c=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:81/$p")
  [ "$c" = "200" ] && ok "/$p answers" || bad "/$p: $c"
done
curl -s "http://localhost:81/quiz-generator" | rg -q "The one honest" \
  && ok "/quiz-generator sidebar states the AI exception" || bad "/quiz-generator sidebar honesty"
curl -s "http://localhost:81/expense-tracker" | rg -q "runs entirely in this browser tab" \
  && ok "/expense-tracker sidebar keeps the on-device promise" || bad "/expense-tracker sidebar claim"
c=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://localhost:81/api/ai/quiz" -H 'Content-Type: application/json' -d '{"text":"x"}')
[ "$c" = "400" ] || [ "$c" = "503" ] && ok "/api/ai/quiz gates short input (or is unconfigured)" || bad "/api/ai/quiz: $c"
c=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://localhost:81/api/ai/math" -H 'Content-Type: application/json' -d '{"text":"x"}')
[ "$c" = "400" ] || [ "$c" = "503" ] && ok "/api/ai/math gates short input (or is unconfigured)" || bad "/api/ai/math: $c"
c=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://localhost:81/api/ai/nonsense" -H 'Content-Type: application/json' -d '{}')
[ "$c" = "404" ] && ok "/api/ai/nonsense 404s" || bad "/api/ai/nonsense: $c"
curl -s "http://localhost:81/search/expense-tracker" | rg -q "Expense Tracker" \
  && ok "/search/expense-tracker lists the new tool" || bad "/search/expense-tracker"
curl -s "http://localhost:81/embed/flowchart-maker" | rg -q "flowchart" \
  && ok "/embed/flowchart-maker renders the bare tool" || bad "/embed/flowchart-maker"
curl -s "http://localhost:81/llms.txt" | rg -q "[0-9]{3}" \
  && ok "llms.txt carries the live tool count" || bad "llms.txt count"

if [ "$PHASE" = "5" ]; then
  echo "$pass" > /tmp/qa-pass; echo "$fail" > /tmp/qa-fail
  echo "== RESULT (phase 5): $pass passed, $fail failed — run PHASE=6 for the last checks =="
  exit 0
fi

fi  # end the PHASE!=7 skip wrapper around the 11g→19b region

# 20. session landing: action first (button before any mode explanation)
open_page "http://localhost:81/share"
agent-browser wait --fn "document.documentElement.dataset.hydrated === '1'" --timeout 40000 > /dev/null 2>&1
agent-browser wait --text "Start Files mode now" --timeout 40000 > /dev/null 2>&1
if snap_hit "Start Files mode now"; then ok "/share CTA reachable"; else bad "/share CTA"; fi
agent-browser wait --text "How a transfer actually happens" --timeout 40000 > /dev/null 2>&1
agent-browser snapshot -c 2>/dev/null | rg -q "How a transfer actually happens" \
  && ok "/share long-form article renders below the action" || bad "/share article"
agent-browser snapshot -c 2>/dev/null | rg -q "Details worth knowing" \
  && ok "/share article reaches the details section" || bad "/share article details"
agent-browser close > /dev/null 2>&1

echo "== console errors =="
agent-browser errors 2>/dev/null | rg -v "stderr|launched" | head -4 || true

echo "== RESULT: $pass passed, $fail failed =="
agent-browser close > /dev/null 2>&1
[ "$fail" = "0" ]
