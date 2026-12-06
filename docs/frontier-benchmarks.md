# Frontier Benchmarks — every tool, studied against the most-loved frontier tool

**Why this exists.** The owner's directive: become "the absolute beast in the market" by taking
inspiration from the 1–2 most popular and trusted frontier tools per tool family — stackedit.io for
markdown, codepen.io and html.onlineviewer.net for the HTML viewer, and "similar thing for each and
every tool". Frontier tools became successful slowly, by learning what users actually need from this
kind of tool: the use cases they cover and the controls they hand the user.

**Method.** 45 web searches (one per tool family) over the live web corpus, distilled to the dominant
frontier tools per family. Raw evidence, topic by topic: `docs/frontier-research-evidence.md`.
Pipeline: `scripts/frontier-research.ts` (search + distillation, all 130 registry ids exactly once).

**Legend.** ✅ shipped — in the tool today, verified. 🔜 audit — likely present, verify + polish in the
sweep. ⬜ gap — build it. Priorities: **P1** = do in the next sweep, **P2** = high-value, **P3** = polish.

**Site-wide doctrine (already in force).** Persistence by importance (shared `useDraft` hook —
resume, invoice, editors, AI context persist; calculators deliberately don't; password tools zero
persistence on principle). Prefill + "Clear all" + "Load sample" on filling tools. Unit duality where
speeds appear (Mbps / MB/s / Both). Honest privacy copy on every surface.

---

## 1. Live rooms (WebRTC family)

### share · transfer — **ShareDrop** (sharedrop.io), **FilePizza** (file.pizza)
They nail: drag & drop browser-to-browser transfer, device discovery, progress bars, no size limits,
no account, automatic cleanup after transfer.
Ours: direct peer transfer already runs on the room infra with no uploads ✅.
- ⬜ **P2** transfer progress bars per file with byte counts, and a done-state summary
- 🔜 **P3** auto-cleanup messaging after transfer completes

### call · roundtable — **Jitsi Meet** (jitsi.org), **Google Meet**
They nail: no account, unlimited time, screen sharing + presentation controls, live captions, raise
hand, participant management, calendar integration.
Ours: accountless encrypted rooms with call, roundtable, captions, screen share ✅ (all are siblings
on the same session infra).
- ✅ **P1** raise-hand + participant list inside roundtable/call panels — call panel shipped it (hand button, `call:hand` event, raised-hands banner, per-person hand icons); R25 ported the identical contract into the roundtable panel (raise button, hands map, raised line, icons incl. self).
- ⬜ **P3** calendar hand-off (prefill our /calendar-link from a live room)

### screen · co-browse — **Screenleap** (screenleap.com), **Zoom**
They nail: instant share without install, annotate shared content, multiple monitor switch, remote
control, recording.
Ours: screen share + co-browse live ✅.
- ⬜ **P2** simple annotation overlay on shared frames (pen + highlighter, two colors)
- ⬜ **P3** monitor/source picker where the browser exposes multiple displays

### notepad · present · canvas — **Excalidraw** (excalidraw.com), **tldraw** (tldraw.com)
They nail: real-time collaboration with cursors/avatars, infinite canvas zoom/pan, export PNG/SVG/PDF,
hand-drawn aesthetic, keyboard shortcuts, templates, offline autosave.
Ours: live collaborative canvas + notepad + present ✅.
- ✅ **P1** keyboard shortcuts cheat-sheet dialog (canvas + notepad) and Shortcut hint pill — canvas gained E (eraser), 1–6 (colors), [/] (brush size), Ctrl+Z (undo stroke); notepad gained Ctrl+S (save now) + Esc (leave); each panel has a Shortcuts pill opening a cheat-sheet listing exactly what works; destructive clear stays behind its dialog (R25 sweep).
- ⬜ **P2** template gallery on canvas start (blank / grid / swimlane / retro board)
- 🔜 **P2** export PNG/SVG parity on canvas (verify current export paths)

## 2. Device checks

### camera · voice · device-test — **webcamtests.com**, **webcammictest.com**
They nail: instant detection, resolution/FPS display, mic level meters, pass/fail indicators, device
info (manufacturer, model, supported resolutions), Space to start/stop.
Ours: camera/voice/device-test tools exist ✅.
- ✅ **P1** show supported resolutions + actual FPS readout in camera test — measured-FPS readout was already there; R25 added the getCapabilities() readout (width/height/frameRate ranges + common modes marked supported, honest fallback line on Firefox/Safari).
- ✅ **P1** live mic level meter with volume bars in voice test — RMS meter shipped earlier; R25 rebuilt it as a 20-segment VU row (green/amber/red bands, peak-hold block, role=meter) with the numeric readouts kept.
- ⬜ **P2** Space-bar start/stop on all three testers
- ⬜ **P3** device info card (label, manufacturer when exposed by the browser)

### location-share · live-captions — **Web Speech API demos** (addpipe.com demo)
They nail: real-time transcription, language selection, interim vs final results, copy-to-clipboard,
start/pause/stop.
Ours: live captions run on-device via Web Speech ✅; location share is a room panel ✅.
- ✅ **P1** captions: language picker + copy-all button — the 11-locale picker (plus translation target) shipped earlier; R25 added the Copy-transcript button on the feed header (joins lines as displayed, inline Copied feedback, disabled when empty).
- ⬜ **P2** captions: interim-results styling toggle (dimmed interim text)

## 3. Files & documents

### zip · archive · file-tools — **ezyZip** (ezyzip.com)
They nail: fully browser-side, drag & drop, preview contents before extraction, format conversion,
works after first load, clear-all.
Ours: zip / archive / file-tools run on-device ✅ (ezyZip is literally our model).
- ✅ **P1** zip: list contents with sizes before/after, per-entry extract — verified in zip-tool.tsx: entry list with per-file sizes + total on load, per-row Save extracts a single entry (JSZip); testids on the list (R25 audit).
- ✅ **P2** drag-drop zone parity on all three tools (drop anywhere on the card) — root-level dragenter/over/leave with a relatedTarget-aware leave check and a defaultPrevented guard so inner zones are never double-processed; drag-gated overlay "Drop files anywhere on this card" (R26; tts shares the same shape).

### pdf · pdf-text · compress-pdf · images-to-pdf · pdf-to-image — **iLovePDF**, **Smallpdf**
They nail: merge, split by ranges, compress with quality choice, convert to/from images, extract text,
preview before processing, no account.
Ours: all five tools are on-device (pdf.js / pdf-lib) ✅; meta titles + FAQs shipped R18 ✅.
- ✅ **P1** compress-pdf: quality presets (screen / ebook / printer) with size-preview — R25 added the Screen/Ebook/Printer preset row (each sets render scale + JPEG quality together, active-state tracked); the Before/After/Change/Pages result cards already gave the size preview.
- 🔜 **P2** pdf: page thumbnails with reorder + range picker before export
- ✅ **P2** pdf-to-image: per-page or all-pages choice + scale control — Pages range input ("3" or "2-4", bounds-checked against the loaded doc, >100 pages refused) beside the already-there 1×/2×/3× scale select; honest per-page dims estimate line; the audit also fixed a pre-existing stale-closure bug in the select handlers (R26).
- 🔜 **P3** images-to-pdf: drag-to-reorder the image list

### pdf-view · office-view · epub-view — **onlinedocumentviewer.com**, **epub.to/docx-reader**
They nail: zoom + navigation, text search, rotate, print/download, thumbnails panel, dark reading.
Ours: three on-device viewers ✅.
- ✅ **P1** pdf-view: in-document text search + page number jump — verified: runSearch walks every page's text content, per-page hit chips click-to-jump, page input with Enter-to-go bounds-checked (R25 audit).
- ✅ **P2** thumbnail rail on pdf-view — collapsible left rail (strip on mobile), sequential low-res pdf.js renders, first 120 pre-rendered + the current page on demand past the cap, click-to-jump with aria-current, blob URLs revoked on change/unmount (R26).
- ⬜ **P3** dark-mode reading toggle on epub-view

### csv · spreadsheet · resume · duplicate-file-finder — **Motifuse CSV-JSON**, **Reactive Resume**
They nail: delimiter detection, header repair, clean/export, resume templates, dedupe with review.
Ours: csv converter, spreadsheet editor, resume builder (own debounced localStorage autosave ✅ —
the owner's named example), duplicate finder with Web Crypto hashing + fast-hash badges ✅.
- ✅ **P1** csv: delimiter auto-detect + first-row-is-header toggle — the header Switch was already there; R25 added Auto-detect (RFC 4180-aware sniff over the first 5 lines outside quotes, modal per-line winner, ties to comma) with a "Detected: X" hint; manual pick always overrides.
- ⬜ **P2** resume: template/gallery picker (2–3 layout variants) + section reordering
- ✅ **P2** duplicate-file-finder: review-and-keep checklist before any delete suggestion — per-group Remove marks (the last unmarked file disabled so one copy always stays), Keep-first-of-each/Clear marks, real-byte reclaimable summary, removal-list CSV, honest "nothing is deleted automatically — a browser page cannot remove files from your disk" framing (R26).

## 4. Images & media

### image · watermark · svg-convert — **TinyPNG**, **Squoosh** (squoosh.app)
They nail: drag & drop batch, quality sliders with live preview, codec compare side-by-side,
before/after size comparison, format conversions (WebP/AVIF), EXIF removal, custom resize.
Ours: on-device image compress/resize/convert ✅; watermark ✅; svg-convert ✅.
- ✅ **P1** image: before/after size panel (original vs result, % saved) — the Squoosh moment — verified: totals + per-file `before → after (x%)` lines and a `% smaller` header existed end-to-end (R25 audit).
- ✅ **P2** image: side-by-side compare view (drag the divider) — bg-remove's slider pattern ported (overlay clip-path + range input), per-file selector when a batch has more than one output, honest object-contain note under crop/rotate; the object-URL leak (createObjectURL at render time) moved into run() with revocation (R26).
- ✅ **P2** watermark: opacity/position presets grid — the 9 position pills rebuilt as a true 3×3 radiogrid with aria labels, opacity presets 25/50/75/100% (aria-pressed) feeding the same compositing state; the numeric opacity input stays (R26).

### bg-remove · upscaler — **remove.bg**, **backgroundremove.io**
They nail: AI edge detection, transparent PNG, background replacement, before/after comparison, no
account for single images.
Ours: bg-remove runs an on-device model ✅ (honest "AI on this device" badge); upscaler ✅.
- ✅ **P1** before/after slider comparison view on bg-remove result — verified: the compare slider overlays the cutout on the original over a checkerboard with a draggable range divider, labeled honestly (R25 audit).
- ✅ **P2** bg-remove: solid-color background replacement swatches (white/red/custom) — transparent (checkerboard, default) / white / black / red + a custom color input; canvas composite preview + download named <base>-on-<hex>.png; the transparent-PNG download stays untouched (R26).
- ✅ **P2** upscaler: scale choice (2x/4x) with size preview — audited already-shipped (2×–4× + exact-width, live "→ output W×H", dims+bytes captions, 80 MP guard); surfaced the interpolation caveat ("resampling, not detail synthesis") (R26).

### gif · frame-grab · meme · video-studio — **Ezgif** (ezgif.com), **Canva GIF**
They nail: video→GIF trim controls, frame extraction/rearrangement, speed adjustment, text overlays,
optimization, reverse/loop.
Ours: gif maker, frame grab, meme maker, video studio — all on-device (ffmpeg.wasm / canvas) ✅.
- ✅ **P1** gif: start/end trim + speed control — Start/Length trim inputs were already there (end derived, clamped); R25 added the Speed select (0.25–4×) scaling the frame delay, with an honest output-duration hint and a GIF delay-floor caveat.
- ✅ **P2** gif: output size optimizer (fps/scale presets with predicted size) — Smaller/Balanced/Sharpest presets (scale+fps, scale+skip) in both panels; the size estimate only extrapolates from a real encode (last run's bytes-per-frame × area ratio × frames) and says "encode once to see the size estimate" until one exists (R26).
- ✅ **P2** frame-grab: filmstrip with click-to-download per frame — audited already-shipped (thumbnail grid with timestamp + per-frame PNG + ZIP + Clear); surfaced the silent 120-frame tray cap (R26).

### audio · sound-tools · recorder — **123apps**, **mp3cut.net**
They nail: precise timeline trimming, fade in/out, volume/speed, format conversion, voice recording,
ringtone presets, download formats.
Ours: audio editor, sound tools, recorder on-device ✅.
- ✅ **P1** audio: fade-in/fade-out controls — audit passed, they shipped earlier: equal-power fades applied to the render output (R23 sweep audit).
- ⬜ **P2** audio: speed/pitch slider + waveform-driven selection loop
- 🔜 **P2** recorder: input level meter + pause/resume

### tts — **Luvvoice**, **NaturalReader**
They nail: many voices/languages, speed & pitch, MP3/WAV download, text highlighting while speaking,
pause/resume, document upload.
Ours: tts on-device via speechSynthesis ✅.
- ✅ **P1** sentence highlighting during playback — per-sentence utterance queue, live highlight + 'Sentence X of N', click-a-sentence to start there (R23 sweep).
- ✅ **P1** pause/resume + voice quick-switch — verified: Pause/Resume toggle on the synth, per-utterance voice from the picker, and click-a-sentence restarts the queue in the new voice (R25 audit).
- ✅ **P2** document/text-file drop-in as input — .txt/.md via button + drop-anywhere, 200 KB cap with "paste the section you need instead", non-text honestly refused toward chat-with-pdf/pdf-text, a replace-confirm that stops stale playback, loaded filename + word count line (R26).

### ocr-studio — **OnlineOCR.net**, **Adobe Scan**
They nail: multi-language recognition, editable output, image enhancement, batch, export formats.
Ours: 8 languages, scanned-PDF rendering, editable output ✅ (R17).
- ✅ **P2** preprocessing toggle (grayscale/contrast boost) for low-quality scans — Grayscale / Contrast ×1.45 / Binarize-140 switches as a CPU ImageData pass (no ctx.filter — identical across browsers) feeding both the image and rendered-PDF branches, preview with honest "off by default — helps faint scans, can hurt clean ones" copy (R26).
- 🔜 **P3** confidence coloring on low-certainty words (where the engine exposes it)

## 5. Security

### password · password-strength — **Bitwarden checker**, **zxcvbn**
They nail: entropy display, time-to-crack at multiple attacker speeds, pattern findings, improvement
suggestions, generator next door.
Ours: pool entropy + honest penalties (dictionary/reversed/de-leeted/keyboard walks/repeats/
sequences/years), findings ranked by cost, throttled + offline-GPU crack times, zero network ✅ (R19),
generator sibling tool ✅, zero persistence on principle ✅.
- ✅ **P1** cross-link: "Generate a stronger one" pill on findings → opens /password with a generated suggestion (state stays on-device) — R25 built both ends: the pill (16-char mixed-class generation) stashes the value in sessionStorage and openApp('password'); the generator shows a dismissible "Suggested by the strength checker" card with Copy + Use-it, and clears the key.
- ✅ **P2** breach-style "never reuse" advisory panel (static copy, no network claims) — amber card with the one-leak-reuse failure mode, manager/passphrase/2FA advice, and the explicit honest line "never queries breach databases … cannot tell you whether a password has already appeared in a leak"; session-scoped dismiss (R26).

### hash · hash-file-batch · encrypt · meta-scrub — **emn178/online-tools**
They nail: many algorithms, real-time hash-as-you-type, file + text inputs, hex/base64 outputs, salt,
copy buttons.
Ours: text/file/batch hashing (256 MB fast-hash caps, 5,000-file cap), AES encrypt, meta scrub ✅.
- ✅ **P1** hash: live hash while typing (no submit click) — emn178's core feel — verified: computeAll fires per keystroke on the text input, placeholder even says so (R25 audit).
- ✅ **P2** hash: algorithm multi-select to compare digests side-by-side — toggle chips per algorithm with byte sizes (aria-pressed), digest rows "<ALGO> N-byte digest" with per-row copy; all four still computed so the verify box is untouched; selection resets on clear/source switch (R26).
- ✅ **P2** encrypt: salt/IV visibility toggle + copy-everything block — Container-details panel after an encrypt (algorithm, KDF params, 16-byte salt / 12-byte IV hex masked until "Show salt / IV"), Copy-everything as honest label:value lines that mark files-mode ciphertext as living in the downloaded .enc (R26).

## 6. Web & developer

### json · beautify — **JSONFormatter.org**, **JSONLint**
They nail: one-click format, error highlighting with line numbers, collapsible tree, minify, copy
formatted/compact, search within JSON.
Ours: json formatter/validator ✅, beautify (js/css/html) ✅.
- ✅ **P1** json: collapsible tree view — Text/Tree toggle, per-node collapse with `{…} N keys` summaries, expand/collapse all, 3000-node depth guard; Text view error highlight untouched (R23 sweep).
- ✅ **P2** json: search/filter inside the tree — case-insensitive substring over keys AND string values, matches highlighted and ancestors pinned open, "N matches" aria-live with a no-result state; derived-only (never mutates the expand set) so clearing restores the exact prior tree (R26).

### jwt · cron · uuid · fake-data — **jwt.io**, **crontab.guru**
They nail: color-coded token breakdown (header/payload/signature), plain-English cron explanation,
next-runs preview, UUID multi-format, one-click regenerate.
Ours: jwt decode, cron studio with plain-English reading + next-runs grid ✅, uuid, fake-data ✅.
- ✅ shipped: cron plain-English reading + next-runs grid with a hand-written parser —
  crontab.guru's signature control, already ours (verified in cron-tool.tsx)
- ✅ **P1** jwt: color-coded header/payload/signature segments (verify the palette is distinct) — verified: proportional color strip (emerald/amber/stone, dark variants) + a per-segment legend with char counts (R25 audit).
- ✅ **P2** uuid: bulk generate N + all common formats (upper/no-dashes) — audited already-shipped: count select up to 500, Uppercase + No-hyphens switches applied to every ID, per-row copy + Copy-all, crypto.getRandomValues note (R26).

### css-tools · px-rem · favicon — **RealFaviconGenerator**, **favicon.io**
They nail: all favicon sizes at once, cross-device preview, ready HTML snippet, direct zip download.
Ours: css toolkit, px-rem converter, favicon generator ✅.
- ✅ **P1** favicon: multi-size preview strip (16/32/48/64) next to the generated icons — verified: 9 sizes (16→512) render at true pixel size; R25 capped the ≥96 previews inside their chips so the big ones stop spilling.
- ✅ **P2** favicon: one-zip download of the full icon set — the pack existed but shipped an html-snippet referencing a manifest it did not contain: manifest.webmanifest added, Packing… state, honest contents line ("nothing uploads") (R26).
- 🔜 **P3** px-rem: base-size presets (14/16/18) + live conversion table

### meta-tags · og-preview — **OpenGraph.xyz**, **MetaTags.io**
They nail: real-time preview on multiple platforms, generator + editor, URL validation.
Ours: meta-tags generator + og-preview with the honest server-assisted fetch ✅ (R19 disclosure).
- 🔜 **P2** og-preview: multi-platform toggle (Google / X / Facebook / LinkedIn card sizes)

### regex — **regex101**, **RegExr**
They nail: live match highlighting, step-by-step explanation, quick-reference sidebar, substitution
preview, code generation, save/share permalink.
Ours: regex tester with live match highlighting + flags + samples ✅ (R21 prefill).
- ✅ shipped: match highlighting inside the test string (regex101's core visual — verified)
- ✅ **P1** plain-English token breakdown — local lexer renders the pattern as clickable chips with captions under each (regex101's column, rebuilt locally); live on typing, tokenizes even invalid patterns (R23 sweep).
- ✅ **P2** substitution (replace) preview + shareable permalink via URL hash — the replace preview audited already-shipped ($1/$<name>/String.replace semantics); Share link added as #r= (base64url UTF-8, applied on load then stripped, invalid payloads ignored non-breakingly); required killing the shell's hash-wipe (see the share-state pattern note below) (R26).

### color · color-palette-extractor — **Coolors** (coolors.co), **Adobe Color**
They nail: spacebar-generate, lock swatches, harmony rules, contrast/accessibility check, export
CSS/JSON, HEX/RGB/HSL conversion, share via link.
Ours: color tool ✅; palette extractor with median-cut over real pixels, dominance share, WCAG text
color, CSS/JSON export ✅ (R19).
- ✅ **P1** color: spacebar/click-to-generate + per-swatch lock — generative 5-swatch palette added beside the converter; Space regenerates unlocked swatches (input-safe, dialog-safe), click copies, lock keeps (R23 sweep).
- ✅ **P2** palette-extractor: palette share-link (URL hash of swatches) — #pal= comma-hex list kept as the shareable state (the Coolors model), read-only Shared-palette view with hex click-to-copy + CSS/JSON exports (dominance % honestly omitted, not invented), "Extract from my own image" exit, Copy share link (R26).
- ✅ **P2** color: harmony-rule presets (complementary/analogous/triadic) — audited already-shipped: real HSL math (±180/±30/±120 keeping S/L, 0–360 wrap) rendered as "Palettes from this color — real HSL math" rows (R26).

### api-tester · sql-playground — **Bruno**, **DB Fiddle** (dbfiddle.dev)
They nail: request building with environments, history, schema visualization, multi-engine SQL.
Ours: api-tester with CORS truth banner ✅ (R17), sql-playground on sql.js WASM ✅ (R17), both
persist drafts ✅ (R21).
- 🔜 **P2** api-tester: request history list (last 10, on-device)
- ⬜ **P3** sql-playground: schema tree of the loaded tables

### webhook-inspector — **Webhook.site**, **Hookdeck**
They nail: instant unique URL, headers+body inspection, replay, request history/filtering, custom
response configuration.
Ours: unique gateway-form URL, live inbox, expandable requests, replay with header stripping, cURL
copy, late-joiner history replay ✅ (R19).
- ✅ **P1** custom response editor (status code + JSON body the inspector answers with) — webhook.site's most-used control; R25 shipped it end-to-end: the panel's editor (enable switch, status/content-type selects, JSON-validated body) persists as a `webhook:config` room event; the relay validates it, stores it on the room (snapshot-restore included) and /api/hook/:code answers senders with the configured status + body (204 bodyless handled), plus a live "Send a test GET" round-trip in the panel.
- ⬜ **P2** filter/search inside captured history

### html-css-playground — **CodePen**, **JSFiddle**, **html.onlineviewer.net**
They nail: real-time preview, three panes, console, external library integration, templates, embed,
save/share snippets; html.onlineviewer: open a single .html file, import.
Ours: three editors + sandboxed srcdoc preview (allow-scripts only) + console bridge via postMessage
+ js-beautify + .html download + sample + Ctrl/Cmd+Enter ✅ (R19); single-file mode + Import .html
(button + drag-drop with style/script splitting) + fullscreen preview with honest exit toggle ✅
(R21 — the owner's named use cases); draft persistence with PERSIST-MARKER verified ✅ (R21).
- ✅ **P1** share-via-URL — 'Share link' encodes mode + all panes (or the single file) as base64url UTF-8 into `#p=…`; pasted links win over the stored draft and the hash is stripped after applying; nothing touches a server (R23 sweep).
  "this pen is yours" moment without accounts)
- ⬜ **P2** quick-add CDN library menu (jQuery/Tailwind/lodash insert a ready script tag)
- 🔜 **P2** console: copy-all + clear button

### markdown — **StackEdit** (stackedit.io), **Dillinger** (dillinger.io)
They nail: real-time rendering, syntax toolbar, keyboard shortcuts, export to multiple formats,
publishing/sync (out of scope for us — privacy-first), math support, version history.
Ours: split editor + live render, draft persistence with a live Draft-saved indicator ✅ (R21).
- ✅ **P1** syntax toolbar — 8 controls (bold/italic/heading/link/code/quote/bullet/numbered) wired to the editor's live selection, line-prefix semantics for block syntax, focus stays in the editor (R23 sweep).
- ✅ **P2** export .md and standalone .html file (print-to-PDF already the print loop) — audited already-shipped (Blob .md download + a self-contained standalone HTML template, minimal styling by design); testids added (R26).
- ⬜ **P3** reading-time + word count in the status bar

## 7. Text & writing

### text · diff · word-frequency — **Diffchecker**
They nail: side-by-side + unified modes, char-level compare, case/whitespace options, share links.
Ours: text toolkit, diff, word-frequency ✅.
- ✅ **P1** diff: side-by-side vs unified toggle + ignore-whitespace/case options — verified: Side-by-side/Inline tabs plus Ignore whitespace (collapse runs), Ignore case, and a bonus Ignore blank lines switch (R25 audit).
- ✅ **P2** word-frequency: stopword toggle + CSV export — the built-in list grew 83→172 words (contraction stems + clitic fragments so don't-type tokens stay hidden), the count line reports hidden occurrences, Export CSV = word,count,share with RFC-4180 quoting + BOM (exports exactly the top-20 the table shows, and says so) (R26).
- 🔜 **P3** text: reading-time estimate (wordcounter.net's favorite stat)

### lorem · morse · font-changer · emoji · cipher — **LingoJam suite**
They nail: instant copy, audio playback for morse, many font styles, real-time preview.
Ours: all five ✅ with samples + Clear all (R21 sweep).
- ✅ shipped: morse audio playback on a WebAudio oscillator with standard dot/dash timing
- ✅ **P2** font-changer: live "paste it anywhere" preview strip — a fixed sample sentence rendered in each generated style (13 rows), per-row copy with keys that cannot collide with the main rows, honest note that styles without digit mappings leave "123" untouched (R26).
- 🔜 **P3** lorem: modes (paragraphs/words/bytes) + start-with-lorem toggle

### citation-generator · flashcards · quiz-generator — **MyBib**, **Quizlet**
They nail: auto citation in many styles, bibliography accumulation, learn mode, flip cards, shuffle.
Ours: APA/MLA/Chicago/IEEE ✅ (R17), AI flashcards + Anki CSV ✅, in-page quiz take/score + CSV key ✅,
all persist drafts ✅ (R21).
- ✅ **P1** citation: bibliography accumulation exists — verify copy-all + export-all across entries — verified: ordered bibliography (IEEE numbering, others alphabetical), Copy all, and .txt export-all of every entry (R25 audit).
- ⬜ **P2** flashcards: flip animation + shuffle + "known/again" sorting
- 🔜 **P2** quiz-generator: print-friendly answer key layout

### chat-with-pdf · doc-summarizer · meeting-notes · email-assistant · ai-translator · grammar-studio · payment-reminder — **ChatPDF**, **Grammarly summarizer**, **DeepL**
They nail: chat with documents, instant summaries, tone/format-preserving translation, writing
suggestions without sign-up.
Ours: the nine-tool AI suite on the owner's gateway with layered rate limiting ✅ (R17/p2/p3),
serverAssisted honesty ✅ (R20), input+last-answer persistence ✅ (R21), AI tab + Sparkles badges ✅
(R21), payment-reminder with live overdue days + tones ✅ (R17).
- ✅ **P1** chat-with-pdf: suggested-question chips after load (ChatPDF's onboarding) — R25 added four starter chips (summarize/key points/dates and numbers/sections) shown while the transcript is empty, each asking the loaded doc directly.
- 🔜 **P2** doc-summarizer: length choices (short/medium/long)
- ⬜ **P3** ai-translator: format-preservation note + swap-language button

## 8. Calculators

### calculator · percentage · date-calculator · stats · number-to-words · grade — **calculator.net**
They nail: depth per calculator, related-calculator cross-links, formula references, history tape.
Ours: six calculators with worked samples + Clear all ✅ (R21 sweep); deliberately unpersisted by
doctrine (owner-approved) ✅.
- ✅ **P1** calculator: session history tape above the keypad — `expr = result` rows, click inserts the result, Clear tape, 60-entry cap; deliberately ephemeral per the persistence doctrine (R23 sweep).
  doctrine) + clear-tape button
- ✅ **P2** each calculator footer: "Related tools" cross-link row (calculator.net's SEO glue) — audited already-shipped at the platform level: every instant page carries the RelatedBox pair ("Similar tools — more in <theme>" + "Similar reads"), real anchors with self-contained context lines (R26).
- 🔜 **P3** formula explainer collapsible under each result

### loan · fuel-cost · salary · profit-loss-calculator · time-card — **emicalculator.net**, **calculator.net amortization**
They nail: interactive sliders, amortization schedule, payment breakdown donut, prepayment impact,
export.
Ours: loan ✅, fuel-cost ✅, salary ✅, P&L with printable statement ✅ (R17), time-card ✅ — all
sampled + Clear all ✅ (R21).
- ✅ shipped: loan amortization schedule + prepayment/lump-sum impact (both verified in code)
- ✅ **P1** loan: principal-vs-interest split bar — stacked primary/destructive bar above the schedule with legend, percentages summing to 100, aria-label; agrees with the summary stats it sits beside (R23 sweep).
- 🔜 **P2** salary: monthly/annual toggle if not present

### bmi · due-date · sleep · pace · one-rep-max — **calculator.net fitness**, **pregnancy calculators**
They nail: milestones timeline, unit toggles, pacing tables.
Ours: five health calculators ✅ sampled + Clear all ✅ (R21); BMI was an R21 verification golden path.
- ✅ **P1** bmi: metric/imperial toggle (verify) + healthy-range band on the result — verified: unit toggle with ft/in/lb imperial fields, WHO band label, healthy weight range for the measured height, and distance-from-band stat (R25 audit).
- ⬜ **P2** due-date: pregnancy week milestones list
- 🔜 **P2** pace: race split table (5k/10k/half/marathon)

### fraction · quadratic · math-solver — **Mathway**, **Photomath**
They nail: step-by-step explanations, practice feel.
Ours: fraction ✅, quadratic ✅, math-solver with Steps vs Quick on the gateway ✅ (R17).
- ✅ **P1** fraction: visual pie/bar representation of the result — R25 added the pie visual: n of d wedges filled, improper fractions as whole pies + remainder (capped at 6 with an honest "+ N more"), >24 denominators fall back to one exact wedge, negatives show the sign as a label; aria-label describes it.
- 🔜 **P2** quadratic: discriminant explanation + vertex form alongside roots

## 9. Converters

### encode · convert-units · binary · json-to-ts — **unitconverters.net**, **freeformatter**
They nail: category grids, live two-way conversion, common presets, interface generation from JSON.
Ours: encode (base64 family) ✅, convert-units ✅, binary ✅, json-to-ts ✅ — all sampled + Clear all ✅
(R21).
- ✅ **P1** convert-units: most-used categories pinned on top + two-way live fields — two-way conversion (either side editable + swap) was already there; R25 added the pinned Popular row (length/temperature/mass/volume/data/speed) above the full list.
- ✅ **P2** binary: bit-grouping display toggle (4/8 bits) — nibbles/bytes/none regrouped from the right, display-only (raw state stays canonical byte groups), None = bytes back-to-back with an honest "to re-parse, keep the groups separated" hint (R26).
- 🔜 **P3** json-to-ts: interface vs type toggle + optional-fields switch

## 10. Speed test

### speed-test — **Cloudflare Speed Test** (speed.cloudflare.com), **Ookla**
They nail: down/up, ping/latency detail, **Mbps AND MB/s conversion**, result history, capacity
guidance.
Ours: Mbps / MB/s / Both persisted control that works mid-run, GB/s scaling, stacked result lines,
capacity rows ("needs 3 Mbps ≈ 0.4 MB/s down"), ETA lines, "1 MB/s = 8 Mbps" hint ✅ (R21 — the
owner's years-long dream, shipped).
- ⬜ **P2** local run history (last 5, on-device, with a clear button + honest PrivacyStrip line)
- 🔜 **P3** shareable summary text (copy-paste result block)

## 11. Everyday

### timer · picker · timezone · typing-test — **Pomofocus**, **monkeytype**, **timeanddate**
They nail: work/break cycles, task estimation, presets, keyboard-first restart, multi-city timezone
compare.
Ours: timer ✅, picker ✅, timezone ✅, typing-test ✅ (R21 samples).
- ✅ **P1** timer: surface the existing work/break cycles as presets (25/5, 50/10) with phase auto-switch — verified: Pomodoro mode with work/short/long phases, configurable durations and rounds-before-long, automatic phase switching with beeps; Tabata auto-cycles prep→work→rest (R25 audit).
- ⬜ **P2** timezone: multi-city comparison rows with a shared "now" line
- 🔜 **P2** typing-test: instant restart key (Tab/Enter) + WPM/accuracy summary card

### todo · study-planner — **Todoist**, **MyStudyPlanner**
They nail: priorities, due dates, progress views, spaced-repetition scheduling.
Ours: todo ✅, study-planner with weighted front-loaded scheduling + spaced revision passes ✅ (R17).
- ✅ **P1** todo: priority flags + sort-by-priority — R25 added the priority field (high/normal/low with old-list migration), a per-task Flag cycle button, and a Sort-by-priority switch (high→normal→low, createdAt tiebreak, display-order only so manual reorder stays honest).
- ⬜ **P2** study-planner: per-subject progress ring

## 12. Business

### mini-crm · expense-tracker · inventory-manager — **HubSpot CRM**, **Splitwise**
They nail: pipeline stages, deal totals, shared expenses with settle-up, low-stock alerts.
Ours: five-stage pipeline with open/won totals + CSV ✅, 12-category expenses with budget line +
month tabs + CSV ✅, inventory with stock in/out + low-stock + stock value ✅ (all R17 p2/p3).
- ⬜ **P2** expense-tracker: settle-up summary for shared costs (Splitwise's hook)
- 🔜 **P2** mini-crm: drag-between-stages (verify current move control)

### appointment-scheduler — **Calendly**, **HubSpot Meetings**
They nail: event durations, buffer time, timezone detection, embeddable widgets, reminders.
Ours: slot grids per service duration + Google Cal links + per-booking and whole-agenda .ics ✅
(R17 p2).
- ✅ **P1** buffer-minutes setting between slots (Calendly's most-missed control) — R25 shipped it: a persisted Buffer input beside working hours; the grid spaces slots at duration + buffer (the last event may still end at closing), and every booking blocks its padded range [start − buffer, start + duration + buffer) — which also stops a longer event from silently double-booking shorter slots.
- 🔜 **P2** explicit timezone selector with auto-detected default

### invoice · quotation · proposal-builder · signature — **invoice-generator.com**, **Canva**
They nail: templates/branding, tax, PDF export, email delivery.
Ours: invoice print loop ✅, quotation with discount-then-tax + GST + amount-in-words ✅ (R17 p2),
proposal with acceptance block ✅, signature pad ✅; invoice persists draft ✅ (R21).
- ⬜ **P2** invoice: currency + tax-label flexibility beyond GST (verify current options)
- 🔜 **P3** invoice: logo upload placed on the sheet (on-device only)

## 13. Charts, diagrams & codes

### chart-maker · mind-map · flowchart-maker — **Mermaid Live**, **draw.io**
They nail: text-to-diagram, PNG/SVG/PDF export, templates, keyboard shortcuts.
Ours: chart-maker (persisted ✅ R21), mind map with outline→tree, drag, 24-step undo, SVG/2x-PNG ✅,
flowchart with real shapes, connect mode, tidy layers, undo ✅ (R17 p3).
- ⬜ **P2** chart-maker: template gallery (bar/line/pie starters beyond the default sample)
- 🔜 **P3** flowchart: double-click-to-edit labels (verify)

### qr · barcode · vcard · calendar-link — **qr-code-generator.com**, **ProQR**
They nail: many QR payload types (wifi/vcard/event), custom colors, SVG+PNG downloads, calendar QR.
Ours: qr ✅, barcode ✅, vCard ✅ (persists ✅ R21), calendar-link ✅ (persists ✅ R21).
- ✅ **P1** qr: payload-type grid (URL/wifi/vCard/email/phone) — verified: the type tablist already covered link/text/wifi/vCard/upi; R25 added standalone Email (mailto: with optional subject) and Phone (tel:) kinds with validated payloads.
- ⬜ **P2** qr: custom foreground color + SVG download toggle
- ⬜ **P3** cross-links: calendar-link ⇄ qr (render the event as a QR in one click)

---

## Priority sweep order (cross-bucket, next sessions)

1. ✅ **P1 visualizers** — regex token explainer; json collapsible tree; calculator history tape;
   loan principal-vs-interest split bar. (R23/R24)
2. ✅ **P1 delight controls** — tts sentence highlighting; audio fade in/out (audit-passed);
   color spacebar-generate + lock. (R23/R24)
3. ✅ **P1 audits** — image before/after panel; json go-to-error; jwt color coding; timer pomodoro
   presets; viewers search; zip contents preview; compress-pdf presets; gif trim; and the R25
   audit sweep that verified the rest with code evidence, building what was genuinely missing
   (camera capabilities, mic VU segments, captions copy-all, csv auto-detect, gif speed,
   roundtable raise-hand, canvas/notepad shortcuts, password stronger-pill handoff,
   chat-with-pdf chips, fraction visual, convert-units popular row, todo priority, qr email/phone,
   favicon chip cap). Every P1 line in this map is now ✅.
4. ✅ **P1 builder controls** — markdown toolbar; playground share-via-URL (R23); citation
   bibliography export-all (verified R25); appointment buffer (R25); webhook custom response
   with the relay-side field (R25).
5. **P2 polish wave** — tranche 1 done (R26): 26 lines closed (20 built, 6 audit-passed with file:line evidence) across security/dev-utils, files/docs, images/media and text/web — plus the platform hash-wipe fix the share-state pattern below needed. Tranche 2 next: the live-room items (transfer progress, screen annotation, canvas templates/export), device Space-bar + captions interim toggle, pdf thumbnails-with-reorder, resume templates, audio speed/pitch, recorder meter, og-preview platforms, api-tester history, webhook history filter, playground CDN menu + console copy-all, flashcards learn-mode, quiz print key, doc-summarizer lengths, salary toggle, due-date milestones, pace splits, quadratic discriminant, speed-test history, timezone multi-city, typing-test restart, study-planner ring, expense settle-up, mini-crm drag, appointment timezone, invoice currency, chart-maker templates, qr colors.
6. **P3** — the long tail, folded into routine touch-ups.

## Cross-cutting patterns the frontiers all share (site-wide sweep targets)

- **Keyboard shortcuts** — Excalidraw/CodePen/monkeytype/webcamtests: Space to start, Ctrl+Enter to
  run, Esc to exit. Sweep: every tool with a primary action gets one documented shortcut + a
  shortcuts hint where more than one exists.
- **Share-state links** — regex101/coolors/diffchecker permalinks: encode small tool state in the
  URL hash so results are shareable without a backend. Candidates: regex, color, palette-extractor,
  playground, diff, qr. R26 fix: the app shell's hydration URL-sync replaceState'd a hash-less URL on every mount, wiping #r=/#pal=/#p= on any direct load (embeds were immune — no shell; the R24 playground round-trip had been verified through a path that dodged the wipe). The sync now skips when path+search are unchanged and re-attaches the live hash when the URL truly changes.
- **Before/after or result panels** — Squoosh/bg-remove/iLovePDF: always show what changed (size,
  quality, visual). Candidates: image, bg-remove, compress-pdf, gif.
- **Templates & presets** — Excalidraw/canvas, mermaid.live, Canva: starters beat blank pages.
  Candidates: canvas rooms, chart-maker, flowchart, resume, mind-map.
- **History & undo** — calculator.net tape, draw.io undo: session histories, undo depth. Ours has
  undo on mind-map/flowchart ✅; add tapes where input is iterative.
- **Zero-friction onboarding** — ChatPDF suggested questions, crontab.guru examples inline: the
  prefill doctrine already covers this ✅ (R21, 43 tools swept); keep it mandatory for every new tool.

*Evidence for every claim above lives in `docs/frontier-research-evidence.md`. Regenerate with
`bun scripts/frontier-research.ts`.*
