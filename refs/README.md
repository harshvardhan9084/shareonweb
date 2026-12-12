# Reference captures

This folder holds screenshots of best-in-class services that ShareOnWeb adopts from.
The rule is the owner's: never copy a product whole — adopt the best UX and the strongest
features, then iterate in our own direction (on-device-first, nothing uploads, honest limits).

## How to drop captures here

- One folder per reference site: `refs/<site-slug>/` — e.g. `refs/ilovepdf/`, `refs/ezgif/`.
- Ordered, descriptive file names: `01-home.png`, `02-merge-flow.png`, `03-compress-options.png`.
  Mobile screens are welcome and wanted: `04-home-mobile.png`.
- PNG or JPG, any resolution — readable beats pretty.
- Upload via GitHub web UI (Add file → Upload files into the right folder) or push to main,
  then tell the agent the captures are in. It pulls the repo and reads every image directly.

## The most prior inspirer

| # | Site | Our tool(s) | What to capture |
|---|------|-------------|-----------------|
| 0 | **onecompiler.com** | sql-playground, html-css-playground — and the model for a future multi-language code runner | home language grid; one compile run (editor + stdin + output panes); language picker; editor settings; terminal/output view. This one leads the queue: capture it first. |

## Priority 1 — capture these first

The twenty references the biggest ShareOnWeb families should learn from.

| # | Site | Our tool(s) | What to capture |
|---|------|-------------|-----------------|
| 1 | ilovepdf.com | pdf, images-to-pdf, pdf-to-image, compress-pdf | home tool grid; merge flow; compress options screen; JPG-to-PDF options |
| 2 | squoosh.app | images | editor with compressor pane — quality slider, side-by-side compare |
| 3 | ezgif.com | gif, gif-loop, frame-grab, video family | video-to-gif form; crop/resize options; frame extractor |
| 4 | remove.bg | bg-remove | home; result screen with download / compare options |
| 5 | mp3cut.net | audio, ringtone-trimmer | cut screen — fade in/out, presets, ringtone mode |
| 6 | photopea.com | images (pro layer) | open screen; Image → Adjustments menu |
| 7 | regex101.com | regex, capture-groups | editor with match explainer + substitution tab |
| 8 | jwt.io | jwt | debugger with encoded/decoded panes and color mapping |
| 9 | wordcounter.net | char-counter | result sidebar — keyword density, reading time, positions |
| 10 | hemingwayapp.com | readability | editor with grade highlights |
| 11 | stackedit.io | markdown | split-pane editor with toolbar + outline |
| 12 | monkeytype.com | typing-test | main test screen; results screen |
| 13 | qrcode-monkey.com | qr | design/customization screen |
| 14 | cryptii.com | cipher | brick picker + dual encode/decode panes |
| 15 | calculator.net | loan, bmi, percentage, date-calculator, time-card | home grid; loan calculator; date duration |
| 16 | timeanddate.com | timezone, calendar-link | world clock; duration calculator |
| 17 | hoppscotch.io | api-tester | request pane; response viewer |
| 18 | codepen.io | html-css-playground | editor layout; console/result views |
| 19 | draw.io (diagrams.net) | flowchart-maker | shape palette; editor canvas |
| 20 | convertcsv.com | json-to-csv, csv-to-json, delimiter-swap | home tool list; one converter screen |

## Priority 2 — capture when convenient

| # | Site | Our tool(s) | What to capture |
|---|------|-------------|-----------------|
| 21 | jsonformatter.org | json, xml-format, yaml-format, toml-format | formatter with tree/error view |
| 22 | diffchecker.com | diff, json-diff | side-by-side diff view |
| 23 | mockaroo.com | fake-data, relational-data | schema builder; live preview |
| 24 | ttsmp3.com | tts-export | voice picker + demo player |
| 25 | speechnotes.co | voice-notes | dictation screen with voice commands |
| 26 | voicechanger.io | voice-changer | effects list; upload flow |
| 27 | audioalter.com | audio-normalizer, spectrogram | tool grid; normalize screen |
| 28 | exif.tools | exif-studio | result grid with GPS map |
| 29 | birme.net | batch-resize | batch editor with aspect presets |
| 30 | coolors.co | color-palette-extractor, color | generator; extract-from-image |
| 31 | ezyzip.com | zip, archive | open/extract flow; create flow |
| 32 | epochconverter.com | epoch | main converter; batch list |
| 33 | unitconverters.net | convert-units | category picker; one converter |
| 34 | pxtorem.com | px-rem | conversion table view |
| 35 | hexed.it | hex-view | editor with data inspector |
| 36 | fontdrop.info | font-view | font info panels |
| 37 | svgviewer.dev | svg-view | optimize + code panes |
| 38 | stegonline.georgeom.net | steganography | embed/extract flow |
| 39 | 2fa.live | totp | token list with countdown |
| 40 | passwordmeter.com | password-strength | meter + suggestions |
| 41 | 1password.com/password-generator | password | generator options |
| 42 | deepl.com | ai-translator | translator panes; glossary |
| 43 | morsecode.world | morse | translator; audio player |
| 44 | lipsum.com | lorem | generator form |
| 45 | transform.tools | json-to-ts | transform picker + output |
| 46 | crontab.guru | cron | explain UI |
| 47 | metatags.io | meta-tags, og-preview | editor + preview cards |
| 48 | invoice-generator.com | invoice, quotation | live form; print view |
| 49 | flowcv.com | resume | builder; template picker |
| 50 | quizlet.com | flashcards, quiz-generator | card set; learn mode |
| 51 | excalidraw.com | mind-map, whiteboard-capture | canvas + toolbar |
| 52 | quickchart.io | chart-maker | chart builder |
| 53 | barcode-generator.org | barcode, datamatrix, aztec, gtin-check | format picker; options |
| 54 | onlineocr.net | ocr-studio | upload + settings + result |
| 55 | bigjpg.com | upscaler | options dialog |
| 56 | imgflip.com/memegenerator | meme | template grid; caption editor |
| 57 | tinypng.com | images (compress mode) | result screen with savings bar |
| 58 | sqlformat.org | sql-format | options + output |
| 59 | sqliteonline.com | sql-playground | schema + query panes |
| 60 | gps-coordinates.net | coords | map picker |
| 61 | urlencoder.org | url-encode | dual panes |
| 62 | uuidgenerator.net | uuid | bulk generator |
| 63 | fast.com | speed-test | measuring; result screen |
| 64 | tableconvert.com | markdown-table | grid + output panes |

## The nine new targets (Q7 candidates)

| # | Site | Planned ShareOnWeb build | Compute |
|---|------|--------------------------|---------|
| 1 | zpeed.in | GPS speedometer — live speed, max/avg, distance, speed graph | on-device (Geolocation API) |
| 2 | tinyurl.com | URL shortener + QR | gateway-backed with honest TTL + disclosure; link-builder mode stays on-device |
| 3 | beatsync.gg | listen-together room — synced playback with drift correction | on-device audio + existing relay rooms |
| 4 | savefrom.net | direct media downloader (paste a direct file URL, download it) | gateway fetch; we do not scrape platforms |
| 5 | mydevice.info | device-test upgrade — deeper probe panel (GPU, codecs, sensors, network) | on-device |
| 6 | wordcounter.net | char-counter upgrade — density, times, sentence distribution | on-device |
| 7 | stackedit.io | markdown upgrade — split editor, scroll sync, outline | on-device |
| 8 | sketchpad.app | drawing tool — pointer/pressure, shapes, layers-lite, PNG export | on-device |
| 9 | ipinfo.io | IP lookup — your IP from the server + details via public API | gateway with provider disclosure |

## Standing owner directives (2026-12, R29 run)

These are permanent rules from the owner — honor them on every future run:

- **Future blogs**: when blog writing resumes, posts must carry many internal
  links — each post connects to existing content, tool pages, categories and
  everything else relevant on the site. Interlinked posts look right and
  spread authority; lonely posts do not ship.
- **Repeat Rank promotion**: link https://repeatrank.com (the owner's AKTU
  PYQ ranker with an AI teacher; domain being purchased, workers.dev preview
  at repeatrank.harshvardhan5025.workers.dev) in every natural place —
  footer identity row, about, press kit, /links, JSON-LD sameAs — alongside
  the GitHub profile (github.com/harshvardhan9084).
- **Voice law, absolute**: the site always speaks as Harsh Vardhan
  (first person, "I built this") to the visitor ("you"). Never write as an
  AI addressing the owner, and never a detached narrator pointing at "the
  builder".
- **No internal slugs in copy**: tool slugs and variant ids (drop, beam,
  walkie-talkie legacy ids, etc.) never appear in user-facing prose — only
  the display names a visitor actually sees.
- **Catalog is the source of truth**: categories exist as rebuilt in R29
  (18, derived from the tools, not the old themes). Do not reintroduce old
  theme names or thin re-splits without the owner asking.
