// Media shelf posts: PDF, images, video and audio, the four tours of the
// local-processing shelves. Fragments import the shared interfaces; blog.ts
// assembles the sorted POSTS array. Same facts as ever, evergreen rules
// apply: how things work, never when something changed.
import type { BlogPost } from '../blog-types'

export const mediaPosts: BlogPost[] = [
  {
    slug: 'every-pdf-job-in-one-tab',
    title: 'Every PDF job I could keep in one tab',
    description:
      'Contracts, payslips and ID scans are the files I refuse to upload, so the whole PDF family here runs on your own CPU, with every engine and every limit named on the page.',
    date: '2026-11-25',
    readingMinutes: 6,
    intro:
      'A relative of mine once asked me to "fix a PDF" for her, and the file turned out to be a scanned property registry: forty pages of her family\u2019s paperwork. She had already tried the top search result and given up halfway through the upload, when the site demanded an email address before it would even start converting. That moment is the reason the [PDF shelf](/themes/pdf) is built the way it is. PDFs are where handing files to a stranger hurts most, because the PDFs that matter are the sensitive ones: contracts, payslips, ID scans, medical reports. So every tool on this shelf runs on your own CPU and hands the result back as a download, and this post walks the shelf the way I use it, starting a step earlier than any tool, with what a PDF actually is. Knowing the shape of the file is what makes every job here feel small.',
    sections: [
      {
        heading: 'What a PDF actually is',
        paragraphs: [
          'Think of a PDF as a small filing cabinet. Open one in a viewer that shows the internals and you find numbered objects: a page object here, a font object there, an image object, a content stream, each referring to the others by number. A page is mostly a script. Draw this rectangle, put this glyph from that embedded font at these coordinates, paint this image over there. The fonts usually ride inside the file itself, which is the whole reason a contract looks the same on my laptop, your phone and a print shop\u2019s press: the document carries its own typography instead of borrowing yours.',
          'Every tool on the shelf is surgery on that cabinet. Merging copies page objects and their dependencies into a new file. Splitting is the same copy with fewer pages. Compression re-encodes the heavy parts, which in practice means the images. Page numbers and metadata are small objects written at the top level. None of these jobs needs a server. The requirement is a CPU and a few seconds, which is why the shelf can live entirely in your tab. The longer argument is in [Why every tool runs on your device](/blog/why-every-tool-runs-on-your-device); I would rather link it than flatten it into a slogan.',
        ],
      },
      {
        heading: 'Merging, splitting, and the form that wants three pages',
        paragraphs: [
          '[PDF Toolkit](/pdf) is the anchor. It merges documents, reorganizes pages, rotates and splits, and it shows a visible page for every move, so you are never dropping pages into a black box and hoping. When a form wants exactly pages 3, 7 and 12, you drag the real thumbnails until the preview matches the order you want, then export. Encrypted files are detected and explained rather than silently mangled. Splitting is precise too: extract a range like 1 to 3 plus 7, or cut the file every N pages and take the parts as one ZIP.',
        ],
      },
      {
        heading: 'Compression, with a verdict instead of a cheer',
        quote: 'A compressor that always says "saved 60%" is lying to someone.',
        paragraphs: [
          '[PDF Compressor](/compress-pdf) shrinks files by rasterizing pages at your chosen scale and JPEG quality and rebuilding the file with pdf-lib, and it gives an honest before/after verdict either way. The verdict is the part I insist on. Some PDFs are already text-tight and will not shrink; a vector-heavy file can even come out larger, and the result card names that outcome and recommends keeping the original. The trade is stated before you run anything: rasterized pages are images, so text stops being selectable and searchable, while the print dimensions stay and only the pixel density changes.',
        ],
      },
      {
        heading: 'Page numbers and the author field',
        paragraphs: [
          'Two jobs live in the file\u2019s quiet corners, and each earned its own page. [Page Numbers](/pdf-page-numbers) stamps numbering onto every page with pdf-lib: four formats, from a plain "1" through a dash-flanked style to "Page 1 of N" and "1/N"; six positions on a top-or-bottom, left-center-right grid; a start count; an option to skip the cover; and a cap that stamps only the first N pages. The preview is your own first page with the exact stamp position overlaid, so every choice is checkable before export. [PDF Metadata](/pdf-metadata) opens the document-info dictionary the honest way: title, author, subject, keywords, creator, producer and the two dates, all eight fields shown and editable, with a Blank-all switch that empties everything at once for a clean copy. It is the tool for the moment a PDF still names its old author and you would rather it did not.',
        ],
      },
      {
        heading: 'Conversions in both directions, plus the reading step',
        paragraphs: [
          '[PDF to Image Studio](/pdf-to-image) renders every page to PNG or JPG at 1×, 2× or 3× scale, with pdf.js doing the rendering locally, each page previewed and a ZIP for the whole set. [Images to PDF](/images-to-pdf) goes the other way: photos and scans become one ordered PDF, A4 or Letter, margins included, and phone photos arrive straight-side-up because EXIF rotation is applied before embedding. [PDF Text Extractor](/pdf-text) pulls every word out per page, copyable and downloadable as .txt, which is the job you would otherwise install a desktop app for.',
          'For the "what does this actually say" moment there is [PDF Viewer](/pdf-view): page navigation, zoom, rotation and full-document search that lists matching pages with hit counts, with the document staying on your device the whole time. Password-protected files are refused honestly, with the reason. And for the sign-it-back step, [Signature Studio](/signature) draws or types a signature and exports a trimmed transparent PNG sized for documents, drawn in the tab, uploaded nowhere.',
        ],
      },
      {
        heading: 'The scanned contract, end to end',
        paragraphs: [
          'Say a signed contract is sitting on your desk, ten pages of paper, and someone needs it as one clean file by afternoon. I would run it like this. [Document Scanner](/document-scanner) first: capture the pages with the camera, let it straighten the corners, take the PDF it builds from the photos. If the pages arrive as loose images instead, [Images to PDF](/images-to-pdf) orders them into one file, A4, margins chosen, rotation already corrected. [Page Numbers](/pdf-page-numbers) stamps "Page 1 of 10" bottom-center on a live preview. [PDF Metadata](/pdf-metadata) sets the title to the contract\u2019s name and the author to whoever signs it, so the file describes itself instead of carrying camera defaults. [PDF Compressor](/compress-pdf) shrinks the photo-heavy pages, verdict read either way. Last, [PDF Viewer](/pdf-view) opens the result to confirm every page is there, upright and legible. Ten minutes end to end, and the only network traffic in the whole job was loading this site. The same route handles odd-shaped paper: [Business Card Scanner](/business-card) empties a photographed card into an editable form with a vCard 3.0 out, and the longer version of this routine lives in [paperwork for a one-person business](/blog/paperwork-for-a-one-person-business).',
        ],
      },
      {
        heading: 'Where the honest caps sit',
        paragraphs: [
          'The toolkit refuses files over 100 MB, and that limit is stated on the page rather than discovered by a hang; the compressor caps a run at 100 pages. Anything under the cap is a local job: the work runs at your disk\u2019s speed, on your CPU, and the bytes never make a round trip. The boundaries deserve the same honesty. The text extractor detects a scanned, image-only PDF and says so plainly, because when the words live in pictures, [OCR Studio](/ocr-studio) is the one that reads them, with Tesseract running locally in twelve languages. That is real recognition, though no tool on this shelf will invent document structure the page does not have. Rasterized compression makes text unsearchable. A password-protected file stops the viewer at the door. That is the trade I chose for the whole [PDF shelf](/themes/pdf): every capability stated, every limit on the page, and the [viewers shelf](/themes/viewers) next door for the files you only need to read. My relative\u2019s forty scanned pages never left her laptop, by the way, and that detail is the only part of the story I actually care about.',
        ],
      },
    ],
  },
  {
    slug: 'the-image-pile-problem',
    title: 'The image pile problem, solved in one local pass',
    description:
      'Forty trip photos, two hundred product shots, a folder of screenshots: the pile is the real job, and the batch tools resize, convert and watermark it in one run that never leaves your device.',
    date: '2026-11-26',
    readingMinutes: 6,
    intro:
      'One photo is never the job. The real job is the pile: forty photos from a trip that all need to be smaller, two hundred product shots that all need to be square, a semester of screenshots that all need to become JPEG. Uploading a pile to a website is slow twice over and multiplies the copies of your most personal files on somebody else\u2019s disk. Everything on the [images shelf](/themes/images) runs on the machine in front of you instead, and the batch pair is built for exactly this shape of work.',
    sections: [
      {
        heading: 'The single-file toolkit, and its two very different jobs',
        paragraphs: [
          '[Image Toolkit](/image) is the editor I reach for when the pile is really one photo with several complaints: compress with a target size in KB, convert, resize, crop with a draggable box, rotate finely, flip, pixelate, turn black & white, in a batch, locally, instantly. A live preview re-renders the first image with your current settings on every tweak, so the result you see is the file you save, and the compare view shows the real byte saving beside it.',
          'Inside that one page sit two jobs that deserve to be kept apart. Resizing changes the pixels: fewer pixels, smaller file, and detail that is gone is gone. That is the right move when a portal wants 1200 pixels wide and your phone produces 4000. Recompressing keeps every pixel and re-encodes harder: the image looks the same at a glance and weighs less, the right move when the dimensions are fine and a size limit is the problem. Doing one when you need the other wastes quality; shrinking a JPEG through two lossy passes is how photos turn into mush. That is why the toolkit keeps the modes separate, and why compress mode aims at an exact target size in KB instead of a quality guess. Direction matters too, because enlarging creates no new detail: [Image Upscaler](/upscaler) enlarges 2×, 3× or 4× with stepped resampling, doubling in stages because that preserves far more than one giant jump, and it describes itself honestly as careful resampling and sharpening, with no invented detail.',
        ],
      },
      {
        heading: 'Four formats, without the mythology',
        paragraphs: [
          'JPEG is the workhorse for photographs: lossy, small, supported everywhere, and stripped of transparency. PNG is lossless and keeps transparency crisp, which makes it the format for screenshots, logos and flat color, and the reason a PNG of a photo can weigh several times its JPEG. WebP usually beats JPEG on size at similar quality and supports transparency too. AVIF goes smaller still, and browsers decode it happily even where desktop software drags its feet. When [Batch Convert](/batch-convert) moves a pile to PNG, JPEG or WebP, the per-file table tells the truth about direction: WebP usually shrinks a JPEG, and PNG made from a JPEG usually grows, because lossless pixels cost more than lossy ones.',
        ],
      },
      {
        heading: 'The batch pair',
        paragraphs: [
          '[Batch Resize](/batch-resize) brings a whole pile to one size in one local pass: fit, pad, crop or stretch, with honest byte deltas so you see what each file actually saved. [Batch Convert](/batch-convert) moves the pile to PNG, JPEG or WebP the same way, per-file deltas included, everything handed back as a ZIP. Both take up to 200 images or 50 MB per run, refuse rows over 100 megapixels, show the first result as an original-versus-output proof before you download anything, and let a cancel stop the run between files. Neither tool uploads the folder. The batch happens in your tab, at your disk\u2019s speed, and a file that fails to decode fails its own row with its reason while the run continues.',
        ],
      },
      {
        heading: 'The form that rejected the photo',
        paragraphs: [
          'I met this job at eleven at night with a visa application open and a deadline in the morning: a photo rejected at upload, "file exceeds the maximum size". The picture was a phone JPEG, four megabytes, three thousand pixels tall; the form wanted under two hundred kilobytes. I opened [Image Toolkit](/image), dropped the photo, chose compress with a target of 150 KB, and the binary search landed on a quality that fits. If the form also caps dimensions, the resize mode takes it to the stated pixels first, aspect locked, and the compress pass runs on the resized copy. Then comes the step people forget: a photo like this carries GPS coordinates naming exactly where it was taken, so [EXIF Studio](/exif-studio) reads the file before it goes anywhere, and the clean re-encode drops every metadata block. The upload succeeded on the second try, and the photo never visited a server to get small.',
        ],
      },
      {
        heading: 'Watermarks and the tools that change the look',
        paragraphs: [
          '[Watermark Studio](/watermark) stamps text or a logo onto a batch of photos, position, opacity, rotation and tiling, and downloads the watermarked set as a ZIP, entirely on this device. Photographers and shop owners are the obvious users; the quieter use is identity documents, where a visible watermark across a scan is the point. When the job is style rather than size, the shelf has the niche tools: [Duotone](/duotone) maps a photo onto two colors, [Posterize](/posterize) snaps channels to flat levels for the screenprint look, [Vignette](/vignette) eases the edges into shadow, [Film Grain](/film-grain) lays seeded, reproducible grain over the frame, [Auto Crop](/auto-crop) trims a uniform border with an editable rectangle, and [Blur Region](/blur-region) draws rectangles over exactly what must hide, blurring, pixelating or blacking out region by region. [Image Blend](/image-blend) combines two images with multiply, screen, overlay or difference.',
        ],
      },
      {
        heading: 'The step people skip',
        quote: 'A pile that gets smaller but keeps its location tags is only half finished.',
        paragraphs: [
          'Every phone photo carries what the camera wrote inside it: device, exposure, and often GPS coordinates. [EXIF Studio](/exif-studio) reads it before you share, and [Metadata Cleaner](/meta-scrub) strips every record losslessly on this device. The JPEG scrub is byte surgery that leaves the pixels identical, every dropped segment listed by name and size, with a proof pass that re-parses the cleaned file to show zero records remain. I treat the scrub as part of resizing rather than an extra step. The wider picture of what files and requests carry with them is its own post, [What a website can see about you](/blog/what-a-website-can-see-about-you).',
        ],
      },
      {
        heading: 'One model, and the limits printed as numbers',
        paragraphs: [
          '[Background Remover](/bg-remove) is the shelf\u2019s one model-powered tool, and it wears its exception openly: the segmentation model downloads once, about 80 MB from the vendor\u2019s CDN, stated before you run it, and every cutout after that is computed in your tab, with the image itself never uploading. For enlarging, [Image Upscaler](/upscaler) stays fully local with photo smoothing, pixel-art nearest-neighbor or crisp sharpening, and says plainly that a five-year-old phone will feel it. The limits of a local pile are the tab\u2019s memory, printed as numbers: 200 files or 50 MB per batch run, rows over 100 megapixels refused, because every file is held and re-encoded in this tab. A heavy pass through forty large photos is compute, and your hardware decides how long it takes. That is the same trade every shelf here makes, with the caps where you can read them before the run. The pile never actually shrinks, of course. It only gets cheaper to keep, which is its own kind of progress.',
        ],
      },
    ],
  },
  {
    slug: 'video-editing-without-the-upload',
    title: 'Video editing without the upload',
    description:
      'A real ffmpeg engine runs in the tab, so compress, trim, mute and subtitle jobs happen on your own CPU, with proof frames before any encode and the 300 MB cap printed where you can read it.',
    date: '2026-11-27',
    readingMinutes: 6,
    intro:
      'I have sat through more converter-site progress bars than I care to count, and the files came back with somebody\u2019s watermark in the corner more often than I would like. Video was the last format where "do it in the browser" meant "wait for the upload": the bytes are big, the queues are long, and every converter site wants its watermark somewhere on the output. So the video shelf skipped the converter idea and loaded a real ffmpeg engine into the tab instead. [Video Studio](/video-studio) fetches that build from this site (about 32 MB, once, then cached), and every job on [the video shelf](/themes/video) runs on your own CPU after that, with no upload queue, no watermark, and the one cap that exists, 300 MB per video, printed on the page instead of discovered by a hang.',
    sections: [
      {
        heading: 'Why a video "won\u2019t play"',
        paragraphs: [
          'A video file is two ideas in one box. The container (MP4, MOV, MKV, WebM) is the box: it holds one or more streams, usually a picture stream and a sound stream, with an index saying what belongs to which second. The codec is the language the streams are written in: H.264, HEVC or VP9 for pictures, AAC or Opus for sound. Players fail for codec reasons far more often than container reasons; the box opens fine and the player cannot speak what is inside. That is why every re-encoding tool on this shelf exports standard MP4 with H.264 video and AAC audio, the combination that plays essentially everywhere, browsers included, and why the light-touch tools keep your file\u2019s own container when the streams do not need re-speaking.',
        ],
      },
      {
        heading: 'The two jobs most people actually have',
        paragraphs: [
          'Compress and trim, and [Video Studio](/video-studio) does both with real controls: quality presets or a custom CRF, resolution and frame-rate options, and a choice between a fast keyframe cut (instant, cutting on the file\u2019s own keyframes) and a frame-exact re-encode (slower, cutting exactly where you asked). Output is standard MP4 (H.264 + AAC) with faststart for instant playback, and the progress bar reflects honest on-device timing, your CPU working rather than a server queue. A confession from my early days with it: I ran the frame-exact re-encode for every trim, including the ones nobody on earth could have told from a keyframe cut, and waited out full encodes for the privilege. The keyframe cut exists for the jobs where human tolerance is the standard, and it finishes in seconds.',
        ],
      },
      {
        heading: 'The cheap jobs never needed the network',
        quote: 'The upload was never the part that made the job possible.',
        paragraphs: [
          'Muting a video copies the picture stream bit-for-bit into a fresh container and drops the sound stream. Nothing is re-encoded, which is why [Mute Video](/video-mute) finishes in seconds and the quality is exactly what went in. Stripping the tags a camera baked in ([Remove Video Metadata](/video-metadata)) is the same trick: streams copied untouched, tags and chapters left behind, size near-identical. A keyframe trim copies whole groups of frames that already exist in the file. Frame grabbing decodes a picture to PNG. In every case the work has the same shape: read the bytes, rearrange or re-speak them, write them back, a job for the CPU next to you. Uploading the file to a distant CPU and waiting for it to hand the same bytes back creates a round trip and a copy of your footage on someone else\u2019s disk, for zero benefit. The re-encode jobs (compress, speed, crop, burned subtitles) do real computation, and that computation is local too.',
        ],
      },
      {
        heading: 'The one-job family',
        paragraphs: [
          'Around the studio sits a family of tools that each do one job and leave. [Mute Video](/video-mute) strips the audio track by stream copy, quality untouched, done in seconds. [Video to Audio](/video-to-audio) extracts the sound as MP3, M4A or WAV. [Video Speed](/video-speed) runs 0.25× to 4× with a preview before the encode, and admits that audio pitch rises and falls with the speed, like tape. [Rotate Video](/video-rotate) and [Crop Video](/video-crop) each show a proof frame of exactly what the result will be before any encoding starts.',
        ],
        listStyle: 'plain',
        list: [
          '[Resize Video](/video-resize) scales to 1080p, 720p or smaller with the aspect kept, and labels itself honestly.',
          '[Video Frame Rate](/video-fps) converts to 60, 30, 24 or 15 fps and admits when the lower rate means duplicated frames.',
          '[Join Videos](/video-join) stitches 2 to 6 clips by instant stream copy, or by a letterboxed re-encode when the clips disagree.',
          '[Reverse Video](/video-reverse) and [Loop Video](/video-loop) handle the effects, previewed in the tab.',
          '[Add Subtitles](/video-subtitles) attaches an .srt as a selectable track or burns the text into the picture, and the difference is explained before you choose.',
          '[Remove Video Metadata](/video-metadata) strips camera-baked tags with a remux and leaves the streams alone.',
          '[Video Watermark](/video-watermark) stamps text or a logo, proof frame first, encode second.',
        ],
      },
      {
        heading: 'GIFs, frames, and stills that learn to move',
        paragraphs: [
          '[GIF Studio](/gif) turns a video clip into a GIF or shrinks one, all in the tab: frames captured with the browser\u2019s own video decoder, then encoded with a real per-frame palette, so the quality of the color table is earned. [GIF Loop Count](/gif-loop) changes how many times a GIF repeats with a lossless byte patch, no re-encode at all, because the Netscape loop block is nothing more than bytes in the header. [Frame Grabber](/frame-grab) pulls still PNG frames out of any video, one scrubbed shot at native resolution or a whole sweep onto a contact sheet. And when the direction runs the other way, stills into motion, [Images to Video](/frames-to-video) letterboxes 2 to 50 images onto one shared frame and encodes a slideshow MP4 at your chosen pace, with a proof strip of the composited frames before the encode.',
        ],
      },
      {
        heading: 'The clip that would not send',
        paragraphs: [
          'A phone clip lands in a chat app and comes back rejected: too large. That is the exact shape of job this shelf exists for. I open [Video Studio](/video-studio), drop the file, and compress with a CRF preset, the quality knob trading bytes for detail, with the result comparable before I download anything. The clip is four minutes but the part worth sending is ninety seconds, so trim comes next: the playhead sets the range, and because the tolerance is human rather than forensic, the fast keyframe cut does the job in seconds. The sound is wind noise, so [Mute Video](/video-mute) takes it off by stream copy, a few seconds of work and a bit-identical picture. If the clip is going somewhere public instead of one chat, [Remove Video Metadata](/video-metadata) scrubs the title and creation date the camera baked in, still without touching a frame. Total elapsed time, about one encode. Total copies of the footage made, one, on my own disk.',
        ],
      },
      {
        heading: 'What it costs, and where the cap comes from',
        paragraphs: [
          'The engine is a one-time download: the ~32 MB ffmpeg build comes from this site and stays cached after that. The work runs on your hardware, so encoding a long video takes the time your CPU takes, and a five-year-old phone will feel it. The 300 MB per-video cap exists because of memory. The job holds the file three times over, the File object, the bytes copied out of it, and ffmpeg\u2019s own copy inside the wasm heap, so anything bigger stays the business of desktop ffmpeg. The arithmetic of the trade is worth writing down: an upload-and-wait site spends your time on the network and its queue; this shelf spends your CPU and battery and keeps the bytes home. The full case for that swap is in [Your browser is a real computer](/blog/your-browser-is-a-real-computer), and [the audio shelf](/themes/audio) picks up the track when the video work is done. A converter site puts you in a queue you cannot see. The encode here is a queue of one, and you know everyone in it.',
        ],
      },
    ],
  },
  {
    slug: 'audio-work-in-a-tab',
    title: 'Audio work in a tab, from ringtone to spectrogram',
    description:
      'Voice notes and meeting recordings are as personal as files get, so the audio shelf decodes and edits them in the browser, from ringtone trims to spectrograms, with one stated exception.',
    date: '2026-11-28',
    readingMinutes: 6,
    intro:
      'What is the most personal format on your phone? Mine is audio: voice notes to myself, the meeting I recorded rather than lost, the demo song hummed into the microphone at one in the morning. The [audio shelf](/themes/audio) treats recordings accordingly: decode and re-encode happen in the browser with Web Audio, so a recording that never leaves the device still gets real editing. It is the shelf I reach for more than any other, and this post is the tour, starting with the one idea that makes the rest of it click.',
    sections: [
      {
        heading: 'One graph, the way a mixing desk worked',
        paragraphs: [
          'A sound file, decoded, is a long list of numbers: air pressure measured tens of thousands of times per second. Web Audio, the engine under most of this shelf, hands you the whole recording as raw samples, and from there you wire a small graph: a source feeding nodes that each do one thing (change the level, fade an edge, stretch the pace), ending at a destination that plays the sound or renders it back out to a file. It works the way an old mixing desk worked, except the desk is your tab. Every tool on the shelf is a differently wired graph over the same raw samples, which is why the waveform you see is drawn from the real numbers in your file, and why the whole thing fits in a tab: nothing here needs more than the CPU and memory your device already has.',
        ],
      },
      {
        heading: 'The toolkit I open first',
        paragraphs: [
          '[Audio Toolkit](/audio) covers the everyday moves: trim, merge, speed up, normalize, shift pitch, reduce vocals, estimate tempo and key, exported as 16-bit WAV or MP3 at 128, 192 or 320 kbps. Trim runs on a draggable selection over the real waveform, or you type exact seconds. Merge aligns mismatched sample rates before joining files into one track. Speed goes 0.25× to 4× and states plainly that pitch shifts with it, like tape. Normalization comes as peak or loudness (RMS) against a dB target you set, with fades on the exported clip. The specialized tools below exist because each of these jobs deserves deeper controls when it is the only job. The two deepest, pitch shifting and karaoke vocal reduction, ride the same ffmpeg engine the video shelf loads, fetched once and cached.',
        ],
      },
      {
        heading: 'The specialists',
        paragraphs: [
          'The first job I ever ran on this shelf was a ringtone for my mother\u2019s phone: the chorus of a song she liked, faded in and out so it did not start with a jolt. [Ringtone Trimmer](/ringtone-trimmer) is built for exactly that job: drag the exact region on the waveform, add edge fades, export M4A, MP3 or WAV. [Audio Normalizer](/audio-normalizer) brings recordings to one even loudness, the target chosen in plain language and the change proven in numbers. [Fade In/Out](/audio-fade) draws the exact curve over the real waveform before you encode. [Voice Changer](/voice-changer) shifts a voice to Deep, Monster, Chipmunk or Squeaky, tempo-compensated, previewed in the tab, exported on-device. [Spectrogram Viewer](/spectrogram) shows any sound as a picture, frequencies over time, computed with a hand-rolled FFT in this tab, and hovering the canvas reads the exact time, frequency and level under the pointer.',
        ],
      },
      {
        heading: 'Learning to read the waveform',
        quote: 'What you select is what gets cut.',
        paragraphs: [
          'Editing by eye on a waveform is the quiet skill of this shelf, and it is learnable in one sitting. The waveform is the recording\u2019s loudness drawn left to right. The flat line at the start of a voice memo is the silence before the first word; the tall block in the middle is the cough you are cutting out; the taper at the end is the room tone you may want to keep for a natural fade. Because the waveform comes from the decoded samples, what you select is what gets cut, with no keyframe rounding and no close-enough. The spectrogram is the second view, for the jobs ears fail at: a hum you cannot hear at playback speed shows as a solid stripe, and a clipped syllable shows as a gap in the picture. I trim on the waveform and check suspicions on the spectrogram, and the combination finds things one pass of listening misses.',
        ],
      },
      {
        heading: 'Recording and dictation',
        paragraphs: [
          '[Screen, Camera & Mic Recorder](/recorder) records the screen, the camera or the microphone, with system audio, narration, a cancelable 3-2-1 countdown, pause and resume, and Standard or High quality levels, to a WebM you download the moment you stop, with no processing service in between. [Voice Notes](/voice-notes) dictates with the browser\u2019s own speech engine, autosaving as you speak, in eleven languages, and the data flow is stated exactly: recognition runs in the browser\u2019s speech engine, so spoken audio goes there and never to ShareOnWeb. [Audio Visualizer Export](/audio-visualizer) records your music into an animated video, bars, a wave line or a dual ripple, for the visual side.',
        ],
      },
      {
        heading: 'The voice memo, start to finish',
        paragraphs: [
          'The job I run most often here starts as a two-minute phone voice memo, an M4A from a recorder app, that needs to become something a colleague can play in a meeting thread. The route: drop it into [Audio Toolkit](/audio), where the waveform draws from the decoded samples; drag the selection from the first word to the last, trimming the pocket silence at each end; set loudness normalization to a plain-language target so the quiet parts stop needing volume surgery at the speaker; add a short fade-in and fade-out so the clip starts and ends politely instead of clicking. Export as MP3 at 192 kbps, small enough for any thread and good enough for speech. If the memo is recorded in this tab instead, [Screen, Camera & Mic Recorder](/recorder) hands off the same file shape and the same route applies. The whole job is two minutes of work, and the recording has been on exactly one device the entire time.',
        ],
      },
      {
        heading: 'The one exception, and where the shelf strains',
        paragraphs: [
          '[TTS File Export](/tts-export) is the shelf\u2019s one conversation with a server: text goes in, a spoken WAV file comes out, seven voice packs, one stated stop, nothing stored. [Text to Speech Reader](/tts) is the local sibling: it reads text aloud with your browser\u2019s own voices, chunked and pausable, honest that the quality is your OS\u2019s voices and nobody else\u2019s. When the job is measuring rather than editing, [Sound Tools](/sound-tools) carries a dB meter, tone generator, guitar tuner and metronome on one page.',
          'The strain points are worth naming before you meet them. Decoding holds the whole recording as raw samples in the tab\u2019s memory, so a long file eats RAM in proportion to its length; an hour-long session is where an older device starts to sweat. The visualizer\u2019s capture runs in real time: a three-minute track takes three minutes to record, stated on the page with a Stop that finalizes early. Dictation depends on the browser: Chromium browsers carry speech recognition, Firefox and Safari do not, and the page says so instead of failing quietly. None of these limits is hidden; each one sits on the page where the job happens, which is how every shelf here is built. The shelf pairs with [Video](/themes/video) by design too: extract the track there, clean it here, and the recording never changes machines between the two. Whatever you record next, the whole route (record, trim, normalize, export) runs in one tab, and the raw audio stays on the device it was spoken into.',
        ],
      },
    ],
  },
]
