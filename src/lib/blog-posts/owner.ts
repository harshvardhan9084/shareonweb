// Owner-authored posts: the thin-shelves essay plus the four sibling-project
// essays (Web Scope, LLM API Playground, Repeat Rank, Strip), the Q12 batch
// essay (five-more-tools, Dec 22), and the four sibling-project essays' home.
// Web Scope holds Dec 16; the other three siblings sit on dates exchanged with
// regular posts (Strip Nov 24, Repeat Rank Dec 6, LLM API Playground Dec 10),
// so the series surfaces at wide, irregular intervals instead of one
// consecutive block.
// Every essay is written from the project's own self-description and speaks
// as me (Harsh). Evergreen rules apply: how things work, never when they
// changed.

import type { BlogPost } from '../blog-types'

export const ownerPosts: BlogPost[] = [
  {
    slug: 'q7-the-thin-shelves',
    title: 'The thin shelves: six tools and one rejection',
    description:
      'A page-number stamper and a metadata editor for PDFs, a Roman-numeral converter, a transfer-time calculator, a color-blindness check for your own images, and a straight answer to what is my screen resolution.',
    date: '2026-12-21',
    readingMinutes: 4,
    intro:
      'A catalog earns its trust at the thin shelves, not the full ones. PDF could compress, merge and split here, but it could not stamp page numbers. The converters could not tell you what XLVIII is in numbers. Design had nothing that shows how a color-blind visitor sees your image. So six tools went onto the thin shelves, and one candidate got rejected outright.',
    sections: [
      {
        heading: 'The tool I did not build',
        paragraphs: [
          'My first sketch for the design shelf was a gradient generator. Then I ran the check I run before writing any tool, and found that [CSS Style Studio](/css-tools) already draws gradients. Two tools for one job makes the count go up and the site get worse. That is how tool sites rot: a hundred pages that each do half of something, none of them worth bookmarking. The derived-not-duplicated rule exists exactly for that moment, so design got something the shelf genuinely lacked instead. Every candidate since has faced the same question: does this cover a job nobody else on the shelf covers?',
        ],
      },
      {
        heading: 'The PDF pair',
        paragraphs: [
          '[Page Numbers](/pdf-page-numbers) stamps numbering onto every page, and before it commits anything it shows you your own first page with the stamp overlaid. Top or bottom, left, center or right, margin and size in real PDF points, four formats from plain 1 to Page 1 of N, a skip-the-cover switch, a first-N cap. The numbering math sits beside the preview so you can check it yourself: three pages, "Page 1 of 3" lands on page 1, and a skipped cover still counts toward the total. A stamp you cannot preview is a stamp you cannot trust.',
          '[PDF Metadata](/pdf-metadata) answers a question everyone has asked at least once: why does this file still name its old author? All eight info fields read into an editable panel, every field clearable, one Blank-all switch for a clean copy. After saving, the tool reloads the bytes it just wrote and shows you what it read back, so the proof is on the page rather than in my word.',
        ],
      },
      {
        heading: 'The converters\u2019 two',
        paragraphs: [
          '[Roman Numerals](/roman-numerals) converts both ways over the range the notation actually covers, 1 to 3999, and it says so instead of hiding it. The parser is strict on purpose. Type VX and it explains that V never subtracts, rather than shrugging "invalid input". Paste a list into batch mode and every line converts, each with its own error if it earns one. Copyright pages, outline numbering, edition years, the whole attic of print formatting, handled.',
          '[Transfer Time](/transfer-time) answers the question every download bar hides: 50 GB at 100 Mbit/s, how long? The classic trap is named on the card, because speeds are quoted in bits and sizes are quoted in bytes and there are 8 bits to the byte. The result also admits it is the best case, since protocol overhead eats real throughput. A calculator that pretends the internet is frictionless is a calculator that is wrong every time.',
        ],
      },
      {
        heading: 'The design check and the device readout',
        paragraphs: [
          '[Color Blind Simulator](/color-blind) runs your image through protanopia, deuteranopia and tritanopia plus grayscale, each panel beside the untouched original, each downloadable as a PNG. The math is the published Machado matrices in linear RGB, computed per pixel on your own Canvas. The page states plainly that the simulation is directional and not clinical: it is a design check, and you should see a doctor about your eyes, not a website.',
          '[Screen Info](/screen-info) is the straight version of "what is my screen resolution". Screen, viewport, pixel ratio, the physical-pixel wallpaper hint, color depth, cores and memory where the browser exposes them. Everything reads after the page mounts, updates live as you resize, and is stored nowhere, because "what is my resolution" has never once needed a database.',
        ],
      },
      {
        heading: 'How the six pair with the rest of the shelf',
        paragraphs: [
          'A thin-shelf tool earns its slot twice: once for the job it covers, once for the workflow it completes. Page Numbers finishes what the compress-merge-split trio starts, so a scanned stack goes in raw and comes out numbered, cleaned and ordered. Roman Numerals sits next to [the developer bench](/themes/developer). Transfer Time pairs with the file shelf: before moving something by [peer-to-peer share](/share), you can know whether it is a coffee break or a lunch break. Color Blind Simulator belongs to the design shelf as a pre-flight check before a palette is committed, and Screen Info pairs with [what a website can see about you](/blog/what-a-website-can-see-about-you). Your device reads the web and the web reads your device; these are the two halves of that conversation.',
        ],
      },
      {
        heading: 'What they cost your privacy',
        paragraphs: [
          'Nothing, and I mean that in the boring sense. These six never talk to a server at all. They sit in the lane the privacy band on every page names, computed entirely in your tab. The two PDF tools carry exactly one localStorage key between them (the stamp panel\u2019s remembered choices), and the other four keep none. The rest of the catalog splits between tools that make one stated server stop and tools that open live rooms; every page states which lane it runs in. If you think a shelf is still thin, the [feature-request page](/feature-request) is where the strongest arguments land, and [how the catalog is organized](/blog/how-the-catalog-is-organized) explains why the shelves are shaped this way at all.',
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
    title: 'Five more tools on the shelves',
    description:
      'A contrast checker the search box was already asking for, a bill splitter that confesses its rounding, the CGPA conversion AKTU students actually need, an SIP projection that prints its assumptions, and a URL bench.',
    date: '2026-12-23',
    readingMinutes: 6,
    intro:
      'Every few weeks I walk the shelves and ask one question: which real jobs does this catalog still answer only partially? This round the walk produced five tools, and the list started with an embarrassment: the search page has carried the seed \u201ccontrast checker\u201d for weeks, seeding pages about a tool I had never built. That mismatch is the kind of thing a catalog should fix in the direction of the person typing, not the inventory, so five tools went up in one batch. All five are instant, all five compute in your tab, and none of them keeps a localStorage key \u2014 reload resets every panel, which for these jobs is the honest default: the numbers belong to the moment they were asked in.',
    sections: [
      {
        heading: 'The pair the eye cannot judge',
        paragraphs: [
          '[Contrast Checker](/contrast-checker) answers the accessibility question with the math left in the open. Type a foreground and a background, and the WCAG ratio computes per keystroke from the published relative-luminance formula \u2014 both luminance values print beside the score, because 4.52:1 with its L1 and L2 shown is checkable and 4.52:1 alone is a vibe. Four verdict badges land at once (AA normal at 4.5:1, AAA at 7:1, AA large at 3:1, UI components at 3:1), and the pair is then read on real text: a sample block renders your own colors as a heading, a paragraph and a small UI chip row, so the large-text and icon verdicts get judged on elements that actually carry them. Alpha is deliberately unsupported, and the reason is printed where a quieter tool would hide it: a semi-transparent pair resolves to a different solid color depending on what sits underneath, so scoring the RGBA pair directly would grade a color nobody ships.',
        ],
      },
      {
        heading: 'The arithmetic after dinner',
        paragraphs: [
          '[Bill Split & Tip](/bill-split) does the calculation the table argues about. Tip presets at 0, 5, 10 and 15 percent plus a custom figure, any table of one to fifty people, and per-person shares to two decimals shown with and without the tip, because those are two different numbers and the check app blurs them. The interesting corner is the rounding switch: round every share up to whole units and the tool states its own consequence \u2014 the overpay lands on the page as a number beside the exact split, because rounding that hides its remainder is just a smaller lie. The panel is currency-agnostic on purpose: plain numbers, no symbol, no exchange-rate guess, because what the units are is your table\u2019s business, not mine.',
        ],
      },
      {
        heading: 'The number every form asks for',
        paragraphs: [
          '[CGPA \u2194 Percentage](/cgpa-percentage) exists because the conversion every application form asks for has no single formula \u2014 institutions publish their own, and a converter that picks one quietly is wrong for half its users. Four conventions ride the page: the AKTU circular\u2019s (CGPA \u2212 0.75) \u00d7 10, CBSE\u2019s \u00d7 9.5, the plain linear \u00d7 10, and a custom multiplier for the circular in your own drawer. Both directions convert live with the exact formula and its inverse printed beside every result, out-of-range inputs are refused with the limit named rather than clamped, and a semester list computes an equal-credit SGPA mean whose credit-weighting assumption is stated in the same breath as the number. The AKTU pairing is no accident \u2014 it is the same audience [Repeat Rank](/blog/repeat-rank-my-second-site) is built for, and the two tools now live one shelf apart: the ranker for what to study, the converter for what the result is worth on a form.',
        ],
      },
      {
        heading: 'The habit and its honest assumptions',
        paragraphs: [
          '[SIP & Compound Growth](/sip-growth) projects what a fixed monthly habit turns into, and it keeps its assumptions where you can see them. Monthly SIP or one-time lumpsum, an expected return, a horizon up to forty years, an optional yearly step-up that raises the amount every twelve months, monthly compounding at the stated convention (annual rate \u00f7 12), a year-by-year table under a scrolling card, and a compact SVG chart that draws invested against value so the crossover compounding makes is visible. The field I care most about is the inflation one: add a percent and the same end value reprints in today\u2019s money, because a nominal crore and a real one are different numbers. The honesty is printed rather than implied: a constant return is an assumption markets do not honor, and the projection is arithmetic, not advice.',
        ],
      },
      {
        heading: 'The string that arrives half-broken',
        paragraphs: [
          '[URL Parser](/url-parser) is the teardown and rebuild bench for the strings that arrive broken in ways you can only half-see. Paste any URL and every part lands in its own row through the browser\u2019s own URL API: protocol, hostname, explicit port with the default named when absent, path segments as chips, fragment, and a query table where decoded and raw values sit side by side. Duplicate query keys are counted and listed instead of silently overwritten \u2014 ?tag=a&tag=b is the honest case most parsers skip. Credentials are reported as present or absent and never echoed, because a parser that echoes a password back is a leak with a UI. Editing runs both directions: add, edit or remove a parameter and the URL rebuilds live with correct percent-encoding, then gets checked by the same parser as a pasted link, so a broken rebuild is refused with the reason named. It belongs on [the developer bench](/blog/the-developer-bench), next to the other paste-inspect-move-on tools.',
        ],
      },
      {
        heading: 'Where they sit',
        paragraphs: [
          'The catalog is now 239 tools: the design shelf carries ten with the contrast checker, the calculators shelf carries twenty with the bill, the CGPA conversion and the SIP projection, and the developer bench carries twenty-one with the URL teardown. Every one runs in your tab, uploads nothing, and keeps no key on your disk \u2014 the same gate every tool on [the calculators shelf](/themes/calculators) and [the design shelf](/themes/design) passes. If the job you came for is still missing, [tell me](/feature-request); the walk that found these five starts from exactly those requests.',
        ],
      },
    ],
  },
  {
    slug: 'the-seed-first-five',
    title: 'Five tools the search box was already asking for',
    description:
      'A GST calculator the seed list had been waiting for, a subtitle clock, a transcriber with one stated trip, campaign links that refuse to double-tag, and the sun\u2019s schedule computed from the published equations.',
    date: '2026-12-24',
    readingMinutes: 7,
    intro:
      'This round of the shelf walk started in an unusual place: my own search seed list. It is a list of the words people actually type, and it turned out to be a mirror with a smudge \u2014 the seed \u201cgst calculator\u201d had been sitting in it for weeks, generating honest-looking search pages about a tool I had never built. That mismatch is the same embarrassment last round\u2019s contrast checker fixed, and once I saw one, I looked for the others. Five tools went up, every one of them dedup-checked against the full catalog before a line was written, and four candidate ideas were rejected in the same pass because the catalog already answered them \u2014 an age calculator (Date Math Studio does it), a metronome (Sound Tools has one), a list cleaner (Text Tools already sorts and dedupes lines) and PDF merge/split (PDF Toolkit\u2019s whole job). Derived, not duplicated, or not shipped at all. Four of the five compute entirely in your tab and keep no localStorage key; the fifth makes one stated trip, and its page names it before you take it.',
    sections: [
      {
        heading: 'The tax question, in both directions',
        paragraphs: [
          '[GST Calculator](/gst-calculator) exists because the tax question splits in two and most answers only do one half. Adding tax to a base price is a multiplication; removing it from a final price is a division by the multiplier (1 + rate/100), and the back-of-the-envelope version that subtracts a percent of the total gets a different, wrong number, because the tax was never added on top of itself. Both directions compute live, at the slab presets (5, 12, 18, 28) or any custom rate, with the working multiplier printed beside the result so the arithmetic stays checkable. The split follows the toggle: intra-state shows CGST and SGST as equal halves, inter-state shows IGST whole \u2014 and that split is precisely why the slot opened. The quotation and invoice sheets carry one tax line per sheet and say so in their own words: no per-item classes, no CGST/SGST split, because representing it dishonestly would be worse than not representing it. The calculator is where the split math lives, and the tools stay documents. Everything is plain, currency-agnostic numbers, so the same panel does VAT; and the page states its own limits in the same breath as its features: slabs are policy and move, your invoice\u2019s rate always wins, and this is arithmetic at the rate you type, not filing advice.',
        ],
      },
      {
        heading: 'The timing layer',
        paragraphs: [
          '[Subtitle Shifter](/subtitle-shift) fixes the layer where most subtitle problems actually live: not the words, the timing. The video was re-encoded 25% faster and every cue now drifts; the file was cut for a 23.976 fps print and the player runs 25; the whole track lands three seconds early. Paste an .srt or a WebVTT file and two operations handle all of it, combinable: a shift in seconds (negative moves earlier) and a speed scale by any factor \u2014 including as a fraction, so you can type 25/23.976 exactly as the problem was stated and read back the exact factor you used. The output format is a choice rather than a side effect, so the conversion rides along in either direction. The edges are stated, not swallowed: cues pushed before zero are clamped and named, unreadable blocks land in a warnings block with their line numbers, VTT positioning settings survive VTT output and are named as dropped when the target is SRT, which has no such field. The words, line breaks and settings carry through as written \u2014 only the clock moves. It is [Add Subtitles](/video-subtitles)\u2019s sibling, not its double: that bench attaches or burns a file into a video; this one repairs the file itself, and neither re-encodes a single frame.',
        ],
      },
      {
        heading: 'The recording, and the one stated trip',
        paragraphs: [
          '[Audio Transcriber](/transcribe) is the honest exception of this batch, and its page leads with it. The catalog had live dictation for months \u2014 [Voice Notes](/voice-notes) listens through the browser\u2019s own speech engine, which stops at Chromium and at a live mic. What it could not do was take a file that already exists: the lecture recording, the interview, the meeting export, the voice memo. This page does that one job. Drop a WAV, MP3, M4A, OGG, FLAC, AAC or WebM file up to 8 MB and it is read and previewed entirely on the device; tick the consent line \u2014 asked fresh every visit, never remembered \u2014 and run it once: the audio bytes travel to the AI gateway for that single run, the same lane every AI tool here drives through, and nothing about them is stored, on the server or in your browser. The transcript comes back as plain text to read, copy or download, and the honesty runs both ways about what it is: no timestamps, no speaker labels, and accuracy is the accuracy you get \u2014 clean speech transcribes well, overlapping voices do not, and that is a fact about the job the page prints rather than hides. The gateway grew its second audio task alongside text-to-speech: same guards, same limiter, same single concurrency slot, nothing logged.',
        ],
      },
      {
        heading: 'The tagged link, checked like you would',
        paragraphs: [
          '[UTM Campaign Builder](/utm-builder) builds the link a campaign needs and then does the checking most builders skip. The base URL is validated through the browser\u2019s own URL API \u2014 a malformed one is refused with the reason named \u2014 and the five fields fill from presets or free text: sources like instagram, youtube, x and newsletter, mediums like social, email, cpc and video. The built URL percent-encodes correctly live, and the parameter table shows every value raw beside decoded, so the space in a campaign name is visible both as %20 and as the space it becomes. The checks are the point: a base URL that already carries utm_* parameters is flagged, counted and listed, and the rebuild replaces them instead of stacking a second set \u2014 because a URL with two utm_source values tracks nothing reliably. A missing source or medium is warned about, since a tagged link without them is attribution theater. And the parse-back field takes any existing campaign link and fills the fields from it \u2014 the same teardown [URL Parser](/url-parser) runs, scoped to the tagging you are about to send out.',
        ],
      },
      {
        heading: 'The sun, from the equations',
        paragraphs: [
          '[Sunrise & Sunset Times](/sun-times) computes the day\u2019s schedule from the published NOAA solar equations \u2014 hand-written math in the tab, no library, no lookup service, no network \u2014 which is why it works offline, for any coordinates, for any date a century out. Civil dawn and dusk at the \u22126\u00b0 horizon, sunrise and sunset at \u22120.833\u00b0 with refraction folded in, solar noon, day length, and the golden-hour windows at +6\u00b0, labeled as the approximation photographers actually use. Every event reads in UTC and in your device\u2019s timezone with the convention stated in plain words: the sun does not care about zones, so for a place far from you, read the UTC column and convert once. The location button reads the GPS chip through a browser permission and sends nothing anywhere. The edge I care most about is the polar one: inside the Arctic circle in summer, the honest answer is \u201cthe sun does not set today\u201d \u2014 the hour-angle equation has no solution, and most calculators paper over that with a fabricated time. This one prints the fact, because a schedule that lies at the solstice is worse than no schedule. Longyearbyen rides beside Delhi as a sample for exactly that reason.',
        ],
      },
      {
        heading: 'Where they sit',
        paragraphs: [
          'The catalog is now 244 tools, and the 240 goal the stat band has been measuring toward is met and passed: the AI shelf carries twelve with the transcriber, the video shelf nineteen with the subtitle clock, the developer bench twenty-two with the campaign links, the calculators shelf twenty-one with the GST bench, the everyday shelf thirteen with the sun\u2019s schedule. Four of the five keep nothing on your disk and touch nothing on the network; the fifth says exactly where its bytes go, once, before you take it. The same gate every tool on [the calculators shelf](/themes/calculators) and [the AI shelf](/themes/ai) passes. The seed list is clean now \u2014 every word in it points at something that exists \u2014 and if the job you type is still missing, [tell me](/feature-request); the next walk starts there too.',
        ],
      },
    ],
  },
  {
    slug: 'five-jobs-nobody-owned',
    title: 'Five jobs nobody owned',
    description:
      'A curl command that becomes a fetch call, a depreciation schedule that refuses to cross salvage, a breath pattern paced on timestamps, noise synthesized from arithmetic, and a shoe chart printed in full.',
    date: '2026-12-25',
    readingMinutes: 7,
    intro:
      'This round of the shelf walk went back to the older method: read every shelf, name the jobs, and check each candidate against the full catalog before a line is written \u2014 the walk Q12 and Q14 ran. Five candidate ideas died in the pass because the catalog already answered them, and I would rather tell you that than pretend the shelves were empty: a macro-split calorie calculator (Body Metrics Studio already extends its TDEE into maintain, mild-loss and gain targets), an overtime-pay calculator (Salary Converter applies the multiplier and prints the pipeline), a tip calculator (Bill Split & Tip owns it, rounding argument included), a pregnancy countdown (the Due Date Estimator runs Naegele\u2019s rule with the cycle adjustment) and a workout-interval timer (Timer Studio\u2019s tabata mode is that, on clocks that do not drift). What survived were five jobs nobody owned, and the interesting part is why each one was empty \u2014 the unit converter correctly refuses shoe charts because a size is a convention, not a unit; the API tester sends requests but nothing on the bench reads the command text; the tone generator makes pure tones, not the colored noise. All five run entirely in your tab and keep no localStorage key \u2014 reload resets every panel, which for these jobs is the honest default.',
    sections: [
      {
        heading: 'The command, translated',
        paragraphs: [
          '[Curl to Fetch](/curl-to-fetch) exists because of a sentence I kept hearing: \u201cthe docs give a curl command and I need the fetch call.\u201d The translation is a text-to-text parse \u2014 the command is never executed, because [API Tester](/api-tester) is the bench that actually sends one, and a page that quietly fired your request with your token in it would be a privacy lie with a pretty interface. The parser reads the everyday grammar: methods, repeated headers, the -d family, -F multipart, -u auth, quoted strings and backslash line continuations, so a command copied straight from documentation pastes in as-is. The part I am proudest of is what happens to the flags: the ones that need no translation are named with their reasons (-L because fetch follows redirects by default, --compressed because the decompression is automatic), and the two that cannot translate honestly are stated as differences \u2014 fetch has no insecure mode, and a timeout is AbortController\u2019s job, not this line\u2019s. Unknown flags land in a warnings list with the flag named, never dropped silently, because a converter that silently eats a flag is a converter that produces code you cannot trust.',
        ],
      },
      {
        heading: 'The schedule that will not lie',
        paragraphs: [
          '[Depreciation Calculator](/depreciation) builds the asset schedule the word implies: straight-line, declining balance at any rate, double-declining at 2 \u00f7 life, one row per year with the method\u2019s formula printed beside every charge so the table is checkable rather than trusted. The rule I care most about is salvage: a declining charge that would take the book value below salvage is capped, the row where the cap landed is named in place, and the flat years after it are stated \u2014 because a schedule that walks an asset into negative book value is not computing, it is lying with decimal places. Straight-line\u2019s final year absorbs the exact remainder instead of drifting by a rounding cent, and the inputs are refused with the limit named: salvage above cost, a non-integer life, a negative amount. The jurisdiction line prints on the page in the same breath as the features \u2014 this is the arithmetic of the three methods, and your accountant\u2019s method wins \u2014 because a calculator that hides its own scope behind confident numbers is worse than no calculator.',
        ],
      },
      {
        heading: 'The breath, paced properly',
        paragraphs: [
          '[Breathing Guide](/breathing-guide) runs the patterns people search by name \u2014 box 4-4-4-4, 4-7-8, resonant 5.5-5.5 \u2014 plus a custom panel where a phase set to zero is skipped and the resulting sequence is shown before you start, so the pattern you run is the pattern you read. A disc scales with the phase, and the timing runs the discipline every clock on this site runs: performance.now() timestamps inside a requestAnimationFrame loop. That detail is not pedantry \u2014 an interval-counter timer drifts exactly when a phone locks its screen, which is when someone is most likely to be mid-breath, so a throttled tab costs frames, not seconds. An optional soft tone marks each phase change, synthesized through WebAudio, off by default. And the health line is on the page, not in a footnote: this is a pacing aid, not medical advice, breath patterns can make some people dizzy, and stopping is the right answer to dizziness \u2014 a sentence most breathing apps would rather you did not read.',
        ],
      },
      {
        heading: 'The noise, from arithmetic',
        paragraphs: [
          '[Noise Generator](/noise-generator) makes masking sound the honest way: white noise from uniform random samples, pink noise through the published Paul Kellet filter, brown noise by leaky integration \u2014 computed sample by sample into a five-second buffer and looped through WebAudio when you press play. No audio files download, nothing streams, and the provenance of the sound is code you can read. The scope is stated where it belongs: this page synthesizes colored noise and nothing else \u2014 no rain, no waves, no recorded soundboards \u2014 because the moment a page starts shipping recordings it also starts shipping their provenance problem. A volume dial rides the gain node, colors swap mid-play, and the sleep timer stops at 15 to 60 minutes on a timestamp-driven countdown that prints the minutes remaining, so a locked phone still stops on time. The five-second loop seam is named instead of hidden, because pretending a loop has no seam is the kind of small dishonesty that spreads.',
        ],
      },
      {
        heading: 'The chart, printed in full',
        paragraphs: [
          '[Shoe Size Converter](/shoe-size) is the tool the unit converter correctly refuses to be. Sizes are a convention, not a unit \u2014 there is no exact factor \u2014 so the honest move is a lookup table printed in full, and that is what the page is: men\u2019s and women\u2019s adult charts across US, UK, EU and foot length in centimetres, the measure that travels best between brands, measured standing from heel to the longest toe. Both directions work: pick a region and size and the row lights up, or type a foot length and the nearest rows surface, with the between-sizes question answered the way fitters answer it \u2014 round up. The India note is one sentence, not a fifth chart: Indian sizing follows the UK numbering, so the UK column is the India column. And the limits are on the page because they are the truth of the job \u2014 brands vary by up to half a size, kids\u2019 charts are their own machinery, and a specific brand\u2019s own table wins over any generic one. This page gets you the right neighborhood; the brand\u2019s ruler confirms the address.',
        ],
      },
      {
        heading: 'Where they sit',
        paragraphs: [
          'The catalog is now 254 tools: the developer bench carries twenty-four with the command translation, the business shelf fourteen with the asset schedule, the everyday shelf fifteen with the breath clock, the audio shelf thirteen with the colored noise, and the converters shelf eleven with the size chart. Every one runs in your tab, uploads nothing, and keeps no key on your disk \u2014 the same gate every tool on [the developer bench](/themes/developer) and [the converters shelf](/themes/converters) passes. The og generator learned an --only flag for this round, so a batch renders its own five cards without re-rendering the whole catalog. If the job you came for is still missing, [tell me](/feature-request); the walks keep finding the shelves that way.',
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
    title: 'The fourth five: jobs the shelves still lacked',
    description:
      'A radio speller for the ICAO alphabet, a user-agent string torn down honestly, the courier’s chargeable weight, the paint a room needs, and the tire size decoded with its speedometer error.',
    date: '2026-12-26',
    readingMinutes: 7,
    intro:
      'The fourth round of the shelf walk — the same method every time: read every shelf, name the jobs, and check each candidate against the full catalog before a line is written. Five candidate ideas died in the pass because the catalog already answered them, and I would rather tell you that than pretend the shelves were empty: a pomodoro timer (Timer Studio already runs work/short/long phase cycling on clocks that do not drift), a dice-and-coin set (Random Picker Studio owns coin flips, dice from d4 to d20 and custom, on crypto randomness), a currency converter (it needs live rates, and rates on a zero-network page go stale — the honest version of that job cannot exist here, so it stays refused rather than faked), a compound-interest projection (SIP & Compound Growth already runs lumpsum plus monthly compounding with the year-by-year table) and a days-until countdown (Date Math Studio owns date differences in both directions). What survived were five jobs nobody owned, and the interesting part is why each one was empty — Morse is Morse, not the radio alphabet; Device Test reads your own device live, but nothing on the bench reads a string you paste; the business shelf bills time and money but not volumetric mass. All five run entirely in your tab and keep no localStorage key — reload resets every panel, which for these jobs is the honest default.',
    sections: [
      {
        heading: 'The spelling the radio uses',
        paragraphs: [
          '[NATO Phonetic Speller](/nato-alphabet) translates text into the ICAO/NATO spelling alphabet and back. The forward pass walks your text word by word — A becomes Alfa, digits become Zero through Nine, and anything unmapped passes through visibly with a count, because a speller that eats symbols is a speller you cannot trust over a bad line. The reverse pass parses pasted code words case-insensitively and punctuation-tolerantly, so a callsign you received goes back to text in one step. The spellings are the official ones and the page leaves them that way: Alfa with one F and Juliett with two T are the standard’s own spellings, not typos, and the digit table carries the radio pronunciations — Wun, Too, Tree, Fower, Fife, Ait, Nin-er — beside the plain words, because the pronunciation guide is part of the standard, not decoration.',
        ],
      },
      {
        heading: 'The string that lies politely',
        paragraphs: [
          '[User Agent Reader](/user-agent-reader) takes the string server logs are full of and reads it into its claims, one row per part: browser and version, engine, OS and device class. The parser walks the tokens in the order browsers emit them — Edg, OPR and SamsungBrowser before Chrome, because the Chromium descendants carry the Chrome token too — and the honest corners are stated where they land: Windows NT 10.0 prints as Windows 10 or 11, because the string genuinely cannot tell them apart. The caveats render as a panel, not a footnote: a user-agent string is a self-reported claim, spoofed in one line of code; modern Chrome freezes the minor versions, so the numbers are coarse by design; client hints are the modern replacement. It belongs on [the developer bench](/blog/the-developer-bench), next to the other paste-inspect-move-on tools.',
        ],
      },
      {
        heading: 'The weight the courier bills on',
        paragraphs: [
          '[Chargeable Weight Calculator](/chargeable-weight) computes the number a courier actually bills on — the larger of what a parcel weighs and what the space it occupies weighs on paper. Volumetric weight comes out as (L × W × H) ÷ divisor with the formula printed beside the result, and the divisor is a choice, not an assumption: 5000 is the widely used default, 6000 the other one you meet constantly, 4500 and 7000 serve some express and economy services, and a custom field covers whatever your carrier printed — because the divisor is courier policy, not physics, and a calculator that hides the one it used is quoting a fiction. The governing weight is shown both ways, the half-kilo round-up sits beside the exact figure with a switch that applies it, and the shipment total multiplies the pieces. What the page refuses to invent: fuel surcharges, zone rates, minimums — your courier’s own table wins.',
        ],
      },
      {
        heading: 'The litres the room needs',
        paragraphs: [
          '[Paint Coverage Calculator](/paint-coverage) answers the question the paint aisle actually asks. The room’s dimensions give the wall area (2 × (L + W) × H, printed), doors and windows subtract at areas the page states rather than guesses — a door at 2.0 × 0.9 metres, a window at 1.2 × 1.2 — the ceiling joins optionally, coats multiply because a second coat is a doubling of the job and not a rounding error, and the coverage per litre defaults to 10 m² with the honesty printed beside it: the figure on the tin wins over any default. A wastage margin covers the tray and the drag every real job has, and the result prints twice — litres needed, and a can mix from 10, 4 and 1 litre tins with the smallest-over purchase named as such, because paint is bought in cans, not millilitres.',
        ],
      },
      {
        heading: 'The sidewall, decoded',
        paragraphs: [
          '[Tire Size Calculator](/tire-size) reads the size printed on a sidewall and turns it into the geometry it encodes: 205/55R16 becomes sidewall height (width × aspect ÷ 100), overall diameter (rim × 25.4 plus two sidewalls), circumference and revolutions per kilometre, every formula shown beside its result. The comparison is the reason the page exists: stock beside candidate lands the diameter delta in millimetres and percent, and the speedometer consequence at whatever speed you enter — a taller tire makes the speedometer under-read, the true speed prints beside the indicated one, the error in km/h and percent. The ±3% guidance prints with its nature labeled: a rule of thumb, not law — the manual, the load and the wheel-arch clearance are checks no formula settles.',
        ],
      },
      {
        heading: 'Where they sit',
        paragraphs: [
          'The catalog is now 259 tools: the text shelf carries twenty with the radio spelling, the developer bench twenty-five with the agent string teardown, the business shelf fifteen with the courier’s weight, the everyday shelf sixteen with the paint math, and the converters shelf twelve with the tire decode. Every one runs in your tab, uploads nothing, and keeps no key on your disk — the same gate every tool on [the text shelf](/themes/text) and [the converters shelf](/themes/converters) passes. If the job you came for is still missing, [tell me](/feature-request); the walks keep finding the shelves that way.',
        ],
      },
    ],
  },
  {
    slug: 'the-fifth-five',
    title: 'The fifth five: the shelves the walk found empty for a reason',
    description:
      'The care tag decoded, the pet’s chart printed openly, the status codes named, the brew ratio linked three ways, and the paper sizes drawn to scale — five jobs nobody owned, five candidates rejected with the owner named.',
    date: '2026-12-27',
    readingMinutes: 7,
    intro:
      'The fifth round of the shelf walk — same method, same honesty: read every shelf, name the jobs, and check each candidate against the full catalog before a line is written. Five candidate ideas died in the pass because the catalog already answered them, and each rejection deserves its owner named rather than a quiet shrug: a stopwatch-and-countdown set (Timer Studio already runs timestamp-accurate clocks, which is why every timer idea since the second round has died there), a VAT calculator (GST Calculator owns tax-in and tax-out in both directions — a different acronym is the same job), a plain human-age calculator (Date Math Studio computes age in years, months and days, and that rejection has stood since the third round), a tap-tempo BPM counter (Sound Tools’ metronome already carries tap tempo, averaged over the last four taps) and a quick km/h-to-mph box (Unit Converter owns exact published factors, and two units in a row is exactly its job). What survived were five jobs nobody owned — and the interesting part is why each shelf was empty: a pictogram standard no text tool can parse, a convention chart that is not calendar arithmetic, a reference that names what a request already reported, a ratio that is not a unit factor, and a table that every dropdown quietly assumes exists somewhere. All five run entirely in your tab and keep no localStorage key — reload resets every panel, which for these jobs is the honest default.',
    sections: [
      {
        heading: 'The one label no text tool could read',
        paragraphs: [
          '[Laundry Symbols Decoder](/care-label) reads the one label every household owns but nothing on this catalog could parse: the pictograms printed on a garment’s care tag. Twenty-four symbols across the six families of the care standard — washing tubs from 30 to 95 with the gentle bar and the hand, bleach triangles, tumble-dry squares, the natural-dry squares, irons with their dots, and the professional-care circles — and you build a label by tapping tiles: each tap joins the strip in order, each chip taps off, and the decode prints every meaning beside the numbers the standard publishes, 40 °C tubs and 150 °C iron dots and the P, F and W solvent circles, so the readout is checkable rather than trusted. The page is honest about its own drawings: the pictograms are rendered in this tab as recognisable approximations of the ISO symbols, and the garment’s tag wins over any decoder — which is also why the decoded sentence copies as plain text, for the torn labels and the gifts that arrive unexplained.',
        ],
      },
      {
        heading: 'The chart the pet owns',
        paragraphs: [
          '[Pet Age Calculator](/pet-age) answers the question everyone asks and every wrong tool answers with a mystery multiplier. The dogs get the widely circulated sixteen-row convention chart, split by size class — a ten-year large dog reads 66 human years while a small dog reads 56, and giant breeds carry their own rows from twelve at year one — and the full table prints on the page so the number is checkable. The cats get their own curve, fifteen and nine and four a year. Type the age in years and months and the interpolation shows its arithmetic: the two rows it sat between and the fraction it carried, rather than a number from nowhere. The honesty rides beside the result: these charts are conventions, not biology — the seven-year rule was always an oversimplification, the years vets call senior arrive earlier for the big ones, and a vet who knows the animal wins over any table. It sits on [the calculators shelf](/themes/calculators) because Date Math Studio owns calendar arithmetic and this is not it — it is a convention table, like the shoe chart, and it says so.',
        ],
      },
      {
        heading: 'The names behind the numbers',
        paragraphs: [
          '[HTTP Status Code Explorer](/http-status) is the reference half of a conversation the bench already started: [API Tester](/api-tester) sends the request and reports what came back, and this page names what came back. Forty-two codes from the RFCs, each with what it says, when real traffic hands it to you and what to check first — searchable by code or by the words the error taught you, filterable by class, because the 4-versus-5 split is the fastest diagnosis there is. The famous corners are kept honestly: 401 against 403 in one plain sentence, 418 with its April Fools’ RFC named, 451 with the book its number honours, 402 with the reservation it never shipped under, and the redirect family read apart — 301 against 308, 302 against 307, and the 304 that makes caches work. It belongs on [the developer bench](/blog/the-developer-bench), next to the tools it explains.',
        ],
      },
      {
        heading: 'The ratio that names the drink',
        paragraphs: [
          '[Coffee Brew Ratio Calculator](/coffee-ratio) does the one conversion every brew needs and every recipe prints differently. Three linked inputs — dose in grams, water in grams, the ratio as 1:R — answer in whichever direction you edit: dose and ratio produce water with the multiplication printed, dose and the water you actually poured produce the ratio with the division printed, so a 30 g dose over 500 g of water reads back as about 1:16.7 and the page calls that the filter neighborhood. Six method presets set the conventions by name — espresso near 1:2, cold-brew concentrate around 1:6 (diluted before serving, the page says so), moka at 1:10, French press at 1:15, pour-over at 1:16, drip at 1:17 — and the household conversions ride along: cups at the machine-cup or mug convention, spoons at six grams a level tablespoon with weigh-once honesty beside it. It lives on [the converters shelf](/themes/converters) with the argument printed: Recipe Converter converts cups to grams for ingredients; the 1:16 that names a pour-over is a proportional convention, not a unit factor.',
        ],
      },
      {
        heading: 'The page behind the dropdown',
        paragraphs: [
          '[Paper Size Studio](/paper-sizes) is the reference page behind every page-size setting on this site: page-size dropdowns exist inside Images to PDF and the resume preview, but a dropdown is a setting, and nobody carried the sizes themselves. Twenty-nine sheets — the ISO A series A0 to A8, the B series, the envelope C sizes and DL, and the North American set from Letter to ANSI D — in millimetres and inches, with a pixels row at 72, 96, 150 or 300 DPI computed as millimetres ÷ 25.4 × DPI and printed with its arithmetic, because the pixels a canvas or print job needs are the number people actually came for. The drawing panel overlays any two sheets to scale with the area delta as a percent — A4 beside Letter ends the decades-long argument with numbers instead of folklore — and the system’s own logic prints beside the table: A0 is exactly one square metre, every step halves it, the √2 aspect survives the halving, and C4, C5, C6 and DL take an A4 with zero to three folds.',
        ],
      },
      {
        heading: 'Where they sit',
        paragraphs: [
          'The catalog is now 264 tools: the everyday shelf carries seventeen with the care tag, the calculators shelf twenty-three with the pet\u2019s chart, the developer bench twenty-six with the status reference, the converters shelf thirteen with the brew ratio, and the design shelf eleven with the paper sizes. Every one runs in your tab, uploads nothing, and keeps no key on your disk — the same gate every tool on [the everyday shelf](/themes/everyday) and [the design shelf](/themes/design) passes. Five ideas died in the pass so the five that shipped would not be duplicates, and that trade never feels like a loss. If the job you came for is still missing, [tell me](/feature-request); the walks keep finding the shelves that way.',
        ],
      },
    ],
  },
  {
    slug: 'the-builder-five',
    title: 'The builder five: tools that hold work, not just answers',
    description:
      'The link-in-bio page you own as a file, a Gantt timeline that positions itself, a collage rendered on a canvas, the whole event on one dashboard, and a form that exports as a working HTML file — five builders, seven candidates rejected with the owner named.',
    date: '2026-12-28',
    readingMinutes: 8,
    intro:
      'This round started with a verdict handed to me, and it was a fair one: six rounds of \u201cbroader thinking\u201d had produced reference pages and one-formula boxes, and the thinking was still calculator-shaped. A field, a button, a number — useful, but it holds nothing. So the eighteenth round skipped the one-input boxes entirely and went looking for tools that hold WORK: things you build over more than one visit, where the tool\u2019s job is to keep what you made and hand it back as a file. The discovery pass ran the same discipline as every round — every candidate checked against the full 264-tool catalog first — and seven ideas died there, each with the owner named: a kanban board with drag columns (Local Checklist owns the tickable-item job; columns add chrome, not a job), a habit tracker with streak grids (Local Checklist\u2019s daily ticks already carry the yes/no — the streak is decoration on the same data), a hosted form service that collects responses (receiving answers needs a server, and a zero-upload catalog cannot honestly run one — so Form Builder ships the file and says where answers land instead of faking collection), a resume variant (Resume Builder owns that document), an invoice-and-quote variant (Invoice Studio and Quotation Generator own the billing documents), a budget tracker (Expense Tracker owns money rows) and a mind-map variant (Mind Map Maker owns node trees). What survived were five jobs nobody owned, all builder-class — and one honesty change with them: four of the five persist in this browser\u2019s localStorage under the same kontivo-* keys the checklist set uses, because builders make work worth keeping, unlike the reference tools where reload-reset was the honest default.',
    sections: [
      {
        heading: 'The page that ends in a file',
        paragraphs: [
          '[Bio Page Builder](/bio-page) builds the page people mean when they say link in bio, and it ends in a file you own rather than an account you rent. Profile, avatar and up to twelve links go in — typed without a scheme, the https:// is added and the change is printed — and the export is one standalone HTML document: inline styles, no JavaScript, no external requests, the avatar carried inside the file as a data URL (which is why the pick is capped at 2 MB), every link a real anchor with rel=noopener, and a small Built with ShareOnWeb line at the foot. The preview is a phone frame fed by the same build functions as the export, so the frame cannot drift from the file, and the theme panel tunes six accent swatches (amber the default; blue left out on purpose — the page is yours), dark or light ground, three corner styles and three typefaces. The deployment story is stated where it belongs: there is no hosting here — drop the file on GitHub Pages, Netlify, any static host, and that is the whole story.',
        ],
      },
      {
        heading: 'The timeline that positions itself',
        paragraphs: [
          '[Project Planner](/project-planner) is the Gantt a small plan actually needs. Task rows carry a name, dates, a progress percentage and one of five colors, and the timeline positions every bar by arithmetic — left and width as percentages of the span, filled to the progress — with the header picking its own cell size and printing the choice: day cells at forty-five days or less, ISO week cells with real Monday week numbers to two hundred, month cells beyond, because a year-long plan does not want two hundred day columns. A dashed today line crosses the grid when today lands in the span, the stats panel prints tasks, done, average progress, span, overdue and the longest task, and the honest refusal sits where it matters: bars are not draggable — a drag handle that silently drops a date is worse than a click — so clicking a bar focuses its editor row and the reason is printed under the grid. CSV out with RFC 4180 quoting, JSON in and out with shape validation that refuses by name, and a sample six-task launch plan that loads relative to today so the today line always has something to cross.',
        ],
      },
      {
        heading: 'The collage drawn with canvas math',
        paragraphs: [
          '[Collage Studio](/collage) puts the photographs into one image the honest way: a canvas, cover-crop math and nothing else. Up to twelve images come in through the drop zone (non-images refused with the reason, everything stays in this tab), and five layouts place them, each chip captioning its own cell math — the grid\u2019s columns come from the square root of the count so four images land two by two, the filmstrips run horizontal and vertical, the feature layout gives the first photo the left half, and the centerpiece wants exactly five and says so when the count drifts. Every cell cover-crops its image — scaled to fill, centered, the overflow clipped — so nothing stretches; gap, padding, corner radius clipped into the exported pixels, background swatches plus a validated hex, an output width of 1080, 1440 or 2160, and JPG quality are real render settings, not filters. One draw function feeds both the preview and the export, so what you see is the file you get; four generated sample tiles let the whole flow run before any of your files are picked; and there is no storage — photographs do not belong in localStorage, so no key exists and reload clears the tray.',
        ],
      },
      {
        heading: 'The four lists, one page',
        paragraphs: [
          '[Event Planner](/event-planner) is the four lists that used to live in four chat threads, joined on one page. The countdown prints from local-midnight arithmetic — days remaining, the weekday named, today called out, and a past date answered with the days since rather than a negative pretending to be a future. The guest table carries a hundred names with groups and an RSVP status, and the tally prints counts and percentages with unanswered counted as invited — the number that actually matters while you are chasing replies. The budget takes plain numbers with no currency symbol imposed and totals planned, paid and owed; the agenda rows sort themselves into a run-of-show by their time field; the checklist ticks. Copy the plan as text builds a structured summary of all four panels for the group chat, JSON export and import move the whole plan between browsers with validation that refuses by name, and a sample birthday fills every panel so the shape is visible before you type a thing.',
        ],
      },
      {
        heading: 'The form whose honesty ships inside it',
        paragraphs: [
          '[Form Builder](/form-builder) builds a real form and exports it as one standalone HTML file, and its core honesty is printed in the artifact itself: there is no server here, so the exported submit never sends answers anywhere by itself — the visitor\u2019s browser saves them as a JSON file, or, when you set a reply email and pick the mailto channel, hands them to the visitor\u2019s own mail client addressed to you, and the file\u2019s small print names the channel it uses. Eight field types carry labels, required switches and option editors (a choice with fewer than two options is refused with the reason named), the preview runs the same validation the export ships — required flags under the field, a valid submit showing the answers JSON the visitor would get — and every user string is escaped into the export, so a form title containing script tags arrives as text and not executable markup. The file works opened straight from disk, drops on any static host, and the schema exports and imports as JSON with the same refuse-by-name validation.',
        ],
      },
      {
        heading: 'Where they sit',
        paragraphs: [
          'The catalog is now 269 tools: the design shelf carries twelve with the bio page, the business shelf seventeen with the project timeline and the form file, the images shelf seventeen with the collage, and the everyday shelf eighteen with the event dashboard. Four of the five persist under the kontivo-* keys — builders make work worth keeping, and each page names its key and its Delete-everything escape; Collage is the exception and says why. Seven ideas died in the pass so the five that shipped would not be duplicates, and the pass keeps earning its keep. If the job you came for is still missing, [tell me](/feature-request); the walks keep finding the shelves that way.',
        ],
      },
    ],
  },
]
