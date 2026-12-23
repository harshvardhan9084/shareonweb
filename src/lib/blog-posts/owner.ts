// Owner-authored posts: the thin-shelves essay plus the four sibling-project
// essays (Web Scope, LLM API Playground, Repeat Rank, Strip), and every batch
// launch essay since Q12. The launch format is one tool per story per day
// (the format the Dec 28 verdict essay promised): the Q12-Q19 essays run
// Dec 23 through Jan 2, and Q20's five (the book pile, the screenplay
// contract, the database sketch, the specimen sheet, the inbox format) run
// Jan 3 through Jan 7, one story each, single-topic by rule.
// Every essay is written from the project's own self-description and speaks
// as me (Harsh). Evergreen rules apply: how things work, never when they
// changed.

import type { BlogPost } from '../blog-types'

export const ownerPosts: BlogPost[] = [
  {
    slug: 'q7-the-thin-shelves',
    title: 'The tool I refused to build',
    description:
      'I had a gradient generator sketched and ready until the dedup check found CSS Style Studio already owned the job. What went up instead: PDF page numbers and metadata, Roman numerals, transfer time, a color-blindness check, and a screen readout.',
    date: '2026-12-21',
    readingMinutes: 5,
    intro:
      'The most useful thing I shipped this month is a tool that does not exist. I had a gradient generator sketched: color stops, an angle dial, a live preview, the usual panel. One quiet evening would have finished it. Then I ran the check I run before anything lands on this site, typed gradient into my own search, and found [CSS Style Studio](/css-tools) already drawing gradients with more patience than my sketch would have had. The sketch went in the bin. That refusal turned into the question this whole batch answers: does the catalog need this, or does it just make the count go up?',
    sections: [
      {
        heading: 'Why two gradient tools would make the site worse',
        paragraphs: [
          'Tool sites die politely. A hundred pages appear, each doing half of something, none worth bookmarking, and visitors quietly learn that the site is a maze. I have watched it happen to directories I liked, and I did not want to be next. So the rule here is derived, not duplicated: a candidate survives only if it covers a job nobody else on the shelves covers. The gradient generator failed that test, and the design shelf got the thing it was genuinely missing instead: a way to see your own images the way a color-blind visitor sees them.',
        ],
      },
      {
        heading: 'The stamp you can see before you trust it',
        paragraphs: [
          'PDF could compress, merge and split here for a long time, but it could not put page numbers on a stack. [Page Numbers](/pdf-page-numbers) does that one job, and it does it in an order I insist on: before it commits anything, it renders your own first page with the stamp overlaid, so you are approving a proof and not my description of one. Top or bottom, left, center or right, margins and sizes in real PDF points, four formats from plain 1 to Page 1 of N, a skip-the-cover switch. The counting math sits beside the preview on purpose: three pages means page 1 of 3 on the first one, and a skipped cover still counts toward the total. It remembers your choices in this browser under one key, which is the only thing this batch writes anywhere.',
          'Then there is the question everyone has asked about somebody else’s PDF: why does it still name the old author? [PDF Metadata](/pdf-metadata) reads all eight info fields into an editable panel, lets you clear each one or blank the lot, and after saving it reloads the bytes it just wrote and shows you what it read back. The proof lands on the page instead of in my word.',
        ],
      },
      {
        heading: 'Numbers that argue back',
        paragraphs: [
          '[Roman Numerals](/roman-numerals) converts both ways across 1 to 3999, which is the whole range the notation actually covers, and the page says so instead of hiding it. The parser is strict on purpose: type VX and it explains that V never subtracts, rather than shrugging invalid input at you. Paste a list into batch mode and every line converts, each earning its own error if it has one. Copyright pages, outline numbering, edition years, the whole attic of print formatting, handled.',
          '[Transfer Time](/transfer-time) answers the question every download bar hides: 50 GB at 100 Mbit/s, how long? The trap is named on the card, because speeds are quoted in bits, sizes are quoted in bytes, and there are eight bits to a byte. The result also admits it is the best case, since real throughput loses some to protocol overhead. A calculator that pretends the internet is frictionless is wrong every time it is used.',
        ],
      },
      {
        heading: 'Two checks for eyes and screens',
        paragraphs: [
          '[Color Blind Simulator](/color-blind) is the tool the rejected gradient sketch paid for. It runs your image through protanopia, deuteranopia and tritanopia plus grayscale, each panel beside the untouched original, each downloadable. The math is the published Machado matrices in linear RGB, computed per pixel on your own Canvas. The page also states plainly that this is a design check and not a clinical instrument: if the question is about your eyes, the answer is a doctor, not a website.',
          '[Screen Info](/screen-info) is the straight version of what is my screen resolution. Screen, viewport, pixel ratio, color depth, cores and memory where the browser exposes them, updating live as you resize. It stores nothing, because that question has never once needed a database.',
        ],
      },
      {
        heading: 'The part I keep',
        paragraphs: [
          'The evening I spent on the sketch was not wasted; it taught me the question. Every candidate since has faced it, and every so often a sketch still goes in the bin, which is how it should be. If you spot a shelf that is still thin, [tell me](/feature-request). The strongest arguments have been landing there lately, and that is exactly how this batch got chosen.',
        ],
      },
    ],
  },
  {
    slug: 'llm-api-playground-test-ai-apis-in-the-browser',
    title: 'LLM API Playground: test an AI key without a terminal',
    description:
      'Paste a key, pick a provider, and test streaming, tool calling, structured output and latency straight from the browser. Requests go browser to provider; the key stays on your device.',
    date: '2026-12-10',
    readingMinutes: 6,
    intro:
      'Every AI key I have ever been handed came with the same ritual. Find the docs. Paste a cURL command into a terminal. Watch it fail because the endpoint wants max_completion_tokens instead of max_tokens. Re-read the auth section. Try again. [LLM API Playground](https://harshvardhan9084.github.io/llm-api-playground/) is my answer to that ritual: paste a key, pick a provider, start testing, all in one tab, with nothing to install and no analytics watching you do it.',
    sections: [
      {
        heading: 'Which models actually work',
        paragraphs: [
          'The first question with any key is which models it can reach. The playground fetches the model list, then runs a live probe, a tiny real request to each model, and marks every one as working, rate-limited or billing-blocked, unavailable, or error. Pick from the dropdown and go. The probes cost real quota: each one is a genuine 16-token request, the site says so, and the probe ceiling stays low by default for providers that expose hundreds of models. A dropdown that says forty models work beats a docs page that says "most models" every time.',
        ],
      },
      {
        heading: 'The speed question, measured properly',
        quote: 'A stopwatch in your own tab is a different genre from a latency claim in a slide deck.',
        paragraphs: [
          'Every run is timed: time to first token, total time, tokens per second, and the usage breakdown including reasoning tokens and cached tokens. The repeat-N benchmark runs the same prompt several times and reports min, median, p90, max and mean, because a single lucky sample tells you nothing and a median tells you almost everything. The runs table exports to CSV when you want the numbers in a spreadsheet next to whatever else you are comparing. Provider marketing quotes latencies from clean rooms. Yours will not be a clean room.',
        ],
      },
      {
        heading: 'The whole modern surface, no script required',
        paragraphs: [
          'The parameter panel covers the modern API surface: streaming, tool and function calling, including sending tool results back for the follow-up turn, JSON mode, JSON-schema structured output, stop sequences, seed, top_p, penalties, reasoning effort. An extra_body field absorbs anything a provider supports that does not fit a named control. Each provider tab adapts to that provider\u2019s real parameters: value ranges, effort options, provider-only flags like Inception\u2019s diffusing switch, OpenRouter\u2019s top_k, min_p and attribution headers. Feature testing should not require writing a script first. The script is for after you know the feature works.',
        ],
      },
      {
        heading: 'Debugging with receipts',
        paragraphs: [
          'When a request misbehaves, the playground shows the exact request it sent next to the raw response it got, which is the pair every support thread eventually asks for. One click copies the request as cURL, Python or JavaScript, so moving from "it works here" to "it works in my codebase" is a paste, not a translation exercise. Conversations are provider-portable too: send the same thread to a different provider and compare answers and speed side by side without rebuilding the context. That is the fastest way I know to answer whether switching would be worth it.',
        ],
      },
      {
        heading: 'Point it at anything',
        paragraphs: [
          'The Custom tab accepts a partial base URL such as api.example.com, a full endpoint, a cURL command copied straight from a provider\u2019s docs, or just a key with a recognizable prefix. From any of those it works out the likely /v1 variants, tests Bearer, x-api-key, api-key and query-string authentication, reads the model list, and checks whether the server wants max_tokens or max_completion_tokens. Yes, that is the exact failure that ate my evening once. A log shows each detection step, everything it fills in stays editable under Advanced, and a dropdown of known endpoints (Groq, Mistral, DeepSeek, xAI, Fireworks, Cerebras, SambaNova, DeepInfra, Hyperbolic, NVIDIA NIM, Perplexity, Moonshot, Cohere, Ollama, LM Studio and more) short-circuits the common cases.',
        ],
      },
      {
        heading: 'Local models count too',
        paragraphs: [
          'The same interface speaks to servers on your own machine: Ollama, LM Studio, vLLM and llama.cpp. The gotchas are named in the open. Ollama needs its origin flag set so the page is allowed to reach it. Safari blocks http://localhost from secure pages, so one browser will behave differently than another for reasons that have nothing to do with your model. A playground that pretends local servers just work is setting you up for a bad evening. This one writes the flags on the card.',
        ],
      },
      {
        heading: 'Where the key lives',
        paragraphs: [
          'Requests go directly from your browser to the provider you choose. There is no server in between and no analytics; the playground never sees your traffic because your browser is the client. Keys stay in the browser as well, with three storage choices: remembered on this device, kept for the current tab only, or encrypted with a passphrase. The passphrase cannot be recovered, which is the property you want from a passphrase. The matching advice sits on the card: use a playground like this on a device you trust, because a browser tool can keep a key out of my hands, not out of the hands of whoever else is on that machine.',
        ],
      },
      {
        heading: 'The limits, stated where you will read them',
        paragraphs: [
          'Some providers block browser requests outright with CORS, and when that happens you see a network-or-CORS message. It is the provider\u2019s setting, and no client-side tool can or should bypass it. Probes spend real quota, as stated. Provider APIs drift, which is why extra_body exists and why the raw response is always one glance away. None of these are bugs I plan to fix. They are the edges of doing this from a web page at all, written where you will actually read them.',
        ],
      },
      {
        heading: 'Why it belongs on this shelf',
        paragraphs: [
          'The rule on ShareOnWeb is that the work happens in your browser, and this playground is that rule applied to the one job where the browser is genuinely the right client: talking to an API with your own key. In the catalog here, [API Tester](/api-tester) covers the general request-and-inspect case, and [the developer bench](/blog/the-developer-bench) collects the whole drawer; the playground is the specialist for chat completions, with the benchmarks and the auto-detection that a general tester does not carry. So the next time someone hands you a key, skip the ritual. Paste it, pick a provider, and let the tab do the typing.',
        ],
      },
    ],
  },
  {
    slug: 'repeat-rank-my-second-site',
    title: 'Repeat Rank, my second site: exam guesswork, quantified',
    description:
      'AKTU previous-year papers parsed question by question since 2007, ranked by how often they genuinely come back, with the year-wise proof shown and an AI teacher that explains in English or Hinglish.',
    date: '2026-12-06',
    readingMinutes: 5,
    intro:
      'I built ShareOnWeb because too many tools demand an upload for a job the browser can do. I built my second site, [Repeat Rank](https://repeatrank.app), because too many students study from guesswork. Every AKTU student already knows the papers repeat. The "imp questions" circulate as photocopied booklets and Telegram PDFs, seniors swear by them, and the whole thing runs on faith. Nobody ever quantified it. Repeat Rank parses every previous-year paper into a question-level database, matches the repeats across years, and turns the pattern into a ranked, receipt-backed score, for every subject, free.',
    sections: [
      {
        heading: 'What it actually does',
        quote: 'Where the booklet says trust me, Repeat Rank says here are the years.',
        paragraphs: [
          'Every PYQ from 2007 to 2026 is parsed question by question, then matched across years and scored by how often it genuinely reappears. That covers B.Tech, B.Pharm, MBA and MCA, the four courses across roughly 50 streams that AKTU\u2019s 750+ affiliated colleges teach. Every rank carries its year-wise proof: "Asked 6x since 2019, with 2021, 2022 (x2), 2025, 2026" sits right under the question, with an RR score beside it.',
        ],
      },
      {
        heading: 'How the pattern is measured',
        paragraphs: [
          'The pipeline is worth understanding, because the proof is the product. Each paper is broken into individual questions, not page ranges, questions, and each question becomes a row that remembers its exam, year, semester and subject. Matching runs across the whole database: when the same question surface appears in multiple years, those rows bind into one ranked entry whose score grows with each genuine reappearance. The proof travels with the rank, so the number on screen and the evidence for it never live in different places. A score you cannot audit is a horoscope, and students have enough of those already.',
        ],
      },
      {
        heading: 'Six tools on one engine',
        paragraphs: [
          'The score is the headline, but the engine powers a full study set. The Next Predicted Paper is generated in AKTU\u2019s exact format, section structure, marks distribution, internal choices, sampled from the highest-probability questions and framed as a high-probability practice set, never a guarantee. The classic Important Questions lists are data-backed instead of guesswork, weighted by marks, so you know what an 8-marker needs versus a 2-marker. The raw PYQ archive is browsable by year, semester and subject, free PDFs, no login walls. And Kal Paper Hai is the night-before cram pack: the tightest set of highest-repetition questions ordered by expected marks return per hour of study, built for the 2 a.m. panic we have all been through.',
        ],
      },
      {
        heading: 'The AI teacher',
        paragraphs: [
          'The same platform carries a personal AI teacher that knows your course, branch, semester and subject code from the latest A/B-series syllabus and the real marking scheme. It teaches the way you learn, step-by-step or exam-sharp, in English or Hinglish, and it re-explains until it clicks, any time, unlimited, free. The senior who turns a night of panic into a plan is now built into the site and never charges a rupee.',
        ],
      },
      {
        heading: 'What it will not do',
        paragraphs: [
          'It will not promise questions. The predicted paper is a practice set built from repetition, and a paper-setter with a fresh mind can always surprise a hall full of people who studied only the pattern. The site says this on the paper itself. It will not gate the archive behind a login either: a student who wants to ignore the rankings and just read the papers should be able to. And it does not pretend the booklet was useless. The booklet was right that the papers repeat; it simply never showed which ones, and that gap is the whole product.',
        ],
      },
      {
        heading: 'Why I built it the same way as this site',
        paragraphs: [
          'The two sites share a spine. Proof under every claim: Repeat Rank shows the year-wise evidence under every rank the way ShareOnWeb\u2019s tools state their limits on the page. Free with no gate: every feature costs Rs 0, forever, the same way these tools run with no account. Edges on the record: the predicted paper is practice, not a promise, the same way [the AI shelf here](/themes/ai) states exactly where your text goes. I would rather ship a tool that says what it cannot do than one that implies everything.',
        ],
      },
      {
        heading: 'If you know a student',
        paragraphs: [
          'Repeat Rank opens course by course, free for every student, at [repeatrank.app](https://repeatrank.app). Pick a subject and look at any ranked question\u2019s year list; the exam-week workflow that pairs it with this site is in [Built for exam week](/blog/built-for-exam-week), and my code lives on [GitHub](https://github.com/harshvardhan9084). If you know an AKTU student drowning in an unranked "imp questions" PDF, send them the link. That PDF is 19 years of repetition with the pattern still buried in it; the whole site exists to dig the pattern out.',
        ],
      },
    ],
  },
  {
    slug: 'web-scope-instrument-panel-for-your-device',
    title: 'Web Scope: your device, measured, in plain language',
    description:
      'One page that reads out everything your browser can see about your machine: 376 parameters, a live frame-timing trace, zero network requests. Open source, and every number shows the API path it came from.',
    date: '2026-12-16',
    readingMinutes: 6,
    intro:
      'My laptop has an About screen. My phone has one. The browser, the place I actually spend the working day, collects hundreds of signals about the machine it runs on and shows me almost none of them. When I wanted to know what my browser could see, the answer was a spec sheet and a console. I found that ridiculous, so I built [Web Scope](https://harshvardhan9084.github.io/web-scope): one readable page that measures your device, live, in plain language, and keeps everything on it.',
    sections: [
      {
        heading: 'What is on the panel',
        paragraphs: [
          'Web Scope reads 376 parameters across 21 categories. Platform and engine build, the screen and how it refreshes, what the GPU reports about itself through both WebGL and WebGPU, battery state, which cameras and microphones are attached, codec and DRM support, the network class and round-trip time, storage quotas, the local font sweep, timezone and locale, permission states, passkey support. A few of these have obvious answers. Most do not, and a couple surprised me after ten years of building for the web.',
          'Every value on the page carries three things beside it: a name a person can read, the raw API path the number came from, and a short note about the quirks. The API path matters most. An instrument that hides how it measured something is a rumor generator, so the raw call sits next to every reading. If Web Scope tells you your display runs at 120 Hz, you can click through to the exact call that counted the frames.',
        ],
      },
      {
        heading: 'Two views and one search box',
        paragraphs: [
          'Most people want the headline facts, so the landing view is Highlights: about eighty of the most interesting values as big readable tiles, grouped into clusters like display and graphics, hardware and sensors, security and capabilities. Five seconds, answer found, done. The second view, All parameters, is the complete instrument panel: every probe grouped by category, with a scroll-spy rail and per-category progress, for the sessions where eighty answers are not enough.',
          'Both views share one control bar. Search matches human-readable names, raw API paths, and the resolved values themselves, so 1080, vulkan and passkey all land somewhere useful. Multiple words combine with AND, a slash focuses the box, Escape clears it, and searching in Highlights widens to All parameters until you clear the box, then puts you back where you were. Any tile is a button too: click one and the full card behind that value expands and flashes, so a headline number always knows how to show its work.',
        ],
      },
      {
        heading: 'The little graph in the hero',
        paragraphs: [
          'The panel in the hero looks like decoration and refuses to behave like it. It renders your display\u2019s actual frame cadence, sampled from requestAnimationFrame deltas. The jagged spike you see while a scan runs is real frame jitter as the 376 probes execute, the sweep line marks the scan in progress, and once measurement settles the trace keeps streaming your refresh timing live. On a stable 60 Hz display it flattens into a near-solid line. On a busy or throttled machine you watch your own frame pacing wobble, with the measured refresh rate printed in the corner. I kept this panel because it makes one point better than any paragraph can: everything on the page is measured, and the proof moves.',
        ],
      },
      {
        heading: 'Zero network, on purpose',
        paragraphs: [
          'The page makes no network requests at all. No analytics, no font CDN, no IP lookup, no STUN servers. The WebRTC probe gathers local candidates only, with its server list explicitly empty. This is checkable in ten seconds: open DevTools, open the Network tab, reload, and watch the tab stay silent after load. There are no cookies and no accounts. The only items Web Scope persists are your theme and view preferences in localStorage, and clearing site data removes them.',
          'It also never calls an API that triggers a permission prompt. No camera, no microphone, no notifications, no local-font dialog. It reads only what browsers disclose freely, because an instrument that pokes the user changes the thing it is measuring.',
        ],
      },
      {
        heading: 'A measurement page should not scream at you',
        paragraphs: [
          'The genre this page belongs to has a bad habit: red banners announcing that you have been fingerprinted, as if the browser knowing its own screen size were a breach. Web Scope is deliberately calm. Values carry neutral status labels, quirks get plain notes, and nothing is framed as a warning, because everything the page shows is information every site you visit already receives. The only difference is direction. Here it is shown to you instead of about you. The receiving end of that exchange is covered in [what a website can see about you](/blog/what-a-website-can-see-about-you); Web Scope is the same facts held up to a mirror.',
        ],
      },
      {
        heading: 'Who actually uses it',
        paragraphs: [
          'QA engineers filing a device report for a rendering bug. Support desks tired of asking which browser someone has and getting "the internet one". Developers chasing a quirk that only shows up on one GPU or one refresh rate. Buyer\u2019s-doubt moments: is this laptop panel actually 120 Hz, does this browser really support passkeys here. And the simply curious, who turned out to be the largest group and the reason I built it at all. The answer to "what exactly is my browser doing" should not require reading a spec sheet first.',
        ],
      },
      {
        heading: 'How it sits next to this site',
        paragraphs: [
          'On ShareOnWeb, [Screen Info](/screen-info) is the quick answer: screen, viewport, pixel ratio, cores and memory class, read live after the page mounts and stored nowhere. Web Scope is what you reach for when the quick answer is not enough: the full panel, the trace, the search, and an export that writes a webscope-report.json locally so a report can travel without a server. The philosophy underneath is the one [every tool on this site runs on](/blog/why-every-tool-runs-on-your-device): measurement that happens on your device needs no permission from mine. The source is on [GitHub](https://github.com/harshvardhan9084/web-scope), and since the page prints the API path behind every number, you can check my work call by call.',
        ],
      },
    ],
  },
  {
    slug: 'strip-an-endless-strip-of-tiny-games',
    title: 'Strip: one long strip of tiny games',
    description:
      'An endless strip of tiny games: scroll, play for half a minute, scroll again. Around 52 cartridges across seven families, no ads, no accounts, no server; saves, trophies and the Daily Pick all live on your own device.',
    date: '2026-11-24',
    readingMinutes: 6,
    intro:
      'The tiny games I liked were all trapped inside big apps. One game, five popups, an ad every two minutes, and a login screen asking for my email before it let me pop a single balloon. [Strip](https://harshvardhan9084.github.io/strip) is my answer to that: one dark little page, an endless strip of cartridges, scroll down and the next game slides in. Get bored, scroll again. That is the entire tutorial, and it fits in one sentence on purpose.',
    sections: [
      {
        heading: 'The strip is the design',
        paragraphs: [
          'You scroll, a game shows up, you play for half a minute, you scroll again. The name is literal. Around 52 cartridges sit on the strip, and they sort into loose families. The classics: Snake, Mini 2048, Mini Sudoku, Minesweeper, Breakout, Pong Duel, Slide Puzzle, Lights Out, Memory Match, Blockfall, Whack-a-Mole, XOX. Quick hits: Reaction Time, Type Speed, Color Snap, Balloon Pop, Stack Tower, Plinko, Rhythm Tap. Slow burns: Tower Defense, Kingdom, Trading Post, Ant Colony, Garden, Tiny Aquarium, Artillery Duel. Puzzles: Code Breaker, Crate Push, Drop Four, Unscramble, Quick Trivia. Words and cards: Lexicle, Blackjack 21, played with virtual chips only, no real money ever. Dice and nerve: Dice Pig, five turns of bank-the-pot-before-the-1-burns-it. Toys and fidgets with something real to do: Kaleidoscope, Etch Pad, Tone Pad, Breathe, Color Lab. Every cartridge gives something back, whether a score, a save, a skill, or something worth looking at.',
        ],
      },
      {
        heading: 'One meta-game underneath',
        paragraphs: [
          'Everything feeds a single XP system: settling a run, a new best, a trophy, the Daily Pick, even pinning a favorite pays a floating chip. Crossing a level boundary triggers a full-screen ceremony and a new title on the way from FRESH FOAM through BUTTON TESTER toward ARCADE IMMORTAL. The economy is built so browsing cannot out-farm playing: settle XP caps per day, and a "new best" only pays when the best actually got better. The trophy case shows the three trophies you are nearest to, with progress bars on the real distance, because "almost there" is the strongest pull there is. Event trophies, the night-owl hours and record revisits, are never faked into percentages they do not have.',
        ],
      },
      {
        heading: 'The Daily Pick',
        paragraphs: [
          'One cartridge a day, the same one for everyone, picked from the date itself. No server, no account, no way to argue with it. Runs on the pick earn double toward your best, and the doubled value is what stays in your best. The case recaps your week, which picks you played and the ones you let slip, and lays the whole month out on a calendar: played days glow, the current day wears a dashed ring until you have played it, and days older than the play log are marked "not on record" instead of invented. A new pick lands at your local midnight, even mid-session.',
        ],
      },
      {
        heading: 'Your saves are yours',
        paragraphs: [
          'Scores, saves, trophies, streaks and XP live on your device. I cannot see them and neither can anyone else, because there is no server to see them on. Settings carries the exit door too: export everything as one JSON file, import it on any device, and pick up exactly where you left off, with device settings staying put on import. The scope of every convenience is written next to it. The daily nudge is a local notification that only functions while the app is open; there is no push server, and if you revoke its permission in the browser, the settings page says so instead of pretending the nudge still works. No leaderboards, no streak-shaming. A trophy is a conversation between you and the shelf.',
        ],
      },
      {
        heading: 'Offline, like a console',
        paragraphs: [
          'Install it. It is a PWA, which is a fancy way of saying it installs like a normal app and runs without internet. Once it has run with a connection once, it works fully offline from then on: flight mode, metro tunnels, wifi that died mid-month. Under the hood it is plain HTML, CSS and JavaScript, no frameworks, no build steps, and the whole thing can be read in an afternoon. That simplicity is the same bet this site makes in [why every tool runs on your device](/blog/why-every-tool-runs-on-your-device): a thing that lives entirely on your machine cannot be taken away from you by a shutdown notice.',
        ],
      },
      {
        heading: 'Comfort is a setting',
        paragraphs: [
          'Fullscreen leads the controls, then one master volume for everything, haptic strength with three levels that demos itself when you tap, on-screen hop arrows with a left-handed flip, keep-screen-awake for long runs, and interface sounds kept separate from game audio. CRT skins (ICE frost-blue, Amber, Green phosphor, Violet) re-tint the entire console in one tap while games keep their own colors, and the chassis comes in DARK, OLED or LIGHT, with OLED being the true-black battery saver. The cartridge you are on wears a sparkline of your recent plays beside your best, and games that count moves or seconds show a visible "fewer wins" note so a downward line reads correctly.',
        ],
      },
      {
        heading: 'Why it lives next to this site',
        paragraphs: [
          'Strip shares ShareOnWeb\u2019s spine: the work happens on your device, nothing watches, nothing gates, and the limits are written on the page. Where this site says a file never leaves your tab, Strip says a high score never leaves your device. Same architecture, joystick attached. The PWA mechanics are the same ones [install it, keep it offline](/blog/install-it-keep-it-offline) walks through for the tools here. Open [the strip](https://harshvardhan9084.github.io/strip), scroll once, and see which cartridge catches you. My code is on [GitHub](https://github.com/harshvardhan9084) if you want to see how the console is wired.',
        ],
      },
    ],
  },
  {
    slug: 'five-more-tools-on-the-shelves',
    title: 'I advertised a tool that did not exist',
    description:
      'My own search seeds promised a contrast checker for weeks while no such page existed. That embarrassment turned into five tools: contrast math you can check, a bill split that confesses its rounding, the CGPA conversion forms ask for, an SIP projection with its assumptions printed, and a URL teardown.',
    date: '2026-12-23',
    readingMinutes: 6,
    intro:
      'Last week I walked my own search page and found a promise I had forgotten to keep. The seed list, the small inventory of words people actually type, had been carrying “contrast checker” for weeks, and every click on it landed on a search page describing a tool I had never built. A catalog should fix that mismatch in the direction of the person typing, not the inventory, and it took me an embarrassingly long time to stop treating it as somebody else’s problem. The fix was not deleting the seed. The fix was building the thing, printing the math, and then looking at the four jobs that had been queuing behind it.',
    sections: [
      {
        heading: 'A verdict you can check yourself',
        paragraphs: [
          '[Contrast Checker](/contrast-checker) answers the accessibility question with the working left visible. Type a foreground and a background and the WCAG ratio computes on every keystroke from the published relative-luminance formula, both luminance values printed beside the score, because 4.52:1 with its L1 and L2 shown is checkable and 4.52:1 alone is a vibe. Four badges land at once: AA at 4.5:1, AAA at 7:1, AA large and UI components at 3:1. Then the pair gets read on real text, your own colors rendering a heading, a paragraph and a small chip row, so the large-text verdict is judged on large text and not a swatch.',
          'One deliberate refusal is printed where a quieter tool would hide it: alpha is not supported. A semi-transparent pair resolves to a different solid color depending on what sits underneath, so scoring the RGBA pair directly would grade a color nobody ships.',
        ],
      },
      {
        heading: 'The argument after dinner',
        paragraphs: [
          '[Bill Split & Tip](/bill-split) settles the argument the table has. Tip presets at 0, 5, 10 and 15 percent plus a custom figure, a table of one to fifty people, and per-person shares shown with and without the tip, because those are two different numbers and the check app blurs them. The part I care about is the rounding switch: round every share up and the tool states its own consequence, the overpay printed as a number beside the exact split. Rounding that hides its remainder is just a smaller lie. There is no currency symbol anywhere, because what the units are is your table’s business.',
        ],
      },
      {
        heading: 'The number every application form asks for',
        paragraphs: [
          '[CGPA to Percentage](/cgpa-percentage) exists because the conversion has no single formula: institutions publish their own, and a converter that picks one quietly is wrong for half its users. Four conventions ride the page: the AKTU circular’s (CGPA minus 0.75) times 10, CBSE’s 9.5, the plain linear 10, and a custom multiplier for the circular in your own drawer. Both directions convert live with the formula printed beside every result, and out-of-range inputs are refused with the limit named. The AKTU pairing is no accident; it is the same audience [Repeat Rank](/blog/repeat-rank-my-second-site) is built for, and the two live one shelf apart: the ranker for what to study, the converter for what the result is worth on a form.',
        ],
      },
      {
        heading: 'A projection that shows its assumptions',
        paragraphs: [
          '[SIP & Compound Growth](/sip-growth) projects what a fixed monthly habit turns into, and it keeps its assumptions where you can see them: monthly or lumpsum, an expected return, up to forty years, an optional yearly step-up, compounding at the stated convention, a year-by-year table and a chart that draws invested against value. The field I care most about is inflation: add a percent and the same end value reprints in today’s money, because a nominal crore and a real one are different numbers. The page calls the projection arithmetic, not advice, and it is.',
        ],
      },
      {
        heading: 'The string that arrives half-broken',
        paragraphs: [
          '[URL Parser](/url-parser) is the teardown bench for URLs that arrive broken in ways you can only half-see. Every part lands in its own row through the browser’s own URL API: protocol, host, port with the default named when absent, path segments as chips, and a query table where decoded and raw values sit side by side. Duplicate query keys are counted and listed instead of silently overwritten, and credentials are reported present or absent and never echoed, because a parser that echoes a password back is a leak with a UI. Editing runs both directions, and every rebuild gets re-checked by the same parser, so a broken rebuild is refused with the reason named. It belongs on [the developer bench](/blog/the-developer-bench), next to the other paste-inspect-move-on tools.',
        ],
      },
      {
        heading: 'The smallest promise a search box should keep',
        paragraphs: [
          'The seed list is clean now. Every word in it points at something that exists, which sounds like the least a search box should promise and took this long to be true. If the word you type lands on nothing, [tell me](/feature-request): that gap is how the next batch gets chosen.',
        ],
      },
    ],
  },
  {
    slug: 'the-seed-first-five',
    title: 'Three seconds early and twenty-five percent too fast',
    description:
      'A subtitle file that drifts is not broken, it is mistimed, and no shelf repaired it. That bench leads this batch: Subtitle Shifter, a GST calculator that runs both directions, an audio transcriber with one stated trip, a UTM builder that checks itself, and sunrise math that admits when the sun does not set.',
    date: '2026-12-24',
    readingMinutes: 6,
    intro:
      'The embarrassment from last week came back wearing a different word. I had cleaned “contrast checker” out of the search seeds, and there, two rows down, sat “gst calculator”, promising the same phantom. While I fixed that one I checked the whole list against the catalog, which is how most of this batch assembled itself. But the tool I want to talk about first is none of the five. It is a subtitle file that would not sit still.',
    sections: [
      {
        heading: 'Only the clock moves',
        paragraphs: [
          'It is an old and specific annoyance: the movie plays, the subtitles land three seconds before anyone speaks, and by the halfway mark they have drifted into a different film. The file is not damaged. It is mistimed, which is a different problem, usually from a re-encode that ran 25 percent faster than the print the subs were cut for, or a 23.976 file meeting a 25 fps player. [Subtitle Shifter](/subtitle-shift) takes an .srt or WebVTT paste and does two things, combinable: a shift in seconds, negative for earlier, and a speed scale by any factor, including as a fraction, so you can type 25/23.976 exactly the way the problem was described to you and read back the exact factor you used.',
          'The edges are stated, not swallowed. Cues pushed before zero are clamped and named. Unreadable blocks land in a warnings list with their line numbers. VTT positioning settings survive a VTT output and are named as dropped when the target is SRT, which has no such field. The words, line breaks and settings carry through as written; only the clock moves. It is [Add Subtitles](/video-subtitles)’s sibling, not its double: that bench attaches or burns a file into a video, this one repairs the file itself, and neither re-encodes a single frame.',
        ],
      },
      {
        heading: 'The tax question, in both directions',
        paragraphs: [
          '[GST Calculator](/gst-calculator) exists because the tax question splits in two and most answers only do one half. Adding tax to a base price is a multiplication. Removing it from a final price is a division by (1 + rate/100), and the back-of-the-envelope version that subtracts a percent of the total lands on a different, wrong number, because the tax was never added on top of itself. Both directions compute live at the slab presets or any custom rate, with the working multiplier printed so the arithmetic stays checkable. The split follows the toggle: intra-state shows CGST and SGST as equal halves, inter-state shows IGST whole. The page also names its limits in the same breath as its features: slabs are policy and move, your invoice’s rate always wins, and this is arithmetic at the rate you type, not filing advice.',
        ],
      },
      {
        heading: 'The recording that already exists',
        paragraphs: [
          '[Audio Transcriber](/transcribe) is the batch’s stated exception, and its page leads with it. The catalog had live dictation for months: [Voice Notes](/voice-notes) listens through the browser’s own speech engine, which stops at Chromium and at a live microphone. What it could not do was take a file that already exists: the lecture recording, the interview, the meeting export. This page does that one job. Drop a WAV, MP3, M4A, OGG, FLAC, AAC or WebM file up to 8 MB and it is read and previewed entirely on your device. Tick the consent line, asked fresh every visit, and it runs once: the audio bytes travel to the AI gateway for that single run, nothing about them is stored on the server or in your browser, and the transcript comes back as plain text to read, copy or download. No timestamps, no speaker labels, and accuracy is the accuracy you get: clean speech transcribes well, overlapping voices do not. The page prints that rather than hiding it.',
        ],
      },
      {
        heading: 'The link that tracks, checked like you would',
        paragraphs: [
          '[UTM Campaign Builder](/utm-builder) builds the link a campaign needs and then does the checking most builders skip. The base URL is validated through the browser’s own URL API, the five fields fill from presets or free text, and the parameter table shows every value raw beside decoded, so the space in a campaign name is visible both as %20 and as the space it becomes. The check I am proudest of is the duplicate one: a base URL that already carries utm_* parameters is flagged and the rebuild replaces them instead of stacking a second set, because a URL with two utm_source values tracks nothing reliably. A missing source or medium is warned about, since a tagged link without them is attribution theater. And the parse-back field takes any existing campaign link and fills the fields from it.',
        ],
      },
      {
        heading: 'The sun, from equations',
        paragraphs: [
          '[Sunrise & Sunset Times](/sun-times) computes the day’s schedule from the published NOAA solar equations, hand-written in the tab: no library, no lookup service, no network, which is why it works offline for any coordinates for any date a century out. Civil dawn and dusk, sunrise and sunset with refraction folded in, solar noon, day length, golden hour, every event in UTC and in your device’s timezone with the convention stated. The edge I care most about is the polar one: inside the Arctic circle in summer the honest answer is “the sun does not set today”, because the hour-angle equation has no solution, and most calculators paper over that with a fabricated time. Longyearbyen rides beside Delhi as the sample for exactly that reason.',
        ],
      },
      {
        heading: 'Four tabs and one stated trip',
        paragraphs: [
          'Four of the five never touch the network and keep nothing on your disk; the fifth says exactly where its bytes go, once, before you take it. The seed list is clean again, and if the word you type lands on nothing, [tell me](/feature-request). That is where the next one comes from.',
        ],
      },
    ],
  },
  {
    slug: 'five-jobs-nobody-owned',
    title: 'The quiet I needed, built from arithmetic',
    description:
      'One loud week made two tools: colored noise synthesized from math instead of recordings, and a breathing guide that will not drift when your phone locks. Behind them: a curl-to-fetch translator that never executes, a depreciation schedule that stops at salvage, and the shoe chart the unit converter was right to refuse.',
    date: '2026-12-25',
    readingMinutes: 6,
    intro:
      'There was a week this month when I needed quiet and could not buy it. Roadwork outside, a fan humming two notes off, the kind of background that turns every sentence into work. The white-noise tracks I found were recordings somebody made somewhere: compressed, looped, provenance unknown, and I caught myself wondering what else was inside the file. That wondering, plus a breathing app whose clock drifted the moment my phone locked, is how two tools in this batch were born. The other three came from the usual discipline: read every shelf, name the jobs, refuse the ones the catalog already answers. Five candidates died in that pass, and I would rather say so than pretend the shelves were empty.',
    sections: [
      {
        heading: 'Noise with a provenance',
        paragraphs: [
          '[Noise Generator](/noise-generator) makes masking sound the way the word implies: white from uniform random samples, pink through the published Paul Kellet filter, brown by leaky integration, computed sample by sample into a five-second buffer and looped through WebAudio when you press play. No audio files download, nothing streams, and the provenance of the sound is code you can read. The scope is stated where it belongs: this page synthesizes colored noise and nothing else, no rain, no waves, no recorded soundboards, because the moment a page ships recordings it also ships their provenance problem, and I had had enough of that problem to last a year. A volume dial, mid-play color swaps, and a sleep timer that stops at 15 to 60 minutes on a timestamp countdown, so a locked phone still stops on time. The loop seam is named instead of hidden, because pretending a loop has no seam is the kind of small dishonesty that spreads.',
        ],
      },
      {
        heading: 'Paced by the clock that does not drift',
        paragraphs: [
          '[Breathing Guide](/breathing-guide) runs the patterns people search by name: box 4-4-4-4, 4-7-8, resonant 5.5-5.5, plus a custom panel where a phase set to zero is skipped and the sequence is shown before you start. A disc scales with the phase, and the timing runs the same discipline every clock on this site runs: performance.now() timestamps inside a requestAnimationFrame loop. That detail is not pedantry. An interval-counter timer drifts exactly when a phone locks its screen, which is when someone is most likely to be mid-breath, and that is precisely where the old app lost me. An optional soft tone marks phase changes, synthesized and off by default. The health line sits on the page, not in a footnote: this is a pacing aid, not medical advice, some patterns make people dizzy, and stopping is the right answer to dizziness.',
        ],
      },
      {
        heading: 'The sentence in the docs',
        paragraphs: [
          '[Curl to Fetch](/curl-to-fetch) exists because of a sentence I kept hearing: the docs give a curl command and I need the fetch call. The translation is a text-to-text parse, and the command is never executed, because [API Tester](/api-tester) is the bench that sends requests and a page that quietly fired yours with your token in it would be a privacy lie with a pretty interface. The parser reads the everyday grammar: methods, repeated headers, the -d family, -F multipart, -u auth, quoted strings, backslash continuations, so a command copied straight from documentation pastes in as-is. Flags that need no translation are named with their reasons, the two that cannot translate honestly are stated as differences, and unknown flags land in a warnings list with the flag named, never dropped silently. A converter that eats a flag produces code you cannot trust.',
        ],
      },
      {
        heading: 'The schedule that stops at salvage',
        paragraphs: [
          '[Depreciation Calculator](/depreciation) builds the asset schedule: straight-line, declining balance, double-declining, one row per year with the method’s formula printed beside every charge. The rule I care most about is salvage: a declining charge that would take the book value below salvage is capped, the row where the cap landed is named, and the flat years after it are stated, because a schedule that walks an asset into negative book value is not computing, it is lying with decimal places. Straight-line’s final year absorbs the exact remainder instead of drifting by a rounding cent, and bad inputs are refused with the limit named. The jurisdiction line prints in the same breath as the features: this is the arithmetic of three methods, and your accountant’s method wins.',
        ],
      },
      {
        heading: 'A size is not a unit',
        paragraphs: [
          '[Shoe Size Converter](/shoe-size) is the tool the unit converter was right to refuse to be. Sizes are a convention, not a unit; there is no exact factor, so the honest move is a lookup table printed in full: men’s and women’s adult charts across US, UK, EU and foot length in centimetres, the measure that travels best between brands. Both directions work: pick a region and the row lights up, or type a foot length and the nearest rows surface, with the between-sizes question answered the way fitters answer it, round up. The India note is one sentence: Indian sizing follows the UK numbering, so the UK column is the India column. The limits are on the page because they are the truth of the job: brands vary by up to half a size, and a specific brand’s own table wins over any generic one. This page gets you the right neighborhood; the brand’s ruler confirms the address.',
        ],
      },
      {
        heading: 'What the loud week paid for',
        paragraphs: [
          'All five run entirely in your tab and keep nothing on your disk; reload resets every panel, which for these jobs is the honest default. The noise is still playing in another tab as I write this, and the week is quieter. I will count that as payment.',
        ],
      },
    ],
  },
  {
    slug: 'webdrifter-a-drift-game-in-a-browser-tab',
    title: 'Webdrifter: an open world that lives in a browser tab',
    description:
      'A procedural open-world drift game built with Three.js and TypeScript, mobile-first, installable as a PWA — Pacejka tire physics on a 120 Hz fixed step, drift scoring, a tuning garage and a photo mode.',
    date: '2026-12-22',
    readingMinutes: 6,
    intro:
      'The sibling-project essays keep a rhythm on this calendar — Strip, Repeat Rank, Web Scope, the LLM API Playground — and this one is the loudest of the family: [Webdrifter](https://harshvardhan9084.github.io/webdrifter), a procedural open-world drift game that runs in a browser tab. There is no landing page in front of it, nothing to download, nothing to sign: the address opens onto the game itself, a boot screen says TOUCH · TAP TO START, and a moment later there is a road under you that nobody drew in advance. I built it with Three.js and TypeScript as a PWA — installable, fullscreen, and honest about what it is: the game is the site.',
    sections: [
      {
        heading: 'The physics is non-negotiable, and the repo says so',
        paragraphs: [
          'The part I care about most is the part you cannot see: the tires. Webdrifter runs a Pacejka tire model with friction-circle coupling — the same family of equations the vehicle-dynamics people use — on a 120 Hz fixed-step simulation, with per-surface grip, so the car slides differently on different ground and drifting is something the math does rather than something an animation pretends. The repo carries that conviction in its own words: “Physics is non-negotiable: run npm run phystest before any commit” — a regression gate of twelve checks over the tire and suspension model that stands between any change and the code that ships. A game that lies about its physics is still fun for an afternoon; a game that is honest about its physics is fun for months, and the gate is how it stays honest.',
        ],
      },
      {
        heading: 'Phone-first, rotated if it must be',
        paragraphs: [
          'The game is mobile-first, and it takes a position most browser games dodge: on a portrait device the whole game rotates 90 degrees, slowroads-style, so the landscape view is always there and nothing squashes. Controls come in both dialects — touch on a phone, and on a keyboard WASD drives, Space drifts, Enter starts — with throttle, brake, steering, handbrake, gears, camera cycling, reset and a photo mode reachable either way. The settings panel runs deep because it should: quality presets, render scale, shadows, draw distance, terrain mesh, bloom, film grain, a day cycle with a time-of-day dial, speed units in KMH or MPH, auto gearbox, drift assists, countersteer help — and a graphics dial that runs from “nearly off” to near-cinematic, calibrated for the device it meets.',
        ],
      },
      {
        heading: 'The garage, the map and the photograph',
        paragraphs: [
          'Between runs there is a garage: tire grip, brake bias, steer angle, speed-sensitive steering, engine power, paint, front and rear springs, diff lock and AWD — a tuning sheet with real levers, not sliders that lie. The map teleports you anywhere the procedural world generated, and a drift circuit runs a lap timer when you enter it. When the run is worth keeping, photo mode orbits and zooms with drag and pinch and saves the snap. Drift scoring sits under all of it: chain angle and speed into points, lose the drift and the HUD says DRIFT LOST the way a good referee does — immediately, and without mercy.',
        ],
      },
      {
        heading: 'Why a drift game, and why in a tab',
        paragraphs: [
          'Because the browser has become a console and most people have not noticed yet. No download, no account, no store gate: the world generates, the engine starts, and the tab is the machine — the same conviction that runs this site, pointed at something with wheels. Settings and best scores persist in that browser’s own local storage on the game’s own domain (webdrifter.settings.v1 and friends), kept on the device, never synced — the same privacy posture ShareOnWeb publishes for its tools. If you want ten minutes of sideways before dinner, [open Webdrifter](https://harshvardhan9084.github.io/webdrifter) in a new tab; if you want the quieter side of the family, [Strip](/blog/strip-an-endless-strip-of-tiny-games) is the half-minute-games shelf, and the tools here remain the day job.',
        ],
      },
    ],
  },
  {
    slug: 'the-fourth-five',
    title: 'Two coats and the missing litres',
    description:
      'Repainting a room is how this batch started: wall area with the doors subtracted honestly, a can mix you can actually buy, and the tin figure winning over any default. Behind it: a NATO speller for bad phone lines, a user-agent teardown, courier weight with its divisor named, and the tire math your speedometer cares about.',
    date: '2026-12-26',
    readingMinutes: 6,
    intro:
      'This one starts with a living room. The repaint was overdue, the weekend arrived, and at the paint shop came the question everyone gets: how many litres? I said two cans usually does it, the clerk shrugged, and I bought three, because shrugs are expensive. Halfway up the first wall I realized the math has named pieces and none of them are mysterious: the wall area, the doors and windows that do not get painted, the coats, the coverage the tin claims. Every tool on this site starts as something like that, a moment where the confident answer turns out to be a shrug. Five candidates died in the dedup pass this round, including a currency converter refused for a reason I stand behind: live rates on a zero-network page would go stale, and a stale rate is a wrong number with extra confidence.',
    sections: [
      {
        heading: 'The wall area, subtracted honestly',
        paragraphs: [
          '[Paint Coverage Calculator](/paint-coverage) answers the aisle question with its pieces printed. The room’s dimensions give the wall area, two times length plus width times height, and the formula is on the card. Doors and windows subtract at areas the page states rather than guesses: a door at 2.0 by 0.9 metres, a window at 1.2 by 1.2. The ceiling joins optionally, coats multiply because a second coat is a doubling of the job and not a rounding error, and the coverage per litre defaults to 10 square metres with the honesty printed beside it: the figure on the tin wins over any default. A wastage margin covers the tray and the drag every real job has, and the result prints twice: litres needed, and a can mix from 10, 4 and 1 litre tins with the smallest-over purchase named as such, because paint is bought in cans, not millilitres.',
        ],
      },
      {
        heading: 'H as in Hotel',
        paragraphs: [
          '[NATO Phonetic Speller](/nato-alphabet) is for the other end of the same weekend, the phone call where letters die. The forward pass walks your text word by word: A becomes Alfa, digits become the radio words, and anything unmapped passes through visibly with a count, because a speller that eats symbols is a speller you cannot trust over a bad line. The reverse pass takes a pasted callsign, case-insensitive and punctuation-tolerant, back to text in one step. The spellings are the official ones and the page leaves them that way: Alfa with one F and Juliett with two T are the standard’s own spellings, not typos, and the digit table carries the radio pronunciations, Wun, Too, Tree, Fower, beside the plain words, because the pronunciation guide is part of the standard, not decoration.',
        ],
      },
      {
        heading: 'The string that lies politely',
        paragraphs: [
          '[User Agent Reader](/user-agent-reader) takes the string server logs are full of and reads it into its claims, one row per part: browser and version, engine, OS, device class. The parser walks the tokens in the order browsers emit them, Edg and OPR and SamsungBrowser before Chrome, because the Chromium descendants carry the Chrome token too. The honest corners are stated where they land: Windows NT 10.0 prints as Windows 10 or 11, because the string genuinely cannot tell them apart. The caveats render as a panel, not a footnote: a user-agent string is a self-reported claim, spoofable in one line of code, modern Chrome freezes the minor versions by design, and client hints are the modern replacement. It belongs on [the developer bench](/blog/the-developer-bench) with the other paste-inspect-move-on tools.',
        ],
      },
      {
        heading: 'The weight the courier bills on',
        paragraphs: [
          '[Chargeable Weight Calculator](/chargeable-weight) computes the number a courier actually bills on: the larger of what a parcel weighs and what the space it occupies weighs on paper. Volumetric weight comes out as length times width times height over a divisor, with the formula printed, and the divisor is a choice, not an assumption: 5000 is the widely used default, 6000 the other one you meet constantly, 4500 and 7000 serve some express and economy services, and a custom field covers whatever your carrier printed. The divisor is courier policy, not physics, and a calculator that hides the one it used is quoting a fiction. The governing weight shows both ways, the half-kilo round-up sits beside the exact figure, and what the page refuses to invent is named too: fuel surcharges, zone rates, minimums. Your courier’s own table wins.',
        ],
      },
      {
        heading: 'The sidewall that moves your speedometer',
        paragraphs: [
          '[Tire Size Calculator](/tire-size) reads the size printed on a sidewall and turns it into the geometry it encodes: 205/55R16 becomes sidewall height, overall diameter, circumference and revolutions per kilometre, every formula shown beside its result. The comparison is the reason the page exists: stock beside candidate lands the diameter delta in millimetres and percent, and the speedometer consequence at whatever speed you enter, because a taller tire makes the speedometer under-read and the true speed prints beside the indicated one. The plus-minus 3 percent guidance is labeled for what it is, a rule of thumb, not law: the manual, the load and the wheel-arch clearance are checks no formula settles.',
        ],
      },
      {
        heading: 'Two coats, one spare litre',
        paragraphs: [
          'All five compute in your tab, upload nothing, and keep nothing on your disk. The room is painted, by the way: two coats, and one spare litre on the shelf, which the tool would have told me at the shop. If the job you came for is still a shrug, [tell me](/feature-request); that is where the next batch starts.',
        ],
      },
    ],
  },
  {
    slug: 'the-fifth-five',
    title: 'The sweater shrank, and the tag was torn',
    description:
      'A felted sweater with a torn label is where this batch starts: the care pictograms, decoded, with the garment itself winning. Behind it: the pet-age charts vets actually use, a coffee ratio you can brew by, an HTTP reference with the famous corners kept, and the paper sizes every dropdown assumes.',
    date: '2026-12-27',
    readingMinutes: 6,
    intro:
      'A sweater went through a wash it did not survive. The tag had been torn off years ago, all that remained legible was a small triangle with a hand in it, and when I looked for something on my own shelves that could read it, the answer was nothing. Nobody on the catalog could parse the one label every household owns. That gap became [Laundry Symbols Decoder](/care-label), and the sweater became the best product brief I never paid for. The rest of the batch came from the usual pass: five candidates died in the dedup check, each with its owner named, including a stopwatch, a VAT calculator, a tap-tempo counter and a plain human-age calculator, all of them already answered by tools the shelves already carry.',
    sections: [
      {
        heading: 'Twenty-four little drawings',
        paragraphs: [
          'The care standard runs six families of pictograms, and the page lays out twenty-four of them: washing tubs from 30 to 95 with the gentle bar and the hand, bleach triangles, tumble-dry squares, the natural-dry squares, irons with their dots, and the professional-care circles. You build a label by tapping tiles: each tap joins the strip in order, each chip taps off, and the decode prints every meaning beside the numbers the standard publishes, the 40 degree tubs and the 150 degree iron dots and the P, F and W solvent circles, so the readout is checkable rather than trusted. One honesty lives on the page and belongs there: the pictograms are drawn in this tab as recognisable approximations of the ISO symbols, and the garment’s own tag wins over any decoder. The decoded sentence copies as plain text, for the torn labels and the gifts that arrive unexplained.',
        ],
      },
      {
        heading: 'The charts vets carry',
        paragraphs: [
          '[Pet Age Calculator](/pet-age) answers the question everyone asks and every wrong tool answers with a mystery multiplier. The dogs get the widely circulated sixteen-row convention chart, split by size class: a ten-year large dog reads 66 human years while a small dog reads 56, and giant breeds carry their own rows. The cats get their own curve, fifteen and nine and four a year. Type the age in years and months and the interpolation shows its arithmetic: the two rows it sat between and the fraction it carried, rather than a number from nowhere. The limits are printed beside the result because they are the truth of it: these charts are conventions, not biology, the seven-year rule was always an oversimplification, and a vet who knows the animal wins over any table.',
        ],
      },
      {
        heading: 'The ratio you can brew by',
        paragraphs: [
          '[Coffee Brew Ratio Calculator](/coffee-ratio) does the one conversion every brew needs and every recipe prints differently. Three linked inputs, dose in grams, water in grams, the ratio as 1 to R, answer in whichever direction you edit: dose and ratio produce water with the multiplication printed, dose and the water you actually poured produce the ratio with the division printed, so 30 grams over 500 reads back as about 1:16.7 and the page calls that the filter neighborhood. Six method presets set the conventions by name, espresso near 1:2, cold brew around 1:6 diluted before serving, moka, French press, pour-over, drip, and the household conversions ride along with the weigh-once honesty beside them. The page carries the argument for why this is not a unit converter’s job: the 1:16 that names a pour-over is a proportional convention, not a factor between units.',
        ],
      },
      {
        heading: 'The number the server sent',
        paragraphs: [
          '[HTTP Status Code Explorer](/http-status) is the reference half of a conversation the bench already started: [API Tester](/api-tester) sends the request and reports what came back, and this page names what came back. Forty-two codes from the RFCs, each with what it says, when real traffic hands it to you, and what to check first, searchable by code or by the words the error taught you, filterable by class, because the 4-versus-5 split is the fastest diagnosis there is. The famous corners are kept honestly: 401 against 403 in one plain sentence, 418 with its April Fools’ RFC named, 451 with the book its number honours, and the redirect family read apart, 301 against 308, 302 against 307, and the 304 that makes caches work.',
        ],
      },
      {
        heading: 'The page behind the dropdown',
        paragraphs: [
          '[Paper Size Studio](/paper-sizes) is the reference behind every page-size setting on this site: dropdowns exist all over the catalog, but a dropdown is a setting, and nobody carried the sizes themselves. Twenty-nine sheets, the ISO A and B series, the envelope C sizes and DL, and the North American set from Letter to ANSI D, in millimetres and inches, with a pixels row at 72, 96, 150 or 300 DPI computed as millimetres over 25.4 times DPI and printed with its arithmetic, because the pixels a canvas or print job needs are the number people actually came for. The drawing panel overlays any two sheets to scale with the area delta as a percent, which is how the A4-versus-Letter argument ends with numbers instead of folklore. The system’s own logic prints beside the table: A0 is exactly one square metre, every step halves it, the aspect survives the halving, and the C envelopes take an A4 with zero to three folds.',
        ],
      },
      {
        heading: 'The tag I kept',
        paragraphs: [
          'All five run in your tab, upload nothing and store nothing. The next sweater goes in cold, for the record, which is the sort of thing you learn the expensive way and print on a tool page instead. If a label in your life still reads as mystery, [tell me](/feature-request).',
        ],
      },
    ],
  },
  {
    slug: 'the-builder-five',
    title: 'The verdict I deserved, and what it changed',
    description:
      'Six rounds of broader thinking still produced one-formula boxes, and a reader called my blog worklogs, which was fair. So this round builds tools that hold work: a bio page you own as a file, a plan on a timeline that positions itself, a collage from canvas math, one page for the whole event, and a form whose honesty ships inside it.',
    date: '2026-12-28',
    readingMinutes: 7,
    intro:
      'Two verdicts landed on me this month, and both were fair. The first was about the catalog: six rounds of broader thinking had produced reference pages and one-formula boxes, a field, a button, a number, and the thinking was still calculator-shaped. The second was about this blog: a post a day, and too many of them were changelogs wearing a nicer font. A reader called them worklogs, and I did not have a good defense, because the count-and-ship rhythm of a batch is a fine thing to track and a poor thing to read. Both verdicts point at the same fix, so this round skips the one-input boxes entirely and builds tools that hold work: things you make over more than one visit, where the tool’s job is to keep what you built and hand it back as a file. The dedup discipline still ran, and seven candidates died there, each with the owner named: a kanban board, a habit tracker, a hosted form service, a resume variant, an invoice variant, a budget tracker, a mind-map variant, because Local Checklist, Resume Builder, Invoice Studio, Expense Tracker and Mind Map Maker already own those jobs.',
    sections: [
      {
        heading: 'The page that ends in a file',
        paragraphs: [
          '[Bio Page Builder](/bio-page) builds the page people mean when they say link in bio, and it ends in a file you own rather than an account you rent. Profile, avatar and up to twelve links go in, typed without a scheme, the https:// added and the change printed, and the export is one standalone HTML document: inline styles, no JavaScript, no external requests, the avatar carried inside the file as a data URL, every link a real anchor. The preview is a phone frame fed by the same build functions as the export, so the frame cannot drift from the file, and the theme panel tunes six accent swatches, dark or light ground, corners and typefaces. The deployment story is stated where it belongs: there is no hosting here. Drop the file on GitHub Pages, Netlify, any static host, and that is the whole story, which is the point. The build persists in this browser under kontivo-biopage-v1, no account, no sync.',
        ],
      },
      {
        heading: 'The timeline that positions itself',
        paragraphs: [
          '[Project Planner](/project-planner) is the Gantt a small plan actually needs. Task rows carry a name, dates, a progress percentage and one of five colors, and the timeline positions every bar by arithmetic, left and width as percentages of the span, filled to the progress. The header picks its own cell size and prints the choice: day cells at forty-five days or less, ISO week cells with real Monday numbers to two hundred, month cells beyond, because a year-long plan does not want two hundred day columns. A dashed today line crosses the grid when today lands in the span, and the stats panel prints tasks, done, average progress, overdue. One refusal I defended out loud: bars are not draggable, because a drag handle that silently drops a date is worse than a click, so clicking a bar focuses its editor row and the reason is printed under the grid. CSV out, JSON in and out with validation that refuses by name, and a sample six-task plan loads relative to today so the line always has something to cross.',
        ],
      },
      {
        heading: 'The collage drawn with math',
        paragraphs: [
          '[Collage Studio](/collage) puts photographs into one image the honest way: a canvas, cover-crop math and nothing else. Up to twelve images come in through the drop zone, non-images refused with the reason, everything staying in this tab. Five layouts place them, each chip captioning its own cell math, the grid’s columns coming from the square root of the count so four images land two by two, the filmstrips running horizontal and vertical, the feature layout giving the first photo the left half, and the centerpiece wanting exactly five and saying so when the count drifts. Every cell cover-crops its image, scaled to fill, centered, overflow clipped, so nothing stretches. Gap, padding, corner radius, background and output width are real render settings, and one draw function feeds both the preview and the export, so what you see is the file you get. There is no storage on purpose: photographs do not belong in localStorage, so no key exists and reload clears the tray.',
        ],
      },
      {
        heading: 'The four lists, one page',
        paragraphs: [
          '[Event Planner](/event-planner) is the four lists that used to live in four chat threads, joined on one page. The countdown prints from local-midnight arithmetic, days remaining with the weekday named, and a past date answered with the days since rather than a negative pretending to be a future. The guest table carries a hundred names with groups and an RSVP status, and the tally prints counts and percentages with unanswered counted as invited, the number that actually matters while you are chasing replies. The budget takes plain numbers and totals planned, paid and owed; the agenda rows sort themselves into a run-of-show by their time field; the checklist ticks. Copy the plan as text builds a structured summary for the group chat, JSON export and import move the whole plan between browsers, and a sample birthday fills every panel so the shape is visible before you type a thing.',
        ],
      },
      {
        heading: 'The honesty ships inside the file',
        paragraphs: [
          '[Form Builder](/form-builder) builds a real form and exports it as one standalone HTML file, and its core honesty is printed in the artifact itself: there is no server here, so the exported submit never sends answers anywhere by itself. The visitor’s browser saves them as a JSON file, or, when you set a reply email and pick the mailto channel, hands them to the visitor’s own mail client addressed to you, and the file’s small print names the channel it uses. Eight field types carry labels, required switches and option editors, with a choice that has fewer than two options refused with the reason named. The preview runs the same validation the export ships, and every user string is escaped into the export, so a form title containing script tags arrives as text and not executable markup. The file works opened straight from disk and drops on any static host.',
        ],
      },
      {
        heading: 'What changes in how I write about this',
        paragraphs: [
          'Four of the five persist in this browser under the kontivo- keys, because builders make work worth keeping; Collage is the exception and says why on its own page. And the writing changes too. The changelog habit has one real use: it is honest about what changed, and it lives where it belongs, in the changelog. But a blog that only tallies is a worklog with better margins, so the next five tools get written the way they should have been from the start: one tool, one story, one day. If a job in your week still ends in a shrug, [tell me](/feature-request). That is where every one of these started.',
        ],
      },
    ],
  },
  {
    slug: 'a-deck-that-is-just-a-file',
    title: 'A deck that is just a file',
    description:
      'Presenting from a borrowed laptop with no PowerPoint taught me what a deck should be: six slide types, a fullscreen present mode, and one standalone HTML file that runs anywhere. The export even names its own few lines of JavaScript.',
    date: '2026-12-29',
    readingMinutes: 5,
    intro:
      'The best presentation I gave this year happened on a borrowed laptop. My own machine was in for repair, the seminar room computer had an ancient office suite, and the talk was in twenty minutes. What saved it was anticlimactic: an HTML file on a USB stick that opened in the browser and worked. That evening I sat down and turned the experience into the tool I wished I had owned for years, and [Deck Builder](/deck-builder) is what came out of it.',
    sections: [
      {
        heading: 'Six types, because that is what talks are made of',
        paragraphs: [
          'Real decks are not forty unique layouts; they are the same few jobs done repeatedly. A title slide, a section break, a run of bullets, one quote worth stopping on, a two-column comparison, and occasionally a big statement with a footnote. So those are the six slide types, each edited in a plain list: reorder with arrows, duplicate, delete, and a live 16:9 preview beside the fields. The cap is forty slides and the page names it, because an honest limit beats a slide deck that eats its own tab.',
          'The part I care about is the rule underneath all of it: one renderer feeds the preview, the present mode, the print layout and the export. What you are looking at while you edit is the same markup the file will carry. There is no second code path to drift out of agreement with the first.',
        ],
      },
      {
        heading: 'Presenting, from the same tab',
        paragraphs: [
          'Press present and the deck goes fullscreen with the arrow keys working, a slide counter in the corner, and Escape as the way out. Nothing leaves the window, nothing streams, and nothing needs the room’s wifi. It is the borrowed-laptop scenario rehearsed in advance: the deck runs where a browser runs.',
        ],
      },
      {
        heading: 'The file, described honestly',
        paragraphs: [
          'The export is one standalone HTML document: styles inline, no fonts to fetch, no requests to make. It carries a few lines of JavaScript, the ones that make the arrow keys work, and unlike most exports this one admits it: a comment at the foot of the file names the exception, because this catalog’s exports are zero-JavaScript everywhere else and a reader deserves to know where the rule bends and why. For the PDF version, the print button lays one slide per page and hands the job to your browser’s own dialog, which is where PDFs have always come from.',
          'The distinction with [Present](/present) is stated once on the page and worth repeating here: Present is the live room, built for sharing what you are doing with people right now. Deck Builder is the file maker. One shows; one builds.',
        ],
      },
      {
        heading: 'Where it lives',
        paragraphs: [
          'The deck saves itself in this browser under one key as you work, with a two-step Clear everything for the day you are done. No account, no sync, nothing on a server. If the talk you are giving next needs slides, [build it here](/deck-builder) and keep the file; it will still open when the office suite of 2026 is a museum piece.',
        ],
      },
    ],
  },
  {
    slug: 'the-poster-the-print-shop-could-use',
    title: 'The poster the print shop could actually use',
    description:
      'The poster for the society event came back from the print shop pixelated, which is how Poster Studio was born: real millimetres, the DPI math printed, one canvas render feeding preview and export, and nothing stored.',
    date: '2026-12-30',
    readingMinutes: 5,
    intro:
      'A friend asked me to make the poster for their society’s event, and I made one the way most of us do: a design site template, a screenshot, a shop. The shop’s reply came back politely devastating: it would print, but “this resolution is quite low”. The 1080-pixel image I sent was being asked to become 210 millimetres wide, and nobody had done the division. [Poster Studio](/poster-studio) exists because that division deserves a tool that does it in front of you.',
    sections: [
      {
        heading: 'The math, printed where you can argue with it',
        paragraphs: [
          'Every paper preset shows its own pixel size at 300 DPI, computed as millimetres over 25.4 times 300: A4 becomes 2480 by 3508, A3 becomes 3508 by 4961, Letter and Tabloid carry their inch math, and the 1080 square is labeled for what it actually is, a feed export and not a print size. The number the print shop asked me about is printed beside every preset instead of hidden behind an export button. Portrait and landscape flip where it makes sense, and the preview canvas is the exact dimensions the PNG will be.',
        ],
      },
      {
        heading: 'Drawn once, exported twice',
        paragraphs: [
          'The text blocks are the ones a poster actually has: a headline, a subhead, three body lines, and a footer strip for the date, venue or contact. Alignment, a size scale, letter-spacing, a vertical preference, six accent swatches plus a validated hex for the ground and the ink. One render function draws the whole thing, and both the on-screen preview and the export canvas call it, so what you see is the file you get by construction rather than by vigilance. The optional backdrop image comes from your device, sits cover-fit behind a scrim you can dial, and never uploads anywhere.',
        ],
      },
      {
        heading: 'Why nothing saves',
        paragraphs: [
          'This tool keeps no localStorage key at all, and the page says why instead of shrugging: image work does not belong in browser storage, so reload clears the tray and the headline takes a minute to retype. The PNG downloads at full DPI, the print button hands the job to your browser’s dialog, and the shop gets a file that answers the only question they were asking. If the event you are planning needs a poster that survives the print shop, [draw it here](/poster-studio), and send the PNG with confidence.',
        ],
      },
    ],
  },
  {
    slug: 'the-one-page-a-product-needs',
    title: 'The one page a product needs',
    description:
      'A friend’s side project needed a page tonight, not a website project. Landing Page Builder is the product one-pager: hero, features, proof, CTA, exported as one zero-JavaScript HTML file, with the bio page distinction printed.',
    date: '2026-12-31',
    readingMinutes: 5,
    intro:
      'A friend launched a small tool last month and asked for advice on “getting a site up”. What the project actually needed was narrower and more honest: one page. A hero that says what it is, three or four reasons to care, one line of proof, and a button. Not a website project with a contact form and a blog; a page. I had built the personal version of this already, so I built the product version, and [Landing Page Builder](/landing-page) shipped the same evening the conversation happened.',
    sections: [
      {
        heading: 'Four sections, edited in place',
        paragraphs: [
          'The builder carries the four sections a one-pager needs: a hero with an optional eyebrow line and a call to action, three to six feature cards, a proof band holding one quote with its attribution, and a footer with a contact line and a link. The feature card count is a named range rather than a suggestion, because three cards that each say something beat eight cards that say nothing, and the page enforces the arithmetic it claims.',
          'The theme panel comes straight from the family recipe: six accents with amber the default and blue left out on purpose, dark or light ground, three type styles, three corner styles. The preview is a browser frame fed by the same build functions as the export, with a phone width toggle, so what you approve is what a visitor gets on both ends.',
        ],
      },
      {
        heading: 'The file, and the honesty inside it',
        paragraphs: [
          'The export is one standalone HTML document with inline styles, zero JavaScript, no external requests, and every string you typed escaped into it: a headline containing script tags arrives as text, not executable markup, which is a named part of the export rather than an accident. Links typed without a scheme get https:// added and the change is printed; mailto is allowed for the CTA. The deployment story is the family’s: there is no hosting here. Drop the file on any static host, or open it from disk, and it is the site.',
          'The distinction with [Bio Page Builder](/bio-page) is printed on both pages because people will ask: the bio page is one name and twelve links, the personal card. This is the product page. And if the CTA needs a form rather than a link, [Form Builder](/form-builder) is the neighbor that owns that job, exporting the same way this does.',
        ],
      },
      {
        heading: 'For the next launch',
        paragraphs: [
          'The draft saves in this browser under one key, with Clear everything for the day the product pivots. If you are sitting on a side project with nowhere to point people, [build the page tonight](/landing-page); it is faster than the conversation about getting a site up.',
        ],
      },
    ],
  },
  {
    slug: 'forty-names-one-sheet-each',
    title: 'Forty names, one sheet each',
    description:
      'The club’s year-end awards meant forty certificates, and the spreadsheet-to-certificate pipeline is a Sunday afternoon nobody gets back. Certificate Studio renders an A4 landscape document, single or batch, with fields stored and images never.',
    date: '2027-01-01',
    readingMinutes: 5,
    intro:
      'Every club, class and office has the day where certificates must happen. I watched it happen last year: a mail-merge document, a font that only existed on one laptop, forty prints of which seven were misaligned, and a coordinator who gave up and hand-wrote two names. Nothing about that pipeline is hard; it is just scattered. [Certificate Studio](/certificate-studio) puts the whole thing on one canvas and one roster.',
    sections: [
      {
        heading: 'One document, drawn properly',
        paragraphs: [
          'The fields are the ones an award actually carries: a title line, the recipient, a citation, the organisation, the date, and two signature lines with names and roles. Everything renders on an A4 landscape canvas at 300 DPI, with three border styles and six accents drawn as canvas paths, including the seal, so there are no images to fetch and nothing pixelates when it prints. One render function feeds the preview and the export alike; the sheet you are looking at is the sheet you get.',
        ],
      },
      {
        heading: 'The batch is the whole point',
        paragraphs: [
          'Paste the names, one per line, up to a hundred with the cap named, and the tool steps through them: each name renders the same document, a per-name PNG downloads when you want files, and Print all lays one certificate per landscape sheet for the PDF path through your browser’s dialog. The part I am proudest of is the flow’s shape: the roster lives in a text box for the length of one session and never touches storage, while the fields you tuned persist in this browser under one key for next time. Names pass through; design stays.',
        ],
      },
      {
        heading: 'The neighborhood, stated once',
        paragraphs: [
          'This sits deliberately beside tools that could be confused with it: [Signature Studio](/signature) signs documents you already have, and the receipt and purchase order generators are money documents. This is the award document, and it is the only one of the three that takes a roster. If your year-end list is coming due, [render it here](/certificate-studio) and give the coordinator their Sunday back.',
        ],
      },
    ],
  },
  {
    slug: 'draw-the-screens-before-the-code',
    title: 'Draw the screens before the code',
    description:
      'Every app I ever regretted was regretted in code, three weeks too late to be cheap. Wireframe Studio sketches the screens first: twelve grayscale stencils, an 8 px grid, eight frames, and SVG exports that hand off cleanly.',
    date: '2027-01-02',
    readingMinutes: 5,
    intro:
      'The most expensive mistake I make as a builder is solving the wrong screen: a settings page nobody wanted, a flow with an extra tap in the middle of it, discovered three weeks after the code existed. The fix is old and unglamorous and works every time: draw the screens before you write them. Every wireframe tool I tried either wanted an account, taught me its design system, or buried the simple case under collaboration features. So I built the simple case, and [Wireframe Studio](/wireframe-studio) is it.',
    sections: [
      {
        heading: 'Gray on purpose',
        paragraphs: [
          'The whole board is grayscale, and that is a position rather than a limitation: lo-fi wireframes answer questions about layout and flow, and color answers questions that come later. The moment a sketch has a palette, people start critiquing the palette; gray keeps the argument where it belongs. Twelve stencils cover the vocabulary a screen sketch needs: a browser frame, a nav bar, heading and paragraph lines, buttons, inputs, the image box with its X, cards, list rows, an avatar, a footer, and a spacer for when the answer is “nothing here yet”.',
        ],
      },
      {
        heading: 'The mechanics stay boring',
        paragraphs: [
          'Click a stencil, click the board, and the shape lands snapped to an 8 px grid. Drag moves it, a corner handle resizes it, Delete removes it, and a fifty-step undo covers every way you will change your mind, reachable from the button or Ctrl+Z. Up to eight frames run as tabs across the board, so a small flow fits on one page with labeled screens. The boring mechanics are the point: the tool should disappear during the conversation, not perform.',
        ],
      },
      {
        heading: 'The handoff',
        paragraphs: [
          'The export is crisp SVG from the same geometry the screen draws, with a 2x PNG riding along for documents. SVG matters here because the sketch outlives the meeting: it scales in a README, prints clean, and imports into whatever the team actually uses. The board saves in this browser under one key, and the distinction with the neighbors is printed on the page: [Flowchart Maker](/flowchart-maker) models the logic, the live [Canvas](/canvas) room is for drawing together, and this one sketches the screens before the build. If you are about to write the code, [draw it first](/wireframe-studio); three weeks is a lot to pay for a lesson a rectangle would have taught for free.',
        ],
      },
    ],
  },
  {
    slug: 'the-pile-became-a-book',
    title: 'The pile became a book',
    description:
      'A book is not a pile of notes; it is chapters in order, a cover, a contents page, and one file that opens anywhere. Book Builder is the small machine between those two states — no markup, no account, no pretense of publishing.',
    date: '2027-01-03',
    readingMinutes: 5,
    intro:
      'For two years my book was forty notes in a phone. Some were long, some were one line, and every few months I would open the folder, scroll for a while, close it, and feel exactly as far from a book as the day before. The pile was not the problem — the pile is how every book starts. The problem was that a pile cannot be handed to anyone. You cannot send your brother forty notes. You cannot drop a pile on a website. What you can hand over is a book: chapters in order, a cover, a contents page, one file. So I built the small machine between those two states, and [Book Builder](/book-builder) is it.',
    sections: [
      {
        heading: 'A blank line is a paragraph',
        paragraphs: [
          'The first decision was to refuse a formatting system. Books die in markup the way plants die in overwatered soil — the writer spends the evening aligning asterisks instead of finishing the thought. So the chapter body is plain text and the whole grammar is one rule: leave a blank line and a new paragraph starts. Single line breaks stay inside the paragraph; the book\u2019s own typography does the rest, serif with a drop cap on the opening of every chapter, because the look of a page is the tool\u2019s job and not one more thing to worry about.',
        ],
      },
      {
        heading: 'The contents page writes itself',
        paragraphs: [
          'The cover takes four fields — title, author, tagline, and the dedication most people are too embarrassed to write and should write anyway. The contents page is not a field at all: it builds from your own chapter titles, which means reordering a chapter reorders the contents, and renaming one renames it there too. Chapters run up to sixty, reordered and duplicated and deleted in a list, each body capped at twenty thousand characters — caps named on the page, because a silent limit is how tools lie. [Read mode](/book-builder) turns the tab into the reader itself: fullscreen, arrow keys between chapters, the same pages the export writes, because one renderer feeds both and the book you preview is the book you get.',
        ],
      },
      {
        heading: 'One file, zero JavaScript',
        paragraphs: [
          'The export is one standalone HTML document with no script in it anywhere: the cover, the contents with real anchor links, every chapter with prev and next links that are anchors too. A book\u2019s navigation is links — that is what anchors were for, and a file that carries none of the usual machinery cannot break. It opens from disk, a USB stick, any static host, a phone. The draft persists in this browser under one key; [Markdown Studio](/markdown) owns the single document and the [EPUB Reader](/epub-view) reads other people\u2019s packages — this one builds yours. The pile is still where books start. It just does not have to be where they stop.',
        ],
      },
    ],
  },
  {
    slug: 'the-format-was-settled-decades-ago',
    title: 'The format was settled decades ago',
    description:
      'Courier at twelve points is not nostalgia; it is the contract the industry reads by. Screenplay Studio puts the format back under the writing: four block types, the trade\u2019s geometry, and a Fountain export so the draft is never locked in.',
    date: '2027-01-04',
    readingMinutes: 5,
    intro:
      'The night I first tried to format a screenplay in a word processor, I lost two hours to tab stops. Scene heading, indent the character cue, indent the dialogue a little less, try not to nudge anything when a line wraps — and every edit after the first page risked cascading the whole layout out of true. The absurd part is that none of this was a decision I got to make. The format was settled decades ago: Courier at twelve points, a page of fifty-five lines, margins the trade reads by. Producers do page-count math on that geometry. It is not style; it is contract. So [Screenplay Studio](/screenplay-studio) exists because the writing tool should hold the contract so the writer can hold the story.',
    sections: [
      {
        heading: 'Four blocks carry the whole religion',
        paragraphs: [
          'A screenplay is a tiny language, and this tool speaks it as four block types instead of formatting rules to fight. Scene headings print uppercase with the two blank lines above and one below that separate scenes on a real page. Action runs full width at the sixty characters Courier actually gives. Dialogue is one unit — the character cue, an optional parenthetical, the words — indented the way readers expect without anyone touching a ruler. Transitions right-align themselves. You pick the block and type; the page does the geometry, the same renderer feeding the preview and the export, so the script you look at is the script that prints.',
        ],
      },
      {
        heading: 'The page estimate is arithmetic, honestly',
        paragraphs: [
          'The industry\u2019s page count is a currency — one page, roughly one minute — and it is read off the layout, not the word count. The tool estimates pages the same way a person does by eye: wrap every block at its real Courier width, count the blank lines between blocks, divide by fifty-five. The page says estimate, and means it; the point is a number you can sanity-check while writing, not a typesetting engine pretending to know your printer.',
        ],
      },
      {
        heading: 'The draft is never locked in',
        paragraphs: [
          'Two exports leave the tab. The HTML carries the print stylesheet built in, so the browser\u2019s own dialog produces the trade\u2019s layout on US Letter, zero JavaScript, the title page in front. The Fountain file is the door out: plain text with the title page as key-value header lines and the script in Fountain\u2019s own conventions, which is what Fountain-aware writing apps open — because a draft that can only live in one tool is a hostage, not a screenplay. The script saves in this browser under one key. If you have a screenplay fighting a word processor right now, [move it somewhere the format is the tool\u2019s job](/screenplay-studio), and take the evening back.',
        ],
      },
    ],
  },
  {
    slug: 'draw-the-database-first',
    title: 'Draw the database first',
    description:
      'The schema mistakes I have made were all made in code, where they cost a migration each. Schema Studio draws the tables on a board before they exist — and the drawing exports as SQL, SVG and JSON.',
    date: '2027-01-05',
    readingMinutes: 5,
    intro:
      'Every database I regret, I regretted in code. The column that should have been two columns, the foreign key that quietly lost its NOT NULL, the table nobody can delete from because a relation was never written down — all of them were visible in a ten-second sketch, weeks before they became migrations. The sketch is the cheap place to be wrong, and yet I kept skipping it, because the tools for drawing a database all wanted accounts, collaboration seats, or a subscription to remember where the boxes went. So I built the drawing board a database sketch deserves, and [Schema Studio](/schema-studio) is it.',
    sections: [
      {
        heading: 'The board is the model',
        paragraphs: [
          'Tables land on the board with their columns underneath — name, a type, and the four toggles that matter in every CREATE TABLE: primary key, not null, auto-increment, unique — plus a default and a foreign-key picker that points at another table\u2019s column by name. You drag the boxes where they read well, and here is the whole philosophy in one sentence: there is no auto-layout, on purpose, and the page says so. A drawing that rearranges itself is lying to you about where things are; the positions persist with the schema, and the foreign-key lines redraw from the same geometry the screen draws, so the picture cannot drift from the structure it pictures.',
        ],
      },
      {
        heading: 'The drawing exports as the real thing',
        paragraphs: [
          'Three files leave the tab, all from the same table data the board draws. The SQL is the big one: CREATE TABLE statements in SQLite, PostgreSQL or MySQL, with the keys and constraints carried as drawn, identifiers sanitized to what SQL accepts — and the page names every name it cleaned — auto-increment mapped to each engine\u2019s own words, defaults quoted as strings when they are strings. It is a starting point to verify against your engine, and it says that too, because a schema generator that promises to know your server is selling something. The SVG diagram scales into a README or a ticket, and the JSON model backs the whole thing up or feeds another tool.',
        ],
      },
      {
        heading: 'Where it sits in the family',
        paragraphs: [
          'The neighbors are named on the page because the shelf was already half-built: [SQL Playground](/sql-playground) runs queries, [JSON Schema Tool](/json-schema) validates payloads, and this one designs the database before any of those touch it. The sketch saves in this browser under one key, one browser, no account. If your next table is about to be born in code, [draw it first](/schema-studio) — a migration is an expensive place to have a thought a rectangle could have had for free.',
        ],
      },
    ],
  },
  {
    slug: 'the-sheet-between-nice-and-shipped',
    title: 'The sheet between “nice” and shipped',
    description:
      'Choosing a typeface by vibes is how a font gets into a project and out of it a month later. Type Specimen Studio builds the sheet that answers the real questions: waterfall, glyphs, paragraph, pairing.',
    date: '2027-01-06',
    readingMinutes: 5,
    intro:
      'I have picked typefaces the lazy way for years: paste the font on a landing page, squint, decide. It works until it does not — the month-later discovery that the lowercase g is ugly at body sizes, or the numerals jitter in a price list, or the font everyone loved at 32 pixels turns mushy at 14. What was missing was the boring intermediate step every type foundry already knew: the specimen sheet. Not a moodboard, not vibes — a sheet that asks a face the questions it will actually be asked on the job. So I built the sheet-maker, and [Type Specimen Studio](/type-specimen) is it.',
    sections: [
      {
        heading: 'What the sheet asks',
        paragraphs: [
          'The sheet is a real one, drawn by one canvas renderer that feeds the preview and the export, so the sheet you look at is the sheet you get. The waterfall runs from seventy-two points down to ten, because the honest question is not “does it look good” but “where does it start to fail” — and every face fails somewhere. The paragraph at reading size answers the body-copy question with your own words, not lorem ipsum. The glyph grid lays out the letters, digits and punctuation, where the odd g and the jittery numerals cannot hide. And the pairing strip sets a second face under the subject\u2019s headline, because fonts do not work alone; they work in pairs, and the pair is where most sites actually live.',
        ],
      },
      {
        heading: 'Bring your own font, on your own machine',
        paragraphs: [
          'The subject face can come from a curated list of system families, or from your own file: drop a .ttf, .otf, .woff or .woff2 and it loads through the browser\u2019s own FontFace API entirely on this device. The file never uploads anywhere — that is not a policy paragraph, it is the architecture; nothing here touches the network. The one honest cost is that font binaries do not belong in localStorage, so the file re-loads per session while your text, your face choices and the sheet\u2019s color persist. The page states that where you would otherwise be surprised by it.',
        ],
      },
      {
        heading: 'The export, and the promise it refuses to make',
        paragraphs: [
          'The sheet exports as a 2x PNG, big enough for a portfolio page or a design-review ticket, and prints through the browser\u2019s own dialog. There is no SVG export, and the page explains why instead of shrugging: an SVG of text carries the letter shapes only if the reader owns the font, so an SVG would quietly promise something it cannot deliver. A PNG ships the pixels; the pixels are the truth. The neighbors are named too: [Font Preview](/font-view) reads a font file, and this one studies a face and ships the sheet. If your next font decision is going to be made by squinting, [make the sheet instead](/type-specimen) — it takes a minute and answers questions vibes cannot.',
        ],
      },
    ],
  },
  {
    slug: 'the-format-that-survives-the-inbox',
    title: 'The format that survives the inbox',
    description:
      'A beautiful web page pasted into a mail service arrives as wreckage, because Gmail strips style blocks and Outlook freezes at modern CSS. Email Newsletter Builder builds the issue in the format mail clients actually obey: tables, inline styles, nothing clever.',
    date: '2027-01-07',
    readingMinutes: 5,
    intro:
      'The first newsletter I ever built looked beautiful in the browser and arrived at my own inbox as wreckage — the header collapsed, the button a naked link, the fonts defaulted to whatever the client felt like. Nobody had warned me about the rule that governs all of it: an email is not a web page. Gmail strips <style> blocks. Outlook freezes at grid layouts. JavaScript does not run at all, anywhere, and should not. The format that survives the inbox is the oldest, dumbest, most reliable one: tables, inline styles, six hundred pixels, nothing clever. So [Email Newsletter Builder](/newsletter-builder) builds in that format from the first keystroke, instead of letting you build something pretty and watching a mail service break it.',
    sections: [
      {
        heading: 'The preview does not flatter you',
        paragraphs: [
          'The preview renders the email-client reality, not browser flattery: the same table markup the export writes, at the width mail clients actually give you, with every style written inline on the element. The content stack is six block types — headings, paragraphs, bullet lists, a button that is honestly an anchor with padding (because real form controls do not survive mail clients), an image with required alt text and a hosted https URL, and dividers — reordered and duplicated in a list capped at forty, with the cap named. Around the stack sit the issue\u2019s fixed parts: the hidden preheader the inbox snippet reads, the header band with its accent, the sender line, the footer and the unsubscribe link, because an issue without an unsubscribe is not an issue; it is spam with better taste.',
        ],
      },
      {
        heading: 'The links refuse, and the refusal is the point',
        paragraphs: [
          'Every link and image URL is validated, and anything that is not https is refused with the reason named where you type: http images break on modern clients, and javascript: links never worked in email. The refusal sounds strict until you have seen an issue ship with a dead hero image because someone typed a relative path. The same honesty runs through the exports: a copy action puts exactly the table markup a mail service wants as the HTML part on your clipboard — paste it into the service\u2019s own editor and send from there — and the downloadable file wraps the same markup in a standalone document with zero JavaScript, the part boundaries named in comments inside.',
        ],
      },
      {
        heading: 'It does not send, on purpose',
        paragraphs: [
          'The page states plainly that this tool does not send anything: sending needs an account with a mail service that owns the list, the bounces and the unsubscribe handling, and building the HTML is the part a browser can do honestly. That is the same line the rest of this site holds: do the work that works locally, refuse the work that would need to pretend. The neighbors are named on the page too — [Landing Page Builder](/landing-page) owns the product web page, where any CSS a browser understands is fair game, and this one owns the issue that has to survive the inbox. If your next campaign is about to be designed as a web page and pasted into hope, [build it in the format that survives](/newsletter-builder) instead.',
        ],
      },
    ],
  },
]
