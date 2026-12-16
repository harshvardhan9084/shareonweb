// Privacy-core essays — the five on-device architecture posts. Expanded from
// the originals in blog.ts; every claim mirrors actual behavior, and every
// link was verified against the registry, the shelves and the blog index.
import type { BlogPost } from '../blog-types'

export const privacyCorePosts: BlogPost[] = [
  {
    slug: 'why-every-tool-runs-on-your-device',
    title: 'Why every tool on ShareOnWeb runs on your device',
    description:
      'No uploads, no accounts — and no server round-trips for the instant tools that run on your device. The architectural reason ShareOnWeb computes locally — and what that buys you beyond privacy.',
    date: '2026-11-22',
    readingMinutes: 6,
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
        heading: 'Why the upload became the default',
        paragraphs: [
          'The upload pattern spread for a simple reason: it is the easy shape to build. Point a form at a server and every visitor gets the same result on every device, because one machine does the work. For most of the web\u2019s history the browser was a viewer, so the computation lived on the far side of the connection. The habit outlived the constraint that built it.',
          'The economics follow the architecture. Every uploaded file is bandwidth coming in, storage humming and bandwidth going out — costs that grow with every visitor and every megabyte. On-device hands the compute bill to hardware the visitor already owns: the site\u2019s job shrinks to serving pages, and the job with the big numbers — the encoding, the recognition, the database — runs on your CPU at no one\u2019s marginal cost.',
          'A queue is a failure mode you can watch: the spinning indicator that means somebody else\u2019s machine is busy. On-device there is no queue, no size cap engineered around a storage bill, no error page that exists because a stranger\u2019s disk filled up. The failure modes that remain are honest ones — your battery, your RAM, your patience.',
        ],
      },
      {
        heading: 'What "on your device" technically means',
        paragraphs: [
          'The page itself still arrives over the network, like any website; on-device describes what happens after the code lands. The browser reads the file you chose at your disk\u2019s speed, the computing runs on your CPU, and the result is written back out as a download. The server round-trip — upload, wait, download — is out of the pipeline: there is nothing to upload.',
          'The browser earned this with a stack of general-purpose layers the whole web builds on. The Canvas lets a page decode, redraw and re-encode an image pixel by pixel. WebAssembly is a binary instruction format browsers execute at close to compiled speed, which is how real engines — a database, a video encoder, an OCR recognizer — load into a page instead of living on a server. Worker threads let a heavy loop run beside the page instead of freezing it. Beyond those sit deeper doors — GPU access, hardware media pipelines, file-system handles — for jobs the classic layers cannot carry.',
          'Every instant tool on this site is built from exactly this stack: Canvas for the image shelves, WebAssembly for the heavy engines, workers where a job needs breathing room. The claim is checkable — the work either shows up as your browser using your CPU, or it never happened.',
        ],
      },
      {
        heading: 'A photo, end to end',
        paragraphs: [
          'Take the commonest job there is: a 10 MB photo that has to fit in an email. In [Image Toolkit](/image) you drop the file, pick compress, aim at a target size. The browser reads the photo off your disk, decodes it into pixels, and re-encodes it with the browser\u2019s own encoder at the quality you chose — a live preview re-renders the first image on every tweak, so the result you see is the file you save. Press download and a smaller photo lands in your folder.',
          'Count the network\u2019s involvement: the page itself, already loaded. No upload leg, no queue leg, no result leg. The time it takes is your disk\u2019s read speed plus your CPU\u2019s encode speed — on an ordinary laptop, a blink — and a whole batch follows the identical local path. Open the network inspector while it works and the request list stays empty — that empty list is the architecture in one glance. The privacy ledger for the job is one line: nothing left the device, so there is nothing to delete or request.',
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
        heading: 'The three lanes, mapped',
        paragraphs: [
          'Local-first is the default lane, and two exceptions exist by design. Lane one is the instant tools: the work stays on your device, end to end. Lane two is tools with one stated server stop — the [AI gateway tools](/themes/ai) that send your chosen text once for an answer, [Open Graph Preview](/og-preview)\u2019s single server-side fetch, [Speed Test](/speed-test)\u2019s measurement probes — each named on its page. Lane three is the [live rooms](/themes/live), where two devices are the point.',
          'The map matters because it lets you decide per job, not per site. A password generated in lane one has no server story at all. A document summarized in lane two has a story you can read before you press the button. A file moved through lane three has a route you can watch. I wrote the map out in full, from the content\u2019s point of view, in [Where your content goes](/blog/where-your-content-goes).',
        ],
      },
      {
        heading: 'Where two devices are genuinely needed, peer-to-peer',
        paragraphs: [
          'Sending a file from your phone to your laptop, sharing a screen, making a call — those need a second device, and that is what the [live rooms](/themes/live) are for: [Share](/share) moves the files, [Screen Share](/screen) shows the screen, [Call](/call) carries the conversation. They run peer-to-peer where the network allows, with a relay only for signaling and as a fallback pipe. The relay holds room state so two strangers can find each other, and it expires everything after 24 hours. Your content rides between the devices, not into a database.',
        ],
      },
      {
        heading: 'What this costs, honestly',
        paragraphs: [
          'Local-first means the heavy lifting depends on your hardware, and browser capabilities differ. A five-year-old phone will feel the [upscaler](/upscaler). Some jobs — real video encoding — run inside WebAssembly and take the time they take. That trade is deliberate: a tool that is slower on old hardware but cannot leak your files beats a fast one that uploads everything. Every page in [the catalog](/themes) states what runs where, so you can decide with the facts. The deeper version — how a tab came to run a database, a video encoder and an OCR engine — is in [Your browser is a real computer](/blog/your-browser-is-a-real-computer).',
        ],
      },
    ],
  },
  {
    slug: 'what-a-website-can-see-about-you',
    title: 'What a website can actually see about you',
    description:
      'Screen size, language, timezone, hardware hints: what the browser hands over automatically, what waits for your permission, and how to check your own exposure.',
    date: '2026-12-12',
    readingMinutes: 6,
    intro:
      'Every page you open asks your browser a handful of quiet questions, and the browser answers before you have finished reading the headline. How big is the screen? Which language do you prefer, and what time zone are you in? None of that is a hack — it is how pages adapt to phones, serve the right translation and pick playable video quality — but it is worth knowing exactly which facts leave your device by default, which wait behind a permission prompt, and which never move at all. You can check all three categories yourself in [Camera & Mic Test](/device-test), which reads the same facts in the open and sends nothing anywhere.',
    sections: [
      {
        heading: 'What leaves your device before you click anything',
        paragraphs: [
          'Your browser hands every site a small dossier the moment the page loads: the screen resolution and the window size inside it, the pixel ratio, your preferred languages, your time zone, and the user agent — a long string describing your browser and operating system. Alongside those travel hardware hints: CPU core count, a rough memory class, whether the screen is touch-enabled, and whether you are online at all. [Camera & Mic Test](/device-test) lists every one of these on a single info card you can copy — precisely the facts every other page receives without asking you first.',
          'Each fact has an honest job: screen size drives responsive layouts, language picks which translation a page serves you, the time zone is how a calendar shows your local noon instead of UTC. The hardware hints let a video site pick a resolution your device can actually play. The catch is not any single answer — it is the combination: a screen size, a language pair and a time zone together describe a person far more precisely than any of them alone.',
        ],
      },
      {
        heading: 'Passive reads and active asks',
        paragraphs: [
          'Sort the signals by who initiates. Passive facts are read the moment the page loads, with no prompt: the screen, the window, the pixel ratio, the languages, the time zone, the user agent, the hardware hints, the online state. Active signals wait for a trigger: a permission prompt, a file picker, a form, a button that starts a camera stream. The passive set arrives whether or not you do anything; the active set exists only because you said yes.',
          'The sorting matters because consent lives on the active side, and the passive side is where surprises hide. Pages also read behavior while you are on them — where the pointer moves, how far you scroll, what you type into their search box. That is ordinary page mechanics, but it is reading, and worth naming as such. A page you can trust makes the active asks narrow and visible, and names the passive reads it cannot avoid instead of pretending they do not happen.',
        ],
      },
      {
        heading: 'What waits for your permission',
        paragraphs: [
          'The genuinely personal sensors are gated. [Camera & Mic Test](/device-test) requests your camera and microphone only when you start a test, reports what the track actually delivers, and if you have denied a permission it explains how to unblock it instead of failing silently. Location, notifications and other sensitive APIs work the same way: the page asks, the browser relays the question, and your answer is the only key. The padlock or permissions icon in your address bar shows what you have granted this site and lets you revoke it.',
          'Observability is the part that matters as much as the prompt. When you close a panel in [the test](/device-test), the stream stops and the hardware light goes out. There is no recording code on that page — no MediaRecorder anywhere — and the page states this in plain sentences rather than asking for trust. That is the shape of a healthy permission: narrow, visible, and yours to end.',
        ],
      },
      {
        heading: 'What no page can reach on its own',
        paragraphs: [
          'Three things stay out of reach no matter how the page is written. The first is your files: a site receives a document only when you pick it and hand it to the page, and the browser hands over that one file — not the folder around it, not your drive.',
          'The second is your other tabs. Every site is walled off from every other by the same-origin rule. The [HTML/CSS/JS playground](/html-css-playground) on this site demonstrates the wall: its preview runs in a sandboxed iframe with no same-origin access in either direction — the same boundary every site you visit lives behind.',
          'The third is your browsing history. A page sees the address you arrived from at most, and nothing else, unless an extension in your browser reads it for them — the one case where software with deep access ends up on your device because you put it there.',
        ],
      },
      {
        heading: 'The dossier, read out loud on purpose',
        paragraphs: [
          '[Screen Info](/screen-info) is this site reading its own questions out loud: the whole dossier — screen and viewport in CSS pixels, the device pixel ratio and the physical pixel size behind them, color depth, orientation, platform, language, time zone, online state, CPU core count and device memory where exposed — shown as plain values that follow your device live. Resize, rotate or zoom and the numbers move with you. One button copies the whole report for the support ticket that needs it.',
          'The privacy half is the same architecture as everything here: nothing stored, nothing sent, no localStorage key, and closing the tab erases the visit. The page reads the same facts every other page receives silently — it just reads them in the open, and the network inspector watching it stay silent is the demonstration. For the sensors behind prompts, [Camera & Mic Test](/device-test) is the companion.',
        ],
      },
      {
        heading: 'What a VPN does and does not change',
        paragraphs: [
          'A VPN routes your traffic through somebody else\u2019s server, so sites see that server\u2019s network address instead of yours, and the network you are on sees an encrypted tunnel instead of your destinations. It changes none of the dossier. Your screen size, languages, time zone, hardware hints and user agent read exactly as before, because they come from your device, not your network. Mask the network address and the browser-level facts become the sharpest identification a site still has — honest to know, not alarming, and exactly what the info card lists rather than guesses at.',
        ],
      },
      {
        heading: 'Practical takeaways',
        list: [
          'Grant permissions per site and per purpose: start a camera or microphone test when you need one, press Stop when you are done, and the hardware light goes out.',
          'Review what you have allowed with the padlock or permissions icon in the address bar, and revoke anything you do not remember granting.',
          'Treat extensions the way you treat permissions — install rarely, and only when the access asked for makes sense for what it does.',
          'When a tool promises to handle your files, look for where the work happens — in the tab or after an upload. The tools here state which; [the privacy shelf](/themes/security) collects the ones about your data.',
          'Judge a page by how narrow and visible its active asks are.',
          'The combination is the identifier: each fact is boring alone, the set narrows you down. You cannot empty the dossier and you do not need to — know it exists, and prefer pages that read it in the open.',
          'Verify instead of trusting: the network inspector on any page that claims privacy shows the truth faster than any policy document.',
        ],
        listStyle: 'plain',
        paragraphs: [
          'Most of what a page sees automatically is boring, and the parts that are not are behind prompts you control. Knowing the edges — what flows by default, what waits for your yes, what never moves at all — turns a vague worry into a short checklist, and Camera & Mic Test exists so you can walk that checklist without taking anyone\u2019s word for it.',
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
      'For most of the web\u2019s history, the browser was a viewer: anything heavy — converting a video, running a database query, reading text out of a scan — meant uploading your file and waiting for somebody else\u2019s machine. The platform removed that constraint. WebAssembly lets a tab execute real compiled engines, and on this site that means a genuine SQLite database, full video encoding and OCR in twelve languages run on your device. Here is how the browser earned that, where the honest limits sit, and why the same architecture keeps the tools free.',
    sections: [
      {
        heading: 'The upload workaround, and why it existed',
        paragraphs: [
          'The pattern is still everywhere: you pick a file, it uploads, a queue holds it, a server processes it, the result downloads — provided the file is under the size cap and you accept a copy of your data in someone else\u2019s storage. For anything large or private the trade is bad twice over: you wait on the upload, and you trust storage practices you cannot inspect.',
          'The pattern existed for a technical reason: JavaScript alone was too slow for video encoding, databases or recognition models, so the computation lived on the far side of the network. The upload was never the point — it was the workaround.',
        ],
      },
      {
        heading: 'The capability ladder',
        paragraphs: [
          'A browser tab is a stack of layers: documents and styles first, then scripting, then pixels — the Canvas, which decodes, draws and re-encodes an image pixel by pixel. Then files: a page receives exactly the file you pick, at your disk\u2019s speed. Then compiled speed: WebAssembly — a binary instruction format browsers execute at close to compiled pace, which is how engines written in other languages load into a page. Workers run heavy loops beside the page instead of freezing it; deeper doors — GPU access, hardware media pipelines, file-system handles — sit behind those.',
          'Each layer is a standard the whole web shares — no trick that expires, no facility a vendor rents you. A tool written against Canvas and WebAssembly works the same in a browser released long after: the layer, not the tool, is the contract.',
        ],
      },
      {
        heading: 'The tab became a runtime',
        paragraphs: [
          'Developers compile real engines to WebAssembly and load them into a page. The evidence is concrete, and each tool names its engine: ffmpeg compiled to WebAssembly drives the video work, sql.js drives the [SQL Playground](/sql-playground), Tesseract reads the text in [OCR Studio](/ocr-studio), and an image-segmentation model powers the [AI background cutout](/bg-remove). Every one of them executes on your CPU, inside the tab, after a one-time download of the engine itself — your files never join them.',
        ],
      },
      {
        heading: 'A real database that exists only in your tab',
        paragraphs: [
          '[SQL Playground](/sql-playground) is the cleanest demonstration: actual SQLite — the sql.js build compiled to WebAssembly, loaded once from a CDN — with real transactions where a mid-script failure rolls back and names the exact line, queries on Ctrl/Cmd+Enter against a one-click sample dataset, results in a grid you can export as CSV, and existing .sqlite or .db files open straight in.',
          'The database is memory-only, and the page says so: close the tab and everything is gone. The Download .sqlite button exports the live database as a standard file any other SQLite tool opens — a real artifact on your disk, no residue on anyone else\u2019s.',
        ],
      },
      {
        heading: 'Video, text and images, all in the tab',
        paragraphs: [
          'The same pattern carries the heavy media. [Video Studio](/video-studio) runs a self-hosted ffmpeg engine — about 32 MB, fetched once and cached — compressing and trimming on your CPU: quality presets or a custom CRF, resolution and frame-rate control, a fast keyframe cut or a frame-exact re-encode, standard MP4 (H.264 + AAC) output that plays anywhere. The file never uploads; the progress bar reflects honest on-device timing.',
          '[OCR Studio](/ocr-studio) reads text from images and scanned PDFs with Tesseract compiled to WebAssembly — twelve combinable languages, each model a one-time cached download — and [Background Remover](/bg-remove) runs an image-segmentation model from its vendor\u2019s CDN the same way, every cutout after that computed locally.',
          'The lightest example is the most universal: the [HTML/CSS/JS playground](/html-css-playground) renders your markup in a sandboxed iframe with no same-origin access in either direction, catches your script\u2019s logs through a console bridge, and runs on demand with Ctrl/Cmd+Enter — the code executes in your browser and stays there, the same principle in miniature.',
        ],
      },
      {
        heading: 'A scan, end to end',
        paragraphs: [
          'One job, walked through: a photographed page — a receipt or a form — and you want the words out of it. Drop the image into [OCR Studio](/ocr-studio) and pick your languages; they combine, so a mixed-language page reads in one pass. The first run fetches the language model once, roughly 10–15 MB, and caches it; every run after that touches nothing but your disk and CPU. Tesseract walks the page inside the tab, and the text lands ready to copy.',
          'The network ledger: one model download, the first time, stated before it happens; the scan itself never uploads. On the second run the inspector\u2019s request list stays empty while the text appears. The honesty ledger is equally short: a straight, bright, high-contrast page reads far better than a skewed, dim one — and the tool says so.',
        ],
      },
      {
        heading: 'Where it still falls short',
        list: [
          'First use costs a download: the SQLite engine, the ~32 MB ffmpeg build and each OCR language model arrive once before any work happens.',
          'The work runs on your hardware: encoding a long video takes the time your CPU takes — you get live progress instead of a queue, but the seconds are real.',
          'Memory is the ceiling: the SQLite database lives in tab memory by design, and very large files can meet the browser\u2019s limits.',
          'Accuracy has edges: OCR reads a straight, bright, high-contrast page far better than a skewed low-contrast scan.',
        ],
        paragraphs: [
          'The hardware honesty cuts both ways: the work runs on your silicon, so your device sets the ceiling — RAM bounds the files a tab can hold, a long encode costs battery and heat like any native job, and a five-year-old phone feels what a desktop shrugs off. Closing the tab ends the job mid-flight — the work is yours, interruptions included.',
          'What stays on the far side: jobs that read another origin — a browser cannot fetch a foreign page from a tab, which is why [Open Graph Preview](/og-preview) makes its one stated server stop — jobs that must run around the clock with no tab open, and jobs that need specialized hardware your device does not carry. Everything else here is a question of RAM, CPU and patience.',
          'None of these limits is hidden — a tool that lies about its limits is not usable at all. Each page states what downloads on first use, what runs where, and what will not work: the same honesty that makes the on-device claims worth believing.',
        ],
      },
      {
        heading: 'What to try first — and why it is free',
        paragraphs: [
          'Three minutes are enough to feel the shift. Load the sample dataset in [SQL Playground](/sql-playground) and run its demo join. Open a large video in [Video Studio](/video-studio), start a compress, and watch progress move while your network stays idle. Open a screenshot in [OCR Studio](/ocr-studio), pick a language, copy the text out. Every one of those jobs began with an upload under the old pattern; in a tab, none does.',
          'The last reason is economic. When files never upload, there is nothing to store, no bandwidth bill for your data, no retention policy to staff or audit. The expensive part of the old pattern was never the computing — it was holding everyone\u2019s files. Remove that, and a tool site\u2019s costs shrink to serving pages, which is why these tools can be free with no account and no file-size gate. Your browser does the work, and the architecture is the price tag.',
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
          'The vast majority of the catalog — 200 instant tools, all but the AI few — runs entirely on your device. Files are opened by your browser at your disk\u2019s speed, processed by your CPU, and handed back as downloads: the [image shelf](/themes/images), [video shelf](/themes/video), [audio shelf](/themes/audio), [PDF shelf](/themes/pdf), [security shelf](/themes/security) and the rest. There is no upload code to audit because there is no upload — the strongest privacy claim a page can make is the kind you can verify by watching the network tab stay silent. The architecture that makes lane one possible is the subject of [Why every tool runs on your device](/blog/why-every-tool-runs-on-your-device); here I stay on the map itself.',
        ],
      },
      {
        heading: 'Lane two: the one stated stop',
        paragraphs: [
          'Eleven tools have a model in the loop, and ten of them make one stop at the AI gateway — the text you choose travels there for the answer and nothing is stored. They are listed on [the AI shelf](/themes/ai) and each page says so in its privacy card: [AI Document Summarizer](/doc-summarizer), [Chat with PDF](/chat-with-pdf) (answers strictly from your document, not the internet), [AI Email Assistant](/email-assistant), [AI Meeting Notes Generator](/meeting-notes), [AI Translator](/ai-translator), [Grammar & Paraphrasing Studio](/grammar-studio), [AI Flashcard Generator](/flashcards), [Quiz Generator](/quiz-generator), [Math Solver](/math-solver), [Alt Text Generator](/alt-text) and [TTS File Export](/tts-export). The eleventh, [Background Remover](/bg-remove), runs its model entirely on your device after a one-time download — it stays in the zero-upload count.',
        ],
      },
      {
        heading: 'The contract of the one stop',
        paragraphs: [
          'Lane two earns its place on the map only because the stop is contractually narrow, so here is the contract in full. What travels: the text you choose — a paragraph to translate, a document\u2019s text to summarize, a question about a PDF you opened — and nothing alongside it. When: once, when you press the button. What comes back: the answer, in one trip. What is kept: nothing — nothing is stored at the stop. [Chat with PDF](/chat-with-pdf) adds its own clause: answers come strictly from your document, not the internet.',
          'The stop is also named where you can see it before you use it: each tool\u2019s privacy card states the arrangement in plain sentences, and [the AI shelf](/themes/ai) collects the lane-two tools so they are findable as a group. That is the whole deal. A lane-two tool is a lane-one tool plus one readable, auditable request — and if a request ever grows a side trip the map does not describe, the map is wrong and the map is mine to fix.',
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
        heading: 'Follow one file through the lanes',
        paragraphs: [
          'The map reads differently from the content\u2019s chair, so follow three files. A photo dropped into a lane-one tool exists in exactly two places — your disk and the tab\u2019s memory — and the result lands back on your disk; the network never carries a byte of it. The same photo in [Background Remover](/bg-remove) stays lane one even though a model is involved: the model travels to you, once, and the image stays put. A paragraph run through a lane-two translator makes one trip, named and readable, and comes back with an answer; nothing accumulates behind it.',
          'A video sent from your phone to your laptop in a live room takes the third road: it rides the peer-to-peer path between the two devices, and the relay holds only the room state — the code, the participants, the shared content — until the room ends or the 24-hour expiry deletes it, whichever comes first. Same file, three lanes, three different itineraries — and each itinerary is short enough to check against the network tab yourself.',
        ],
      },
      {
        heading: 'How to audit any page here',
        list: [
          'Open the browser\u2019s developer tools and switch to the Network tab before you touch the tool.',
          'Clear the request list so the page\u2019s own loading traffic is out of the way, then run the tool on a file you care about.',
          'Lane one: the list stays empty — not the file, not a hash of the file, nothing.',
          'Lane two: exactly one request appears, at the moment you press the button, carrying the text you chose.',
          'Lane three: the socket traffic is the room doing its work, live, and it stops when the room does.',
        ],
        listStyle: 'plain',
        paragraphs: [
          'That is the whole audit, and it takes a minute. Lane-one pages send nothing — not the file, not a hash of the file, nothing. Lane-two pages send exactly the text you chose, once. The room pages send what the room is doing, live. If any page ever sends something its lane does not describe, that is a bug I want to hear about — [the contact page](/contact) reaches me directly, and [the full privacy policy](/privacy) is one short page on purpose.',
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
    readingMinutes: 5,
    intro:
      'A tool site you reach for daily should not live behind a bookmark. Every page on this site is installable — your browser\u2019s menu has an "Install app" or "Add to Home Screen" option, and after that ShareOnWeb opens from your home screen or app grid like anything else you keep there: its own window, no URL bar, no tab clutter. What surprised people most is not the install; it is what still works with the network off.',
    sections: [
      {
        heading: 'What a PWA is, in two pieces',
        paragraphs: [
          'Two pieces carry the whole trick. The first is the manifest: a small file the site serves that describes the app — its name, its icons, the colors around it, and the fact that it wants its own window. The second is the service worker: a script the browser keeps hold of even when the site is closed, which can stand between the page and the network and answer requests from a cache it keeps on your device. Install is the browser agreeing to treat the two as an app: an icon on your home screen or app grid, its own window with no URL bar, opened like anything else you keep there — straight from the browser\u2019s own "Install app" or "Add to Home Screen" menu, with nothing to fetch from anywhere else.',
          'The division of labor is clean: the manifest is what makes it feel like an app, and the service worker is what makes it work offline. Everything else in this post — the precaching, the first-open caching, the offline coverage — is the service worker deciding, request by request, whether the answer comes from the network or from the cache it holds.',
        ],
      },
      {
        heading: 'What gets precached, what caches on first open',
        paragraphs: [
          'The service worker precaches the app shell and the ten tool pages people reach for most, and every other tool page caches itself the first time you open it — so it opens offline from then on. That is the whole scheme, and it is deliberately simple: the pages you actually use become the offline set, automatically, with no "download for offline" dialog to babysit.',
          'The shell is the home page, the offline page and the assets they need — enough to draw the site with the connection dead. The ten precached tool pages are the daily-carry set, stored during install one page at a time, so a flaky network degrades into fewer cached tools instead of failing the whole install: [QR Studio](/qr), [Calculator Studio](/calculator), [Password Generator](/password), [Notepad](/notepad), the [Share](/share) landing page, [Camera](/camera), [Screen Share](/screen), [Call](/call), [Percentage Studio](/percentage) and [Markdown Studio](/markdown). Every other tool page caches itself on the first open, together with the static assets its page references — so the offline set grows into exactly the set you actually use.',
          'The cache is maintained, not hoarded: when the worker\u2019s storage scheme changes, its activation deletes every older cache, so the offline set never rots. One cache is deliberately exempt — the share inbox that holds files your operating system hands over — because files waiting in it are yours, not the site\u2019s.',
        ],
      },
      {
        heading: 'What offline actually covers',
        paragraphs: [
          'The offline set is the tools whose work was never network-shaped: [Image Toolkit](/image), [JSON Formatter](/json), [Password Generator](/password), [Hash & Verify](/hash), [Unit Converter](/convert-units), [Char Counter](/char-counter) and the rest of the on-device catalog keep computing with the connection dead — the job was always going to run on your CPU anyway.',
          'The honest edges, in one place. A page you have never opened has not cached itself yet, so a brand-new tool needs the network once. Starting a session in a live room needs the network even though the [Share](/share) page itself is precached — connecting two devices is the job, and the job is network. The AI tools need the gateway by design, [Speed Test](/speed-test) needs something to measure against, and [Open Graph Preview](/og-preview) needs the page whose card you are fetching. Everything else — the [image shelf](/themes/images), the [PDF shelf](/themes/pdf), the [security shelf](/themes/security), the whole instant range — keeps computing with the bars gone.',
        ],
      },
      {
        heading: 'The share sheet aimed at the app',
        paragraphs: [
          'Installation also opens a door a browser tab cannot knock on: the OS share sheet. When the app is installed, your phone or desktop can share a file to ShareOnWeb from other apps — the operating system hands it over, and the file waits in a small inbox until the [Share](/share) tab claims it. The slots are deleted the moment they are read, so the inbox holds nothing after you have collected it, and it survives cache cleanups for the same reason: files waiting there are yours.',
          'That is the plumbing behind the two-tap move — share a photo from the gallery, land in the tool, work on it — and it exists only because the app is installed; a plain tab cannot receive from the OS share sheet. It is the kind of integration that makes the installed app feel less like a bookmark with ambitions and more like something your device actually knows about.',
        ],
      },
      {
        heading: 'Why install instead of bookmark',
        paragraphs: [
          'The installed app gets its own window, which matters for the jobs where the site is a workspace rather than a reference: [Notepad](/notepad) beside your notes, [Spreadsheet Studio](/spreadsheet) beside your data, [Timer Studio](/timer) fullscreen during a pomodoro. It also gets deeper OS hooks where the browser allows — file handoffs can open a tool directly when a file type matches, which is the kind of integration a tab cannot ask for.',
        ],
      },
      {
        heading: 'Where offline earns its keep',
        paragraphs: [
          'You are on a flight with a folder of photos to shrink before you land: [Image Toolkit](/image) compresses the whole batch at cruising altitude, because the encode was always local. You are in an exam-week library where the wifi dies every time a thousand students open their laptops at once: [Notepad](/notepad), [Calculator Studio](/calculator), [Percentage Studio](/percentage) and [Unit Converter](/convert-units) do not care, which is exactly the week I built them for — the exam-week workflow has its own post in [Built for exam week](/blog/built-for-exam-week). You are traveling on metered data: the tools you have already opened cost zero bytes to reopen, and the only toll a local catalog ever charges is the first visit.',
          'The pattern underneath the scenarios: offline stops being a feature you think about and becomes a property you stop noticing. A tool that opens is a tool you use; the ones that need the network say so, and the rest are simply there, like everything else you keep on your device.',
        ],
      },
      {
        heading: 'Try the offline claim yourself',
        paragraphs: [
          'Install it, use [the tools you actually use](/themes) for a few days, then switch on airplane mode and open the ones you have already visited. If a page you have used does not open without the network, that is a bug in my offline plan, not a limitation of your browser — and the same inspector that proves the privacy claims, the one [Where your content goes](/blog/where-your-content-goes) walks through, will show you the cache that should have served it.',
          'Two minutes, one toggle, and the claim is either true on your device or it is a bug report I want. That is the standard every claim on this site is built to meet — including this one.',
        ],
      },
    ],
  },
]
