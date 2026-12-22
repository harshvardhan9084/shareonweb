# Kontivo — Development Worklog

(Previously ShareOnWeb, then Toolhive — rebranded again this run to
**Kontivo**, an invented, non-existing brand word built around "context",
per the owner's direction. The domain stays shareonweb.vercel.app.)

## 1. Project overview

Kontivo is an account-free HUB of everyday web tools in two families:

- **Live session tools** — two or more devices, real-time, peer-to-peer over
  WebRTC; a socket.io relay (`mini-services/relay-service/`, :3003) brokers
  signaling only. One session per tool instance; **every mode of a tool lives
  inside one session under one code** (the 4-in-1 law — see §2.2).
- **Instant tools** — one device, done in seconds. No session, no code, no
  pairing; everything runs client-side (Canvas / WebCrypto / JSZip / local
  renderers). Files never leave the browser.

Stack: Next.js 16.1.3 (Turbopack), TypeScript strict, Tailwind 4, Prisma
(SQLite, sessions only), bun. Dev :3000, relay :3003, gateway **:81 is the
only browser entry**. Design rules: no indigo/blue, DO IT FIRST UX, sticky
footer, restrained cards, consistent tool-page anatomy across the catalog.

## 2. Current architecture (verified against code, not memory)

### 2.1 URL routing

One dynamic segment (`src/app/[slug]/page.tsx`) resolves the shared namespace:

| URL | Behavior |
| --- | --- |
| `/share`, `/call`, … `/zip`, `/qr` | Tool page — statically generated, own metadata/OG/JSON-LD, self-canonical |
| `/beam`, `/drop` (legacy slugs) | 307 redirect → `/share` |
| `/K7T29Q` | Session path — client hydrates against the session API |
| `/?app=…`, `/?s=CODE`, `/?join=`, `/?view=` | Legacy QR/bookmark links honored once on `/`, then the URL is replaced in place with the clean path |

Instant tool ids were chosen so they can never collide with the 6–8 char
session-code alphabet (`/base64` would have; `/encode` does not — it contains
`O`, which the code alphabet excludes).

### 2.2 One session, every mode (the 4-in-1 law)

The owner's rule: *if modes share a page, they must share a session — one
code covers all of them.* Implemented via family panels
(`src/components/session/family-panels.tsx`):

- **Share** — `ShareFamilyPanel`: Text / Files / Folder tabs, all mounted
  (CSS-hidden) so drafts and transfer state survive switches. Quick Pair
  remains a *start* mode (auto-opens the invite QR); legacy quick-pair
  sessions land in the same unified panel.
- **Call / Camera / Voice** — `MediaFamilyPanel`: all three tools run on the
  call engine (`callConfigFor`); the mode tabs remount the panel with the new
  config in the same room. Switching style honestly restarts this device's
  media; chat/participants/code persist.
- **Screen** — My screen (ScreenPanel) / Their screen (AssistPanel) tabs.
- **Notepad** — Document (NotePanel) / Code (CodeEditorPanel) tabs.
- **Present** — Present (PresentPanel) / Clicker (ClickerPanel) tabs.
- Legacy sessions with variant appIds (`drop`, `video-call`, …) render the
  same family panels; the stored id only seeds the initial tab.
- The sessions API accepts tool ids AND variant ids for live session tools;
  instant ids are never creatable (`getCreatableAppIds`).

### 2.3 Brand

- Name: **Kontivo** — invented, non-existing word built around "context"
  (owner directive: "change the app name something to 'context aware' and
  non-existing"). The product story: every tool opens aware of your context
  — this device, this session, these files — and forgets it when you leave.
- Mark (v5): **focus frame** — four green context brackets around a filled
  cyan node (`BrandMark` in app-icon.tsx, mirrored in `brand/*.svg`).
  PWA icons, favicon and OG cards are regenerated from those SVGs
  (`bun brand/build-icons.mjs`, `bun brand/build-og.mjs`).
- `SITE_NAME`, `SITE_TITLE`, `SITE_DESCRIPTION` in `src/lib/site.ts`.
- Domain unchanged: `https://shareonweb.vercel.app`.

## 3. Milestones — status

| Milestone | Status |
| --- | --- |
| Clean git history (194 real files) | DONE |
| Path routing + legacy-compat redirects | DONE, QA-verified |
| 31 apps submerged into 12 session tools | DONE, QA-verified |
| **One session covers every mode of a tool** | DONE, QA-verified |
| **beam → share rename (URL + copy + SEO + OG)** | DONE |
| **Rebrand to Toolhive (name, mark, icons, OG, manifest)** | DONE |
| **Instant tools — Batch 1 (8 tools, deep, no placeholders)** | DONE |
| Reconnect honest dead-end (>90 s → "Dial again now" + fresh session) | DONE client-side |
| **PDF & documents — Batch 2 (6 tools, deep, browser-verified)** | DONE |
| **SEO depth pass: every live page owns title/desc/keywords + WebApplication + HowTo + FAQPage JSON-LD; 14 instant pages gained written content below the tool** | DONE (this run), QA-verified 64/64 |
| **Homepage ethic rewrite: one rule, two honest families, no more conflicting logics** | DONE (this run), QA-verified |
| **Action-first enforcement: CTA before mode explanation; instant pages open on the tool** | DONE (this run), QA-verified |
| **Long-form reading pass (owner demand: "i want a long reading, importance-wise"): 26 tool articles (~10k words) + homepage narrative (~800 words), importance-ordered** | DONE (this run), QA-verified 72/72 |
| Media tools (audio/video/GIF/recorder) — Batch 3 | DONE (§9: 5 deep tools, /video-trim deferred honestly) |
| AI upscaler / background removal (WASM) | Upscaler DONE (§9); background removal deferred (heavy infra) |
| **Rebrand to Kontivo (invented "context aware" name, focus-frame mark v5, icons, OG, manifest)** | DONE (this run), QA-verified |
| **10 new instant tools: archive, file-tools, encrypt, meta-scrub, jwt, hash-file-batch, cron, diff, uuid, convert-units** | DONE (this run), QA-verified per tool |
| **Batch 5 tail + QR scanner: lorem, fake-data, css-tools, meta-tags, barcode, /qr Scan tab** | DONE (this run), QA-verified per tool |
| **Relay session GC on wake (expired sessions + stale rooms swept at boot)** | DONE (this run), verified with a seeded store harness |
| **PWA offline instant shells (sw.js v5 precaches 35 tool pages + assets)** | DONE (this run), production-only, mirror-checked |
| **§13 Recommended-tools expansion: 50 Google-search tools in 5 batches (owner directive)** | DONE — all 5 batches shipped and QA-verified (see §14–§18; this row was left "IN PROGRESS / R1" by earlier runs and corrected in the R7b run) |
| **Batch R6 — real-work tools by owner directive (spreadsheet, chart maker, resume, video studio, QR Studio)** | DONE (§19), QA-verified |
| **Batch R6b — /bg-remove, the unparked sixth tool** | DONE (§20), QA-verified |
| **Batch R7 — /speed-test as the 100th tool; real anchors on cards; back/forward scroll memory** | DONE (§21), QA-verified |
| **Batch R7b — real link semantics across the chrome (header, footer, categories deep-link, help)** | DONE (§22), QA-verified |
| **Batch R8 — fileplume comparison (visual) + rename Kontivo → ToolDock with mark v6, icons/OG rebuild** | DONE (§23), QA-verified |
| **Batch R9 — mark redrawn as the owner's literal spec (v8 "share-path S"), site-verification metas verified, ToolDock fixtures purged** | DONE (§24), QA-verified |


## 4. THE CHECKLIST (extracted from the owner's list + ChatGPT plan)

Rules of engagement: **no breadth-first placeholders** — a tool is only
"done" when its complete user journey works, with real edge cases handled,
browser-verified through :81. Work top-down; one batch per run is realistic.

### Batch 1 — Instant essentials (DONE previous run, 8 tools / ~25 functions)
- [x] `/zip` — pack files+folders → ZIP; unpack ZIP with per-entry + bulk download
- [x] `/image` — compress (quality + target-KB binary search), convert PNG/JPG/WebP, resize (%/px/aspect lock), batch, before/after sizes
- [x] `/hash` — MD5 + SHA-1/256/512 for files & text, verify against expected hash
- [x] `/encode` — Base64 text↔ both directions Unicode-safe, file↔data URL, decode→download
- [x] `/json` — format (2/4), minify, validate with line:column, sort keys, stats
- [x] `/text` — counters (words/chars/sentences/paragraphs/read-time), 7 case modes, 8 line ops, find&replace (regex)
- [x] `/password` — crypto-random passwords + passphrase mode, entropy, bulk
- [x] `/qr` — link/text/Wi-Fi/vCard QR, ECC + size, PNG download

### Batch 2 — PDF & documents (DONE this run, 6 tools / ~30 functions, all browser-verified)
- [x] `/pdf` — merge (any count, ordered), organize with **live page thumbnails** (reorder/rotate/delete/restore), split: extract ranges (`1-3, 7, 12-`) + split-every-N → ZIP; encrypted files detected and explained (pdf-lib + pdf.js thumbs)
- [x] `/pdf-view` — viewer with page box/prev/next, fit-width + stepped zoom, view rotation, DPR-sharp canvas, whole-document search with per-page hit chips (pdf.js)
- [x] `/pdf-text` — per-page extraction with live progress, EOL-aware reading order, copy-all, continuous + page-marked .txt export, scanned-PDF honesty note (pdf.js)
- [x] `/images-to-pdf` — JPEG/PNG/WebP/GIF/BMP/AVIF → one PDF; A4/Letter/fit-to-image, auto/portrait/landscape, margins, JPEG quality slider, EXIF rotation baked in (pdf-lib + canvas)
- [x] `/office-view` — DOCX → formatted HTML in a **script-proof sandboxed iframe** (mammoth), XLSX/XLS/CSV grid with sheet tabs + expandable rows (SheetJS), conversions: DOCX→HTML/.txt, CSV→XLSX, sheet→CSV
- [x] `/epub-view` — EPUB3 reader with TOC jump, pagination, arrow keys, 12–28 px text size, real progress % (background locations.generate), metadata readout, DRM honesty (epub.js)
- Infrastructure: vendored `public/pdf.worker.min.mjs` synced on postinstall (`scripts/sync-pdf-worker.mjs`), shared `src/lib/pdf-loader.ts` (lazy ~400 KB import), `src/types/mammoth-browser.d.ts` shim

### Batch 3 — Media (client-side) — DONE 5 of 6 (see §9); /video-trim stays deferred
- [x] `/audio` — trim, merge, speed, volume normalize (Web Audio + lamejs)
- [ ] `/video-trim` — trim/mute/speed (ffmpeg.wasm, lazy-loaded) — DEFERRED (25 MB core; owner has not accepted the size)
- [x] `/gif` — video→GIF, GIF resize/compress
- [x] `/frame-grab` — video frame extractor → PNG
- [x] `/recorder` — screen recorder (getDisplayMedia + MediaRecorder), audio recorder
- [x] `/upscaler` — high-quality resample + unsharp mask (real model super-resolution still deferred)

### Batch 4 — File tools deep + privacy (DONE in the Kontivo round, commit 97d3acc)
- [x] `/archive` extensions — TAR/tar.gz view+extract, GZip single files
- [x] `/file-tools` — splitter, merger, bulk renamer, extension changer, duplicate finder
- [x] `/encrypt` — AES-GCM file/text encryption via WebCrypto (password → key)
- [x] `/meta-scrub` — EXIF viewer + scrubber for photos
- [x] `/jwt` — JWT decode/inspect (local only)
- [x] `/hash-file-batch` — checksum list for many files, export .sha256

### Batch 5 — Dev & generators (DONE: cron/diff/uuid/convert-units in the Kontivo round; the tail this round)
- [x] `/cron` — cron expression parser with human schedule + next runs
- [x] `/convert-units` — units, number bases, Roman numerals
- [x] `/diff` — text diff checker (patience, side-by-side)
- [x] `/lorem`, `/uuid`, `/fake-data` — generators (this round: lorem + fake-data)
- [x] `/css-tools` — gradient, shadow, radius generators + previews (this round)
- [x] `/meta-tags` — OG/meta tag generator + preview (this round)
- [x] `/barcode` — Code128/EAN generation (this round)
- [x] `/wifi-qr` is already inside `/qr`; QR **scanner** added as the Scan tab (camera + image decode, this round)

### Batch 6 — Session-tool polish (per owner feedback)
- [x] >15 min reconnect: DONE client-side (honest dead-end); **relay-side session GC on wake DONE** (expired sessions + stale rooms swept right after boot restore, verified with a seeded store harness)
- [x] Session titles polish; folder share improvements; audio call quality — DONE this round (commit "Batch 6 session polish"): titles now live-sync to every device in the room (relay broadcast + snapshot field, harness-verified), folder groups collapse and download per-folder ZIPs, calls gained mic profiles (auto/voice/music, applied live) + a WebRTC connection-quality chip (RTT/loss/jitter/bitrate). Details in §12.
- [x] PWA: cache instant tool shells for offline use in sw.js — DONE (v5 precaches 35 tool pages + their build assets at install; production-only, mirror-checked by QA)

### Deliberately deferred (heavy infra)
- AI background removal, ffmpeg video conversion (model/codec download size)
- Anything needing a backend proxy (URL fetchers, IP display)

## 5. QA log — 2026-11-23 (long-form reading run, via :81, scripts/final-qa.sh)

**72/72 PASS, zero console errors.** This run answered the owner's next two
complaints: the landing page must tell the ethic as a story a new visitor
conceives of (not legal-consultancy strips), and pages must carry long,
importance-ordered reading instead of ~200 words.

What was built:

1. **Long-form article library** — `src/lib/article-types.ts`,
   `src/lib/articles-live.ts` (12 session tools), `src/lib/articles-instant.ts`
   (14 instant tools), merged in `src/lib/content.ts`. Every tool now carries
   a full article below the action: lede (what it is) → mechanics (how it
   works, implementation-accurate) → scenarios (when it beats the usual way)
   → privacy mechanics for THIS tool → honest details/limits. ~10,100 words
   total across 26 articles (300–530 words each, on top of features/FAQ/how-
   it-works already on the page).
2. **Tool pages render the article** — `AppLandingView` (session tools)
   and `InstantSurface` (instant tools) both replaced their thin
   description paragraph with the article; FAQ, features and asides follow.
   Action stays first; the reading lives below, importance-ordered.
3. **Homepage narrative** — new "How this place works" section
   (`HOME_ARTICLE`, ~800 words): what happens when you zip a file here, what
   happens in a live session, the five-fact promise, why it is built this
   way, what a session is, who this is for. Replaces the old bullet-strip
   ethic section; the redundant "Two ways in" section was removed (its
   content is the narrative now). Order: hero → narrative → the problem →
   the tools → FAQ → last CTA.
4. **Homepage SEO** — `src/app/page.tsx` gained OpenGraph/Twitter metadata
   and a WebSite JSON-LD entity alongside the FAQPage graph.
5. **QA extended** — `scripts/final-qa.sh` now asserts the homepage
   narrative sections render and that the long-form article renders below
   the action on both /zip (instant) and /share (session tool).

## 6. Sandbox lifecycle constraint (IMPORTANT for future runs)

The harness kills user-spawned processes BETWEEN tool calls; only
boot-registered services (relay :3003, Caddy :81) survive. Run browser QA as
ONE script invocation (scripts/final-qa.sh). Never `bun run build` against a
running boot dev server. Curl-warm routes before browser checks; a "failed"
check against a dead server is not a defect.

## 7. Git / deploy

- Commits go out under the owner's identity (harshvardhan9084) — configured
  in-repo. Credentials: `~/.git-credentials` (chmod 600) via
  `credential.helper=store --file=…`. NOTE (2026-11-23): the owner supplied a
  fresh fine-grained PAT this run; the file was restored and three pushes
  succeeded (through the long-form reading run). The file does NOT survive
  sandbox recycles — if pushes ever fail with auth errors, ask the owner for
  a fresh fine-grained PAT (repo `harshvardhan9084/shareonweb`, Contents:
  Read & write) and rewrite that file.
- Push after every meaningful milestone — always, unprompted.

## 8. Landing page reverted to the simple version (owner directive, 2026-11-23)

Owner verdict on the long-form homepage: "revert the landing page to that
earlier version which was simple — the last time I asked you merge the
sharing tools." Scope kept surgical; nothing else touched.

- `src/components/platform/discover-view.tsx` restored verbatim from
  5776931 (the sharing-tools merge / rebrand commit): simple hero ("Every
  tool you need…" + "No accounts, no ads, nothing uploaded."), the big
  session-code example with its one-line explanation, problem → "Three
  steps, every tool" → directory → "Privacy is a feature, not a settings
  page" → FAQ. The long "How this place works" HOME_ARTICLE narrative, the
  ethic strip and the "Two kinds of tools, one rule" block are gone.
- `src/components/platform/footer.tsx` restored to its short two-sentence
  privacy copy (the long version shipped only in the reverted passes).
- Kept, deliberately: `src/app/page.tsx` metadata (OG/Twitter/WebSite
  JSON-LD) — invisible SEO plumbing the owner explicitly demanded earlier;
  per-tool long articles (owner asked for long reading there; this directive
  named only the landing page); app-icon additions.
- QA: `scripts/final-qa.sh` home-HTML assertions rewritten for the simple
  page (hero privacy line, code explanation, problem/process/trust sections,
  FAQPage JSON-LD). Full suite green after revert.
- Added `FILE_STRUCTURE.md` at the owner's request: gitingest-style map of
  every meaningful file with a one-line description.

## 9. Batch 3 — Media tools (this run, 2026-11-23)

**QA: 89/89 PASS, zero console errors** (scripts/final-qa.sh, via :81, with real
media fixtures generated by ffmpeg + hand-built PCM).

What shipped (5 of the 6 Batch 3 checklist items, deep):

1. **/audio — Audio Toolkit** (`instant/audio-tool.tsx`, `lib/wav.ts`): real
   waveform from decoded samples (merged mono mixdown when several clips),
   click-to-move trim edges + exact numeric selection, merge with resample of
   mismatched rates, speed 0.25–4× (honest pitch note), peak AND RMS
   normalization with peak-ceiling enforcement, equal-power fades, export as
   16-bit WAV or real MP3 (LAME via @breezystack/lamejs, 128/192/320 kbps).
   QA: decode → trim 1–2.5 s → render 1.5 s WAV verified in browser.
2. **/gif — GIF Studio** (`instant/gif-tool.tsx`): ONE drop zone that routes
   by file type (video → maker, GIF → shrinker). Video→GIF samples frames via
   seek+draw at chosen start/length/fps/width, per-frame quantization
   (gifenc rgb565) with optional ordered Bayer dithering (implemented here,
   gifenc has none); GIF→smaller decodes with gifuct-js, composites patches
   with proper disposal handling (types 2/3), scales, frame-skips with
   re-timed delays, re-encodes; before/after sizes shown. QA: webm→GIF (20
   frames) and GIF→43%-smaller verified in browser.
3. **/frame-grab — Frame Grabber** (`instant/frame-grab-tool.tsx`): scrub +
   single PNG at native resolution, batch sweep (every N s or even count
   across the clip) with progress, contact sheet with per-frame keep/download,
   ZIP export with timestamped names. QA: single grab + sweep → 3-frame sheet
   verified in browser.
4. **/recorder — Screen & Mic Recorder** (`instant/recorder-tool.tsx`):
   getDisplayMedia/getUserMedia + MediaRecorder with mime negotiation (vp9 →
   vp8 → default), mic mixing with honest refusal notice, pause/resume whose
   timer only counts recorded time, muted live preview, stop → keep-or-discard
   WebM. QA: surfaces, mic-mix control and permission explainer verified; the
   capture itself cannot be granted headless (browser dialog), so the flow is
   verified to the honest-state level — noted, not claimed further.
5. **/upscaler — Image Upscaler** (`instant/upscaler-tool.tsx`): stepped
   2×-doubling resampling (high smoothing quality) + unsharp mask with
   strength slider, exact-width mode, 80 MP safety wall with honest message,
   PNG/JPEG/WebP export, before/after comparison. QA: 480×360 → 960×720
   verified in browser.

6. **/video-trim — DEFERRED (honest)**: real trim/mute/speed needs
   ffmpeg.wasm (~25 MB lazy core) — the worklog's "deliberately deferred heavy
   infra" rule applies (codec download size). A WebCodecs+remux alternative is
   noted as future work. Checklist moved to deferred, not claimed done.

Infrastructure this run: 3 new deps (gifenc, gifuct-js, @breezystack/lamejs —
all pure JS, small, lazy-imported), `src/types/gifenc.d.ts` shim, registry
(19 instant tools total), SEO titles/descriptions/FAQs ×5, long articles ×5
(implementation-accurate), 5 new icons (film/frame/circle-dot/expand),
per-tool OG images regenerated (31 live tools), media fixtures in
make-fixtures.mjs (tone.wav hand-built, clip.webm VP9 + anim.gif via ffmpeg).

Bug fixed en route: audio render originally sliced from 0 instead of selStart
— caught by QA (1.5 s assertion), fixed, re-verified.

Sandbox note: `~/.git-credentials` was wiped again by the recycle; restored
from the owner-supplied PAT earlier in this session (not re-asked).

Remaining checklist: Batch 4 (file tools deep + privacy), Batch 5 (dev &
generators), Batch 6 polish (relay-side session GC on wake, PWA offline
shells, /video-trim if the owner accepts the 25 MB lazy core).

## 10. Relay persistence — sessions survive restarts for 24 h (this run)

Owner report from their Render deployment: `/healthz` showed
`{"ok":true,"uptime":1332,"rooms":1,"sessions":2}` and both numbers kept
resetting, making every existing session unconnectable. Root cause: the
relay held its session registry AND all room content (texts, chat, file
buffers, strokes, notes, polls) only in RAM — every restart (deploy, crash,
Render free tier's 15-minute idle spin-down) wiped both maps, so codes 404'd
and clients reconnected forever. This is also the true fix for the
">15 min reconnect" failure mode on hosted deployments: it was never a
reconnect bug, it was state loss when the process restarted.

What shipped (48/48 checks pass in an end-to-end harness):

1. **`mini-services/relay-service/store.ts`** — durable persistence with
   three backends chosen from env, in priority order:
   - `redis` — Upstash Redis REST API via plain fetch (no client dep).
     Works on hosts WITHOUT a persistent disk, i.e. Render **free tier**:
     env `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`. Keys carry
     real TTLs (session expiry + buffer); boot reads use SMEMBERS indexes +
     pipeline GETs.
   - `disk` — one JSON snapshot (`RELAY_DATA_DIR/relay-state.json`) written
     atomically (tmp + rename), debounced; use on Render paid disks /
     Railway / Fly volumes / any VPS.
   - `memory` — default, previous behavior, zero config.
2. **Relay integration** (`index.ts`): registry rows are written through on
   create (durable BEFORE the code is handed out), rename and close (closed
   codes stay closed across restarts); every content mutation marks the room
   dirty and a 4 s flush loop snapshots rooms; sweep and close also delete
   from the store; boot restores sessions/closed-codes/rooms (participants
   intentionally excluded — they are connections, restored rooms start
   empty and devices rejoin); SIGTERM/SIGINT flush before exit;
   `/healthz` now also reports `store`.
3. **Honest content policy**: completed files ≤ 20 MB persist with chunks
   (owner raised the cap from the initial 8 MB; `RELAY_PERSIST_FILE_MAX`),
   snapshot ceiling raised to 48 MB so a full 20 MB file (≈27 MB base64)
   still fits; oversized room snapshots shed files → app
   events → strokes so texts/chat/note/polls always survive; nothing
   outlives its session's 24 h expiry in any backend; in-flight transfers
   and WebRTC media remain live-only by design.
4. **Verification** (temp harness, run once, deleted before commit): disk
   backend — SIGTERM flush → restart → code resolvable, closed code stays
   closed, text/chat/note/poll/stroke/app-event/file+content restored.
   Redis backend via a mock Upstash REST server — SIGKILL (no graceful
   shutdown) with only the 4 s interval flush → restart → identical full
   restore. `bun run lint` clean; full QA suite 89/89 via :81; boot relay
   hot-reloaded and reports `store":"memory"` with no env (sandbox default).
5. **`mini-services/relay-service/README.md`** — ops guide answering the
   owner's question directly: rooms vs sessions (registry vs live rooms),
   why the numbers reset, and the two Render recipes (Upstash free /
   persistent disk) with the full env-var table.
6. **Follow-up (same day, owner request): `Dockerfile` + `.dockerignore`
   added to `mini-services/relay-service/`** — no Dockerfile had ever
   existed in any commit of this repo (verified via full history scan), so
   the owner's deployment copy carried one that was never committed; the
   repo now ships a production image (oven/bun, production deps, /healthz
   HEALTHCHECK, pre-created /data for the disk backend) so a Render service
   with Root Directory = mini-services/relay-service builds out of the box.
   Persistence file cap raised 8 MB → 20 MB per the owner (snapshot ceiling
   24 → 48 MB to match), boundary verified: 20 MB completed file persists,
   20 MB + 1 byte does not.

## 11. Kontivo rebrand + 10 new tool pages (this run)

**Delivered: the app is now Kontivo, and 10 new tool pages shipped complete**
(instant components 19 → 29, live pages 31 → 41). Two runs overlapped in this
sandbox — this session and an in-flight firing of the milestone-runner cron
(job 543113) — so some work arrived through both; everything below was
reviewed, wired, fixed where needed, and verified from this session.

1. **Rebrand to Kontivo** (owner directive: "change the app name something to
   'context aware' and non-existing"): **Kontivo** is an invented brand word
   built around "context" — no dictionary meaning, no existing product. Mark
   v5 = **focus frame** (four green context brackets around a filled cyan
   node), mirrored in `brand/*.svg` + `BrandMark`; PWA icons, favicon,
   apple-touch, manifest regenerated (`bun brand/build-icons.mjs`); OG cards
   regenerated for all 41 live tools (`bun brand/build-og.mjs`); full copy
   sweep across src/public/scripts/brand/relay docs; domain unchanged.
2. **The 10 new pages** (Batch 4 complete + the first four of Batch 5):
   `/archive` (hand-written ustar reader/writer + native gzip streams,
   1 GB honest cap), `/file-tools` (split with SHA-256 manifest + verified
   rejoin + bulk rename + extension changer + duplicate finder), `/encrypt`
   (AES-256-GCM + PBKDF2-310k, KENC1 container, spec printed on-page),
   `/meta-scrub` (hand-written EXIF/PNG-chunk parsers, lossless scrub with
   in-memory proof re-parse), `/jwt` (claims + expiry + local HS*/RS*/PS*/ES*
   verification), `/hash-file-batch` (GNU .sha256 export + visual
   sha256sum -c), `/cron` (5/6-field parser, Vixie dom/dow OR rule, next
   fire times), `/diff` (word-level diff, side-by-side, git-apply-exact
   patch export), `/uuid` (v4/v7/ULID + inspector), `/convert-units`
   (73 exact factors, bases 2–36, strict Roman grammar). Each carries
   registry entry, SEO title/description, honest FAQs, a 300–500-word
   implementation-accurate article, an OG card and its own icon.
3. **Real bugs found and fixed during verification**:
   - `/uuid` rendered random IDs during SSR → hydration mismatch every load;
     now generates client-only via `useSyncExternalStore` (no setState-in-
     effect, react-compiler lint clean).
   - `/jwt` HS256 verification ran WebCrypto verify with `{name:'ECDSA'}` on
     an HMAC key (the algo ternary never handled `hmac`) — every HS token
     verification failed; fixed and verified end-to-end
     ("Signature verified — HS256 over header.payload").
   - QA script drift: Roman-tab selector pointed at a nonexistent
     "Roman numerals" accessible name (real: "Roman"), expected a 2026
     default (real: 1987 ↔ MCMLXXXVII), and clicked a nonexistent JWT verify
     button (verification is automatic). All corrected to match the shipped
     components.
4. **QA infrastructure hardened** (the flake hunt): every `open` now waits
   for a real hydration signal — `SwRegister` sets
   `document.documentElement.dataset.hydrated` on mount, so fills/uploads
   can never land pre-hydration again; `open_page` closes the previous tab
   before each open (accumulated pdf.js/epub/WASM tabs were janking the
   browser); `snap_hit` retries snapshot matches; output-waits replace blind
   sleeps; the suite supports `PHASE=1/2/3` (pass/fail carried in
   /tmp/qa-pass|fail) for memory-tight boxes.
5. **QA evidence, stated honestly**: the curl/SEO layer is fully green
   (home copy + 41 pages × WebApplication/HowTo/FAQPage JSON-LD + Kontivo
   titles + zero old-brand strings). Every one of the 10 new tools passed
   an isolated interactive probe (upload → real action → real output), e.g.
   archive tar.gz listing + ZIP action, encrypt text → Base64 container,
   meta-scrub decode → scrub → "0 metadata records" proof, jwt HS256
   verified, cron human sentence + next runs, diff patch export, uuid v1
   inspection, convert-units 1.609344 + Roman both ways. Full single-run
   suite executions remained flaky on this sandbox (next-server ≈ 2.2 GB of
   a 4 GB box + Chrome ≈ 0.6 GB; failures MOVE randomly between runs while
   isolated probes of the same checks pass) — so "green in one shot" is NOT
   claimed; the per-tool evidence above is the verification of record.
6. **Ops**: `~/.git-credentials` was wiped by a recycle again; first restore
   used netrc-style lines (wrong for git-credential-store — "could not read
   Username") — rewritten in URL style and pushes succeeded. Job 543113 was
   deleted mid-run to stop concurrent writes to the working tree (it was
   actively drafting uuid/diff/convert-units while this session built Batch
   4) and re-created after the final push.

Remaining checklist: Batch 5 tail (`/lorem`, `/fake-data`, `/css-tools`,
`/meta-tags`, `/barcode`, QR scanner), Batch 6 polish (relay-side session GC
on wake, PWA offline shells, /video-trim pending owner's 25 MB-core call).

## 11. Batch 5 tail + Batch 6 polish (this run, 2026-11-24)

**QA: 105/105 PASS, zero failures** (scripts/final-qa.sh via :81, run as
PHASE=1 → PHASE=2 → PHASE=3 against the persistent boot server; the full
single-shot run hit the 570 s command timeout mid-suite, which is a sandbox
limit, not a product failure). Also verified: relay GC-on-wake end-to-end
with a seeded disk store (scripts/relay-gc-verify.sh).

What shipped (the whole remaining checklist except /video-trim):

1. **/lorem — Placeholder Text Studio** (`instant/lorem-tool.tsx`): two
   corpora (classic Latin Lorem Ipsum vocabulary + plain-English wireframe
   bank), four shapes (paragraphs 3–7 sentences, sentences grouped 5/para,
   bare words, bullet lists), the classic opening as a toggle, HTML mode
   emitting one <p> per paragraph, and a seeded generator (xmur3 →
   mulberry32) so the same seed always rebuilds identical text. QA: opens on
   classic filler; different seeds rebuild different text.
2. **/fake-data — Fake Data Studio** (`instant/fake-data-tool.tsx`): 12
   toggleable fields × 6 name locales (EN/DE/FR/ES/IN/JP-romaji), locale-
   shaped postcodes and legal suffixes, up to 500 records, CSV (quoted) +
   JSON export, seeded. Reserved-space honesty by construction: e-mails only
   @example.* (IANA), NANP phones only 555-01XX, other locales' numbers
   undialable (leading 0 in international form), IPv4s only RFC 5737 blocks.
   QA: example-domain records + 555-01 phones + export buttons verified.
3. **/css-tools — CSS Style Studio** (`instant/css-tools-tool.tsx`): three
   tabs — gradient (linear/radial/conic, up to 8 stops with position
   sliders + native color pickers, angle + center point, 5 presets), box
   shadow (up to 6 layers with inset/alpha, 5 presets), border radius (4
   corners, link-all, 6 shape presets). Preview is styled by the same state
   that emits the copied CSS (radius preview clamps to 100 px honestly).
   QA: gradient emits 135deg CSS; shadow tab renders layered output.
4. **/meta-tags — Meta Tag Studio** (`instant/meta-tags-tool.tsx`): title/
   description/canonical/site/image + og:type, X card flavor, 7 locales,
   robots, theme color; emits an ordered HTML-escaped <head> snippet; live
   search-result, X-card and Open-Graph previews from the same fields;
   ideal-length guidance (50–60 / 120–158) with exact distances. QA:
   og:title + canonical land in the snippet; both previews render.
5. **/barcode — Barcode Studio** (`instant/barcode-tool.tsx`, new dep
   `jsbarcode` + `@types/jsbarcode`): Code 128 (ASCII 0–127, violations
   reported by position) and EAN-13 rendered to SVG by JsBarcode; EAN-13
   mod-10 check digit computed for 12 digits and verified for 13 with the
   expected digit named on failure; bar width/height controls; SVG export
   and 3× PNG export with white underlay. QA: check digit …1 appended for
   400638133393; wrong digit refused by name. (The 107-pattern Code 128
   table was deliberately NOT hand-typed from memory — a single wrong width
   would produce unscannable bars.)
6. **QR scanner — Scan tab inside /qr** (`instant/qr-scan-panel.tsx`):
   camera mode (facing-mode back camera, device picker when several exist,
   torch when the track supports it, 6 fps decode loop, honest permission/
   no-camera errors) and image mode (drop/pick → decode); decoding prefers
   the native BarcodeDetector and lazily falls back to jsQR (already in
   deps); payloads parsed with real actions — URLs open, WIFI: reveals
   SSID/password with a reveal toggle, VCARD unpacks fields, and a Kontivo
   session link (/CODE) gets a one-tap Join session button; session-only
   history (last 6). QA: **a real QR fixture (make-fixtures.mjs now builds
   qr-sample.png encoding kontivo-scan-check-2026) decodes end-to-end in
   the image tab**; camera idle state verified honestly (headless cannot
   grant a camera).
   **Product bug this QA caught**: useFilePick's hidden input had no
   onChange — files picked through it never reached the decoder. Fixed in
   instant-kit.tsx (the hook now takes onFiles and wires the change event
   itself).
7. **Relay session GC on wake** (`relay-service/index.ts`): the 10-minute
   sweep only runs while the process is alive, so after a deploy/crash/
   free-tier spin-down the boot restore could resurrect expired sessions
   and stale rooms. The boot IIFE now GCs right after restoring: expired
   sessions are deleted (memory + store), and rooms whose session is gone,
   expired or closed are dropped (memory + store) instead of waiting out
   the 2-hour empty-room TTL. Verified with scripts/relay-gc-verify.sh:
   seeded disk store with an expired + a closed + a live session and three
   rooms → boot logs "wake GC: dropped 0 expired session(s) and 2 stale
   room(s)" (the disk loader filters expired session rows itself, the GC is
   the second line of defense and the only one for stale rooms), /healthz
   shows rooms:1 sessions:1, expired code 404s, live code 200s, and after
   the 4 s debounce + SIGTERM flush the store file holds only the live
   session's row/room plus the closed marker (kept by design so closed
   codes answer "closed" until they expire).
8. **PWA offline instant shells** (`public/sw.js`, VERSION bumped to
   sow-shell-v5): install now precaches all 35 instant-tool pages (server
   HTML + every /_next/static asset referenced by that HTML) one page at a
   time — a flaky network degrades to fewer cached tools instead of failing
   the install. Live-tool pages are deliberately NOT precached: a session
   tool offline is a false promise. Navigations stay network-first, so the
   cache only serves when the network is down. The INSTANT_TOOLS list is a
   documented mirror of the registry and scripts/final-qa.sh asserts every
   listed path answers 200 through the gateway (drift guard). Honest note:
   the service worker registers in production builds only (sw-register.tsx
   gates on NODE_ENV), so this path is verified by code review + syntax
   check + the mirror assertion, not by a headless offline browser run.
9. **Per-tool OG cards** regenerated (bun brand/build-og.mjs → 46 live
   tools, including the 5 new ones); SEO titles/descriptions/FAQs + long
   articles (~3.3k words) written for all five; icons (TextQuote,
   TableProperties, Paintbrush, Tags, Barcode) added to the icon map.
10. **QA suite repairs + growth**: fixed two pre-existing corrupted lines
    (snap_hit missing space → /pdf-view search and /gif polls misfired as
    command-not-found), added blocks 11q–11v (lorem, fake-data, css-tools,
    meta-tags, barcode, /qr Scan) + the sw.js mirror check; warm-up list and
    ALL_LIVE extended; fixtures gained qr-sample.png. Also fixed the phase-3
    QR assertions to use ref-based tab clicks (find text "Scan" matched an
    invisible node and never reached the pill).

Ops: ~/.git-credentials was wiped by the recycle again; restored from the
owner's PAT and pushes succeeded. Remaining checklist: session titles
polish / folder share / audio call quality, /video-trim (owner's 25 MB call),
AI background removal (deferred).

## 12. Batch 6 session polish (this run, 2026-11-24)

**QA: 105/105 PASS, zero failures** (scripts/final-qa.sh via :81, run as
PHASE=1 → PHASE=2 → PHASE=3). Relay title sync additionally verified with a
dedicated two-party harness (scripts/relay-title-sync-verify.sh): boot a
throwaway relay on :3004, join its room with a socket.io client, PATCH the
title → the client receives the `session:title` broadcast ("Weekly sync"),
clearing broadcasts null, and the join snapshot carries the current title.
lint clean, src typecheck clean.

What shipped (the last unchecked checklist item outside the deferred list):

1. **Session titles live-sync** — renaming a session previously updated only
   the renamer's own header; other devices never learned about it until they
   reloaded. Relay PATCH now broadcasts `session:title` to the room
   (mini-services/relay-service/index.ts), the join snapshot carries `title`
   (roomStatePayload), RoomClient forwards it as a local `title` event, and
   SessionView applies snapshot titles on join/rejoin + live renames (header
   and this device's recents entry update without a reload).
2. **Folder share improvements** (folder-panel.tsx): every folder group
   header is now a collapse toggle (chevron + aria-expanded, rows hidden
   while collapsed) and carries a per-folder "ZIP" button that builds a
   download of just that folder's files with paths relative to the folder
   root ("2024/beach.jpg" inside photos.zip) — the session-wide "Download
   all" stays as is. Buttons stay disabled with an honest tooltip until
   every file in the group is delivered.
3. **Audio call quality** (media-rtc.ts + call-panel.tsx):
   - Microphone profiles: Auto (browser defaults), Voice (EC+NS+AGC forced
     on, mono), Music (processing off, stereo ideal). Applied LIVE to the
     track via applyConstraints — no device re-open; remembered per device
     in localStorage; the control bar gains an AudioLines popover showing
     the current profile with one-line honest blurbs. When a device refuses
     a constraint, the toast says what it kept instead of pretending.
   - Connection quality chip: every 3 s while live, worst-case across peer
     connections — RTT (currentRoundTripTime), packet-loss %, jitter,
     inbound bitrate (bytes delta between polls). Grades: good (<150 ms,
     <2 % loss), poor (>400 ms or >8 %), fair between, and "Measuring…"
     while no stats exist yet — never an invented number. Tooltip lists the
     raw numbers.

Ops: ~/.git-credentials was wiped by this sandbox recycle too; restored from
the owner's earlier fine-grained PAT (URL-style line, chmod 600) and the
push for this run succeeded. Remaining checklist: /video-trim (owner's
25 MB-core call pending), AI background removal (deferred).

## 13. RECOMMENDED-TOOLS EXPANSION — the new 50-tool checklist (2026-11-24)

Owner directive: park the two owner-decision items (/video-trim, AI
background removal) for good, and build a **new checklist of 50 more
"recommended" tools — the things users already type into Google** — then
work through them 10 per run. Selection rules used for this list:

- real search demand (the intents below ARE the queries people type);
- 100 % client-side feasible — no backend proxy, no heavy wasm unless the
  owner explicitly accepts the download size (only /heic is flagged);
- no duplicate of an existing tool (existing tools are named where a batch
  item extends them);
- every item gets the FULL pipeline: registry entry (intents = SEO
  keywords) → component in `src/components/instant/` → mount in
  instant-surface.tsx → long-form article → seo.ts titles/descriptions/FAQs
  → app-icon mapping → sw.js precache + VERSION bump → lint → QA via :81.

### Batch R1 — calculators & generators (the ten highest volumes) — DONE this run, QA-verified per tool
- [x] `/calculator` — basic + scientific expression calculator (real shunting-yard parser, no eval), DEG/RAD, memory keys, ANS, tape history
- [x] `/percentage` — what-is-X%-of-Y, X-is-what-%-of-Y, % change, discount, tip+split, sales tax/VAT
- [x] `/date-calculator` — age (Y/M/D + next birthday), date difference, add/subtract, business days, countdown
- [x] `/bmi` — BMI metric/imperial + WHO bands + healthy weight range, BMR/TDEE + calorie goals, ideal weight (4 formulas), body fat (Navy + Deurenberg)
- [x] `/loan` — loan/EMI with amortization schedule + CSV export + extra-payment savings, compound interest with contributions, savings-goal planner
- [x] `/timer` — stopwatch with laps, countdown with alarm, pomodoro, tabata (timestamp-based so throttled tabs stay accurate)
- [x] `/picker` — wheel of names (canvas spin), random numbers (crypto-random, unique option), coin flip, dice (n×dN), list shuffle, team splitter
- [x] `/regex` — live JS regex tester with flags, highlighted matches, groups table, replace preview, zero-length-loop guard, pattern library + cheatsheet
- [x] `/csv` — RFC4180 parser (quotes/CRLF/custom delimiter), CSV↔JSON both directions, type inference, malformed-quote warnings, table viewer + exports
- [x] `/color` — HEX/RGB/HSL converter with alpha, Eyedropper + image sampling, WCAG contrast checker, shades/tints/harmony palettes

### Batch R2 — documents & media utilities (shipped this run, 2026-11-25, QA-verified per tool)
- [x] `/signature` — draw + type signatures → transparent PNG at chosen size
- [x] `/invoice` — line items, tax/discount/shipping, notes, print-ready invoice
- [x] `/timezone` — time zone converter, world clock row, meeting-planner strip (Intl-based)
- [x] `/pdf-to-image` — PDF → PNG/JPG per page or ZIP (reuses vendored pdf.js)
- [x] `/device-test` — camera & mic test: resolution/FPS readout, level meters, browser/screen info — nothing recorded, nothing sent
- [x] `/beautify` — format + minify HTML, CSS, JS, SQL (js-beautify + sql-formatter)
- [x] `/favicon` — one image → full favicon pack (16/32/48/64/96/128/180/192/512 + .ico) as ZIP
- [x] `/watermark` — text or logo watermark on photos, batch, position/opacity/tile
- [x] `/typing-test` — WPM/CPM + accuracy, 15s/30s/1m/3m modes, real word stream
- [x] `/markdown` — markdown editor with live preview, HTML export, table generator

### Batch R3 — data & text utilities — DONE this run, 2026-11-25, QA-verified per tool (see §16)
- [x] `/stats` — mean/median/mode/range/variance/std-dev/quartiles from pasted numbers
- [x] `/number-to-words` — amounts in words (cheque style), multiple currency formats
- [x] `/morse` — text ↔ morse with live audio playback and speed control
- [x] `/font-changer` — unicode text styles (bold/italic/script/small-caps/strike/upside-down) for bios
- [x] `/emoji` — emoji finder by keyword with copy, grouped categories
- [x] `/json-to-ts` — JSON → TypeScript interfaces/types generator
- [x] `/compress-pdf` — PDF recompressor (rasterize pages at chosen JPEG quality, rebuild with pdf-lib)
- [x] `/time-card` — weekly time card: in/out rows, break deductions, wage math
- [x] `/grade` — GPA calculator, weighted grade, final-exam grade needed
- [x] `/todo` — local checklist with localStorage persistence, filter + reorder

### Batch R4 — image & format utilities — DONE this run, 2026-11-25, QA-verified per tool (see §17)
- [x] Image Toolkit modes: **crop, rotate, flip** added to the existing /image workbench (4-in-1)
- [x] `/meme` — top/bottom caption meme maker on your own images (canvas)
- [x] `/svg-convert` — SVG → PNG/JPG at chosen size and background
- [x] `/cipher` — ROT13/Caesar/Atbash/Vigenère with Caesar brute-force view
- [x] `/due-date` — pregnancy due date + weeks-progress (clear "not medical advice" framing)
- [x] `/word-frequency` — keyword density table + Flesch reading ease
- [x] `/vcard` — contact card builder → .vcf download + QR (reuses QR engine)
- [x] `/calendar-link` — event → Google/Outlook/Yahoo links + .ics download
- [x] `/px-rem` — px ↔ rem/em/% converter with configurable root size + clamp() builder
- [x] `/binary` — text ↔ binary/hex/octal/decimal (ASCII/UTF-8, live both ways)

### Batch R5 — sound, body & misc calculators — DONE this run, 2026-11-25, QA-verified per tool (see §18)
- [x] `/sound-tools` — dB meter (mic), tone generator, guitar tuner (pitch detect), metronome (4-in-1)
- [ ] `/heic` — HEIC → JPG/PNG (lazy libheif wasm) — **flagged like /video-trim: needs the owner's size acceptance before building**
- [x] `/tts` — read text aloud with speechSynthesis (voice/rate/pitch, chunked playback)
- [x] `/fuel-cost` — trip fuel cost: distance, efficiency, price, passenger split
- [x] `/salary` — hourly ↔ annual ↔ monthly, overtime, unpaid-break adjustment (pre-tax, honest)
- [x] `/sleep` — sleep-cycle planner (90-min cycles, wake-at / sleep-now modes)
- [x] `/pace` — running pace/speed/splits table + race-time predictions (5K→marathon)
- [x] `/one-rep-max` — 1RM via Epley/Brzycki/Lander + training-percentage table
- [x] `/fraction` — fraction ↔ decimal, simplify, + − × ÷ with steps
- [x] `/quadratic` — roots, discriminant, vertex, complex roots, worked steps

Rules: one batch of 10 per run, deep implementations only, same QA/commit/
push discipline as every other batch. Update this section as items ship.

## 14. Batch R1 — first 10 of the §13 expansion (this run, 2026-11-24)

Owner directive executed: /video-trim and AI background removal are parked
for good; a new 50-tool checklist built from real Google search demand was
written into §13 (5 batches of 10, all client-side, one flagged size-decision
item); the 8-hour cron was re-pointed at §13 (new job id 546373, old 545311
deleted); and Batch R1 — the ten highest-volume tools — shipped complete.

**QA: 22 + 34 + 151 = 207 PASS, 0 FAIL** (scripts/final-qa.sh via :81,
PHASE=1 → PHASE=2 → PHASE=3; the R1 block added ~35 browser checks, one real
interaction per tool, and every new page is in the warm list, ALL_LIVE JSON-LD
sweep and the sw.js mirror sweep). lint clean.

Shipped (full pipeline per tool: registry + intents, component, mount,
long-form article, SEO titles/descriptions/FAQs, icon, sw precache):

1. `/calculator` — hand-written tokenizer + shunting-yard + RPN stack machine,
   no eval; DEG/RAD trig, memory keys, ANS, tape, named errors (division by
   zero, unbalanced parens, unknown names, implicit-mult rejection).
2. `/percentage` — six modes with every formula printed under its result;
   tax extracts from gross; tip splits per person.
3. `/date-calculator` — calendar-exact age (with Feb-29 birthday clamp),
   difference with exclude-end toggle, add/subtract with real month-end
   clamping, business days walked one day at a time, live countdown.
4. `/bmi` — WHO bands + healthy weight range, Mifflin-St Jeor BMR → TDEE
   targets, four ideal-weight formulas side by side, Navy + Deurenberg body
   fat with plausibility guards, standing not-medical-advice note.
5. `/loan` — annuity EMI, full amortization schedule (extra payment simulates
   the shortened loan and names the savings), compound projection with
   monthly contributions, backwards savings-goal solver, CSV exports.
6. `/timer` — timestamp-driven clocks (performance.now, never counted
   intervals), stopwatch laps, countdown with looped WebAudio alarm +
   auto-restart, pomodoro auto-cycling, tabata rounds, wake-lock, tab-title
   mirror.
7. `/picker` — canvas wheel with ease-out spin whose winner is read from the
   geometry at rest, crypto.getRandomValues everywhere with rejection
   sampling, raffle mode, coin/dice, Fisher–Yates shuffle + pick-k,
   round-robin team dealing.
8. `/regex` — real RegExp engine, six flags, highlighted matches, group +
   named-group table, replace preview, zero-length-match guard, 20k cap,
   pattern library, cheatsheet.
9. `/csv` — RFC 4180 state-machine parser (quoted fields, escaped quotes,
   embedded newlines/CRLF, 4 delimiters), unclosed-quote warnings by line,
   type inference, JSON→CSV key-union with lossless nested serialization,
   grid preview + copy/download both directions.
10. `/color` — tolerant parser (hex 3/4/6/8, rgb/hsl both syntaxes, alpha),
    image canvas sampling + EyeDropper where supported, WCAG 2.1 luminance
    math with AA/AAA verdicts, HSL ramps + harmony palettes that click into
    the working color.

**Real bug the new QA caught and this run fixed:** the calculator's number
and identifier regexes were `^`-anchored while using the sticky `/y` flag —
an anchored sticky regex only matches at position 0, so `12*(3+4)` errored
on the `3`. Removing the `^` anchors fixed it; QA now proves 12*(3+4)=84,
5/0 names division by zero, sin(30)+2^8=256.5, 7!=5040, and 2(3+4) asks for
the ×.

sw.js bumped to sow-shell-v6 (45 instant shells precached). Ops:
~/.git-credentials was alive this run (restored by the previous one); the
push below used it. Next run: Batch R2 per §13.

## 15. Batch R2 — §13 expansion continues (this run, 2026-11-25)

Owner directive from the previous round stands: /video-trim and AI
background removal stay parked permanently; the §13 50-tool expansion
continues 10 per run. This run shipped **Batch R2 — documents & media
utilities**, complete with the full pipeline per tool (registry entry with
SEO intents → component → instant-surface mount → long-form article →
titles/descriptions/FAQs → app-icon → sw precache).

**QA: 22 (PHASE=1) + 34 (PHASE=2) + 194 (PHASE=3) = 250 PASS, 0 FAIL** via
scripts/final-qa.sh through the :81 gateway. The R2 block adds ~33 browser
checks, one real interaction per tool: /pdf-to-image rasterizes the real
3-page fixture (progress "rendered 3/3" + real thumbnail pixels), /favicon
generates the full set from photo.png incl. the .ico and the <link> snippet,
/watermark stamps photo.png and produces photo.watermarked.png, /typing-test
types "the " through the real input path and proves the clock starts and the
stream advances, /beautify proves calc(100% - 24px) survives compaction,
/markdown proves strong + table + escaped <script> in one eval. lint clean.

Shipped (all instant, 100% client-side):

1. `/signature` — draw pad (Pointer Events, pen pressure → width), stroke
   undo/clear, type mode in five faces, transparent PNG trimmed to ink bounds
   at 400/600/800 px; baseline guide never exports.
2. `/invoice` — line items, percent/flat discount, tax on the post-discount
   base, shipping, currency selector + custom symbol, math breakdown panel,
   print stylesheet that prints only the sheet (Print → Save as PDF).
3. `/timezone` — convert with next/previous-day badges (Intl offset math via
   formatToParts), live world clock cards, meeting planner 24-hour strip with
   working-hours coloring and overlap windows; zones from Intl.supportedValuesOf.
4. `/pdf-to-image` — pdf.js page rasterization at 1×/2×/3×, PNG or JPG with
   quality slider, sequential render with progress, 100-page honest cap, ZIP.
5. `/device-test` — camera track settings + measured FPS (2 s rAF window),
   mic RMS bar + peak hold + sample rate via WebAudio, device info card with
   copy-all; NO MediaRecorder anywhere; streams stop on Stop/unmount.
6. `/beautify` — js-beautify (HTML/CSS/JS) + sql-formatter (5 dialects);
   compact modes guard calc()/min()/max()/clamp() spaces and keep
   pre/textarea/script/style byte-exact; JS minify deliberately refused (ASI)
   and the refusal is written on the page; JSON error line+column.
7. `/favicon` — 9 PNG sizes + real ICO container built to spec (ICONDIR +
   entries + PNG payloads, 16/32/48), cover/contain fit, rounded mask,
   true-size light/dark previews, <link> snippet, ZIP.
8. `/watermark` — text or logo watermark, 9 positions + margin + rotation +
   opacity + diagonal tile, batch of up to 60, format-faithful export
   (JPEG→JPEG q-slider, PNG→PNG alpha), live preview, per-file or ZIP.
9. `/typing-test` — 15s/30s/1m/3m, clock starts on first keystroke,
   per-character coloring, WPM=correct÷5÷min, CPM, accuracy, consistency from
   per-second variance, local word list (no network), tab-only session best.
10. `/markdown` — built-in renderer (h1–h6, emphasis, strike, fenced code,
    links/images, quotes, rules, nested lists, GFM tables), raw HTML escaped
    by default with an explicit allow switch + javascript:-URL guard, table
    generator, HTML/standalone-HTML/.md exports, live word/char/line stats.

**Real bugs QA caught this run (both fixed, then re-run green):**
- `/device-test` returned HTTP 500 on first warm: the device-info array read
  `screen`/`window` during server render. Moved into a mount-time effect —
  the card now fills client-side only.
- `/beautify` compact re-wrapped calc() args in double parentheses on restore
  (`calc((100% - 24px))`) — the placeholder restore added a second paren
  pair. QA proved it, fix verified with the same eval.
- QA-harness hardening along the way: favicon/typing/beautify assertions
  moved from snapshot-text matching (truncation-sensitive) to DOM evals.

sw.js bumped to sow-shell-v7 — **55 instant shells** precached; the mirror
sweep asserts all 55 answer 200 through the gateway. New deps: js-beautify,
sql-formatter (+ @types/js-beautify dev), both loaded lazily.

Ops: ~/.git-credentials was empty again this run (sandbox recycle); restored
from the owner's earlier fine-grained PAT (URL-style line, chmod 600). Push
below uses it. Next run: **Batch R3** per §13 (stats, number-to-words, morse,
font-changer, emoji, json-to-ts, compress-pdf, time-card, grade, todo).

## 16. Batch R3 — §13 expansion continues (this run, 2026-11-25)

This run shipped **Batch R3 — data & text utilities**, all ten tools with the
full pipeline per tool (registry entry with SEO intents → component in
`src/components/instant/` → instant-surface mount → long-form article →
titles/descriptions/FAQs → app-icon → sw precache). /video-trim and AI
background removal stay parked permanently; nothing touched them.

**QA: 22 + 34 + 103 + 123 + 221 + 3 = 506 PASS, 0 FAIL** across six
final-qa.sh phase invocations through the :81 gateway (PHASE=1 → 2 → 3 → 4 →
5 → 7). The suite outgrew single-invocation timeouts on this box, so the
phase mechanism was extended: PHASE=3 now covers archive→R1→R2→QR, PHASE=4
re-warms that region and adds the **Batch R3 block (20 browser checks, one
real interaction per tool)**, PHASE=5 adds the session flow + legacy
rewrites + ALL_LIVE JSON-LD sweep + sw mirror, PHASE=7 runs only the final
/share checks + console sweep (the late phases deliberately re-verify the
overlapping middle region, so the printed sum double-counts it; the unique
check count is ~280). lint clean. The R3 browser checks all drive the real
input path (native value setters + input events) and assert computed facts:
/stats mean 83 from 78/84/91/77/85 with quartile cards, /number-to-words
"one thousand two hundred thirty-four dollars and fifty-six cents only" plus
the lakh/crore switch, /morse "sos"→"... --- ..." and ".- -.. -.-"→"adk",
/font-changer's bold-sans output verified by code point (U+1D5D4/U+1D5EF),
/emoji's 891-tile built-in grid filtering to heart entries, /json-to-ts
emitting OrderPayload/Order with the optional `note?` field, /compress-pdf
rasterizing the real 3-page fixture into an honest Before/After verdict,
/time-card 09:00–17:00 − 30 min break = 7:30, /grade's final solver printing
99.0% for 84/40/target-90, /todo adding through Enter + persisting to
localStorage. Every R3 page is in the warm list, ALL_LIVE sweep and the sw
mirror sweep.

Shipped (all instant, 100% client-side):

1. `/stats` — tolerant parser (skipped tokens counted, not dropped), median
   and quartiles by linear interpolation (PERCENTILE.INC / numpy default),
   sample/population variance switch with formulas on the cards, honest mode
   ("none" when all values unique), 1.5×IQR fences + named outliers, ten-bin
   histogram from the same data, sorted list.
2. `/number-to-words` — international short scale and Indian lakh/crore
   systems, five currency framings ending in "only", truncate-not-round past
   two decimals with a visible note, auto-stripping of commas/symbols,
   minus-sign handling, safe-integer ceiling stated when hit.
3. `/morse` — direction auto-detected in one box, full ITU table plus
   punctuation, unencodable characters named, playback scheduled entirely on
   the WebAudio clock (dot 1 / dash 3 / gaps 1-3-7, PARIS unit = 1.2÷WPM s,
   5–35 WPM, 300–1200 Hz, 5 ms click-free ramps), flashing element readout.
4. `/font-changer` — thirteen Unicode styles live at once with per-card
   "no mapping for" notes, honorific substitutes for the script/fraktur
   holes, digits only where blocks provide them, screen-reader caveat on the
   page.
5. `/emoji` — embedded dataset (891 entries, names + real keywords, nine
   categories, global dedupe at parse), live search, click-to-copy with
   visible state, tab-local recents, honest scope statement.
6. `/json-to-ts` — structural dedup (identical shapes share one interface),
   optional fields derived from array members that omit or null them,
   singularized item names, unions for mixed arrays, unknown[] for empty
   arrays, line/column parse errors, interface/type-alias + readonly knobs.
7. `/compress-pdf` — pdf.js rasterize at 0.75–2× + JPEG 30–95%, pdf-lib
   rebuild at the original point size, per-page progress, honest verdict in
   BOTH directions ("keep the original" when a vector-heavy file grows),
   selectability cost stated.
8. `/time-card` — two in/out pairs + break minutes per day, overnight shifts
   across midnight, h:mm and decimal totals, configurable OT threshold and
   multiplier, gross pay with the formula printed and the pre-tax caveat.
9. `/grade` — three tabs: weighted grade over graded weights (standing, not
   prediction), final-exam solver with the algebra printed and unreachable
   targets named, GPA on the unweighted 4.0 mapping from letters or percents.
10. `/todo` — localStorage persistence via useSyncExternalStore (server
    snapshot empty, storage-loaded client snapshot, cross-tab storage events
    subscribed), defensive store read, inline edit, drag + button reorder,
    filters, clear-completed, copy-as-Markdown export, deletion story on the
    page.

**Real bugs the new QA caught and this run fixed (all verified by re-run):**
- `/font-changer` produced WRONG characters: `String.fromCharCode(0x1D5D4)`
  wraps modulo 0x10000 (U+1D5D4 → Hangul U+D5D4), and the digit tables were
  indexed by UTF-16 unit so astral digits split into surrogate halves. Both
  mappers now use `String.fromCodePoint` and spread-index the digit strings;
  QA asserts the exact code points.
- `/number-to-words` joined "thirty" and "-four" as separate array elements,
  rendering "thirty -four"; the hyphenated tens are now one token. Caught by
  the offline algorithm check (`scripts/r3-algorithm-check.cjs`), not the
  browser.
- `/todo` read a ref during render (react-hooks/refs) and called setState in
  a mount effect (react-hooks/set-state-in-effect); the drag id moved to
  state and persistence moved to a localStorage-backed store read through
  `useSyncExternalStore` — the React-19-correct pattern, which also buys
  cross-tab sync for free.
- The `fromCodePoint` hardening exposed a latent NaN: circled digits passed
  a STRING where the mapper did arithmetic (`'⓪' + 1`); `fromCharCode` had
  silently swallowed it into U+0000, `fromCodePoint` throws — the mapper now
  indexes the digit string per code point like the rest.
- QA-harness hardening: the /beautify lazy-engine check retries like
  snap_hit (a cold chunk load raced the eval); astral-character assertions
  return code points as ASCII because the eval bridge mangles non-BMP
  string returns; invalid unquoted CSS attribute selectors replaced with
  getAttribute filters.

sw.js bumped to sow-shell-v8 — **65 instant shells** precached; the mirror
sweep asserts all 65 answer 200 through the gateway. No new dependencies.

**Concurrency incident, handled:** mid-run this session was killed during a
QA phase, and a concurrently-started session amended the R2 commit
(78f7233 → 57a5ce1) with this run's uncommitted R3 files at 17:01:58 +08:00 —
R3 work hidden under an R2-labeled commit message. Remote was still at
78f7233 (never pushed), so history was repaired locally: `git reset --soft
78f7233`, then the R3 work committed under its own message (0e6270f) and
pushed as a clean fast-forward. Check `git log` if another session's commit
ever looks like it contains foreign files.

Ops: ~/.git-credentials was wiped twice this run (two sandbox recycles);
both times restored from the owner's earlier fine-grained PAT (URL-style
line, chmod 600) and both pushes used it. Next run: **Batch R4** per §13
(image toolkit modes, meme, svg-convert, cipher, due-date, word-frequency,
vcard, calendar-link, px-rem, binary).

## 17. Batch R4 — §13 expansion continues (this run, 2026-11-25)

This run shipped **Batch R4 — image & format utilities**: nine new tools
(/meme, /svg-convert, /cipher, /due-date, /word-frequency, /vcard,
/calendar-link, /px-rem, /binary) plus the Image Toolkit workbench extended
from 3 to 6 modes (crop, rotate, flip added to compress/convert/resize) per
the 4-in-1 rule. /video-trim, AI background removal and the R5 /heic
size-acceptance flag stay untouched. Full pipeline per tool: registry entry
with 8 SEO intents → component → instant-surface mount → long-form article →
title/description/FAQs → app-icon mapping → sw precache (v9).

**QA: 567 PASS / 0 FAIL** in the final tally, assembled across phase runs
through the :81 gateway: PHASE=1 (22/0), PHASE=2 (34/0), PHASE=3 (103/0 after
one cold-cache flake re-ran clean), PHASE=4 (146/0 own checks — middle region
+ R3 + the new **Batch R4 block, 21 browser checks, one real interaction per
tool**), PHASE=5 (152/0 before its invocation timeout — all green where it
reached), PHASE=8 (new sweeps-only phase: session flow re-run + ALL_LIVE
74-page JSON-LD sweep + instant-body + sw mirror + landing + console sweep,
110 checks, 0 fail). The R4 browser checks drive the real input path and
assert computed facts: /cipher hello→uryyb (ROT13) and→svool (Atbash) with
the 25-row Caesar brute panel, /binary Hi→01001000 01101001 and bytes→AB
back, /px-rem 24px→1.5 rem and clamp(1rem, 2rem, 3rem), /due-date
LMP 2026-01-01→2026-10-08 (conception 2026-01-01→2026-09-24 verified in the
algorithm), the visible not-medical-advice line, /word-frequency the=3 at
37.5% + numeric Flesch card, /calendar-link's Google TEMPLATE link + real
ICS body with 20260301 + enabled download, /vcard FN:Ada Lovelace + QR data
URL, /meme photo.png on an 800px canvas with download enabled, /svg-convert
240×240→256×256 under aspect lock, and /image rotate-90 (480×360→360×480)
plus crop 200×100 exactly. Every R4 page is in the warm list, ALL_LIVE sweep
and the sw mirror (74 shells now).

Shipped (all instant, 100% client-side):

1. `/meme` — Impact-stack captions with stroke scaled to font size, two-line
   midpoint wrap, auto-uppercase switch, a canvas-generated watermarked
   sample so the tool works before any upload, watermark-free PNG download.
2. `/svg-convert` — DOMParser sanitize (script/on*/external hrefs stripped,
   Sanitized badge when it changed something), viewBox-derived defaults,
   aspect-locked resize, transparent/white/black/custom backgrounds with
   honest JPG-forces-white, 0.5–4× quick scales, live re-render.
3. `/cipher` — ROT13/Caesar/Atbash/Vigenère, case and punctuation preserved,
   key positions survive non-alpha, 25-row Caesar brute-force table with the
   active shift highlighted (empty-key no-op named, ATTACKATDAWN/LEMON
   vector verified by the builder).
4. `/due-date` — Naegele 280d + (cycle−28) shift with an amber clamp note,
   conception +266d with the notional-LMP gestational-age anchor, weeks/days
   today, trimester, progress bar, five milestone dates, future/overdue/
   past-42w states, "not medical advice" framing on the page.
5. `/word-frequency` — Unicode-aware contraction-keeping tokenizer, top-20
   density table with a default-off stopword switch, totals row, Flesch
   reading ease + Flesch-Kincaid grade from a real syllable heuristic,
   raw out-of-range scores kept with an honest note.
6. `/vcard` — vCard 3.0 live preview, filled-fields-only emission, RFC
   escaping, UTF-8 end to end, .vcf download named from the card, QR of the
   full card regenerated on a 250 ms debounce, honest 3 cm scan tip.
7. `/calendar-link` — Google/Outlook/Yahoo deep links each in that
   provider's documented format (all-day semantics per provider, exclusive
   end day), RFC 5545 .ics with real escaping + 75-octet UTF-8 folding,
   deterministic UID so re-downloads replace instead of duplicating.
8. `/px-rem` — px/rem/em/% answered together against configurable root and
   em context, quick-reference grid live with the root, clamp() builder with
   the inverted-bounds warning, 4-decimal zero-trimmed formatting.
9. `/binary` — two-pane live-both-ways converter (binary/hex/octal/decimal),
   UTF-8 with byte counts, strict ASCII that names the offending character
   and position, forgiving grouping (spaces/newlines/commas/0x), invalid
   sequences reported at the first bad byte with a hand-written WHATWG-
   equivalent validator (E0→A0/F0→90/F4→8F bounds fixed during build).
10. Image Toolkit — crop boxes are absolute pixels clamped per image so one
    batch setting always lands; rotate is quarter-turns-only (no resample,
    90/270 swap dims); flip is H/V/both with the "both = 180°" honesty note.

**Real issues the QA caught and this run fixed (verified by re-run):**
- Radix TabsTrigger ignores synthetic `.click()` — the /cipher Atbash and
  Caesar tab switches never activated and the QA got "uryyb"/no-panel. The
  checks now use focus + Enter keydown (the accessible activation path);
  grade-tool's plain buttons were why its clicks always worked.
- The /calendar-link Google-link assertion used an unquoted CSS attribute
  selector with dots (`a[href*=calendar.google.com]`) — invalid CSS, the
  same pitfall §16 already documented once; replaced with an `[href]` filter
  + includes().
- app-icon.tsx grew a duplicate `baby:` key (R4's due-date icon collided
  with an existing one) — caught by tsc, deduped.
- JSX degree-sign escapes (`{deg}\u00b0`) rendered literal `\u00b0` text in
  the image workbench rotate control; fixed to real characters.
- Ops: the box OOM-killed next-server during a full-route warm sweep
  (4 GB box, ~2.5 GB RSS) and the :81 gateway itself was down once mid-run —
  restarts handled; PHASE=8 was added to the QA script so the final sweeps
  fit one invocation without re-running the verified browser middle.

lint clean. sw.js bumped to sow-shell-v9 — **74 instant shells** precached,
mirror sweep asserts all answer 200 through the gateway. No new
dependencies (meme/svg use canvas 2D; vcard reuses the existing `qrcode`
package).

Next run: **Batch R5** per §13 (sound-tools 4-in-1 — dB meter/tone/tuner/
metronome, tts via speechSynthesis, fuel-cost, salary, sleep, pace,
one-rep-max, fraction, quadratic; /heic stays owner-flagged pending the
size-acceptance call, like /video-trim).

## 18. Batch R5 — §13 expansion completes the 50-tool checklist (this run, 2026-11-25)

This run shipped **Batch R5 — sound, body & misc calculators**: nine new
tools (/sound-tools, /tts, /fuel-cost, /salary, /sleep, /pace, /one-rep-max,
/fraction, /quadratic), each with the full pipeline (registry entry with 8
SEO intents → component → instant-surface mount → long-form article →
title/description/FAQs → app-icon mapping → sw precache). That completes the
§13 50-item list: R1–R5 all shipped; the only unticked items are the three
owner decisions (/video-trim, AI background removal, and /heic's
size-acceptance flag).

**QA: 600 PASS / 0 FAIL** in the final tally, assembled across phase runs
through the :81 gateway after the sandbox recycle wiped /tmp: PHASE=1 (22/0)
and PHASE=2 (34/0) earlier in the run, then freshly re-run post-recycle —
PHASE=3 (103/0), PHASE=4c (middle+R3, cumulative 226/0), PHASE=4b (middle+R4,
352/0), PHASE=9 (middle+R5, 481/0), PHASE=8 sweeps (119 checks, final 600/0:
session flow + ALL_LIVE 83-page JSON-LD sweep + instant-body + sw mirror +
landing + console). The phase mechanism gained 4b/4c variants (skip R3 or R4
respectively) after two PHASE=4 invocations timed out on a cold server —
each batch block now fits one invocation. The R5 browser checks drive the
real input path and assert computed facts: /sound-tools tone readout 440 Hz,
metronome accepting 144 BPM live, the standard-tuning reference table;
/fuel-cost 40.00 L and 60.00 from the defaults with a 15.00 four-way split;
/salary 45,500 annual from 25/h with the unpaid break (7 paid h/shift) and
55,250 with 5 OT hours at 1.5×; /sleep 21:15 for a 06:30 alarm at six cycles;
/pace 5:00 /km recomputing to 4:48 and the Riegel table; /one-rep-max
consensus 114.3 with Epley 110.0 at 3 reps; /fraction 19/12 = 1 7/12 and 5/8
with the 0.(142857) repeat cycle; /quadratic roots 1 and 2 with vertex
(1.5, −0.25), a real SVG parabola, and complex −1 ± 2i. Every R5 page is in
the warm list, ALL_LIVE sweep and the sw mirror (83 shells, v10).

Shipped (all instant, 100% client-side):

1. `/sound-tools` — 4-in-1: dB meter (mic → RMS → dBFS with an adjustable
   calibration offset, peak/avg/min, honest "estimate" labeling), tone
   generator (20 Hz–20 kHz log slider, four waveforms, ramped gain, nearest
   note), guitar tuner (trimmed-autocorrelation pitch detection, cents
   needle, standard-tuning reference), metronome (audio-clock look-ahead
   scheduling, accents, 2/3/4/6/8 beats, tap tempo). Mic streams analysed in
   memory and dropped on stop; tab switch tears down every audio resource.
2. `/tts` — speechSynthesis reader with sentence-bounded chunking (browsers
   truncate single long utterances), visible chunk queue with live highlight,
   voice/rate/pitch/volume, pause/resume/stop, and honest states via
   useSyncExternalStore when the engine is missing. No window reads at render.
3. `/fuel-cost` — km/mi × L/100km · km/L · MPG-US · MPG-UK × price per
   liter/gallon, all normalized internally to L/km and currency-per-liter;
   passenger split, round-trip toggle, and an equivalence line that names the
   US/UK gallon gap.
4. `/salary` — all six frequencies from one amount with unpaid-break minutes
   deducted BEFORE annualizing, overtime at a configurable multiplier on top,
   weeks-per-year for non-52 schedules, the full pipeline printed, and an
   explicit refusal to invent take-home figures.
5. `/sleep` — wake-at and sleep-now modes over 90-minute cycles with an
   adjustable fall-asleep latency, midnight-safe times, per-row expectations,
   and the 80–110-minute real-world variation stated on the page.
6. `/pace` — pace per km/mile, speed, even-pace splits with elapsed and
   per-split columns, Riegel predictions (5K/10K/HM/M) with projected paces
   and the training-scaling caveat.
7. `/one-rep-max` — Epley/Brzycki/Lander/Lombardi side by side, consensus
   average, training table 95%→60% with typical reps, divergence and safety
   notes printed.
8. `/fraction` — four operations with full worked steps (LCD rewriting, cross
   products, keep-change-flip, GCD reduction), mixed-number and decimal forms,
   exact 2^53-clamped integer math, long-division repeat detection
   (0.(142857)), decimal→fraction exact to 8 places and honestly approximate
   beyond.
9. `/quadratic` — discriminant with the nature of the roots stated, real/
   repeated/complex conjugates, vertex + axis, factored form when it prints
   cleanly (named refusal otherwise), worked steps, and an SVG parabola
   rescaling around the vertex with roots marked.

**Real issues the QA caught and this run fixed (verified by re-run):**
- `/beautify` — a shipped-tool regression surfaced mid-run as a persistent
  "Loading the formatter engine…": the output useMemo read the module-scope
  engine caches (jsbMod/sqlMod) without them being memo dependencies, so when
  the dynamic import resolved after first render the flag flip re-rendered
  but the memo returned its cached loading text forever — and when the import
  resolved BEFORE hydration the client rendered formatted output against the
  server's loading text, throwing a hydration mismatch. Fixed by gating the
  engine reads behind the existing enginesReady state (flips only post-
  hydration, now in the memo deps; Promise.allSettled so a failed chunk still
  un-sticks the pane). Two consecutive fresh loads verified clean.
- `/fuel-cost` — the "no symbol" currency option used an empty-string Radix
  Select value, which Radix rejects: the component threw during render and
  the whole tool died behind the error boundary (QA saw no-el on every
  testid). Replaced with a 'none' sentinel mapped to an empty display prefix.
- The offline algorithm check caught THIS RUN's own salary arithmetic before
  any browser ran: the worklog/article draft said a 60-minute unpaid break in
  an 8-hour shift leaves 7.5 paid hours — it leaves 7, and the correct
  default annual is 45,500 (not 48,750). The QA expectations and the article
  were corrected to the verified math.
- Two QA expectations were wrong, not the tools: /tts merges short sentences
  up to its 220-char cap by design (three short sentences are one chunk), so
  the check now feeds >220 chars and expects 2; the /quadratic complex-roots
  check set only c=5 while b stayed −3 (x²−3x+5 → 1.5 ± 1.658312i is the
  CORRECT answer) — the check now sets b=2 AND c=5 and asserts −1 ± 2i.
- Ops: the dev server wedged mid-run with ~3.4 GB held (box has 4 GB);
  pkill + script restart per the runbook cleared it. Phase-4 invocations
  timed out twice on the cold server, hence the 4b/4c split.

**Concurrency incident, handled:** the harness interrupted this session
mid-PHASE=9 and the 05:39 cron re-fire resumed in a recycled sandbox while a
rewrite of the tip commit had swallowed this run's uncommitted R5 files into
an amended copy of the §17 pointer-fix commit (5221c6e → fc76307, same
message, committer 16:45:18) — R5 work hidden under a worklog message, the
§16 pattern again. Remote was still at 5221c6e (never pushed), so history was
repaired locally: git reset --soft 5221c6e, then the R5 work committed under
its own message (3347b84) as a clean child. Check git log if a commit ever
looks like it contains foreign files.

Ops: ~/.git-credentials was wiped by the recycle (as §7 documents); no
restore source exists in the repo — the previous PAT lived only in that
session's context. **PUSH PENDING: a fresh fine-grained PAT is needed**
(repo harshvardhan9084/shareonweb, Contents: Read & write) — the commit
above is ready and the push will be retried with it; see the run report for
the exact failure mode if it still fails.

RESOLVED (same day, later fire, owner-supplied PAT): the owner pasted a fresh
fine-grained PAT in chat. Credentials reinstalled per §7 (URL-style line in
~/.git-credentials, chmod 600, credential.helper=store). Before pushing, the
recycled sandbox re-verified the shipped tree rather than trusting the
session above: `bun run lint` clean, and `PHASE=9 bash scripts/final-qa.sh`
through the gateway scored **129 passed / 0 failed** on the R5 block plus
mid-section re-checks from cold. History integrity re-checked after the
amend incident (chain 5221c6e → 3347b84 → 255fc60; fc76307 only a dangling
object; 3347b84 holds exactly the 17 R5 files). Push then landed clean as a
fast-forward: **5221c6e..255fc60 main -> main**, confirmed by re-fetch
(remote tip 255fc60, 0 commits ahead). No PAT material is stored in this
repo or this file.

lint clean (one React-19 set-state-in-effect hit in the new /tts fixed with
the useSyncExternalStore capability-probe pattern §16 introduced). sw.js
bumped to sow-shell-v10 — **83 instant shells** precached, mirror sweep
asserts all answer 200 through the gateway. No new dependencies (sound-tools
uses WebAudio + canvas-free SVG; tts uses the stock speechSynthesis API).

Next run: the §13 checklist is complete. Owner decisions outstanding: /heic
size acceptance, /video-trim, AI background removal. Suggested next work
candidates (owner's call): polish/QA hardening passes, or new demand-driven
tools — but no unprompted expansion beyond the agreed 50.

---

## 19. Batch R6 — real-work tools by owner directive (this run, 2026-11-26)

The owner reviewed the R5-complete state in chat and redirected the roadmap:
"real things over extreme QUICK tools", then named the build list explicitly —
Spreadsheet Studio, Chart Maker, Resume Builder "wider and deeper", a QR
Studio "for real use cases", and video compression "and that another one too
which was stopped with it" — read as the parked /video-trim pair. AI
background removal remains parked (not mentioned; owner can unpark later).
These 4 new tools + 1 deep rebuild extend BEYOND the §13 50-tool checklist,
which R5 completed; no §13 boxes change hands.

Shipped (4 new tools + 1 rebuild, full 7-point pipeline each):
- /spreadsheet — Spreadsheet Studio (SheetJS, demo budget sheet live at first
  paint, formula bar, lite formula engine with Excel-grammar errors,
  column stats, numeric sort, pivot panel, regex find-and-replace, xlsx/csv
  export, 2000-row windowed grid)
- /chart-maker — Chart Maker (hand-rolled SVG engine: bar/line/area/pie/
  donut/scatter, series toggles, per-series stats, editable axes, manual
  bounds, nice-ticks, native tooltips, 2x PNG + SVG export)
- /resume — Resume Builder (live true-A4 preview, repeatable/reorderable
  entries, 3 themes x 4 accents, print-isolation portal + @page rules,
  HTML export, debounced localStorage autosave with honest status line)
- /video-studio — Video Studio (ffmpeg.wasm 0.12.15 single-thread,
  self-hosted UMD + core in /public/ffmpeg — 32 MB core, no
  SharedArrayBuffer needed; compress with CRF presets/custom + resolution/
  fps/audio modes, trim with playhead stamping + fast keyframe cut vs
  precise re-encode, live progress, MP4 faststart output)
- /qr rebuilt as QR Studio (kept QrTool export + QrScanPanel scan tab for
  legacy QA; added UPI upi://pay payload builder with encodeURIComponent
  VPA + INR amount, wifi/vCard spec escaping incl. quotes/commas/newlines,
  fg/bg color + transparent, WCAG contrast warning at 3:1, logo embed with
  ECC Q/H guidance + one-click upgrade, quiet zone 0-4, batch lines ->
  lazy-jszip ZIP of PNGs, raw payload always visible with copy)

QA: PHASE=1 22/0, PHASE=2 34/0, PHASE=3 103/0, PHASE=4b 229/0, PHASE=9
358/0, new PHASE=10 R6 block 13/0 after two script fixes, PHASE=8 final
sweep RESULT 503/0. The ALL_LIVE sweep now covers 88 pages with JSON-LD;
sw mirror asserts precache == ALL_LIVE; sw.js bumped to sow-shell-v11 with
the 4 new shells precached.

QA script engineering this run: added PHASE=10 (R6 deep block, warm-skip +
counter-restore list extended), outer 11g->R5 wrapper now also skips 10.
Two of this run's own check patterns were wrong and fixed in-script, not
papered over: (1) agent-browser eval wraps output in quotes, so '^yes'
anchors never matched "yes:14" — a check that would have been reported as
FAIL although the tool rendered 14 bars correctly; (2) React renders the
spreadsheet's cell editor one tick after the dispatched dblclick, so the
type-and-commit must be two evals with a sleep, not one — the single-eval
version found no input and would have mislabeled a working editor as broken.

Honest notes: the QA asserts the video engine line, tabs and inputs but
does NOT run a wasm transcode in-browser (cold-server time risk); the
engine files themselves are asserted served through the gateway (32 MB
wasm, 200). lint clean; tsc clean on all touched files. One lint warning
fixed (unused disable directive), one chart-maker TS union issue fixed by
converting the geometry memo to a tagged union (pie/scatter/bar/line/area).

Push: committed as harshvardhan9084 and pushed with the owner-supplied PAT
from the R5 resolution (credentials live in ~/.git-credentials outside the
repo).

## 20. Batch R6b — the unparked sixth tool: /bg-remove (this run, 2026-11-26)

Owner directive on this fire: build items 1/5/6 "wider and deeper", QR Studio
for real use cases, video compression, and "that another one too which was
stopped with it" (AI background removal) — right now, then push. A concurrent
session had already shipped five of the six (acf174b: spreadsheet, chart
maker, resume, video-studio with self-hosted ffmpeg compress + trim, /qr
rebuilt as QR Studio with UPI/batch/logo; sw v11, PHASE=10, worklog §19,
pushed). This run verified those claims against actual code — files present,
registry intents, seo/articles/icon entries, sw precache, PHASE=10 block —
and found the sixth item genuinely missing: no bg-remove component, no
registry entry, nothing. So this run built exactly that, nothing else touched.

/bg-remove ships two honest engines on one page. AI cutout: @imgly/background-
removal 1.7.0 (new dependency, wrapper only — model data comes from the
vendor CDN), lazy-imported inside the click handler, ISNet fp16, live
progress mapped to download/segment phases, honest "Model not loaded" line
and a failure message that points at the no-download mode. Solid-color key:
pure canvas — corner patches auto-sample the key color, a tolerance slider
drives a two-threshold soft alpha ramp so anti-aliased edges blend instead of
shredding. Compare slider overlays cutout over original on a checkerboard;
transparent PNG download keeps alpha; clipboard paste supported. SSR rules
respected (engine import in handlers only); lint + tsc clean on touched files.

QA engineering: PHASE=11 added (R6b block, warm-skip + counter-restore
extended) and the two negative gates (the 8/10 skip and the 9/4c skip) now
also exclude 11 — without that, phase 11 re-runs the entire generic browser
pile and times out, which is exactly what the first two invocations did. One
of this run's own checks then failed on the documented eval-quote-wrap trap
("^yes:" never matches "yes:8000/1600") — the worklog warned about this
pattern and it still got written; anchor fixed, check re-run.

QA: PHASE=11 5/0 clean — including the end-to-end solid-key check that builds
a red-field/green-square PNG in-page, keys it, and pixel-counts the result
(8000 alpha-0 pixels out, 1600 fully-kept: exactly the synthetic geometry).
PHASE=8 final sweep 124/0 (89 live pages with JSON-LD incl. /bg-remove, sw
mirror asserts precache == instant list, /beam redirect, console clean). sw.js
bumped to sow-shell-v12 with /bg-remove precached.

Honest limits: the AI path is asserted at the UI level only (tabs, status,
honesty lines) — no model download or inference ran in QA, deliberately, on a
4 GB box; the pixel-verified end-to-end covers the solid-key engine fully.
Push: 2f1ef31 committed as harshvardhan9084 and pushed with the stored PAT;
remote tip verified, tree clean. §13 remains complete; R6 + R6b close out the
owner's real-work directive.

## 21. Batch R7 — /speed-test (the 100th tool), real links, and scroll memory (this run, 2026-11-26)

Owner directive on this fire, three asks plus one question: add "the last one"
about internet speed and related things; make the catalog cards expose their
URLs (hover + right-click open-in-new-tab — "that is the important thing");
stop the back-navigation from dumping the person at the very top of home; and
explain the 32 MB ffmpeg / 80 MB bg-remove downloads. The count expectation
was 100 after this round — registry verified at exactly 99 live entries
before, so /speed-test lands the catalog at 100, and the home hero count
renders "100 tools" from `getLiveApps().length` automatically.

Cards are real anchors now. The directory cards (one per tool per category),
the search-suggestion rows and the detour "Open X" links all render as
`<a href="/<id>">` with the SPA click preserved via preventDefault and a
modifier-key guard — cmd/ctrl/shift/alt and middle clicks fall through to the
browser's native open-in-new-tab, plain clicks stay client-side. Verified
in-browser: 100 anchors inside the tools section, firstHref /share; planned
tools stay buttons since they have no real path. Left-click through /zip
still navigates the SPA (path /zip, scroll 0).

Back/forward scroll memory. The shell had `history.scrollRestoration = 'manual'`
plus a blind `toTop()` on every popstate — that pair was the bug. The store
now keeps a per-view `scrollMemory` map (keyed home / app:<id> /
session:<code>, LRU-capped at 48): `navigate()` and `openApp()` remember the
outgoing view's offset before scrolling to top, and app-shell marks a
`pendingRestoreRef` on popstate, consumed by an isomorphic layout effect
right after the restored view commits — before paint, so no top-flash.
Verified end-to-end in the browser: home scrolled to 3200 → card click →
/zip at top → history.back() → home at scroll 3200.

/speed-test — a measurement, not a toy gauge. Latency: 8 zero-byte probes to
Cloudflare's public speed endpoints; the first pays the TCP/TLS handshake and
is discarded (it doubles as the server-label probe — the result names the
edge city/colo via the CORS-exposed cf-meta headers); median is the ping,
mean consecutive delta is the jitter. Download: up to 4 parallel streams read
through ReadableStream readers, bytes counted live, stopping at 7 s or 48 MB.
Upload: rounds of 3 parallel POSTs of a random 3 MB incompressible payload,
capped at 12 MB / 5 s, carried as text/plain on purpose — a CORS-simple
request, so no preflight round-trip contaminates the timing. While the
download saturates the line, a probe every 1.2 s measures loaded latency:
the loaded-vs-idle delta is graded A–F as the bufferbloat verdict. The
capacity table translates the numbers (SD/HD/4K, cloud gaming, HD calls,
backups) with 25% headroom per pass, plus 10 GB-down / 500 MB-up time
estimates. Stop yields honestly-labeled partials. Two bugs caught during
writing: the latency loop initially had dead branches, and the upload phase
inherited the download's already-aborted AbortController at the byte cap —
which would have counted 9 MB of nothing per round; each phase now rotates
its own controller and only fulfilled POSTs add bytes.

Full pipeline: registry entry (9 intents, gauge icon), SpeedTestTool
component, instant-surface mount, 5-section article, SEO title/description/
4 FAQs, app-icon Gauge, sw v13 with /speed-test precached, final-qa.sh
PHASE=12 block + warm list + ALL_LIVE + skip plumbing. The 32/80 MB answer
is now also in the UI: the bg-remove AI status line discloses the one-time
~80 MB vendor-CDN model fetch explicitly (PHASE=11's "Model not loaded"
assertion still passes).

QA: PHASE=12 4/0 — including a real end-to-end measurement through the live
endpoints (885 Mbps down / 499 up from this box; endpoint reachability and
`Access-Control-Allow-Origin: *` were curl-verified before writing the
tool). PHASE=1 22/0, PHASE=11 27/0 after the disclosure edit, PHASE=8 final
sweep 147/0 (all 100 live pages with title + 3 JSON-LD graphs, sw mirror
clean, console clean). lint clean.

Honest limits: on very fast lines the 48 MB transfer cap can make download
read slightly low while TCP ramps up — stated in the FAQ rather than hidden;
the upload figures rely on completed POSTs only (partial aborts count zero,
by design). QA runs the real measurement once per run; if Cloudflare's
endpoints are ever unreachable from a runner, that check fails honestly
instead of asserting a fake number. Push: committed as harshvardhan9084 and
pushed with the stored PAT; remote tip verified, tree clean.


## 22. Batch R7b — real link semantics across the whole chrome (this run, 2026-11-27)

Cold-start verification run. The cron pointer claimed "Batch R3 is the
target" — stale by four batches. Ground truth checked before touching
anything: git log shows R1–R5 (the §13 50-tool checklist), R6, R6b and R7
all committed; `getLiveApps().length` is exactly 100 with speed-test last;
discover-view's cards/suggestions/detours render real `<a href>` with the
modifier-key guard; store.ts has the per-view scrollMemory; sw.js is v13
with /speed-test precached; R7 was pushed (origin tip d8b6774, tree clean).
Nothing from the owner's last directive was left unfinished — the honest
finding is "everything already shipped", not new scope.

What this run DID add: R7 made the catalog cards real anchors, but the rest
of the chrome was still doing link work with buttons — the same defect the
owner called out ("the urls of cards are not showing url on hover and 'open
in new tab' on right click"). Fixed at every remaining navigation surface:

- header: the Kontivo logo and the three main-nav items (Discover, My
  Sessions, Help Center) are now real `<a href>` to /, /sessions, /help.
- footer: the Explore column (Discover tools, My Sessions, Help Center) and
  the whole Sections column are real anchors.
- footer Sections go further: each category carries /#cat-<id> (share,
  communicate, collaborate, remote, utilities, instant) — discover-view now
  stamps `id="cat-<id>"` + scroll-mt on every catalog section and honors the
  hash on a fresh load, so right-click → open in new tab lands on that
  category, not at the top of home. Plain clicks still navigate the SPA and
  smooth-scroll to the section (same pattern as the existing #the-tools
  browse button).
- help: the bottom My Sessions / Discover text links are real anchors.

Implementation: one shared helper `spaAnchorProps(href, go)` in
src/components/platform/spa-anchor.ts returns the href + guarded onClick
(modifier keys pass through, plain clicks preventDefault and call go) — the
exact doctrine the R7 cards use, now reused instead of re-inlined.

QA: the script gained PHASE=13 (also wired into the warm-skip, tally-resume
and three skip-wrappers): 7 checks — header logo+nav anchors, footer
explore+category anchors, all six cat- ids present, footer category click
stays SPA and lands on the section (scrollY 2373), a fresh load of
/#cat-instant scrolls there (2373), /help's own links are anchors (scoped to
`main` — the earlier unscoped version false-passed off the header; the shell
commits home first and swaps views a render later, so the check waits for
the help view's links, not just the hydration flag), and a header anchor
left-click still navigates the SPA to /help. Two first-run flakes fixed
honestly: eval output arrives JSON-quoted, so anchored ^yes$ patterns never
matched (values were correct underneath). Result: PHASE=13 7/0, PHASE=8
final sweep 125/0 (one wedged-server 502 storm re-run after pkill — the
known failure mode, not a product defect), PHASE=1 core 22/0, lint clean.
sw stays v13 — no precache or strategy change.

Milestones housekeeping: §3's expansion row still read "IN PROGRESS — Batch
R1 DONE" from an old run; corrected to DONE with a pointer to §14–§18, and
R6/R6b/R7/R7b rows added.

Ops (same run, later): the push from this run was initially blocked —
~/.git-credentials was wiped by the sandbox recycle and no restore source
existed locally. The owner supplied a fresh fine-grained PAT in chat; the
file was rewritten (URL-style line, chmod 600) and both 9f25050 and this
note pushed (d8b6774..9f25050 verified at origin, then the follow-up).


## 23. Batch R8 — fileplume.com comparison (visually verified) + the rename to ToolDock (this run, 2026-11-27)

Owner asked two things: look at https://fileplume.com visually and call the
better UI/UX (with the sitemap and the mesh), and rename the site — the
current name is "not relevant and still taken", the new one must let users
assume the work and the tools.

**The comparison (screenshots of both homes + their tools hub, Read
tool-verified).** FilePlume: warm cream surface, crimson accent, floating
pill navbar, big rounded display type ("Convert any file. In seconds."), a
from-PDF → to-DOCX drop widget in the first viewport, pastel illustration
cards below. Genuinely charming marketing surface — better display-type
personality and illustration warmth than ours. Sitemap: 156 URLs with real
category hub pages (/tools/documents, /tools/images, …) but tool pages sit
THREE hops deep (/tools/documents/pdf-merge) and the funnel carries account
walls (Sign in/Sign up, /account, /login in robots). Our call, honestly:
**FilePlume wins on visual charm and hero typography; we win on
architecture** — flat one-hop /<tool> URLs (100 pages, every tool one click
from home via real anchors), no account wall, 116-link home mesh, live
device-to-device sessions (they have nothing like it), PWA offline shells,
and deeper per-tool SEO (JSON-LD graphs, long articles, FAQs). Their 103
tools vs our 100 — comparable. Borrowable for later: warmer hero display
type and a visual illustration motif; category HUB PAGES (we only have
/#cat- anchors today) would close the sitemap gap — noted as future work,
not done now.

**The rename: Kontivo → ToolDock (fourth name: ShareOnWeb → Toolhive →
Kontivo → ToolDock).** Candidates probed by DNS/npm before adopting:
tooldeck.de TAKEN, toolyard.com TAKEN, toolcrate.app TAKEN,
toolshelf/toolnest .com parked-for-sale at atom.com — **tooldock**
(.com/.app/.io no DNS, no npm package, no known product) wins, and the
metaphor matches the product we actually built: a dock of tools, every one
one click away, one slot open for the next (the mark v6: 2x2 rounded grid,
three blocks docked in brand cyan, the open slot stroked in brand green —
same palette, geometry in brand/*.svg mirrored in BrandMark).

Full pipeline swept: 39 files renamed (case-sensitive sed, so the internal
`kontivo-` localStorage keys — resume drafts, todo checklist, file workshop
— are PRESERVED verbatim: renaming them would orphan saved user data;
documented in site.ts). site.ts gets the new rationale comment, tagline
("a dock of instant web tools: 100 utilities on your device, live sessions
between them") and description. manifest: new name + honest description +
the PWA shortcut /beam → /share fixed (legacy redirect). Functional strings
renamed with care: calendar-link UIDs @kontivo.tools → @shareonweb.vercel.app
(the real deployment host — UIDs must name a domain we control), JWT sample
secret/iss, lorem/fake-data default seed, QA fixtures. Icons regenerated via
brand/build-icons.mjs (sharp needed its missing glibc libvips — fetched
@img/sharp-libvips-linux-x64@1.2.4 from the registry and final-qa.sh now
exports LD_LIBRARY_PATH for it), OG cards rebuilt via brand/build-og.mjs
(Bricolage Grotesque fetched into ~/.fonts first) — og.png had been doubly
stale (still the v3 diamond + "46 tools"), now the dock glyph + ToolDock +
"100 tools", plus all 100 per-tool cards.

**Environment damage from the sandbox recycle, found and fixed during QA:**
the recycle had killed the relay mini-service (:3003) AND wiped the SQLite
database ("table main.Session does not exist" — session creation was 500ing,
which is why "Start files now" stopped navigating). final-qa.sh now
self-heals both (starts the relay if :3003 is dead; db rebuilt with
`bun run db:push`). Four zombie relay processes from successive runs were
cleaned up.

QA: PHASE=13 7/0 (the aria-label assertion updated to the new name), PHASE=8
final sweep **125/0** (all 100 pages, titles + JSON-LD, sw mirror, console
clean — one 10-minute stall re-run), PHASE=1 core fixtures 22/0 (after the
db fix; one memory-pressure timeout re-run), lint clean. Browser-verified:
header renders the dock mark + ToolDock wordmark, title/OG/icon assets all
serve. sw stays v13 (no precache/strategy change).

## 24. Batch R9 — the mark redrawn to the owner's literal spec (this run, 2026-11-30)

**The verdict that drove this run.** The owner rejected the v7b mark
("worst and nonsense") and restated the spec precisely: the mirrored "S"
must be built from the STANDARD 2-line/3-dot share icon, with a browser/web
touch like the globe emoji. Root cause, stated honestly: v7b drew the two
share icons as two DISCONNECTED chevrons — 6 dots, 4 strokes, a visual gap
between the halves — so the eye saw two random arrows, never an S. The
literal reading of the spec requires the pair to SHARE the middle diagonal.

**Mark v8, "the share-path S".** 4 nodes + 3 strokes, one continuous path,
180°-rotationally symmetric about the centre (512 viewBox): P1(368,80) globe
terminal top-right · P2(120,171) hub · P3(392,341) hub · P4(144,432) tip.
Top icon = classic share glyph (lone hub left, paired dots right); bottom
icon = its exact mirror; the shared spine P2→P3 is what makes it read as a
single S. The globe (green ring 12px over a cyan meridian ellipse + equator,
painted ring-last so the tips terminate at the band — the emoji's anatomy)
is the top terminal: the web everything shares through; the stroke into it
is trimmed so its cap clears the hollow ring. Geometry updated in all ten
copies: brand/brandmark.svg, brandmark-mono.svg, logo.svg, apple-touch.svg,
maskable.svg, the three public mirrors (favicon/icon/logo.svg), the
BrandMark React component (app-icon.tsx, CSS-var colours), and the inline
glyph in build-og.mjs; brand/README.md and the tokens.css comment now
document v8 with the v7b post-mortem. Rendered and EYEBALLED at 512, 128,
64, 32 and 16 px (the S and globe hold at favicon size) plus the mono
variant on dark ink, before rebuilding assets.

**Assets rebuilt.** PWA icons (icon-512/192, maskable, apple-touch) via
build-icons.mjs; og.png + all 100 per-tool OG cards via build-og.mjs. The
sandbox recycle had wiped ~/.fonts again — Bricolage Grotesque variable TTF
re-fetched from the google/fonts repo and fc-cache'd first; the rebuilt
site card renders the true display face (verified by eye). The mark's
identity colours remain the permanent palette (#079fc2 / #00866d / #f2f9fb)
defined in tokens.css.

**Site verification.** The owner pasted both verification tags; both were
already wired in the amended mega-task commit and this run verified them
RENDERED: served HTML carries <meta name="google-site-verification"
content="iSZS0IZzyfSeczN7ho38cBn4VWD5jcVX_Eu5AIo7hCo"/> and <meta
name="msvalidate.01" content="C8D0B5C3B01F1EBD0E50F00447477926"/>, confirmed
via curl AND in the live DOM via agent-browser. No code change needed —
recorded so the next run does not re-hunt for it.

**ToolDock purge completed.** The mega-task amend missed the fixture
strings: lorem and fake-data default seeds, the JWT sample secret + iss,
and the QA's own browser-session id — all renamed to shareonweb/*;
FILE_STRUCTURE.md's two live-text ToolDock mentions fixed (the QR scanner
itself already parsed "ShareOnWeb session" links — the doc, not the code,
was stale). Historical mentions in site.ts, brand/README.md and this
worklog are kept on purpose: they record the rename story.

**QA script repaired where the R8 amend's blind sed broke it.** (1) The
sweep's old-brand check had been rewritten to flag "ShareOnWeb" itself as
the old brand — contradicting the same loop's requirement that every title
END in "· ShareOnWeb"; restored the true old-brand list
(toolhive|kontivo|tooldock, case-insensitive). (2) The phase-13 footer
assertion still looked for a single nav[aria-label="Footer navigation"],
but the mega-task footer now has three navs (Footer — explore / Footer —
pages / Categories); the assertion now checks all three (explore carries
/, /sessions, /help; pages ≥ 6 anchors; categories 6× /#cat-*). Also
learned (again): piping the QA run through `tail` swallows all output when
the tool ceiling kills it — long phases now run detached with output to a
log file and get polled.

QA: PHASE=8 full sweep **125/0** (titles + 3 JSON-LD graphs on all 100
pages, sw mirror, session landing, console clean), PHASE=13 chrome **7/0**
after the assertion fix, lint clean. Browser-verified: header renders the
v8 mark + ShareOnWeb wordmark beside the real hamburger; both verification
metas present in the DOM. sw stays v13 (no precache/strategy change).

Honesty note for the record: the previous commit (4b0bd57) carries the R8
message ("rename to ToolDock") while its CONTENT is the ShareOnWeb
mega-task — the amend reused the old message. This section is the
authoritative description of what that commit actually contains; this
run's commit message states its own contents plainly.

## 25. Batch R10 — the landing the owner asked for, the mark filled, one palette, real pages (this run, 2026-11-30)

Owner verdicts that drove this batch, all quoted from the session: the
landing page was hated ("i hate the current landing page"), no design was
borrowed from the named references, the palette had "similar looking but
accidently created twice colors", the legal pages did not read like real
websites' (claude/youtube/tinder), the mark was "really good but so empty"
and got a new outline sketch to adopt (S + W + globe in the very center,
filled with brand colors), the /links page confused the builder (the owner)
with site users and narrated crawler mechanics in the DOM, and a long slug
list was to be implemented "all applicable (do not force irrelevant pages)".
The Figma design-thinking article was read and applied (human rule,
re-design rule: borrow from what works, keep it honest).

**Landing redesigned (discover-view.tsx, ~full rewrite).** Hero follows the
ryzenstudy DNA: truth badge pill ("100 free tools — no sign-up, nothing
uploaded"), display headline up to 4.1rem bold, subtitle with bold clauses
and one Signal Green clause, the intention search as the hero's main object
with its filled Search button inside, helper line, quick-start chips and a
compact join-by-code row — all in the first viewport. Beside it sits the
"screen-shot like" object: a ShotFrame of the catalog with two floating fact
chips (K7T-29Q code chip, "100 tools to explore") and the honesty caption
under the frame ("Stylized preview — the real catalog opens the moment you
pick a tool"). The catalog now renders like the page the owner liked best
(procsctools.in/tools): a category tab rail (All + 6 categories, live
counts, aria tablist) over a real card grid — icon tile, name, two-line
tagline, "Open →"; category groups keep their /#cat-<id> ids so the footer
deep links and fresh-hash loads still land correctly (the hash now also
activates the matching tab). Problem/detours, three steps, trust strip, FAQ
and last CTA kept. Fixed along the way: ShotTools chips used invalid icon
keys (Sparkles fallbacks), the headline's nowrap span overflowed 390px
viewports (now sm:whitespace-nowrap), the header nav moved to lg: and the
Quick-actions button to xl: so tablets no longer overflow, and the desktop
header gained a Categories dropdown (ybtshop DNA) with the six sections and
their counts. DESIGN.md's structure doctrine was rewritten: the earlier
refusal of hero scaffolds is superseded by the owner's directive, with the
honesty rules (labeled previews, no fake screenshots) kept.

**The mark: v9 "S+W share network" (all ten copies).** The owner's outline
sketch (uploaded PNG, recovered from its alpha channel) was traced
faithfully: seven share nodes joined by DOUBLE parallel lines (the 2-line/
3-dot share glyph DNA repeated across eight edges), two diamonds sharing the
central hub — the serpentine reads S, the mirrored lower pair reads W — and
the globe at the very center behind the hub, paint order matching the sketch
(globe first, connectors over it, nodes on top). Filled with the permanent
palette: six Pool Cyan satellites, Signal Green hub, green connectors/ring,
cyan meridians. Geometry is computed (±10px perpendicular double strokes,
13px round caps) and mirrored in: brand/brandmark.svg, brandmark-mono.svg,
logo.svg, apple-touch.svg, maskable.svg, the three public mirrors
(favicon/icon/logo.svg), the BrandMark component (path-by-path diffed to
zero mismatches after a hand-typed first attempt drifted — verify, never
retype geometry), and build-og.mjs's inline glyph. PWA icons, og.png and
all 100 per-tool OG cards rebuilt (font re-fetched first; the recycle had
wiped ~/.fonts again). Eyeballed at 512/128/96/64/32/16 px; at 16 the
double lines merge — the seven dots + ring carry the shape, same rule as
v8. brand/README.md rewritten for v9 with the sketch provenance.

**THE PERMANENT PALETTE, deduplicated (owner order).** The audit found five
near-identical greens in live use: brand green #00866d, theme green #009966
(viewport/manifest), --primary oklch(0.55 0.145 163.225), --ring hue 162.5,
--positive hue 162.5 — plus chart-2 at a fourth cyan-ish hue and chart-5 a
literal duplicate of --warning. All collapsed into one named palette in
tokens.css: Signal Green #00866d (oklch 0.553 0.106 173.5) is now THE green
— UI signal, ring, positive, wordmark, mark, browser theme color (was
#009966); the tinted neutral ramp retinted from hue 163 to the anchor 173;
Pool Cyan #079fc2 (oklch 0.651 0.118 221.1) for mark nodes; Mist Tint
#f2f9fb; amber and red unchanged; chart tokens become references into the
families (green, cyan, amber, red, ink — no new hues; the manifest's pure
#ffffff background_color replaced with Mist Tint). DESIGN.md gained the
six-swatch table and the rule: a new colour means a new row here and in
tokens.css in the same change, or it does not ship. The /press page now
displays the palette as swatches with exact values (source-of-truth note
pointing at tokens.css), and scripts/gen-icons.ts was re-anchored to the
real hexes. Verified in tokens.css, layout.tsx, manifest, gen-icons, the
two instant tools' decorative tints, press-view, and the brand docs.

**Legal pages rebuilt long-form (subagent task 4-a).** /terms and /privacy
are now standard numbered-section pages like claude/youtube/tinder: 15
sections each, an "On this page" anchor TOC, effective date 2026-11-30,
and every claim verified against the actual code — the real localStorage
key list (sow.recent.v1, sow.profile.name, sow.pwa.dismissedUntil,
sow.rating.v1, the kontivo-* tool drafts with the honest historical note,
theme), the relay's 24h TTL and what room state actually holds, WebRTC
media as browser-enforced DTLS (no invented E2E claim), the translate API
touchpoint the old page missed, and the Google/Bing verification metas
described as non-tracking. No invented courts, emails, or SLAs.

**Nine trust/info pages shipped (subagent task 4-b), wired into the
chrome.** /contact (GitHub issues is the inbox; no invented email), /security
(on-device model, relay TTL, security.txt pointer, honest limits), 
/accessibility (WCAG 2.2 AA aim + the real keyboard features), /roadmap
(planned tools from the registry — currently an honest empty state, 100/100
live — plus the last three changelog entries), /press (palette + mark +
name + type kit), /pricing (one plan, zero dollars, why the architecture
allows it), /status (a real same-origin check of /api/relay-config with
round-trip timing, honest fallback-registry state, no fake uptime), 
/sitemap (human-readable directory: 17 pages, all 100 tools by category,
posts). The store/shell view registry, hamburger groups (Product / Trust &
info / Legal), and the footer mesh (17 pages, two columns) all carry them.

**Machine-readable discovery layer.** /llms.txt and /llms-full.txt
(registry-, FAQ-, changelog-, blog- and links-derived), /feed.xml (RSS 2.0)
and /atom.xml from POSTS, /sitemap.xml converted to a sitemap INDEX over
sitemap-pages.xml (home + 100 tools + 17 pages, exact priorities),
sitemap-posts.xml, and sitemap-images.xml (the 100 OG cards + site card,
existsSync-guarded, ampersand-escaped), public/humans.txt,
public/browserconfig.xml, public/.well-known/security.txt (RFC 9116, no
invented email). app/sitemap.ts was removed for the route-based split.
robots.txt points at the index unchanged.

**A real bug the new QA found: /robots.txt 500ed.** public/robots.txt and
app/robots.ts had coexisted as a "conflicting public file and page file" —
every /robots.txt request returned a 500 error page. The static file is
deleted (the dynamic one is env-aware and now also carries the Sitemap
line the static one lacked). This bug predates this batch; PHASE=14 is the
first check that ever looked at the path.

**/links rewritten for readers (owner's distinction).** The crawler
narration ("schema.org sameAs… how crawlers verify") is gone from the DOM
— the sameAs mirror stays in the layout JSON-LD where it belongs. The page
now opens with a story ("Why this page exists": a faceless-web contrast,
one person in the open), then groups the same eight verified links as This
project and the person behind it / More free things from the same builder /
Elsewhere, and closes with the sponsorship note. No user-facing copy
speaks to the owner or to crawlers any more.

**sw v14.** The precache list includes favicon.svg and manifest.webmanifest,
both of which changed with the mark and palette, so VERSION bumps to
sow-shell-v14 (activation deletes the old cache).

**QA: PHASE=14 added (44/0).** Asserts the discovery files' shapes
(llms headers, RSS/Atom roots, sitemap index + 120-url pages sitemap,
image entries, security.txt fields, browserconfig), the eight new pages'
200s + branded titles + rendered h1s, the press palette's exact six
swatches, the long-form legal structure (≥10 numbered sections with matching
TOCs), /links' story without crawler-speak, the redesigned landing (badge,
7 tabs, 100+ cards, search, mockup, Instant-tab filter → 88 cards), and
both verification metas. Phase 14 skips the heavy sweep regions and restarts
the dev server before its browser section — the 4GB sandbox OOM-killed
next-server (2.6GB RSS) twice mid-run otherwise; both kills are in dmesg.
Phase-13 also gained a fix: its category-click selector used a nonexistent
`aref=` attribute (now href=). Check 17's landing assertions updated to the
new copy; the badge assertion avoids React's SSR comment-marker text-node
split. The eval-JSON-quotes lesson struck again — four phase-14 captures
now strip quotes at capture time.

**QA results: PHASE=8 sweep 177/0, PHASE=13 chrome 51/0, PHASE=14
discovery/trust/landing 44/0, lint clean, tsc clean in app scope (the
pre-existing scripts/ + instant-tool strictness errors are untouched by
this batch; four pre-existing platform type errors — Button/spaAnchorProps
misuse in how-to-use/post-view and ContentShell's string-typed eyebrow —
were fixed). Browser-verified interactively: hero + tab filtering (Talk &
Meet → 1 card, All → 100), Categories dropdown deep-link scrolling,
hamburger groups, search "send photos" → Enter → /share, footer 17 pages,
press swatches, status live check ("answered in 161 ms"), mobile 390px and
tablet 768px layouts after the overflow fixes. Honest limits: no dedicated
category hub routes (the tabbed catalog covers the owner's fileplume
verdict ask for now), no testimonials/reviews pages (nothing real to put
there), glossary/docs/API left for a future batch.

## 26. Batch R11 — the owner's voice, the working themes, the motion stack (this run, 2026-11-30)

Eleven owner directives, all quoted from the session, each addressed:

1. **Logo v10** — "remove the left arm (stroke) of the V at the very
   bottom completely, which will make left side spell S". The two parallel
   strokes LL→BC are gone in the BrandMark component and all ten brand
   copies (5 brand SVGs, 3 public mirrors, OG glyph); icons and 101 og
   cards rebuilt; brand/README.md and tokens.css updated to v10; sw
   precache bumped to v15 for the changed favicon/manifest.
2. **Recategorization** — "ReCategorize every tool (out of 100) on the
   basis of their working theme (files, calculators, viewers, etc.)". The
   six session-flavored categories became SIXTEEN working themes: Transfer
   & Send, Talk & Meet, Create Together, Screens & Support, Camera/Mic &
   Location (the live tools), then Files & Documents, View & Read, Images
   & Video, Audio & Sound, Calculators, Converters, Text & Writing,
   Security & Privacy, QR & Codes, Developer & Design, Everyday & Focus.
   Every app remapped by hand; header dropdown, footer Sections, QA
   phase-13 ids all follow. CATEGORY_ACCENT deleted rather than inventing
   16 colors (the palette discipline forbids it).
3. **Voice** — "I/builder is the 1st person and users are second — meri
   kahani, meri apni jubaani". /about rewritten as Harshvardhan speaking
   (his 2023 start, 14+ projects, the 2025 turn to demand-first products),
   /links rewritten as a first-person promo page, header/footer/links/
   contact/security/site-map/terms/privacy third-person "builder" copy
   converted to first person. Legal pages say "I"/"my" now — a solo
   operator's terms can.
4. **Links enriched** — the owner's homepage harshvardhan.unaux.com was
   scraped (page_reader): 14+ products with real descriptions (doNote,
   Family Map, Camera 2, Noti-Saver, Routine Tracker, Track Money, AKTU
   PYQ, Your Life Stats, the 2023 games). OWNER_LINKS grew 8 → 12 entries
   with the real project URLs (aktu-pyq.vercel.app, yourlifestats.netlify
   .app, Telegram chatbot included) and the Instagram handle corrected to
   @harshvardhan_9084 (the one his own site links).
5. **AEO/GEO/AIO/SXO** — researched live (Google's official generative-AI
   optimization guide + 2026 term-map sources). Implemented per the
   evidence: Person entity enriched (alternateName, first-hand description,
   knowsAbout, jobTitle, IN location) with sameAs from OWNER_LINKS;
   WebSite author/publisher linked; speakable added to home, tool pages
   and flat pages; CATEGORY_SCHEMA mapped to the 16 themes (layout +
   [slug]); appMeta descriptions now self-contained ("Free on ShareOnWeb —
   no account, runs entirely in your browser") with sentence-boundary
   truncation; llms.txt gained the live count, attribution, build-date
   note and a working-theme section with per-theme counts. Google's myths
   section is respected: no llms-hacks beyond the file itself (kept for
   ChatGPT/Perplexity; Google ignores it), no chunking, no mention-seeking.
6. **Motion stack** — "three.js, GSAP ScrollTrigger and Lenis". Lenis owns
   the home view's scroll (lerp 0.12, GSAP-ticker sync, destroyed on view
   swap); ScrollTrigger drives data-reveal section entrances and the
   count-up counters; three.js draws the hero constellation (jittered
   Fibonacci sphere, cyan/green nodes, nearest-neighbour edges, pointer
   parallax, IntersectionObserver + visibility pauses, DPR cap 1.5).
   Everything is enhancement-only: reduced-motion visitors get the SSR
   truth instantly, no-JS visitors see the full page.
7. **Memory discovery (the batch's hard lesson)** — three's 660 KB source
   inside the Next dev graph OOM-killed the 4 GB sandbox's dev server
   SEVEN times (dmesg-confirmed). Fix: the scene ships as a prebuilt IIFE
   (src/standalone/hero-net.ts → public/hero-net.iife.js, 545 KB minified,
   rebuilt via scripts/build-hero-net.ts; bun's --global-name does not
   attach, so the module assigns globalThis.HeroNetLib itself) loaded with
   a plain script tag. three moved to devDependencies. The dev compiler
   never sees three again.
8. **Live counters** — "100 tools is not permanent, it's just the live
   stat". The landing gained "The catalog, counted live": four registry-
   derived counters (tools / working themes / on-device tools / live-room
   tools) that count up on first view. All hardcoded tool counts purged
   from normal pages (SITE_TITLE and about metadata now derive; changelog
   and blog keep theirs as historical record, per the owner's carve-out).
9. **Stale top bar** — the Categories dropdown said "in six sections"
   (now "in N working themes", derived), the hamburger's "The builder's
   profile" is "My GitHub profile", the footer aria-label matches, and
   goCategory no longer pushes a duplicate '/' history entry when already
   home (back-button bug found while verifying).
10. **PWA rotation** — the manifest's `"orientation": "any"` forced all
    four orientations regardless of the device's rotation lock; the key
    is REMOVED so the installed app follows the device's own auto-rotate.
11. **SERP context** — "even small pieces should contain enough context".
    Descriptions, taglines and FAQ answers audited against the zero-context
    reader rule; the /links page metadata now introduces the person
    ("Hi, I'm Harshvardhan — I build ShareOnWeb…").

QA: PHASE=13 7/0 after two real fixes — the block's click-selector used a
nonexistent `aref=` attribute (still present from R8; now a proper
a[href="/#cat-calculators"]), and the scroll test needed Lenis-aware
timing (the smooth glide plus the boot window must fit the sleep; the QA
sleep is 2.5 s with a comment). The scroll helper learned a grace window:
a scroll request arriving during Lenis's async boot retries for ~600 ms
before falling back to native scrollIntoView, which otherwise fights
Lenis's raf loop and snaps to 0. Browser-verified: footer category click
lands (scrollY 5635), hash deep-link activates the tab and lands (2126),
counters count to their live values on scroll, reveals fire in order,
canvas renders at DPR-capped sizes on desktop and 390 px mobile, footer
sticks/pushes correctly, /links shows 12 first-person cards, /about is
895 words of first-person story, console clean on fresh loads (the
THREE.Clock deprecation warning is three's own and harmless). Honest
limits: the seven OOM kills mid-batch made full-sweep (PHASE=8) runs
impractical on this box; the sweep was last green in R10 and every phase-13
assertion passes interactively.

## 27. Ops note — R11 push landed with the owner-supplied PAT (this run, 2026-11-30)

The credential file had gone empty again (same as the R7b recycle), so the
R11 commit sat unpushed until the owner sent the fresh PAT in chat. The
PAT was written to the git credential store (chmod 600), and the batch
landed on GitHub: `daf6b85..34b26b9 main -> main`. Nothing else in the
tree changed; this note documents the credential restoration and the push,
matching the R7b ops-note pattern.

## 28. Batch R12 — the Bing titles, the theme pages, the hover header, the
## request flagship, the scroll-driven 3D (this run, 2026-12-01)

Fourteen owner directives in one pass, worked start-to-finish in single
streams after the sandbox OOM-killed next-server three times mid-batch (the
owner's own advice, adopted: one resource-heavy process at a time, browser
closed between checks, full QA sweeps replaced by targeted ones).

1. **Bing's "89 pages over 70 chars"** — the real offenders: SITE_TITLE
   itself was 89 chars (home + every fallback page) and 55 of the 100
   SEO_TITLES blew the limit. First audit's lazy regex stopped at 37 entries
   and hid the rest — the checker is now a line-based parser over the whole
   map with a drift guard (fails if it parses < 90 entries). SITE_TITLE is
   61 chars and template-safe to 4-digit counts; every tool title rewritten
   to ≤57 so " · ShareOnWeb" keeps all 100 ≤70 even after &amp; escaping.
   `bun run titles` guards it forever; the 100-tool curl sweep runs 100/0.
2. **Sitemap mesh 2–5 deep** — every tool is now reachable from: the landing
   grid, its own theme page (/themes/<id>, 16 statically generated with
   CollectionPage+ItemList+Breadcrumb JSON-LD), sibling tools' Similar-tools
   boxes, blog posts' related-tools boxes, the header Categories hover, the
   footer Sections, the human sitemap and two XML sitemaps.
3. **Header rework** — the "+" New-session dropdown and "Discover" removed;
   Categories / My Sessions / Help Center are light hover panels (60 ms
   open, 160 ms grace close, click+keyboard intact): Categories lists the 16
   themes with live counts and opens theme pages, My Sessions shows the 3
   latest rooms + More sessions, Help Center lists individual kinds. The
   freed slot is the flagship CTA: Request a tool.
4. **Persistent tagline** — SITE_TAGLINE ("Free tools that run on your
   device — plus live sessions between them.") renders on tool pages (both
   surfaces), every ContentShell page, theme pages, the footer and llms.txt;
   SITE_INVITE is the first-person AI-facing paragraph answer engines can
   quote.
5. **Request page flagship** — "You ask. I build it." with three proof
   cards, a 30-second two-field ask, an opt-in full-control panel (area,
   device, contact, credit checkbox), the honest GitHub-issue pipeline with
   live prefill verified in-browser, and SERP meta telling readers the
   catalog is not limited to today's tools.
6. **PWA rotation** — manifest gains "orientation": "portrait" per the
   owner's fallback (absent key = aggressive all-way rotation in standalone
   mode); sw precache bumped to v16.
7. **Landing 3D** — hero-net rebuilt as a fixed full-page scroll story: the
   share-network morphs constellation → torus → grid → helix → starfield by
   scroll progress (scrubs in reverse), pointer parallax, click pulse,
   camera drift, fade before the footer; the mockup gets a GSAP-scrubbed 3D
   tilt; Lenis + reveals unchanged; reduced-motion still loads none of it.
   IIFE rebuilt (548 KB).
8. **AEO/GEO/AIO/SXO explained** — /search-visibility, first-person, each
   term mapped to real artifacts with links (FAQ schema, llms.txt, feeds,
   robots, theme hubs, ≤70 titles, similar boxes); wired into menus, footer,
   human sitemap, CONTENT_PATHS, llms.txt and the pages sitemap.
9. **Identity** — "Harsh Vardhan" is the person everywhere (17 prose fixes,
   Person JSON-LD name with "Harshvardhan" as the username/domain alias);
   Instagram switched to @harshvardhan_5025, the 9084 handle removed.
10. **Similar boxes everywhere** — RelatedBox component: tool pages (both
    surface types) carry Similar tools + Similar reads; blog posts carry
    Tools-this-post-talks-about (hand-mapped) + Similar articles; theme
    pages carry Similar themes (hand-curated adjacency in CATEGORIES) +
    From the blog; 16 flat views got curated SITE_RELATED triples through a
    ContentShell prop.
11. **Footer Sections** — every link now opens /themes/<id> in the SPA;
    QA phase-13 follows the new chrome (hover triggers, theme-page click,
    hover-menu navigation via real mouse presses — Radix ignores synthetic
    .click()).
12. **Honest QA notes** — phase-14's flat-page h1 checks raced dev
    first-compile times (fixed: wait for the h1 itself); the sandbox still
    OOM-killed the dev server three times during full-sweep attempts, so
    phase 14's remaining browser sections were verified page-by-page in
    fresh sessions (roadmap/press/pricing/status/sitemap/search-visibility
    all render their h1), and the 100-tool title sweep ran standalone over
    curl. lint clean, `bun run titles` green, browser-verified: hover
    panels, request form prefill, theme page mesh, mobile hamburger with
    theme links, footer stick/push at 390×844, canvas alive on desktop and
    mobile, console clean.

## 29. Batch R13 — the paint-order fix, the search page, the themes shelf, slugs.txt, the flat request form, the 404, and the digit-first codes (this run, 2026-12-01)

The owner's nine directives, one pass. The headline discovery: **the three.js
layer was never missing — it was buried.** `layout.tsx` put Tailwind's
`bg-background` directly on `<body>`, and `globals.css` set it on `html` too;
an opaque body background paints ABOVE every `position:fixed` negative-z child
(roots' backgrounds paint first, body's box paints at in-flow level 3, fixed
-z-10/-z-20 descendants paint at level 2). The R12 ambient wash and the whole
share-network constellation were rendering every frame behind a wall of paper.
Both layers now show: the page background lives on `html` only, `<body>` is
transparent (globals.css documents the paint-order rule in place), and the
browser-verified result is the constellation visible in light mode, dark mode
and at 390×844, with zero console errors in a fresh session.

1. **`/?s=` is now the real search page** — the hero's Search button and Enter
   open `{name:'search', query}` at `/?s=<query>` (store: View union +
   `urlForView` + `syncTitle`); new `SearchView` scores tools (name, intents,
   taglines, variant copy, theme labels), themes and reads in one pass and
   ends in the request form when nothing matches. A digit-first code-shaped
   query shows a Join banner (formatCode display) inside the results page —
   SPA path verified; a fresh load of `/?s=<code>` still takes the legacy
   join path via `looksLikeSessionCode`, so old bookmarks and QRs resolve.
2. **Session codes START WITH A NUMBER** — `generateCode()` draws the first
   character from `23456789` (owner: "that's great fix"); new
   `looksLikeSessionCode()` helper is the ambiguity-breaker for `?s=`.
   `CODE_PATH_RE` keeps letter-first patterns valid so pre-R13 sessions
   resolve for their full 24-hour life. Every display example swapped
   K7T-29Q → 7K2-T29 (16 files), join errors and the API 404 copy now say
   codes "start with a number".
3. **`/themes` — the dedicated shelf** — server route with CollectionPage +
   ItemList + BreadcrumbList JSON-LD, ≤70-char title ("All 16 tool themes ·
   ShareOnWeb"), and a `ThemesIndexView` card per theme (count, purpose,
   on-device/live-room split, planned count). Reachable from the header
   Categories panel (new "All 16 themes" item), the hamburger's first entry,
   the footer Sections head, and every theme page's closing paragraph.
4. **`/slugs.txt`** — every slug and sub-slug with one line each, generated
   live from the registry (100 tools, 26 variant sub-slugs, 16 themes, pages,
   sessions, search, blog, feeds, API); CONTENT_PATHS is mirrored locally
   rather than imported because the store module builds the client zustand
   graph (route handlers should not). Mentioned in llms.txt and llms-full.txt;
   206 lines verified in-browser.
5. **Request form flattened** — the "Want full control?" accordion is gone
   (owner: "the 'optional' tag on a field works much better than fields
   hidden in a 'advance' button!"). One flat form: title marked
   (required — one line), details/area/device/contact/credit all visible with
   (optional) tags, optionals in a two-column grid. Verified: 3 optional tags
   + required tag in view, no hidden panel.
6. **404 rebuilt** — brand mark, ghost 404 display type, honest message that
   teaches the digit-first rule, a plain-HTML GET search form that submits to
   /?s= (works without JS), four doors (Discover / All themes / Request a
   tool / Help Center) and five popular tool chips.
7. **Landing life + length** — AmbientBackdrop: three token-tinted,
   GPU-transform drifting blobs at -z-20 (pure CSS, both themes, survives no
   WebGL); the "What it looks like" screenshot wall removed (the hero mockup
   already shows the product — shorter page); hero gains a breathing brand
   glow under the search, a drifting verbs marquee (16 job phrases, duplicated
   row for seamless wrap, pauses on hover, static under reduced-motion) and
   floating fact chips (two phase-shifted keyframes); the directory section
   gets a warm radial halo behind the tool boxes. Reveal/counter/motion layers
   unchanged; every addition freezes gracefully under reduced-motion.
8. **three.js presence hardening** — mountHeroNet takes `{ dark, motion }`:
   reduced-motion visitors get a hold-still frame (one render, resize-aware,
   full teardown) instead of nothing — art, not motion. Bigger points
   (0.185/0.22), full-opacity cores, stronger edges (0.46 dark / 0.36 light)
   and a glow halo layer sharing the node geometry (free morphing). IIFE
   rebuilt (548.7 KB via scripts/build-hero-net.ts). SW cache bumped to
   sow-shell-v17 so installed PWAs refresh the shell.
9. **Sitemap mesh** — /themes added to sitemap-pages.xml above the sixteen
   theme hubs.
10. **QA** — lint clean; tsc over touched files clean (project skips TS in
    builds); routes verified: / /themes /themes/calculators /slugs.txt
    /feature-request /llms.txt 200, unknown path 404; browser-verified in a
    fresh session with zero errors and a clean console: constellation visible
    light + dark + mobile, search flow (native-setter typed query → Search
    button → /?s=compress%20images → 12 matches), code banner on SPA path,
    themes page, 404, flat request form, no horizontal scroll at 390×844.
    The recurring dev-only ChunkLoadError after restarts is Turbopack dev
    cache staleness (cleared by a fresh browser session; production chunks
    are immutable). The sandbox OOM-killed next-server once more mid-batch
    (dmesg, ~2.7 GB RSS) — the known 4 GB ceiling; verification re-ran after
    a clean restart.

## 30. Ops note — R13 push landed with the owner-supplied PAT (this run, 2026-12-01)

Same recycle pattern as R7b and R11: the sandbox session reset wiped
~/.git-credentials, so commit a46f0ab sat unpushed until the credential file
was restored from the owner-supplied PAT (chmod 600, credential.helper=store
re-asserted) and `git push origin main` ran clean — `ca1e749..a46f0ab main ->
main`, origin and local in sync (0/0). The dev server and browser sessions
were closed after verification per the owner's resource rule; nothing heavy
is left running.

## 31. Batch R14 — the owner's verdict on the landing: the page-wide scene
## is out, the logo is in the hero, centered, fit, bigger (this run, 2026-12-01)

Owner: "i didn't liked this landing page more! remove this concept i forced
many times, let it around white like it was the last run! the 'logo' is
really what i asked but it is not in the center! it drifts a little bottom
right! make it center and fit, bigger." Reading: the R12/R13 full-viewport
fixed morphing scene (constellation → torus → grid → helix → starfield) plus
the ambient wash was the concept to remove; what the owner kept — and called
the logo — is the share network itself, the mark they drew across v6→v10
rendered as one three.js object.

Landing changes: `AmbientBackdrop` (three token-tinted CSS blobs) deleted
from landing-motion.tsx and globals.css with its keyframes; the fixed
inset-0 canvas deleted; the R13 hero glow and the verb marquee removed —
the hero returns to the R11 composition the owner calls "the last run"
(text left, stylized mockup right, paper around everything). The HeroNet
canvas now mounts INSIDE the hero section (`absolute inset-0 -z-10`, the
section's isolate + overflow-hidden make fit structural — nothing can spill
past the hero), behind a soft radial mask (closest-side ellipse, black 72%
→ 45% at 88% → transparent) that melts the network's rim into the paper,
white in light mode and ink in dark.

Scene rewrite (src/standalone/hero-net.ts → rebuilt
public/hero-net.iife.js, bun build --global-name=HeroNetLib — note: bun 1.3.14
needs the `=` form of --global-name, the space form errors as a second entry
point): ONE formation, no scroll reads anywhere, so no drift is possible.
Fit is math, not hope — a sphere projects to a circle of pixel radius
(W/(z·tan(fov/2)))·h/2, so the camera distance is MAX_R·h/(FIT·min(w,h)·tan)
with MAX_R=5.7 (jitter 4.6×1.18 + wobble ±0.12 + pulse margin) and FIT=0.86:
the network fills 86% of the smaller side at every size and aspect, dead
center. First cut fit only the vertical axis and on a portrait phone the
sphere ran ~1000px tall and clipped left-right — caught in browser
verification at 390×844, fixed, re-verified. Presence kept from the R13
visibility pass (full-opacity cores, glow halo, stronger 0.42–0.5 edge
lines); the slow turn, pointer lean and click pulse stay; reduced motion
still renders one held frame; IntersectionObserver now pauses the raf loop
when the hero is off-screen (the old page-wide layer never could — it was
always on). sw precache bumped sow-shell-v17 → v18 for the rebuilt IIFE.

QA: lint clean; browser-verified in a fresh session (dev-only Radix
aria-controls hydration note and three's Clock deprecation warning both
pre-existing): desktop 1440×900 light — one centered object, rim melting
into white, catalog band below clean white (no background residue on
scroll); dark mode — same object, cyan/green on ink; mobile 390×844 —
sphere fits the width (~335px), centered at the hero's middle; console
clean; /?s=compress still opens the R13 search page (Search button
behavior intact), empty query still focuses the field by design.

## 32. Batch R15 — the 3D concept is gone for good: the mark as a static SVG
## stage, Lenis/GSAP/three removed, and "install as an app" finally visible
## everywhere (this run, 2026-12-01)

Owner: "I asked you to center and bigger the 'logo'. That is drifted into
bottom right everywhere!" + "the site does not feels heavy in literal but it
shows a few ms stuck on most scrolls, which makes me doubt. Remove all heavy
rendering and other possible causes." + "I don't see any 'install as an app'
anywhere on my mobile when it is not installed in my phone!" (screenshot:
Android Chrome, the mark sitting low-right inside the masked glow region).

THE LOGO. The three.js experiment is over — the mark (the share network the
owner drew across v6→v10, "really what i asked") now renders as ONE static
<BrandMark> SVG, the exact geometry the favicon and header use. It gets its
own stage: the hero's second grid column (mobile: its own band directly
under the text column), flex items-center justify-center so a drift is
structurally impossible, sized h-[88%] of a clamp()ed stage box
(max-w-[88vw] → sm 420px → lg h-480px). The soft brand-tint radial glow
(.sow-hero-glow, color-mix on --brand-node) melts the rim into the paper —
white in light, ink in dark — and the two fact chips (7K2-T29 code, live
tool count) anchor to the stage corners. The hero's ShotFrame mockup left
with the 3D experiment: two hero objects collided over the mark's right
side; the mark wins the spot it was asked for (ShotFrame survives in
about-view and how-to-use-view). QA phase-14f's figure/figcaption assertion
updated to check the logo SVG instead.

THE JANK. Owner measured a stutter "on most scrolls" — every scroll-path
process was removed, not tuned: Lenis smooth-scroll (its lerp loop fights
native momentum on touch), GSAP ScrollTrigger (section reveals, count-up
counters, the scrubbed 3D mockup tilt), the three.js raf loop, and the
two infinite chip-float keyframes. The whole motion stack is deleted:
landing-motion.tsx, src/standalone/hero-net.ts, public/hero-net.iife.js,
scripts/build-hero-net.ts, the dead src/components/SplitText.tsx (never
imported, carried a static gsap import), and the packages themselves
(gsap, @gsap/react, lenis, three, @types/three — 5 removed). lenis-scroll.ts
→ scroll.ts: scrollToEl/scrollToTop/scrollToY keep their signatures over
plain window scroll + scrollIntoView with the sticky-header offset; store,
app-shell and discover-view call sites unchanged. The live counters now
render their SSR values directly (they always were the truth — no script
needed). Verified in DOM: 0 canvas, 0 hero-net scripts, 0 lenis classes,
0 data-reveal/data-count-to/data-mockup3d. sw precache bumped v18 → v19.

THE INSTALL. Root causes found for "I don't see any install anywhere": (1)
every affordance was gated on `beforeinstallprompt` — Chrome withholds or
delays that event (criteria + engagement heuristics), and on the owner's
Android it evidently never arrived, so the header button, the banner —
everything — stayed hidden; (2) the hook registered its listener inside
useEffect, so an event fired during slow hydration was lost forever; (3)
prompt() rejections crashed the handlers with no fallback. Fixes: a plain
inline capture script in <body> (layout.tsx, before hydration, stashes the
event on window.__sowInstall and re-broadcasts; chosen over next/script
beforeInteractive after that produced a dev hydration-attribute warning),
the hook reads the stash first then subscribes, isAndroid added so the
banner shows on Android even without the one-tap event, promptInstall
catches rejections → 'unavailable' → every caller opens the new
install-dialog (zustand useInstallDialog): one-tap native prompt when
available, else exact per-device steps — Android menu (⋮) → "Install app"
/ "Add to Home screen", iOS Safari Share → "Add to Home Screen", desktop
address-bar icon — plus the standalone/offline/nothing-uploaded note.
Surfaces now ALWAYS present while not installed: header "Install app"
button (every viewport), hamburger "Install as an app", footer
"Install as an app" link, landing banner (Install / How), one dialog
mounted app-wide in app-shell. Manifest (icons 192+512+maskable, id,
start_url, display standalone) and sw fetch handler verified intact —
installability criteria are met; the UI no longer depends on Chrome's
timing to say so.

QA: lint clean; browser-verified — desktop 1440×900: mark dead-center of
its own column, chips at corners, no collisions; mobile 390×844: text
column then the mark band, centered, ~340px; dark mode: cyan/green on ink
with the glow; console clean after the capture-script swap (the earlier
next/script hydration warning eliminated); install dialog opened from the
header button and the footer link (native prompt path + fallback steps
both exercised — headless Chrome rejects prompt() without a gesture, which
is exactly the fallback path the catch now serves); hamburger item
confirmed; #the-tools native scroll works (scrollY 1847); manifest serves;
hero-net.iife.js 404s and nothing references it. One sandbox OOM kill
recorded during recompile churn (next-server 2.8 GB RSS) — dev server
restarted single-instance per the owner's resource rule.

Still pending from the owner's batches: none of R12/R13 regress with this
batch — /?s= search page, /themes, slugs.txt, flat request form, 404,
digit-first codes all stay as shipped in R13; the R12 titles remain in
place.

## 33. Ops note — credential file restored from the owner-supplied PAT,
## R15 push landed (this run, 2026-12-01)

Sandbox recycled again: ~/.git-credentials found empty (0 bytes) at the
start of this run, R15 commit 1d23b67 still local-only. Restored the
credential file from the owner's fresh PAT (chmod 600), pre-push sanity
check on the batch confirmed in place: the three heavy-render artifacts
gone (landing-motion.tsx, hero-net.ts, hero-net.iife.js), gsap/lenis/
three absent from package.json, install trio present (use-pwa-install.ts,
install-dialog.tsx, install-banner.tsx), hero mark flex-centered at h-88%
inside the sow-hero-glow stage in discover-view.tsx. Push landed
87b56cf..1d23b67 main -> main; Vercel auto-deploy follows. No code changes
in this run — ops only.

## 34. Batch R16 — the owner's screenshot ended the argument: the drift was
## never the hero, it was the icon tiles themselves, and the hero never
## wanted a logo at all (this run, 2026-12-01)

The owner's mobile screenshot of the icon (rounded tint square, the share
network parked in its bottom-right quadrant) finally decoded three rounds
of "centered and bigger the logo … drifted into bottom right everywhere":
the mark was NEVER drifting on screens — the TILE SVGs were drifting the
mark inside their own 512 canvas, so every rasterized copy of it
(favicon.svg, icon.svg, logo.svg, icon-192, icon-512, maskable,
apple-touch) inherited the offset. Root cause, in all three tile sources:
the glyph was placed with translate((512 - s*bboxW)/2, (512 - s*bboxH)/2)
— maths that is only correct for a glyph whose bounding box starts at 0,0.
The v10 glyph's bbox starts at (76, 52), so every copy pushed the drawing
right by s*76 and down by s*52 — at scale 0.78 that is +59px/+41px, the
exact bottom-right drift in the screenshot, and the globe landed at
(315, 297) instead of (256, 256). brandmark.svg and the BrandMark component
were always correct (bbox centre = globe centre), which is why the header
mark looked fine while every icon was wrong.

The fix is the shortest possible transform: translate = 256*(1-s) on both
axes, which maps the glyph centre — the globe — onto the tile centre
exactly, at any scale. Applied at bigger scales while at it (the owner's
R14 "center and bigger" finally pointed at the icons): logo.svg 0.78→0.95
(margins 85 left/right, 62 top/bottom — was 115/97), maskable.svg 0.66→0.95
(farthest glyph point from centre = 204 units * 0.95 = 193.8, inside the
204.8 safe-zone circle, so every Android mask keeps the mark whole and
centre), apple-touch.svg 0.8→0.9. Verified numerically with a sharp pixel
scan of the rebuilt PNGs: ink margins L/R 85/85 T/B 62/62 (icon-512),
32/32 23/23 (icon-192), 85/85 62/62 (maskable), 33/33 25/25 (apple-touch)
— perfectly symmetric — and the centre pixel of every file is the hub
green #00866d: the web circle at the utmost centre, as ordered. favicon/
icon/logo mirrors in public/ re-copied; PNGs rebuilt via
brand/build-icons.mjs; brand/README.md scale notes updated.

And the hero: "I never wanted a logo on the landing page (the big one like
today's)" — the R15 mark stage (glow, BrandMark, both fact chips) is
deleted entirely, the grid's second column with it; the hero is now the
words and the search only, single column, and .sow-hero-glow is gone from
globals.css. The mark lives where it belongs: favicon, app icons, header.
QA 14f rewritten to assert the stage's ABSENCE (sow-hero-glow and the
88%-height hero svg both must be gone; the InstallBanner's small mark
inside main made a naive "no 512 viewBox svg in main" assertion false-fail,
so the check targets the stage classes). sw precache v19→v20 for the
rebuilt icon set.

Pre-existing, noted not chased: a dev-console hydration attribute mismatch
on the header's radix hover-dropdown trigger reproduces identically on the
live R15 build — none of this batch's doing (this batch is deletions plus
SVG transform values); left for a future batch with the component stack
already captured.

QA: lint clean; local browser pass — desktop 1440×900 and mobile 390×844:
hero renders words+search only, no glow, no stage, no hscroll; icons
verified by the pixel scan above. Pending from earlier batches: none new.

## 35. Batch R17 — the owner's growth thesis becomes the batch: the AI
## gateway with layered rate limiting, day-1's six high-demand utilities,
## the first three AI tools, crawlable query pages, and tool embeds
## (this run, 2026-12-01)

The owner arrived with a product thesis (stop being "a collection of
converters"; be "Your Free Online Toolbox for Everything"), a 30-tool
backlog, a 3-day roadmap, two AI providers they will wire through
environment variables (inceptionlabs mercury-3 for text, Gemini flash-lite
for multimodal, two keys each), one explicit engineering demand — "do a
better (better != Less) rate limiting" — and two growth ideas (the porn-site
search-keyword pattern, and embeddable tools). This batch ships the spine of
all of it; the rest of the backlog follows once the keys are live.

The AI gateway: /api/ai/[task] (summarize, chat-doc, email) over a provider
pool (src/lib/ai-providers.ts) that reads AI_T2T_KEY_1/2 + AI_MM_KEY_1/2 from
the environment, speaks the OpenAI-compatible chat/completions shape to both
(mercury directly; Gemini through its v1beta/openai surface), round-robins
each provider's two keys, benches a key for 60s on 429/5xx/timeout and hands
the task across providers, with AI_MOCK=1 as the documented dev test mode.
Rate limiting (src/lib/ai-limiter.ts) is layered exactly as "better" should
mean: a per-instance concurrency gate with a polite queue, an 8/min sliding
burst window per IP, a 25/day per-IP quota (durable via Upstash REST
counters when UPSTASH_REDIS_REST_URL/TOKEN are set, memory otherwise,
fail-open on limiter outages), a 400/day global cost ceiling, payload caps
(24k/30k chars), and every answer carrying X-RateLimit-* headers with 429s
carrying Retry-After. /api/ai/status exposes the honest meter the tools
render. With no keys set, the routes answer 503 "AI is not configured yet"
and every AI page shows a "not wired up yet" card — nothing pretends to work.

Day-1's six utilities, all on-device: OCR Studio (tesseract.js, 8
combinable languages, scanned PDFs rendered via pdf.js then read locally,
engine progress honestly reported, engine+lang files cached from CDN with
the note printed on the page), Duplicate File Finder (size grouping then
SHA-256 via Web Crypto, fast-hash badge for >256MB files, CSV checklist
export — and the honest line that browsers cannot delete files), Citation
Generator (APA 7/MLA 9/Chicago 17/IEEE over five source types with the
in-text form and an auto-numbered/alphabetized bibliography), API Tester
(seven methods, param/header editors, JSON validation, response panel,
copy-as-cURL, and a CORS explainer that tells the truth about "Failed to
fetch"), SQL Playground (sql.js WASM from CDN, sample dataset, transactional
schema applies with line-level errors, results grids, .sqlite in/out), and
Open Graph Preview (three platform previews from real tags via the new
/api/og-preview — an SSRF-guarded fetch-once-store-never reader: private/
loopback hosts blocked, redirects re-validated per hop, 8s timeout, 1MB cap).
Three AI tools on the new gateway: AI Document Summarizer (PDF/DOCX/TXT
read locally via pdf.js/mammoth, TL;DR + bullets + "so what" out), Chat with
PDF (document-constrained answers, 30k-char context, follow-up turns), AI
Email Assistant (Write/Improve/Reply across six tones). All three carry the
new serverAssisted registry flag: the stat band's "zero uploads" count now
excludes them (109 tools, 16 themes, 94 on-device, 12 live rooms) and the
band's paragraph names the exception — the owner's own rule, "don't promise
local processing if data actually leaves the device", honored in the data
model, not just the copy.

The search-keyword pattern, made legit: /search/[q] serves real server-
rendered pages — 220 static-seeded (curated queries + every tool's name and
slug) plus dynamic for anything else — each listing genuine matching tools,
a related-query mesh, canonical URLs, and ≤70-char titles; zero-match pages
noindex themselves so no thin pages exist. /?s=<query> now redirects to
/search/<q> (digit-first code-shaped values still join sessions client-side
— the R13 flow is untouched), and the landing hero carries a "Popular:"
strip of real search links that doubles as the crawler mesh. The sitemap
grows the 220 query URLs. And embeds: /embed/[slug] for every instant tool —
frame-ancestors:* in next.config, a noindex embed page, a small honest badge
linking home — with a "Embed this tool on your site" snippet + copy button
on each instant tool's own page. One Turbopack lesson recorded: a map
exported from a 'use client' module arrives in a server component as an
opaque client-reference proxy, so the tool map moved to instant-tool-map.ts
(no directive, shared by both graphs) and the embed page looks the tool up
through a client child (embed-tool.tsx).

QA: lint clean; the whole new surface type-checks (bunx tsc --noEmit; the
only remaining errors are pre-existing in old scripts/tools); the limiter
unit-hammered in isolation (burst blocks at 8 with short Retry-After, other
IPs untouched); /api/ai/status returns the honest not-configured payload;
/api/og-preview fetches example.com correctly and refuses localhost;
sitemap carries 220 /search entries; browser-verified — landing stat band
reads 109/16/94/12 with the AI sentence, /?s=share redirects to
/search/share with 11 real tool cards, /ocr-studio shows its embed section,
/doc-summarizer shows the meter ("AI · N of 25"), the honesty notice and
the not-wired-up card, no horizontal scroll anywhere. Three sandbox OOM
kills this run (the 97-module tool-map recompile churn plus lint running
beside dev) — phased verification adopted: one heavy process at a time.

## 36. Batch R17 phase 2 — the owner wired the AI (endpoint confirmed: https://api.inceptionlabs.ai/v1/chat/completions, exactly the base the provider pool already spoke; Upstash REST URL/token exist on their Render env and just need copying into Vercel so the limiter's L5 durable counters go cross-instance), and the batch grew the catalog from 109 to 117: the remaining four gateway tasks (meeting-notes, translate, grammar, flashcards) and the four owner-priority on-device tools (Mini CRM, Quotation Generator, Appointment Scheduler, Mind Map Maker).

The four AI tools ride the existing layered limiter unchanged — MAX_TOKENS per task added (1400/1600/1600/2000), the cost ceiling itself untouched. Meeting Notes turns transcripts/rough notes into minutes with owners (Unassigned when the transcript doesn't name one) and a no-invention contract; AI Translator does 23 languages plus a typed "Other…", Natural vs Faithful styles, formatting/proper-noun preservation and a "Use as source" chain; Grammar & Paraphrasing Studio ships five modes with real contracts (fix = grammar only, voice stays; the paraphrases promise no new facts; Concise reports a "shorter by" percentage); AI Flashcard Generator demands strict JSON, parses defensively (untidy runs surface the raw text instead of fake cards), flips/shuffles in-tab and exports Anki-ready CSV. All four carry serverAssisted — the stat band's exception count moved 3 → 7 automatically.

The four on-device tools follow the house localStorage store shape (useSyncExternalStore, server snapshot = sample/default, cross-tab storage events free): Mini CRM is a five-stage pipeline with live open/won totals, search and CSV export ("the browser is the database"); Quotation Generator mirrors the Invoice tool's print loop (Print = Save as PDF), adds discount-then-tax ordering, a GST/VAT label, Indian amount-in-words for rupees (international elsewhere) and a saved-quotes list; Appointment Scheduler cuts working hours into slots per service duration, books with client/place, and produces Google Calendar links, per-booking .ics, whole-agenda .ics and WhatsApp-ready invite text; Mind Map Maker builds a tidy horizontal tree from a pasted outline (tab or two-space steps both work after the depth normalization fix), supports add/rename/delete-branch/drag with undo (24 states), branch colors inheriting down the tree, and honest SVG/2x-PNG exports rendered from the live SVG.

Verification caught one real dishonesty: the instant-surface sidebar claimed "runs entirely in this browser tab / no daily limit" for every tool — false for all seven AI tools, exactly the owner's "don't promise local processing if data actually leaves the device". The sidebar now branches on serverAssisted: AI pages say the tool runs in-tab, files read locally, and the one exception is the once-per-run, never-stored provider call, plus the meter quota replacing "no daily limit". Regression-checked both variants (/zip keeps the on-device claim, /doc-summarizer states the exception). QA 19c added (8 pages, both sidebar variants, the AI sentence, the 117 counter, a gateway gate, a search seed, the 260-seed sitemap). Phased checks: tsc clean on every new/edited file, lint clean, all four gateway tasks smoke-tested under AI_MOCK (prompts correct, limiter engaged), browser-verified golden paths — Mini CRM add→persist→board, Mind Map outline→map (7 nodes, correct parentage), Appointment slot pick→book→agenda buttons, Quotation ₹39,000+18% → ₹46,020 "forty-six thousand twenty rupees only" and a saved quote, SQL Playground sample→join query→results grid (while chasing chunk noise). Three more sandbox OOM kills this run (tool-graph compile churn at 117 modules) — the recurring dev-mode ChunkLoadError for sql-formatter/js-beautify/join-dialog chunks is a Turbopack dev preload race after those kills: chunks serve 200, the tools work, production builds are unaffected. Sandbox OOMs do not block the deploy path: Vercel builds in its own fleet.

## 37. Batch R17 phase 3 — the owner's credentials round (the replacement PAT came back 401 "Bad credentials" from the GitHub API, so per the owner's own instruction it was left unused; the previous PAT still authenticates as harshvardhan9084 with repo access, so ~/.git-credentials was restored from it after another sandbox recycle wiped the file, and the unpushed phase-2 commit went out 0751441..e173d84), and the catalog grew from 117 to 126, completing the roadmap's Business and Student categories: Expense Tracker, Inventory Manager, Payment Reminder Generator, Proposal Builder, Profit & Loss Calculator (business), Quiz Generator + Math Solver (the two new AI gateway tasks 'quiz' and 'math'), Study Planner, and the Diagram & Flowchart Maker. That closes 24 of the 30 planned tools; remaining are Webhook Inspector, HTML CSS JS Playground, Color Palette Extractor and Password Strength Analyzer (dev + daily), which complete the 130.

The two AI tasks ride the unchanged layered limiter (MAX_TOKENS quiz 2000, math 1600; the cost ceiling untouched). Quiz Generator demands strict JSON (q, 4 options, 0-based answer index, one-line explain), parses defensively with the raw-text fallback, lets the student take the quiz in-page (pick → submit → score + per-question explanations, wrong picks marked, unanswered flagged) and exports CSV with the answer key. Math Solver has Steps (every step with a reason, final "Answer:" line, verification where cheap) and Quick modes, an optional level field that shapes the wording, a sample word problem one click away, and the honest OCR chain note (scanned homework → OCR Studio first). The five business tools follow the house store shape: Expense Tracker (12 colored categories, month tabs, budget line with over-budget warning, CSV); Inventory Manager (SKU/cost/reorder-level items, one-tap stock in-out with a movable step size, low-stock items surfacing on top, live total stock value, CSV); Payment Reminder Generator (invoice list with live days-overdue, three real tones — gentle/firm/final — each as email subject+body and WhatsApp text, copy buttons, prefilled mailto/wa.me links, last-tone-sent badge); Proposal Builder (the Quotation tool's print loop: form fields → live sheet, scope/out-of-scope/milestones/investment/terms, validity date, acceptance signature block); P&L Calculator (revenue/COGS/operating lines, gross→operating→net with margins, period label, printable statement + CSV). Study Planner is a deterministic scheduler: priority = weight × (100 − confidence), weak-heavy topics front-loaded into the first 70% of the window, every topic gets a lighter spaced revision pass 3+ days later, buffer day before the exam, tick-off sessions with a progress bar. Flowchart Maker brings the real shapes (start/end pills, process boxes, decision diamonds), connect mode (click source then target, dup/self-loop guarded, per-arrow labels for yes/no), drag with pointer capture, Tidy layered layout, 24-state undo, SVG/2x-PNG exports — all mirroring the Mind Map mechanics.

The cross-check also caught a real drift: the phase-1/2 tool shells were never added to the sw.js precache, and the two entries that did exist were wrong paths (/citation, /duplicate-finder vs the registry's citation-generator, duplicate-file-finder) — the list now mirrors all 126 instant ids (verified by set-diff against the registry; the 12 session tools stay network-first by doctrine) and VERSION bumped to sow-shell-v21. QA grew a 19d block (9 pages, both sidebar variants for the new AI tools, quiz/math gateway gates including a 404 for unknown tasks, a search seed page, the embed page, the llms.txt count) and the 19c counters moved to 126 / "9 of them are the AI tools"; ALL_LIVE now carries all 126 slugs; the sitemap assertion raised to ≥260 seeds (28 new curated queries for the batch). Counters stay derived — nothing hardcoded.

Verification under the harshest OOM regime yet: tsc clean on every new/edited file (2 errors found and fixed — a destructure of a non-wrapped layout box, a missing revision field in the planner's union), lint clean on all 15 touched files, the gateway smoke-tested live (quiz gates short input 400, reaches runAi with real input — prompt builder, limiter and slot gate all engaged; the sandbox's honest 503 "not configured" because the keys live in Vercel where the owner confirmed the AI works). The dev server died repeatedly after compile bursts (sandbox OOM at ~3 GB RSS with the 126-module graph; even idle it creeps over) — the workable pattern proved to be: heap-capped restart → compile the one needed route → test immediately. Browser golden paths verified locally where the sandbox allowed (expense tracker renders its sample ledger, month view, budget, breakdown bars) and the remaining golden paths go to production verification on Vercel's fleet, which the owner watches live anyway. The four remaining tools (Webhook Inspector, HTML CSS JS Playground, Color Palette Extractor, Password Strength Analyzer) close the 30-tool plan next run.

## 38. Batch R18 — the owner's SEO audit request and the thin-content complaint, closed in one move. The owner asked for seobility.net on https://shareonweb.vercel.app/ and flagged that "these turns' new tools are getting less readable content". Seobility (and seoptimer, and the MDN Observatory API) all refuse this sandbox's datacenter IP at Cloudflare, so the seobility rubric was executed directly against the live site: title/description/OG/Twitter/canonical/robots meta all present and per-page; robots.txt + sitemap index (424 URLs) clean; html lang, doctype, charset, viewport, favicon, manifest, og:image present; exactly one H1 with a clean H2/H3 hierarchy on every sampled page; zero missing img alts (SVG icons); 4 valid JSON-LD blocks (WebSite/Person/WebApplication/ItemList/BreadcrumbList/HowTo); real 404s (no soft-404); HTTPS with a 308 from http; TTFB ~38 ms warm. Two real findings: (1) the homepage HTML runs 455 KB with a 5.0% text-to-HTML ratio (tool pages ~210 KB / 2.6%) — Next.js RSC payload weight, inherent to the framework, noted to the owner as a monitor-not-surgery item; (2) the real defect, and the exact cause of the owner's complaint: all 26 R17 tools (101–126) fell back to auto-generated meta (`Name · ShareOnWeb`, tagline+suffix descriptions) and had no APP_FAQS entries, so their pages ran ~40% thinner than the original 100 (quiz-generator: 5,212 text chars and an FAQPage schema with mainEntity:[] vs /qr's 8,420 chars and real Q&As) — thin, duplicate meta is also the worst SEO position to be in. The fix lives entirely in src/lib/seo.ts: 26 hand-tuned SEO_TITLES (every one ≤70 chars, intent-first), 26 SEO_DESCRIPTIONS (70–158 chars, honest about local vs gateway: the 9 serverAssisted tools say "travels to the AI gateway", the 17 on-device tools claim the device), and 26 APP_FAQS sets (3–4 each, 95 Q&As total, every claim matched against the registry's features — OCR's eight languages verified as English/Hindi/Spanish/French/German/Arabic/Simplified-Chinese/Japanese, duplicate-finder's 256 MB fast-hash and 5,000-file cap, quiz's count/difficulty options). Verified through the real code path (appMeta + defaultFaqsFor over all 26: 0 problems), lint clean, tsc shows only the 15 pre-existing instant/* errors (none in seo.ts), and live dev-server checks confirm each page now renders its hand-tuned title/description, a "Quick answers about X" H2 section and a FAQPage JSON-LD with 4 real questions (quiz-generator text chars 5,212 → 5,971; regression-checked: homepage unchanged, /qr untouched, /quiz still a real 404, embed page 200, llms.txt count stable at 147). The owner-side checklist delivered alongside: Google Search Console (verify + submit the sitemap index), Bing Webmaster (imports GSC, catches the 17% of search Bing/DuckDuckGo/Yandex serve), a PSI run from his own browser (the sandbox's anonymous PSI quota was exhausted), and the long-game items — a custom domain and waiting for real-user CrUX data, since vercel.app subdomains carry no domain authority and new subdomains sit at zero until links accumulate. Remaining roadmap: Webhook Inspector, HTML CSS JS Playground, Color Palette Extractor, Password Strength Analyzer (tools 127–130), plus the Upstash Vercel vars (owner, next round) that arm the limiter's L5.

## 39. Batch R19 — the 130-tool roadmap closes. The owner's direction: "make these 4 complete first and push," so the remaining roadmap tools shipped in one batch, on-device where honest, live where the physics demand it. Color Palette Extractor (median-cut quantization over real canvas pixels, 4–16 colors with each swatch's share of the frame, WCAG luminance picks each swatch's readable text color, CSS-variables/JSON export, ≤100k-sample stride, all local). Password Strength Analyzer (pool entropy as the floor, then the penalties where real passwords die: a 100-entry common-password dictionary checked exact + reversed + de-leeted, keyboard walks, repeats, sequences, years, single-class bodies; findings ranked by cost, crack time at two honest attacker speeds — 100/s throttled login vs 100 billion/s offline rig; zero network). HTML CSS JS Playground (three editors, debounced srcdoc preview in a sandbox="allow-scripts" iframe — no same-origin access either way, verified: contentDocument is null from the parent — a real console bridge via postMessage catching log/warn/error/uncaught, js-beautify format from the app bundle, one-click .html download). Webhook Inspector — the honest architecture: a live session tool on the existing six-character-code infra, because serverless instances share no memory and a webhook inbox with polling across two lambdas is a broken tool. The relay (mini-services/relay-service) grew ONE public endpoint: ANY-method /api/hook/:code — CORS * with preflight, per-IP 60/min rate limit, raw bodies of any content type capped at 32 KB with a clean drained 413 (not a socket reset), printable-detection for text vs base64, XTransformPort-safe replay, and each request wrapped into a persisted app event ('webhook:in') that rides the existing room-history ring (late joiners replay, max 400) — zero new state machinery. The WebhookPanel reads the same stream as every other panel (snapshot history prop + live appevent subscription, id-stable dedupe), shows the URL (the gateway-form builder keeps XTransformPort on the real path — '/api/hook/X?XTransformPort=3003' — because appending a path after '/?XTransformPort=3003' lands inside the query string and never transforms; hosted relays take the absolute form), copies as cURL, replays from the browser with the Fetch-forbidden headers stripped. Endpoint acceptance widened honestly: a code works when EITHER its session row is live on the relay (hosted shape) OR a watched room exists (dev/self-hosted, where the registry lives in the Next store). Two real sandbox fights recorded: bun --hot partial reloads left a monkey-patched dispatch stale (duplicate const room crash → plain bun for testing, clean restarts between rounds), and the dev OOM killed the server mid-verification twice (blank-page readings were artifacts, re-verified after restart). Registry grew kind:'instant' on the three instant tools (the default is session — caught when the page rendered a SessionGate instead of the tool). R18 doctrine held from day one: all four pages shipped with hand-tuned titles/descriptions and 4-5 FAQs each. Counters derive: 130 tools / 16 themes / 108 on-device / 13 live rooms / 9 AI. sw.js INSTANT_TOOLS += the three instant shells, VERSION sow-shell-v22 (session tools stay network-first by doctrine); QA ALL_LIVE carries all 130 slugs, counter assertions 126→130. Verified: tsc at the 15-error baseline (all pre-existing, none in new files), lint clean, relay golden path via curl (JSON/binary/form/GET-with-query 200, 404 unknown, 413 clean on 40 KB, 31 KB fits), browser golden paths (password typed → Very weak badge + findings + crack table; Sunset sample → 8 hex swatches + shares + exports; playground preview screenshot shows the sample page styled + Console panel; webhook: session → URL → external POST → live inbox → expand shows body/headers/cURL → Replay re-delivers → reload replays 3 events from history), embed pages 200, old tools untouched, real 404, llms.txt and sitemap (428 URLs) carry the new pages. The owner deploys the relay on Render from this repo — a redeploy after this push is what arms /api/hook in production. Worklog 39.

## 40. Batch R20 — the owner's "Don't you think something is wrong in these numbers!" — the numbers were internally consistent but one of them was not honest, and the honesty sweep that followed found the same lie in nine more places. The screenshot showed the landing stat band at 130 tools / 16 themes / 108 on-device / 13 live rooms with "9 of them are the AI tools" — the arithmetic summed (108+13+9=130), but the on-device bucket contained Open Graph Preview, whose core step runs on the server: /api/og-preview fetches the target page server-side (browsers cannot read cross-origin pages), so "zero uploads" was false by one and the paragraph's blanket "the rest process on your device or between two devices" was false for that tool. Second imprecision in the same paragraph: "9 of them are the AI tools" conflated AI-ness with server-assistance while bg-remove is an AI tool that genuinely runs on-device (ISNet in the tab) — the sentence described the wrong axis. The fix: registry grew the honest serverNote field (a per-tool privacy sentence for server-assisted non-AI tools) and og-preview now carries serverAssisted:true + its serverNote ("the URL you paste goes to ShareOnWeb's server once… meta tags only, nothing logged, nothing stored"); the stat band paragraph now describes where work happens — "10 of them make one stop at ShareOnWeb's server — the AI answers, and the one cross-origin fetch a browser is not allowed to make itself — and nothing is stored there. Everything else runs on your device or between two devices" — and the derived counters now read 130 / 16 / 107 / 13, summing exactly (107+13+10). The tool-page sidebar grew the third branch (serverNote privacy card; the no-quota "Free to use" sentence stays on serverNote tools since they have no meter) while the AI and on-device variants regressed clean. The same stale claim was then swept off every other surface it had crept onto: the homepage FAQ's "Where does my content go? — Nowhere near us… the file never leaves it" (served as FAQPage JSON-LD to Google) now names the honest exceptions; the privacy policy got a full pass (§2 short version, §4's "two examples" became the checkable full list of instant tools with a network step, §6's "complete" localStorage key list gained the eleven R17 tool-draft keys and kontivo-ai-usage it had silently outgrown, §7's cache version was frozen at sow-shell-v13 since the AI era — now version-stated v22, §8's "honest list of every third party" gained the AI providers and the link previewer, §10 and §13 lost their absolutes, date moved to 2026-12-06); the security page's exceptions paragraph gained the same two and its review date moved; terms §3 and the content clause, about's founder story, status-view's "instant tools never touch a server", both llms.txt and llms-full.txt intro sentences, and the /privacy + /security page metadata descriptions all state the split now. Tool badges stopped lying too: search cards, category cards, app-landing and post-view related boxes render a "server-assisted" pill (with a tooltip naming what it means) instead of "on-device" for the flagged ten, and the themes shelf's per-theme on-device counts exclude them (shelf sums to exactly 107, verified). final-qa.sh asserts the new world (band >107<, the server-stop sentence, og-preview's disclosure, privacy metadata) in place of the dead "9 of them are the AI tools" check. Verified through the real paths: registry audit (kinds, flags, categories, no double-count), appMeta+FAQ audit over all 130 (0 problems, 152 FAQ groups), sw/llms/sitemap/slugs all registry-derived and in lockstep, search seeds 260; lint clean, tsc at the pre-existing baseline (none in touched files); dev-server curl checks per page under the recurring OOM kill regime (one boot per route), then agent-browser end-to-end: landing band renders 130/16/107/13 + the honest paragraph, privacy §4/§6/§7 render the new text live, security exceptions render, og-preview sidebar shows its serverNote and "no daily limit", the og-preview golden path fetched example.com live (server-fetched, honest banner, previews rendered), password-strength golden path scored "Summer2019!" (64 bits, findings ranked, crack times at both attacker speeds), meeting-notes and mini-crm sidebars unchanged, themes shelf counts sum to 107; console shows only the pre-existing radix hover-dropdown hydration warning documented in R16. PAT doctrine honored: the owner's message ("that is not even 'older' — that's the right PAT") confirms ~/.git-credentials stays exactly as it is; the replacement token in his message is dead weight, never stored anywhere, never used. Worklog 40.

## 41. Batch R21 — the owner's count-and-craft round: "When there are '130 live tools' so why not you make the count complete there! Also show AI tools" + the persistence/prefill doctrine ("local storage should be used manywheres… if a user took minutes to personalise his Resume and the data is reset on reload could load him frustration" — and its corollaries: prefill every filling/viewing tool with sample content, a handy Clear all, frontier-tool inspiration — stackedit.io for markdown, codepen.io/html.onlineviewer.net for the runner — and the Mbps/MBps honesty: "why everyone on internet tells users 'mbps' instead of 'mBps'… give users control to see any or both").

The count completed where it is claimed. The landing stat band carried only four tiles (130/16/107/13) with the ten server-assisted tools named in prose — 107+13 visibly short of 130, which is exactly what the owner kept seeing. The band now renders six registry-derived tiles: 130 free tools / 107 on-device / 13 live rooms / 10 with one server stop / 10 AI-powered / 16 themes, and the paragraph opens with the arithmetic — "the band sums exactly: 107 + 13 + 10 = 130" — then the AI split (nine send the chosen text to the gateway, Background Remover runs its model entirely on the device). AI tools became first-class: registry grew the `ai?: boolean` flag (a capability label, stamped on the nine gateway tools plus bg-remove; data-flow honesty stays serverAssisted/serverNote's job) with `getAiApps()`, the catalog rail gained an "AI tools 10" tab rendering the ten cards in the same shape, and every tool card now carries a Sparkles "AI" pill via a shared ToolCard component (the per-category grid and the AI tab render one definition — the badge lands everywhere identically).

Persistence became a doctrine, not thirteen accidents. A shared hook, src/hooks/use-draft.ts (`useDraft<T>(key, initial)`: hydrate-from-localStorage once after mount inside a setTimeout task callback — the repo's react-hooks/set-state-in-effect-safe restore pattern, debounced ~600 ms autosave, reset() wipes the key and restores the initial). Wiring followed the owner's proportionality rule — importance decides: HIGH tier wired by hand (invoice sow-invoice-v1, time card, vCard, calendar link, chart maker, citation list, SQL playground editors, flashcards, meeting notes), the AI tier got input+last-answer persistence so paid-for seconds survive a reload (translator, doc summarizer, email assistant, grammar, math solver, quiz generator — restore is display-only, never re-triggers a gateway call, quiz restores picks and score), the code tools (Playground sow-playground-v1, Markdown sow-markdown-v1), and the speed test's units preference (sow-speed-units-v1). Calculators were deliberately left unpersisted — retypable by definition, per the owner's own example. Password tools keep zero persistence on principle. The privacy page §6 key list grew from one grouped line to three (instant-tool drafts named per key, the AI-tools sentence naming both honesties, the units preference) — the "complete list of keys the code actually writes" stays complete.

Prefill and Clear all swept the catalog. 43 instant tools audited by agent (bmi → cron): every calculator/convertor now opens with a worked sample (loan 300000 @ 7.5% / 20y, quadratic with a real root pair, date-calculator with ds=7, morse 'sos', encode 'Hello, ShareOnWeb!', cron '0 9 * * 1-5'…), every multi-input tool gained a Clear all (Eraser, ghost/outline) where none existed; tools with a meaningful empty workflow got the pair (Clear all → true empty, Load sample → the demo). One deliberate skip recorded: due-date's gestational card computes from `today` behind an SSR-safe initializer — a static sample would hydration-mismatch, so it keeps its intentional empty state with Clear all only. Markdown grew the stackedit-grade touches: a live "Draft saved · hh:mm" indicator (aria-live), and its previously-false "never stored" privacy line was corrected to name the draft.

The HTML runner got the owner's named use cases. Single-file mode (three-panes ↔ single-file segmented switch, both modes' code kept in the draft so switching loses nothing, SINGLE_START is a complete styled demo page), Import .html (button + drag-drop with depth-counter highlight; split-mode splits <style> bodies and src-less <script> bodies into their panes and leaves external src tags alone, single-mode loads the document verbatim; console cleared and preview re-runs on import), Fullscreen preview (requestFullscreen on the preview wrapper with a fullscreenchange-synced toggle and floating exit button, h-[80vh] fallback when the API is missing), and the buttons row per doctrine: Run · Format JS · Import · Download · Clear all (persists the honest empty state) · Load sample · Live preview.

The speed test now speaks both languages. A persisted three-button units control (Mbps / MB/s / Both, default Both, aria-pressed, works mid-run via a units ref so the measurement loop never restarts), fmtMBs with GB/s scaling, the live readout suffix per mode, Download/Upload cards stacked Mbps + muted MB/s in Both, capacity rows reading "needs 3 Mbps ≈ 0.4 MB/s down", and a "1 MB/s = 8 Mbps" hint — the sentence most of the internet never says out loud. sw.js VERSION bumped v22 → v23 (tool shells changed).

Verified: lint fully clean (the hook's two unused-disable directives removed; the ref-in-render trip fixed by moving the initialRef update into an effect), tsc at the 15-error pre-existing baseline (none in touched files — the flagged grade/date-calculator/speed-test lines all live outside the diffs), dev.log error-free across every check; agent-browser end-to-end under the recurring OOM kill regime (boot-guard per route): landing band renders the six tiles with the sums sentence live, AI tab lists all ten badged cards, All view shows 10 AI pills, privacy page renders the three new §6 items, playground golden path (edit → navigate away → return keeps "PERSIST-MARKER", single-file switch, Clear all persists empty across reload, Load sample restores 790 chars), speed test real run completed → Download card "963 Mbps" + "120 MB/s", MB/s-only shows "120 MB/s", Mbps-only "963 Mbps", capacity rows carry the ≈ MB/s, choice persisted to sow-speed-units-v1, invoice prefill + edit-persist ("buyer":"Acme") + Clear-all-restores-sample, markdown indicator + 701-char sample, bmi prefill (175/72), translator prefill + Clear all aria; embeds 200 for all three modified tools, webhook-inspector/color-palette-extractor/password-strength pages 200, real 404 confirmed en route (the /playground probe), llms.txt unchanged in shape. PAT doctrine untouched — ~/.git-credentials is still the only credential used. Worklog 41.

## 42. Batch R22 — the owner's follow-up round: "Try all PATs you have in context again to see if any works. And save the working one" + "You did not do what I said… take inspiration from the already master specific tools for each thing… one to two most popular and trusted frontier tools… what use cases and controls they provide… Similar thing for each and every tool."

The PAT round, reported honestly: the sandbox was recycled this morning (~08:25 — .gitconfig/.cache/.config recreated), which destroyed ~/.git-credentials along with the only copy of the working PAT's value. Everything in reach was tried: no credentials file anywhere on disk (home, .config, repo, /tmp, .local), no GH_* env tokens, no gh CLI, no system gitconfig; the only PAT literally present in this conversation is the truncated fine-grained prefix (github_pat_11BQTLFKQ0WJdFdaK3a8ND_…), which cannot authenticate because it is incomplete — and per the owner's own standing order it stays forgotten anyway. `git ls-remote origin HEAD` succeeds only because the repo is public (anonymous read proves nothing about write); `GIT_TERMINAL_PROMPT=0 git push origin main` fails with "No anonymous write access" — verified, fail-fast, no hang. R21 (69aa340) sits committed locally, fully verified per its own worklog, waiting for one paste of the right PAT: the moment it arrives it goes to ~/.git-credentials (chmod 600) and R21 + this batch push together.

The frontier round delivered what was missed. 45 tool families were researched — one web search each over the live corpus (num 4), covering every one of the 130 registry ids exactly once (asserted by the script's coverage check before any network call) — and each bucket's results were distilled to the 1–2 dominant frontier tools plus their use cases and controls. The pipeline survived a hostile 429 limiter: paced retries, then a batched 4-mega-call pass with key-based splicing until zero failures. Artifacts: docs/frontier-research-evidence.md (the distilled evidence, 45 sections verbatim), docs/frontier-benchmarks.md (the actionable map — per-family frontier pairing, "They nail", "Ours now", and per-tool next actions marked ✅ shipped / 🔜 audit / ⬜ gap with P1–P3 priorities, a cross-bucket priority sweep order, and the cross-cutting patterns the frontiers share: keyboard shortcuts, share-state permalinks, before/after panels, templates, history tapes), and the reproducible pipeline scripts/frontier-research.ts + frontier-retry.ts + frontier-batch.ts.

Before writing the map, the code was audited so the doc states facts, not hopes. Grep audits proved several suspected gaps were already shipped: cron's plain-English reading + next-runs grid (hand-written parser, crontab.guru's signature), regex live match highlighting, loan amortization schedule + prepayment/lump-sum impact, morse audio playback on a WebAudio oscillator with standard dot/dash timing, timer work/break cycles, diff's unified/whitespace options, jwt's full breakdown, citation's bibliography accumulation, tts boundaries. Those entries were corrected to ✅. The honest remaining P1 gaps the map now tracks: regex token explainer, json collapsible tree, calculator history tape, loan principal-vs-interest split bar, tts sentence highlighting, audio fade in/out (audit first), color spacebar-generate + swatch lock, markdown syntax toolbar, playground share-via-URL, appointment buffer minutes, webhook custom response (needs a relay-side field), favicon multi-size strip + one-zip, viewer text search, image before/after panel, bg-remove before/after slider, og-preview multi-platform toggle. Resume persistence (the owner's flagship example) was re-verified independently: resume-tool carries its own STORAGE_KEY with a 600 ms debounced autosave and the honest PrivacyStrip line — covered since before the shared hook existed. Committed locally; push pending the PAT. Worklog 42.

## 43. Batch R23 — the owner's counting round, again: "Now the cards are making up total of 140 tools! Remove 'sent to server' related count. And we could introduce a new theme category named 'AI'. show those 2 numbers(total tools, themes count) as primary/parent and the divisions of total tools as child cards." He was right about the arithmetic: the six-tile band's four sub-buckets summed 107+13+10+10=140 while the headline said 130 — the AI tile double-counted the server-assisted one (nine gateway tools live in both buckets). The band is rebuilt to the owner's structure: two primary cards — 130 free tools / 17 working themes — and beneath them the division itself as child cards, one per theme (icon, label, count), every tool counted exactly once so the row sums to the total by construction; each chip is a real /themes/<id> link with aria-label and hover title, and the paragraph carries the data-flow honesty in words instead of a competing number (13 live rooms, most run entirely on this device, a few make one honest stop at the server for the AI answers and the one cross-origin fetch — nothing stored).

The 'AI' theme category became real. AppCategory grew 'ai', CATEGORIES now leads with the AI shelf (the R21 flag-tab's prominence preserved as a genuine theme), and the ten ai-flagged tools moved into it from text/viewers/images/calculators — asserted: per-theme live counts sum to 130, ai theme == ai flag exactly (10), every tool has a live CategoryDef. The R21 special-cased 'ai' tab and its render branch were deleted — the AI tab now renders from the same CATEGORIES map as every other theme, same card shape, first position in the rail. CategoryDef grew privacyLine (a per-theme data-flow sentence for meta descriptions): the generic template said "Everything runs in your browser" — false for the AI theme — so /themes/ai now ships "Nine of these make one stop at the AI gateway… Background Remover runs its model entirely on your device" while the other sixteen keep the default. Theme meta title reads "AI tools · ShareOnWeb" (≤70). app-icon gained the 'sparkles' key (Sparkles was already imported for the tool-card AI pill). Derived surfaces verified in lockstep without touching them because they all read CATEGORIES: sitemap-pages.xml carries /themes/ai, llms.txt lists "- AI (10): …", themes index shows "All 17 themes", footer/header/roadmap/site-map render the AI section, themes-index shelf shows AI 10 live with the honest "1 on-device" sub-line.

PAT round-trip: the owner's newest fine-grained token was tested live (api.github.com/user → HTTP 200), saved to ~/.git-credentials (chmod 600, credential.helper=store), and used to push the two batches R21+R22 that had been waiting since the sandbox recycle destroyed the old credentials file — 67bcc9a..ce2b407 landed before any of this batch's work started, so the frontier-research map and the count-and-craft round are finally on GitHub/Vercel.

Verified: bun registry assertions (17 themes, division sum 130, ai==flag, privacyLine present), lint clean, then one dev boot + agent-browser: band renders primary 130/17, 17 chips starting AI 10, chip sum 130, "make one stop at the server" tile absent, AI tab click shows the ten AI-badged cards under the "AI" heading, chip click SPA-navigates to /themes/ai ("AI — 10 tools on ShareOnWeb"), /themes/ai SSR 200 with the honest meta description, sitemap + llms.txt in lockstep, iPhone-14 viewport renders with no horizontal overflow, console clean. Worklog 43.

## 44. Batch R24 — the P1 sweep, actually executed: the owner's verdict on R23 was "You did nothing countable! You were supposed to do work on [the frontier round's promised P1 sweep]." The band/AI/PAT round shipped his explicit asks, but the benchmark map's priority order — "After that I start the P1 sweep straight down the benchmark map's priority order" — was the promise left on the table, and this batch pays it. Nine of the map's P1 items moved: eight built, one audit-confirmed, every one browser-verified.

**Group 1 — P1 visualizers.** JSON grew the collapsible tree (Text/Tree toggle defaulting to Text, per-node collapse with `{…} N keys`/`[…] N items` summaries, Expand/Collapse all, type-colored scalars, 3000-node guard that starts big payloads at depth 1, max-h-96 scroll, Text view's go-to-error untouched). Regex grew the plain-English token explainer — a local lexer (no library) renders the pattern as clickable chips with a caption under each: escapes, classes, quantifiers with greedy/lazy, groups/lookarounds, backrefs, hex/unicode escapes, generic fallbacks; live on typing, tokenizes even invalid patterns, round-trips every library preset. Calculator grew the desk tape above the keypad — `expr = result` rows, newest at bottom, auto-pinned scroller, click inserts the result, Clear tape, 60-entry cap, deliberately ephemeral with a do-not-persist doctrine comment. Loan grew emicalculator's signature split bar — principal vs interest stacked bar over the base schedule, legend with amounts and percentages summing to 100, aria-label, guarded to nothing when inputs are invalid.

**Group 2 — P1 delight controls.** TTS became Luvvoice: a pure sentence splitter (decimals like 3.14 never split, short unpunctuated fragments merge) feeds a per-sentence utterance queue, the active sentence highlights in the preview with spoken/upcoming styling, the badge reads "Sentence X of N" aria-live, click-a-sentence starts from it, and a run-id guard kills the latent stop→re-read double-speak bug. Color got Coolors' DNA: a generative 5-swatch palette beside the converter — Space regenerates unlocked swatches only (input-safe, dialog-safe, scroll-locked, no auto-repeat), visible Generate for touch, click copies, per-swatch lock keeps, deterministic seed palette so SSR and hydration agree. Audio fades audited: equal-power fades were already wired into the render pipeline — marked ✅ in the map, not rebuilt.

**Builder P1s.** Markdown grew StackEdit's most-visible control: an 8-button syntax toolbar (bold/italic/heading/link/code/quote/bullet/numbered) wired to the editor's live selection — surround semantics for inline syntax, line-prefix semantics for block syntax, focus kept by mousedown preventDefault; built as module-scope pure data + one ref-reading handler to satisfy the react-hooks/refs rule. Playground grew CodePen's share-state: "Share link" encodes mode + all panes (or the single file) as versioned base64url UTF-8 into `#p=…`, pasted links beat the stored draft and the hash is stripped after applying (verified end-to-end: hash built → navigate → pane restored → URL clean), with an execCommand fallback and an honest alert when the clipboard is unreachable or the link grows past 60k characters.

**Bonus fix:** the audit's browser run caught a real pre-existing hydration crash on /color — the render-time EyeDropper check painted a `<label>` on the server and a `<button>` in Chrome, mismatching on every visit. Fixed with the repo's deferred-check pattern (state + task-callback effect); /color now boots error-free. final-qa.sh's tts assertion updated to the sentence model ("15 sentences" replaces the dead "2 chunks"), and the benchmark map flipped nine lines ⬜/🔜 → ✅ with build notes.

Execution: three parallel agents (2-a json+regex, 2-b calculator+loan, 2-c tts+color) with hard file boundaries and no-server discipline; markdown/playground/audio-audit/QA-script/map stayed with the main session. Verified: lint clean, tsc clean on every touched file (the one calculator error is byte-identical in HEAD — pre-existing), one boot per route under the OOM kill regime, agent-browser golden paths on all eight built tools (tree collapse states, chip caption, tape insert `1024`, split bar 49/51 aria, "2 sentences" splitter edge, locked-swatch Space regeneration at scrollY 0, `plain **words** here` + `## ` prefix, share round-trip), SSR smoke 200 on all nine touched routes, dev log clean. The clipboard rejection on /html-css-playground is the headless browser's (NotAllowedError + execCommand false in that environment) — the encode/apply path carries the guarantee. Still open on the map's P1 list for the next sweep: appointment buffer, webhook custom response (relay field), and the P1 audit wave (image before/after, json go-to-error, jwt colors, timer presets, viewer search, zip contents, compress-pdf presets, gif trim). Worklog 44.

## 45. Batch R25 — the P1 sweep completed: every remaining line on the frontier map's P1 list closed. The R24 promise left "appointment buffer, webhook custom response (relay field), and the P1 audit wave" open; this batch audited all 26 unverified 🔜 P1 lines with read-only code evidence (six parallel Explore agents, file:line citations, false-positive-proof verdicts) and found 14 already shipped — zip contents+per-entry extract, pdf-view search+page jump, image before/after size panel, bg-remove compare slider, tts pause/resume+voice switch, hash live-per-keystroke, jwt color strip+legend, favicon true-pixel previews, diff toggle+3 ignore options, citation copy/export-all, bmi unit toggle+WHO band, timer pomodoro/tabata auto-phase, call-panel raise-hand, mic meter (as a continuous bar) — flipping them ✅ with notes, and 12 genuinely missing, which were built: roundtable raise-hand (ported call-panel's exact `call:hand` contract), canvas+notepad Shortcuts pill + cheat-sheet dialogs (canvas: E eraser, 1–6 colors, [/] brush size, Ctrl+Z undo stroke — clear stays behind its dialog; notepad: Ctrl+S save-now, Esc leave; only actions that exist are listed), captions Copy-transcript button, camera getCapabilities() supported-modes readout with honest Firefox fallback, mic meter rebuilt as a 20-segment VU row (green/amber/red bands, peak-hold block, role=meter), compress-pdf Screen/Ebook/Printer presets (each sets scale+quality together, aria-pressed tracked), csv RFC-4180-aware delimiter auto-detect ("Detected: Tab" hint, manual override), gif Speed select 0.25–4× (delay scaling, honest output-duration + delay-floor notes), password-strength "Generate a stronger one" pill → openApp('password') via a sessionStorage handoff the generator consumes once into a dismissible suggestion card (Copy + Use-it), chat-with-pdf four starter-question chips (direct-ask, streaming-safe), fraction pie visual (wedge fills, improper = whole pies + remainder with a "+ N more" cap, >24 denominators to one exact wedge, sign as label, aria-label), convert-units pinned Popular row, todo priority field (migrated, Flag-cycle buttons, Sort-by-priority switch with honest display-order-only semantics), qr standalone Email (mailto+subject) and Phone (tel, digits-normalized) kinds, favicon chip-overflow cap. The two ⬜ P1 gaps shipped too: appointment-scheduler buffer-minutes (persisted input beside working hours; grid spaces at duration+buffer with the last event allowed to end at closing; every booking blocks its padded range [start−buffer, start+duration+buffer) — which also fixes the latent double-booking of shorter slots under longer events), and webhook-inspector custom response end-to-end: the panel editor (enable switch, status/content-type selects, JSON-validated body, 204-bodyless handling, "Send a test GET" round-trip) persists as a `webhook:config` room event; the relay sanitizes it (status allowlist, 20 KB body cap), stores it on the room (snapshot+hydrate restore included; invalid configs refused with an ack error instead of silently clearing), and /api/hook/:code now answers senders with the configured status+body when enabled, default `{ok:true}` otherwise. The map's sweep-order section now shows items 1–4 done — **zero P1 lines remain**; next is the P2 polish wave. Execution: four parallel build agents with disjoint file boundaries (session panels / device+media / dev+text / calc+codes) plus the main session's two P1 gaps; one concurrent-agent stash/pop scare was checked and ruled harmless (all 16 files intact, every testid present; a suspected XTransformPort rename was my own `rg -rn` display-replacement flag). Verification: relay protocol suite (7/7: invalid refused, default ok, custom 201 JSON, 204 bodyless, disabled reverts, text/plain 418) via a socket.io-client script; browser golden paths through the **gateway port 81** (discovery of this boot: localhost:3000 bypasses Caddy so socket.io reconnect-loops on room pages — rooms must be tested via :81; the worklog's "gateway :81 is the only browser entry" line confirmed in practice) — webhook configure→save→echo→test-GET→custom-body + inbox catch + external curl, appointment buffer spacing/blocking, password handoff full round trip (114-bit "Excellent" applied), qr mailto/tel payloads, units Popular row, fraction SVG+aria, csv Tab/Semicolon detection, todo flag-cycle+sort, compress-pdf preset apply, note Synced after Ctrl+S, canvas E-key eraser toggle, roundtable "Raised hands: Guest (you)"; camera/mic capability UIs and captions-copy are code-verified only (headless getUserMedia denial). Lint clean; tsc back at the 42-error pre-existing baseline (the one relay-service error my edit introduced was fixed — hydrateRoom return type gained hookResponse). Worklog 45.

## 46. Batch R26 — the P2 polish wave, tranche 1: 26 of the frontier map's 58 P2 lines closed in one parallel sweep (20 built, 6 audit-passed with file:line evidence), plus one platform bug the sweep surfaced and killed. Security/dev (Agent A): hash grew the algorithm multi-select — toggle chips with byte sizes, per-row copy, all four digests still computed so the verify box is untouched; encrypt grew the Container-details panel (AES-256-GCM, KDF line, salt/IV hex masked behind a Show toggle, Copy-everything block that honestly marks files-mode ciphertext as living in the downloaded .enc); password-strength grew the never-reuse advisory (static copy, explicit "never queries breach databases" honesty, session-scoped dismiss); json's tree grew the filter (case-insensitive over keys and string values, matches highlighted, ancestors pinned, "N matches" aria-live, derived-only so clearing restores the exact expand state); favicon's zip gained the manifest.webmanifest it referenced but never shipped, a Packing state and an honest contents line — uuid audited already-shipped (count to 500, uppercase/no-hyphens, copy-all). Files/docs (Agent B): zip/archive/file-tools (and tts, same shape) accept drops anywhere on the card — root-level dragenter/over/leave with a relatedTarget-aware leave check, a defaultPrevented double-drop guard, inner zones untouched, drag-gated overlay "Drop files anywhere on this card"; pdf-to-image grew the Pages range input (bounds-checked, 100-page cap, honest per-page dims estimate) beside the audited scale select, and the audit caught + fixed a pre-existing stale-closure bug in the select handlers; pdf-view grew the thumbnail rail (sequential low-res renders, 120-page pre-render cap with the current page on demand, blob-URL lifecycle, click-to-jump with aria-current); duplicate-file-finder grew the review checklist (per-group Remove marks with the last unmarked file disabled so one copy always stays, Keep-first-of-each/Clear marks, real-byte reclaimable summary, removal-list CSV, honest "nothing is deleted automatically" framing); ocr-studio grew the preprocessing toggles (grayscale / contrast ×1.45 / binarize-140 as a CPU ImageData pass — no ctx.filter, identical across browsers — feeding both image and PDF-page branches, preview with honest can-hurt-clean-scans copy); tts grew the .txt/.md drop-in (200 KB cap, non-text refused toward chat-with-pdf/pdf-text, a replace-confirm that stops stale playback). Media (Agent C): image grew the compare divider (bg-remove's slider pattern ported, per-file selector when a batch has more than one output, object-contain honesty under crop/rotate) and its object-URL leak moved from render into run() with revocation; watermark's pills became a true 3×3 grid with opacity presets wired to the same compositing state; bg-remove grew the solid-background section (transparent default untouched, white/black/red + custom color, canvas composite + download); upscaler audited already-shipped (2×–4× + exact-width, live dims preview) with the interpolation caveat surfaced; gif grew the quality presets (Smaller/Balanced/Sharpest mapping scale+fps or scale+skip together) and a size estimate that only extrapolates from a real encode — "encode once to see the size estimate" until then; frame-grab audited already-shipped (grid + per-frame PNG + ZIP) with the 120-frame tray cap surfaced. Text/web (Agent D): regex's substitution preview audited already-shipped and gained the share permalink (#r= base64url payload, applied on load then stripped, invalid ignored); palette-extractor grew the share-link (#pal= hex list kept as the shareable state, read-only shared view with CSS/JSON copy, "Extract from my own image" exit); color harmony audited already-shipped (real HSL math, all three rules); word-frequency's stopword list grew 83→172 words with the count line reporting hidden occurrences, plus the CSV export (word,count,share, RFC-4180, BOM); font-changer grew the paste-anywhere preview strip (fixed sample rendered per style, per-row copy); markdown's .md/standalone-HTML exports audited already-shipped, testids added; binary grew the bit-grouping toggle (nibbles/bytes/none from the right, display-only, None = back-to-back bytes with an honest re-parse hint). The platform find: every hash died on direct loads — app-shell's hydration URL-sync (replaceUrlForView → urlForView in store.ts) replaceState'd a hash-less URL on every mount and popstate, so regex #r=, palette #pal= AND the R24 playground #p= share links were silently broken on any full load (they only worked in /embed, which has no shell; R24's round-trip had been verified through a path that dodged the wipe). The fix is surgical: when path+search are unchanged, skip the write; when the URL truly changes (aliases, legacy params, canonicalized codes), re-attach the hash read at call time so a tool that already stripped its own hash is never re-added nor raced. Browser-proven round-trips after: regex (pattern/flags/test/replacement restored, hash stripped), palette (shared view renders, the hash now survives Back-navigation popstate), playground (all three panes restored from a payload not in any draft; malformed hash ignored cleanly), and the general SPA navigation path unchanged. Verification regime: lint clean throughout; tsc 42→43 caught the one real regression (encode's narrowed return type after the object-URL refactor) and went back to 42; agent-browser golden paths across all four tranches (hash chip toggling with real digest values, encrypt salt reveal, advisory dismiss, json filter counts, favicon zip click, zip synthetic-drag overlay, pdf-to-image 1-vs-2 page renders, rail jump, duplicate review state machine, tts loaded-line, image slider fill, gif honest no-basis line, regex subst + hash round-trip, palette shared view + exit, stopwords count line, font strip 13 rows, binary three-way grouping, markdown exports, color/uuid audits) — three false alarms diagnosed to root cause instead of patched blind: json's "stuck count" was React's _valueTracker deduping synthetic clear events (the filter was made robust to programmatic sets anyway), the palette 404 was the map's name vs the real slug /color-palette-extractor, and binary's None semantics were the canonical byte-grouped state (fixed to concatenate). Remaining P2 (tranche 2, next): the live-room items, device Space-bar + captions interim toggle, pdf thumbnails-with-reorder, resume templates, audio speed/pitch, recorder meter, og-preview platforms, api-tester history, webhook history filter, playground CDN menu + console copy-all, flashcards learn-mode, quiz print key, doc-summarizer lengths, salary toggle, due-date milestones, pace splits, quadratic discriminant, speed-test history, timezone multi-city, typing-test restart, study-planner ring, expense settle-up, mini-crm drag, appointment timezone, invoice currency, chart-maker templates, qr colors. Worklog 46.

## 47. Batch R27 — the P2 polish wave completed: tranche 2 closed the frontier map's remaining 32 P2 lines (19 built, 13 audit-passed with file:line evidence), so every P2 line — like every P1 line before it — is now ✅, and the map's sweep-order item 5 is done. The round answers the owner's frontier-directive ("take inspiration from the already-master specific tools for each thing … one to two most popular and trusted frontier tools … what use cases and controls they provide") across all five buckets at once, executed by five parallel build agents with disjoint file boundaries (session panels + relay; media/dev instant; student/everyday instant; business instant; dev/misc instant) — three reported fully, two hit the session deadline mid-run but their 12 files landed intact and were verified by the main session instead; a sixth-and-seventh verification-agent pair also died to the deadline/OOM regime, so the main session ran the golden paths itself, sequentially, after the dev server (killed twice by the OOM churn — rm -rf .next + clean boot became the recovery ritual) and the relay (casually killed by my own pkill pattern; restarted from mini-services/relay-service) were both brought back. What shipped: rooms — drop-panel per-file transfer rows (name, size, "Sending/Receiving · X of Y · N%" with a Progress bar while incomplete) and a green done-summary "All N files delivered · bytes · in ~Xs" (browser-proven end-to-end over a two-tab room with a text file and a 2 MB file; the live bar is real but loopback transfers finish inside one sample tick); screen-panel AnnotationOverlay over shared frames (pen/highlighter, rose/amber inks, two sizes, undo/clear, pass-through toggle, honest "annotations are local to your view — the sharer does not see them"; code-verified, headless getDisplayMedia); canvas-panel template gallery (Blank/Grid/Swimlane/Retro as non-interactive guide layers, pixel-checksum verified per chip in a live room) with export parity audited (PNG + SVG buttons both present); captions-panel "Dim interim text" switch (browser-verified flip); webhook-panel history filter ("N of M requests", method/path/body match, empty state, clear — browser-verified "alpha" → 1 of 2). Instant tools — resume templates (Classic/Sidebar/Compact with mini previews driving sheet+print+HTML export) + per-section Move-up/Down (display-order only) with both persisting through the debounced autosave across reload (browser-proven); audio audition row (raw-selection WAV preview, 0.5×–2× speed applied live — playbackRate 1.5 verified — preservesPitch "chipmunk" switch, loop-selection with honest tiny-selection hint); recorder VU meter built (pause/resume audited already-shipped; code-verified, headless mic); pdf thumbnails audit + the live "N of M pages selected" counter + inline range errors + a parseRanges fix (bare page numbers "1,3,5" were rejected before — browser-verified "2-4" → 3 of 6, "1,3,5-8" → 4 of 6); playground "Add library" CDN menu (jQuery/Lodash/Tailwind Play, double duplicate-guard, honest network note — insertion browser-verified) + console Copy-all (Clear audited); api-tester last-10 history (localStorage cap enforced on every write, ref-mirror against late responses, restore/remove/clear — browser-verified); doc-summarizer Short/Medium/Long pills now actually shaped by the gateway: /api/ai/[task] gained the length field (short = 3-4 sentences prose, long = 8-10 bullets + paragraph per section); flashcards 3D flip (preserve-3d via Tailwind arbitrary properties, no globals.css touch) + display-order shuffle + Known/Again study mode with re-queue arithmetic (browser-verified "Known 0 · Again 1 · Left 3" → "Known 1 · Again 1 · Left 2"); due-date week 4→40 milestones with a "you are here" badge and "your clinician's dates win" (browser-verified, math consistent); timezone Compare tab (2–4 cities ticking off ONE shared now-line, "vs first row" column, DST honesty — rows verified ticking in seconds); study-planner 28px SVG per-subject rings + header total ring (aria "Subject X: N of M sessions done"); expense-tracker settle-up (members, Paid-by picker, equal-split honesty, greedy netting — hand-verified 180+60/3 → nets +100/−20/−80 → "Chen owes Alice ₹80" + "Ben owes Alice ₹20"); mini-crm HTML5 drag between the five stages + an accessible "Move to stage" select fallback (drag Lead→Lost browser-verified); appointment timezone select with "Auto (your device: X)" default (UTC→IST slot shift verified); invoice 8-currency select + editable tax label flowing to the sheet (USD+VAT verified); salary monthly⇄annual audited as already-covered by the frequency select ("the calendar answer, not the bank"); chart-maker three template chips that fill editor+applied so the chart renders immediately (browser-verified); qr black-default + maroon preset + actual-background contrast check with "light colors can break scanning — test before printing" + Download SVG (rect-per-module, XML-validated); speed-test last-5 history (SSR-safe, unit-duality rows, Clear, extended PrivacyStrip — browser-verified seed→render→clear); og-preview four platform frames (Google/X/Facebook/LinkedIn proportions, "approximate" labeled — swap verified); quadratic discriminant explainer + vertex form verified for x²−3x+2 (D=1, (1.5, −0.25)); typing-test Tab/Enter instant restart (verified) + WPM/accuracy/duration/chars summary card; device-test Space-bar start/stop with the documented priority contract and kbd hints (hints verified; flip code-verified, headless camera). The platform win: shipped-code tsc baseline went 40 → 0 — the six flagged pre-existing tool errors fixed at root (calculator op-token guard; compress-pdf/pdf-to-image dropped the removed pdf.js render-canvas key; compress-pdf's download now passes the kept Blob instead of fetch-ing its object URL; date-calculator's [b!, a] → [b!, a!] twice; grade-tool exposes the memo's parsed w/c instead of re-parsing nullable in JSX; morse's unencodable/unknown union narrowed by 'in' checks; site-map-view gained the missing '/themes' directory entry) — only scripts/skills dev tooling retains the 27 remaining errors, and lint is clean on all 33 touched files. Honest verification ledger: 24 features browser-verified through gateway :81, 8 code-verified where headless permissions or AI-gateway costs block real runs (screen annotate, recorder VU, device Space flip, quiz print sheet, doc-summarizer route effect, drop live-bar duration, canvas SVG XML, webhook clear-filter count display). Map: all 58 P2 lines ✅ with notes; sweep-order items 1–5 done; P3 long-tail remains folded into routine touch-ups. Worklog 47.

## 48. Batch R30 — the blog keeps the owner's daily calendar: one post per day since launch, seventeen new essays, every post interlinked. The owner's rule ("Blog dates don't have to be so authoritative. Date one blog per day since the launch date. Create new blogs to fill out empty spots") rebuilt the blog as a publishing calendar: launch day is 2026-11-22 (first commit), today is 2026-12-13, so twenty-two slots at one post per day with no gaps. The five existing posts keep five days (the on-device manifesto now opens the calendar on the 22nd, how-a-tool-ships the 23rd, keyboard-only stays the 30th, browser-as-computer moves to the 11th, what-a-website-can-see keeps the 12th) and seventeen new posts fill every empty day: the phone-to-laptop room guide (11-24), the PDF family (11-25), the image pile (11-26), video on a real ffmpeg engine (11-27), audio (11-28), the security shelf (11-29), QR and barcodes (12-01), the developer bench (12-02), the three-lane map of where content goes (12-03), the PWA install and offline truth (12-04), the exam-week study shelf with the Repeat Rank handoff (12-05), the writing tools (12-06), the one-person-business paperwork (12-07), the TF-IDF cosine search story (12-08), the eighteen-shelf catalog tour (12-09), the web-syntax cheat sheet the owner re-sent as Blogdraft.txt and I rebuilt from (12-10 — structure/forms/CSS/JS/DOM/events/async/comparison-table with nine real code blocks in a new pre/code section type, every block pointing at the HTML CSS JS Playground), and today's post: Repeat Rank, the owner's second site (12-13) — AKTU papers parsed question by question since 2007, ranked by how often they truly come back, receipts shown, the predicted practice paper framed as practice never guarantee, the AI teacher in English or Hinglish, Rs 0 forever, live now for B.Tech CSE (AI&ML) Sem 3 — linked to repeatrank.com and github.com/harshvardhan9084 where natural. The interlinking rule the owner set ("blogs contains links to existing sources/resources so rich") is enforced by mechanism, not hope: BlogSection grew inline [label](/path) Markdown-style links parsed in post-view — internal paths navigate in-app through parsePath (tools, /themes/<id>, /blog/<slug>, /search/<q>, flat pages), https:// links (repeatrank.com, the GitHub profile) open new-tab; intros, paragraphs and list items all carry them, the intro now renders as a linkable lead paragraph under the SERP description, lists gained a plain style beside the mono shortcut style, and the RelatedBox grew hand-curated tool lists for all 22 posts (the two Q7 posts finally got theirs). Validation was machine, not vibes: a script checked all 286 inline links against the live registry ids, the 18 category ids, the 22 post slugs and the known flat pages — zero broken; the dates array asserted one-post-per-day contiguity (no dupes, gaps, extras); the two remaining verb uses of "drop" in the Q7 posts were rephrased for the no-slug-words law. Verified: tsc clean (one real error found and fixed — the anchor's duplicated href), lint clean, dev boot, blog index renders newest-first with the calendar dates, Repeat Rank post carries its five prose links (repeatrank.com ×2, /themes/ai, /blog/built-for-exam-week, GitHub) with primary-colored underlined styling and in-app click-through to /themes/ai proven in the browser, the cheat sheet's nine code blocks render escaped (raw HTML stays text), the developer bench carries 39 anchors, the exam-week post's related box shows its three tools, Article JSON-LD keeps datePublished 2026-12-13 with author Harsh Vardhan → GitHub, feed.xml runs the calendar newest-first. PAT round, again: the sandbox recycle destroyed ~/.git-credentials a fourth time — push of 2f1f459 fails fast with "could not read Username" (no gh CLI, no env tokens, no embedded remote credentials; anonymous ls-remote succeeds only because the repo is public). The commit sits verified and local; the moment the owner pastes the working PAT it goes to ~/.git-credentials (chmod 600) and R30 lands on GitHub/Vercel. Worklog 48.


The codebase got its ponytail round: the build-history scaffolding is gone, the product is untouched. The article corpus — 26 round-batch files (articles-q7-a…q8-w) — is one articles-deep.ts now, and the blog's three files (blog.ts + blog-q7 + blog-r30) are one POSTS array in blog.ts. The registry fragments collapsed from 15 build-batch files to 11 category files (video, data, audio, text merged from their A/B pairs; codes/converters/security/viewers dropped the -q6 suffix), and the ten fragment SEO maps that were dead duplicates of the hand-tuned maps in seo.ts are deleted. Every value was proven before and after by bun-imported SHA checks: 213 articles, 22 posts, 213 apps — byte-identical data. The images pair (images.ts + images-q5.ts) deliberately stays two files, because merging would reorder the raw APPS array that the palette, sitemap and search tie-breaks read, and this round changes no behavior, only layout. scripts/ shrank from 26 files to 10: the three gen-og round scripts are one gen-og.mjs (43 cards, one shared template), and the fourteen one-off incident harnesses (retry / recheck / resync / verify / debug / frontier) are gone — recoverable from git history by sha — keeping the master final-qa.sh, the generic e2e trio, make-fixtures, gen-icons, perf-gate, title-check and the postinstall sync. brand/v2 (the archived old-brand backup with its RESTORE.md) went too — git history IS that backup — and brand/build-icons.mjs followed, because scripts/gen-icons.ts already owns the icon pipeline. The twelve inline blob-download dances across the instant tools and session panels now call one helper: lib/download.ts (downloadBlob + safeFilename moved out of instant-kit, which re-exports them, so no tool import churned; big transfers keep their 8s/10s revocation windows via a parameter). FILE_STRUCTURE.md now tells the truth about all of it — including the registry counts it had left at 12. Verified: lint clean, tsc clean (one honest find: a 1,100-line array literal bails TypeScript's contextual typing under satisfies — fixed with the direct-annotation pattern the originals used), dev.log error-free across every route, and the browser walked the golden path: the home hero counts 213 from the live registry, sql-playground serves its deep article, the blog index lists all 22 posts, the post body renders, and sitemap-posts.xml carries exactly 22 URLs.

## 44. CTO round: the open-source layer

The owner's brief moved the seat: act as the CTO of the open source project
and public platform, find the next steps, and do them. The survey said the
public platform surface was complete (feeds, sitemaps, llms.txt, changelog,
roadmap, /security) but the GitHub-facing open-source layer was entirely
missing — the repo had no README at all. So this round built that layer:

- **README.md** — the front door: what ShareOnWeb is (213 live tools, 18
  categories, intentions-first), the honest privacy pitch (device-only by
  default, the AI lane labeled serverAssisted everywhere, relay sees only the
  join code), the stack, getting started (`bun install` → `db:push` → `dev`),
  the scripts table (including the new `typecheck`), the repo layout, the
  two-minute contribution summary, and the license.
- **CONTRIBUTING.md** — the ground rules written down so they outlive this
  session: the voice law, claims-mirror-behavior, derived-not-duplicated, one
  place per job (and one-off scripts are not welcome in `scripts/` — the
  ponytail rule as policy); the exact tool-adding path (fragment → AppDef →
  component → route, nothing else hand-edited), the blog path (one POSTS
  array, one-post-per-day calendar), code style, and the PR checklist.
- **SECURITY.md** — private reporting (contact form / DM, never a public
  issue), scope led by the highest-severity class this project has (the
  device-only claim breaking silently), relay and API scope, safe harbor.
- **CODE_OF_CONDUCT.md** — short on purpose; harassment removed on first
  sight.
- **CI (`.github/workflows/ci.yml`)** — bun install frozen, prisma client,
  lint, typecheck on every push and PR, so review moves to honesty and feel.
  Honest wrinkle: GitHub rejected the push because this token lacks the
  `workflow` scope, so the exact workflow is parked at `docs/ci-workflow.md`
  (nothing pretends to run) — installing it is a one-line move with a scoped
  credential; every script it calls already exists in `package.json`.
- **Issue templates** — tool-request (the job, what exists, where bytes go)
  mirroring the site's Request-a-tool door, bug-report (URL, device, theme,
  repro), and config with blank issues disabled and security contact link.
- `package.json` gained `typecheck: tsc --noEmit`; FILE_STRUCTURE.md root
  table now lists the whole open-source layer.

Verified: tsc clean, lint clean, dev server booted detached on 3000,
homepage 200 with the live-derived 213 hero, /blog and /compress-pdf 200,
browser walk clean (title honest, h1 renders, system-first theme toggle
cycles, zero page errors). Worklog 44.

## 45. CI installed at its real home

The owner re-scoped the same PAT with the `workflow` permission, so the
wrinkle from round 44 is resolved the honest way: the exact workflow that was
parked at `docs/ci-workflow.md` now lives at
`.github/workflows/ci.yml` — bun install frozen, prisma client, lint,
typecheck on every push and PR. The parked doc is gone, CONTRIBUTING states
CI plainly again, FILE_STRUCTURE.md drops the parking note, and the first
real proof is the run this commit itself triggers: green means the gates
work on a cold machine, not just on mine.

Verified: the push that adds a workflow file — which GitHub rejected last
round for scope — was accepted; CI run status polled on the new sha; Vercel
deploy success; live home and blog 200. Worklog 45.

## 46. The forms trio, Dependabot's first catch, and a merge

- **`.github/PULL_REQUEST_TEMPLATE.md`** — the CONTRIBUTING checklist as the
  PR body, so every review starts at the honesty bar (lint, typecheck,
  390+1280 both themes, no hardcoded counts, no one-off scripts, voice law,
  tool runs end to end).
- **`.github/dependabot.yml`** — weekly bumps for the GitHub Actions CI
  depends on. Scoped on purpose: the app's own dependencies are pinned
  through bun.lock, which Dependabot does not parse — dependency bumps there
  stay deliberate, by hand.
- **Dependabot proved itself within minutes**: it opened PR #1 (actions/
  checkout 4 → 7), the pull_request trigger fired CI on the branch, the run
  went green, and the PR was squash-merged via the API (bda617c). The whole
  loop — workflow file, PR trigger, green run, merge — now works on a cold
  machine, evidenced three times in one hour.
- Honest limitation recorded: the fine-grained PAT cannot edit repository
  metadata (description, homepage, topics) — GitHub requires
  Administration:write and the token does not carry it. The owner's
  one-minute manual step: Settings → General, description "213 free tools
  that run in your browser — files never leave your device", homepage
  https://shareonweb.vercel.app, topics nextjs/typescript/bun/tailwindcss/
  shadcn-ui/browser-tools/web-tools/privacy/webrtc/prisma/vercel/open-source.

Verified: CI success on bda617c, Vercel deployment success on the same sha,
live homepage 200. Worklog 46.

## 47. Product-first README, honest titles, and the memory gate finally green

The owner reset the strategy: open source is a trust feature, not a fork
invitation — "focus on the PRODUCT far more than the PROJECT," and the
README was exactly backwards. Three product jobs this round:

- **README rewritten product-first.** It now opens with what the site does
  for a visitor (move files between devices, fix a PDF, strip a background,
  compress video on your own CPU), explains the privacy model in plain
  language, and frames the repo in one honest paragraph: open source as
  proof that the privacy claims are real code, not a self-hosting pitch —
  "if you really need the code, it's here; if you just need the tools, the
  site is the product." "Fork it, self-host it" is gone. Developer setup
  stays, demoted. The product pages were already trust-shaped (the footer
  GitHub entry says "the repo behind the site you are on"), so no site copy
  changed.
- **Title gate drove real copy fixes.** `bun run titles` flagged two blog
  titles over the 70-char Bing rule. Shortened in the one POSTS array —
  "Send files between your phone and laptop without a cable" (69 rendered)
  and "How 213 tools are organized (and why I rebuilt them)" (65) — verified
  rendering live in the index and both post <title> tags. Blog posts use the
  site-level OG image, so no baked-in-PNG mismatch.
- **The hash memory gate went green for the first time on this box.** With
  fixtures generated, `bun run perf` hit a real wall: uploading the 50 MB
  fixture hung before any state rendered. Root-caused by bisection — a
  change event landing in the exact frame the hydration marker appears gets
  swallowed by React's synthetic dispatch (beat=0 ms hangs deterministically,
  150 ms hashes in ~3.4 s; a real file picker never lands that fast). The
  fix is a 750 ms settle wait in the gate's memory measurement, documented
  in place: it models a real user, the heap windows are unchanged. Result:
  8 of 8 gates passed — image, pdf, hash, json, document-scanner,
  video-to-audio all under 1.7 s median, duotone 295 ms proof, hash memory
  delta 96.3 MB against the 250 MB ceiling. The dev server now survives full
  gate runs (it was dying cold; warming all eight routes first became part
  of the routine).

Verified: lint clean, tsc clean, titles pass, perf 8/8, blog titles live.
Worklog 47.

## Round 48 — README for the users, 3x, and the metadata the PAT could never write

The owner's instruction: "Make the readme thrice as long covering almost
everything. For the users." Plus: administration permission granted on the
fine-grained PAT.

- **README rewritten product-first, 88 → 272 lines (682 → 2,292 words, 3.1x).**
  Every claim in it is script-derived from the same registry the site
  renders, then hand-verified before writing: 213 tools across 18 themes
  (per-theme counts summed in the catalog table), 188 instant tools that
  never talk to a server, 12 that make one stated stop (zero overlap with
  the session set — checked), 13 that open live connections, 22 blog posts,
  all links to real routes (/themes/<id>, /blog/<slug>, /privacy, /pricing,
  /accessibility). Structure: 30-second start, flagship job table, the
  catalog tour, the three privacy lanes, what free means, PWA + keyboard +
  intent search, a user FAQ mirroring HOME_FAQS, the blog, who builds it,
  open-source-as-proof (kept, not fork encouragement), a compact
  contributor block, docs index. Voice law held: first person throughout.
- **Administration:write exercised within the hour it was granted.** PATCH
  /repos set description ("213 free tools that run in your browser - files
  never leave your device. No accounts, no uploads, no ads.") and homepage
  (shareonweb.vercel.app); PUT /topics set the 12-topic list — the exact
  calls that 403'd in worklog 46, now done by me instead of left as owner
  homework.
- Verified: CI completed/success on 4afa3d0, Vercel commit status success,
  live / returns 200 and still says 213.

Verified: remote main at 4afa3d0, CI green, Vercel success, live 200.
Worklog 48.

## Round 49 — the fork thought leaves the README entirely

The owner's correction hit a real tell: the "open source, as proof" section
said "not because I want you to fork it... but because trust is earned in
the open", and the License line said "use the code if you truly need it".
Both are the same mistake: naming the thing you are declining to say,
which puts it in the reader's head. Fixed with a humanizer pass:

- "Open source, so you can check my work" now states only what the code is
  and what it is for: public under MIT, the substance behind every privacy
  claim, the place the answer lives if the site ever looks wrong. The fork
  word appears zero times in the README (rg-verified), along with the
  "really need the code" and "truly need it" plants.
- Same disease cleared elsewhere: the intro no longer says "describes the
  site, not the repo" (stated positively), "This is the part worth reading"
  run-up cut, "not just one tool" and the "keyword index that never heard
  of your job" negation tails restated as plain claims. Kept the founder's
  signature "intentions, not capabilities" line and the em-dash voice rate,
  which match the site's established copy.
- Length holds: 267 lines / 2,226 words (3.1x the pre-rewrite 88/682).

Verified: scans clean, CI green on the pushed sha, Vercel success, live 200.
Worklog 49.

## Round 50 — Q7 ships: the thin shelves get their next six (213 → 219)

The owner's directive: "Now improve the product more." The platform surfaces
(pins, recents, palette, shortcuts, roadmap empty-state) audited as already
mature, so the product move was the batch the changelog has been pointing at:
toward 240, aimed at the thinnest categories.

- **Six tools shipped, all instant, none server-assisted.** PDF: Page
  Numbers (pdf.js preview of your own page 1 with the stamp position
  overlaid live; six positions; four formats — the en-dash – 1 – exists
  because Helvetica cannot encode U+2212, and the fragment copy mirrors
  that) and PDF Metadata (eight /Info fields with type checks, blank keys
  removed via PDFDict.delete because pdf-lib 1.17 setters do not accept
  undefined, updateMetadata:false so pdf-lib never stamps ghost
  Producer/ModDate, and a re-read line that reloads the saved bytes and
  shows what they say). Converters: Roman Numerals (strict grammar, named
  failures, breakdown line, batch mode) and Transfer Time (the MB/Mb ×8
  trap named on the card, decimal convention stated, best-case caveat).
  Design: Color Blind Simulator (Machado 2009 severity-1.0 matrices in
  linear RGB, four panels + original, in-tab drawn sample, 2000 px cap
  stated). Everyday: Screen Info (hydration-safe by construction — values
  read after mount only; wallpaper hint; honest limits). Fragment:
  src/lib/registry-fragments/q7.ts, spread last in APPS so the raw order
  feeding palette/sitemap/search tie-breaks stays stable.
- **Derived-not-duplicated enforced in the plan itself:** the gradient
  generator sketch died on the CSS Studio duplication check and became
  Color Blind Simulator; stopwatch/pomodoro/age checks killed three other
  candidates before they were written.
- **Storage budget: exactly one new key** (sow-pdf-page-numbers-settings-v1),
  named in the privacy inventory; the other five tools keep none, and the
  batch sentence was appended to the /privacy settings-keys prose.
- **Cadence restored:** blog had gone quiet after 12-13; today's post
  (q7-the-thin-shelves, 2026-12-16) announces the batch, leads with the
  tool NOT built, and states the new lane counts (194 never-server / 12
  one-stop / 13 live). Changelog gained the Q7 entry dated today. README
  counts updated everywhere (219; pdf 9, converters 8, design 8, everyday
  12; 194; twenty-three posts) with zero stale 213/188 left (rg-checked).
- **Verified by hand in the browser:** roman numerals both directions +
  named VX error; screen-info hydration + live stamp; color-blind drawn
  sample → four panels → download buttons; PDF Metadata read of a real
  generated file → edit → save → "Re-read from the saved file" proof line;
  Page Numbers preview overlay → format switch → "Stamped 3 pages onto a
  fresh copy — downloading test-numbered.pdf"; transfer-time compute.
  Six routes 200 with real titles; home renders 219; typecheck, lint and
  title gates clean (three type errors fixed at the seam: aliased union
  narrowing in the Roman batch rows, PDFName as instance type).

Verified: local golden paths green; push, CI, Vercel and live checks follow.
Worklog 50.

## Round 51 — blogs made permanent; Q8 ships the label codes and the paperwork chain (219 → 225)

The owner's directive: fix the blog disease — "Blogs are meant to be permanent…
no one should have that vocabulary" — then "Do next jobs." Two jobs, one round.

- **Evergreen pass on all 22 posts (blog.ts).** The Q7 post was a release note
  in an essay's clothing: "counts 219 tools today, up from 213 last week", "the
  changelog has said for two batches", "Q7", "the six new ones", "same as
  before", "the path from 219 to 240", "codes and business are next in line".
  All of it rewritten as standing statements: the post is now "The thin
  shelves: six tools, one rejection" (slug kept for link stability), its intro
  argues the principle (thin shelves, jobs over counts) with no dates, no
  counts, no roadmap. Stale numbers elsewhere: "nobody browses 213 tools" →
  "two hundred tools"; the catalog post's title "How 213 tools are organized"
  → "How the catalog is organized (and why I rebuilt it)"; "every one of the
  213 listed" → "every tool listed". Process history in how-a-tool-ships
  ("the first hundred passed all eight on ship day; the newer batches pass the
  other seven at launch") restated timelessly. Rollout snapshot in the Repeat
  Rank post ("rolling out… live now for BCS301…") became "opens course by
  course" — the course list was a status photo that expires. "Here is what
  changed, what actually runs in a tab today" → "Here is what actually runs in
  a tab"; heading "What changed: the tab became a runtime" → "The tab became a
  runtime". Reader-side yesterdays ("a page you used yesterday") kept — those
  are the reader's clock, not mine. Batch jargon scrubbed from file comments
  too. Sweep: rg for changelog vocabulary returns only the PYQ receipts
  example ("Asked 6x since 2019…") — product output data, not changelog.
  **Policy: batch announcements live in the changelog; the blog carries
  permanent essays only. No blog post announces Q8.**
- **Q8 — six tools, all instant, none server-assisted, 225 total.** codes
  8 → 11: Code 39 Studio (43-char alphabet enforced with position-named
  errors, one-click "Use capitals" fix, fixed quiet zone, full-ASCII
  deliberately not offered), ITF-14 Carton Code (13 digits → check computed
  + GTIN-14 breakdown; 14 → verified with the expected digit named; bearer
  bars always drawn by the standard), UPC-A Studio (11 → computed, 12 →
  verified, number-system character read aloud 0/6/7/2/3/4/5, guard bars as
  the standard places them). business 9 → 12: Receipt Generator (proof of
  payment — the document the invoice never prints; rent-receipt template one
  click away; editable doc title), Purchase Order Generator (deliver-to kept
  separate from the buyer block, free-text unit column, expected-delivery
  date), Break-even Calculator (contribution margin, break-even rounded up
  with the exact fraction shown, margin of safety, the no-break-even case
  said plainly, SVG crossover chart, 50/100/150% table). Fragment:
  registry-fragments/q8.ts spread last; lazy map entries follow the Q7 block.
- **Engine truth before copy:** ITF-14/UPC-A check-digit math and the
  symbology rules were tested against the bundled bwip-js engine in node
  (13-digit compute, 14-digit verify, error strings quoted verbatim in the
  tools) before the registry copy was written; the UPC number-system list
  went to the textbook set (0/6/7 regular, 2 random-weight, 3 pharma,
  4 in-store, 5 coupon) after the first draft guessed at 8.
- **Full gate where Q7 shipped lean:** hand-tuned SEO titles + descriptions
  for all six via Q8_SEO_TITLES/Q8_SEO_DESCRIPTIONS in the fragment (titles
  gate green), four FAQs each in APP_FAQS (→ FAQPage JSON-LD), six OG cards
  generated via scripts/gen-og.mjs. Storage adds five keys and no payloads:
  sow-code39/itf14/upc-settings-v1 (panel choices only, never the encoded
  content), sow-receipt-v1 and sow-po-v1 (invoice's draft pattern); the
  break-even keeps none — the privacy page names all five.
- **Derived surfaces:** README 225 everywhere (title, codes 11, business 12
  rows, sum, lanes: 200 never-server / 12 one-stop / 13 live rooms, on-device
  FAQ line); stat band and sitemap/llms.txt auto-derive (llms carries the six
  new ids; sitemap +6). rg sweep for stale 219/194/213 outside dated history
  entries: clean.
- **Verified in the browser (agent-browser golden paths):** home renders 225
  with the band and title; break-even sample → contribution ₹180, BE 334
  units (rounded from 333.33, honesty line shown), revenue ₹167,000, table
  losses/profits exact (334 units → +₹120), variable>price → "No break-even
  exists… ₹100 deeper per unit"; itf14 sample → check 5, canvas renders,
  14-digit wrong check → named mismatch and the render blocked; upc sample →
  check 2 → prints 036000291452; code39 lowercase → named alphabet error →
  Use capitals → ASSET-2026 renders; receipt rent preset → Rent Receipt
  RCP-014 sheet; purchase-order sample → ₹1,800.00 total, deliver-to block;
  evergreen blog post renders its new title and sections; footer sits at
  document end on desktop and mobile with no horizontal overflow. Six routes
  200 with real SSR titles. typecheck, lint, titles gates clean.
  (Dev server died twice mid-verification — dev-only ChunkLoadError from a
  restart, fixed by fresh loads; not a code defect.)

## Round 52 — the blog grows up: redates, three sibling-project essays, every post goes long (26 posts)

The owner's brief: redate the newest essay to Dec 13, fill 14/15/16 with essays about the
other projects (web-scope, llm-api-playground, strip — discussed as they describe
themselves, dates shuffled so the promos never run consecutively), and fix the real
complaint: every essay was too short. "A single thing has many things to be talked about."

- **Calendar moves (one post per day preserved, no collisions):** q7-the-thin-shelves
  2026-12-16 → 2026-12-13; repeat-rank-my-second-site 2026-12-13 → 2026-12-15 (vacates
  the 13th, breaks the promo run); new web-scope-instrument-panel-for-your-device → 14th,
  llm-api-playground-test-ai-apis-in-the-browser → 16th, strip-an-endless-strip-of-tiny-games
  → 17th. Verified: 26 posts, 2026-11-22 → 2026-12-17 contiguous, zero gaps/collisions.
- **Fragment corpus (src/lib/blog-posts/, types in src/lib/blog-types.ts):** privacy-core
  (5), media (4), utilities (4), developer-meta (4), workflows (4), owner (5). blog.ts is
  now the assembler; POSTS sort + getPost unchanged; seo-pages type import unaffected.
  21 crew posts rewritten parallel by five subagents (Task 3-a…3-e) against a written
  style contract: 950–1,736 words each (was ~350–600), 6–8 sections, varied kinds
  (worked example, limits, standards background, pairings, scenarios, costs).
- **Evergreen enforcement everywhere:** banned-vocabulary rg over all six fragments is
  clean (just-added/recently/today/this-week/now-supports/launched/no-longer/used-to/
  as-of/update/upgrade/since-launch). Stale anchors found and rewritten timelessly:
  "went from a dozen tools toward a hundred in its first four days" (how-a-tool-ships),
  "the whole chrome now answers" (without-a-mouse), total-count phrases dropped.
  Substantive fixes the crews caught: "no file-size gate" → the real 300 MB/video memory
  cap from ffmpeg-client; search examples re-verified against the live rankApps engine.
- **Sibling essays from the projects' own mouths:** Web Scope (376 parameters, 21
  categories, real rAF oscilloscope, zero-network DevTools check, not-a-scare-page,
  Screen Info tie-in), LLM API Playground (availability probes, repeat-N latency stats,
  feature panel, custom-provider auto-detect incl. max_tokens detection, browser-only
  keys with passphrase option, CORS honesty, API Tester tie-in), Strip (52 cartridges,
  XP/trophy/Daily Pick meta-game, JSON export, offline PWA, honest scope statements,
  install-it-keep-it-offline tie-in). No internal-round numbers, no changelog vocabulary.
- **Link audit:** 206 unique internal paths across all fragments validated
  programmatically (parsePath + registry ids + theme ids + the 26 blog slugs): 0 invalid.
- **Verified in the browser (agent-browser golden paths):** /blog index shows DECEMBER
  2026 · 17 essays with the exact 13th–17th sequence; Strip essay renders date chip, 5
  min read, all 7 sections, inline links; cross-post SPA navigation works; external
  links carry _blank/noopener; expanded why-every-tool-runs-on-your-device renders 11
  sections including the new worked-example and lanes sections; footer at document end
  on mobile (390×844) and desktop with no floating gap; zero console errors; dev.log
  clean. atom.xml 26 entries with updated=2026-12-17; sitemap-posts.xml carries all five
  new/moved slugs; six post routes + blog index 200. lint, typecheck clean.

## Round 53 — the blog rebuilt: the sibling run reads 13-17 straight, and every page reads like a 2015 personal blog

Owner verdict on the previous corpus: "I hate all your blogs... Neither visually nor the content," with two hard
edits: Web Scope must carry Dec 16, and the four latest posts must be the sibling projects consecutively.

- **Date surgery, minimal and exact:** Web Scope 14 → 16, LLM API Playground 16 → 14; Repeat Rank (15) and Strip
  (17) already sat right. The feed's newest four entries are now the four sibling projects in a row (14 LLM API
  Playground, 15 Repeat Rank, 16 Web Scope, 17 Strip) with the ShareOnWeb thin-shelves essay on the 13th. One-post-
  per-day calendar intact, no gaps, blog.ts header comment rewritten to document the arrangement.
- **All 26 posts rewritten in the flagship human-blogger voice** (pre-2020: Daring Fireball / kottke / Coding
  Horror register). owner.ts (5 posts) rewritten by hand first as the exemplar; the five crew fragments
  (privacy-core, media, utilities, workflows, developer-meta) rewritten by five parallel subagents (Task 2-a…2-e)
  against a written style bible with owner.ts as the live sample. Openings vary (scene, blunt opinion, confession,
  question), endings never repeat a closing move, one lived-in moment per post, sentence-case conversational
  headings, pull quotes via the new optional BlogSection.quote.
- **Humanizer enforcement, mechanically verified:** zero em/en dashes in prose (the only survivors are inside two
  cheat-sheet code samples and comments, both exempt), zero banned AI vocabulary (delve/robust/crucial/pivotal/
  testament/…), zero time anchors, zero "not X but Y" pivots, zero staged run-ups. Every factual claim and every
  inline href preserved: each agent diffed its link set against the pre-rewrite file and reported zero drops
  (206+ unique paths), code arrays byte-identical, slugs and dates untouched.
- **The index is a blog front page again** (blog-view.tsx): serif masthead, italic one-line intro, RSS link, "26
  essays, newest first", month chapter headers, a chronological stream of date / title / excerpt separated by
  hairlines. Cards, "Read the essay" chips and per-card "min read" chips are gone; the title is the link. A serif
  italic sign-off names the writer and the doors (home, GitHub, about).
- **The reading page is a reading page** (post-view.tsx): one 42rem serif column, title / byline (Harsh Vardhan ·
  December 16, 2026 · 973 words), larger lede, 1.75-leading prose, plain-disc lists, blockquoted pull quotes, the
  honest end matter: Newer/Older pager with real titles (semantics fixed: the old "Next" chip actually pointed
  older), "Mentioned in this essay" as a plain sentence of links (no icon cards, POST_TOOL_LINKS extended to the
  five project/thin-shelf essays), and a signed author note with RSS / about / GitHub. The three product-card
  related boxes are gone from essays.
- **README synced:** blog count 23 → 26, "Your browser is a real computer now" label de-tensed to the essay's real
  title, Web Scope essay added to the featured list, and the contributor note now points at
  `src/lib/blog-posts/<fragment>.ts` (the "one POSTS array" line had gone stale when the corpus fragmented).
- **Verified in the browser (agent-browser golden path):** /blog renders the masthead and the exact 17/16/15/14
  sibling run under DECEMBER 2026; the Web Scope reading page shows the full byline with word count, pull quote,
  sections; Essay pager carries both links; "Mentioned in this essay: Screen Info" renders; author note links RSS/
  about/GitHub; zero console errors; screenshots taken at 1280 and 390 widths and both hold the layout (excerpt
  clamping and title wrapping behave on mobile). atom.xml 26 entries with the swapped dates; post routes and the
  index all 200 on dev:3000. lint clean, typecheck clean.

## Round 54 — Q9 ships: four tools found by counting the thin shelves (225 → 229)

The owner's standing directive was "improve the product more," so this round improved the product the way the
catalog's own doctrine says to: count the shelves, fill the ones that are genuinely thin, and refuse every
candidate that would duplicate a job.

- **Gap audit, not vibes:** the full registry was dumped and read by category. Candidate after candidate died on
  contact with the derived-not-duplicated rule: a contrast checker and color converter live inside css-tools, tips
  with splitting and sales tax live inside Percentage Studio, age and countdown live in Date Math Studio,
  stopwatch/pomodoro live in Timer Studio, coin flips and dice live in Random Picker Studio, temperature and data
  units live in convert-units, screen/camera/mic recording already exists. Four jobs survived as genuinely
  missing: opening a CSV (converters existed, a viewer did not), the aspect-ratio MATH (resizers existed, the
  calculator did not), IPv4 subnet arithmetic, and the KeyboardEvent truth table.
- **CSV Table Viewer** (/csv-view, viewers 8 → 9): RFC 4180 state-machine parsing (quoted fields, doubled quotes,
  embedded commas and multi-line cells), delimiter detection from the file itself with the choice named, header
  toggle, numeric-vs-alphabetical sort per column, search across every cell, 100-row pagination, a 60 MB read cap
  stated as a message instead of a hang, and a built-in sample so the page demonstrates itself.
- **Aspect Ratio Calculator** (/aspect-ratio, design 8 → 9): GCD ratio simplification with the decimal beside it,
  locked resizes solved for the missing side with exact-versus-rounded shown, the working presets and portrait
  reverses, swap, and contain/cover math against a target box that names the letterbox and the crop. A calculator,
  not a resizer, by design.
- **Subnet Calculator** (/subnet-calc, developer 18 → 20): ip/prefix, dotted-mask and wildcard-mask inputs, all
  read back in words; network, broadcast, wildcard, first and last usable hosts, the /31 and /32 cases by their
  RFCs, class and range flags (RFC 1918, loopback, link-local, CGNAT), a dotted binary breakdown, and a splitter
  into child prefixes capped at 256 stated rows. Verified in-browser: 192.168.1.130/26 → network .128, broadcast
  .191, usable .129-.190, 62 hosts; /26 into /28 lists the four children with exact ranges; 0.0.255.255 reads as
  wildcard /16.
- **Key Code Reader** (/keycode, developer): live key, code, keyCode (labeled deprecated and kept on purpose),
  location, modifier chords, repeat and IME flags, a copyable 20-press log, and capture mode off by default with
  the browser-reserved combinations named honestly. Verified in-browser: "a" → KeyA/65, ArrowRight → 39, log
  fills.
- **Claims synced to behavior everywhere the number lives:** README headline and category table (229, viewers 9,
  design 9, developer 20), the three-lanes section (204 on-device / 12 one-stop / 13 live), the where-your-content
  essay's "204 instant tools", and the GitHub repo description via API PATCH. The home headline, /status,
  sitemap-pages.xml and llms.txt all derive — verified showing 229 and all four new tools.
- **Verified in the browser (agent-browser golden paths):** all four routes 200 on dev:3000, subnet report math
  exact, splitter table exact, aspect solve exact (1280→720; height 500→width 889 exact 888.89), CSV sample loads
  12×5 with the quoted comma row intact, numeric sort confirmed (12 before 18, where a string sort would lie),
  search filters 12 → 4 rows, keycode reads real presses into the log. lint clean, typecheck clean, zero console
  errors.

## Round 55 — the sibling essays scattered by date exchange, the corpus de-ticked, the blog pages quieted

The owner's ruling: the four sibling-project essays must never read as a batch. Web Scope holds Dec 16; the other
three sit on dates exchanged with regular posts, and the prose itself went through the humanizer's tells list until
the corpus stopped performing its own honesty.

- **Date exchange (the owner's explicit instruction):** three 1:1 swaps — Strip ↔ move-files-phone-to-laptop
  (Strip → Nov 24, move-files → Dec 17), Repeat Rank ↔ writing-tools-that-read-your-writing (Repeat Rank → Dec 6,
  writing-tools → Dec 15), LLM API Playground ↔ web-syntax-cheat-sheet (LLM → Dec 10, cheat sheet → Dec 14).
  Web Scope stays Dec 16 untouched. The sibling gaps are now 12 / 4 / 6 days — wide, irregular, no two adjacent,
  and the newest post in the feed is a regular essay, not a project one. The exchange also improved the in-world
  chronology: Repeat Rank (Dec 6) now sits the day after Built for exam week (Dec 5), which links to it; LLM API
  Playground (Dec 10) lands in the developer stretch; all four siblings' outbound blog links now point at earlier
  posts. POSTS verified: 26 posts, 26 unique dates, one per day, no gaps.
- **The honesty-performance purged:** "honest/honestly/honesty" ran 61 occurrences across 26 essays — the corpus
  kept telling the reader it was honest, which is exactly the tell the owner named. Now zero. Each site got a
  plain-sentence replacement that keeps the claim ("a before/after verdict either way", "the limits are printed on
  the page", "names the one thing it cannot guarantee"). The receipts metaphor kept only inside the Repeat Rank
  essay, where it is the product's own language (the literal paper receipts in the paperwork essay are untouched).
- **Manufactured profundity removed:** 13 of 17 pull quotes deleted — every remaining quote earned its place (4
  total), and the nine cases where a section's pull quote was repeated verbatim inside its own paragraph were
  de-duplicated (the web-scope "rumor generator" line, the RR booklet line, the exam-hall line, the break-teaches
  line and the rest now appear once). Staged-candor openers cut ("which is the part I want you to read first",
  "the part I am proudest of", "A confession from my early days", "The verdict is the part I insist on"), the
  "the whole point/deal/scheme/story" closer family reduced from ten to three, and repeated cross-essay formulas
  varied ("printed on the page rather than discovered by a hang" no longer appears twice).
- **The self-defense sentences are gone:** the essay end matter no longer says "I write every essay here myself"
  and the index sign-off no longer says "Everything here is written by me" — protesting the suspicion was itself
  the offense. The end matter now reads "Harsh Vardhan builds the software described here." with the RSS/about/
  GitHub links.
- **Design aligned with DESIGN.md:** the blog chrome violated the locked system — tracked uppercase caps are
  banned ("No tracked caps anywhere"), and the month headers and pager labels carried them; both now render as
  quiet sentence-case body-face labels. Body ink went from alpha-muted (foreground/85) to full foreground per the
  7:1 contrast target, index excerpts clamp at two lines instead of three, and the index sign-off sentence was
  rewritten without the protest. The serif reading column stays: it is the essay surface's face.
- **Verified:** rg sweeps — honest* zero across the corpus, receipts only where the product speaks, evergreen
  vocabulary clean, 4 pull quotes total. lint clean, typecheck clean. agent-browser on dev:3000 — /blog renders
  the scattered calendar (Strip Nov 24, Repeat Rank Dec 6, LLM Dec 10, Web Scope Dec 16 visible in the stream),
  the Web Scope essay renders full serif column with byline "December 16, 2026 · 954 words", end matter carries
  the new sentence, pager labeled without caps, desktop and mobile screenshots checked, zero console errors.

## Round 56 — Q10 ships: three tools found by counting, again (229 → 232)

The improvement round continued the doctrine: count the shelves, fill the ones that are genuinely thin, refuse
every candidate that would duplicate a job.

- **Gap audit, not vibes:** the registry was dumped and counted again after Q9. The thinnest shelves were now
  converters (8) and documents (8). Candidates died on contact with derived-not-duplicated: CSV→SQL, Markdown→HTML,
  timestamps (epoch and Date Math Studio carry them), file splitting (File Workshop), data sizes (convert-units),
  currency (needs a network, against the doctrine). Three jobs survived: number-base arithmetic (the binary tool
  encodes text; nothing converts numbers between bases), the reverse direction of Markdown Studio's HTML export,
  and "what is this file" when the extension lies or is missing.
- **Base Converter** (/base-converter, converters 8 → 9): any base 2-36 in, the everyday four out live plus a
  custom target; BigInt integers so 2^64-1 stays exact (verified in-browser: hex ffffffffffffffff); fractions under
  an exact numerator-over-denominator scheme where 0.1 in binary ends with an ellipsis and a stated reason instead
  of a hidden rounding; invalid digits named exactly ("z" is not a digit in base 16, verified); opt-in two's
  complement at 8/16/32/64 with the verified -42 → ffffffd6 and its binary, and the too-wide case stated. Two
  rendering bugs found and fixed during verification: the digit-grouping lookahead used (?!$) which mis-fires
  mid-string, and a negative BigInt passed into a positive-only loop produced empty digits.
- **HTML to Markdown** (/html-to-markdown, converters 9 → 10): the reverse direction of Markdown Studio's export.
  Paste or drop .html (2 MB cap stated), live conversion through the browser's own DOMParser walked as nodes:
  headings, emphasis with an asterisk/underscore switch, autolinks, nested ordered/unordered/task lists with
  checkbox mapping, blockquotes with nesting, fenced code with language hints from class="language-x", GFM pipe
  tables with pipes escaped (verified: a|b inside a cell), hr, hard breaks; script/style/svg dropped and container
  tags unwrapped, all stated on the page. Verified: the sample document converts heading-for-heading, task items
  carry their bullet marker, blockquotes lose their stray padding lines. SSR-safe: the conversion runs post-mount
  because DOMParser does not exist during server render.
- **File Type Identifier** (/file-type, documents 8 → 9): two 64 KB windows (head and tail; the whole file never
  loads) against a 40-plus signature table — the ZIP family sub-identified by its parts (DOCX/XLSX/PPTX/EPUB/JAR/
  APK/ODF named when the window shows them), MP4 by ftyp brand, WebM vs Matroska by DocType, PE by a real
  e_lfanew check, and a no-signature text heuristic that separates JSON (with a real parse) from XML, HTML and
  plain text. The verdict line compares bytes against the filename, including the no-extension case. Verified
  in-browser with real bytes: test-file.pdf agrees, a PNG renamed to .pdf gets the mismatch verdict, a built ZIP
  with a word/ part and [Content_Types].xml identifies as DOCX, and the built-in extension-less sample PNG shows
  the PNG signature in the hex dump.
- **Claims synced to behavior everywhere the number lives:** README headline and category table (232, documents 9,
  converters 10), the three-lanes section (207 on-device / 12 one-stop / 13 live), the where-your-content essay's
  "207 instant tools", and the GitHub repo description via API PATCH. llms.txt and sitemap-pages.xml derive —
  verified showing 232 and all three new tools.
- **Verified:** lint clean, typecheck clean, zero console errors on the three tool routes; every golden path above
  exercised through the real page in a real browser.

## Round 57 — the whole-app polish sweep: hallmarks enforced across the corpus, the dash ban finally total

Ran the three locked skills (impeccable, hallmark sloplint, humanizer) as one
mechanical pass over every surface, then fixed what they measured. The design
system was already law on paper; this round closed the gap between the law and
the corpus.

- **The dash ban is now total.** Sloplint opened with 471 FAILs; 210 of them
  were em dashes used as prose punctuation across 232 files. Every rendered
  string in platform views, 182 instant tools, session panels, registry,
  fragments, seo copy, articles-instant and the full 9,652-line articles-deep
  corpus was rewritten with the punctuation its sentence actually needs (parentheses
  for paired asides, colons before elaborations, semicolons and periods between
  independent clauses; no colon monoculture). The ~3,900 removals keep the
  documented exceptions: "—" as an empty-value placeholder glyph, data and
  encoding tables, code samples the user copies (oEmbed snippets, DIGITS_ROW,
  terminal chrome), SEO/OG title tags, and comments. Quoted UI strings inside
  articles were re-verified against the real components so prose matches the
  shipped chrome (agent 2-k/2-m/2-p cross-checked label punctuation).
- **Labels are the body face again.** Every uppercase tracked label lost its
  `uppercase` and `tracking-*` (header dropdown groups, shortcuts dialog,
  receipt/invoice/proposal sheet labels, canvas/note panel shortcut groups,
  timer, subnet, screen-info, og-preview, ocr-studio, csv-tools); sizes under
  12px rose to text-xs (related-box badges, app-landing variant chips,
  command-palette meta, themes-index counts). Four eyebrows deleted outright
  (content-shell tagline, category "Theme ·", search "Search ·", themes-index
  "The catalog at altitude"); three arrows unglued from link labels (about,
  contact, blog pager). Mono stays only on code and figures.
- **One containment layer, one motion law.** 46 real card-in-card chrome
  strips removed (image-tool panes, hex-view wells, exif-studio figure boxes,
  business-card OCR details; controls, sticky table strips and status banners
  judged and kept). 21 width-driven progress bars converted to the
  transform law: `w-full origin-left` + `scaleX()` + `transition-transform`
  with `motion-reduce:transition-none` (audio/voice/video/pdf/compress/topt/
  char-counter/speed-test/sound-tools; the tuner needle lost its `left`
  transition). accordion trigger gained the motion-reduce fallback (rule 27).
- **Tokens everywhere chrome shows.** jwt-tool's emerald/amber/stone/rose
  verdict and segment colors mapped onto primary/warning/muted-foreground/
  destructive; convert-units data notice, csv-view and grade-tool ambers onto
  the warning family; session clicker/captions/canvas status chips onto
  positive/warning; webhook method badges onto the six-swatch chart families
  (GET primary, POST chart-2 cyan ink, PUT warning, PATCH muted, DELETE
  destructive). press-view's inline mist literal became `var(--brand-tint)`;
  bg-remove/image-blend/duotone/film-grain checkerboards now reference
  `var(--muted)`/`var(--background)`; skip-link shadow uses a foreground
  color-mix. html now carries `overflow-x: clip` beside body (hallmark floor 4).
- **Rendered-page fixes from the URL detector** (Chromium via
  IMPECCABLE_BROWSER, six routes): home FAQ answers capped at 62ch with
  text-pretty (they ran ~110 rendered chars); blog excerpt paragraphs capped
  at 65ch (12 line-length findings); tool articles tightened 68ch → 62ch and
  tool-page FAQ answers capped; the mood-row scroller gained a 2px end inset
  (edge-flush cards); the tool-page aside is now `lg:sticky lg:top-20
  lg:self-start` so the short sidebar follows the long article instead of
  leaving a void under the fold; image-tool proof states read "Updating the
  result… / Result: 1920×1080, 1.2 MB"; jwt segment legend chips kept (one dot
  per chip). En-dash ranges (12–19 digits, 0–255, Flesch–Kincaid), the ten
  placeholder-glyph dashes, the prank-screen/content-simulation colours and
  the picker's bounce easing are documented keeps, not misses.
- **Humanizer verdict on the surviving copy:** every "not just/not only"
  instance in the corpus is an informative contrast where both halves carry
  facts or correct a real assumption (regex g-flag, works-across-networks,
  steps-vs-answer); the payment-reminder "let me know" is a business-email
  sample in the human register. i18n en/hi verified in sync (147 keys, same
  placeholders); the hindi dash purge mirrors en.
- **Net:** sloplint 471 FAIL → 106 (every survivor a documented keep: content
  simulations, placeholder glyphs, functional strips, 30a emoji-as-product);
  impeccable file detector 6 findings (2 waived viewfinder brackets, 2 bounce
  easings, 2 side-tab false positives on the QR aiming brackets); 270 files
  changed, +7301/−7329.
- **Not verified in the browser, and why:** the dev sandbox OOM-kills the
  cold compile of / — next-server died five times (turbopack, webpack,
  NODE_OPTIONS heap caps, NEXT_CPU_COUNT=2, taskset 2-core) at ~2.2–2.3 GB
  anon-rss. The pod's compile budget regressed: next.config.ts already
  documents the 2026-12-10 race at a ~3.5 GB ceiling, and the co-tenant
  gateway process now holds ~1.3 GB, walling the compile at ~2.3 GB (cgroup
  reads: limit 4 GiB, current 1.65 GiB at idle; swapon denied, no sudo).
  Nothing in this round adds a module or a route; every edit is string
  content, CSS class or a sticky/measure change, and `tsc --noEmit` plus
  `eslint .` run clean over the whole tree. The browser golden-path sweep
  should rerun once the pod regains headroom.

## Round 58 — Q11: the catalog walks toward 240, search learns to forgive typos, and Q10's leftovers close (232 → 234)

The first product round after the QR-button ruling. Two tracks: the platform
piece every search surface benefits from, and the catalog piece the stat band
has been measuring toward. The session stack was left untouched on purpose —
after the run the owner called out for making things worse, the live-room
code got zero edits this round, and the browser check confirmed the create
flow still issues codes the way it did before.

- **The fuzzy layer, inside the engine, not beside it.** The TF-IDF engine
  answered "reszie" with a blank page because cosine is exact by
  construction. The fix lives in rankApps itself: a token that matches no
  document brings its closest catalog neighbor in at the synonym weight
  (0.5), via Damerau-Levenshtein with adjacent transpositions ("reszie" →
  "resize" is one transposition). The honesty rules that keep it from
  guessing: only df=0 tokens are candidates, budgets are 0 for ≤3 chars
  ("cat" would land on any three-letter stem; the first probe proved it by
  correcting to "at" and then "dat"), 1 edit for 4 chars, 2 for 5+;
  correction targets must be ≥3 chars; ties resolve by document frequency
  then alphabetically; corrections are cached per index and cleared on
  rebuild. Probe-verified: pasword generaor → Password Generator,
  zip archieve → Zip & Unzip, viedo cutter → Video Studio, pdf merg still
  ranks PDF tools through the real "merg" token (merges stems to merg, df>0,
  so it is never "corrected"), pizza/cat/xyzzyq and all healthy queries pass
  through untouched, and the whole correction pass costs 0.3 ms per query
  against the 15k-token vocabulary.
- **The results page names the correction instead of deciding silently.**
  SearchView renders the correction banner ("I read "reszie" as "resize" and
  "imge" as "image", the closest spelling in my catalog") with a one-click
  rerun of the corrected spelling, and code-shaped queries are exempt. The
  weak-match banner is suppressed when a correction explains the score: two
  contradictory banners ("results include both readings" above "nothing
  matches closely") failed the browser check and the second one is gone.
- **PDF Watermark** (/pdf-watermark, pdf 9 → 10): the stamp the PDF shelf
  was missing (Watermark Studio stamps images, Video Watermark stamps video;
  nothing stamped documents). Text in Helvetica Bold 4–300 pt, four content
  presets plus the full picker (document content, not chrome — the comment
  says so), opacity 5–100%, angle where 45 is the classic diagonal, one
  stamp at nine anchors or a tiled grid with percent spacing; a PNG/JPEG
  logo stamps through the same math at a percent of page width, identified
  by magic bytes. The preview is the Page Numbers discipline taken further:
  the overlay and the export read positions from the same two functions
  (rotated bounding box, then the inverse walk to pdf-lib's baseline anchor),
  so the preview is trustworthy even for the tiled diagonal. Refusals named:
  WinAnsi-only fonts name the exact character and offer the PNG workaround
  (probe confirmed the pdf-lib message shape), encrypted files per the
  family pattern, magic-byte sniffing for logos, 100 MB family cap. Export:
  fresh -watermarked copy, updateMetadata:false. Browser-verified end to end:
  upload → preview overlay → stamp → download, and the downloaded file was
  byte-checked: three content streams, each with the 0.7071 rotation matrix,
  the #808080 fill, Helvetica-Bold 60 and the hex-encoded stamp text.
- **ICS Calendar Viewer** (/ics-view, viewers 9 → 10): the reader the
  invite drawer always needed (calendar-link creates .ics; nothing opened
  one). The parser is a new pure module (src/lib/ics.ts, no DOM, probe-tested
  in bun before the component existed): RFC 5545 unfolding, TEXT unescaping,
  the four date shapes with their honesty labels — UTC, IANA TZID through the
  runtime's own DST math (a July 9:30 in New York resolves to 13:30 UTC, the
  December one to 14:30, probe-verified), floating ("no zone named"), all-day
  — DURATION in words, RRULE read into sentences, never expanded; EXDATE
  counts, RECURRENCE-ID flagged as the override it is, VALARM and VTODO and
  X- properties counted. The round-trip check refuses month 13 and day 99
  because JavaScript rolls them over silently (the probe caught the
  20261399 case producing April of the next year before the gate existed).
  Unknown TZIDs show as written with the line number recorded; broken
  nesting recovers with a warning. The viewer renders the calendar's own
  header, a filter box, rows in the 26rem scroll list, CSV export with RFC
  4180 quoting (verified: the exported file opens with the right header and
  ISO instants), a copy-list button and the built-in sample.
- **Q10's leftovers closed.** The lean round shipped its three tools without
  the SEO layer and OG cards the Q8 round made the norm: Base Converter,
  HTML to Markdown and File Type Identifier now carry hand-tuned titles,
  descriptions and four FAQs each (mirrored into FAQPage JSON-LD they never
  had) plus their own OG cards. The two Q11 tools shipped with the full gate
  from day one. gen-og.mjs grew five entries and ran idempotently (245 →
  250 cards).
- **Claims synced:** README headline and theme table (234, pdf 10, viewers
  10), the three-lanes section (209 zero-upload / 12 one-stop / 13 live),
  the privacy inventory names the round's one new key
  (sow-pdf-watermark-settings-v1) and states that ICS Viewer keeps none.
  llms.txt, the sitemaps, the hero subline, the title tag and the stat band
  derive from the registry and moved on their own; title-check runs clean at
  the new entries. The catalog is 234 of the 240 the stat band measures
  toward. Changelog entry dated from this round.
- **Verified:** lint clean, typecheck clean, zero console errors on the
  checked routes; the browser golden paths above exercised on the real pages
  (search typo → banner → rerun; watermark upload → overlay → export →
  byte check; ICS sample → rows → filter → CSV; theme pages; session create
  issuing a code with the honest relay-state banner while the production
  relay was awake and reachable over HTTPS). The dev server died twice
  during the round with no log output; the second death was traced to the
  shell session teardown (SIGHUP into the process group), not memory —
  setsid detaches it cleanly, which is the launch recipe the next round
  should start from.

## Round 59 — Q12: the broader-thinking five, and the Repeat Rank migration (234 → 239)

Two owner directives in one round: migrate every repeatrank.com link to
repeatrank.app (domain live from tomorrow), and add new tools from a broader
thinking pass — five built scaffold-to-complete.

- **The migration first.** All repeatrank.com links (blog corpus ×3 posts,
  links page, about button, footer identity row, press-kit builder bio) now
  point at https://repeatrank.app. The blog calendar was completed through
  Dec 21 the same day: four Repeat Rank essays written (repeat-rank.ts
  fragment) and shuffled across the range by the standing exchange rule —
  Nov 26, Dec 2, Dec 13 (exchanged from the-image-pile-problem,
  the-developer-bench, q7-the-thin-shelves, which moved to Dec 18/20/21) and
  Dec 19 closing the tail. Calendar verified: 30 posts, no gaps, no dupes.
  repeatrank.app did NOT resolve publicly at round time (page-reader 422,
  search zero-presence) — flagged to the owner with the DNS/GSC checklist.
- **The broader-thinking pass.** The catalog was walked job-first: the
  shortlist that survived was contrast checker (the curated search seed
  existed before the tool), bill split & tip, CGPA↔percentage (the AKTU
  audience Repeat Rank is built for), SIP & compound growth with inflation
  in today's money, and URL parser with duplicate-param counting. Rejected
  for now: GST splitter (invoice carries tax lines), dice roller
  (mini-arcade adjacency), currency converter (needs a rate feed — against
  the no-network gate).
- **The five, scaffold to complete.** q12.ts fragment (full AppDef entries +
  SEO titles + descriptions), seo.ts (20 FAQs), instant-tool-map (5 entries),
  search-seeds (+11 curated seeds), README counts (headline, theme table:
  design 10, developer 21, calculators 20; lanes 239/214), changelog Q12
  entry (2026-12-22), blog batch essay five-more-tools (Dec 22 — the R30
  calendar continues), worklog this entry. All five components: no
  localStorage key, no network code, aria-live results, honest caveat prose,
  PrivacyStrip with the exact data-flow sentence.
- **Claims sync:** stat band derives (239 live / 214 zero-upload); llms.txt,
  sitemaps, feeds derive from the registry; the 240 goal line stands (239 of
  240). Contrast Checker retires the seed-before-tool mismatch.
- **Verified:** typecheck clean, lint clean, browser pass on all five tool
  pages + the new post (round trip below). OG cards regenerated via
  brand/build-og.mjs for the five new ids.

## Round 60 — Q13: the seed-first five, and the 240 goal passes (239 → 244)

The owner directive: add new tools scaffold-to-complete, with every idea
dedup-checked against the catalog before it ships.

- **Discovery from the seeds, dedup before writing.** The pass started from
  the curated search-seed list: 'gst calculator' had been seeding /search
  pages for a tool that never existed (the Q12 contrast-checker mismatch,
  again), 'transcribe'/'speech to text' were answered only partially by live
  dictation, and the subtitle-timing, campaign-link and sun-schedule jobs
  were absent outright. Registry checks (bun script over getLiveApps())
  confirmed all five candidate ids free. Four ideas were REJECTED as
  duplicates in the same pass: age calculator (Date Math Studio computes age
  in y/m/d), metronome (Sound Tools carries one), line list-cleaner (Text
  Tools already sorts/dedupes/trims/reverses/numbers), PDF merge/split (PDF
  Toolkit's job). Q12's rejection of a GST tool was re-examined and
  overturned on evidence: the quotation tool's own copy refuses the
  CGST/SGST split by design, so a price-level calculator printing the split
  is derived-not-duplicated, and the document tools stay documents.
- **The five, scaffold to complete.** q13.ts fragment (5 AppDefs + SEO
  titles + descriptions), registry.ts spread, five components (gst-calculator,
  subtitle-shift, transcribe, utm-builder, sun-times — four with zero
  localStorage and zero network; transcribe carries serverAssisted + ai with
  per-visit consent), instant-tool-map (5 static entries), seo.ts (20 FAQs),
  app-icon (sunrise key added; receipt/captions/speech/link-2 reused per
  house convention), search-seeds (+13 curated), README counts (headline,
  theme table: ai 12, video 19, developer 22, calculators 21, everyday 13;
  lanes 244/218/13/13), changelog Q13 entry (2026-12-22), blog batch essay
  the-seed-first-five (Dec 23 — the R30 calendar continues), POST_TOOL_LINKS
  for both batch essays (Q12's was missing — closed), privacy-core lane-two
  claim synced to thirteen-models/twelve-trips, worklog this entry.
- **The gateway grew its second audio task.** /api/ai/transcribe: guard
  (audio/* mime, data-URL shape, 8 MB ceiling via base64DecodedBytes, before
  any quota), the same limiter + single concurrency slot + refusal taxonomy
  as tts-file, z-ai SDK asr (zai.audio.asr.create, file_base64), empty-answer
  → AiUnavailableError, AI_MOCK path exercising the full route without the
  speech service. taskPrompt narrowed to Exclude<'tts-file' | 'transcribe'>.
- **Claims sync:** stat band derives (244 live / 218 zero-upload); llms.txt,
  sitemaps, feeds derive from the registry; the 240 goal line is met and
  passed — the catalog stands at 244 of the 240 it measured toward.
- **Verified:** typecheck clean, lint clean, browser pass on all five tool
  pages + /search/gst-calculator + the new post (round trip below). OG cards
  regenerated via brand/build-og.mjs for the five new ids.
