// Privacy-core essays: the five on-device architecture posts. Every claim
// mirrors actual behavior, every link was verified against the registry, the
// shelves and the blog index, and the prose follows the evergreen rules: how
// things work, never when they changed.
import type { BlogPost } from '../blog-types'

export const privacyCorePosts: BlogPost[] = [
  {
    slug: 'why-every-tool-runs-on-your-device',
    title: 'Why every tool on ShareOnWeb runs on your device',
    description:
      'Why nothing on this site uploads your files: the work runs in your browser, on your CPU, and that choice decides the speed, the cost and the privacy promise I can make you.',
    date: '2026-11-22',
    readingMinutes: 6,
    intro:
      'I once watched a 3 MB photo crawl through an uploader on some converter site, a progress bar inching along so the file could come back smaller. The job itself takes a browser less than a second. [ShareOnWeb](/) is my answer to that afternoon: the work happens in your browser, on your device, and the file you picked never leaves the room.',
    sections: [
      {
        heading: 'The round-trip is the slow part',
        paragraphs: [
          'Compressing an image, hashing a file, formatting JSON, generating a password: none of these jobs need a server. When the work runs on your device, the round-trip disappears, and the speed you feel is your own hardware. A 10 MB photo compresses in less time than its upload would have taken to leave your Wi-Fi. On a train with bad signal, [the Image Toolkit](/image) still works, because the tool never needed the network in the first place.',
          'It also removes the ceiling. There is no upload limit to engineer around, because nothing goes anywhere. The 200 MB video you want frames from is opened straight off your disk by the [Frame Grabber](/frame-grab), at your disk\u2019s speed.',
        ],
      },
      {
        heading: 'The habit that outlived its constraint',
        paragraphs: [
          'The upload pattern spread for a simple reason: it was the easy shape to build. Point a form at a server and every visitor gets the same result on every device, because one machine does the work. For most of the web\u2019s history the browser was a viewer, so the computation lived on the far side of the connection. The habit outlived the constraint that built it.',
          'The economics follow the architecture. Every uploaded file is bandwidth coming in, storage humming and bandwidth going out, costs that grow with every visitor and every megabyte. On-device hands the compute bill to hardware the visitor already owns: the site\u2019s job shrinks to serving pages, and the expensive part, the encoding and the recognition, runs on your CPU at no one\u2019s marginal cost.',
          'A queue is a failure mode you can watch: the spinning indicator that means somebody else\u2019s machine is busy. On-device there is no queue, no size cap engineered around a storage bill, no error page that exists because a stranger\u2019s disk filled up. The failure modes that remain are yours: your battery, your RAM, your patience.',
        ],
      },
      {
        heading: 'What "on your device" technically means',
        paragraphs: [
          'The page itself still arrives over the network, like any website; on-device describes what happens after the code lands. The browser reads the file you chose at your disk\u2019s speed, the computing runs on your CPU, and the result is written back out as a download. The upload, wait, download loop is out of the pipeline entirely, because there is nothing to upload.',
          'The browser earned this with a stack of general-purpose layers the whole web builds on. The Canvas lets a page decode, redraw and re-encode an image pixel by pixel. WebAssembly is a binary instruction format browsers execute at close to compiled speed, which is how real engines (a database, a video encoder, an OCR recognizer) load into a page instead of living on a server. Worker threads let a heavy loop run beside the page instead of freezing it. Beyond those sit deeper doors, GPU access, hardware media pipelines, file-system handles, for jobs the classic layers cannot carry.',
          'Every instant tool on this site is built from exactly this stack: Canvas for the image shelves, WebAssembly for the heavy engines, workers where a job needs breathing room. The claim is checkable, too. The work either shows up as your browser using your CPU, or it never happened.',
        ],
      },
      {
        heading: 'A photo, end to end',
        quote: 'An empty request list is the architecture in one glance.',
        paragraphs: [
          'Take the commonest job there is: a 10 MB photo that has to fit in an email. In [Image Toolkit](/image) you drop the file, pick compress, aim at a target size. The browser reads the photo off your disk, decodes it into pixels, and re-encodes it with the browser\u2019s own encoder at the quality you chose. A live preview re-renders the first image on every tweak, so the result you see is the file you save. Press download and a smaller photo lands in your folder.',
          'Count the network\u2019s involvement: the page itself, already loaded. No upload leg, no queue leg, no result leg. The time it takes is your disk\u2019s read speed plus your CPU\u2019s encode speed, which on an ordinary laptop is a blink, and a whole batch follows the identical local path. Open the network inspector while it works and the request list stays empty. That empty list is the architecture in one glance, and the privacy ledger for the job is one line: nothing left the device, so there is nothing to delete or request.',
        ],
      },
      {
        heading: 'The privacy story falls out of the architecture',
        paragraphs: [
          'When a file never leaves your device, there is no copy to leak, no retention policy to read, no deletion request to file. The privacy promise on this site is short because it can be: on-device instant tools physically cannot send your data to me. The exceptions (the [AI gateway tools](/themes/ai) that send your text once, the [link previewer](/og-preview)\u2019s one server-side fetch, the background remover\u2019s one-time model download, the [speed test](/speed-test)\u2019s Cloudflare probes) are marked in the interface, in plain sentences.',
          'The [AI background remover](/bg-remove) fetches a one-time model, about 80 MB, from the vendor CDN. Your image never uploads; the model downloads, and the tool says so before you run it. The [speed test](/speed-test) talks to Cloudflare\u2019s public measurement endpoints, because measuring throughput without moving bytes is not a thing.',
        ],
      },
      {
        heading: 'The exceptions, mapped as three lanes',
        paragraphs: [
          'Local-first is the default lane, and two exceptions exist by design. Lane one is the instant tools: the work stays on your device, end to end. Lane two is tools with one stated server stop: the [AI gateway tools](/themes/ai) that send your chosen text once for an answer, [Open Graph Preview](/og-preview)\u2019s single server-side fetch, [Speed Test](/speed-test)\u2019s measurement probes. Each one is named on its page. Lane three is the [live rooms](/themes/live), where two devices are the point.',
          'The map matters because it lets you decide per job rather than per site. A password generated in lane one has no server story at all. A document summarized in lane two has a story you can read before you press the button. A file moved through lane three has a route you can watch. I wrote the map out in full, from the content\u2019s point of view, in [Where your content goes](/blog/where-your-content-goes).',
          'Lane three exists because some jobs genuinely need a second device: sending a file from your phone to your laptop, sharing a screen, making a call. That is what the [live rooms](/themes/live) are for. [Share](/share) moves the files, [Screen Share](/screen) shows the screen, [Call](/call) carries the conversation. They run peer-to-peer where the network allows, with a relay only for signaling and as a fallback pipe. The relay holds room state so two strangers can find each other, and it expires everything after 24 hours. Your content rides between the devices, and never into a database.',
        ],
      },
      {
        heading: 'What does local-first cost?',
        paragraphs: [
          'Local-first means the heavy lifting depends on your hardware, and browser capabilities differ. A five-year-old phone will feel the [upscaler](/upscaler). Some jobs, real video encoding among them, run inside WebAssembly and take the time they take. That trade is deliberate: a tool that is slower on old hardware but cannot leak your files beats a fast one that uploads everything. Every page in [the catalog](/themes) states what runs where, so you can decide with the facts. The deeper version of this story, how a tab came to run a database, a video encoder and an OCR engine, is in [Your browser is a real computer](/blog/your-browser-is-a-real-computer).',
        ],
      },
    ],
  },
  {
    slug: 'what-a-website-can-see-about-you',
    title: 'What a website can actually see about you',
    description:
      'The quiet dossier your browser hands every site: what flows before you click anything, what waits for a permission prompt, and how to check your own exposure in two minutes.',
    date: '2026-12-12',
    readingMinutes: 7,
    intro:
      'How much does a website learn about you before you click a single thing? More than most people guess and less than the scary articles claim, and the whole truth is checkable. Every page you open asks your browser a handful of quiet questions, and the browser answers before you have finished reading the headline: how big is the screen, which language you prefer, what time zone you are in. Browsers answer so pages can adapt to phones, serve the right translation and pick playable video quality; nothing sneaky lives in the answers. What matters is knowing which facts leave your device by default, which wait behind a permission prompt, and which never move at all. You can check all three categories yourself in [Camera & Mic Test](/device-test), which reads the same facts in the open and sends nothing anywhere.',
    sections: [
      {
        heading: 'Nobody asks permission for these',
        quote: 'No single answer gives you away; the combination does.',
        paragraphs: [
          'Your browser hands every site a small file of facts the moment the page loads: the screen resolution and the window size inside it, the pixel ratio, your preferred languages, your time zone, and the user agent, the long string describing your browser and operating system. Alongside those travel hardware hints: CPU core count, a rough memory class, whether the screen is touch-enabled, and whether you are online at all. [Camera & Mic Test](/device-test) lists every one of these on a single info card you can copy, precisely the facts every other page receives without asking you first.',
          'Each fact has an honest job. Screen size drives responsive layouts, language picks which translation a page serves you, and the time zone is how a calendar shows your local noon instead of UTC. The hardware hints let a video site pick a resolution your device can actually play. A friend of mine once spent an evening convinced his calendar app was broken because every meeting reminded him an hour early; the app was fine, his laptop simply disagreed with his phone about the time zone. One boring fact, quietly wrong, and everything downstream looks haunted. The catch with the dossier runs the same direction: a screen size, a language pair and a time zone together describe a person far more precisely than any of them alone.',
        ],
      },
      {
        heading: 'Passive reads and active asks',
        paragraphs: [
          'Draw the line by who initiates and the whole thing becomes legible. Passive facts are read the moment the page loads, with no prompt: the screen, the window, the pixel ratio, the languages, the time zone, the user agent, the hardware hints, the online state. Active signals wait for a trigger: a permission prompt, a file picker, a form, a button that starts a camera stream. The passive set arrives whether or not you do anything; the active set exists only because you said yes.',
          'The line matters because consent lives on the active side, and the passive side is where surprises hide. Pages also read behavior while you are on them: where the pointer moves, how far you scroll, what you type into their search box. That is ordinary page mechanics, and it is reading all the same, worth naming as such. A page you can trust makes the active asks narrow and visible, and names the passive reads it cannot avoid rather than pretending they do not happen.',
        ],
      },
      {
        heading: 'The parts that knock first',
        paragraphs: [
          'The genuinely personal sensors are gated. [Camera & Mic Test](/device-test) requests your camera and microphone only when you start a test, reports what the track actually delivers, and if you have denied a permission it explains how to unblock it instead of failing silently. Location, notifications and the other sensitive APIs work the same way: the page asks, the browser relays the question, and your answer is the only key. The padlock or permissions icon in your address bar shows what you have granted the site and lets you revoke it.',
          'Observability matters as much as the prompt. Close a panel in [the test](/device-test) and the stream stops and the hardware light goes out. There is no recording code on that page, no MediaRecorder anywhere, and the page states this in plain sentences rather than asking for your trust. That is the shape of a healthy permission: narrow, visible, and yours to end.',
        ],
      },
      {
        heading: 'Three rooms with no door',
        paragraphs: [
          'Files are the first: a site receives a document only when you pick it and hand it to the page, and the browser hands over that one file, never the folder around it, never your drive.',
          'Other tabs are the second. Every site is walled off from every other by the same-origin rule. The [HTML/CSS/JS playground](/html-css-playground) on this site demonstrates the wall: its preview runs in a sandboxed iframe with no same-origin access in either direction, the same boundary every site you visit lives behind.',
          'Browsing history is the third. A page sees the address you arrived from at most, and nothing else, unless an extension in your browser reads it for them, which is the one case where software with deep access ends up on your device because you put it there.',
        ],
      },
      {
        heading: 'The mirror page',
        paragraphs: [
          '[Screen Info](/screen-info) is this site reading its own questions out loud. The whole dossier sits on one page: screen and viewport in CSS pixels, the device pixel ratio and the physical pixel size behind them, color depth, orientation, platform, language, time zone, online state, CPU core count and device memory where the browser exposes them, all shown as plain values that follow your device live. Resize, rotate or zoom and the numbers move with you. One button copies the whole report for the support ticket that needs it.',
          'The privacy half is the same architecture as everything here: nothing stored, nothing sent, no localStorage key, and closing the tab erases the visit. The page reads the same facts every other page receives silently; here they are read in the open, and the network inspector watching it stay silent is the demonstration. For the sensors behind prompts, [Camera & Mic Test](/device-test) is the companion.',
        ],
      },
      {
        heading: 'What a VPN changes, and what it cannot',
        paragraphs: [
          'A VPN routes your traffic through somebody else\u2019s server, so sites see that server\u2019s network address instead of yours, and the network you are on sees an encrypted tunnel instead of your destinations. None of the dossier changes. Your screen size, languages, time zone, hardware hints and user agent read exactly as before, because they come from your device, and the VPN never moved your device. Mask the network address and the browser-level facts become the sharpest identification a site has left. That is honest to know and not alarming, and it is exactly what the info card lists rather than guesses at.',
        ],
      },
      {
        heading: 'A short checklist, no policy document required',
        list: [
          'Grant permissions per site and per purpose. Start a camera or microphone test when you need one, press Stop when you are done, and the hardware light goes out.',
          'Review what you have allowed with the padlock or permissions icon in the address bar, and revoke anything you do not remember granting.',
          'Treat extensions the way you treat permissions: install rarely, and only when the access asked for makes sense for what the extension does.',
          'When a tool promises to handle your files, look for where the work happens, in the tab or after an upload. The tools here state which; [the privacy shelf](/themes/security) collects the ones about your data.',
          'Judge a page by how narrow and visible its active asks are.',
          'Remember that the combination is the identifier. Each fact is boring alone; the set narrows you down. You cannot empty the dossier and you do not need to. Know it exists, and prefer pages that read it in the open.',
          'Verify instead of trusting. The network inspector on any page that claims privacy shows the truth faster than any policy document.',
        ],
        listStyle: 'plain',
        paragraphs: [
          'Most of what a page sees automatically is boring, and the parts that are not are behind prompts you control. Knowing the edges turns a vague worry into a short checklist: what flows by default, what waits for your yes, what never moves at all. [Camera & Mic Test](/device-test) exists so you can walk that checklist without taking anyone\u2019s word for it, mine included.',
        ],
      },
    ],
  },
  {
    slug: 'your-browser-is-a-real-computer',
    title: 'Your browser is a real computer',
    description:
      'SQLite in a tab, ffmpeg encoding video on your CPU, OCR models that download once: what WebAssembly lets a plain browser tab do, and where the honest limits sit.',
    date: '2026-12-11',
    readingMinutes: 6,
    intro:
      'I underestimated the browser for years, and I paid for it in uploads. Whenever a job got heavy, converting a video, running a database query, reading text out of a scan, I did what the whole web did: pick the file, upload it, wait for somebody else\u2019s machine. That habit is out of date. WebAssembly lets a tab execute real compiled engines, and on this site that means a genuine SQLite database, full video encoding and OCR in twelve languages run on your device. The rest of this post is how the browser earned that, where the honest limits sit, and why the same architecture keeps the tools free.',
    sections: [
      {
        heading: 'Why everything used to mean an upload',
        paragraphs: [
          'The pattern is everywhere: you pick a file, it uploads, a queue holds it, a server processes it, the result downloads, provided the file is under the size cap and you accept a copy of your data in someone else\u2019s storage. For anything large or private the trade is bad twice over. You wait on the upload, and you trust storage practices you cannot inspect.',
          'The pattern existed for a technical reason: JavaScript alone was too slow for video encoding, databases or recognition models, so the computation lived on the far side of the network. The upload was the workaround, and the workaround outlived the reason.',
        ],
      },
      {
        heading: 'How the tab grew up',
        paragraphs: [
          'A browser tab is a stack of layers. Documents and styles first, then scripting, then pixels: the Canvas, which decodes, draws and re-encodes an image pixel by pixel. Then files: a page receives exactly the file you pick, at your disk\u2019s speed. Then compiled speed: WebAssembly, a binary instruction format browsers execute at close to compiled pace, which is how engines written in other languages load into a page. Workers run heavy loops beside the page instead of freezing it, and deeper doors sit behind those: GPU access, hardware media pipelines, file-system handles.',
          'Each layer is a standard the whole web shares, so there is no trick that expires and no facility a vendor rents you. A tool written against Canvas and WebAssembly works the same in a browser released long after; the layer is the contract.',
        ],
      },
      {
        heading: 'Real engines, running in the tab',
        paragraphs: [
          'The evidence is concrete, and each tool on this site names its engine: ffmpeg compiled to WebAssembly drives the video work, sql.js drives the [SQL Playground](/sql-playground), Tesseract reads the text in [OCR Studio](/ocr-studio), and an image-segmentation model powers the [AI background cutout](/bg-remove). Every one of them executes on your CPU, inside the tab, after a one-time download of the engine itself. Your files never join them.',
          '[SQL Playground](/sql-playground) is the cleanest demonstration: actual SQLite, the sql.js build compiled to WebAssembly, loaded once from a CDN, with real transactions where a mid-script failure rolls back and names the exact line. Queries run on Ctrl/Cmd+Enter against a one-click sample dataset, results land in a grid you can export as CSV, and existing .sqlite or .db files open straight in.',
          'The database is memory-only, and the page says so: close the tab and everything is gone. The Download .sqlite button exports the live database as a standard file any other SQLite tool opens, a real artifact on your disk, and no residue on anybody else\u2019s.',
        ],
      },
      {
        heading: 'Video, text and code in the same tab',
        paragraphs: [
          'The same pattern carries the heavy media. [Video Studio](/video-studio) runs a self-hosted ffmpeg engine, about 32 MB, fetched once and cached, and it compresses and trims on your CPU: quality presets or a custom CRF, resolution and frame-rate control, a fast keyframe cut or a frame-exact re-encode, standard MP4 (H.264 + AAC) output that plays anywhere. The file never uploads, and the progress bar reflects honest on-device timing. I watched that progress bar once with the wifi switched off entirely, and that was the moment the architecture clicked for me: the fan spun up, the network stayed dead, and the file got smaller anyway.',
          '[OCR Studio](/ocr-studio) reads text from images and scanned PDFs with Tesseract compiled to WebAssembly, twelve combinable languages, each model a one-time cached download. Languages combine, so a mixed-language page reads in one pass: drop a photographed page, a receipt or a form, into [OCR Studio](/ocr-studio), pick your languages, and the first run fetches a language model once, roughly 10 to 15 MB, caching it so that every run after that touches nothing but your disk and CPU. The network ledger for a scan is one model download, stated before it happens, and on the second run the inspector\u2019s request list stays empty while the text appears. [Background Remover](/bg-remove) runs an image-segmentation model from its vendor\u2019s CDN the same way, and every cutout after that is computed locally.',
          'The lightest example is the most universal: the [HTML/CSS/JS playground](/html-css-playground) renders your markup in a sandboxed iframe with no same-origin access in either direction, catches your script\u2019s logs through a console bridge, and runs on demand with Ctrl/Cmd+Enter. The code executes in your browser and stays there, the same principle in miniature.',
        ],
      },
      {
        heading: 'Where it falls short',
        list: [
          'First use costs a download: the SQLite engine, the ~32 MB ffmpeg build and each OCR language model arrive once before any work happens.',
          'The work runs on your hardware: encoding a long video takes the time your CPU takes. You get live progress instead of a queue, but the seconds are real.',
          'Memory is the ceiling: the SQLite database lives in tab memory by design, and very large files can meet the browser\u2019s limits.',
          'Accuracy has edges: OCR reads a straight, bright, high-contrast page far better than a skewed low-contrast scan.',
        ],
        paragraphs: [
          'The hardware honesty cuts both ways: the work runs on your silicon, so your device sets the ceiling. RAM bounds the files a tab can hold, a long encode costs battery and heat like any native job, and a five-year-old phone feels what a desktop shrugs off. Close the tab and the job ends mid-flight; the work is yours, interruptions included.',
          'What stays on the far side: jobs that read another origin, since a browser cannot fetch a foreign page from a tab, which is why [Open Graph Preview](/og-preview) makes its one stated server stop; jobs that must run around the clock with no tab open; and jobs that need specialized hardware your device does not carry. Everything else here is a question of RAM, CPU and patience.',
          'None of these limits is hidden. A tool that lies about its limits is not usable at all. Each page states what downloads on first use, what runs where, and what will not work: the same honesty that makes the on-device claims worth believing.',
        ],
      },
      {
        heading: 'What to try first',
        paragraphs: [
          'Three minutes are enough to feel the shift. Load the sample dataset in [SQL Playground](/sql-playground) and run its demo join. Open a large video in [Video Studio](/video-studio), start a compress, and watch progress move while your network stays idle. Open a screenshot in [OCR Studio](/ocr-studio), pick a language, and copy the text out. Every one of those jobs began with an upload under the old pattern; in a tab, none does.',
        ],
      },
      {
        heading: 'The economics underneath',
        paragraphs: [
          'When files never upload, there is nothing to store, no bandwidth bill for your data, no retention policy to staff or audit. The expensive part of the old pattern was holding everyone\u2019s files, more than the computing ever was. Remove that, and a tool site\u2019s costs shrink to serving pages, which is why these tools can be free with no account and no file-size gate. Your browser does the work, and the architecture is the price tag.',
        ],
      },
    ],
  },
  {
    slug: 'where-your-content-goes',
    title: 'Where your content goes: the honest map',
    description:
      'Every tool on this site fits one of three lanes: runs on your device, one stated server stop, or a live room. This is the map, written so you can audit any page against it yourself.',
    date: '2026-12-03',
    readingMinutes: 5,
    intro:
      'Most tool sites answer "where does my file go?" with a badge that says "SECURE". I would rather give you the map. Everything on this site fits one of three lanes, every tool page states its lane in plain sentences, and this post is the map in one place, so you can verify any page against it, network inspector open, any time you want.',
    sections: [
      {
        heading: 'Lane one: your device, end to end',
        paragraphs: [
          'Count the catalog sometime: 204 instant tools, all but the AI few, and every one of them keeps the work on the machine you are sitting at. Files are opened by your browser at your disk\u2019s speed, processed by your CPU, and handed back as downloads: the [image shelf](/themes/images), [video shelf](/themes/video), [audio shelf](/themes/audio), [PDF shelf](/themes/pdf), [security shelf](/themes/security) and the rest. There is no upload code to audit because there is no upload. The strongest privacy claim a page can make is the kind you can verify by watching the network tab stay silent. The architecture that makes lane one possible is the subject of [Why every tool runs on your device](/blog/why-every-tool-runs-on-your-device); here I stay on the map itself.',
        ],
      },
      {
        heading: 'Lane two: the one stated stop',
        paragraphs: [
          'Eleven tools in the catalog have a model in the loop. Ten of them make a single trip to the AI gateway: the text you choose travels there for the answer, and nothing is stored. They are listed on [the AI shelf](/themes/ai) and each page says so in its privacy card: [AI Document Summarizer](/doc-summarizer), [Chat with PDF](/chat-with-pdf) (answers strictly from your document rather than the internet), [AI Email Assistant](/email-assistant), [AI Meeting Notes Generator](/meeting-notes), [AI Translator](/ai-translator), [Grammar & Paraphrasing Studio](/grammar-studio), [AI Flashcard Generator](/flashcards), [Quiz Generator](/quiz-generator), [Math Solver](/math-solver), [Alt Text Generator](/alt-text) and [TTS File Export](/tts-export). The eleventh, [Background Remover](/bg-remove), runs its model entirely on your device after a one-time download, which is why it stays in the zero-upload count.',
        ],
      },
      {
        heading: 'What does the stop promise?',
        quote: 'If a request ever grows a side trip the map does not describe, the map is wrong, and the map is mine to fix.',
        paragraphs: [
          'Lane two earns its place on the map only because the stop is contractually narrow, so here is the whole contract. What travels: the text you choose, a paragraph to translate, a document\u2019s text to summarize, a question about a PDF you opened, and nothing alongside it. When: once, when you press the button. What comes back: the answer, in one trip. What is kept: nothing. [Chat with PDF](/chat-with-pdf) adds its own clause: answers come strictly from your document, with no trip to the internet.',
          'The best question a reader has sent me was about this lane: does anything besides the words I type make the trip when I chat with a PDF? Nothing alongside them, per the contract above, and [Chat with PDF](/chat-with-pdf)\u2019s own clause narrows the sources further. The stop is also named where you can see it before you use it: each tool\u2019s privacy card states the arrangement in plain sentences, and [the AI shelf](/themes/ai) collects the lane-two tools so they are findable as a group. That is the whole deal. A lane-two tool is a lane-one tool plus one readable, auditable request, and if a request ever grows a side trip the map does not describe, the map is wrong and the map is mine to fix.',
        ],
      },
      {
        heading: 'The named exceptions that are not AI',
        paragraphs: [
          'Two tools touch the network for reasons no model explains. [Open Graph Preview](/og-preview) fetches a page\u2019s social card server-side, because browsers cannot read other origins\u2019 pages; the URL you paste makes one stated stop. [Speed Test](/speed-test) talks to Cloudflare\u2019s public measurement endpoints, because you cannot measure throughput without moving any bytes. Both say so on their pages, and neither stores your data.',
        ],
      },
      {
        heading: 'Lane three: the live rooms',
        paragraphs: [
          'The [Share & Meet](/themes/live) shelf is the exception lane by design. Connecting two devices needs a way for them to find each other, so a relay holds each room while it runs: the code, the participants, the shared content. It deletes all of that when the room ends, and rooms expire after 24 hours. Traffic rides peer-to-peer between the devices wherever the network allows, with the relay as signaling and fallback. Nothing is kept afterwards, and that is checkable the same way: open the inspector mid-room and watch what persists.',
        ],
      },
      {
        heading: 'Three files, three itineraries',
        paragraphs: [
          'The map reads differently depending on what you are moving, so follow three files through it. A photo dropped into a lane-one tool exists in exactly two places, your disk and the tab\u2019s memory, and the result lands back on your disk; the network never carries a byte of it. The same photo in [Background Remover](/bg-remove) stays lane one even though a model is involved: the model travels to you, once, and the image stays put. A paragraph run through a lane-two translator makes one trip, named and readable, and comes back with an answer; nothing accumulates behind it.',
          'A video sent from your phone to your laptop in a live room takes the third road. It rides the peer-to-peer path between the two devices, and the relay holds only the room state, the code, the participants, the shared content, until the room ends or the 24-hour expiry deletes it, whichever comes first. Same file, three lanes, three different itineraries, and each one is short enough to check against the network tab yourself.',
        ],
      },
      {
        heading: 'How to audit any page here',
        list: [
          'Open the browser\u2019s developer tools and switch to the Network tab before you touch the tool.',
          'Clear the request list so the page\u2019s own loading traffic is out of the way, then run the tool on a file you care about.',
          'Lane one: the list stays empty, with no file, no hash of the file, nothing at all.',
          'Lane two: exactly one request appears, at the moment you press the button, carrying the text you chose.',
          'Lane three: the socket traffic is the room doing its work, live, and it stops when the room does.',
        ],
        listStyle: 'plain',
        paragraphs: [
          'That is the whole audit, and it takes a minute. If any page ever sends something its lane does not describe, that is a bug I want to hear about: [the contact page](/contact) reaches me directly, and [the full privacy policy](/privacy) is one short page on purpose.',
        ],
      },
    ],
  },
  {
    slug: 'install-it-keep-it-offline',
    title: 'Install this site as an app and keep it offline',
    description:
      'The PWA install in one trip: what a manifest and a service worker do, what keeps working with the network off, and the honest edges, which airplane mode will check for you.',
    date: '2026-12-04',
    readingMinutes: 6,
    intro:
      'The mistake I remember best on this site is mine. I opened a tool I had never visited before, on the metro, with the network gone, and the page came back as an error, because that page had never cached itself and I knew exactly why. Everything else opened fine. Every page on this site is installable: your browser\u2019s menu has an "Install app" or "Add to Home Screen" option, and after that ShareOnWeb opens from your home screen or app grid like anything else you keep there, its own window, no URL bar, no tab clutter. What surprises people most is what still works with the network off.',
    sections: [
      {
        heading: 'The whole trick is two files',
        paragraphs: [
          'The manifest is a small file the site serves that describes the app: its name, its icons, the colors around it, and the fact that it wants its own window. The service worker is a script the browser keeps hold of even when the site is closed, and it stands between the page and the network, answering requests from a cache it keeps on your device. Install is the browser agreeing to treat the two as an app: an icon on your home screen or app grid, its own window with no URL bar, opened straight from the browser\u2019s own "Install app" or "Add to Home Screen" menu, with nothing to fetch from anywhere else.',
          'The division of labor is clean: the manifest makes it feel like an app, and the service worker makes it work offline. Everything else in this post, the precaching, the first-open caching, the offline coverage, is the service worker deciding, request by request, whether the answer comes from the network or from the cache it holds.',
        ],
      },
      {
        heading: 'The offline set builds itself',
        paragraphs: [
          'The service worker precaches the app shell and the ten tool pages people reach for most, and every other tool page caches itself the first time you open it, so it opens offline from then on. That is the whole scheme, and it is deliberately simple: the pages you actually use become the offline set, automatically, with no "download for offline" dialog to babysit.',
          'The shell is the home page, the offline page and the assets they need, enough to draw the site with the connection dead. The ten precached tool pages are the daily-carry set, stored during install one page at a time, so a flaky network degrades into fewer cached tools instead of failing the whole install: [QR Studio](/qr), [Calculator Studio](/calculator), [Password Generator](/password), [Notepad](/notepad), the [Share](/share) landing page, [Camera](/camera), [Screen Share](/screen), [Call](/call), [Percentage Studio](/percentage) and [Markdown Studio](/markdown). Every other tool page caches itself on the first open, together with the static assets its page references, so the offline set grows into exactly the set you actually use.',
          'The cache is also maintained. When the worker\u2019s storage scheme changes, its activation deletes every older cache, so the offline set never rots. One cache is deliberately exempt: the share inbox that holds files your operating system hands over, because files waiting in it belong to you.',
        ],
      },
      {
        heading: 'The tools that ignore the bars',
        paragraphs: [
          'The offline set is the tools whose work was never network-shaped: [Image Toolkit](/image), [JSON Formatter](/json), [Password Generator](/password), [Hash & Verify](/hash), [Unit Converter](/convert-units), [Char Counter](/char-counter) and the rest of the on-device catalog keep computing with the connection dead. The job was always going to run on your CPU anyway.',
          'The honest edges live in one place. A page you have never opened has not cached itself yet, so a brand-new tool needs the network once; the metro mistake at the top of this post was exactly that edge. Starting a session in a live room needs the network even though the [Share](/share) page itself is precached, because connecting two devices is the job, and the job is network. The AI tools need the gateway by design, [Speed Test](/speed-test) needs something to measure against, and [Open Graph Preview](/og-preview) needs the page whose card you are fetching. Everything else, the [image shelf](/themes/images), the [PDF shelf](/themes/pdf), the [security shelf](/themes/security), the whole instant range, keeps computing with the bars gone.',
        ],
      },
      {
        heading: 'A door a plain tab cannot knock on',
        paragraphs: [
          'Once the app is installed, your phone or desktop can share a file to ShareOnWeb from other apps, the OS share sheet being the door a plain tab cannot knock on. The operating system hands the file over, and it waits in a small inbox until the [Share](/share) tab claims it. The slots are deleted the moment they are read, so the inbox holds nothing after you have collected it, and it survives cache cleanups for the same reason: files waiting there belong to you.',
          'That is the plumbing behind the two-tap move: share a photo from the gallery, land in the tool, work on it. It exists only because the app is installed. It is the kind of integration that makes the installed app feel like something your device actually knows about, rather than a bookmark with ambitions.',
        ],
      },
      {
        heading: 'Own window, deeper hooks',
        paragraphs: [
          'The installed app gets its own window, which matters for the jobs where the site is a workspace rather than a reference: [Notepad](/notepad) beside your notes, [Spreadsheet Studio](/spreadsheet) beside your data, [Timer Studio](/timer) fullscreen during a pomodoro. It also gets deeper OS hooks where the browser allows. File handoffs can open a tool directly when a file type matches, the kind of integration a tab cannot ask for.',
        ],
      },
      {
        heading: 'Where offline earns its keep',
        paragraphs: [
          'You are on a flight with a folder of photos to shrink before you land: [Image Toolkit](/image) compresses the whole batch at cruising altitude, because the encode was always local. You are in an exam-week library where the wifi dies every time a thousand students open their laptops at once: [Notepad](/notepad), [Calculator Studio](/calculator), [Percentage Studio](/percentage) and [Unit Converter](/convert-units) do not care, and that is exactly the week I built them for; the exam-week workflow has its own post in [Built for exam week](/blog/built-for-exam-week). You are traveling on metered data: the tools you have already opened cost zero bytes to reopen, and the only toll a local catalog ever charges is the first visit.',
          'The pattern underneath the scenarios: offline stops being a feature you think about and becomes a property you stop noticing. A tool that opens is a tool you use. The ones that need the network say so, and the rest are simply there, like everything else you keep on your device.',
        ],
      },
      {
        heading: 'The two-minute check',
        paragraphs: [
          'Install it, use [the tools you actually use](/themes) for a few days, then switch on airplane mode and open the ones you have already visited. If a page you have used will not open without the network, your browser clearly can serve cached pages, so that is a bug in my offline plan; the same inspector that proves the privacy claims, the one [Where your content goes](/blog/where-your-content-goes) walks through, will show you the cache that should have served it.',
          'As for my tunnel: one minute at home with the network on, opening the page I had skipped, and the problem has not come back. The offline set maintains itself the same way it grew, one visit at a time. Two minutes and one toggle are enough to check the whole story on your device.',
        ],
      },
    ],
  },
]
