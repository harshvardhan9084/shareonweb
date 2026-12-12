import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch H — video-subtitles, frames-to-video, video-metadata,
// video-watermark, gif-loop. Every fact traces to the registry entry or the
// component code.

export const ARTICLES_Q8_H: Record<string, AppArticle> = {
  // --------------------------------------------------------- video-subtitles
  'video-subtitles': {
    lede: [
      'Add Subtitles gives a video its captions two ways, and the difference matters. Attach packs the .srt into an MP4 as a soft mov_text track while the video and audio streams are copied untouched — the track stays selectable, and players that support soft subs let a viewer toggle it on or off. Burn in renders the text into every frame with a full re-encode, so the captions are part of the picture, visible in any player, and no longer removable. The page asks which one you want and does exactly that.',
      'Both modes run on this device through ffmpeg.wasm, a local encoding engine this site self-hosts: your video and your .srt never upload. Before anything runs, the tool parses the subtitle file in the tab and shows the first cues, so a wrong file is caught before it costs an encode. And if the engine\u2019s build cannot render burned text, the page says exactly that and points at Attach instead of handing over a broken file. The finished video plays inline and downloads as a new file — the original is left untouched.',
    ],
    sections: [
      {
        heading: 'What Add Subtitles is for',
        paragraphs: [
          'A subtitle has two possible lives, and they suit different jobs. A soft track rides inside the container as its own stream: the picture keeps every original pixel, the audio keeps every original sample, and the viewer decides whether the captions appear. That is the right shape for archives, internal reviews and anything sent to someone who may or may not need the text. A burned subtitle is drawn into the frames themselves: it cannot be toggled off or stripped out, which is the right shape when you cannot count on the receiving player to support selectable tracks at all.',
          'The input is the near-universal .srt — the plain-text cue file that transcription tools, translators and caption services produce. Drop the video, drop the matching .srt, and the page shows the first parsed cues under the heading \u201cFirst 3 cues — what will ride along or burn in\u201d. The check happens before the run, not after the download, and a sample clip button sits above the drop zone for a dry run.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is ffmpeg.wasm: a WebAssembly build of ffmpeg hosted by this site at /ffmpeg. It is about 32 MB, loads once on first use, and the browser cache serves every run after that. The build is single-threaded and runs on your CPU inside this tab — decoding, encoding and remuxing all happen locally.',
          'Attach mode is a remux. The arguments keep every stream from the video (-map 0), add the subtitle stream from the .srt (-map 1), copy them all (-c copy), and convert only the captions to mov_text, the timed-text codec MP4 containers carry (-c:s mov_text). The three-letter language tag is written into the track\u2019s metadata, and -movflags +faststart moves the MP4 index to the front of the file. Nothing is decoded or re-encoded; the streams land in the new container exactly as they arrived.',
          'Burn mode re-encodes. The subtitles=sub.srt filter draws the cues onto the frames, the video comes back through libx264 at CRF 20 with the veryfast preset, and the audio stream is copied untouched. The result note says it plainly: the subtitles are part of the picture now — no track to toggle. If this engine\u2019s build cannot render the burned text, the failure message points at Attach instead: use Attach; the subtitles ride along as a selectable track.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a video onto the zone — or use the sample clip button for a test run — and the probe plays it locally so you can see the material first. Pick the .srt with the \u201cSubtitle file (.srt)\u201d input. A file that is not a plain-text .srt is named and refused; a .srt with no readable cue text is refused too; a good one shows its first three cues immediately below the form.',
          'Beside the subtitle input sits \u201cTrack language (attach mode)\u201d, a three-character field that defaults to eng. Underneath, the mode buttons read \u201cAttach (soft track)\u201d and \u201cBurn in (re-encode)\u201d, each with a one-line account of what the choice does to the file. The run button follows the mode — \u201cAttach the subtitles\u201d or \u201cBurn in the subtitles\u201d — with a Cancel button beside it while the job runs and a progress bar labeled Subtitling.',
          'The result card plays the subtitled video inline and offers the download with a note spelling out what was done. Attach produces name-subtitled.mp4; burn produces name-subtitled-burned.mp4. Under attach the note reads: soft track attached as mov_text, video and audio stream-copied untouched — the track stays selectable in players that support soft subs. Under burn: text rendered into every frame, re-encoded (x264 CRF 20); audio copied untouched.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Mode is the decision everything else hangs off. Attach costs seconds because nothing is re-encoded — the page says so next to the button: stream copy — seconds, quality unchanged. Burn redraws every frame, and the page warns full re-encode — every frame is redrawn with the text. Attach only writes MP4s, so it is gated to MP4 sources; drop a .webm or .mov and an inline amber notice explains that attach writes an MP4 with the streams copied, and points this file at burn instead. Burn accepts any container and always produces an MP4.',
          'The language tag is small but real: players that offer a subtitle menu show the code next to the track, and eng, spa and deu are the kind of three-letter ISO 639-2 codes it expects. Anything that is not three letters falls back to eng rather than writing a broken tag. Everything else — the wording, the timing, the line breaks — comes from the .srt you bring, which is why the first-cue preview is worth a couple of seconds of reading.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based subtitle services work on footage that has already left your machine; here the video and the .srt stay in the tab, which matters for anything confidential. Against desktop editors the honest comparison runs the other way on styling: an editor\u2019s burn-in can choose fonts, colors, outlines and per-cue placement, while this page renders the .srt with the filter\u2019s default styling. If the captions need to look designed, an editor is the better tool.',
          'Where this page fits is the two jobs editors make heavy: attaching a track without touching the streams — an editor re-encodes, attach does not — and burning plain readable text into a clip without installing anything. The tool is also candid about its own ceiling: if the engine cannot render the text, it says so and routes you to Attach rather than failing silently.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The input cap is 300 MB, and the page states the reason rather than a bare number: the job holds the file in memory three times over — the File object, the bytes copied out of it, and ffmpeg\u2019s own copy inside the wasm heap. Desktop ffmpeg handles anything bigger, so larger jobs belong there.',
          'Attach refuses non-MP4 sources with the reason inline, before anything runs. Burn can fail where attach cannot, because rendering text needs font handling the engine\u2019s build does not carry — and the failure is spoken aloud, pointing at Attach. A canceled run shows canceled — the engine reloads on the next run, which takes a moment because the cache serves it. If the engine itself fails to load, the message asks for a reload and notes that the engine loads once, then comes from cache.',
          'Subtitle-side problems are caught before any encoding: a non-.srt file is named and refused, a .srt with no cue text is reported as such, and a file the tab cannot read suggests trying a plain-text copy.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video and the .srt are read into the tab\u2019s memory and written into the engine\u2019s in-memory filesystem for the run, then deleted again when the run ends. Nothing uploads: the browser\u2019s network tab will show the page itself and, once, the engine fetched from this site — after that, cache. No account, no queue, no copy left behind on a server somewhere.',
          'Between visits the page remembers only the mode and the language tag, stored under the key sow-videosubtitles-settings-v1. The video and the .srt are never persisted: close the tab and they are gone.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'An .srt file is a sequence of blocks separated by blank lines: a sequence number, a timing line in the form 00:00:01,000 --> 00:00:04,000, and the cue text. The parser splits on those blank lines, drops the numbers and the timing lines, and strips inline markup tags — so the cue box shows the text as it will ride along or burn in, with the formatting removed.',
          'mov_text is the subtitle codec MP4 containers were designed around. A soft track can be toggled in players that support it and is absent from the picture in any case; burned text has no such dependence — it is pixels — but it is also permanent. The page puts that trade-off on the mode buttons themselves rather than burying it in documentation.',
          'Two facts about the output round this out. The language tag matters in players that build a subtitle menu, where the code is what appears beside the track name. And -movflags +faststart, applied on both paths, relocates the MP4\u2019s index to the front of the file so playback can begin before the whole file has arrived — the difference shows when the video is streamed from a URL rather than opened from disk.',
        ],
      },
    ],
  },

  // -------------------------------------------------------- frames-to-video
  'frames-to-video': {
    lede: [
      'Images to Video turns a stack of 2–50 pictures into one MP4 slideshow. Every image is decoded with its EXIF orientation honored, letterboxed onto a black canvas sized to the largest image\u2019s even-rounded dimensions, and encoded at your chosen pace — half a second to two seconds per frame. A proof strip shows the exact composited frames before the encode runs, because the sheet you see is the frame you get. The output is a single player-safe MP4, video only, no audio track.',
      'Nothing uploads. Decoding, letterboxing and the x264 encode all run on your CPU through ffmpeg.wasm, the ~32 MB engine this site self-hosts and the browser caches after the first use. The one setting is how long each frame stays on screen — the page prints the total runtime as you choose — and the finished file is named after the frame count, so a folder of results reads itself.',
    ],
    sections: [
      {
        heading: 'What Images to Video is for',
        paragraphs: [
          'Plenty of jobs want a video file, not a folder of stills: product frames shown in sequence, a portfolio strip, screen captures headed for a platform that accepts video, a PNG sequence exported from an animation tool, a set of scans turned into something a phone can play. This page takes the stack and produces the file, with the pacing under your control and nothing else fussed with.',
          'It is also deliberately narrow. There are no transitions, no soundtrack, no pan-and-zoom drift across the image — a slideshow with even pacing and a black letterbox where an image does not fill the frame. That narrowness is the feature: what comes out is predictable, and every frame of it was shown to you before the encode began. A job that needs crossfades or music needs an editor.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'A normalization pass runs first, entirely in the tab. Each image is decoded with EXIF orientation honored — the rotation flag phone photos carry is applied, not ignored — using createImageBitmap with an HTML-image fallback where the browser refuses. The largest decoded image sizes the shared canvas, and those dimensions are rounded up to even numbers, because encoders work cleanly on even sizes. Each image is then scaled to fit, centered, and drawn onto that black canvas.',
          'The composited frames are exported as PNGs named frame000.png, frame001.png and so on, renumbered with no gaps — the image sequence reader stops at the first missing number, so a failed frame cannot leave a hole in the sequence. ffmpeg then reads frame%03d.png at a framerate of one divided by the per-frame duration, and encodes libx264 at CRF 20, veryfast preset, yuv420p, with -movflags +faststart.',
          'The proof strip under the drop zone is rendered from those same canvases: the first six composited frames, shown inline before the engine is even loaded. What the strip shows is what goes into the encoder.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop 2–50 images — the zone accepts PNG, JPEG, WebP and GIF frames by its own hint. While they are read and composited, the page says reading and letterboxing the images…, then the sheet appears with a line like \u201c12 frames on one 1920×1080 canvas (2 dropped past the 50-frame cap)\u201d and the proof strip beneath it, captioned \u201cFirst 6 of 12 frames shown.\u201d when there are more.',
          'The \u201cTime per frame\u201d buttons offer 0.5s, 1s, 1.5s and 2s. As you choose, an estimate line updates: \u201c12 × 1s = 12.0s of video.\u201d The run button carries the count — \u201cBuild the video (12 frames)\u201d — and while it encodes, a Cancel button appears beside it and the progress bar is labeled Encoding frames.',
          'The result card plays the finished MP4 inline, with a download button and a note like \u201c12 letterboxed frames at 1s each — 12.0s video. Re-encoded (x264 CRF 20) for player compatibility.\u201d The file is named for the frame count: 12-frames-video.mp4. Dropping a new set of images starts the next one.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Time per frame is the only setting, and the four fixed values cover the sane range for a slideshow: half a second moves briskly, two seconds reads slowly. The choice translates directly into the input framerate — one divided by the duration — and the estimate line does the multiplication for you before you commit. Anything outside the four values is not offered, so the pacing is always one of the settings the page can state exactly.',
          'Two guardrails shape the input. A set larger than 50 images is trimmed, and the sheet line says how many were dropped past the cap. An image the tab cannot decode is skipped by name — the error names the file — and if fewer than two survive, nothing runs. The completed PNG set also has to fit the 300 MB input cap, and the message states the total when it does not.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop editors and phone slideshow apps do more — templates, music, animated transitions — and for that work they are the right tools. What they also do is install, or upload, or both, and bury a plain conversion under a project file. This page does one conversion, honestly and locally:',
        ],
        list: [
          'Turn a PNG sequence from an animation tool into one MP4',
          'Give a product line a player-safe clip for a marketplace listing',
          'Show a set of scans or mockups in order, paced evenly',
          'Build the file on a locked-down machine where nothing can be installed',
          'Keep confidential frames off other people\u2019s servers',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'If the slideshow needs a voice-over or crossfades, stop here — an editor is the better tool. If it needs to exist as a plain MP4, this is the direct path.',
          'Two images are the minimum — the page says pick at least 2 images — a video needs a sequence — and 50 is the cap, enforced with a dropped count rather than a silent trim. An undecodable file is skipped with its name in the error, and a canvas the tab cannot allocate produces its own message. None of these failures leave a partial video behind.',
          'The completed PNG set is checked against the 300 MB input cap before the engine loads, with the total named in the message. There is no audio track — the output is video only — which is worth knowing before a silent clip surprises a soundtrack-dependent plan. If the encode itself fails, the error surfaced is the engine\u2019s own final log lines rather than a generic message.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The images are decoded, composited and encoded inside this tab; the frames are written into the engine\u2019s in-memory filesystem for the run and deleted when it ends. Nothing uploads — the browser\u2019s network tab shows the page itself and, once, the engine fetched from this site, then cache.',
          'The only thing persisted between visits is the time-per-frame choice, under the key sow-framestovideo-settings-v1. The images themselves are never stored.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'yuv420p is the pixel format video players expect; the tool sets it so the MP4 plays where it is uploaded rather than only in forgiving desktop players. CRF 20 is x264\u2019s quality-scaled rate control — a lower number spends more bits for more quality — and 20 sits toward the quality end of everyday web video, paid for in encode time on your CPU.',
          '+faststart moves the MP4\u2019s index to the front of the file, so playback can start while the tail is still arriving — a streaming nicety that costs nothing. The even-rounded canvas is not cosmetic either: encoders work on even dimensions, and an odd-sized frame would need padding anyway.',
          'EXIF orientation is the quiet detail that decides whether phone photos arrive upright. The decoder applies the rotation flag from the file\u2019s metadata before compositing, so a portrait shot letterboxes as a portrait image rather than a sideways one. The proof strip exists precisely so that this kind of silent surprise is caught before the encode, not after the download.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- video-metadata
  'video-metadata': {
    lede: [
      'Remove Video Metadata strips the personal tags a camera or editor baked into a file: title, author, creation date, comments, encoder lines and chapter lists are all dropped, while every video and audio stream is copied bit-for-bit into a fresh container. That makes it a remux, not a re-encode — playback is identical, the size is near-identical, and the job takes seconds instead of minutes. The container comes out the shape it went in: MP4 to MP4, WebM to WebM, MOV to MOV, MKV to MKV.',
      'The tool has no choices to make, on purpose: the strip is unconditional, so there is nothing to configure and nothing to forget to tick. Drop a video, press \u201cScrub the metadata\u201d, and the result card prints the before and after byte sizes, plays the scrubbed file inline and hands over the download. All of it happens on this device through the same ffmpeg.wasm engine the other video tools share; the file never uploads.',
    ],
    sections: [
      {
        heading: 'What Remove Video Metadata is for',
        paragraphs: [
          'Containers carry a small deck of tags alongside the streams: a title, an author, a creation date, comments, the name of the encoder that wrote the file, sometimes a chapter list. Most of it is harmless; some of it is a trail — which device produced the clip, which software edited it, when. Before sending footage onward, a lot of people would rather that deck was empty.',
          'This page does that one thing. It does not re-encode the picture, re-time the audio or change the codec: the streams are copied untouched into a new container whose global metadata and chapters are simply not carried over. The result is the same video, minus the tags.',
          'The tags themselves are written by whatever produced the file: a phone stamps a creation date, an editor leaves its name and export settings, a download site adds its own title fields. None of it changes how the video plays, and most of it is invisible until someone looks — which is precisely the point. A clip that plays innocently in a message window can still be opened in a metadata viewer and read like a form. Stripping the deck does not change the footage; it changes what the file volunteers about itself.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is the shared ffmpeg.wasm build: about 32 MB, self-hosted at /ffmpeg, loaded once, cached thereafter, single-threaded, running on your CPU in this tab. The arguments are short and exact: -map 0 keeps every stream, -map_metadata -1 drops the global tags, -map_chapters -1 drops the chapter list, and -c copy stream-copies everything — no decode, no encode.',
          'MP4 and MOV outputs also get -movflags +faststart, which moves the index to the front of the file for streaming playback. The output keeps the input\u2019s extension and adds -scrubbed to the name: clip.mp4 goes in, clip-scrubbed.mp4 comes out. Because nothing is re-encoded, there is no quality math to do at all — the streams are the streams.',
          'The run model is the family\u2019s shared one: your bytes are written into the engine\u2019s in-memory filesystem, the one-pass remux executes, the output is read back out as a finished file, and the workspace is deleted again when the run ends. A progress bar tracks the pass, a Cancel button ends the job mid-run, and the page\u2019s standing promise holds: stream copy — seconds not minutes, quality unchanged, size near-identical.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a video — or use the sample clip button — and the probe plays it locally. Under the drop zone, the page\u2019s own box, \u201cWhat gets removed — and what does not\u201d, states the deal before you run: global tags (title, author, creation date, comments, encoder lines) go; chapter lists and embedded metadata menus go; the video, audio and subtitle streams themselves are not touched — they are copied bit-for-bit.',
          'The \u201cScrub the metadata\u201d button sits below, with the promise beside it: stream copy — seconds not minutes, quality unchanged, size near-identical. While it runs there is a Cancel button and a progress bar labeled Scrubbing. The result card shows the before and after byte sizes, plays the file inline and offers the download.',
          'There is nothing to fill in between the drop and the button, and the file name carries the only new information: the original extension survives, the word scrubbed is appended, and the original file on your disk is never modified. Drop a different video and the page resets for it — one file, one scrub, one result at a time.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'There are none, and the absence is the design. A metadata scrub with toggles invites a half-cleaned file — one where the creation date survived because a checkbox was missed. The strip here is unconditional: global tags and chapters go, streams stay, and the only decisions you make are which file to drop and whether to keep the result. Selective editing — keep the title, change the author — is a job for a desktop metadata editor, not a one-button scrub.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'The obvious alternative for a privacy job is an upload-based scrubber, which has the relationship backwards: the file you are trying to clean is sent to somebody else first. Desktop tools can inspect and selectively edit metadata — worth learning if you need that — but this page covers the common case in seconds:',
        ],
        list: [
          'Send a clip onward without the device and editor trail',
          'Clean an export before publishing it',
          'Drop chapter lists a player would show as menus',
          'Check the claim on the result card, where the before and after sizes are printed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'A remux also beats a re-encode on its own terms: identical playback, near-identical size, and none of the minutes a full re-encode spends. If the streams did not need to change, re-encoding them is waste.',
          'The input cap is 300 MB — the same honest line the other video tools carry: the job holds the file in memory three times over, so bigger jobs belong to desktop ffmpeg. Over-cap files are refused with their size named.',
          'The promise is scoped, and the page scopes it: what gets removed is the container\u2019s global tags and chapter lists. Streams are copied untouched, and metadata that rides inside a stream is not what this tool reaches for. A file with nothing to strip comes back a near-identical copy — the before/after sizes make that visible instead of hiding it. If the run fails, the engine\u2019s own final log lines surface in the error, and a canceled run simply ends with the engine reloading on the next attempt.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video is read into the tab, written into the engine\u2019s in-memory filesystem, remuxed, and deleted from that workspace when the run ends. Nothing uploads; the network tab shows the page itself and, once, the engine fetched from this site, then cache.',
          'This tool has no settings to remember, so nothing about your files or habits is stored — the family settings key exists and stays empty by design. Close the tab and the work is gone.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The tags being removed are the ordinary container deck: creation dates, title and comment fields, author lines, the encoder string — often the letters of the library that wrote the file — and chapter menus. None of it affects playback; all of it rides along invisibly unless a metadata viewer is pointed at the file.',
          'The size change is real but small: the stripped tags were bytes too, so the output is usually a shade smaller than the input, and the faststart reordering can shift bytes around without changing the total much. The result card prints both numbers so the claim is checked, not asserted.',
          'The -scrubbed suffix is deliberate: the original file is left exactly as it was, and the cleaned copy is a new file whose name says what happened. Preview it inline before downloading; if a player shows something unexpected, it is not the scrub — the streams are the ones you dropped in.',
          'If you want to see the before and after for yourself, any metadata viewer will do: open the original, read the deck, then open the scrubbed copy and find it gone. The page encourages that check implicitly — it prints the byte sizes rather than asking for trust. And because the streams are copied rather than rebuilt, the timing inside them — the frame and sample pacing players use to keep picture and sound in step — is untouched too. What changes is the label deck around the streams, not the timing beneath them.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- video-watermark
  'video-watermark': {
    lede: [
      'Video Watermark stamps a mark onto a clip: text or a logo, placed on a nine-position grid with opacity and margin controls, sized as a share of the video\u2019s own dimensions. The stamp is rendered on this device as a transparent full-frame PNG, composited onto a real frame grabbed from your file as a proof before any encoding starts, and then overlaid and re-encoded exactly once.',
      'The proof is the workflow: scrub the probe to any moment and the page shows that frame with the stamp drawn over it exactly as the encode will draw it — what you see is what gets baked in. The re-encode runs on your CPU through ffmpeg.wasm, the ~32 MB engine this site self-hosts and the browser caches; the video and the logo never upload, and the stamp becomes part of the picture — the page says so before you run it.',
    ],
    sections: [
      {
        heading: 'What Video Watermark is for',
        paragraphs: [
          'A watermark is a claim that travels with the footage: a name on a preview build, a handle on a clip headed for social media, a logo on a product demo. This page bakes one stamp into the picture — text or a logo image — so it survives re-uploads, re-encodes and screenshots the way an overlay in a player never would.',
          'One stamp, placed deliberately, is the whole feature. There is no tiling, no animation, no timed appearance windows — a single mark, where you put it, at the opacity you chose, proven on a real frame before you commit. If a job needs a moving or repeating watermark, that is editor territory.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The probe reads the video\u2019s dimensions first, and the stamp is drawn onto a transparent canvas of exactly that size. Text is drawn in Hanken Grotesk, the site\u2019s own typeface, at a height set as a percentage of the video\u2019s height; a logo is scaled to a percentage of the video\u2019s width with its aspect ratio kept. The canvas is exported as a PNG with the alpha channel preserved.',
          'ffmpeg does the joining: the video and the stamp PNG go in together, and -filter_complex [0:v][1:v]overlay=0:0 lays the full-frame PNG over the video at the top-left corner — which is why the proof frame matches the output exactly, since the stamp\u2019s position is baked into the PNG itself. The video is re-encoded with libx264 at CRF 20, veryfast preset; the audio is copied untouched; +faststart keeps the output streaming-friendly.',
          'The proof comes from your file, not a mock-up: a real frame is grabbed at the probe\u2019s scrub position — the middle of the video if you have not scrubbed — and the same drawing code composites the stamp over it.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a video — or take the sample clip — and let the probe read its dimensions. Choose the stamp type with the Text and Logo buttons. Text mode offers the text field, a slider labeled \u201cSize — 8% of video height\u201d running 3–20, and White or Black for the color. Logo mode offers \u201cLogo image (PNG keeps transparency)\u201d and a width slider, \u201cWidth — 20% of video width\u201d, running 5–40.',
          'Both modes share three controls: \u201cOpacity — 85%\u201d running 20–100, \u201cMargin — 5%\u201d running 2–15, and the three-by-three position grid from Top left to Bottom right, defaulting to Bottom right. Every change redraws the proof frame, and scrubbing the probe proofs another moment. The caption under the proof says what it is: what the stamp will look like, rendered from your file.',
          '\u201cStamp the video\u201d runs the encode — a Cancel button and a progress bar labeled Stamping appear while it works. The result plays inline and downloads as name-watermarked.mp4, with the note: the stamp is baked into the picture (x264 CRF 20) — not removable afterwards; audio was copied untouched.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Size and opacity do most of the talking. A text stamp at 3–5% of the video\u2019s height reads as a signature; pushing toward 20% makes it a statement. Opacity runs 20–100, and the default of 85 is close to solid — drop it if the stamp should sit over the picture rather than interrupt it. The margin is measured from the edges as a share of the shorter side, so the same value reads sensibly on portrait and landscape alike.',
          'For logos, PNG input keeps transparency — a JPEG logo brings its own background rectangle. The width slider keeps the logo\u2019s proportions, so the only decision is how wide it sits. White or black text is a contrast call, and the proof frame answers it: type the text, flip the color, and look. One trap is worth naming: the default text is ShareOnWeb — replace it with your own before the first run.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based watermark sites brand your footage on somebody else\u2019s machine, which for confidential video defeats the purpose of watermarking it. Desktop editors do more — animated stamps, tiling, per-shot repositioning — and are the right tool for that work. This page is for the single, deliberate stamp, done locally:',
        ],
        list: [
          'Put a name or handle on a preview build before it circulates',
          'Brand a demo or tutorial clip with a logo PNG, transparency intact',
          'Proof the exact placement on a real frame before spending the encode',
          'Do it on a machine where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest cost is the re-encode: every frame is redrawn once at CRF 20. If the source has already been through several encodes, an editor working from the original master is the better path.',
          'The input cap is 300 MB, with the standing explanation about the file being held in memory three times over. The video\u2019s dimensions must be read before the stamp can be built — if you run before the preview has loaded, the page says still reading the video dimensions — try again once the preview loads.',
          'Empty inputs are caught with their own lines: type the watermark text first, or choose a logo image first. A logo the tab cannot decode gets a toast suggesting a PNG or JPEG. If the stamp canvas cannot be allocated, the page says so rather than encoding a watermark-less video. Cancel works mid-encode, and the engine reloads from cache on the next run. And the bake is permanent: a misplaced stamp cannot be peeled off afterwards, which is exactly why the proof frame comes first.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video and the logo never upload. The logo is held as an object URL inside the tab and released when you leave it; the stamp PNG exists only in memory and in the engine\u2019s in-memory filesystem during the run, and is deleted when the run ends.',
          'The stamp settings persist between visits — text, size, color, opacity, position, margin, logo width — under the key sow-videowatermark-settings-v1. The logo file itself never persists; a return visit keeps your settings and asks for the file again.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The proof and the output cannot disagree, structurally: the same drawing code builds both, at the same full-frame size, and the overlay filter simply lays the PNG over the video at position 0:0. The placement you approved is the placement that gets encoded, down to the pixel.',
          'Both size controls are relative to the video, not fixed pixels — a percentage of height for text, a percentage of width for logos — so the same settings produce the same visual weight on a 720p clip and a 4K one. The opacity slider\u2019s floor is 20%, and it is applied when the stamp is drawn, not by the encoder.',
          'CRF 20 with the veryfast preset is the family\u2019s standing trade: quality kept high, encode time kept tolerable on a single-threaded wasm engine. +faststart rounds it out. Together they mean one re-encode, proven by a frame you chose, with audio that never left its original bytes.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- gif-loop
  'gif-loop': {
    lede: [
      'GIF Loop Count changes how many times an animated GIF repeats — forever, a fixed number of times, or back to a single pass — without re-encoding a single frame. The tool reads the file\u2019s bytes, reports the loop count it currently carries, and rewrites the Netscape loop block in place; if the file has no loop block at all, it inserts one. Frames, timings, palette and transparency are not part of the transaction and are not touched.',
      'Because the loop count lives in a small block of bytes rather than in the animation, the fix is a byte patch: instant and synchronous, with no engine to load and nothing uploading at any point. The change is either zero bytes — same size — or 19 bytes for an inserted block. The patched GIF plays in a preview with its new count before you download it.',
    ],
    sections: [
      {
        heading: 'What GIF Loop Count is for',
        paragraphs: [
          'Some GIFs arrive broken in a quiet way: they play once and stop, because whoever exported them never set the loop block. Others never stop, cycling forever in an inbox or a document where one pass would do. This page edits that one field — set a GIF to repeat forever, a fixed number of times, or effectively once — without opening a GIF editor or regenerating the animation.',
          'It is not an optimizer or a maker. It changes no pixels and no frame delays; it edits the instruction that says how many times the animation plays. That narrowness is why it can be lossless.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The file is read into the tab and the first six bytes are checked: GIF89a or GIF87a, the two legal signatures; anything else is refused with that explanation. The logical screen descriptor is then read to report the GIF\u2019s canvas dimensions, and the flags byte behind it is used to compute the size of the global color table — which matters if a block has to be inserted.',
          'The scan looks for the Netscape Application Extension: a 3-byte signature, the 11-character name NETSCAPE2.0, and a 5-byte sub-block carrying the loop count as a little-endian 16-bit number. When the block exists, the patch rewrites those two bytes in place and the file keeps its exact size. When it does not, a fresh 19-byte block is spliced in right after the header, descriptor and color table — the position the format expects it.',
          'No encode happens — there is no decode either. The bytes in and the bytes out differ by two, or by nineteen. That is the whole job, and it runs the moment you click.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a GIF. The file line reports what the tab sees — \u201cname — 1.2 MB — 480×270 (read from the logical screen descriptor)\u201d — and beneath it the current loop, phrased honestly: \u201cno loop block — most players play it once\u201d, \u201crepeats forever\u201d, or \u201crepeats 3 times\u201d.',
          '\u201cNew loop behavior\u201d offers Forever and Fixed count; the fixed path shows a \u201cRepeats (1–100)\u201d field. Beneath, a target line states the outcome: \u201cThe patched GIF will repeat forever. If the file has no loop block, a fresh one is inserted after the color table.\u201d The button — \u201cPatch the loop count\u201d — needs no progress bar; beside it, before a file is loaded, the page notes: instant — no engine to load, the bytes are patched the moment you click.',
          'The result card reads \u201cLoop count rewritten — 1.2 MB (same size)\u201d, or \u201c(+19 bytes for the new loop block)\u201d when a block was inserted, with a Download button and a preview of the patched GIF playing with its new count. The note underneath: lossless — every byte except the loop count is untouched.',
          'Re-running the tool is as plain as the first run: drop the patched GIF again and the scan reports its new loop as the current one — \u201crepeats forever\u201d after a Forever patch — so a change can be verified without a metadata tool. The preview plays the patched bytes, not the original, which is what makes the readout honest.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Forever writes a loop count of zero, which is what the format means by infinite — the GIF cycles until the tab or player closes. Fixed count writes a number from 1 to 100; the field clamps and rounds, so a typed 3.6 becomes 4 and a typed 500 becomes 100. A small fixed count suits a banner that should play a few times and settle, or a GIF that should not distract forever.',
          'For a GIF with no loop block, inserting one is the change: most players play a blockless GIF once, so adding a Forever block is what turns a one-pass animation into a true loop.',
          'Which to pick depends on where the GIF will live. Forever is the natural default for avatars, banners and anything embedded in a page, where the loop is the point. A fixed count fits contexts where an endlessly moving image is a nuisance — documentation, email signatures, a GIF sitting under text someone is trying to read — and where a settle is kinder than a stop.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'GIF editors and optimizers re-encode, and re-encoding a GIF is never free: frames are re-quantized against a palette, dithering shifts, frame delays get rounded, sizes jump around. This tool cannot cause any of that, because it never touches the frame data at all:',
        ],
        list: [
          'Make a one-pass GIF loop forever, without a re-encode pass over the frames',
          'Stop an infinite GIF after a few cycles for a document or email',
          'Fix a downloaded GIF whose loop count was lost in transit',
          'Keep the file byte-identical apart from the loop count itself',
          'Do it offline, instantly, on any machine with a browser',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'When the frames themselves need changing — trimming, speed, palette — that is a different tool, and an honest one will re-encode. This page does the one job that does not require it.',
          'Failures are named, not guessed. A file whose first six bytes are not a GIF signature is refused with that explanation, and nothing was changed. A file too small to be a readable GIF is refused the same way. A malformed GIF that survives those checks but cannot be patched produces the tool\u2019s own line: the loop count could not be patched in this tab — the GIF may be malformed.',
          'The fixed count tops out at 100 — the format could carry a larger number, but the field keeps the range small and deliberate. And the semantics of small loop counts have varied between players over the years, which is why the result card previews the patched GIF actually playing before you download anything.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Nothing uploads and no engine loads: the file is read into the tab, patched in memory, and offered back as a download. The preview is an object URL minted inside the tab and released when you leave it. Nothing is sent anywhere — the network tab shows the page itself, and that is all.',
          'Only the forever-or-fixed choice and the count persist between visits, under the key sow-gifloop-settings-v1. The GIF itself is never stored.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The loop block is small and exact: a 3-byte signature, the name NETSCAPE2.0, and a 5-byte sub-block reading 03 01, then the two count bytes, then a terminator. The count is little-endian, which is why the patch writes the low byte first. A count of zero is the spec\u2019s forever; any other number is the number of repeats; a GIF with no block at all plays once in most players.',
          'The palette point deserves its own line: GIF frames are indexed to at most 256 colors, and every re-encode re-quantizes them against a new palette. A byte patch re-quantizes nothing — the palette you had, the dithering you had, the frame timings you had and any transparency all survive untouched, because those bytes are never opened.',
          'The dimensions reported on the file line come from the logical screen descriptor — the canvas the frames play on, which can be larger than any single frame. Both historical signatures, GIF87a and GIF89a, are accepted, and the output name records the change: name-loop-forever.gif or name-loop-3.gif.',
          'Two small mechanics round out the picture. The scan reads only the block structure — it never decodes the animation — which is why a large GIF patches exactly as fast as a small one. And when a block is inserted, it goes after the global color table, the first position where an extension can appear, so the loop is set before any frame data and the file stays valid for players that expect the loop block early.',
        ],
      },
    ],
  },
}
