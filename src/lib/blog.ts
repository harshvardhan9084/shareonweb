// The ShareOnWeb blog — short, honest essays about how the product works and
// why. Claims mirror actual behavior (the same rule that governs seo.ts).
// Dates follow the owner's daily-calendar rule (R30): one post per day since
// launch day 2026-11-22, no gaps — new posts fill empty days rather than old
// posts being moved again. Rendered at /blog/<slug> with Article JSON-LD.
//
// Inline links: any paragraph, list item or intro may carry Markdown-style
// [label](/path) links — site-relative paths (tools, /themes/<id>, /blog/<slug>,
// /search/<q>, /privacy, …) resolve through parsePath in the SPA, and full
// https:// links (repeatrank.com, the GitHub profile) open in a new tab.


export interface BlogSection {
  heading?: string
  paragraphs?: string[]
  list?: string[]
  /** R30: 'mono' keeps the fixed-width rendering the shortcut lists use;
   * 'plain' renders prose bullets with inline links. Default 'mono'. */
  listStyle?: 'mono' | 'plain'
  /** R30: code samples, one rendered <pre> block per entry. */
  code?: string[]
}

export interface BlogPost {
  slug: string
  title: string
  description: string
  /** ISO date, the day the post occupies on the one-post-per-day calendar
   * (launch 2026-11-22 → today). */
  date: string
  readingMinutes: number
  intro: string
  sections: BlogSection[]
}

const POST_DATA: BlogPost[] = [
  {
    slug: 'why-every-tool-runs-on-your-device',
    title: 'Why every tool on ShareOnWeb runs on your device',
    description:
      'No uploads, no accounts — and no server round-trips for the instant tools that run on your device. The architectural reason ShareOnWeb computes locally — and what that buys you beyond privacy.',
    date: '2026-11-22',
    readingMinutes: 4,
    intro:
      'Almost every "free online tool" is a thin client over somebody else\u2019s server. You pick a file, the file uploads, their machine does the work, the result downloads. It works — but it means waiting on your connection, trusting someone else\u2019s storage, and handing a copy of your data to a stranger just to crop a photo. [ShareOnWeb](/) takes the other road: the work happens in your browser, on your device.',
    sections: [
      {
        heading: 'Local first is a speed decision, not just a privacy one',
        paragraphs: [
          'Compressing an image, hashing a file, formatting JSON, generating a password — none of these jobs need a server. When the work runs on your device, the round-trip disappears. A 10 MB photo compresses in the time your upload would have taken just to leave your Wi-Fi. On a train with bad signal, [the Image Toolkit](/image) still works, because the tool never needed the network in the first place.',
          'It also removes the ceiling. There is no upload limit to engineer around, because nothing goes anywhere. The 200 MB video you want frames from is opened straight off your disk by the [Frame Grabber](/frame-grab), at your disk\u2019s speed.',
        ],
      },
      {
        heading: 'The privacy story falls out of the architecture',
        paragraphs: [
          'When a file never leaves your device, there is no copy to leak, no retention policy to read, no deletion request to file. The privacy promise on this site is short because it can be: on-device instant tools physically cannot send your data to us — and the exceptions (the [AI gateway tools](/themes/ai) that send your text once, the [link previewer](/og-preview)\u2019s one server-side fetch, the background remover\u2019s one-time model download, the [speed test](/speed-test)\u2019s Cloudflare probes) are marked in the interface, in plain sentences.',
          'The [AI background remover](/bg-remove) fetches a one-time model (~80 MB) from the vendor CDN — your image still never uploads, but the model does download, and the tool says so before you run it. The [speed test](/speed-test) talks to Cloudflare\u2019s public measurement endpoints, because measuring throughput without moving bytes is not a thing.',
        ],
      },
      {
        heading: 'Where two devices are genuinely needed, peer-to-peer',
        paragraphs: [
          'Sending a file from your phone to your laptop, sharing a screen, making a call — those need a second device, and that is what the [live rooms](/themes/live) are for: [Share](/share) moves the files, [Screen Share](/screen) shows the screen, [Call](/call) carries the conversation. They run peer-to-peer where the network allows, with a relay only for signaling and as a fallback pipe. The relay holds room state so two strangers can find each other, and it expires everything after 24 hours. Your content rides between the devices, not into a database.'
        ],
      },
      {
        heading: 'What this costs, honestly',
        paragraphs: [
          'Local-first means the heavy lifting depends on your hardware, and browser capabilities differ. A five-year-old phone will feel the [upscaler](/upscaler). Some jobs — real video encoding — run inside WebAssembly and take the time they take. That trade is deliberate: a tool that is slower on old hardware but cannot leak your files beats a fast one that uploads everything. Every page in [the catalog](/themes) states what runs where, so you can decide with the facts.'
        ],
      },
    ],
  },
  {
    slug: 'use-shareonweb-without-a-mouse',
    title: 'Use ShareOnWeb without a mouse',
    description:
      'Every navigation on ShareOnWeb is reachable from the keyboard: single keys, two-letter jumps, the command palette, and a shortcuts sheet you can open with ?. The full map, with the reasoning.',
    date: '2026-11-30',
    readingMinutes: 3,
    intro:
      'A tool site gets used in the middle of other work — hands already on the keyboard, mid-thought. Reaching for the mouse to launch a converter is friction you feel a hundred times a day. So the whole chrome of ShareOnWeb now answers to standard keys, no custom hardware, no browser extension.',
    sections: [
      {
        heading: 'The core keys',
        list: [
          '/ or s — focus the search box on the home page ("what do you want to do?").',
          't — jump to the tool catalog.',
          'm — open the menu (the hamburger in the header).',
          '? — open the keyboard shortcuts sheet.',
          'g then h — Discover (home). g then s — My Sessions. g then c — Help Center.',
          'Ctrl K or ⌘K — the command palette: start [any tool](/themes), join a session by code, or jump to any page.',
        ],
        paragraphs: [
          'Single keys and the g-sequences only fire when you are not typing in an input, so they never fight with the tools themselves. Escape closes whatever you opened — menu, palette, dialog — in the order you opened it.',
        ],
      },
      {
        heading: 'Standard semantics everywhere else',
        paragraphs: [
          'The rest is deliberately boring: Tab and Shift+Tab walk through every control, and the focus ring is always visible — never suppressed. Enter and Space activate. The hamburger menu is a real panel: it traps focus while open, returns it to the button when closed, and locks page scroll so arrow keys page through the menu, not the page behind it.',
          'The first Tab on any page lands on a skip link — "Skip to content" — so keyboard and screen-reader users do not wade through the header on every view change.',
        ],
      },
      {
        heading: 'Why not more single keys?',
        paragraphs: [
          'Because a tool site is full of inputs: session codes, [JSON](/json), [cron expressions](/cron), [text to diff](/diff). Every extra single-key shortcut is a chance to swallow a character you meant to type. The palette (Ctrl K) covers the long tail — it can do everything the single keys can, and it is the one shortcut worth building into muscle memory.',
        ],
      },
    ],
  },
  {
    slug: 'how-a-tool-ships',
    title: 'How a tool ships on ShareOnWeb',
    description:
      'From a real intention to a shipped page: the eight-step checklist that governs the catalog — component, catalog, long-form article, SEO copy, FAQs, structured data, OG card, offline coverage. No staging drawers.',
    date: '2026-11-23',
    readingMinutes: 4,
    intro:
      'The catalog went from a dozen tools toward a hundred in its first four days, and the only way that stays coherent is if every tool ships through the same door. This is the door. It is written down so anyone can audit it — including you.',
    sections: [
      {
        heading: 'It starts with an intention, not an idea',
        paragraphs: [
          'Tools enter the registry as intents — the phrases a person would actually type when stuck: "compress images for a form", "convert kb to mb", "make a qr for my wifi". If a candidate tool has no honest intent, it does not ship, no matter how easy it would be to build. [The search box on the home page](/) matches these intents, which is why typing a want gets you a tool instead of a keyword match.',
        ],
      },
      {
        heading: 'The eight steps, in order',
        list: [
          'A registry entry: name, intents, category, icon, tagline — the catalog card.',
          'The component itself, built to do the whole job (not a demo of the job).',
          'A slot in the instant surface so the tool actually runs at /<tool>.',
          'A long-form article for the tool page — what it does, what it will not do, and why. Every live tool in [the catalog](/themes) carries one now; the claim is checkable on any page, for example [QR Studio](/qr) or [PDF Toolkit](/pdf).',
          'SEO copy: a hand-tuned search title and description for that tool\u2019s terms.',
          'FAQs written from the tool\u2019s real behavior, mirrored into FAQPage structured data.',
          'A per-tool OG card so shares on social look like the product, not a gray box.',
          'A place in the service worker\u2019s offline plan: it precaches the app shell and the ten most-used tool pages, and every other tool page caches itself the first time you open it — so it opens offline from then on.',
        ],
      },
      {
        heading: 'Why the long-form article matters more than it sounds',
        paragraphs: [
          'The article forces honesty. Writing "what this tool will not do" exposes scope lies before users do — the [encrypt page](/encrypt) says plainly that its container opens only here and not with GPG; the [speed test](/speed-test) says exactly which endpoints it measures against and how much data the test moves. Search engines and answer engines reward that specificity, but the real reason is that it makes the catalog trustworthy.',
        ],
      },
      {
        heading: 'Nothing ships half-done',
        paragraphs: [
          'A tool is either behind the gates or it is not in the catalog. The first hundred passed all eight on ship day; the newer batches pass the other seven at launch — entry, component, instant slot, SEO copy, FAQs, OG card, offline coverage — and the long-form article, the eighth, ships after the page does. The gate is late, not skipped: there is no staging drawer, no "beta" tab, no hidden list. The registry counts exactly what is live, and [the sitemap](/sitemap) lists exactly those pages. When a batch ships, every QA phase runs against the real page in a real browser, not a snapshot of intent.',
        ],
      },
    ],
  },
  /* ==== Q7 posts ==== */
// Q7 batch — two essays for the whole audience, not a niche. Every claim
// mirrors actual behavior (the same rule that governs blog.ts).

  {
    slug: 'what-a-website-can-see-about-you',
    title: 'What a website can actually see about you',
    description:
      'Screen size, language, timezone, hardware hints: what the browser hands over automatically, what waits for your permission, and how to check your own exposure.',
    date: '2026-12-12',
    readingMinutes: 6,
    intro:
      'Every page you open asks your browser a handful of quiet questions, and the browser answers before you have finished reading the headline. How big is the screen? Which language do you prefer, and what time zone are you in? None of that is a hack — it is how pages adapt to phones, serve the right translation and pick video quality your device can play — but it is worth knowing exactly which facts leave your device by default, which ones wait behind a permission prompt, and which never move at all. You can check all three categories yourself in [Camera & Mic Test](/device-test) on this site, which reads the same facts in the open and sends nothing anywhere.',
    sections: [
      {
        heading: 'What leaves your device before you click anything',
        paragraphs: [
          'Your browser hands every site a small dossier the moment the page loads: the screen resolution and the window size inside it, the pixel ratio that distinguishes a Retina display from a standard one, your preferred languages, your time zone, and the user agent — a long string describing your browser and operating system. Alongside those travel hardware hints: how many CPU cores the device reports, a rough memory class, whether the screen is touch-enabled, and whether you are online at all. [Camera & Mic Test](/device-test) lists every one of these on a single info card you can copy, because they are precisely the facts every other page receives without asking you first.',
          'Each fact has an honest job. Screen size drives responsive layouts. Language picks which translation a page serves you. The time zone is how a calendar shows your local noon instead of UTC. The hardware hints let a video site choose a resolution your device can actually play rather than stutter through one it cannot. The catch is not any single answer — it is the combination. A screen size, a language pair and a time zone together describe a person far more precisely than any of them alone, which is why the set is worth knowing about even though no individual item is sensitive.',
        ],
      },
      {
        heading: 'What waits for your permission',
        paragraphs: [
          'The genuinely personal sensors are gated. Your camera and microphone stay dark until you press a button and then allow the browser\u2019s prompt — [Camera & Mic Test](/device-test) requests them only when you start a test, reports what the track actually delivers, and if you have denied a permission it explains how to unblock it instead of failing silently. Location, notifications and other sensitive APIs work the same way: the page asks, the browser relays the question, and your answer is the only key. The padlock or permissions icon in your address bar shows what you have granted to the current site and lets you revoke it.',
          'Observability is the part that matters as much as the prompt. When you close a panel in [the test](/device-test), the stream stops and the hardware light goes out. There is no recording code on that page — no MediaRecorder anywhere — and the page states this in plain sentences rather than asking for trust. That is the shape of a healthy permission: narrow, visible, and yours to end.',
        ],
      },
      {
        heading: 'What no page can reach on its own',
        paragraphs: [
          'Three things stay out of reach no matter how the page is written. The first is your files: a site receives a document only when you pick it and hand it to the page, and the browser hands over that one file — not the folder around it, not your drive.',
          'The second is your other tabs. Every site is walled off from every other by the same-origin rule. The [HTML/CSS/JS playground](/html-css-playground) on this site demonstrates the wall explicitly: its preview runs in a sandboxed iframe with no same-origin access in either direction, so your page cannot touch the site and the site cannot touch your page — the same boundary every site you visit lives behind.',
          'The third is your browsing history. A page sees the address you arrived from at most, and nothing else, unless an extension installed in your browser reads it for them — the one case where software with deep access ends up on your device because you put it there yourself.',
        ],
      },
      {
        heading: 'Check your own exposure',
        paragraphs: [
          'You do not have to take an essay\u2019s word for any of this. [Camera & Mic Test](/device-test) reads the whole default dossier — screen, window, pixel ratio, CPU cores, memory hint, touch, languages, time zone, user agent, online state, cookie and secure-context status — into one card you can copy for a support ticket. The camera and microphone panels show what a permission actually buys once granted: the camera\u2019s real resolution and a frame rate that is measured over two seconds rather than trusted, and a live microphone level meter with the sample rate beside it.',
          'The privacy part is architectural, not a promise. The readings are rendered on your device, and there is no upload code on the page. The camera and microphone streams exist only inside the tab and stop the moment you press Stop or close the panel. You can even open your browser\u2019s network inspector while the page runs and watch it send nothing — the strongest kind of claim a page can make is the kind you can verify yourself.',
        ],
      },
      {
        heading: 'What a VPN does and does not change',
        paragraphs: [
          'A VPN routes your traffic through somebody else\u2019s server, so sites see that server\u2019s network address instead of yours, and the network you are on sees an encrypted tunnel instead of your destinations. It changes none of the dossier. Your screen size, languages, time zone, hardware hints and user agent read exactly as before, because they come from your device, not your network. Mask the network address and the browser-level facts become the sharpest identification a site still has — honest to know, not alarming, and exactly the kind of thing you can see listed on the info card rather than guessed at.',
        ],
      },
      {
        heading: 'Practical takeaways',
        list: [
          'Grant permissions per site and per purpose: start a camera or microphone test when you need one, press Stop when you are done, and the hardware light goes out.',
          'Review what you have allowed with the padlock or permissions icon in the address bar, and revoke anything you do not remember granting.',
          'Treat extensions the way you treat permissions — install rarely, and only when the access an extension asks for makes sense for what it does.',
          'A VPN hides your network address and encrypts the local hop; it does not change what your browser tells pages about your device.',
          'When a tool promises to handle your files, look for where the work happens — in the tab or after an upload. The tools on this site state which, on the page — [the privacy shelf](/themes/security) is where the ones about your data live.',
        ],
        paragraphs: [
          'Most of what a page sees automatically is boring, and the parts that are not are behind prompts you control. Knowing the edges — what flows by default, what waits for your yes, what never moves at all — turns a vague worry into a short checklist, and Camera & Mic Test exists so you can walk that checklist on your own screen, in your own browser, without taking anyone\u2019s word for it.',
        ],
      },
    ],
  },
  {
    slug: 'your-browser-is-a-real-computer',
    title: 'Your browser is a real computer now',
    description:
      'SQLite in a tab, ffmpeg encoding on your CPU, OCR models that download once — what WebAssembly lets a browser do now, and where it honestly falls short.',
    date: '2026-12-11',
    readingMinutes: 6,
    intro:
      'For most of the web\u2019s history, the browser was a viewer: pages showed you things, and anything heavy — converting a video, running a database query, reading text out of a scan — meant uploading your file and waiting for somebody else\u2019s machine. That split is no longer forced by the platform. WebAssembly lets a tab execute real compiled engines, and on this site that means a genuine SQLite database, full video encoding and optical character recognition in twelve languages now run on your device. Here is what changed, what actually runs in a tab today, where the honest limits sit, and why that architecture is also the reason the tools are free.',
    sections: [
      {
        heading: 'How web tools used to work',
        paragraphs: [
          'The old pattern is still everywhere: you pick a file, it uploads over your connection, a queue holds it, a server processes it, and the result downloads — provided the file is under the size cap, provided there is no watermark, and provided you accept that a copy of your data now sits in somebody else\u2019s storage. For anything large or private, the trade is bad twice over. You wait on the upload, and you extend trust to a service whose storage practices you cannot inspect.',
          'The pattern existed for a technical reason, and it was a real one. Browsers could not run heavy code: JavaScript alone was too slow for video encoding, databases or recognition models, so the computation had to live on the far side of the network. The upload was never the point — it was the workaround.',
        ],
      },
      {
        heading: 'What changed: the tab became a runtime',
        paragraphs: [
          'WebAssembly is a binary instruction format that modern browsers execute at close to compiled speed. Instead of reimplementing engines in JavaScript, developers compile the real ones — a video encoder, a database, an OCR recognizer — to WebAssembly and load them into a page, where they run alongside the standard Web APIs for files, audio, canvas and workers. A browser tab became something you could target with serious software, not just documents and scripts.',
          'The evidence here is concrete, and each tool names its engine: ffmpeg compiled to WebAssembly drives the video work, sql.js drives the [SQL Playground](/sql-playground), Tesseract reads the text in [OCR Studio](/ocr-studio), and an image-segmentation model powers the [AI background cutout](/bg-remove). Every one of them executes on your CPU, inside the tab, after a one-time download of the engine itself — your files never join them on any server.',
        ],
      },
      {
        heading: 'A real database that exists only in your tab',
        paragraphs: [
          '[SQL Playground](/sql-playground) is the cleanest demonstration. It runs actual SQLite — the sql.js build compiled to WebAssembly, loaded once from a CDN — so you can create tables, apply a schema inside a real transaction where a mid-script failure rolls back and names the exact line, and run queries with Ctrl/Cmd+Enter against a one-click sample dataset of customers, products and orders. Results land in a grid you can export as CSV, and existing .sqlite or .db files open straight in.',
          'One design choice deserves notice: the database is memory-only, and the page says so. Close the tab and everything is gone — the way to keep your work is the Download .sqlite button, which exports the live database as a standard file that any other SQLite tool opens. You get a real artifact on your disk and no residue on anyone else\u2019s.',
        ],
      },
      {
        heading: 'Video, text and images, all in the tab',
        paragraphs: [
          'The same pattern carries the heavy media. [Video Studio](/video-studio) runs a self-hosted ffmpeg engine — about 32 MB, fetched once and cached — and does real compression and trimming on your CPU: quality presets or a custom CRF, resolution and frame-rate control, a fast keyframe cut or a frame-exact re-encode, with standard MP4 (H.264 + AAC) output that plays anywhere. The file never uploads; the progress bar reflects honest on-device timing rather than a server queue.',
          '[OCR Studio](/ocr-studio) reads text from images and scanned PDFs with Tesseract compiled to WebAssembly, across twelve combinable languages. Each language model downloads once — roughly 10–15 MB — and is cached, after which recognition runs on your device. [Background Remover](/bg-remove) works the same way with an image-segmentation model: the model binary is a one-time download from its vendor\u2019s CDN, and every cutout after that is computed locally.',
          'The lightest example is the most universal. The [HTML/CSS/JS playground](/html-css-playground) renders your markup in a sandboxed iframe with no same-origin access in either direction, catches your script\u2019s logs and errors through a console bridge, and forces a run on demand with Ctrl/Cmd+Enter. It is a small thing next to video encoding, but it runs on the same principle: the code executes in your browser and stays in your browser.',
        ],
      },
      {
        heading: 'Where it still falls short',
        list: [
          'First use costs a download: the SQLite engine, the ~32 MB ffmpeg build and each OCR language model arrive over the network once before any work happens — the tools say so up front.',
          'The work runs on your hardware. Encoding a long video takes the time your CPU takes, and a five-year-old phone will feel it; you get live progress instead of a server\u2019s queue, but the seconds are real.',
          'Memory is the ceiling. The SQLite database lives in tab memory by design, and very large files can meet the browser\u2019s limits — the tools state the cap plainly instead of hanging silently.',
          'Accuracy has edges. OCR reads a straight, bright, high-contrast page far better than a skewed low-contrast scan, and the tool tells you to straighten and brighten rather than pretending otherwise.',
        ],
        paragraphs: [
          'None of these limits is hidden, because a tool that lies about its limits is not usable at all. Each page states what downloads on first use, what runs where, and what will not work — the same honesty that makes the on-device claims worth believing.',
        ],
      },
      {
        heading: 'What to try first — and why it is free',
        paragraphs: [
          'If you want to feel the shift, three minutes are enough. Load the sample dataset in [SQL Playground](/sql-playground) and run its demo join. Open a large video in [Video Studio](/video-studio), start a compress, and watch progress move while your network stays idle. Open a screenshot in [OCR Studio](/ocr-studio), pick a language, and copy the text out. Each of those jobs used to begin with an upload; now none of them does.',
          'The last reason is the economic one, and it is simple. When files never upload, there is nothing to store, no bandwidth bill for your data, no retention policy to staff or audit. The expensive part of the old pattern was never the computing — it was holding everyone\u2019s files. Remove that, and a tool site\u2019s costs shrink to serving pages, which is why these tools can be free with no account and no file-size gate. Your browser does the work, and the architecture is the price tag.',
        ],
      },
    ],
  },

  /* ==== R30 posts ==== */
// R30 batch — the daily-calendar posts. One post per day since launch day
// 2026-11-22 (the owner's rule: dates are a publishing calendar now, not a
// commit log). Every post carries inline [label](/path) links into the real
// catalog — tool pages, theme pages, other posts — because a post that dead-
// ends is a dead end for the reader too. Voice: I (Harsh Vardhan) built this
// site and I write to you, the visitor. Every claim mirrors actual behavior
// (the same rule that governs blog.ts); repeatrank.com is the owner's second
// site and is linked where it is genuinely relevant, never as filler.

  {
    slug: 'move-files-phone-to-laptop',
    title: 'Send files between your phone and laptop without a cable',
    description:
      'The USB cable, the chat app that compresses everything, the cloud queue: what a six-character room replaces, and how to run one in under thirty seconds.',
    date: '2026-11-24',
    readingMinutes: 4,
    intro:
      'Every way of moving a file between your phone and your laptop asks for something first: a cable you have to find, an account you have to sign into, a chat app that quietly compresses your photos, or an upload queue that holds your files on somebody else\u2019s server until both devices check in. I built [Share](/share) because none of those should be necessary for a two-device job. You open the same room on both devices, and things you send arrive while you are still holding the phone.',
    sections: [
      {
        heading: 'How a room runs',
        paragraphs: [
          'Open [Share](/share) on both devices — or open it on one and scan the QR code it shows with the other\u2019s camera, which pairs them in one shot. Each room carries a six-character code, and that one code does everything the room can do: text, files and folders live side by side inside the same session, so you never juggle a second code for a second job. Paste a link on your phone and it lands on your laptop; drag in photos and they arrive instantly; hand over a whole folder and its structure survives, ready to download back as one ZIP.',
        ],
      },
      {
        heading: 'Where the file actually travels',
        paragraphs: [
          'Two devices that can reach each other directly talk peer-to-peer, and the file crosses the short way. When the network will not allow a direct line, a relay carries the bytes as a fallback — and that relay holds only room state: the code, the participants, the content in flight. Nothing is kept after the session ends, and rooms expire on their own after 24 hours even if you forget about them. That is the whole storage policy, and it is short enough to check: open your browser\u2019s network inspector mid-transfer and watch where the bytes go.',
        ],
      },
      {
        heading: 'The limits, stated plainly',
        listStyle: 'plain',
        list: [
          'Files ride at up to [50 MB each](/share) — a folder of larger videos is a job for splitting first, which [File Workshop](/file-tools) does with checksums you can verify after rejoining.',
          'Both devices need the room open; nothing is stored for a device that arrives later.',
          'The transfer is live, not queued — progress shows per file, and content vanishes when the room ends.',
        ],
      },
      {
        heading: 'The same code opens the other rooms',
        paragraphs: [
          'The six-character code is the site\u2019s whole model for two-device work, so the same shape covers the rest of the live shelf: [Call](/call) opens video and voice rooms in one click, [Screen Share](/screen) shows your screen or theirs, [Notepad](/notepad) edits one document together live, [Present](/present) drives slides from your phone, and [Canvas](/canvas) draws on one whiteboard from every device in the room. All of them live in [Share & Meet](/themes/live), and all of them discard everything when the room ends.',
        ],
      },
      {
        heading: 'What this replaces',
        paragraphs: [
          'I reach for a room instead of a cable when I am on the couch with both devices in reach; instead of a chat app when the photos must arrive un-compressed; instead of a cloud folder when the file is private and the job is one trip, not ongoing sync. If the job is one file in one direction, the room is open, closed and forgotten before the cloud app finishes its first upload bar.',
        ],
      },
    ],
  },
  {
    slug: 'every-pdf-job-in-one-tab',
    title: 'Every PDF job I could keep in one tab',
    description:
      'Merge, split, compress, sign, extract, convert — the whole PDF family runs on your own CPU, and every tool names its engine and its limits.',
    date: '2026-11-25',
    readingMinutes: 5,
    intro:
      'The PDF is where "just upload it to a converter site" hurts most, because the files that matter most are PDFs: contracts, payslips, ID scans, medical reports. I was not willing to hand those to a random site\u2019s storage, so the PDF shelf here keeps the entire job in the tab — [every tool in it](/themes/pdf) runs on your own CPU and hands the result back as a download. This post walks the shelf the way I use it.',
    sections: [
      {
        heading: 'Structure: merge, organize, split',
        paragraphs: [
          '[PDF Toolkit](/pdf) is the anchor. It merges documents, reorganizes pages, rotates and splits, and it shows a visible page for every move — you are never dropping pages into a black box and hoping. When a form wants exactly pages 3, 7 and 12, you drag the real thumbnails until the preview matches the order you want, then export.',
        ],
      },
      {
        heading: 'Size: compress honestly',
        paragraphs: [
          '[PDF Compressor](/compress-pdf) shrinks files by rasterizing pages at your chosen scale and JPEG quality and rebuilding the file with pdf-lib — and it gives an honest before/after verdict either way. That verdict is the part I insist on: a compressor that always says "saved 60%" is lying to someone. Some PDFs are already text-tight and will not shrink; the page says so instead of pretending.',
        ],
      },
      {
        heading: 'Conversions, both directions',
        paragraphs: [
          '[PDF to Image Studio](/pdf-to-image) renders every page to PNG or JPG at 1×, 2× or 3× scale — pdf.js does the rendering locally — with each page previewed and a ZIP for the whole set. [Images to PDF](/images-to-pdf) goes the other way: photos and scans become one ordered PDF, A4 or Letter, margins included. And [PDF Text Extractor](/pdf-text) pulls every word out per page, copyable and downloadable as .txt — the job you otherwise install a desktop app for.',
        ],
      },
      {
        heading: 'Reading and signing',
        paragraphs: [
          '[PDF Viewer](/pdf-view) handles the "what does this actually say" moment: page navigation, zoom, rotation and full-document search, with the document staying on your device the whole time. For the sign-it-back step, [Signature Studio](/signature) draws or types a signature and exports a trimmed transparent PNG sized for documents — drawn in the tab, uploaded nowhere.',
        ],
      },
      {
        heading: 'When the PDF starts life as paper',
        paragraphs: [
          'The scan side of the shelf closes the loop: [Document Scanner](/document-scanner) captures pages with the camera or a photo, straightens the corners and builds the PDF; [OCR Studio](/ocr-studio) reads text out of images and scans in twelve languages with Tesseract running locally; and [Business Card Scanner](/business-card) empties a photographed card into an editable form with a vCard 3.0 out. Paper in, clean file out, nothing uploaded on the way through.',
        ],
      },
      {
        heading: 'The one honest cap',
        paragraphs: [
          'The toolkit refuses files over 100 MB — stated on the page, not discovered by a hang. Anything under that cap is a local job: the work runs at your disk\u2019s speed, on your CPU, and the bytes never make a round trip. That is the trade I chose for the whole [PDF shelf](/themes/pdf), and the [viewers shelf](/themes/viewers) next to it covers the files you only need to read.',
        ],
      },
    ],
  },
  {
    slug: 'the-image-pile-problem',
    title: 'The image pile problem, solved in one local pass',
    description:
      'Forty photos from a trip, two hundred product shots, a folder of screenshots: the batch tools that resize, convert and watermark a whole pile in one run — plus the honest metadata step.',
    date: '2026-11-26',
    readingMinutes: 5,
    intro:
      'One photo is never the job. The real job is the pile: forty photos from a trip that all need to be smaller, two hundred product shots that all need to be square, a semester of screenshots that all need to become JPEG. Upload-every-photo-to-a-site was never acceptable for that — it is slow twice over and it multiplies the copies of your most personal files. Everything on the [images shelf](/themes/images) runs locally, and the batch pair is built for exactly this shape of work.',
    sections: [
      {
        heading: 'The single-file edits come first',
        paragraphs: [
          '[Image Toolkit](/image) is the everyday editor: compress with a target size in KB (the tool binary-searches quality until it lands on it), convert, resize, crop with a draggable box, rotate finely, flip, pixelate, turn black & white — in a batch, locally, instantly. When the pile is really one photo that needs six things done to it, this page does all six before the upload bar of a cloud editor would finish its first pass.',
        ],
      },
      {
        heading: 'The batch pair',
        paragraphs: [
          '[Batch Resize](/batch-resize) brings a whole pile to one size in one local pass — fit, pad, crop or stretch, with honest byte deltas so you see what each file actually saved. [Batch Convert](/batch-convert) moves the pile to PNG, JPEG or WebP in the same way, per-file deltas included, everything handed back as a ZIP. Neither tool uploads the folder; the "batch" happens in your tab, at your disk\u2019s speed.',
        ],
      },
      {
        heading: 'Watermarks, for the pile that leaves your control',
        paragraphs: [
          '[Watermark Studio](/watermark) stamps text or a logo onto a batch of photos — position, opacity, rotation and tiling — and downloads the watermarked set as a ZIP, entirely on this device. Photographers and shop owners are the obvious users; the quieter use is identity documents, where a visible watermark across a scan is the point.',
        ],
      },
      {
        heading: 'The look-work tools',
        paragraphs: [
          'When the job is style rather than size, the shelf has the niche tools: [Duotone](/duotone) maps a photo onto two colors, [Posterize](/posterize) snaps channels to flat levels for the screenprint look, [Vignette](/vignette) eases the edges into shadow, [Film Grain](/film-grain) adds seeded, reproducible grain, [Auto Crop](/auto-crop) trims a uniform border with an editable rectangle, and [Blur Region](/blur-region) draws rectangles over exactly what must hide — blur, pixelate or black out, region by region. [Image Blend](/image-blend) combines two images with multiply, screen, overlay or difference.',
        ],
      },
      {
        heading: 'The step people skip: metadata',
        paragraphs: [
          'Every phone photo carries what the camera wrote inside it — device, exposure, and often GPS coordinates. [EXIF Studio](/exif-studio) reads it before you share, and [Metadata Cleaner](/meta-scrub) strips every record losslessly on this device. I treat this as part of resizing, not an extra step: a pile that gets smaller but keeps its location tags is only half finished.',
        ],
      },
      {
        heading: 'One AI tool, one honest download',
        paragraphs: [
          '[Background Remover](/bg-remove) is the shelf\u2019s one model-powered tool, and it is the exception that proves the rule: the segmentation model downloads once (about 80 MB, from the vendor\u2019s CDN, stated before you run it) and every cutout after that is computed in your tab — the image itself never uploads. For enlarging, [Image Upscaler](/upscaler) stays fully local with photo smoothing, pixel-art nearest-neighbor or crisp sharpening, and says plainly that a five-year-old phone will feel it.',
        ],
      },
    ],
  },
  {
    slug: 'video-editing-without-the-upload',
    title: 'Video editing without the upload',
    description:
      'A real ffmpeg engine in your tab: compress, trim, rotate, mute, subtitle, reverse and loop — with proof frames before any encode and honest CPU-time costs.',
    date: '2026-11-27',
    readingMinutes: 6,
    intro:
      'Video was the last format where "do it in the browser" meant "wait for the upload". The bytes are too big, the queue is too long, and every converter site wants a watermark for the free tier. So I did not build a converter — I loaded a real ffmpeg engine into the tab. [Video Studio](/video-studio) fetches a self-hosted ffmpeg build (about 32 MB, once, cached) and then every video job on [the video shelf](/themes/video) runs on your own CPU: no upload queue, no watermark, no account, no file-size gate.',
    sections: [
      {
        heading: 'The two jobs most people have',
        paragraphs: [
          'Compress and trim. [Video Studio](/video-studio) does both with real controls: quality presets or a custom CRF, resolution and frame-rate options, and a choice between a fast keyframe cut (instant, cuts on the file\u2019s own keyframes) and a frame-exact re-encode (slower, cuts exactly where you asked). Output is standard MP4 (H.264 + AAC) that plays anywhere, and the progress bar reflects honest on-device timing — your CPU working, not a server queue.',
        ],
      },
      {
        heading: 'The single-job family',
        paragraphs: [
          'Around the studio sits a family of tools that each do one job and exit: [Mute Video](/video-mute) strips the audio track by stream copy — no re-encode, quality untouched, done in seconds; [Video to Audio](/video-to-audio) extracts the sound as MP3, M4A or WAV; [Video Speed](/video-speed) runs 0.25× to 4× with a preview before the encode; [Rotate Video](/video-rotate) and [Crop Video](/video-crop) each show a proof frame of exactly what the result will be before any encoding starts.',
        ],
        listStyle: 'plain',
        list: [
          '[Resize Video](/video-resize) scales to 1080p, 720p or smaller, aspect kept, honestly labeled.',
          '[Video Frame Rate](/video-fps) converts to 60, 30, 24 or 15 fps and admits when lower means duplicated frames.',
          '[Join Videos](/video-join) stitches 2–6 clips — instant stream copy, or a letterboxed re-encode when the clips disagree.',
          '[Reverse Video](/video-reverse) and [Loop Video](/video-loop) handle the effects, previewed in the tab.',
          '[Add Subtitles](/video-subtitles) attaches an .srt as a selectable track or burns the text into the picture — your call, and the difference is explained.',
          '[Remove Video Metadata](/video-metadata) strips camera-baked tags with a remux, not a re-encode.',
          '[Video Watermark](/video-watermark) stamps text or a logo — proof frame first, encode second.',
        ],
      },
      {
        heading: 'GIFs and frames',
        paragraphs: [
          '[GIF Studio](/gif) turns a video clip into a GIF or shrinks one, all in the tab. [GIF Loop Count](/gif-loop) changes how many times a GIF repeats with a lossless byte patch — no re-encode at all, because the Netscape loop block is just bytes in the header. [Frame Grabber](/frame-grab) pulls still PNG frames out of any video, one shot or the whole clip.',
        ],
      },
      {
        heading: 'What it costs, honestly',
        paragraphs: [
          'The engine is a one-time download (the ~32 MB ffmpeg build, cached after that), and the work runs on your hardware: encoding a long video takes the time your CPU takes, and a five-year-old phone will feel it. What you get back is a tab that never gave your footage to anyone — and [the audio shelf](/themes/audio) picks up the track when the video work is done.',
        ],
      },
    ],
  },
  {
    slug: 'audio-work-in-a-tab',
    title: 'Audio work in a tab, from ringtone to spectrogram',
    description:
      'Trim, normalize, fade, pitch-shift and visualize recordings without uploading them — with the one gateway exception stated out loud.',
    date: '2026-11-28',
    readingMinutes: 5,
    intro:
      'Audio is the most personal format on any device: voice notes, meeting recordings, the demo song you recorded on your phone. The [audio shelf](/themes/audio) treats it accordingly — decode and re-encode happen in the browser with Web Audio, so a recording that never leaves your device still gets real editing. This is the shelf I use weekly, and this post is the tour.',
    sections: [
      {
        heading: 'The anchor toolkit',
        paragraphs: [
          '[Audio Toolkit](/audio) covers the everyday moves: trim, merge, speed up, normalize, shift pitch, reduce vocals, estimate tempo and key — exported as WAV or MP3. It is the page I open first, and the specialized tools below exist because each of these jobs deserves deeper controls when it is the only job.',
        ],
      },
      {
        heading: 'The specialists',
        paragraphs: [
          '[Ringtone Trimmer](/ringtone-trimmer) cuts a ringtone out of any song — drag the exact region on the waveform, add edge fades, export M4A, MP3 or WAV. [Audio Normalizer](/audio-normalizer) brings recordings to one even loudness with the target chosen in plain language and the change proven in numbers. [Fade In/Out](/audio-fade) draws the exact curve over the real waveform before you encode. [Voice Changer](/voice-changer) shifts a voice to Deep, Monster, Chipmunk or Squeaky — tempo-compensated, previewed in the tab, exported on-device. [Spectrogram Viewer](/spectrogram) shows any sound as a picture, frequencies over time, computed with a hand-rolled FFT in this tab.',
        ],
      },
      {
        heading: 'Recording and dictation',
        paragraphs: [
          '[Screen, Camera & Mic Recorder](/recorder) records the screen, camera or microphone — with system audio, narration, a countdown and quality levels — to a file that never leaves this device. [Voice Notes](/voice-notes) dictates with the browser\u2019s own speech engine, autosaving as you speak, in eleven languages. [Audio Visualizer Export](/audio-visualizer) records your music into an animated video — bars, a wave line or a dual ripple — for the visual side.',
        ],
      },
      {
        heading: 'The honest exception, named',
        paragraphs: [
          'One tool on the shelf is not local: [TTS File Export](/tts-export) turns text into a spoken WAV file through the AI gateway — seven voice packs, one stated stop, nothing stored. [Text to Speech Reader](/tts) is the local sibling: it reads text aloud with your browser\u2019s own voices, chunked and pausable, honest that the quality is your OS\u2019s voices, not a studio\u2019s. And when the job is measuring rather than editing, [Sound Tools](/sound-tools) carries a dB meter, tone generator, guitar tuner and metronome on one page.',
        ],
      },
      {
        heading: 'Where this fits',
        paragraphs: [
          'The audio shelf sits deliberately next to [Video](/themes/video) — extract the track there, clean it here, and everything on both shelves runs on the same principle: your recordings stay in the tab from the first decode to the final export.',
        ],
      },
    ],
  },
  {
    slug: 'the-security-shelf',
    title: 'The security shelf: the crypto math runs on your device',
    description:
      'AES-256-GCM encryption, real-random passwords, checksums, 2FA codes, HMAC, Shamir shares and metadata scrubbing — done locally, with the limits named.',
    date: '2026-11-29',
    readingMinutes: 5,
    intro:
      'Security is the one shelf where the architecture is not a preference — it is the feature. Encrypting a file on a website means trusting that site with the plaintext or the key; hashing a password on a website means sending the password. So the whole [security shelf](/themes/security) is built the other way: the sensitive thing never has to leave your hands, and the honest limits are printed on the page instead of hidden in a footer.',
    sections: [
      {
        heading: 'Encrypt and generate',
        paragraphs: [
          '[Encrypt](/encrypt) password-encrypts files or text with AES-256-GCM right in the tab — the key never leaves it. The page also says what the container is not: it opens only here, not with GPG, because inventing a format means owning that fact out loud. [Password Generator](/password) draws from your browser\u2019s crypto-quality randomness (crypto.getRandomValues, rejection-sampled) for passwords and passphrases, and [Password Strength Analyzer](/password-strength) shows the real math on a password you already use — entropy, patterns, crack time — with its own pool-and-penalty engine, not a borrowed library.',
        ],
      },
      {
        heading: 'Verify what you downloaded',
        paragraphs: [
          '[Hash & Verify](/hash) computes MD5 and SHA checksums for any file or text — verify a download in seconds — and [Batch Checksums](/hash-file-batch) checksums every file in a pile or folder, exporting sha256sum-compatible lists you can verify anywhere. The honest MD5 note: it is computed with a hand-written local implementation, and the page says what MD5 is and is not still safe for.',
        ],
      },
      {
        heading: 'The 2FA and API bench',
        paragraphs: [
          '[2FA Code Generator](/totp) computes RFC 6238 codes from any otpauth URI or base32 secret — in this tab, saved nowhere, which is the entire point of a 2FA helper. [HMAC Signer](/hmac-signer) produces WebCrypto HMACs in every encoding for API debugging and is honest about the one thing it cannot guarantee (constant-time behavior in a browser). [Secret Split](/shamir) splits a secret into K-of-N Shamir shares over GF(256) — checksummed, on-device, saved nowhere — with the caveat stated: the checksum catches damage, not tampering.',
        ],
      },
      {
        heading: 'Hide and scrub',
        paragraphs: [
          '[Steganography](/steganography) hides a text message in PNG least-significant bits — and the page says plainly that this is hiding, not encryption, and that any re-encode kills it. The metadata side of the shelf scrubs instead of hiding: [Metadata Cleaner](/meta-scrub) shows every record a photo carries, GPS included, then strips them losslessly; [EXIF Studio](/exif-studio) reads the same records before you decide. Location tags in shared photos are the quiet leak this pair exists for.',
        ],
      },
      {
        heading: 'How to check my claims',
        paragraphs: [
          'Every one of these pages can be audited from the outside: run one with your browser\u2019s network inspector open and watch it send nothing — the encryption, the hashing, the 2FA math and the metadata strip are all local. That is the standard I hold the shelf to, and [the privacy policy](/privacy) is written to match it: short, because the architecture makes it short.',
        ],
      },
    ],
  },
  {
    slug: 'qr-codes-that-earn-their-ink',
    title: 'QR codes that earn their ink',
    description:
      'Wi-Fi codes, UPI payments, contact cards, print-safe barcodes and DataMatrix — generated with contrast checks and error-correction levels explained, all on-device.',
    date: '2026-12-01',
    readingMinutes: 5,
    intro:
      'A QR code on a poster, a menu, an invoice or a shop window is doing a job, and most generators treat it as decoration. The [codes shelf](/themes/codes) treats it as output that has to work when a stranger\u2019s camera meets your print quality — so the tools check contrast, explain error correction, and draw everything locally. Nothing you are encoding for a poster or a payment ever visits a server here.',
    sections: [
      {
        heading: 'QR Studio, the anchor',
        paragraphs: [
          '[QR Studio](/qr) covers the everyday set — links, Wi-Fi passwords, contact cards and UPI payments — with center logos, contrast checks and batch ZIP export, all on-device. The parts I care most about: the contrast check refuses color combinations a scanner might choke on before you print them, and the error-correction levels are explained rather than hidden behind letters — the same ECC levels every QR tool has, finally labeled with what they trade.',
        ],
      },
      {
        heading: 'Beyond QR: the other 2D and linear codes',
        paragraphs: [
          'Labels and tickets need other symbologies: [Barcode Studio](/barcode) draws scannable Code 128 and EAN-13 barcodes as crisp SVG or print-safe PNG with checksum validation; [DataMatrix Studio](/datamatrix) and [Aztec Studio](/aztec) draw their symbols in-tab with the bwip-js engine — scale, colors, rectangular shapes and error correction, honestly labeled. [GTIN Check](/gtin-check) validates check digits stepwise and decodes GS1 element strings with hand-written parsers, for the product-code side of the work.',
        ],
      },
      {
        heading: 'Reading codes, not just drawing them',
        paragraphs: [
          '[Barcode Reader](/barcode-reader) decodes codes from images in this tab — QR in every browser, more formats when your browser ships the BarcodeDetector API, and the page tells you which engine is running. The reverse direction matters as often as the forward one: you photograph a code on a delivery slip and need the text inside it.',
        ],
      },
      {
        heading: 'The contact and calendar pair',
        paragraphs: [
          '[vCard & QR](/vcard) turns a contact into a .vcf download and a scannable QR — share a contact without anyone typing it. [Calendar Links & .ics](/calendar-link) makes one event produce Google, Outlook and Yahoo links plus a real .ics download. Both exist because typing details from a poster into a phone is exactly the friction codes were invented to remove.',
        ],
      },
      {
        heading: 'The print test',
        paragraphs: [
          'The shelf\u2019s standard is simple: a code that fails at the printer has failed at the tool. So before you export, the tools show the checks — contrast, quiet zone, size — that make the difference between a code that scans from across the room and one that only scans from a screenshot. If you are coding for a shop window, start at [QR Studio](/qr), pick the ECC level for outdoor wear, and let the contrast check argue with your color scheme before the printer does.',
        ],
      },
    ],
  },
  {
    slug: 'the-developer-bench',
    title: 'The developer bench: paste, inspect, move on',
    description:
      'JSON, regex, SQL, APIs, JWTs, webhooks and test data — the tools I keep open in tabs, with their real engines and honest guards.',
    date: '2026-12-02',
    readingMinutes: 6,
    intro:
      'Half the tools on this site exist because I needed them while building the other half. The [developer shelf](/themes/developer) and its neighbor [Data & Formats](/themes/data) are that working set, cleaned up and given pages: paste the thing, inspect it, transform it, get back to work. Nothing you paste here leaves the tab — which matters most when the thing you are inspecting is a token or a customer record.',
    sections: [
      {
        heading: 'JSON first, because everything is JSON',
        paragraphs: [
          '[JSON Formatter](/json) formats, validates and minifies — with the exact error position, because "line 1" is not an answer. [JSON Diff](/json-diff) compares two documents as a readable list or a JSON Patch; [JSON Schema Tool](/json-schema) infers a draft-07 schema from a sample or validates against one; [JSON to TypeScript](/json-to-ts) turns a document into clean interfaces, one per distinct shape; and [CSV & JSON Studio](/csv) plus [JSON to CSV](/json-to-csv) / [CSV to JSON](/csv-to-json) handle the tabular border with a real RFC 4180 parser — quoted fields, CRLF, honest line-and-column errors.',
        ],
      },
      {
        heading: 'The format zoo',
        paragraphs: [
          '[XML Formatter](/xml-format) pretty-prints, minifies and converts XML to JSON and back; [YAML Formatter](/yaml-format) converts either direction with your indent; [TOML Converter](/toml-format) counts the dropped nulls out loud; [Delimiter Swap](/delimiter-swap) moves delimited text between comma, semicolon, tab, pipe and space; [Markdown Table Tool](/markdown-table) round-trips pipe tables to CSV, TSV, JSON or HTML; and [SQL Formatter](/sql-format) re-indents live in six dialects.',
        ],
      },
      {
        heading: 'Regex, with a worker and a budget',
        paragraphs: [
          '[Regex Studio](/regex) tests JavaScript regex with highlighted matches, group tables, replace preview and a pattern library — running in a worker with a stated budget, so a catastrophic pattern cannot hang your tab. [Capture Groups](/capture-groups) lays out every match\u2019s groups in one table. The guardrails are the feature: the tools name their caps (a 20,000-match stop among them) instead of pretending regex always terminates.',
        ],
      },
      {
        heading: 'SQL, APIs, tokens and webhooks',
        paragraphs: [
          '[SQL Playground](/sql-playground) runs a real SQLite database in the tab — schema, queries with Ctrl/Cmd+Enter, CSV exports, nothing to install; the database is memory-only and the page says so, with a Download .sqlite button for the artifact. [API Tester](/api-tester) fires requests from your browser and is honest that CORS is CORS — it explains the browser\u2019s rules instead of pretending to bypass them. [JWT Inspector](/jwt) decodes a token, reads its claims with expiry in your local time, and verifies signatures in-tab. [Cron Studio](/cron) parses an expression into plain English and previews its next fire times. [Webhook Inspector](/webhook-inspector) is the one session tool on the bench: a live inbox that shows incoming requests as they arrive, headers and body, with the room\u2019s 24-hour truth stated on the page.',
        ],
      },
      {
        heading: 'Test data and encodings',
        paragraphs: [
          '[ID Generator](/uuid) makes UUID v4, UUID v7 and ULID in bulk plus an inspector that decodes what an ID carries. [Fake Data Studio](/fake-data) and [Relational Data](/relational-data) generate realistic-looking, guaranteed-fake test records — reproducible from a seed — and [Placeholder Text Studio](/lorem) does filler the same honest way. The encodings sit beside them: [URL Encode & Parse](/url-encode) with errors that name the exact broken %XX, [HTML Entities](/html-entities), [Binary & Hex Text Converter](/binary), and [Hex Viewer](/hex-view) for the bytes under it all.',
        ],
      },
      {
        heading: 'Where I test what I build',
        paragraphs: [
          'The [HTML CSS JS Playground](/html-css-playground) is where quick frontend experiments run — three panes, live preview in a sandboxed frame, a console bridge for your script\u2019s logs, run on demand. When the experiment touches data formats, the bench above catches the output; that loop is most of my working day, and now it is yours too.',
        ],
      },
    ],
  },
  {
    slug: 'where-your-content-goes',
    title: 'Where your content goes: the honest map',
    description:
      'On-device, one gateway stop, or a live room — every tool on this site fits one of three lanes, and every page states which lane it is in.',
    date: '2026-12-03',
    readingMinutes: 5,
    intro:
      'Most tool sites answer "where does my file go?" with a badge that says SECURE. I would rather give you the map. Everything on this site fits one of three lanes, every tool page states its lane in plain sentences, and this post is the map in one place — so you can verify any page against it, network inspector open, any time you want.',
    sections: [
      {
        heading: 'Lane one: your device, end to end',
        paragraphs: [
          'The vast majority of the catalog — 200 instant tools, all but the AI few — runs entirely on your device. Files are opened by your browser at your disk\u2019s speed, processed by your CPU, and handed back as downloads: the [image shelf](/themes/images), [video shelf](/themes/video), [audio shelf](/themes/audio), [PDF shelf](/themes/pdf), [security shelf](/themes/security) and the rest. There is no upload code to audit because there is no upload — the strongest privacy claim a page can make is the kind you can verify by watching the network tab stay silent.',
        ],
      },
      {
        heading: 'Lane two: the one stated stop',
        paragraphs: [
          'Eleven tools have a model in the loop, and ten of them make one stop at the AI gateway — the text you choose travels there for the answer and nothing is stored. They are listed on [the AI shelf](/themes/ai) and each page says so in its privacy card: [AI Document Summarizer](/doc-summarizer), [Chat with PDF](/chat-with-pdf) (answers strictly from your document, not the internet), [AI Email Assistant](/email-assistant), [AI Meeting Notes Generator](/meeting-notes), [AI Translator](/ai-translator), [Grammar & Paraphrasing Studio](/grammar-studio), [AI Flashcard Generator](/flashcards), [Quiz Generator](/quiz-generator), [Math Solver](/math-solver), [Alt Text Generator](/alt-text) and [TTS File Export](/tts-export). The eleventh, [Background Remover](/bg-remove), runs its model entirely on your device after a one-time download — it stays in the zero-upload count.',
        ],
      },
      {
        heading: 'The named exceptions that are not AI',
        paragraphs: [
          'Two tools touch the network for reasons no model explains. [Open Graph Preview](/og-preview) fetches a page\u2019s social card server-side, because browsers cannot read other origins\u2019 pages — the URL you paste makes one stated stop. [Speed Test](/speed-test) talks to Cloudflare\u2019s public measurement endpoints, because measuring throughput without moving bytes is not a thing. Both say so on their pages; neither stores your data.',
        ],
      },
      {
        heading: 'Lane three: the live rooms',
        paragraphs: [
          'The [Share & Meet](/themes/live) shelf is the exception lane by design: connecting two devices needs a way for them to find each other, so a relay holds each room while it runs — the code, the participants, the shared content — and deletes it when the room ends. Rooms expire after 24 hours. Traffic rides peer-to-peer between the devices wherever the network allows, with the relay as signaling and fallback. Nothing is kept afterwards, and that is checkable the same way: open the inspector mid-room and watch what persists.',
        ],
      },
      {
        heading: 'How to audit any page here',
        paragraphs: [
          'Open your browser\u2019s network inspector, run the tool with a file you care about, and watch. Lane-one pages send nothing — not the file, not a hash of the file, nothing. Lane-two pages send exactly the text you chose, once. The room pages send what the room is doing, live. If any page ever sends something its lane does not describe, that is a bug I want to hear about — [the contact page](/contact) reaches me directly, and [the full privacy policy](/privacy) is one short page on purpose.',
        ],
      },
    ],
  },
  {
    slug: 'install-it-keep-it-offline',
    title: 'Install this site as an app — and keep it working offline',
    description:
      'The PWA install, what the service worker precaches, which pages open without a network, and the honest edge of what offline cannot cover.',
    date: '2026-12-04',
    readingMinutes: 4,
    intro:
      'A tool site you reach for daily should not live behind a bookmark. Every page on this site is installable — your browser\u2019s menu has an "Install app" or "Add to Home Screen" option, and after that ShareOnWeb opens from your home screen or app grid like anything else you keep there: its own window, no URL bar, no tab clutter. What surprised people most is not the install; it is what still works with the network off.',
    sections: [
      {
        heading: 'What the service worker plans for',
        paragraphs: [
          'The service worker precaches the app shell and the ten most-used tool pages, and every other tool page caches itself the first time you open it — so it opens offline from then on. That is the whole scheme, and it is deliberately simple: the pages you actually use become the offline set, automatically, with no "download for offline" dialog to babysit.',
        ],
      },
      {
        heading: 'What offline actually covers',
        paragraphs: [
          'The offline set is the tools whose work was never network-shaped: [Image Toolkit](/image), [JSON Formatter](/json), [Password Generator](/password), [Hash & Verify](/hash), [Unit Converter](/convert-units), [Char Counter](/char-counter) and the rest of the on-device catalog keep computing with the connection dead — the job was always going to run on your CPU anyway. The honest edges: the first visit to a not-yet-cached page needs the network once, the AI tools need the gateway by design, and live rooms obviously need whoever is on the other device.',
        ],
      },
      {
        heading: 'Why install instead of bookmark',
        paragraphs: [
          'The installed app gets its own window, which matters for the jobs where the site is a workspace rather than a reference: [Notepad](/notepad) beside your notes, [Spreadsheet Studio](/spreadsheet) beside your data, [Timer Studio](/timer) fullscreen during a pomodoro. It also gets deeper OS hooks where the browser allows — file handoffs can open a tool directly when a file type matches, which is the kind of integration a tab cannot ask for.',
        ],
      },
      {
        heading: 'Try the offline claim yourself',
        paragraphs: [
          'Install it, use [the tools you actually use](/themes) for a day, then switch on airplane mode and open one. If a page you used yesterday does not open without the network, that is a bug in my offline plan, not a limitation of your browser — and the same inspector that proves the privacy claims will show you the cache that should have served it.',
        ],
      },
    ],
  },
  {
    slug: 'built-for-exam-week',
    title: 'Built for exam week: the study shelf',
    description:
      'Flashcards, quizzes, citations, math working shown step by step and a spaced-revision planner — plus the second site I built for exactly this week.',
    date: '2026-12-05',
    readingMinutes: 5,
    intro:
      'Exam week is when every tool gets stress-tested against a deadline, so I built the study shelf to survive one: notes in, recall-testing cards out; a quiz you take in the tab; citations formatted correctly; math solved with the working shown; and a planner that turns subjects-plus-a-date into a day-by-day plan. Everything on [the AI shelf](/themes/ai) that touches your notes states exactly where your text travels — and the tools that never need a model at all are local, end to end.',
    sections: [
      {
        heading: 'Notes to recall, fast',
        paragraphs: [
          '[AI Flashcard Generator](/flashcards) turns notes into recall-testing cards — flip them in the tab, export CSV for Anki when you want the long loop. [Quiz Generator](/quiz-generator) pastes your notes into a multiple-choice quiz you take right here, because recognition is not recall until you are answering without the source open. Both are honest about being one gateway pass for the generation and entirely local study loops after that.',
        ],
      },
      {
        heading: 'The papers and the math',
        paragraphs: [
          '[Citation Generator](/citation-generator) formats APA, MLA, Chicago and IEEE references correctly, with the in-text form too — and it is the fully local formatter, no network code in it at all. [Math Solver](/math-solver) gives step-by-step solutions with the working shown, because an answer without the steps does not survive the exam hall. For the paperwork side of a course, [Grade Calculator](/grade) runs the "what do I need on the final" solver and GPA on the 4.0 scale, formulas printed.',
        ],
      },
      {
        heading: 'The plan, and the long documents',
        paragraphs: [
          '[Study Planner](/study-planner) takes subjects in and an exam date in, and returns a day-by-day plan with spaced revision — the schedule is the part students actually skip, so it is a tool here. For the reading pile, [AI Document Summarizer](/doc-summarizer) takes a TL;DR, key points and the "so what" from PDFs, DOCX or pasted text, and [Chat with PDF](/chat-with-pdf) answers questions strictly from the document — not from the internet, which is the only way a study answer can be trusted.',
        ],
      },
      {
        heading: 'The second site I built for this exact week',
        paragraphs: [
          'If your exam week is an AKTU one — Dr. A.P.J. Abdul Kalam Technical University, and its 750+ affiliated colleges — I built a second site for you. [Repeat Rank](https://repeatrank.com) parses years of previous papers question by question, matches the repeats across years, and scores how often each question truly comes back — with the receipts shown: "Asked 6x since 2019", year by year. It builds a predicted practice paper in AKTU\u2019s format (honestly framed as high-probability practice, never a guarantee), keeps the full PYQ archive browsable, and has a night-before cram mode for the 2 a.m. panic. The AI teacher on it explains in English or Hinglish until it clicks, and every feature is free for students. I wrote the full story in [Repeat Rank: my second site](/blog/repeat-rank-my-second-site).',
        ],
      },
      {
        heading: 'The shelf, in one line',
        paragraphs: [
          'Study tools earn their place by surviving deadline week: flashcards that export to Anki, quizzes that test recall, citations that format, math that shows its work, a plan that spaces the revision — and every one states plainly where your notes go when you run it.',
        ],
      },
    ],
  },
  {
    slug: 'writing-tools-that-read-your-writing',
    title: 'Writing tools that read your writing back to you',
    description:
      'Counters that know the real SMS math, six readability formulas, diffs that export patches, and the invisible characters that follow you home from other apps.',
    date: '2026-12-06',
    readingMinutes: 5,
    intro:
      'Words are the easiest thing to paste into a browser and the easiest thing to lose track of — the draft that grew past the limit, the post copied from a doc that smuggled invisible characters with it, the two versions of a paragraph you can no longer tell apart. The [text shelf](/themes/text) is my answer to that: small tools that read your writing back to you, all local, all instant.',
    sections: [
      {
        heading: 'The counting that respects real limits',
        paragraphs: [
          '[Char Counter](/char-counter) shows ten platform limits with live gauges — and an SMS row that really knows GSM-7 from UCS-2, because the segmentation math is the actual spec, not an approximation. [Word Frequency & Readability](/word-frequency) pairs a keyword density table with Flesch reading ease, so you can see what your writing actually is rather than what it feels like; [Readability Panel](/readability) runs six readability formulas with live counts and a what-to-tighten panel as you type.',
        ],
      },
      {
        heading: 'Comparing and cleaning',
        paragraphs: [
          '[Text Diff](/diff) compares two texts line by line, shows exactly which words moved, and exports a patch that applies — the tool I open when "small edit" turns into a rewrite. [Overlap Checker](/overlap-check) compares two texts for shared phrases and similarity, stated honestly as a heuristic self-check, never a plagiarism verdict. [Accent Remover](/accent-remover) straightens smart quotes and dashes and normalizes ellipsis live, with a change list; [Case Converter](/case-convert) walks camelCase, snake_case and kebab with a visible token split that shows how every name parsed.',
        ],
      },
      {
        heading: 'The invisible-character hunt',
        paragraphs: [
          '[Unicode Inspector](/unicode-inspector) shows every character in a paste — and catches the invisible ones that follow text home from other apps: zero-width joiners, direction marks, the homoglyphs that make a pasted token fail validation an hour after it "looks identical". This is the tool I wish every developer knew about before their first mysterious whitespace bug.',
        ],
      },
      {
        heading: 'Dressing words up and down',
        paragraphs: [
          '[Markdown Studio](/markdown) writes Markdown with live preview, a table generator and clean HTML export — rendered by a built-in engine that escapes raw HTML by default, which is the safe default. [Font Changer](/font-changer) turns plain text into the Unicode styles bios and usernames use, with honest limits named; [Emoji Translator](/emoji-translator) adds emoji to everyday words from a small, built-in dictionary; [Hashtag Generator](/hashtag-generator) ranks suggestions from your own words — no trending data, no network call — and [Hashtag Remover](/hashtag-remover) strips them three ways without touching URL fragments.',
        ],
      },
      {
        heading: 'When the model earns its stop',
        paragraphs: [
          'Two writing tools use the gateway, and say so: [Grammar & Paraphrasing Studio](/grammar-studio) fixes grammar only or paraphrases in four registers — your meaning stays yours — and [AI Email Assistant](/email-assistant) drafts, improves or replies in six tones. Everything else on the shelf runs before a single character leaves the tab; [Morse Code Translator](/morse) is the shelf\u2019s oldest language and the most fun to paste into.',
        ],
      },
    ],
  },
  {
    slug: 'paperwork-for-a-one-person-business',
    title: 'The paperwork of a one-person business, in one tab',
    description:
      'Invoices, quotes, reminders, a small CRM, expenses and stock — the office suite that computes on your own device and stores your numbers nowhere.',
    date: '2026-12-07',
    readingMinutes: 5,
    intro:
      'A freelancer does not need an ERP; they need the six documents their week is made of, and they need them without an account wall, a subscription, or their client figures sitting in somebody else\u2019s cloud. The [Work & Business shelf](/themes/business) is that office suite — everything on it computes on your own device, and the numbers of your business never leave the tab.',
    sections: [
      {
        heading: 'Getting paid',
        paragraphs: [
          '[Invoice Studio](/invoice) builds a clean invoice with line items, tax, discount and shipping, then prints or saves it as a PDF from the browser dialog — no account, nothing stored. [Quotation Generator](/quotation) handles the pre-sale paper: line items, GST or VAT, and the total in words — an Indian-words ceiling included, because a quote that spells out "Rupees Forty-Five Thousand Only" reads differently than one that shows a number. [Payment Reminder Generator](/payment-reminder) writes the reminder messages for invoices that are waiting — polite, firm or final — for up to 300 invoices in one pass.',
        ],
      },
      {
        heading: 'The pipeline and the ledger',
        paragraphs: [
          '[Mini CRM](/mini-crm) is a freelancer-sized pipeline: five stages, deal values, notes — all on this device, with cross-tab sync so it survives a second window. [Expense Tracker](/expense-tracker) logs spends and watches the month\u2019s totals, with a settle-up that never exceeds members-minus-one transfers — the group-trip math done fairly. [Inventory Manager](/inventory-manager) keeps stock by item with low-stock warnings and the value of what you hold, live. [Profit & Loss Calculator](/profit-loss-calculator) walks revenue minus costs step by step — gross profit, margins, the bottom line.',
        ],
      },
      {
        heading: 'The calendar and the CV',
        paragraphs: [
          '[Appointment Scheduler](/appointment-scheduler) defines services, cuts the day into slots, and sends .ics invites your calendar actually accepts — floating times versus UTC handled honestly. [Resume Builder](/resume) builds an ATS-friendly resume with a live A4 preview, themes and print-perfect PDF, autosaved only in your browser, never uploaded. When a client asks for the formal version of a promise, [Proposal Builder](/proposal-builder) fills a form into a client proposal you print or save as PDF — stated honestly as a printable local template, not AI.',
        ],
      },
      {
        heading: 'The spreadsheet moment',
        paragraphs: [
          'Every business has the one spreadsheet that runs it. [Spreadsheet Studio](/spreadsheet) opens xlsx or CSV, edits cells, runs formulas, pivots, finds and replaces, and exports — a real spreadsheet that never uploads your file. And when a number needs to cross into a legal document, [Number to Words](/number-to-words) writes figures as words for cheques and contracts — "Rupees and paise", lakh/crore or million/billion — with the cheque line ready to copy.',
        ],
      },
      {
        heading: 'Why local matters here especially',
        paragraphs: [
          'Client names, margins, unpaid invoices — this is the most sensitive text a small business owns, and it is exactly the data that "free online invoicing" quietly warehouses. The shelf\u2019s rule is the site\u2019s rule: your business numbers are computed in the tab and stored in your browser or nowhere, which is why [the calculators shelf](/themes/calculators) beside it runs the same way for the money math.',
        ],
      },
    ],
  },
  {
    slug: 'search-that-matches-what-you-meant',
    title: 'Search that matches what you meant',
    description:
      'The search box rebuilt on intent phrases and TF-IDF cosine similarity — type the job in your own words and get the tool, not a keyword lottery.',
    date: '2026-12-08',
    readingMinutes: 4,
    intro:
      'A tool catalog is only as good as its front door, because nobody browses 213 tools looking for the one they need — they type what they are stuck on and hope. So I rebuilt the search box around two ideas: every tool is described by the phrases a stuck person would actually type, and ranking weighs meaning rather than exact words. Type "shrink a video for whatsapp" and you land on [Resize Video](/video-resize) — no keyword shares "shrink" with that page.',
    sections: [
      {
        heading: 'Intents, not keywords',
        paragraphs: [
          'Every tool in the registry carries intents — the phrases people actually type when stuck: "compress images for a form", "make a qr for my wifi", "send files without uploading". The search matches against those first, which is why a want gets you a tool instead of a word-frequency contest. I wrote about how strictly that rule is enforced in [How a tool ships](/blog/how-a-tool-ships) — a candidate tool with no honest intent does not ship.',
        ],
      },
      {
        heading: 'The ranking, briefly and honestly',
        paragraphs: [
          'Under the hood the query and the tools are scored with TF-IDF and cosine similarity across names, taglines, intents and descriptions — the same similarity math search engines grew up on, computed in your tab as you type. Exact intent hits outrank near matches; words that appear everywhere (tool, file, convert) weigh almost nothing; and the result list renders inline on the page you are already on, each result a direct action rather than a detour to a results page.',
        ],
      },
      {
        heading: 'Reachable three ways',
        paragraphs: [
          'The box is the one primary object on [the home page](/) — press / or s and it is focused. Every search also has a crawlable address like [/search/pdf](/search/pdf) or [/search/qr](/search/qr), so a search you ran yesterday is a link you can keep. And when you type a slug that does not exist, the 404 does not dead-end: it offers the same search plus the nearest real tools, because "the page you wanted does not exist" should still get you somewhere.',
        ],
      },
      {
        heading: 'What good search changes',
        paragraphs: [
          'It changes who the site is for. A person who has never heard of "ffmpeg" still types "turn my video into a gif" and lands on [GIF Studio](/gif); a person who has never heard of "vCard" types "contact card qr" and lands on [vCard & QR](/vcard). The vocabulary you need is the one you already had — that is the whole standard, and it is why I keep writing intents before I write components.',
        ],
      },
    ],
  },
  {
    slug: 'how-the-catalog-is-organized',
    title: 'How 213 tools are organized (and why I rebuilt them)',
    description:
      'Eighteen categories derived from the tools themselves — not from an old theme list — with every tool in exactly one shelf and the counts summing to the catalog.',
    date: '2026-12-09',
    readingMinutes: 5,
    intro:
      'For most of this site\u2019s life, the shelves were inherited — category names left over from an earlier structure, stretched thinner as the catalog grew. When the catalog passed two hundred live tools, I threw the old names away and rebuilt every shelf from the tools themselves: every one of the 213 listed, read one by one, clustered by the job a person names when the tool is what they need. Eighteen categories came out of that pass, and every tool lives in exactly one.',
    sections: [
      {
        heading: 'The tour, shelf by shelf',
        paragraphs: [
          '[Share & Meet](/themes/live) leads — the live rooms with their six-character codes, the site\u2019s difference. Then the daily media jobs: [Images](/themes/images), [Video](/themes/video), [Audio](/themes/audio), [PDF](/themes/pdf). The paper trail follows: [Files & Scans](/themes/documents), [View & Read](/themes/viewers). Then the benches: [Data & Formats](/themes/data), [Developer Tools](/themes/developer), [Design & Diagrams](/themes/design), [Text & Writing](/themes/text). The converters and counters: [Converters](/themes/converters), [Calculators](/themes/calculators). And the last four: [Security & Privacy](/themes/security), [QR & Barcodes](/themes/codes), [Work & Business](/themes/business), [Everyday Helpers](/themes/everyday), plus [AI Tools](/themes/ai) where a model is genuinely in the loop.',
        ],
      },
      {
        heading: 'Why rebuilt instead of renamed',
        paragraphs: [
          'Renaming the old shelves would have kept their mistake: categories drawn from what the site used to be, not what it is. The rebuild started from zero — the old names carried zero context into it — and the clustering only had one input: each tool\u2019s name and its one-line description, the same lines you see on [the theme pages](/themes). Where a tool could live on two shelves, it got the one whose job sentence a stuck person would actually say out loud.',
        ],
      },
      {
        heading: 'Every shelf carries its own honesty',
        paragraphs: [
          'Each category page opens with a first-person intro about how I group these tools and when to reach for them, and each carries its own data-flow sentence — true of sixteen shelves and deliberately rewritten for [AI Tools](/themes/ai), where ten of the eleven tools make the stated gateway stop. A shelf that cannot say its own privacy sentence honestly does not get one that lies.',
        ],
      },
      {
        heading: 'Reachable from everywhere',
        paragraphs: [
          'The shelves are linked from [the footer](/), [the sitemap](/sitemap), every tool page\u2019s breadcrumb, and each shelf\u2019s hand-picked related shelves — the mesh that makes every tool reachable from several angles. If you are looking for something and the search box fails you, the shelf tour above is the other door in; [the search post](/blog/search-that-matches-what-you-meant) explains how I keep that door from being the one you need.',
        ],
      },
    ],
  },
  {
    slug: 'web-syntax-cheat-sheet',
    title: 'A web-syntax cheat sheet for Python and Kotlin developers',
    description:
      'HTML, CSS and JavaScript as a syntax-first reference for someone who already codes — structure, selectors, the DOM, events and async, with every snippet runnable in a tab.',
    date: '2026-12-10',
    readingMinutes: 8,
    intro:
      'A friend who codes in Python and Kotlin asked me for web syntax without the lectures: syntax, one-line descriptions, examples. This post is that cheat sheet, tidied up. It assumes you already know what a variable, a function and a class are — so it maps the web trio onto what you know and skips the concepts you already own. One habit before anything else: keep the [HTML CSS JS Playground](/html-css-playground) open in a second tab and run every block as you read it, because web syntax is muscle memory, not reading.',
    sections: [
      {
        heading: 'HTML — structure',
        paragraphs: [
          'HTML defines the elements and structure of a page. Tags come in pairs (mostly), nest like your XML, and the browser builds a tree from them — the DOM you will script in section four. If you know XML, you already know the shape; the difference is that browsers forgive errors instead of rejecting them.',
        ],
        code: [
          '<!DOCTYPE html>       <!-- declares HTML5 -->\n<html>                <!-- root element -->\n<head>                <!-- metadata: title, charset, styles -->\n  <title>My Page</title>\n  <meta charset="UTF-8">\n</head>\n<body>                <!-- everything visible -->\n  Hello World!\n</body>\n</html>',
        ],
        list: [
          '<h1>…<h6> — headings, h1 largest · <p> — paragraph · <br> — line break · <hr> — horizontal rule',
          '<b>/<strong> — bold / important · <i>/<em> — italic / emphasized · <small>, <mark>, <sub>, <sup>, <u>, <s>',
          '<span> — inline container · <div> — block container · <section>, <article>, <header>, <nav>, <footer> — semantic containers',
          '<a href="page.html"> — link (add target="_blank" for a new tab) · <img src alt> — image',
          '<ul>/<ol>/<li> — lists · <table><tr><th><td> — tables · <dl><dt><dd> — description lists',
          '<details>/<summary> — expandable block, zero JavaScript',
        ],
      },
      {
        heading: 'Forms — the input half of HTML',
        code: [
          '<form>\n  <input type="text" placeholder="Name">\n  <input type="password">\n  <input type="email">\n  <input type="date">\n  <input type="color">\n  <input type="file">\n  <input type="range">\n  <textarea placeholder="Message"></textarea>\n  <select>\n    <option>India</option>\n    <option>USA</option>\n  </select>\n  <button type="submit">Submit</button>\n</form>',
        ],
        list: [
          'Every input type above is a real widget the browser draws for you — checkbox, radio, number included.',
          'Forms are where Python/Kotlin habits help most: think of a form as a struct literal the user fills in.',
        ],
      },
      {
        heading: 'CSS — styling',
        paragraphs: [
          'CSS controls appearance, positioning, colors and animation. The grammar is one rule shape — selector, property, value — and everything else is learning which selectors exist and which properties matter. The page that shows you generated CSS while you move sliders is [CSS Style Studio](/css-tools): gradient, box-shadow and border-radius with the exact code copied out.',
        ],
        code: [
          'p { color: red; font-size: 20px; }   /* every <p> */\n.box { padding: 20px; }               /* class="box" */\n#box  { margin: 10px; }               /* id="box" */\ndiv p { color: gray; }                /* p inside div */\ndiv > p { font-weight: bold; }        /* direct child only */\ninput[type="text"] { border: 1px solid; }\np:hover { opacity: 0.8; }             /* on hover */',
        ],
        list: [
          'Box model: width/height, padding (inner), margin (outer), border, border-radius, box-sizing: border-box.',
          'Display: block, inline, inline-block, none · flex (with justify-/align-items, gap) · grid (with grid-template-columns: repeat(3, 1fr)).',
          'Position: static, relative, absolute, fixed, sticky — plus top/right/bottom/left and z-index.',
          'Text: font-family, font-size, font-weight, line-height, letter-spacing, text-align, text-transform.',
          'Motion: transition: all 0.3s ease · transform: scale(1.2) · @keyframes + animation.',
          'Responsive: @media (max-width: 600px) { … } — and units: px, %, rem, em, vw, vh.',
        ],
      },
      {
        heading: 'JavaScript — the language, mapped to what you know',
        paragraphs: [
          'JavaScript controls behavior. Coming from Kotlin: let is a var, const is a val, and the type lives in the value, not the name. Coming from Python: f-strings become template literals, and None becomes null or undefined — null is deliberate emptiness, undefined is "never set".',
        ],
        code: [
          'let x = 10;          // mutable (Kotlin: var)\nconst y = 20;        // read-only (Kotlin: val)\nlet name = "John";\nlet flag = true;     // no separate Integer vs Double — all Number\nlet empty = null;    // deliberate "no value"\nlet later;           // undefined — declared, never assigned\n\n`Hello ${name}`      // template literal (Python: f"Hello {name}")',
        ],
        listStyle: 'plain',
        list: [
          'Loose vs strict: == compares with coercion, === without — use === and never think about it again.',
          'Truthiness: 0, "", null, undefined, NaN are falsy — everything else is truthy.',
        ],
      },
      {
        heading: 'Functions, arrays, objects',
        code: [
          'function greet(name = "Guest") { return `Hello ${name}`; }\nconst add = (a, b) => a + b;      // arrow, implicit return\n\nconst arr = [10, 20, 30];\narr.push(40);                     // add at end\narr.map(x => x * 2);              // transform  (Python: list comp)\narr.filter(x => x > 10);          // keep some\narr.reduce((a, b) => a + b, 0);   // fold       (Kotlin: reduce)\narr.includes(20); arr.indexOf(20); arr.slice(0, 2); arr.join(",");\n\nconst user = { name: "John", age: 20 };\nuser.name;  user["age"];  user.age = 21;\nObject.keys(user);  Object.values(user);  Object.entries(user);\nlet { name, age } = user;         // destructuring (Kotlin: componentN)',
        ],
        listStyle: 'plain',
        list: [
          'The spread ...arr copies arrays and objects one level deep — the idiom you will use daily.',
          'for (const item of arr) walks values; for (const key in obj) walks keys.',
        ],
      },
      {
        heading: 'The DOM — selecting and changing elements',
        paragraphs: [
          'The DOM is the tree the browser builds from your HTML, and JavaScript reads and rewrites it live. querySelector takes any CSS selector — the same selectors from the CSS section above, now doing double duty.',
        ],
        code: [
          'const box = document.querySelector(".box");   // first match (CSS selector)\nconst btn = document.getElementById("btn");\ndocument.querySelectorAll("p");               // all matches\n\nbox.textContent = "Hello";                    // text only, safe\nbox.innerHTML = "<b>Hello</b>";               // parses HTML — only with trusted input\nbox.style.color = "red";\nbox.classList.add("active");  box.classList.toggle("open");\n\ndocument.body.appendChild(newDiv);            // create + attach\ndiv.remove();                                 // detach',
        ],
      },
      {
        heading: 'Events — the listener pattern',
        paragraphs: [
          'Events are the listener pattern you already know, wired to every element:',
        ],
        code: [
          'btn.addEventListener("click", () => {\n  box.textContent = "Button clicked!";\n});\n// the everyday events: click, dblclick, input, change, submit,\n// keydown, keyup, mouseover, scroll, resize, load',
        ],
      },
      {
        heading: 'Async — fetch, promises, await',
        paragraphs: [
          'This is the part that differs most from Python and Kotlin, and the part that matters most in the browser: everything network-shaped is asynchronous, and the syntax for waiting is async/await — same words as Python\u2019s, different runtime.',
        ],
        code: [
          'async function getData() {\n  const response = await fetch("https://example.com/data");\n  const data = await response.json();\n  console.log(data);\n}\n\nsetTimeout(() => console.log("1 second"), 1000);\nsetInterval(() => console.log("tick"), 1000);\n\nPromise.resolve("done")\n  .then(r => console.log(r))\n  .catch(e => console.log(e))\n  .finally(() => console.log("finished"));\n\ntry { risky(); } catch (error) { console.log(error.message); }\n  finally { cleanup(); }',
        ],
      },
      {
        heading: 'Classes and the comparison table',
        code: [
          'class Person {\n  constructor(name) { this.name = name; }\n  greet() { return `Hello ${this.name}`; }\n}\nconst p = new Person("John");\nclass Dog extends Animal { bark() {} }   // inheritance',
        ],
        listStyle: 'plain',
        list: [
          'Variable — Python x = 10 · Kotlin val x = 10 · JavaScript const x = 10.',
          'Mutable — x = 20 · var x = 20 · let x = 20.',
          'Function — def add(): · fun add() · function add() (or const add = () => {} ).',
          'Lambda — lambda x: x · { x -> x } · x => x.',
          'Null — None · null · null (plus undefined, which Python and Kotlin do not have).',
          'Dictionary — {} · mapOf("a" to 1) · {a: 1}.',
        ],
      },
      {
        heading: 'The practice loop',
        paragraphs: [
          'Read the block, paste it into the [HTML CSS JS Playground](/html-css-playground), break it, fix it. When the exercises start producing data, the rest of this site is the practice rig: [JSON Formatter](/json) for the fetch responses, [Regex Studio](/regex) for the pattern drills, [SQL Playground](/sql-playground) when you want a database under the same roof. The order I would learn in: HTML tags and forms, CSS selectors and the box model, JS variables and functions, the DOM and events, arrays and objects, then async — and remember the one-line summary of the whole stack: HTML is structure, CSS is appearance, JavaScript is behavior.',
        ],
      },
    ],
  },
  {
    slug: 'repeat-rank-my-second-site',
    title: 'Repeat Rank: my second site, built for the exam week',
    description:
      'AKTU previous-year papers, parsed question by question since 2007, ranked by how often they truly come back — with the receipts shown and an AI teacher that explains in English or Hinglish.',
    date: '2026-12-13',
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
        heading: 'Why I built it the same way as this site',
        paragraphs: [
          'The two sites share a spine. Receipts over vibes — Repeat Rank shows the year-wise proof under every rank the way ShareOnWeb\u2019s tools show the honest limit under every claim. Free with no gate — every feature, Rs 0, forever, the same way these tools run with no account. And honesty about edges — the predicted paper is practice, not a promise, the same way [the AI shelf here](/themes/ai) states exactly where your text goes. I would rather ship a tool that says what it cannot do than one that implies everything.',
        ],
      },
      {
        heading: 'Where it is live, and what to do from here',
        paragraphs: [
          'Repeat Rank is rolling out course by course, live now for B.Tech CSE (AI&ML) Semester 3 — BCS301, BCS302, BCS303, BAS301, BAS303, BCC302 — free for every student. Start at [repeatrank.com](https://repeatrank.com), pick your subject, and look at any ranked question\u2019s receipts; the exam-week workflow that pairs it with this site is in [Built for exam week](/blog/built-for-exam-week), and my code lives on [GitHub](https://github.com/harshvardhan9084). If you know an AKTU student drowning in an unranked "imp questions" PDF, send them the link — that PDF is 19 years of repetition with the pattern still buried in it, and the pattern is the whole point.',
        ],
      },
    ],
  },
  {
    slug: 'q7-the-thin-shelves',
    title: 'Q7: the thin shelves get their next six',
    description:
      'Two PDF jobs the toolkit never covered, two converters people type as questions, a design check for your own images, and the page that answers what is my screen resolution — 219 tools now.',
    date: '2026-12-16',
    readingMinutes: 4,
    intro:
      'The catalog counts 219 tools today, up from 213 last week. The changelog has said for two batches that the goal is 240, and the honest way to walk toward that number is to look at the shelves that are thin, not the ones that are already full. PDF had seven tools but could not stamp page numbers. Converters had six and could not answer "what is XLVIII in numbers". Design had seven and nothing that answers how a color-blind visitor sees your image. So Q7 is six tools on the thin shelves — and one tool I decided against, which is the part worth reading first.',
    sections: [
      {
        heading: 'The tool I did not build',
        paragraphs: [
          'My first sketch for design was a gradient generator. Then I did the check I do before every batch and found CSS Style Studio already draws gradients — it has carried one since the quarter that built it. Adding a second would have made the count go up and made the site worse: two tools that do one job is how tool sites rot, and the derived-not-duplicated rule exists exactly for that moment. So design got something the shelf genuinely lacked instead — more on that below. The rule is simple: a batch is judged by the jobs it covers, not the number it reaches.',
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
        heading: 'The counts, stated',
        paragraphs: [
          'The band now reads 219 live tools, 206 of them instant, and 194 of those never talk to a server at all — the six new ones are all in that 194, computed entirely in your tab. Twelve make one stated stop, thirteen open live rooms, same as before. The two PDF tools carry exactly one new localStorage key between them (the stamp panel\u2019s remembered choices), and the other four keep none. The path from 219 to 240 runs through the same thin shelves: codes and business are next in line for families, and the [feature-request page](/feature-request) is where the strongest arguments land. [How the catalog is organized](/blog/how-the-catalog-is-organized) explains why the shelves are shaped this way at all.',
        ],
      },
    ],
  },

]

// Newest first, computed once: every consumer (blog index, ItemList JSON-LD,
// llms.txt, the next-post chain, both feeds) derives order from this array;
// the literals above are in discovery order, not date order.
export const POSTS: BlogPost[] = [...POST_DATA].sort(
  (a, b) => Date.parse(b.date) - Date.parse(a.date),
)

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug)
}
