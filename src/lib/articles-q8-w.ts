import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch W — log-view, svg-view, eml-view, midi-view. Depth
// pattern: what it is, how it works in this tab, step-by-step, choosing
// settings, when it beats the alternatives, honest limits, where your content
// goes, details worth knowing. Every fact traces to the registry entry or the
// component code.

export const ARTICLES_Q8_W: Record<string, AppArticle> = {
  // -------------------------------------------------------------- log-view
  'log-view': {
    lede: [
      'The Log Viewer takes one .log, .txt, .jsonl or .csv file — up to 50 MB — or a slab of pasted text, and turns it into entries you can actually work through: every line classified by level from a real pattern list, timestamps parsed into real dates, stack-trace continuations merged into the entries they belong to, and a stats table counting what each severity contributes. Levels come from JSON \u201clevel\u201d fields first, then from severity words checked highest-first; lines that match nothing stay UNLEVELLED under an explicit label instead of being guessed into a bucket.',
      'Everything happens in this tab. Level checkboxes, a plain or regex text filter that surfaces real pattern errors, case and invert toggles narrow up to 200,000 lines — truncation is announced, never silent — and rows render in chunks of 1,000 so the page stays responsive. The filtered view exports as .txt or JSON straight from memory, and the page names its assumptions where they exist: which text decoding won, which timestamp format matched, how many lines were merged. The pasted draft persists in this browser; dropped file contents never do.',
    ],
    sections: [
      {
        heading: 'What the Log Viewer is for',
        paragraphs: [
          'The job this page fits is the one where a log file lands in your hands and the errors need to come out of it soon: a deploy went wrong and the server log is enormous, a CI job failed and the runner dumped everything it did, a customer sent a support log that should not be uploaded anywhere. Drop the file, read the level counts at a glance, uncheck everything except ERROR and WARN, and read only what matters. The stats table shows the shape of the problem before you have read a single line of message text.',
          'It fits the quieter reading jobs too: checking whether a scheduled task logged anything unusual overnight, scanning a JSONL export from an analytics pipeline, or confirming that a fix removed the stack traces it was supposed to remove. The tool parses one file at a time and holds everything in memory; it is a reading and filtering bench, not an archive or a monitoring dashboard, and it does not try to be either.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Decoding comes first, and the page says which path won. The file is decoded strictly as UTF-8; if the stream has fatal errors, a Windows-1252/Latin-1 decode takes over and the source line names the fallback — a silent re-encoding would quietly mangle accented characters, so the choice is stated. The text then splits into lines, and each line is classified before anything renders.',
          'Level detection runs in a fixed order so the most precise signal wins. JSON lines are checked first: a \u201clevel\u201d field decides, so a message that happens to contain the word \u201cinformational\u201d cannot outvote its own level field. Plain lines then meet severity words with word boundaries, highest severity first — ERROR, ERR, FATAL and CRITICAL all land as ERROR, then WARN, then DEBUG and TRACE, then INFO — and the word-boundary pass covers the bracketed [error] and [warn] forms as well, because \u201cerror\u201d inside brackets is still the word \u201cerror\u201d. A line matching nothing stays UNLEVELLED with a dashed badge, never guessed.',
          'Continuations keep stack traces in one piece: a line with no level of its own that starts with whitespace, \u201cat \u201d, \u201cCaused by\u201d or \u201c... N more\u201d attaches to the entry above it, and the stats panel reports how many lines were merged this way. Timestamps parse first-match-wins across five formats: ISO 8601, the bracketed [dd/mm/yyyy hh:mm:ss] style (read day-first, in local time), syslog (which carries no year, so the current year is assumed and the page says so), epoch milliseconds and epoch seconds. Parsing itself runs in a deferred tick, so typing in the filter panel never blocks paint.',
        ],
      },
      {
        heading: 'Step by step: drop to filtered export',
        paragraphs: [
          'Drop a log file onto the zone — one .log, .txt, .jsonl or .csv up to 50 MB — or paste text into the box; parsing starts immediately, with no run button. The Stats panel fills in first: tinted per-level counts for ERROR, WARN, INFO, DEBUG and UNLEVELLED, total lines, entries, the first and last timestamps in your local time, and the span between them. Under the numbers sit the honesty notes — the syslog year assumption when it applies, and the truncation line when a file runs past the filtering cap. When more than one source is loaded, the generated sample wins while it exists, then the dropped file, then the pasted draft — and the header names which one is active.',
          'The Filters panel sits below: a Levels shown checkbox row, the Text filter field, a Match mode pair of Plain and Regex buttons, an Ignore case / Match case pair, and Invert. The entry list updates as you toggle. Each row carries its level badge, its raw timestamp with the local conversion beside it, the message, and any continuation lines indented beneath a rule. Export buttons produce log-filtered.txt or log-filtered.json from exactly what the filters selected; Start over clears everything behind a confirmation step; and a \u201cTry a 500-line sample log (built in this tab)\u201d button loads a fake checkout service emitting INFO/WARN/ERROR/DEBUG with ISO timestamps and a few stack traces to practice on.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Start with the levels. Unchecking INFO and DEBUG is the move that turns a wall of noise into a readable afternoon, and keeping UNLEVELLED checked matters more than people expect: crash dumps, custom formats and loggers that never emit a severity word all land there. The text filter then narrows by content, and it matches against continuation lines too, so searching for an exception class surfaces the whole stack trace hanging under its parent entry.',
          'Match mode and case are where precision comes from. Plain mode is a substring match and the right default; Regex mode compiles your pattern for real, and an invalid pattern surfaces the browser\u2019s own error with a nudge back to Plain instead of silently matching nothing. Match case earns its place on identifiers where lower-case noise would drown the hits, and Invert flips the entire selection — levels plus text — to show everything you are currently hiding, which is the direct way to check what a filter is throwing away. Filter choices persist in this browser, so a return visit to the same file starts where you left off.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Command-line tools do this work well when a terminal is open on the machine that holds the file, and IDEs cope when the project is already loaded. The gap this page fills is everything else:',
        ],
        list: [
          'Read a large log on a phone or a locked-down work machine, where nothing can be installed',
          'Search a customer-supplied log you cannot in good conscience upload to a web analyzer',
          'Count ERROR, WARN and INFO levels before deciding how urgent a bug is',
          'Pull the stack traces out of a CI failure without downloading the whole job archive',
          'Read JSONL and CSV exports as entries rather than one unbroken string',
          'Hand a filtered .txt or JSON slice to a colleague instead of the whole file',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Size and volume are the two hard edges. Files over 50 MB are refused by name with the reason — the whole text is decoded and held in this tab\u2019s memory — and filtering covers the first 200,000 lines, with the truncation stated beside the counts. A file past the line cap still parses and shows its stats; the tail simply is not part of the filterable set. For genuinely huge logs, split them first or pre-filter them with command-line tools and bring the interesting slice here.',
          'Classification has honest failure modes. A plain-text line that contains the word \u201cerror\u201d in prose — \u201cthe error rate held steady\u201d — counts as ERROR, because word-based detection cannot read intent; only JSON lines carry a decisive level field. A JSON line whose level value the page does not recognize lands in UNLEVELLED rather than being forced into a bucket. Timestamps that match none of the five formats keep their raw text, the stats show \u201cnone found\u201d, and syslog timestamps inherit the current year — which matters when a December file is read in January.',
          'Garbled text usually means the fallback decoding ran: the source line says so, and odd characters inside accented words are the symptom, not corruption. An invalid regex is named with its real error message, and a filter that returns nothing is worth checking with Invert before concluding that the log itself is empty.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The log is decoded, parsed, filtered and exported entirely in this tab; there is no network code on the page, so there is nothing to send and nowhere to send it. The browser\u2019s network tab will show the page itself and nothing else, if you want proof. Logs are exactly the material that should never be pasted into an upload-based analyzer — they carry session tokens, internal hostnames and stack traces with file paths — and here they are not even transmitted.',
          'What persists is named on the page: the pasted draft autosaves under sow-log-view-text-v1 and the filter choices under sow-log-view-settings-v1, both in this browser only. A dropped file\u2019s contents never persist — they live in tab memory and disappear when the tab closes. Clearing with Start over empties the draft too, behind its confirmation step.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The level taxonomy, precisely: ERROR collects ERROR, ERR, FATAL, CRITICAL and CRIT; WARN collects WARN and WARNING; DEBUG collects DEBUG and TRACE; INFO collects INFO and INFORMATION. Every one of them requires word boundaries, so a longer word containing these strings does not match. JSON lines are read with a \u201clevel\u201d pattern — the most common structured-logging shape — before any word matching happens, and an unrecognized JSON level value is shown honestly as UNLEVELLED.',
          'The timestamp list, in checking order: ISO 8601 with optional fractional seconds and zone, the bracketed day-first style, syslog \u201cMMM dd hh:mm:ss\u201d, epoch milliseconds (thirteen digits starting with 1) and epoch seconds (ten digits starting with 1). First match on the line wins; whatever parses becomes a real date, shown in your local time next to the raw text; the rest keeps its raw form.',
          'Continuations — leading whitespace, \u201cat \u201d, \u201cCaused by\u201d, \u201c... N more\u201d and blank lines — merge upward, and the merge count is reported rather than absorbed. Rows render in chunks of 1,000 with a load-more button, so a six-figure result list does not paint itself at once. The exports carry the filtered set: .txt reassembles each message with its continuations, and .json adds the level, the ISO timestamp, the raw timestamp and the continuation array per entry.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- svg-view
  'svg-view': {
    lede: [
      'The SVG Viewer previews an SVG file and says exactly what \u201csafely\u201d means while doing it: the markup renders inside an <img> element — the browser\u2019s own sandbox, where scripts never run and external references do not execute — and a separate, detached parse feeds an info panel that names what the file actually contains: width, height and viewBox, a census of every element, each embedded image reference with an honest label for the ones that will not load, any script content, and the top fill and stroke colors as chips.',
      'Below the stage sit the working parts: a zoom ladder from 0.25× to 8× with a Fit button, a checkerboard toggle that makes transparent pixels visible, and a PNG export at 1×, 2× or 4× with a transparent or white background. A raster proof pair shows the live render next to the exported PNG at 1×, so the download can be checked before it is trusted — the export is a drawing of the real render, and the proof shows it. Markup is capped at 5 MB, everything is parsed in this tab, and nothing uploads.',
    ],
    sections: [
      {
        heading: 'What the SVG Viewer is for',
        paragraphs: [
          'The everyday job: an .svg arrives — from a designer, an icon pack, a stock download — and you want to see it before it goes anywhere. Double-clicking one on disk opens whatever the operating system decides; this page opens it inside a sandbox, tells you its natural size, whether it carries a viewBox, what elements it is built from and which colors it uses, and hands you a PNG at the scale the next step needs.',
          'The inspection job is just as real: checking whether a file from an unknown source carries script content before you decide what to do with it, finding out why an icon scales badly — the missing-viewBox note exists for exactly that question — and seeing which embedded image references point outside the file, because those will not load inside the sandbox and are often the reason a downloaded SVG looks incomplete. The viewer names these facts; it does not fix them.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Rendering is deliberately boring. The markup becomes a Blob typed image/svg+xml, the Blob becomes an object URL, and the URL loads into an <img>. Inside that element the browser runs SVGs in secure static mode: scripts do not execute, external references do not fetch, and event handlers do nothing. This page relies on that browser sandbox rather than reimplementing a sanitizer, and it says so in one sentence under the stage.',
          'The info panel comes from a second, separate pass: DOMParser builds a detached document, and nothing from that tree is ever injected into the live page, so nothing in it can execute either. The walk reads the root\u2019s width, height and viewBox — with an honesty note when viewBox is absent — counts every element by tag, lists each embedded <image> href and classifies it (a data URI, an external http(s) reference, or a relative reference, the latter two named as references that will not load inside the sandbox), counts <script> elements and on* handler attributes, and collects fill, stroke and stop-color values into a top-eight color census, normalizing named colors through a one-pixel canvas so \u201crebeccapurple\u201d and #663399 count as one color.',
          'Two small mechanics keep the page quick and honest: the object URL is minted on a 350 ms debounce, so typing in the paste box does not create a render per keystroke, and parse failures are named — markup that is not well-formed XML gets the parser\u2019s complaint with the likely cause (unclosed tags or stray ampersands), and a root element that is not <svg> gets a note that rendering may still work but the census walks whatever root is present.',
        ],
      },
      {
        heading: 'Step by step: drop to PNG proof',
        paragraphs: [
          'Drop an .svg onto the zone — markup up to 5 MB — or paste into the box, and the stage renders as soon as the markup parses; the pasted draft autosaves in this browser. A \u201cTry a sample badge SVG (built in this tab)\u201d button loads a hand-written badge — rounded rect, path, circle, text — to practice on. The file row shows the name and size with a note that file text stays in memory and is never persisted; editing the paste box switches the source to pasted markup and drops the in-memory file copy, so there is always exactly one active source.',
          'The stage toolbar carries the − and + zoom steps, Fit, and Checkerboard on/off, with the natural size spelled out beneath — reported by the browser once the image loads, with a plain-words note when there are no width or height attributes to derive it from. The info panel follows, then the PNG export: pick a scale (1×, 2×, 4×) and a background (Transparent or White), press Export PNG, and the file downloads named after the source minus the .svg suffix plus the scale — badge-2x.png, say. The proof pair appears under the export: the live render beside the exported PNG at 1×.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Zoom is a ladder, not a slider: 0.25×, 0.5×, 1×, 2×, 4×, 8×, with Fit choosing the largest step that fits the stage with a margin. The checkerboard exists because transparency is invisible on a white page — toggle it on to see which pixels are actually empty. Export scale multiplies the SVG\u2019s natural size: a 280×120 badge becomes 560×240 at 2× and 1,120×480 at 4×, and the output-size line states the arithmetic before the click. A transparent background keeps alpha; white flattens onto paper color for destinations that render transparency badly. The proof pair always compares at 1× so a mismatch is visible, while the download carries the scale you chose. The checkerboard choice persists in this browser.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Text editors show the markup but not the render; a browser navigated directly to the file shows the render but no census, no export scale and no safety statement; upload-based converters take your markup and rate-limit you for the privilege. The space between them:',
        ],
        list: [
          'Preview an icon or logo before committing it to a project',
          'Check an SVG from an unknown source for script content and external references',
          'Find out why an icon scales badly — the missing-viewBox note usually answers it',
          'Produce a 2× or 4× PNG for app stores, slides or thumbnails',
          'Compare the live render against the export before relying on the PNG',
          'Read the color census when a palette needs matching',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 5 MB cap is refused with the size named, and non-SVG files are refused too, by extension or type. Markup that is not well-formed XML cannot render, and the parser error names the likely cause — SVG must be well-formed XML, and HTML-style unclosed tags or bare ampersands are the usual offenders. A root that is not <svg> earns a note rather than a refusal: the browser may still render it, and the census walks whatever root is present.',
          'Sizing is the common snag. An SVG without width and height attributes has no intrinsic pixel size; the browser reports what it can, the natural-size line explains the situation, and the export stays disabled until a size exists — \u201cthe render must be loaded and have a natural size first\u201d, as the page puts it. External image references — http(s) or relative — will not load inside the <img> sandbox; they are named in the info panel rather than silently dropped, and a file that depends on them looks incomplete here because it would look incomplete in any img-context render.',
          'Script content is inert, not removed: the warning box names <script> elements and on* handler attributes and states that none of it can execute inside this render. That statement is about this page\u2019s img-context preview — the same markup placed inline in an HTML page plays by different rules, which is a browser fact worth remembering before hosting anything.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Rendering, parsing and the PNG export all happen in this tab; there is no upload code on the page. The markup is parsed on this device for the info panel and never re-injected into the live DOM. Pasted markup autosaves under sow-svg-view-markup-v1 in this browser; a dropped file\u2019s text stays in memory only, and its bytes never persist. Start over removes both, behind a confirmation step.',
          'The one thing that persists beyond the draft is a choice, not content: the checkerboard toggle. Everything else — file text, object URLs, proof images — lives in tab memory and is revoked when you leave. Object URLs are revoked deliberately, the preview URL when the markup changes and the proof URLs when the page unmounts, which is memory hygiene rather than privacy theater.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The security model, stated once: the render happens inside an <img>, and an SVG loaded that way runs in the browser\u2019s secure static mode — no scripts, no external fetches, no event handlers. The info-panel parse is detached and never injected, so it cannot execute anything either. No sanitizer is reimplemented here and none is claimed; the sandbox is the browser\u2019s, and the page says so where the render happens.',
          'The color census normalizes every paint value the canvas understands — named colors, rgb() forms and hex all collapse into one hex text — and excludes url() references to gradients and patterns, because those are not flat colors. Embedded image hrefs longer than 120 characters are truncated in the listing. Export names take the source name minus the .svg suffix, or svg-preview for pasted markup, plus the scale.',
          'One detail explains most sizing surprises: the viewBox. With one, the file scales to any box; without one, scaling and coordinate math depend purely on the width and height attributes, and responsive sizing behaves differently than designers expect — the info panel states this whenever the attribute is absent, which is most of the value the note delivers.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- eml-view
  'eml-view': {
    lede: [
      'The Email Viewer opens one .eml file — the RFC-822/MIME message format mail programs export — and lays out what is actually inside: the full header block, the body in plain or HTML form, and every attachment with its media type, decoded size and disposition. The MIME walk is hand-written and runs in this tab: headers unfold and decode their RFC 2047 encoded-words, multipart boundaries recurse, and quoted-printable and base64 payloads decode byte by byte with no library in sight. Nothing leaves the tab: the parser works on the file\u2019s own bytes, and the page is candid about every assumption it makes along the way.',
      'The HTML body, when there is one, renders in a sandboxed iframe where scripts are disabled and a content-security policy blocks every fetch — remote images and tracking pixels inside the HTML do not run. Attachments download straight from decoded memory. Encrypted and signed parts are listed but never decrypted; Outlook .msg files and mbox mailboxes are refused by name; the message is capped at 25 MB. Nothing uploads, and the message itself never persists: closing the tab clears it, and what little the page remembers is a view choice rather than content.',
    ],
    sections: [
      {
        heading: 'What the Email Viewer is for',
        paragraphs: [
          'An .eml file reaches you in more ways than mail clients admit: saved from a desktop client, exported from a support ticket, attached as evidence of a phishing attempt, pulled out of a server mail directory. Opening one in a mail client means importing it into an account; opening it here means just reading it — headers decoded into humans, bodies rendered safely, attachments one click away.',
          'The header job is the one people keep coming back for. The full header table lists every header the message carries, which is where received paths, authentication results and the small oddities that betray a spoofed sender actually live. The body toggle shows what the HTML part is and what it would have fetched. And the attachments table answers \u201cwhat exactly is riding along with this message?\u201d with media types and decoded sizes instead of guesses.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The bytes are read one-to-one as Latin-1 — each byte becomes one code point, so nothing is lost — and the header block is everything before the first empty line, with continuation lines (leading space or tab) unfolded back into their headers and lookups done case-insensitively. From there the MIME tree recurses: a Content-Type with a boundary parameter splits the body into parts on its boundary lines, message/rfc822 nests one more message a level down, everything else is a leaf, and a depth guard at eight levels stops pathological nesting and says where it stopped.',
          'Leaves decode by their Content-Transfer-Encoding: 7bit and 8bit pass through; quoted-printable is decoded by hand — =XX hex octets and soft line breaks — and base64 after stripping whitespace, with malformed base64 named instead of turned into garbage. Declared charsets go to TextDecoder; ISO-8859-1 maps onto the Windows-1252 label; a strict decode failure falls back to Latin-1 and the fallback is named in a decode note. Subjects, address names and filenames carry RFC 2047 encoded-words — the =?charset?B?...?= shapes — which are decoded by hand, RFC 2231 extended filename parameters are decoded too, and address lists handle quoted display names and group syntax.',
          'The body picker prefers text/plain. When a text/html part exists, the HTML renders in an iframe sandboxed with no allow-scripts, plus an injected content-security policy of default-src \u201cnone\u201d: remote images and scripts inside the HTML do not run, while inline styling still shows, so the layout intent stays readable. Every remaining leaf becomes a row in the attachments table, each downloadable from decoded memory.',
        ],
      },
      {
        heading: 'Step by step: drop to read',
        paragraphs: [
          'Drop an .eml onto the zone — one message per file, up to 25 MB — and the panels fill in as the walk lands. The Headers panel shows From, To, Cc, Subject, Date (in local time and UTC) and Message-ID, with a \u201cShow full header table\u201d button that expands to every header the file carries. Honesty holds under pressure: a date the browser cannot parse shows its raw text with a note, and an address list that cannot be parsed says so in place of addresses.',
          'The Body panel carries a Plain / HTML toggle when an HTML part exists; otherwise plain text shows alone with a note that there is nothing to toggle. The Attachments panel lists each part with its media type, decoded size, transfer encoding, disposition and Content-ID — inline parts marked, nested depth shown — each with a Download button that builds the file from decoded bytes and guesses a sensible extension when the filename is missing. A \u201cWhat this parser does not do\u201d panel states the standing limits, parser warnings appear in the same list, and a \u201cTry a sample message (built in this tab)\u201d button loads a multipart sample with a quoted-printable text part, an HTML part and a genuine base64 PNG attachment.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Two settings exist, both remembered in this browser: the body view and the header table. Plain is the default and the safer habit — it cannot fetch anything by construction. The HTML view exists because layout intent is sometimes the question — did this newsletter collapse, is the button misaligned — and inline styling survives the policy, so the design reads even though every fetch is blocked. When a message has no HTML part, the toggle falls back to plain automatically rather than showing an empty frame.',
          'The full header table earns a look on any message you did not send yourself: every header, in file order, in a scrollable monospace table — Received hops, authentication results, the custom headers bulk mail adds. Combined with the decoded address list, it is the shortest path from \u201cwho really sent this?\u201d to an answer without a mail client.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Mail clients open .eml files but want them imported into an account first; text editors show raw MIME soup; upload-based viewers take your correspondence to someone else\u2019s server. This page fits the reading jobs:',
        ],
        list: [
          'Read a suspicious message safely — scripts and remote images cannot run here',
          'Inspect full headers to see where a message actually came from',
          'Extract an attachment without a mail client or an account',
          'Decode quoted-printable and base64 bodies into readable text',
          'Read exported evidence on a machine with no mail software configured',
          'Check what an HTML newsletter would have fetched before judging it',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Encryption is the honest headline: PGP and S/MIME parts are detected and listed with their types, but never decrypted — that requires keys this page does not have. Outlook .msg files are OLE compound containers, not MIME, and are refused by name; TNEF winmail.dat — the Outlook transport envelope — is named and listed as opaque, its wrapped attachments not extracted; .mbox mailboxes hold many messages per file and are out of scope, one message per file here. The cap is 25 MB, refused with the size named.',
          'Structural warnings are named rather than swallowed: a multipart part that declares no boundary is shown undecoded as a leaf; a boundary never closed with a trailing -- line gets a truncation warning; nesting deeper than eight levels stops unwrapping and says so; a file with no header block at all is flagged as not looking like an RFC-822 message; and charset failures name the fallback that ran. Reading TNEF-wrapped corporate mail or decrypting anything needs the sender\u2019s cooperation — or a desktop client.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The message is decoded and walked byte by byte in this tab; there is no upload code on the page. Attachment downloads come straight from decoded memory — the bytes were already in the tab, and the browser\u2019s save dialog writes them to disk. Nothing about the message persists: closing the tab, or Start over behind its confirmation step, leaves nothing behind.',
          'The remote-content answer is worth spelling out. The HTML body renders with scripts disabled and a content-security policy of default-src \u201cnone\u201d that blocks every fetch: remote images, web bugs and trackers inside the HTML do not run, and the page states this next to the render. Only two small choices persist — the body view and the header-table toggle — neither of them content.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'MIME, briefly: a message is a header block plus a body; Content-Type says what the body is, and a boundary parameter splits multipart bodies into nested parts, each with its own headers. multipart/alternative offers the same content in plain and HTML form; multipart/mixed adds attachments; message/rfc822 embeds a whole forwarded message one level down. Content-Transfer-Encoding says how the bytes were shipped: 7bit, quoted-printable or base64.',
          'Encoded-words are the =?utf-8?B?...?= shapes in subjects and names — base64 or Q encodings with a charset label — and the whitespace between adjacent words is ignored, as the RFC requires. Content-ID marks the parts an HTML body refers to inline; Content-Disposition: attachment marks the parts that ride along. The encrypted shapes this page recognizes include application/pgp-encrypted, application/pkcs7-mime and the multipart/encrypted and multipart/signed wrappers.',
          'One practical fact saves time: attachment filenames come from the filename parameter, its RFC 2231 extended form, or the Content-Type name parameter, in that order; when none exists the file is named attachment-N with an extension guessed from the media type — png, jpg, gif, webp, svg, pdf, zip, json, txt, html — and bin when nothing matches. The sample message exercises the whole chain, down to a real 8×8 PNG assembled byte by byte in the tab.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- midi-view
  'midi-view': {
    lede: [
      'The MIDI Inspector walks a Standard MIDI File byte by byte — no library, just the format: the MThd header with its format, declared track count and division (PPQ or SMPTE, both decoded and named), then every MTrk event — delta-times in variable-length quantity, running status, velocity-zero note-offs, meta events carrying tempo, time signatures and track names, program changes named from the General MIDI list, and drums on channel 10 named from the percussion map. Everything it reports — beats, seconds, note names, program names — comes from the file\u2019s own bytes.',
      'The summary counts notes, pitch range and duration, in beats and in tempo-map-aware seconds; a canvas piano roll tints notes by velocity, marks tempo changes and reads out note, channel, velocity and duration on hover; a note table starts at 500 rows with a load-more button and exports CSV. Malformed chunks report their byte offset and what was expected; parsing continues where it is safe and says where it stopped. Files are capped at 10 MB and nothing uploads. The panels you read — summary, roll, table — are drawn from the same parse, so the numbers agree with each other.',
    ],
    sections: [
      {
        heading: 'What the MIDI Inspector is for',
        paragraphs: [
          'A .mid file arrives from a sequencer, an old archive, a game soundtrack rip or a hardware export, and the questions are always the same: how long is it, what tempo, which tracks and channels, how many notes, which instruments. A DAW answers all of that and brings a hundred other questions with it; a media player answers none of it. This page answers exactly those, with numbers on the page rather than impressions from listening.',
          'It fits the verification jobs as well: checking a tempo map before importing a file into a project, confirming a drum part lives on channel 10, counting notes for an arrangement, or pulling raw note data into a spreadsheet with the CSV export — track, channel, note name and number, start beat, duration and velocity per row. And it fits the suspicion job: a file that misbehaves in a player often carries malformed chunks, and this parser names them with byte offsets instead of playing silence.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The walk starts at the header: bytes 0–3 must spell MThd, and anything else is refused with that fact named. The header declares the format — 0 single track, 1 multitrack, 2 sequence of patterns — and the division: high bit clear means PPQ, ticks per quarter note; high bit set means SMPTE, decoded as frames per second and ticks per frame. Then come the chunks: each MTrk is a stream of events, each preceded by a delta-time in variable-length quantity — seven bits per byte, the high bit marking continuation.',
          'Channel messages may omit their status byte when it repeats — running status — so the parser remembers the last one; a data byte arriving with no status to inherit stops that track with the offset named. Meta events carry the map: tempo (FF 51, microseconds per quarter note, converted to BPM), time signatures (FF 58), track names (FF 03) and end-of-track (FF 2F). System-exclusive events are length-prefixed and skipped, honestly. Note-Ons pair with Note-Offs per channel and pitch, a velocity-zero Note-On counting as an off, and a Note-On that never receives an off is counted and shown with zero duration.',
          'Time comes from the tempo map. Duration is computed in beats from the PPQ and in seconds by integrating every tempo change, so a file that accelerates mid-way measures correctly; SMPTE-division files measure in seconds directly. A file with no tempo event at all is measured at the 120 BPM default, and the page says so beside the duration rather than guessing silently.',
        ],
      },
      {
        heading: 'Step by step: drop to CSV',
        paragraphs: [
          'Drop a .mid or .midi onto the zone — up to 10 MB — and the panels fill in as the chunk walk lands; a \u201cTry a sample MIDI (built in this tab)\u201d button synthesizes a format-1 file with a tempo/meter track and a melody across channels 1 and 10 to practice on. The Summary panel shows format, tracks parsed against declared, division, duration in beats and seconds, note count, pitch range with note names and numbers, tempo changes and time signatures, followed by the tempo map as chips and a per-track table: number, name, channels, notes, programs and control changes per track.',
          'The Piano roll draws below: − and + buttons zoom the horizontal scale, hovering a note reads out its name, channel, velocity and length in beats at the tempo in force, drums on channel 10 draw in amber, the tint deepens with velocity, and tempo changes appear as vertical lines labeled in BPM. The Notes table lists track, channel, note, start beat, duration and velocity, growing in chunks of 500, with Export CSV producing midi-notes.csv. Parser notes — unknown chunks, truncations, orphan notes — appear with the summary, and Start over clears everything behind a confirmation step.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'One setting exists: horizontal roll zoom, in doublings from 0.5× to 8×, remembered in this browser. The beat grid draws when the zoom is wide enough to space it; the canvas itself is capped at 12,000 pixels wide, so an over-long file needs zooming out to see its rightmost end — the page says when the cap bites. The note table grows in chunks of 500, and Export CSV carries the rows the table currently shows, so loading more rows first exports more notes.',
          'Both display caps are stated where they apply: the roll renders at most the first 20,000 notes by start time and names the cut, and the table pages rather than painting everything at once. Neither cap affects the summary, which always counts the whole file — only what gets drawn or listed is limited, and the limits say so.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A DAW opens MIDI files with full fidelity and full ceremony; media players play them and explain nothing; notation software prints them. The inspection jobs in between:',
        ],
        list: [
          'Check a tempo map before importing a file into a project',
          'Count notes and read the pitch range before arranging anything',
          'Find which track plays which General MIDI program, on which channel',
          'Confirm the drums sit on channel 10 and name the kit pieces used',
          'Export note data to CSV for a spreadsheet or a script',
          'Diagnose a file that misbehaves — malformed chunks name their byte offsets',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 10 MB cap is refused with the size named; a file that does not start with MThd is refused with that fact. Malformed tracks stop being parsed at the point of failure — a delta-time running past the chunk end, a truncated channel message, a meta event with an impossible length — and each says its byte offset and what was expected. Unknown chunk types are skipped with a note, since only MTrk chunks carry music data.',
          'Display has its own honest edges: a file with no note events — meta-only tracks carrying tempo and markers — shows an empty-roll note instead of a blank canvas, orphan Note-Ons show zero duration and are counted, and a note-off with no open note-on is tolerated in silence because truncated files hit clearer error paths first. And the obvious one, stated plainly: this page parses, it does not play. There is no audio out of the tool — inspection, not performance.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The parser reads chunks, delta-times and events directly from the file\u2019s bytes in this tab; there is no MIDI library and no network code on the page. The file itself never persists — closing the tab, or clearing with Start over, leaves nothing behind. Only your roll zoom choice persists, stored in this browser.',
          'Even the sample is local: the \u201cTry a sample MIDI\u201d button synthesizes a small valid format-1 file in the tab, with a variable-length-quantity encoder written for the job, so the parser is exercised against real bytes without anything being fetched.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The channel model: MIDI carries sixteen channels, and Standard MIDI Files tag every note with one. Channel 10 is the General MIDI percussion kit — note 36 the bass drum, 38 the acoustic snare, 42 the closed hi-hat — and the page names those parts everywhere notes appear. Program changes select instruments from the General MIDI level-1 list of 128 names, Acoustic Grand Piano at 0 through Gunshot at 127, and control changes carry the familiar numbers — 1 mod wheel, 7 volume, 10 pan, 64 sustain pedal, 120 all sound off — with common names shown and the rest left as bare numbers.',
          'The encoding details explain most corruption stories. Delta-times are variable-length quantities — seven bits per byte, the high bit marking continuation — so a long rest becomes several bytes. Running status lets repeated channel messages omit their status byte, which halves note-stream sizes and breaks parsers that forget it. Note-On with velocity zero means Note-Off, a compatibility quirk the format carried from its first decade, and both forms pair correctly here.',
          'Formats matter when files misbehave: format 0 folds everything into one track, format 1 splits parts across tracks (the tempo map usually lives alone in track one), format 2 chains independent patterns. The summary names the format and compares parsed tracks against declared, so a truncated file shows the gap immediately.',
        ],
      },
    ],
  },
}
