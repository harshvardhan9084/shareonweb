# ShareOnWeb — where this is in one year

Written 2026-12-11 against the repository as it stands at `de360cc`:
177 registry entries (123 instant on-device tools, 54 live-room tools), 17
categories, 26 live-room modes with their own addresses and OG cards, 9 AI
gateway tools plus one fully on-device AI tool (background remover), a relay
mini-service with a Dockerfile, ffmpeg.wasm and a PDF worker shipping in
`public/`, a locked design system (DESIGN.md), a data-only roadmap page, and
~30 written pages. Every number below starts from that measured base — nothing
invented.

## The one-sentence end state

In one year, ShareOnWeb is the place the internet reaches for when a file, a
text, a screen, or a conversation needs something done *right now* — every
tool opens in under a second, shows its result live while you adjust it,
remembers what you typed so the next output needs no re-entry, works offline
and without an account, and never asks for a file's contents unless the page
says exactly where they go.

That breaks into twelve pillars. Each one gets: today's measured state, the
one-year target, and the deep vertical — the concrete work items that carry
us there, in the order they should be built.

---

## Pillar 1 — Tool coverage: 123 instant tools becomes 240

**Today.** 123 instant tools across 17 categories (web 22, calculators 18,
files 16, everyday 14, text 11, ai 10, images 8, security 6, devices 5,
converters 5, together 4, codes 4, audio 4, viewers 3, screens 2, transfer 1,
talk 1). ffmpeg.wasm already ships, so video and richer audio work is possible
without new infrastructure.

**One-year target.** 240 instant tools across 20 categories. Every new tool
passes the existing gate: intention-first tagline, live result, settings
memory, OG card, sitemap entry, honest privacy wording.

**Deep vertical.**

- **Video category (new, ~18 tools).** ffmpeg.wasm already in `public/`.
  Build on the video-studio/gif/frame-grab base: trim, cut, mute/extract
  audio, speed change, rotate/flip, crop, resize, frame rate change, video-to-
  gif, gif loop control, subtitles attach/burn, video-to-frames, frames-to-
  video, compress with target size, metadata scrub, watermark, reverse, loop
  boomerang. Each shows a live timeline scrubber and a real rendered frame as
  proof before the long encode runs.
- **Data category (new, ~14 tools).** The spreadsheet/csv/json base already
  exists. Add: XML formatter/converter, YAML formatter/converter, TOML,
  JSON-to-CSV, CSV-to-JSON, JSON-to-YAML, JSON schema validator, JSON
  diff/patch, SQL formatter, data faker (extended: full relational sets),
  regex tester already exists — add a capture-group extractor, delimiter
  converter, markdown-to-table.
- **Images grows 8 to ~20.** Background remover is on-device already; add
  upscale v2 (WebGPU where available), colorize, sharpen/blur region, add
  text-to-image metadata studio, batch resize, batch convert, film grain,
  duotone, posterize, vignette, auto-crop borders, meme v2 with multi-line
  layout, sticker sheet, image math (blend two images).
- **Audio grows 4 to ~12.** Recorder and sound tools exist. Add: trim ringtone,
  normalize, fade in/out, voice changer (pitch), spectrogram viewer, audio
  visualizer export, text-to-speech file export (gateway tool with honest
  label), speech-to-text notes (ASR, on-device where the browser provides it),
  tone generator extended, metronome, white noise mixer.
- **Developers grows web/codes to ~40 total.** Existing regex, jwt, cron, sql
  playground, api tester, webhook inspector. Add: jwt v2 (sign), http status
  explorer, mime explorer, user-agent parser, url parser/builder, query
  builder, curl-to-fetch, curl-to-axios, html entity table, ascii table,
  unicode search, escape/unescape suite, json-web-token debug, cert decoder,
  ssh key fingerprint viewer, base converter extended, bit calculator,
  epoch converter extended.
- **Everyday/calc grows to ~40 total.** Existing loans, bmi, pace, salary,
  fuel, grade, one-rep-max. Add: compound interest with chart, mortgage
  amortization schedule, retirement planner, currency (offline rates table,
  honestly labeled with its last-sync date), tip splitter, unit kitchen
  converter, clothing size chart, sleep cycle calculator, water intake,
  pregnancy due date, ovulation calendar, age in detail, day-of-week history,
  holiday planner.
- **Text grows 11 to ~20.** Existing diff, word frequency, grammar studio.
  Add: plagiarism-style self-check (n-gram overlap between two texts),
  readability panel (Flesch, Gunning fog, SMOG combined), case suite extended,
  accent remover, char counter with per-social limits, hashtag generator,
  hashtag remover, emoji translator, unicode inspector, strikethrough/underline
  composer, fake review detector (heuristic, honestly labeled).
- **The gate each tool must clear** (this is what keeps 240 from becoming
  240 half-tools): opens from cold cache under one second; shows its result
  or proof live; remembers its inputs (pillar 3); announces results to screen
  readers; carries its OG card, sitemap entry, and an honest privacy sentence.

## Pillar 2 — Realtime proof: no feature ships without seeing the result

**Today.** The recent rounds fixed the image toolkit (Original-vs-Result proof
pair, sample-photo loop drawn in-tab), PDF compressor (8-render bounded
search with honest bottoms-out), AI tools (Via model line, honest run timer).
The owner's verdict stands as the law: a feature without a visible result is
UX debt.

**One-year target.** A stated invariant, written into the registry docs: every
tool whose output can be seen must show it before download. No tool asks for a
download click as the first time a user sees what they made.

**Deep vertical.**

- **The proof invariant, codified.** Add a `proof` field concept to the tool
  checklist documentation: what the tool shows while adjusting (live canvas,
  live table, live preview, live diff, live audio waveform) and what it shows
  on completion. Audit all 123 instant tools against it; the audit is uncapped
  and files every gap.
- **Compare as a platform widget.** One shared before/after slider component
  (drag handle, keyboard arrows, A/B toggle key, side-by-side mode) that any
  image/video/audio tool embeds. Today it exists ad hoc in the image toolkit;
  it becomes `src/components/instant/proof-pair.tsx` and every visual tool
  uses it.
- **Long renders get honest progress.** Any encode over ~2 s (video, big
  audio, batch) shows a progress bar with real percent from the encoder, an
  elapsed timer, and a cancel that actually cancels. No fake indeterminate
  spinners on work that has a percent.
- **Waveform and timeline proof for audio/video.** A shared waveform/timeline
  component (canvas, zoomable, region select) used by trim, ringtone, fade,
  voice changer, video trim — the region you selected is highlighted on the
  waveform, and scrubbing plays proof audio in-place.
- **Document tools render proof.** PDF tools show the actual page after the
  operation (compressed page rendered side-by-side with the original at the
  same zoom); office viewers show page count and a real first-page thumbnail;
  the summarizer shows extracted outline before summarizing.
- **The sample loop everywhere.** The try-a-sample-photo pattern from the
  image toolkit generalizes: any file tool offers a built-in sample (small,
  generated in-tab, never fetched) so a visitor can feel the tool before
  uploading their own file.

## Pillar 3 — Zero repeated input: every tool remembers

**Today.** `tool-history.ts` keeps recent and pinned tools; several tools
prefill from last run; two-step clear is standard. The owner's complaint —
"input the same thing many times for just another output" — defined this
pillar.

**One-year target.** Every instant tool restores its last settings on open,
offers named presets where settings are rich, and can re-run with one click
after changing only one thing.

**Deep vertical.**

- **Settings memory as shared code.** One helper
  (`useToolSettings(toolId, defaults)`) wrapping localStorage with the same
  boot-race self-heal `tool-history.ts` uses. Every instant tool migrates to
  it; the privacy inventory lists the keys by pattern (`sow.tool.<id>.v1`)
  so the page stays honest as tools multiply.
- **Named presets.** Tools with more than four controls get presets: image
  convert (Web-fast / Web-balanced / Archive), compress-pdf (screen / print /
  target-size), video (WhatsApp / Discord 8 MB / GIF). Presets are user-
  renamable, stored locally, and the tool opens on "Last used".
- **Run again with one change.** After any run, the result panel keeps a
  "change one thing and run again" affordance: settings stay editable while
  the last output stays visible; a Run button re-executes without touching
  inputs. For batch tools, the file list persists until explicitly cleared.
- **Batch as a first-class pattern.** Hash-file-batch, duplicate finder, and
  archive already take many files. Generalize: every single-file tool gains a
  drop-multiple behavior where its output allows it (resize 12 images at
  once, watermark a folder, convert a folder of wav to mp3), with per-file
  result rows and a download-all zip.
- **Cross-tool handoff.** Compressed output offers "send with Share";
  resized output offers "add watermark"; extracted pdf text offers "summarize
  with AI". Handoffs pass the blob in memory — the wiring already exists in
  `file-blob.ts` patterns; the one-year bar is that every tool lists its
  natural next steps.

## Pillar 4 — The privacy promise: from a claim to something you can check

**Today.** The stat band excludes server-assisted tools from the zero-upload
count; every AI tool's page says where text goes; the registry carries
`serverAssisted`, `serverNote`, `ai` as honest data-flow labels; the privacy
inventory lists localStorage keys; MIT license ships.

**One-year target.** "Nothing leaves your device" is not just true, it is
*checkable in the browser* by a non-engineer, and every tool's page states
its data flow in one sentence a non-technical reader can verify.

**Deep vertical.**

- **Per-tool data-flow badge.** One of three labels on every tool page:
  "Everything runs in this browser" / "Runs in this browser, model downloaded
  once" / "This text goes to an AI provider (nothing stored)". Generated from
  registry fields so it can never drift from the code — if the badge lies,
  the build refuses.
- **The network audit page.** A public page (linked from privacy) that lists
  exactly which endpoints the site can call (AI gateway, relay, translate,
  og-preview, session store), what each receives, and what is never sent
  (file contents of the 240 local tools). Updated in the same commit as any
  endpoint change via the doc-sync script.
- **Verifiable offline test.** The help page gains "put your phone in
  airplane mode and resize an image" — a documented, reproducible proof
  ritual for the zero-upload claim, with the offline.html page and service
  worker already supporting it.
- **CSP tightening.** Content-Security-Policy with explicit connect-src for
  exactly the audited endpoints; no wildcard origins. The audit page and the
  CSP header are generated from one source list.
- **No-account forever.** Stated as an anti-goal (see the end of this
  document) so the promise cannot quietly rot into "sign in to save
  presets". Presets live in localStorage; export/import presets as a file is
  the account-free "sync" story.

## Pillar 5 — Live rooms: from a relay to a place you can work

**Today.** 54 session tools, 26 modes with their own addresses and OG cards,
Quick Pair QR-first, relay-service mini-service with a Dockerfile, session
store API, watchdog, ICE watch. Every mode is addressable (`/video-call`,
`/walkie-talkie`...).

**One-year target.** A live room behaves like a small co-working space:
reconnects survive a tunnel flip, presence is visible, the last 6 hours of a
room's state can be handed to the next person, and mobile is the primary
client, not the fallback.

**Deep vertical.**

- **Relay 2.0 — resilience.** Session codes survive reconnect: a rejoined
  peer re-syncs canvas strokes, notes, present state from a bounded ring
  buffer (the relay is already stateless; add a short-lived in-memory
  replay buffer, never disk). Watchdog escalates: when a relay degrades,
  affected rooms show an honest banner naming what is degraded.
- **Presence.** Name chips with join/leave toasts, per-panel participant
  lists, an idle state that distinguishes "camera off" from "tab asleep".
  The roundtable and classroom panels get speaker order and a raised-hand
  queue that syncs through the existing protocol.
- **Room state handoff.** Host can end a session and the last canvas/
  notes/code-editor state exports as one shareable artifact (a file the next
  person can open in the same tool locally) — the room's work survives the
  room without the server ever storing it.
- **Mobile-first room UX.** Picture-in-picture for video-call on phones;
  walkie-talkie with lock-screen-ready audio focus handling; presentation-
  clicker volume buttons as page turns (documented); baby-monitor with
  screen-wake and low-bandwidth audio-only mode.
- **Rooms for real classrooms.** Classroom and webinar-room get: waiting
  room with host approval, mute-all, hand-raise, "follow the host's cursor"
  for co-browse, and a QR sheet the teacher prints — the use case the owner's
  own children's school would actually run.
- **New room modes (~10).** Watch-party (synced video playback), silent
  breakout (text-only quick rooms for libraries), phone-scan-to-desk
  (camera document grab into a session), jam pad (shared audio metronome/
  tone room), code review room (code-editor + guided-pointer preset), tutor
  desk (canvas + present + captions preset), support desk preset for
  support-session, gallery walk (canvas with tiles per participant),
  story time (voice + captions), stand-up room (roundtable preset with a
  timer).

## Pillar 6 — AI: on-device first, gateway as the honest fallback

**Today.** Nine AI gateway tools (each renders which model answered via the
Via line, honest quota meter and reset time) plus background remover running
its model entirely on-device with a one-time download disclosure.

**One-year target.** At least 15 tools carry AI capability, the majority
on-device; every AI surface names its model, its cost (quota or compute), and
its data flow in one line; AI feels like a feature of a tool, never a
chatbot bolted on.

**Deep vertical.**

- **On-device model lane.** WebGPU (fallback WASM) small models in the
  browser: background remover (exists), upscale v2, OCR v2 (the ocr-studio
  currently leans on Tesseract-style WASM — make model choice per-language
  explicit and downloadable lazily), auto-crop suggestions, palette naming,
  alt-text suggestions for images (small vision-language model, runs after
  explicit consent toggle), local embeddings for the diff/similarity tools.
  Each discloses the one-time download size on the page before it happens.
- **Gateway lane stays honest.** The Via line, quota meter, reset time, and
  intent chips (doc summarizer's pattern) become the standard AI toolkit:
  `ai-panel.tsx` grows a shared surface so every gateway tool renders the
  same honesty lines identically.
- **Natural-language tool routing.** The home search already matches
  intents; add a "say it plainly" lane: "make this 2 MB", "remove the
  background and add my logo", "turn this into a gif under 5 seconds" parses
  to tool + preset + file handoff. Where the parse needs the gateway, it says
  so before sending anything.
- **AI inside the live rooms.** Live captions exist; add meeting-notes
  autofill from the captions transcript (on-device where the browser
  supports it, otherwise the same honest gateway line), and a canvas
  "describe what changed" for remote-assist handoffs.
- **The no-chatbot rule.** A site-wide assistant chat is an anti-goal —
  AI shows up inside tools where the job is concrete (see anti-goals).

## Pillar 7 — Performance: open, see, act — all under a second

**Today.** Instant tools are whole pages; the service worker shells the app
(v24+ series), offline.html exists, chunk splitting is in place; e2e scripts
test flows.

**One-year target.** Every instant tool is interactive under one second on a
mid-range phone over 4G from cold cache; the whole catalog is browsable in
airplane mode after one visit; no tool does work on the main thread that
blocks input for over 50 ms.

**Deep vertical.**

- **Worker discipline.** Anything over ~30 ms of compute (encode, hash
  batch, ocr, ffmpeg, zip) runs in a Web Worker; a shared
  `useWorkerJob(fn)` harness with progress and cancel. The main thread
  never freezes mid-drag of a slider — that is also pillar 2's proof
  requirement.
- **Route-level code budget.** Per-tool chunk budget (hard ceiling, tracked
  in a script like `scripts/bundle-budget.ts` in CI): a tool page ships its
  own chunk plus shared kit only; ffmpeg and pdf workers load on demand and
  say so ("loading the video engine — once").
- **Cold-cache open.** Service worker precaches the shell plus the twenty
  most-pinned tools' chunks (pinned from tool-history — personalization
  without accounts); the rest cache-on-first-use with the offline pill
  reporting state honestly.
- **Lighthouse-style gates.** A script that measures: tool open to
  interactive, input-to-proof latency on sliders, memory on a 50 MB file —
  run per release like `final-qa.sh`, results in the status page's build
  line.

## Pillar 8 — Mobile and the operating system: the phone is the main device

**Today.** Responsive layouts, install dialog/banner, `use-pwa-install`
hook, iOS-safe inputs, safe-area insets, touch-manipulation, phone-webcam
and phone-mic already turn a phone into a peripheral.

**One-year target.** ShareOnWeb installs like an app and behaves like one:
the OS share sheet offers it for any file or text, files can "Open with
ShareOnWeb", the camera tools feel native, and a task started on the phone
finishes on the laptop in one tap.

**Deep vertical.**

- **Web Share Target.** Manifest registers `share_target`: sharing any file
  or text from another Android app lands in Share with the payload attached.
  iOS limitations documented honestly on the help page.
- **File Handling API.** `.png`, `.pdf`, `.csv`... open directly into the
  matching tool ("Open with" in the OS file manager), with the tool list
  derived from the registry so new tools register their extensions
  automatically.
- **Camera-first tools.** Document scanner (detect page edges, deskew, contrast
  boost, straight to pdf — joins images-to-pdf), business-card grab (crop +
  OCR into a vcard — joins the existing vcard tool), whiteboard capture
  (contrast normalize into canvas).
- **Phone-as-peripheral v2.** Phone-webcam/phone-mic exist; add phone-as-
  presentation-clicker (exists) gaining laser-pointer drawing, and phone-as-
  scanner feeding a live room.
- **Cross-device continue.** A room code doubles as a task handoff: scan the
  QR on a tool page, the same tool opens on the phone with the file shared
  through Drop — no account, no cloud, the relay only ever sees metadata
  (honest line added to the audit page).
- **Install quality.** Manifest icons pass all masks, screenshots for the
  install prompt (real tool captures, not mockups — matching the honesty
  rule), per-platform install instructions on the help page verified on
  real devices.

## Pillar 9 — UI/UX system: one design language stretched to 240 tools

**Today.** DESIGN.md is locked: Bricolage Grotesque / Hanken Grotesk / Geist
Mono, six named swatches, surface ladder, motion tokens (120/220/420 ms),
left-biased composition, honest copy rules with the swap test, the catalog
grid, the footer mast. Themes pages exist for category intros.

**One-year target.** The system holds at 240 tools with no visual drift:
every tool page reads as the same product, controls feel identical
everywhere, and the design doc gains the four primitives the catalog keeps
re-inventing ad hoc.

**Deep vertical.**

- **Four shared primitives, built once.** (1) The proof pair (pillar 2).
  (2) The settings memory hook (pillar 3). (3) The worker job harness
  (pillar 7). (4) The result panel: one consistent output surface — name,
  size, honest meta line, download, share, next-step handoffs — used by
  every tool that produces a file.
- **The tool page anatomy, fixed.** Header (icon, name, one-line intention),
  the working surface first viewport, settings drawer/collapsible, proof
  area, related box, honest privacy line, footer mast. Written into
  DESIGN.md as the canonical layout; new tools inherit, old tools migrate.
- **Command palette deepening.** ⌘K exists; add verb commands inside tools
  ("run again", "clear all", "download", "compare"), recents from
  tool-history, and the palette learns tool modes ("compress pdf to target
  size" opens compress-pdf with that mode).
- **Density and reach.** A comfortable/compact toggle for the catalog and
  long lists; text scaling to 200% without layout break on every page
  (accessibility pillar takes the audit, this takes the layout fixes).
- **Motion stays quiet.** The motion token list grows a proof transition
  (result appearing) and a progress idiom — both transform/opacity only,
  both reduced-motion safe, both in DESIGN.md.

## Pillar 10 — Accessibility: WCAG 2.2 AA across every one of the 240

**Today.** Accessibility statement page exists; the rounds already fixed
fake tablists (group + aria-pressed), aria-live result regions, focus
rings, reduced-motion fallbacks, 36px close buttons, keyboard nav hook,
screen-reader announcement patterns in several tools.

**One-year target.** Every instant tool and every live-room panel passes a
documented WCAG 2.2 AA checklist; the accessibility page links the audit
method so the claim is checkable, and assistive-tech flows are tested for
the ten most-used tools.

**Deep vertical.**

- **The per-tool a11y gate.** A ten-point checklist (name, role, value on
  every control; result announced via aria-live; focus order; visible
  focus; 24px targets; contrast on the tinted surfaces; reduced motion;
  error text not color-only; keyboard-complete; zoom 200%) added to the
  shipping checklist docs; every new tool proves it, existing tools get an
  uncapped audit pass.
- **Screen-reader result discipline.** The aria-live pattern in
  two-step-clear/result regions becomes a shared `useResultAnnouncement`
  hook: every tool announces "Done. 3 pages, 1.2 MB" style results.
- **Audio/video alternatives.** Captions in live rooms (exists) gain
  transcript export; video tools keep a subtitle track lane; audio-only
  outputs offer a visual waveform (also pillar 2 proof).
- **Cognitive load.** Every tool page gains a "what this does in one
  sentence" line and a three-step how-to (the how-to-use page pattern,
  per tool); jargon terms in tool copy link to the help glossary.
- **The audit ritual.** Quarterly: keyboard-only walk of the twenty
  highest-traffic tools, screen-reader pass (VoiceOver + NVDA) of ten,
  automated contrast scan of every view; findings fixed in the same round,
  never parked.

## Pillar 11 — Content, discovery, and growth: 240 honest landing pages

**Today.** ~30 written pages refreshed in the truth pass (e13ff6f): about,
terms, privacy, security, accessibility, help, how-to-use, blog, changelog,
status, roadmap, press, pricing, feature-request, contact, links,
search-visibility, themes; llms.txt, atom feed, four sitemaps, 130+ OG
cards, favicon, structured HowTo steps, honest "runs in your browser"
wording.

**One-year target.** Every one of the 240 tools has a landing page whose
copy matches its code exactly (the doc-sync script pattern), the blog
teaches real jobs weekly, and the site is discoverable for the intentions
people actually type — without ever buying reach.

**Deep vertical.**

- **Landing copy generation with proof.** A generator drafts each new
  tool's landing copy from registry fields (name, tagline, features,
  how-it-works, privacy sentence) — a human reviews it; the
  doc-sync/title-check scripts keep it from drifting. The "34 tools"
  class of staleness becomes structurally impossible.
- **The blog as a job manual.** One post per week teaching a real job
  ("send 3 GB to a client with no account", "compress a pdf under 2 MB for
  a grant form", "run a study group from a phone"); each post ends with
  the exact tools used, linked.
- **Embeds as a growth loop.** `embed/[slug]` exists; grow it into a
  documented widget line: any tool can be iframed (height-adaptive,
  honest attribution link), oEmbed endpoint for link previews, and a
  "copy embed" button on tool pages.
- **Shareable tool state.** Tools that produce a config (palette, crop
  preset, watchface, chart) encode their state in the URL hash like the
  arcade's `#game=flappy` pattern — the share button copies a link that
  reopens the exact state. Nothing uploads; the URL carries it.
- **Discovery surfaces.** The search-visibility page keeps tracking what
  crawlers see; add per-category intent pages ("tools to send big files",
  "compress images for a passport application") written around the intents
  field the registry already carries; llms.txt grows per-tool sections.
- **Zero paid acquisition.** Growth comes from the embed loop, the blog,
  honest OG cards that render the actual tool, and word of mouth — an
  anti-goal below makes buying reach off-limits for the year.

## Pillar 12 — Platform and reliability: boring, watched, tested

**Today.** Relay-service mini-service with Dockerfile, session store API,
watchdog, ICE watch, relay-gc scripts, status page reading real checks,
e2e scripts (test-e2e, media-e2e, drop-retry, folder-retry, location,
canvas-resync), doc-sync, title-check, final-qa.

**One-year target.** The live surface (54 tools) has the same quality bar
as the instant surface: reconnects are graceful, degradation is named
honestly, every critical flow has an automated e2e, and the status page
reflects reality within a minute.

**Deep vertical.**

- **E2E coverage per room mode.** Every one of the 26 modes gets a
  scripted e2e (join, act, rejoin) like the existing drop/folder/location/
  canvas ones; a release gate script runs them all.
- **The status page deepens.** Beyond the current checks: relay region
  health, AI gateway quota state, service-worker version line, and a
  30-day honest incident list (named degradations and what shipped to fix
  them).
- **The relay contract documented.** `mini-services/relay-service/README.md`
  grows the wire-protocol reference (message types, replay buffer, GC) so
  room modes are buildable from docs — the way DESIGN.md makes UI
  buildable from docs.
- **Deploy ritual stays.** Every run ends with push, remote sha verified,
  live 200 checked — already the standing rule; the addition is the
  release-gate script bundle running before push.
- **Cost discipline.** The relay and AI gateway run within the free-tier
  envelope: quota honesty (already shipped) extends to a per-tool cost
  line on the status page so scale never surprises the bills.

---

## The year in four quarters (sequencing, not promises)

- **Q1 — The floor.** Pillar 2 and 3 platform-wide: proof-pair widget,
  settings-memory hook, presets, the proof audit across all 123 instant
  tools, result-panel standardization. This is the debt that makes 240
  tools survivable.
- **Q2 — New mass.** Video category (18 tools, ffmpeg already shipped),
  data category (14), on-device AI lane start (upscale, OCR v2, alt-text
  consent toggle). Landings generated with proof, embeds documented.
- **Q3 — Live and mobile.** Relay 2.0 resilience + presence + room state
  handoff; classroom/waiting-room set; share target, file handlers,
  camera-first scanner tools; cross-device continue.
- **Q4 — Polish and proof.** Accessibility certification pass (AA audit
  ritual), performance gates (open-under-a-second measurements on the
  status page), i18n start (the interface and the privacy sentences —
  honest translation reviewed, never machine-published alone), the 240
  milestone on the stat band.

## Anti-goals — what this product will not do in the next year

1. **No accounts, no sign-in walls.** Presets, history, and pins live in
   localStorage; export/import files replace cloud sync. This protects
   pillar 4.
2. **No tracking, no analytics cookies.** No third-party analytics
   scripts, ever; if usage numbers are ever needed, a self-hosted,
   aggregate, no-cookie counter is the ceiling.
3. **No upload-first architecture.** No feature whose first step is
   sending a user file to a server. AI text tools stay the disclosed,
   metered exception they are today.
4. **No chatbot on the home page.** AI appears inside tools where the job
   is concrete (pillar 6's no-chatbot rule).
5. **No dark patterns.** No fake scarcity, no nag modals, no "upgrade to
   continue" where the tool honestly works; pricing page stays what it is.
6. **No second look-alike swatch, no staged copy.** DESIGN.md stays locked;
   the swap test and the palette table outvote any new idea that breaks
   them.
7. **No invented claims.** The roadmap reads from the registry, the
   stat band counts real tools, the changelog dates from git — that
   discipline is the product's spine and it does not bend for marketing.

## How these become work

Each pillar converts to rounds exactly like the ones already running: an
uncapped audit with file:line evidence, parallel build agents with task IDs
and mutually exclusive file boundaries, lint, agent-browser golden-path
verification on the dev server, then the mandatory push with the remote sha
and live-200 check. The first round queued from this document is the Q1
floor: the proof-pair widget, the settings-memory hook, and the uncapped
proof/retention audit across all 123 instant tools.
