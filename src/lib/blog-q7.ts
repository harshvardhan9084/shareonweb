import type { BlogPost } from '@/lib/blog'

// Q7 batch — two essays for the whole audience, not a niche. Every claim
// mirrors actual behavior (the same rule that governs blog.ts).

export const POSTS_Q7: BlogPost[] = [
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
]
