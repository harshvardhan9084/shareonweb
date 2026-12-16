// Owner-authored posts: the redated pair (thin shelves, Repeat Rank) and the
// three sibling-project essays (Web Scope, LLM API Playground, Strip), each
// written from the project\u2019s own self-description. Evergreen rules apply:
// how things work, never when they changed.

import type { BlogPost } from '../blog-types'

export const ownerPosts: BlogPost[] = [
  {
    slug: 'web-scope-instrument-panel-for-your-device',
    title: 'Web Scope: an instrument panel for your device',
    description:
      'A single page that reads out everything your browser can honestly tell you about your device — 376 parameters, a live frame-timing trace, zero network requests. Shown to you instead of about you.',
    date: '2026-12-14',
    readingMinutes: 5,
    intro:
      'Every native operating system has an About screen: the Mac tells you its memory, Windows lists its edition, your phone recites its storage. The browser — the runtime most of us actually live in — collects hundreds of signals about the machine it runs on and shows almost none of them to the person sitting in front of it. [Web Scope](https://harshvardhan9084.github.io/web-scope) is my answer to that gap: one readable page that measures your device, in real time, in plain language.',
    sections: [
      {
        heading: 'What the panel holds',
        paragraphs: [
          'Web Scope reads 376 parameters across 21 categories — the platform and engine build, the screen and its refresh behavior, the GPU\u2019s identity and limits through both WebGL and WebGPU, battery state, the camera and microphone inventory, codec and DRM support, network class and round-trip time, storage quotas, the local font sweep, timezone and locale, permission states, passkey support. Every value carries three things beside it: a human-readable name, the raw API path the number came from, and a short note explaining the quirks. The API path matters most to me — an instrument that hides how it measured is just a rumor generator. Here, an enthusiast can trace every number back to the exact call that produced it.',
        ],
      },
      {
        heading: 'Two views, one search',
        paragraphs: [
          'Most visitors want the headline facts, so the landing view is Highlights: around eighty of the most interesting values rendered as big readable tiles, grouped into clusters like display and graphics, hardware and sensors, security and capabilities. Five seconds, answer found, done. The second view, All parameters, is the complete instrument panel — every probe grouped by category with a scroll-spy rail and per-category progress, for the sessions where eighty answers are not enough.',
          'Both views share one control bar. Search matches human-readable names, raw API paths, and the resolved values themselves — so 1080, vulkan and passkey all land on the right cards, multiple words combine with AND, a slash focuses the box and Escape clears it. Searching in Highlights automatically widens to All parameters, and clearing it returns you to where you were. Any tile is a button: click it and the full card behind that value expands and flashes, so a headline number always knows how to show its work.',
        ],
      },
      {
        heading: 'The trace is a real oscilloscope',
        paragraphs: [
          'The small panel in the hero looks like decoration and refuses to behave like it. It renders your display\u2019s actual frame cadence, sampled from requestAnimationFrame deltas — the jagged spike you see while a scan runs is genuine frame jitter as the 376 probes execute, the sweep line marks the scan in progress, and when measurement settles the trace keeps streaming your refresh timing live. On a stable 60 Hz display it flattens into a near-solid line; on a busy or throttled machine you see the wobble in your own frame pacing, with the measured refresh rate printed in the corner. I kept this panel because it makes one point better than any paragraph can: everything on this page is measured, not asserted.',
        ],
      },
      {
        heading: 'Zero network, by construction',
        paragraphs: [
          'The page makes no network requests at all — no analytics, no font CDN, no IP lookup, no STUN servers. The WebRTC probe gathers local candidates only, with its server list explicitly empty. This is checkable in ten seconds: open DevTools, open the Network tab, reload, and watch it stay silent after load. There are no cookies and no accounts; the only items Web Scope persists are your theme and view preferences in localStorage, and clearing site data removes them. It also never calls an API that triggers a permission prompt — no camera, no microphone, no notifications, no local-font dialog. It reads only what browsers disclose freely, because an instrument that pokes the user changes the thing it is measuring.',
        ],
      },
      {
        heading: 'Not a scare page',
        paragraphs: [
          'The genre this page belongs to has a bad habit: red banners shouting that you have been fingerprinted, as if the browser knowing its own screen size were a breach. Web Scope is deliberately not that. Values carry neutral status labels, quirks get honest notes, and nothing is framed as a warning — because everything the page shows is information every site you visit already receives. The only difference is direction: here it is shown to you instead of about you. The receiving end of that exchange is covered in [what a website can see about you](/blog/what-a-website-can-see-about-you); Web Scope is the same facts held up to a mirror.',
        ],
      },
      {
        heading: 'Who it is for',
        paragraphs: [
          'QA engineers filing a device report for a rendering bug. Support desks tired of asking what browser someone has and getting "the internet one". Developers chasing a quirk that only happens on one GPU or one refresh rate. Buyer\u2019s-doubt moments — is this laptop panel actually 120 Hz, does this browser really support passkeys here. And the simply curious, which is the largest group and the honest reason I built it: the answer to "what exactly is my browser doing?" should not require reading a spec sheet first.',
        ],
      },
      {
        heading: 'Where it sits next to this site',
        paragraphs: [
          'On ShareOnWeb, [Screen Info](/screen-info) is the quick answer — screen, viewport, pixel ratio, cores and memory class, read live after the page mounts and stored nowhere. Web Scope is what you reach for when the quick answer is not enough: the full panel, the trace, the search, the export that writes a webscope-report.json locally so a report can travel without a server. The philosophy underneath is the one [every tool on this site runs on](/blog/why-every-tool-runs-on-your-device): measurement that happens on your device needs no permission from mine. The source is on [GitHub](https://github.com/harshvardhan9084/web-scope), and since the page prints the API path behind every number, you can check my work call by call.',
        ],
      },
    ],
  },
  {
    slug: 'repeat-rank-my-second-site',
    title: 'Repeat Rank: my second site, built for the exam week',
    description:
      'AKTU previous-year papers, parsed question by question since 2007, ranked by how often they truly come back — with the receipts shown and an AI teacher that explains in English or Hinglish.',
    date: '2026-12-15',
    readingMinutes: 5,
    intro:
      'I built ShareOnWeb because too many tools demanded an upload for a job your browser could do. I built my second site, [Repeat Rank](https://repeatrank.com), because too many students study from guesswork. Every AKTU student already knows the papers repeat — "imp questions" circulate as photocopied booklets and Telegram PDFs — but nobody ever quantified it. Repeat Rank parses every previous-year question paper into a question-level database, matches the repeats across years, and turns the pattern into a ranked, receipt-backed score, for every subject, free.',
    sections: [
      {
        heading: 'What it actually does',
        paragraphs: [
          'Every PYQ from 2007 to 2026 is parsed question by question, then matched across years and scored by how often it genuinely reappears — for B.Tech, B.Pharm, MBA and MCA, the four courses across roughly 50 streams that AKTU\u2019s 750+ affiliated colleges teach. Every rank carries its year-wise proof, because a rank without receipts is just a vibe: "Asked 6x since 2019 — 2021, 2022 (x2), 2025, 2026" is shown right under the question, with an RR score beside it. Where the "imp questions" booklet says trust me, Repeat Rank says here are the years.',
        ],
      },
      {
        heading: 'How the pattern is measured',
        paragraphs: [
          'The pipeline is worth understanding, because the receipt is the product. Each paper is broken into individual questions — not page ranges, questions — and each question becomes a row that remembers its exam, year, semester and subject. Matching runs across the whole database: when the same question surface appears in multiple years, those rows bind into one ranked entry whose score grows with each genuine reappearance. The proof travels with the rank, so the number on screen and the evidence for it never live in different places. That is the part I care about most — a score you cannot audit is a horoscope, and students have enough of those already.',
        ],
      },
      {
        heading: 'Six tools on one engine',
        paragraphs: [
          'The score is the headline, but the engine powers a full study set: a Next Predicted Paper generated in AKTU\u2019s exact format — section structure, marks distribution, internal choices — sampled from the highest-probability questions and framed honestly as a high-probability practice set, never a guarantee; the classic Important Questions lists, data-backed instead of guesswork and weighted by marks so you know what an 8-marker needs versus a 2-marker; the raw PYQ archive, browsable by year, semester and subject, free PDFs, no login walls; and Kal Paper Hai — the night-before cram pack, the tightest set of highest-repetition questions ordered by expected marks return per hour of study, for the 2 a.m. panic we have all been through.',
        ],
      },
      {
        heading: 'The AI teacher',
        paragraphs: [
          'The same platform carries a personal AI teacher that knows your course, branch, semester and subject code from the latest A/B-series syllabus and the real marking scheme. It teaches the way you learn — step-by-step or exam-sharp, in English or Hinglish — and re-explains until it clicks, any time, unlimited, free. The senior who turns a night of panic into a plan is now built into the site and never charges a rupee.',
        ],
      },
      {
        heading: 'What it will not do',
        paragraphs: [
          'It will not promise questions. The predicted paper is a practice set built from repetition, and a paper-setter with a fresh mind can always surprise a hall full of people who studied only the pattern — the site says this on the paper itself. Ranks describe what came back, and a rank is a probability, not a leak. It will not gate the archive behind a login either: the raw PYQs are open, because a student who wants to ignore the rankings and just read the papers should be able to. And it does not pretend the booklet was useless — the booklet was right that the papers repeat; it simply never showed which ones, and that gap is the whole product.',
        ],
      },
      {
        heading: 'Why I built it the same way as this site',
        paragraphs: [
          'The two sites share a spine. Receipts over vibes — Repeat Rank shows the year-wise proof under every rank the way ShareOnWeb\u2019s tools show the honest limit under every claim. Free with no gate — every feature, Rs 0, forever, the same way these tools run with no account. And honesty about edges — the predicted paper is practice, not a promise, the same way [the AI shelf here](/themes/ai) states exactly where your text goes. I would rather ship a tool that says what it cannot do than one that implies everything.',
        ],
      },
      {
        heading: 'What to do from here',
        paragraphs: [
          'Repeat Rank opens course by course, free for every student — start at [repeatrank.com](https://repeatrank.com), pick your subject, and look at any ranked question\u2019s receipts; the exam-week workflow that pairs it with this site is in [Built for exam week](/blog/built-for-exam-week), and my code lives on [GitHub](https://github.com/harshvardhan9084). If you know an AKTU student drowning in an unranked "imp questions" PDF, send them the link — that PDF is 19 years of repetition with the pattern still buried in it, and the pattern is the whole point.',
        ],
      },
    ],
  },
  {
    slug: 'llm-api-playground-test-ai-apis-in-the-browser',
    title: 'LLM API Playground: test an AI key in the browser',
    description:
      'Paste an AI key, pick a provider, and test streaming, tool calling, structured output and latency straight from the browser. Requests go browser to provider; the key stays on your device.',
    date: '2026-12-16',
    readingMinutes: 5,
    intro:
      'Every AI key I have ever been handed came with the same ritual: find the docs, paste a cURL command into a terminal, watch it fail because the endpoint wants max_completion_tokens instead of max_tokens, re-read the auth section, try again. [LLM API Playground](https://harshvardhan9084.github.io/llm-api-playground/) collapses that ritual into one tab — paste a key, pick a provider, and start testing. Nothing to install, nothing to sign up for, no analytics watching you do it.',
    sections: [
      {
        heading: 'What a key can actually do',
        paragraphs: [
          'The first question with any key is which models it can reach. The playground fetches the model list, then runs a live probe — a tiny real request to each model — and marks every one as working, rate-limited or billing-blocked, unavailable, or error. Pick from the dropdown and go. The probes are honest about their cost: each one is a genuine 16-token request against your quota, and the site says so, with the probe ceiling kept low by default for providers that expose hundreds of models. A dropdown that says 40 models work beats a docs page that says "most models" every time.',
        ],
      },
      {
        heading: 'The speed question, measured',
        paragraphs: [
          'Every run is timed: time to first token, total time, tokens per second, and the usage breakdown including reasoning tokens and cached tokens. The repeat-N benchmark runs the same prompt several times and reports min, median, p90, max and mean, because a single lucky sample tells you nothing and a median tells you almost everything. The runs table exports to CSV when you want the numbers in a spreadsheet next to whatever else you are comparing. Latency claims in provider marketing are a genre; a stopwatch in your own tab is a different genre entirely.',
        ],
      },
      {
        heading: 'API features without writing code',
        paragraphs: [
          'The parameter panel covers the whole modern surface: streaming, tool and function calling — including sending tool results back for the follow-up turn — JSON mode, JSON-schema structured output, stop sequences, seed, top_p, penalties, reasoning effort. An extra_body field absorbs anything a provider supports that does not fit a named control. Each provider tab adapts to that provider\u2019s real parameters: value ranges, effort options, provider-only flags like Inception\u2019s diffusing switch, OpenRouter\u2019s top_k, min_p and attribution headers. The point is that feature testing should not require writing a script first — the script is for after you know the feature works.',
        ],
      },
      {
        heading: 'Debugging with receipts',
        paragraphs: [
          'When a request misbehaves, the playground shows the exact request it sent next to the raw response it got, which is the pair every support thread eventually asks for. One click copies the request as cURL, Python or JavaScript, so moving from "it works here" to "it works in my codebase" is a paste, not a translation exercise. And because conversations are provider-portable, you can send the same thread to a different provider and compare answers and speed side by side without rebuilding the context — the fastest way I know to answer "would switching be worth it?"',
        ],
      },
      {
        heading: 'Custom providers, auto-detected',
        paragraphs: [
          'The Custom tab accepts a partial base URL such as api.example.com, a full endpoint, a cURL command copied straight from a provider\u2019s docs, or just a key with a recognizable prefix. From any of those it works out the likely /v1 variants, tests Bearer, x-api-key, api-key and query-string authentication, reads the model list, and checks whether the server wants max_tokens or max_completion_tokens — the exact failure that ate my evening once. A log shows each detection step, everything it fills in stays editable under Advanced, and a dropdown of known endpoints (Groq, Mistral, DeepSeek, xAI, Fireworks, Cerebras, SambaNova, DeepInfra, Hyperbolic, NVIDIA NIM, Perplexity, Moonshot, Cohere, Ollama, LM Studio and more) short-circuits the common cases.',
        ],
      },
      {
        heading: 'Local models count too',
        paragraphs: [
          'The same interface speaks to servers on your own machine: Ollama, LM Studio, vLLM and llama.cpp. The gotchas are named in the open — Ollama needs its origin flag set so the page is allowed to reach it, and Safari blocks http://localhost from secure pages, so one browser will behave differently than another for reasons that have nothing to do with your model. A playground that pretends local servers "just work" is setting you up for a bad evening; this one writes the flags on the card.',
        ],
      },
      {
        heading: 'Where the key lives',
        paragraphs: [
          'Requests go directly from your browser to the provider you choose. There is no server in between and no analytics — the playground never sees your traffic, because your browser is the client. Keys stay in the browser too, with three storage choices: remembered on this device, kept for the current tab only, or encrypted with a passphrase — and the passphrase cannot be recovered, which is the property you want from a passphrase. The matching advice is on the card as well: use a playground like this on a device you trust, because a browser tool can keep a key out of my hands, not out of the hands of whoever else is on that machine.',
        ],
      },
      {
        heading: 'The honest limits',
        paragraphs: [
          'Some providers block browser requests outright with CORS, and when that happens you see a network-or-CORS message — it is the provider\u2019s setting, and no client-side tool can or should bypass it. Probes spend real quota, as stated. Provider APIs drift, which is why extra_body exists and why the raw response is always one glance away. None of these are bugs I plan to "fix"; they are the edges of doing this honestly from a web page, stated where you will actually read them.',
        ],
      },
      {
        heading: 'Why it fits next to this site',
        paragraphs: [
          'ShareOnWeb\u2019s rule is that the work happens in your browser, and this playground is that rule applied to the one job where your browser is genuinely the right client: talking to an API with your own key. In the catalog here, [API Tester](/api-tester) covers the general request-and-inspect case, and [the developer bench](/blog/the-developer-bench) collects the whole drawer; the playground is the specialist for chat completions, with the benchmarks and the auto-detection that a general tester does not carry. Open it, paste the key you were about to debug in a terminal, and let the tab do the ritual.',
        ],
      },
    ],
  },
  {
    slug: 'strip-an-endless-strip-of-tiny-games',
    title: 'Strip: an endless strip of tiny games',
    description:
      'An endless strip of tiny games: scroll, play for half a minute, scroll again. No ads, no accounts, no server — saves, trophies and the Daily Pick all live on your own device.',
    date: '2026-12-17',
    readingMinutes: 5,
    intro:
      'The tiny games I liked were all trapped inside big apps: one game, five popups, an ad every two minutes, and a login screen asking for my email before it let me pop a single balloon. [Strip](https://harshvardhan9084.github.io/strip) is the opposite — one dark little page, an endless strip of cartridges, scroll down and the next game slides in. Get bored, scroll again. That is the entire tutorial, and it fits in one sentence on purpose.',
    sections: [
      {
        heading: 'The strip itself',
        paragraphs: [
          'You scroll, a game shows up, you play for half a minute, you scroll again — the name is literal. Around 52 cartridges sit on the strip, and they sort into honest families. The classics: Snake, Mini 2048, Mini Sudoku, Minesweeper, Breakout, Pong Duel, Slide Puzzle, Lights Out, Memory Match, Blockfall, Whack-a-Mole, XOX. Quick hits: Reaction Time, Type Speed, Color Snap, Balloon Pop, Stack Tower, Plinko, Rhythm Tap. Slow burns: Tower Defense, Kingdom, Trading Post, Ant Colony, Garden, Tiny Aquarium, Artillery Duel. Puzzles: Code Breaker, Crate Push, Drop Four, Unscramble, Quick Trivia. Words and cards: Lexicle, Blackjack 21 — virtual chips only, no real money ever. Dice and nerve: Dice Pig, five turns of bank-the-pot-before-the-1-burns-it. Toys and fidgets with something real to do: Kaleidoscope, Etch Pad, Tone Pad, Breathe, Color Lab. Every cartridge gives something back — a score, a save, a skill, or something worth looking at.',
        ],
      },
      {
        heading: 'One meta-game underneath',
        paragraphs: [
          'Everything feeds a single XP system: settling a run, a new best, a trophy, the Daily Pick, even pinning a favorite pays a floating chip. Crossing a level boundary triggers a full-screen ceremony and a new title on the way from FRESH FOAM through BUTTON TESTER toward ARCADE IMMORTAL. The economy is built so browsing cannot out-farm playing: settle XP caps per day, and a "new best" only pays when the best actually got better. The trophy case shows the three trophies you are nearest to with honest progress bars, because "almost there" is the strongest pull there is — and event trophies, the night-owl hours and record revisits, are never faked into percentages they do not have.',
        ],
      },
      {
        heading: 'The Daily Pick',
        paragraphs: [
          'One cartridge a day, the same one for everyone, picked from the date itself — no server, no account, no way to argue with it. Runs on the pick earn double toward your best, and the doubled value is what stays in your best. The case recaps your week — which picks you played and the ones you let slip — and lays the whole month out on a calendar: played days glow, the current day wears a dashed ring until you have played it, and days older than the play log are marked "not on record" instead of invented. A new pick lands at your local midnight, even mid-session.',
        ],
      },
      {
        heading: 'Your saves are yours',
        paragraphs: [
          'Scores, saves, trophies, streaks and XP live on your device — I cannot see them, and neither can anyone else, because there is no server to see them on. Settings carries the exit door too: export everything as one JSON file, import it on any device, and pick up exactly where you left off, with device settings staying put on import. The honest scope of every convenience is written next to it: the daily nudge is a local notification that only functions while the app is open — there is no push server — and if you revoke its permission in the browser, the settings page says so instead of pretending the nudge still works. No leaderboards, no streak-shaming; a trophy is a conversation between you and the shelf.',
        ],
      },
      {
        heading: 'Offline, like a console',
        paragraphs: [
          'Install it — a PWA, which is a fancy way of saying it installs like a normal app and runs without internet. Once it has run with a connection once, it works fully offline from then on: flight mode, metro tunnels, wifi that died mid-month. Under the hood it is plain HTML, CSS and JavaScript — no frameworks, no build steps — and the whole thing can be read in an afternoon. That simplicity is not nostalgia; it is the same bet this site makes in [why every tool runs on your device](/blog/why-every-tool-runs-on-your-device): a thing that lives entirely on your machine cannot be taken away from you by a shutdown notice.',
        ],
      },
      {
        heading: 'Comfort is a setting',
        paragraphs: [
          'Fullscreen leads the controls, then one master volume for everything, haptic strength with three levels that demos itself when you tap, on-screen hop arrows with a left-handed flip, keep-screen-awake for long runs, and interface sounds kept separate from game audio. CRT skins — ICE frost-blue, Amber, Green phosphor, Violet — re-tint the entire console in one tap while games keep their own colors, and the chassis itself comes in DARK, OLED or LIGHT, with OLED being the true-black battery saver. The cartridge you are on wears a sparkline of your recent plays beside your best, and games that count moves or seconds show a visible "fewer wins" note so a downward line reads correctly — small thing, but a chart that lies about the direction of improvement is worse than no chart.',
        ],
      },
      {
        heading: 'Why it lives next to this site',
        paragraphs: [
          'Strip shares ShareOnWeb\u2019s spine: the work happens on your device, nothing watches, nothing gates, and the honest version of the limits is on the page. Where this site says a file never leaves your tab, Strip says a high score never leaves your device — same architecture, joystick attached. The PWA mechanics are the same ones [install it, keep it offline](/blog/install-it-keep-it-offline) walks through for the tools here. Open [the strip](https://harshvardhan9084.github.io/strip), scroll once, and see which cartridge catches you; my code is on [GitHub](https://github.com/harshvardhan9084) if you want to see how the console is wired.',
        ],
      },
    ],
  },
  {
    slug: 'q7-the-thin-shelves',
    title: 'The thin shelves: six tools, one rejection',
    description:
      'A page-number stamper and a metadata editor for PDFs, a Roman-numeral converter, a transfer-time calculator, a color-blindness check for your own images, and the honest answer to "what is my screen resolution".',
    date: '2026-12-13',
    readingMinutes: 4,
    intro:
      'A catalog earns its trust at the shelves that are thin, not the ones already full. PDF could compress, merge and split, but it could not stamp page numbers. Converters could not answer "what is XLVIII in numbers". Design had nothing that shows how a color-blind visitor sees your image. So six tools went to the thin shelves — and one candidate was rejected, which is the part worth reading first.',
    sections: [
      {
        heading: 'The tool I did not build',
        paragraphs: [
          'My first sketch for design was a gradient generator. Then I ran the check I run before writing any tool and found CSS Style Studio already draws gradients. Adding a second would have made the count go up and made the site worse: two tools that do one job is how tool sites rot, and the derived-not-duplicated rule exists exactly for that moment. So design got something the shelf genuinely lacked instead — more on that below. The rule is simple: a tool is judged by the job it covers, not the number it moves.',
        ],
      },
      {
        heading: 'The PDF pair',
        paragraphs: [
          '[Page Numbers](/pdf-page-numbers) stamps numbering onto every page, and it shows you your own first page with the stamp overlaid before you commit — top or bottom, left, center or right, margin and size in real PDF points, four formats from plain 1 to Page 1 of N, a skip-the-cover switch and a first-N cap. The numbering math is stated beside the preview so you can check it: three pages, "Page 1 of 3" lands on page 1, and a skipped cover still counts toward the total. [PDF Metadata](/pdf-metadata) is the answer to "why does this file still name its old author": all eight info fields read into an editable panel, every field clearable, one Blank-all switch for a clean copy, and after saving, the tool reloads the bytes it just wrote and shows what it read back — the proof is on the page, not in my word.',
        ],
      },
      {
        heading: 'The converters\u2019 two',
        paragraphs: [
          '[Roman Numerals](/roman-numerals) converts both ways over the range the notation actually covers, 1–3999, and says so instead of hiding it. The parser is strict on purpose: type VX and it explains that V never subtracts, not a generic "invalid input". Paste a list into batch mode and every line converts with its own error if it earns one. [Transfer Time](/transfer-time) answers the question every download bar hides: 50 GB at 100 Mbit/s is how long? The classic trap is named on the card — speeds are quoted in bits, sizes in bytes, 8 bits to the byte — and the result admits it is the best case, because protocol overhead eats real throughput.',
        ],
      },
      {
        heading: 'The design check and the device readout',
        paragraphs: [
          '[Color Blind Simulator](/color-blind) runs your image through protanopia, deuteranopia and tritanopia plus grayscale, each panel beside the untouched original, each downloadable as a PNG. The math is the published Machado matrices in linear RGB, computed per pixel on your own Canvas, and the page states plainly that the simulation is directional, not clinical — a design check, not a medical test. [Screen Info](/screen-info) is the honest version of "what is my screen resolution": screen, viewport, pixel ratio, the physical-pixel wallpaper hint, color depth, cores and memory where the browser exposes them, all read after the page mounts and live-updating as you resize, stored nowhere.',
        ],
      },
      {
        heading: 'How the six pair with the rest',
        paragraphs: [
          'A thin-shelf tool earns its slot twice: once for the job it covers, once for the workflows it completes. Page Numbers finishes what the compress-merge-split trio starts, so a scanned stack goes in raw and comes out numbered, cleaned and ordered. Roman Numerals sits next to [the developer bench](/themes/developer), where copyright pages, outline numbering and edition years keep needing XLVIII. Transfer Time pairs with the file shelf — before moving something by [peer-to-peer share](/share), you can know whether it is a coffee break or a lunch break. Color Blind Simulator belongs to the design shelf as a pre-flight check before palettes ship, and Screen Info pairs with [what a website can see about you](/blog/what-a-website-can-see-about-you): your device reads the web, and the web reads your device — these are the two halves of that conversation.',
        ],
      },
      {
        heading: 'What they cost your privacy',
        paragraphs: [
          'These six never talk to a server at all — they sit in the lane the privacy band on every page names, computed entirely in your tab. The rest of the catalog splits between tools that make one stated server stop and tools that open live rooms; every page states which lane it runs in. The two PDF tools carry exactly one localStorage key between them (the stamp panel\u2019s remembered choices), and the other four keep none. Growth follows the same rule that killed the gradient sketch — thin shelves first, jobs over counts — and the [feature-request page](/feature-request) is where the strongest arguments land. [How the catalog is organized](/blog/how-the-catalog-is-organized) explains why the shelves are shaped this way at all.',
        ],
      },
    ],
  },
]
