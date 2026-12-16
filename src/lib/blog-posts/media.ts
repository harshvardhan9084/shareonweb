// Media shelf posts: PDF, images, video and audio — the four tours of the
// local-processing shelves. Fragments import the shared interfaces; blog.ts
// assembles the sorted POSTS array.
import type { BlogPost } from '../blog-types'

export const mediaPosts: BlogPost[] = [
  {
    slug: 'every-pdf-job-in-one-tab',
    title: 'Every PDF job I could keep in one tab',
    description:
      'Merge, split, compress, sign, extract, convert — the whole PDF family runs on your own CPU, and every tool names its engine and its limits.',
    date: '2026-11-25',
    readingMinutes: 5,
    intro:
      'The PDF is where "just upload it to a converter site" hurts most, because the files that matter most are PDFs: contracts, payslips, ID scans, medical reports. I was not willing to hand those to a random site\u2019s storage, so the PDF shelf here keeps the entire job in the tab — [every tool in it](/themes/pdf) runs on your own CPU and hands the result back as a download. This post walks the shelf the way I use it, and it starts a step earlier than any tool: with what a PDF actually is, because knowing the shape of the file is what makes every job on this shelf feel small.',
    sections: [
      {
        heading: 'What a PDF actually is',
        paragraphs: [
          'A PDF is a small filing cabinet. Open one in a viewer that shows the internals and you will find numbered objects — a page object here, a font object there, an image object, a content stream — each referring to the others by number. A page is mostly a script: draw this rectangle, put this glyph from that embedded font at these coordinates, paint this image over there. The fonts usually ride inside the file itself, which is the whole reason a contract looks the same on my laptop, your phone and a print shop\u2019s press: the document carries its own typography instead of borrowing yours.',
          'Every tool on the shelf is surgery on that cabinet. Merging is copying page objects and their dependencies into a new file. Splitting is the same copy with fewer pages. Compression re-encodes the heavy parts — the images. Page numbers and metadata are small objects added at the top level. None of these jobs needs a server; they need a CPU and a few seconds. That is why the shelf can live entirely in your tab, and why I wrote the longer argument in [Why every tool runs on your device](/blog/why-every-tool-runs-on-your-device) rather than leaving it as a slogan.',
        ],
      },
      {
        heading: 'Structure: merge, organize, split',
        paragraphs: [
          '[PDF Toolkit](/pdf) is the anchor. It merges documents, reorganizes pages, rotates and splits, and it shows a visible page for every move — you are never dropping pages into a black box and hoping. When a form wants exactly pages 3, 7 and 12, you drag the real thumbnails until the preview matches the order you want, then export. Encrypted files are detected and explained rather than silently mangled, and splitting is precise: extract a range like 1-3, 7 or cut the file every N pages and take the parts as one ZIP.',
        ],
      },
      {
        heading: 'Size: compress honestly',
        paragraphs: [
          '[PDF Compressor](/compress-pdf) shrinks files by rasterizing pages at your chosen scale and JPEG quality and rebuilding the file with pdf-lib — and it gives an honest before/after verdict either way. That verdict is the part I insist on: a compressor that always says "saved 60%" is lying to someone. Some PDFs are already text-tight and will not shrink; a vector-heavy file can even come out larger, and the result card names that outcome and recommends keeping the original. The trade is stated before you run it: rasterized pages are images, so text stops being selectable and searchable — the print dimensions stay, only the pixel density changes.',
        ],
      },
      {
        heading: 'The small stamps: page numbers and metadata',
        paragraphs: [
          'Two jobs live in the file\u2019s quiet corners, and each got its own page. [Page Numbers](/pdf-page-numbers) stamps numbering onto every page with pdf-lib — four formats (plain 1, – 1 –, Page 1 of N, 1/N), six positions on a top-or-bottom, left-center-right grid, a start count, an option to skip the cover and a cap that stamps only the first N pages — and the preview is your own first page with the exact stamp position overlaid, so every choice is checkable before export. [PDF Metadata](/pdf-metadata) opens the document-info dictionary the honest way: title, author, subject, keywords, creator, producer and the two dates — all eight fields shown and editable, with a Blank-all switch that empties everything at once for a clean copy. It is the tool for the moment a PDF still names its old author and you would rather it did not.',
        ],
      },
      {
        heading: 'Conversions, both directions',
        paragraphs: [
          '[PDF to Image Studio](/pdf-to-image) renders every page to PNG or JPG at 1×, 2× or 3× scale — pdf.js does the rendering locally — with each page previewed and a ZIP for the whole set. [Images to PDF](/images-to-pdf) goes the other way: photos and scans become one ordered PDF, A4 or Letter, margins included, and phone photos arrive straight-side-up because EXIF rotation is applied before embedding. And [PDF Text Extractor](/pdf-text) pulls every word out per page, copyable and downloadable as .txt — the job you otherwise install a desktop app for.',
        ],
      },
      {
        heading: 'Reading and signing',
        paragraphs: [
          '[PDF Viewer](/pdf-view) handles the "what does this actually say" moment: page navigation, zoom, rotation and full-document search that lists matching pages with hit counts, with the document staying on your device the whole time. Password-protected files are refused honestly, with the reason. For the sign-it-back step, [Signature Studio](/signature) draws or types a signature and exports a trimmed transparent PNG sized for documents — drawn in the tab, uploaded nowhere.',
        ],
      },
      {
        heading: 'A worked example: the scanned pile',
        paragraphs: [
          'Say you have a signed contract on your desk — ten pages of paper — and someone needs it as one clean file by afternoon. I would run it like this. [Document Scanner](/document-scanner) first: capture the pages with the camera, let it straighten the corners, take the PDF it builds from the photos. If the pages arrive as loose images instead, [Images to PDF](/images-to-pdf) orders them into one file, A4, margins chosen, rotation already corrected. Then [Page Numbers](/pdf-page-numbers) stamps "Page 1 of 10" bottom-center on a live preview. [PDF Metadata](/pdf-metadata) sets the title to the contract\u2019s name and the author to whoever signs it, so the file describes itself instead of carrying camera defaults. [PDF Compressor](/compress-pdf) shrinks the photo-heavy pages, reading the verdict either way. Last, [PDF Viewer](/pdf-view) opens the result to confirm every page is there, upright and legible. Ten minutes end to end, and the only network traffic in the whole job was loading this site. The same route handles odd-shaped paper: [Business Card Scanner](/business-card) empties a photographed card into an editable form with a vCard 3.0 out.',
        ],
      },
      {
        heading: 'The honest cap, and what browser PDF work cannot do',
        paragraphs: [
          'The toolkit refuses files over 100 MB — stated on the page, not discovered by a hang — and the compressor caps a run at 100 pages. Anything under the cap is a local job: the work runs at your disk\u2019s speed, on your CPU, and the bytes never make a round trip. The honest boundaries are worth naming too. The text extractor detects a scanned, image-only PDF and says so plainly instead of pretending — when the words live in pictures, [OCR Studio](/ocr-studio) reads them with Tesseract running locally in twelve languages, which is real recognition, though no tool on this shelf will invent document structure the page does not have. Rasterized compression makes text unsearchable. A password-protected file stops the viewer at the door. That is the trade I chose for the whole [PDF shelf](/themes/pdf): every capability stated, every limit on the page — and the [viewers shelf](/themes/viewers) next to it covers the files you only need to read.',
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
    readingMinutes: 6,
    intro:
      'One photo is never the job. The real job is the pile: forty photos from a trip that all need to be smaller, two hundred product shots that all need to be square, a semester of screenshots that all need to become JPEG. Upload-every-photo-to-a-site was never acceptable for that — it is slow twice over and it multiplies the copies of your most personal files. Everything on the [images shelf](/themes/images) runs locally, and the batch pair is built for exactly this shape of work.',
    sections: [
      {
        heading: 'The single-file edits come first',
        paragraphs: [
          '[Image Toolkit](/image) is the everyday editor: compress with a target size in KB (the tool binary-searches quality until it lands on it), convert, resize, crop with a draggable box, rotate finely, flip, pixelate, turn black & white — in a batch, locally, instantly. A live preview re-renders the first image with your current settings on every tweak, so the result you see is the file you save, and the compare view shows the real byte saving beside it. When the pile is really one photo that needs six things done to it, this page does all six before the upload bar of a cloud editor would finish its first pass.',
        ],
      },
      {
        heading: 'The formats, without the mythology',
        paragraphs: [
          'Four names carry most of the image web, and their trade-offs are simple enough to state once. JPEG is the workhorse for photographs: lossy, small, supported everywhere — and it has no transparency. PNG is lossless and keeps transparency crisp, which makes it the format for screenshots, logos and flat color — and the reason a PNG of a photo can weigh several times its JPEG. WebP usually beats JPEG on size at similar quality and supports transparency too. AVIF goes smaller still, and browsers decode it happily even where desktop software drags its feet. The honest footnote from the batch tools: when [Batch Convert](/batch-convert) moves a pile to PNG, JPEG or WebP, the per-file table tells the truth about direction — WebP usually shrinks a JPEG, and PNG made from a JPEG usually grows, because lossless pixels cost more than lossy ones.',
        ],
      },
      {
        heading: 'Resizing and recompressing are different jobs',
        paragraphs: [
          'Resizing changes the pixels: fewer pixels, smaller file, and detail that is gone is gone — the right move when a portal wants 1200 pixels wide and your phone produces 4000. Recompressing keeps every pixel and re-encodes harder: the image looks the same at a glance and weighs less — the right move when the dimensions are fine and a size limit is the problem. Doing one when you need the other wastes quality; shrinking a JPEG through two lossy passes is how photos turn into mush. That is why [Image Toolkit](/image) keeps the modes separate and why the compress mode aims at an exact target size in KB instead of a quality guess. The direction matters too: enlarging never adds detail. [Image Upscaler](/upscaler) enlarges 2×, 3× or 4× with stepped resampling — doubling in stages preserves far more than one giant jump — and describes itself honestly as careful resampling and sharpening, not invented detail.',
        ],
      },
      {
        heading: 'The batch pair',
        paragraphs: [
          '[Batch Resize](/batch-resize) brings a whole pile to one size in one local pass — fit, pad, crop or stretch, with honest byte deltas so you see what each file actually saved. [Batch Convert](/batch-convert) moves the pile to PNG, JPEG or WebP in the same way, per-file deltas included, everything handed back as a ZIP. Both take up to 200 images or 50 MB per run, refuse rows over 100 megapixels, show the first result as an original-versus-output proof before you download anything, and let a cancel stop the run between files. Neither tool uploads the folder; the "batch" happens in your tab, at your disk\u2019s speed — a file that fails to decode fails its own row with its reason and the run continues.',
        ],
      },
      {
        heading: 'A worked example: the form that rejected the photo',
        paragraphs: [
          'Here is a job most people have met once: a photo for an application form, rejected at upload — "file exceeds the maximum size". The picture is a phone JPEG, four megabytes, three thousand pixels tall; the form wants under two hundred kilobytes. I open [Image Toolkit](/image), drop the photo, choose compress with a target of 150 KB, and the binary search lands on a quality that fits. If the form also caps dimensions, the resize mode takes it to the stated pixels first, aspect locked, and the compress pass runs on the resized copy. Then the step people forget: a photo like this carries GPS coordinates naming exactly where it was taken, so [EXIF Studio](/exif-studio) reads the file before it goes anywhere, and the clean re-encode drops every metadata block. Upload succeeds, the form is satisfied, and the photo never visited a server to get small.',
        ],
      },
      {
        heading: 'Watermarks and the look-work tools',
        paragraphs: [
          '[Watermark Studio](/watermark) stamps text or a logo onto a batch of photos — position, opacity, rotation and tiling — and downloads the watermarked set as a ZIP, entirely on this device. Photographers and shop owners are the obvious users; the quieter use is identity documents, where a visible watermark across a scan is the point. When the job is style rather than size, the shelf has the niche tools: [Duotone](/duotone) maps a photo onto two colors, [Posterize](/posterize) snaps channels to flat levels for the screenprint look, [Vignette](/vignette) eases the edges into shadow, [Film Grain](/film-grain) adds seeded, reproducible grain, [Auto Crop](/auto-crop) trims a uniform border with an editable rectangle, and [Blur Region](/blur-region) draws rectangles over exactly what must hide — blur, pixelate or black out, region by region. [Image Blend](/image-blend) combines two images with multiply, screen, overlay or difference.',
        ],
      },
      {
        heading: 'The step people skip: metadata',
        paragraphs: [
          'Every phone photo carries what the camera wrote inside it — device, exposure, and often GPS coordinates. [EXIF Studio](/exif-studio) reads it before you share, and [Metadata Cleaner](/meta-scrub) strips every record losslessly on this device — the JPEG scrub is byte surgery that leaves the pixels identical, with every dropped segment listed by name and size, and a proof pass that re-parses the cleaned file to show zero records remain. I treat this as part of resizing, not an extra step: a pile that gets smaller but keeps its location tags is only half finished. The wider picture of what files and requests carry with them is its own post: [What a website can see about you](/blog/what-a-website-can-see-about-you).',
        ],
      },
      {
        heading: 'One AI tool, and the honest limits of the pile',
        paragraphs: [
          '[Background Remover](/bg-remove) is the shelf\u2019s one model-powered tool, and it is the exception that proves the rule: the segmentation model downloads once (about 80 MB, from the vendor\u2019s CDN, stated before you run it) and every cutout after that is computed in your tab — the image itself never uploads. For enlarging, [Image Upscaler](/upscaler) stays fully local with photo smoothing, pixel-art nearest-neighbor or crisp sharpening, and says plainly that a five-year-old phone will feel it. The limits of a local pile are the tab\u2019s memory, printed as numbers: 200 files or 50 MB per batch run, rows over 100 megapixels refused, because every file is held and re-encoded in this tab. A heavy pass through forty large photos is compute, and your hardware decides how long it takes — the same trade every shelf here makes, with the caps where you can read them before the run.',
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
    readingMinutes: 5,
    intro:
      'Video was the last format where "do it in the browser" meant "wait for the upload". The bytes are too big, the queue is too long, and every converter site wants its watermark somewhere on the output. So I did not build a converter — I loaded a real ffmpeg engine into the tab. [Video Studio](/video-studio) fetches an ffmpeg build served by this site (about 32 MB, once, cached) and then every video job on [the video shelf](/themes/video) runs on your own CPU: no upload queue, no watermark, and the one cap that exists — 300 MB per video — is printed on the page instead of discovered by a hang.',
    sections: [
      {
        heading: 'Containers and codecs, in plain language',
        paragraphs: [
          'A video file is two ideas in one box. The container — MP4, MOV, MKV, WebM — is the box: it holds one or more streams, usually a picture stream and a sound stream, with an index saying what belongs to which second. The codec — H.264, HEVC, VP9 for pictures; AAC, Opus for sound — is the language the streams are written in. Players fail for codec reasons far more often than container reasons: the box opens fine, but the player cannot speak the language inside. That is why every re-encoding tool on this shelf exports standard MP4 with H.264 video and AAC audio — the combination that plays essentially everywhere, browsers included — and why the light-touch tools keep your file\u2019s own container when the streams do not need re-speaking.',
        ],
      },
      {
        heading: 'The two jobs most people have',
        paragraphs: [
          'Compress and trim. [Video Studio](/video-studio) does both with real controls: quality presets or a custom CRF, resolution and frame-rate options, and a choice between a fast keyframe cut (instant, cuts on the file\u2019s own keyframes) and a frame-exact re-encode (slower, cuts exactly where you asked). Output is standard MP4 (H.264 + AAC) with faststart for instant playback, and the progress bar reflects honest on-device timing — your CPU working, not a server queue.',
        ],
      },
      {
        heading: 'Why the cheap jobs never needed an upload',
        paragraphs: [
          'The small jobs are decode-remux work, and seeing that explains the speed. Muting a video copies the picture stream bit-for-bit into a fresh container and drops the sound stream — nothing is re-encoded, so [Mute Video](/video-mute) finishes in seconds and the quality is exactly what went in. Stripping the tags a camera baked in ([Remove Video Metadata](/video-metadata)) is the same trick: streams copied untouched, tags and chapters left behind, size near-identical. A keyframe trim copies whole groups of frames that already exist in the file. Frame grabbing decodes a picture to PNG. In every case the work is: read the bytes, rearrange or re-speak them, write them back — a job for the CPU next to you. Uploading the file to a distant CPU and waiting for it to hand the same bytes back adds a round trip and a copy of your footage on someone else\u2019s disk, for zero benefit. The re-encode jobs — compress, speed, crop, burned subtitles — do real computation, but the computation is local too; the upload was never the part that made them possible.',
        ],
      },
      {
        heading: 'The single-job family',
        paragraphs: [
          'Around the studio sits a family of tools that each do one job and exit: [Mute Video](/video-mute) strips the audio track by stream copy — no re-encode, quality untouched, done in seconds; [Video to Audio](/video-to-audio) extracts the sound as MP3, M4A or WAV; [Video Speed](/video-speed) runs 0.25× to 4× with a preview before the encode — and admits that audio pitch rises and falls with the speed, like tape; [Rotate Video](/video-rotate) and [Crop Video](/video-crop) each show a proof frame of exactly what the result will be before any encoding starts.',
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
          '[GIF Studio](/gif) turns a video clip into a GIF or shrinks one, all in the tab — frames captured with the browser\u2019s own video decoder and encoded with a real per-frame palette, so the quality of the color table is earned. [GIF Loop Count](/gif-loop) changes how many times a GIF repeats with a lossless byte patch — no re-encode at all, because the Netscape loop block is just bytes in the header. [Frame Grabber](/frame-grab) pulls still PNG frames out of any video, one scrubbed shot at native resolution or a whole sweep onto a contact sheet. And when the direction runs the other way — stills into motion — [Images to Video](/frames-to-video) letterboxes 2–50 images onto one shared frame and encodes a slideshow MP4 at your chosen pace, with a proof strip of the composited frames before the encode.',
        ],
      },
      {
        heading: 'A worked example: the clip that would not send',
        paragraphs: [
          'A phone clip lands in a chat app and comes back rejected: too large. That is the exact shape of job this shelf exists for. I open [Video Studio](/video-studio), drop the file, and compress with a CRF preset — the quality knob trades bytes for detail, and I can compare the result before downloading. The clip is four minutes but the part worth sending is ninety seconds, so trim comes next: the playhead sets the range, and because the tolerance is human rather than forensic, the fast keyframe cut does the job in seconds. The sound is wind noise, so [Mute Video](/video-mute) takes it off by stream copy — a few seconds, bit-identical picture. If the clip is going somewhere public instead of one chat, [Remove Video Metadata](/video-metadata) scrubs the title and creation date the camera baked in, still without touching a frame. Total elapsed time: about one encode. Total copies of the footage made: one, on my own disk.',
        ],
      },
      {
        heading: 'What it costs, honestly',
        paragraphs: [
          'The engine is a one-time download (the ~32 MB ffmpeg build, fetched from this site and cached after that), and the work runs on your hardware: encoding a long video takes the time your CPU takes, and a five-year-old phone will feel it. The 300 MB per-video cap comes from memory, not policy: the job holds the file three times over — the File object, the bytes copied out of it, and ffmpeg\u2019s own copy inside the wasm heap — so anything bigger stays the business of desktop ffmpeg. The honest arithmetic of the trade: an upload-and-wait site spends your time on the network and its queue; this shelf spends your CPU and battery and keeps the bytes home. I wrote the full case for that swap in [Your browser is a real computer](/blog/your-browser-is-a-real-computer). And [the audio shelf](/themes/audio) picks up the track when the video work is done.',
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
      'Audio is the most personal format on any device: voice notes, meeting recordings, the demo song you recorded on your phone. The [audio shelf](/themes/audio) treats it accordingly — decode and re-encode happen in the browser with Web Audio, so a recording that never leaves your device still gets real editing. This is the shelf I use weekly, and this post is the tour, starting with the idea that makes all of it click.',
    sections: [
      {
        heading: 'One graph, wired in the tab',
        paragraphs: [
          'Web Audio, the engine under most of this shelf, works the way an old mixing desk works. A sound file is a long list of numbers — air pressure measured tens of thousands of times per second. Decode it and you hold the whole recording as raw samples. From there you wire a small graph: a source feeding nodes that each do one thing — change the level, fade an edge, stretch the pace — ending at a destination that plays the sound or renders it back out to a file. Every tool on the shelf is a differently wired graph over the same raw samples, which is why the waveform you see is drawn from the real numbers in your file, and why the whole thing fits in a tab: nothing here needs more than the CPU and memory your device already has.',
        ],
      },
      {
        heading: 'The anchor toolkit',
        paragraphs: [
          '[Audio Toolkit](/audio) covers the everyday moves: trim, merge, speed up, normalize, shift pitch, reduce vocals, estimate tempo and key — exported as 16-bit WAV or MP3 at 128, 192 or 320 kbps. Trim runs on a draggable selection over the real waveform, or you type exact seconds. Merge aligns mismatched sample rates before joining files into one track. Speed goes 0.25× to 4× and states plainly that pitch shifts with it, like tape. Normalization comes as peak or loudness (RMS) against a dB target you set, with fades on the exported clip. It is the page I open first, and the specialized tools below exist because each of these jobs deserves deeper controls when it is the only job. The two deepest — pitch shifting and karaoke vocal reduction — ride the same ffmpeg engine the video shelf loads, fetched once and cached.',
        ],
      },
      {
        heading: 'The specialists',
        paragraphs: [
          '[Ringtone Trimmer](/ringtone-trimmer) cuts a ringtone out of any song — drag the exact region on the waveform, add edge fades, export M4A, MP3 or WAV. [Audio Normalizer](/audio-normalizer) brings recordings to one even loudness with the target chosen in plain language and the change proven in numbers. [Fade In/Out](/audio-fade) draws the exact curve over the real waveform before you encode. [Voice Changer](/voice-changer) shifts a voice to Deep, Monster, Chipmunk or Squeaky — tempo-compensated, previewed in the tab, exported on-device. [Spectrogram Viewer](/spectrogram) shows any sound as a picture, frequencies over time, computed with a hand-rolled FFT in this tab — hover the canvas to read the exact time, frequency and level under the pointer.',
        ],
      },
      {
        heading: 'Reading the waveform',
        paragraphs: [
          'Editing by eye on a waveform is the quiet skill of this shelf, and it is learnable in one sitting. The waveform is the recording\u2019s loudness drawn left to right: the flat line at the start of a voice memo is the silence before the first word, the tall block in the middle is the cough you are cutting out, the taper at the end is the room tone you may want to keep for a natural fade. Because the waveform comes from the decoded samples, what you select is what gets cut — no keyframe rounding, no close-enough. The spectrogram is the second view for the jobs ears fail at: a hum you cannot hear at playback speed shows as a solid stripe, a clipped syllable shows as a gap in the picture. I trim on the waveform and check suspicions on the spectrogram, and the combination finds things one pass of listening misses.',
        ],
      },
      {
        heading: 'Recording and dictation',
        paragraphs: [
          '[Screen, Camera & Mic Recorder](/recorder) records the screen, camera or microphone — with system audio, narration, a cancelable 3-2-1 countdown, pause and resume, and Standard or High quality levels — to a WebM you download the moment you stop, with no processing service in between. [Voice Notes](/voice-notes) dictates with the browser\u2019s own speech engine, autosaving as you speak, in eleven languages — with the data flow stated exactly: recognition runs in the browser\u2019s speech engine, so spoken audio goes there, never to ShareOnWeb. [Audio Visualizer Export](/audio-visualizer) records your music into an animated video — bars, a wave line or a dual ripple — for the visual side.',
        ],
      },
      {
        heading: 'A worked example: the voice memo',
        paragraphs: [
          'The most common job I run here starts as a two-minute phone voice memo — an M4A from a recorder app — that needs to become something a colleague can play in a meeting thread. The route: drop it into [Audio Toolkit](/audio), where the waveform draws from the decoded samples; drag the selection from the first word to the last, trimming the pocket silence at each end; set loudness normalization to a plain-language target so the quiet parts stop needing volume surgery at the speaker; add a short fade-in and fade-out so the clip starts and ends politely instead of clicking. Export as MP3 at 192 kbps — small enough for any thread, good enough for speech. If the memo is recorded in this tab instead, [Screen, Camera & Mic Recorder](/recorder) hands off the same file shape and the same route applies. The whole job is two minutes of work, and the recording has been on exactly one device the entire time.',
        ],
      },
      {
        heading: 'The honest exception, named',
        paragraphs: [
          'One tool on the shelf is not local: [TTS File Export](/tts-export) turns text into a spoken WAV file through the AI gateway — seven voice packs, one stated stop, nothing stored. [Text to Speech Reader](/tts) is the local sibling: it reads text aloud with your browser\u2019s own voices, chunked and pausable, honest that the quality is your OS\u2019s voices, not a studio\u2019s. And when the job is measuring rather than editing, [Sound Tools](/sound-tools) carries a dB meter, tone generator, guitar tuner and metronome on one page.',
        ],
      },
      {
        heading: 'Where it fits — and where it strains',
        paragraphs: [
          'The audio shelf sits deliberately next to [Video](/themes/video) — extract the track there, clean it here, and everything on both shelves runs on the same principle: your recordings stay in the tab from the first decode to the final export. The strain points are worth naming before you meet them. Decoding holds the whole recording as raw samples in the tab\u2019s memory, so a long file eats RAM in proportion to its length — an hour-long session is where an older device starts to sweat. The visualizer\u2019s capture runs in real time: a three-minute track takes three minutes to record, stated on the page with a Stop that finalizes early. The dictation engine depends on the browser: Chromium browsers carry speech recognition, Firefox and Safari do not, and the page says so instead of failing quietly. None of these limits is hidden; each one sits on the page where the job happens, which is how every shelf here is built.',
        ],
      },
    ],
  },
]
