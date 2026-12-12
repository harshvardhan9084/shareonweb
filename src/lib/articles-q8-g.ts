import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch G — video-resize, video-fps, video-join, video-reverse,
// video-loop. Depth pattern: what it is, how it works in this tab, step by
// step, choosing settings, when it beats installed software, honest limits,
// where your content goes, details worth knowing. Every fact traces to the
// registry entry or the component code.

export const ARTICLES_Q8_G: Record<string, AppArticle> = {
  // ------------------------------------------------------------ video-resize
  'video-resize': {
    lede: [
      'Resize Video scales a clip to a fixed target width — 1920, 1280, 854, 640 or 480 pixels — with the aspect ratio kept and the height snapped to an even number, and it can retime to 30 or 24 fps in the same pass. Before anything is encoded, the page draws a proof frame at the exact export size from your own file, so the geometry is settled before the slow part starts. When the target is wider than the source, the page says so plainly: upscaling adds pixels, not detail.',
      'All of it happens on this device. Scaling and re-encoding run inside ffmpeg.wasm, a WebAssembly build of ffmpeg that this site self-hosts and your browser caches after the first load; the video never uploads. It is a single-threaded build with no SharedArrayBuffer requirement, and it is the same shared engine every video tool on this site uses. The picture is re-encoded at x264 CRF 20 and the audio track is stream-copied untouched, so a resize costs nothing on the sound. One clip in, one MP4 out — played back in the tab before the download click, with no account, no queue and no watermark in between.',
    ],
    sections: [
      {
        heading: 'What Resize Video is for',
        paragraphs: [
          'The everyday job is a clip that is the wrong size for where it is going: a 4K recording that a chat app will compress hard anyway, a screen capture that only needs to fill a web page, an old export that deserves a small preview copy. The width presets map to those destinations — 1920 for full-HD delivery, 1280 for laptops and embeds, then 854, 640 and 480 for progressively smaller web copies — and picking one is one click, not a math problem.',
          'The aspect ratio is always kept: nothing stretches, and the height is computed from the chosen width and snapped to the nearest even number — scale=W:-2, in ffmpeg\u2019s notation — because encoders need even dimensions. The probe reports the source size and, once a width is picked, states exactly where the height will land, so the output geometry is known before the run.',
          'Two honest touches define the page. Choose a target wider than the source and an amber warning appears: upscaling adds pixels, not detail — the picture cannot gain sharpness it never had. And a retime to 30 or 24 fps can ride along in the same encode pass, so a resize that also needs a standard frame rate costs one run, not two.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is ffmpeg.wasm, self-hosted from this site at /ffmpeg — about 32 MB, fetched once, then served from the browser cache. It is a single-threaded build that needs no SharedArrayBuffer, and it is the same shared engine every video tool here uses, loaded on first use and reused after that.',
          'Running writes the video\u2019s bytes into the engine\u2019s in-memory workspace and executes the argument vector this page assembled: the scale filter scale=W:-2 for the chosen width, an optional -r for the frame rate, libx264 at CRF 20 with the veryfast preset, the audio stream-copied with -c:a copy, and +faststart so the MP4 plays back progressively. The finished file is read back out of the workspace as the download blob, and the workspace is cleaned up after the run — input and output alike.',
          'The proof frame works before any encode: a frame from your own file — half a second in by default, or wherever the scrubber sits — is redrawn on a canvas at the target size and shown beside the probe, captioned with the exact output geometry. During the encode, the progress bar is fed by ffmpeg\u2019s own progress events, and Cancel terminates the job outright.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Load a clip two ways: drop a video on the zone — Drop a video to resize — or press Try a sample clip, which records a short clip in this tab so the tool can be tested with nothing on disk. The probe then plays the real file with its dimensions and duration, and a scrubber picks the frame the proof will show.',
          'Pick the target. The Target width (aspect kept) row offers Keep plus 1920px, 1280px, 854px, 640px and 480px; the Frame rate row offers Keep, 30 fps and 24 fps. The moment a numeric width is chosen, the proof frame appears with its caption — the scrub position, the export\u2019s target size in pixels, scale=W:-2 — and the probe\u2019s readout states the height the export will land at.',
          'Press Resize video. The button turns to Resizing…, a progress bar labeled Resizing tracks the encode, and Cancel sits beside it the whole time. The result panel then plays the actual export before the download — what you preview is what the file is — and Download saves it under a name that says what happened, like 1280w-clip.mp4. With width and frame rate both on Keep, the run button stays disabled and the page explains why: pick a target width or a frame rate — with both on Keep there is nothing to change.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Width is a destination decision. Match where the file is going: 1920 when the destination expects full HD, 1280 for general web use, 854, 640 or 480 when the copy should be small — chat windows, page embeds, quick previews. Going too small is a one-way door: the detail is gone from the file, and no later upscale will bring it back. Between two widths, the larger one is the safer pick.',
          'The retime serves delivery standards: 30 fps for general web and social delivery, 24 fps for the cinema-rate look. Either combines with any width in one encode pass. Leave the frame rate on Keep when timing matters — a screen recording synced to on-screen events, for instance — and let only the size change.',
          'Quality is governed by the encode, and the page says so rather than hiding it: x264 CRF 20 is a constant-quality setting, spending bits where the picture needs them. The audio is stream-copied, so the sound is never re-touched. And take the enlarge warning seriously when it appears: the export would be a larger, softer copy of detail that already existed.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based resizers see the footage; this page does not, which settles it for anything confidential. Command-line ffmpeg runs the very same filters — this page is ffmpeg with the arguments already chosen — but it wants an install and a manual, which settles it for a one-off on a machine that cannot install software. A desktop editor genuinely wins when the job is GPU-accelerated speed, batch queues of dozens of files, or reframing — cropping to a new aspect ratio instead of keeping the frame. For plain resolution changes, the browser fits:',
        ],
        list: [
          'Turn a 4K recording into a 1080p or 720p copy before sending it anywhere',
          'Shrink a screen capture to the size a web page actually shows it at',
          'Make a small 480px preview copy for a chat message or a quick review',
          'Retime to 30 or 24 fps in the same pass as the resize',
          'Do it on a work machine or a phone where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The cap is 300 MB per video, and the refusal message states the reason: the job holds the file in memory three times over — the File object, the bytes copied out of it, and ffmpeg\u2019s own copy inside the wasm heap. Past that, the tab is more likely to die than to finish, so over-cap files are named and refused rather than accepted and choked on. Desktop ffmpeg handles anything bigger.',
          'The encode is single-threaded WebAssembly: real CPU work on this machine, so a long clip takes real minutes. The progress bar reports where it actually is. Cancel stops the job immediately — the wasm execution is terminated — and the engine reloads from cache on the next run, a second or two.',
          'Failures are surfaced, not smoothed over. If the engine fails to load, the message says so and asks for a reload — it loads once, then comes from cache. If ffmpeg exits with an error, the page shows the tail of ffmpeg\u2019s own log, which names the actual problem. And because the audio is stream-copied as-is, a source whose audio codec does not fit the MP4 container fails loudly, with the reason printed — it is not silently stripped.',
          'One state needs no troubleshooting: with both width and frame rate on Keep there is nothing to encode, and the run button is disabled with the reason printed beside it.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video never uploads. Scaling and re-encoding run on your CPU inside this tab, and the browser\u2019s network tab will show nothing but the page itself — that is the check that proves it. The file\u2019s bytes live in the engine\u2019s in-memory workspace for the length of the run and are deleted when it ends, output included. There is no account to delete and no upload history to purge, because neither exists.',
          'What persists is the choice of width and frame rate, stored in this browser under sow-videosizeresize-settings-v1 so the next visit starts where the last left off. The video file itself is never persisted. The engine — about 32 MB — is fetched once from this site and thereafter comes from the browser cache.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Resolution and file size are linked at a constant-quality setting: with CRF 20 the encoder spends bits where the picture needs them, and fewer pixels mean fewer bits, which is why downsizing shrinks the file as a side effect. Lowering the frame rate in the same pass shrinks it further, and the two compose — the resize is also, quietly, a compression pass.',
          'The -2 in scale=W:-2 is deliberate: it computes the height from the aspect ratio and snaps it to the nearest even number, because encoders need even dimensions. The probe\u2019s readout and the proof caption both show the snapped height, so the exported geometry is never a surprise.',
          '+faststart moves the MP4\u2019s index to the front of the file, so playback can begin while the tail is still arriving — a small thing that matters on slow connections and embeds. The audio stream-copy is why a resized clip keeps its exact sound: there is no re-encode step for the audio to degrade in.',
          'The proof frame is drawn by the browser from your file, before ffmpeg runs — a preview of the geometry, as its caption says: rendered from your file before the encode runs. The encode itself uses ffmpeg\u2019s scaler, working to the same target dimensions the proof shows.',
        ],
      },
    ],
  },

  // --------------------------------------------------------------- video-fps
  'video-fps': {
    lede: [
      'Video Frame Rate converts a clip to 60, 30, 24 or 15 frames per second, entirely on this device. The honest line is printed on the page before you run anything: lowering the rate genuinely shrinks the file, because there are fewer frames to encode; raising it duplicates existing frames — it cannot add detail that was never captured, and no tool can. The audio track is stream-copied untouched, the finished clip plays in the tab before the download, and the video itself never leaves the browser. The result is a standard MP4 that plays anywhere, at the rate the label names.',
      'The engine is ffmpeg.wasm — the same shared engine every video tool on this site uses — self-hosted here and cached by your browser after the first load. The retime is a full re-encode at x264 CRF 20 with the veryfast preset, which is what makes the new frame rate real: every output frame is written at the rate you chose, so players and platforms see exactly what the label says. One clip in, one MP4 out, no account anywhere in the path. Progress is fed by ffmpeg\u2019s own events, and Cancel stops a running job mid-encode.',
    ],
    sections: [
      {
        heading: 'What Video Frame Rate is for',
        paragraphs: [
          'Frame rate is the number of still pictures per second, and destinations care: some platforms and players expect a standard rate, some workflows need every clip on one clock, and some files cost more than their content justifies. This page retimes a clip to 60, 30, 24 or 15 fps without asking anything about you.',
          'The directions do different things. Going down — 60 to 30, or anything to 24 or 15 — drops frames at encode time, which genuinely shrinks the file and suits content with little motion: screen recordings, slide shows, static shots. Going up duplicates existing frames to hit the target rate, which is the honest way to satisfy a destination that demands 60 without pretending to invent smoothness.',
          'What the tool does not do is interpolate. There is no motion smoothing, no synthesized in-between frames — the page says so up front. What you get is real frames from your clip, at the rate you asked for, in an MP4 that plays anywhere.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is ffmpeg.wasm, self-hosted from this site at /ffmpeg — about 32 MB, fetched once, then served from the browser cache. It is a single-threaded build that needs no SharedArrayBuffer, and it is the same shared singleton every video tool here uses, so a clip already processed by another tool on this site starts with the engine already loaded.',
          'Running writes the video\u2019s bytes into the engine\u2019s in-memory workspace and executes ffmpeg with the retiming flag -r set to the rate you chose, libx264 at CRF 20 with the veryfast preset, the audio stream-copied with -c:a copy, and +faststart for progressive playback. The re-encode is what makes the rate real: ffmpeg decodes the source, keeps or repeats frames to match the target timing, and writes a new video stream whose declared rate is the one on the button.',
          'Progress comes from ffmpeg\u2019s own progress events, so the bar tracks the real encode. Cancel terminates the job outright, and the page reports the run as canceled rather than pretending otherwise. After every run — finished, failed or canceled — the workspace is cleaned up, input and output alike.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Load a clip two ways: drop a video on the zone — Drop a video to change its frame rate — or press Try a sample clip, which records a short sample in this tab. The probe plays the real file with its dimensions and duration, so the starting point is visible before anything runs.',
          'Pick the target on the Target frame rate row: Keep, 60, 30, 24 or 15. Under the row sits the page\u2019s honesty line — lowering the rate shrinks the file; raising it duplicates frames — it cannot add detail that was never captured — and picking 60 adds a second sentence: 60 fps from a lower-rate source is duplication only.',
          'Press Convert to 30 fps — the button label names the exact rate you picked. It turns to Retiming…, a progress bar labeled Retiming tracks the encode, and Cancel sits beside it. The result panel plays the actual export before download, and Download saves it as 30fps-clip.mp4 — the filename leads with the rate. With Keep selected, the run button is disabled, with the reason beside it: pick a target frame rate — Keep has nothing to change.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Lower rates are for shrinking and for stillness. 15 fps suits content that barely moves — screen captures, slide shows — and roughly halves the frame count of 30; 24 is the cinema-rate standard and the floor most motion tolerates; 30 is general web delivery. The further down you go, the smaller the file and the more visible the lost smoothness in fast motion — the page states that trade rather than burying it.',
          'Raising rates are for compatibility, not beauty. A 60 fps target from a 30 fps source writes every source frame twice; the file grows, the motion does not smooth out, and no detail appears that the camera never saw. That is the right choice when a destination demands the rate; it is the wrong choice when the goal is genuinely smoother motion, which duplication cannot deliver.',
          'The audio never changes: it is stream-copied untouched at any rate, so sound quality is identical on both sides of the run. And Keep is the honest do-nothing: with it selected the tool refuses to run, because re-encoding a video to its own frame rate would only cost quality.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload converters see the footage and often cap or watermark it; this page sees nothing and adds nothing. Command-line ffmpeg runs the same -r flag; it wants an install. Desktop converters can go further in one direction this page deliberately does not: motion interpolation, which synthesizes in-between frames to fake smoothness. If that is genuinely the job, a desktop tool with interpolation is the honest choice; if the job is hitting a rate or shrinking a file, this page fits:',
        ],
        list: [
          'Convert a 60 fps recording to 30 for a platform that expects it',
          'Take a clip to 24 fps for the cinema-rate delivery a project asked for',
          'Drop a screen recording to 15 fps, where motion is scarce and the saving is real',
          'Make a mixed-rate set of clips share one frame rate',
          'Do any of it without uploading the footage anywhere',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The cap is 300 MB per video, with the reason stated in the refusal: the job holds the file in memory three times over — the File object, the bytes copied out of it, and ffmpeg\u2019s own copy in the wasm heap. Bigger files belong to desktop ffmpeg.',
          'The re-encode is single-threaded WebAssembly, so a long clip takes real time; the progress bar tracks the actual encode, and Cancel ends it immediately, with the engine reloading from cache on the next run.',
          'Two quality truths are limits if ignored. Lowering the rate on fast motion makes the stepping visible — frames that arrived at sixty per second now arrive at fifteen, and the eye notices. Raising the rate inflates the file while adding no information. The page prints both lines before the run, and the result note repeats the one that applies.',
          'If the engine fails to load, the message says so and asks for a reload — it loads once, then comes from cache. If ffmpeg errors out, the tail of ffmpeg\u2019s own log is shown, naming the real problem instead of a generic failure.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video never uploads. The retime and re-encode run on your CPU inside this tab; the network tab will show nothing but the page itself. The file\u2019s bytes sit in the engine\u2019s in-memory workspace during the run and are deleted afterward, output included. No account exists, so there is nothing to unlink and no history to purge.',
          'What persists is the frame-rate choice alone, stored in this browser under sow-videofps-settings-v1 so the next visit starts on the last rate used. The video file itself is never persisted. The engine, once fetched from this site, comes from the browser cache.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Frame-rate conversion without interpolation is a repeat-and-drop operation. When the target divides evenly into the source — 60 to 30, 30 to 15 — every second frame lands on a clean beat and motion keeps its rhythm. When it does not — 30 to 24 — some frames are held longer than others, and pans can develop a subtle judder. That is the shape of honest conversion: real frames, unevenly spaced when the math demands it.',
          'The audio stream-copy is what keeps sound in sync: the audio track is never retimed, only carried across, so a five-minute clip keeps its five minutes of sound at any frame rate. There is no re-encode step for the audio to drift or degrade in.',
          '+faststart moves the MP4 index to the front of the file so playback starts before the whole file arrives. And the filename records the operation — 30fps-clip.mp4 — so a folder of conversions reads itself.',
          'The probe plays the source at its true rate and the result panel plays the export, so a before-and-after comparison is two clicks apart in the same tab — the honest way to judge whether the smoothness you traded was worth the size you saved.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- video-join
  'video-join': {
    lede: [
      'Join Videos stitches two to six clips into one file, in the order you list them, with a first-frame thumbnail on every clip so the order is visible before anything runs. Two strategies, stated honestly. Fast (stream copy) pushes the clips through ffmpeg\u2019s concat demuxer without re-encoding — instant, and quality untouched — but every clip must already share codec and resolution, and when ffmpeg refuses a mismatched set, the page says exactly that. Re-encode (letterbox) scales and pads every clip into the first clip\u2019s frame size — slower, and it always works.',
      'All of it happens on this device, inside the same shared ffmpeg.wasm engine the other video tools use — self-hosted here, cached after the first load, clips never uploaded. Each strategy is a real ffmpeg path: the concat demuxer with stream copy in Fast mode, a scale-and-pad filter chain with x264 at CRF 20 and AAC 128 kbps audio in Re-encode mode. The total input cap, 300 MB across all clips, is stated with its reason rather than enforced silently. The joined result plays in the tab before the download click, so what you preview is what the file is.',
    ],
    sections: [
      {
        heading: 'What Join Videos is for',
        paragraphs: [
          'The job is one video out of several: three takes of the same shot, a recording that arrived in parts, a screen capture split by a crash, a set of clips that belong in a fixed sequence. Drop them, check the thumbnails, join. Two to six clips, joined top-to-bottom in the order listed.',
          'The order is the drop order, and the thumbnails are what make that safe: each clip in the list shows its first frame, grabbed from the file itself, so a swapped or missing clip is visible before the run rather than after. A clip can be removed from the list with its own button; there is no drag-to-reorder — to change the sequence, remove and re-drop.',
          'What the tool does not attempt: transitions, crossfades, trims or titles. Clips butt together exactly as they are. If the job needs a timeline — trimming heads and tails, blending cuts — a desktop editor is the right tool, and this page says so rather than pretending.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is ffmpeg.wasm, self-hosted at /ffmpeg — about 32 MB, fetched once, cached thereafter, a single-threaded build that needs no SharedArrayBuffer. Every clip\u2019s bytes are written into the engine\u2019s in-memory workspace as clip0, clip1 and so on, alongside a short list file the concat demuxer reads.',
          'Fast mode runs ffmpeg with -f concat -safe 0 pointing at that list and -c copy on the output: the stream copy carries the clips\u2019 existing video and audio straight through, untouched, which is why it is instant and why the output container follows the first clip\u2019s — MP4, MOV, MKV or WebM. Nothing is decoded, so nothing can degrade.',
          'Re-encode mode reads the first clip\u2019s dimensions from its first frame (floored to even numbers), then runs every clip through scale=W:H:force_original_aspect_ratio=decrease followed by pad=W:H with the picture centered — letterboxed, black bars where an aspect ratio differs — re-encoding at x264 CRF 20 with the veryfast preset and AAC 128 kbps audio, into an MP4. Slower by minutes, and it always works.',
          'Progress is fed by ffmpeg\u2019s own events — the label reads Concatenating in Fast mode and Joining in Re-encode mode — and Cancel terminates the job outright. The workspace is cleaned up after every run, clips and output alike.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop two to six clips on the zone — Drop 2–6 clips to join, in order. Non-video files in the drop are skipped and counted, not smuggled in: the notice says how many were skipped. Past six clips the list stops accepting, saying six clips max and how many were kept. Each clip lands as a row — thumbnail, name, Clip N and its size — and a line under the list keeps a running total, like 3 clips — 84 MB total.',
          'Choose the strategy. Fast (stream copy) is the default, with its trade written under the buttons: stream copy is instant, but ffmpeg refuses when clips do not share codec, resolution and frame rate — the error will say so and suggest Re-encode. Re-encode (letterbox) carries its own line: every clip scaled and padded into the first clip\u2019s dimensions — letterboxed, always works, minutes not seconds.',
          'Press Join 3 clips — the label counts what is loaded, and it stays disabled below two clips with a note to add at least one more. While it runs, the progress bar is labeled Concatenating or Joining depending on the strategy, and Cancel sits beside it. The result panel plays the joined file before download — joined.mp4, or the first clip\u2019s container in Fast mode — and Download saves it.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Fast is the right default when the clips came out of the same camera, the same export or the same recorder: identical codec, resolution and frame rate, so the copy is a pure file operation — instant, quality exactly as the sources were. The failure mode is honest: mismatched clips make ffmpeg refuse, the page prints the refusal with the instruction to switch to Re-encode, and nothing half-joined is produced.',
          'Re-encode is the right choice for mixed material: a phone clip next to a screen recording, portrait next to landscape. Everything is normalized into the first clip\u2019s frame size — the first clip in the list sets the output\u2019s dimensions, so put the one whose size you want to keep at the top — with letterbox bars filling the difference and audio re-encoded to AAC 128 kbps so the sound matches across sources.',
          'Ordering has one honest constraint: the list joins top-to-bottom and offers removal, not dragging. To change the sequence, remove the clip that is out of place and drop it in again — the thumbnails make the correction visible immediately.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A desktop timeline editor wins when the job is creative: trims, transitions, titles, mixed layouts that need cropping instead of letterboxing. An upload-based merger wins on nothing — it sees the clips, caps their size, and often watermarks the result. This page fits the mechanical middle, on the privacy terms of the rest of the site:',
        ],
        list: [
          'Butt-join takes recorded in sequence, with no trim needed',
          'Reassemble a recording that arrived in parts',
          'Combine same-spec clips instantly, quality untouched',
          'Normalize mixed portrait and landscape clips into one letterboxed size',
          'Join clips on a machine where nothing can be installed',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Six clips maximum, and the 300 MB cap applies across all of them: the refusal names the total and states the reason — the job holds the files in memory three times over, the File objects, the bytes copied out, and ffmpeg\u2019s own copies in the wasm heap.',
          'Fast mode\u2019s strictness is a feature, but it is strict: every clip must share codec, resolution and frame rate, and a mismatch ends the run with ffmpeg\u2019s complaint plus the page\u2019s own instruction — switch the strategy to Re-encode to letterbox mismatches into one size. No output is written from a failed copy.',
          'Re-encode mode needs the first clip\u2019s dimensions before it can start, and if the file will not yield them the page says exactly that and points at Fast mode or a different first clip. Thumbnails are grabbed from each file near its first frame; a clip whose thumbnail cannot be grabbed shows no preview and still joins.',
          'What the tool will not do: trim, transition, reorder by drag, or exceed six clips. Engine-level failures load honestly — a failed engine load asks for a reload, and a canceled run reports itself as canceled, with the engine reloading from cache on the next attempt.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The clips never upload. Joining — and any re-encode — runs on your CPU inside this tab; the network tab will show nothing but the page itself, which is the check that proves it. Every clip\u2019s bytes live in the engine\u2019s in-memory workspace for the run and are deleted when it ends, the joined output included.',
          'What persists is the strategy choice alone, stored in this browser under sow-videojoin-settings-v1. The clip list is the payload — it is never persisted, and closing the tab clears it entirely. The engine, once fetched, comes from the browser cache.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Why the codec-and-resolution requirement, mechanically: stream copy never decodes, so players must be able to treat the joined file as one continuous stream. Different codecs, sizes or timebases inside one stream confuse players and editors — which is exactly what the concat demuxer\u2019s refusal prevents, and what the re-encode path fixes by rebuilding every clip to one standard.',
          'The letterbox chain deserves a read: scale=W:H:force_original_aspect_ratio=decrease shrinks each clip to fit inside the first clip\u2019s frame without distortion, then pad=W:H with centered offsets fills the leftover with black. Widescreen into a taller frame grows bars at top and bottom; portrait into widescreen grows them at the sides.',
          'In Fast mode the output container follows the first clip — MP4, MOV, MKV or WebM — and MP4 and MOV outputs get +faststart, which moves the index to the front so playback starts before the file fully arrives. Re-encode always writes MP4.',
          'The thumbnails and the letterbox math both read real dimensions from the files — nothing is assumed from filenames or extensions. That is also why the re-encode sizes are even: dimensions are floored to even numbers because encoders need them.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- video-reverse
  'video-reverse': {
    lede: [
      'Reverse Video plays a clip backwards: every frame is decoded, buffered and written back in reverse order, re-encoded at x264 CRF 20 — a real reversed file, not a trick of a player\u2019s loop. The audio either runs backwards with the picture, re-encoded as AAC 128 kbps, or is dropped entirely; the checkbox on the page decides. The result plays in the tab before the download, on the same no-upload terms as the rest of the site. The export is a standard MP4 with +faststart, so it plays anywhere the original did.',
      'Reversal is the heaviest operation in the video family, and the page is candid about why: the reverse filter holds every decoded frame in memory before it can write the first output frame, because the end of the clip must be known before the beginning can be written. Past sixty seconds the page warns that the job is slow and can exhaust the tab — short clips are safer, and longer ones are still allowed. The engine is the shared ffmpeg.wasm build this site self-hosts, loaded on first use and cached thereafter.',
    ],
    sections: [
      {
        heading: 'What Reverse Video is for',
        paragraphs: [
          'The classic jobs are effects: a jump or a drop un-happening, a dive played as a rise, a walk played backwards, water that flows up. Any clip of an action with a natural direction can be flipped into its mirror, and the mirror is often the more striking shot. Ten seconds of footage is usually enough material for the whole effect.',
          'It is also an ingredient tool: reversed segments are a staple of edits and of social-style clips. If the goal is the forward-then-back boomerang specifically, the Loop Video tool on this site builds it in one pass — this page makes the standalone reversed clip that page\u2019s boomerang is made of.',
          'And it is honest about sound. Backwards speech is rarely wanted, so the default export is video only; backwards music and sound design can be exactly what an edit needs, and the keep-audio checkbox is there for that case.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is ffmpeg.wasm, self-hosted at /ffmpeg — about 32 MB, fetched once, then served from the browser cache; a single-threaded build with no SharedArrayBuffer requirement, shared with every video tool on this site.',
          'Running writes the clip\u2019s bytes into the engine\u2019s in-memory workspace and executes ffmpeg with the reverse video filter. That filter decodes every frame into a buffer before emitting anything — a backwards stream cannot be written forwards — then hands the frames back in reverse to the x264 encoder at CRF 20 with the veryfast preset. With the audio box checked, the audio runs through the areverse filter into AAC 128 kbps; unchecked, -an drops the track entirely. +faststart finishes the MP4 for progressive playback.',
          'Progress comes from ffmpeg\u2019s own events and tracks the real encode. Cancel terminates the job outright; the page reports the run as canceled, and the engine reloads from cache on the next attempt. The workspace is cleaned up after every run, input and output alike.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Load a clip two ways: drop a video on the zone — Drop a video to play backwards, MP4, WebM, MOV or MKV — or press Try a sample clip, which records a short sample in this tab. The probe plays the file with its dimensions and duration.',
          'If the probe reports more than sixty seconds, an amber warning appears with the clip\u2019s exact length: reversing buffers every frame in memory — the clip is slow and can exhaust this tab. Short clips are safer; longer ones are still allowed. It is a caution, not a lock.',
          'Decide the sound. Keep audio (reversed) is off by default — with the box off the export is video only; with it on, the audio runs backwards too as AAC 128 kbps. Below the run button the page restates the cost: full re-encode at CRF 20 — every frame is decoded, buffered and written back in reverse.',
          'Press Reverse the clip. It turns to Reversing…, the progress bar is labeled Reversing, and Cancel sits beside it. The result panel plays the actual reversed export before the download, and Download saves it as reversed-clip.mp4. The result note repeats what was chosen — picture and audio both backwards, or video only.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The checkbox is the only setting, and the default is the honest one: reversed speech is gibberish with dramatic pauses, so the track is dropped unless you ask for it. An export without audio is also the safer input to further edits, where a soundtrack will be laid over the reversed picture anyway.',
          'Keep the audio when the sound is the point: music that gains something backwards, ambient texture, sound design, a clip whose reversed noise is the joke. The page\u2019s own wording sets expectations — the reversed speech or music will sound exactly as strange as it is. The reversed audio is re-encoded to AAC 128 kbps, because a backwards audio stream cannot be stream-copied: the samples must be decoded and written in the new order.',
          'There is no quality dial and none is needed: CRF 20 is the same constant-quality setting the rest of the video family uses, and the re-encode is unavoidable — reversal rewrites every frame by definition.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Some players can play a video backwards; that is a playback trick and produces nothing shareable — the moment the clip needs to travel, a real reversed file is the requirement. Upload-based reversers see the footage; this page never does. Desktop editors win when the job is partial — reversing only a section of a longer clip, or keyframing speed around the reversal — because this page reverses the whole clip and says so:',
        ],
        list: [
          'Flip one complete clip for an effect shot',
          'Produce the reversed ingredient for a forward-then-back edit, or use Loop Video\u2019s boomerang',
          'Keep or discard the audio deliberately, with the trade stated',
          'Reverse on a machine where nothing can be installed and nothing uploads',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The memory shape is the defining limit: the reverse filter buffers every decoded frame in the tab. Past sixty seconds the page warns by name and duration; well past that, the tab can run out of memory and die. The file-size cap is still 300 MB, with the three-copies reason stated in the refusal — but duration, not size, is what strains a reversal.',
          'There is no trim: the whole clip reverses, first frame to last. A long clip that only needs a reversed section should be cut first — by a desktop editor or another tool — and the section brought here.',
          'The re-encode is single-threaded WebAssembly, so long jobs take real minutes; the progress bar tracks the actual encode. Cancel ends the job immediately, reported honestly as canceled, and the engine reloads from cache on the next run.',
          'Engine failures ask for a reload — the engine loads once, then comes from cache — and ffmpeg errors surface the tail of ffmpeg\u2019s own log, which names the real problem rather than a generic failure.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video never uploads. Decoding, buffering, reversing and re-encoding all run on your CPU inside this tab — the network tab will show nothing but the page itself. The clip\u2019s bytes live in the engine\u2019s in-memory workspace for the run and are deleted when it ends, the reversed output included.',
          'What persists is the keep-audio choice alone, stored in this browser under sow-videoreverse-settings-v1. The video file itself is never persisted, and closing the tab leaves nothing behind. The engine, once fetched, comes from the browser cache.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Why reversal must buffer: a video file stores frames roughly in playback order, so writing backwards means the last frame is needed first. The filter decodes everything, holds it, and only then emits — which is why memory grows with duration and why the sixty-second warning exists. The same logic applies to areverse for audio, which buffers the decoded sound before writing it backwards.',
          'That buffering is also why neither track can be stream-copied: reversal is a rewrite, not a remux. Both picture and, when kept, audio are decoded and re-encoded — x264 CRF 20 for the video, AAC 128 kbps for the sound — which keeps the output a standard, playable MP4 at the cost of the encode time.',
          'Duration is unchanged: a twelve-second clip reversed is twelve seconds, played the other way. +faststart moves the MP4\u2019s index forward so playback starts while the file arrives. And the filename — reversed-clip.mp4 — states the operation, so a folder of exports reads itself.',
          'For the forward-then-back effect without a second step, Loop Video\u2019s boomerang mode concatenates a clip with its reversed copy in one pass — the same reverse filter, working as an ingredient there and as the whole job here.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- video-loop
  'video-loop': {
    lede: [
      'Loop Video repeats a clip two honest ways. Repeat plays the whole file 2 to 5 times end to end by stream copy — instant, quality untouched, audio included, no re-encode anywhere. Boomerang concatenates the clip with a reversed copy of itself for the forward-then-back effect — a real re-encode that exports video only, because reversed audio sounds odd in most cases, as the page says plainly where the mode is chosen. Repeat keeps the input\u2019s container and its audio; boomerang always writes a web-optimized MP4, video only, and nothing leaves this tab.',
      'Both run on this device inside the shared ffmpeg.wasm engine — self-hosted here, cached after the first load, files never uploaded. Before running, the page estimates the result from the probe\u2019s duration report: a twelve-second clip at 3x becomes thirty-six seconds, printed under the controls. The finished clip plays in the tab before the download, so what you preview is what the file is. The engine loads on first use and is then served from cache; canceling a run stops it immediately, and the page reports the run as canceled rather than finished.',
    ],
    sections: [
      {
        heading: 'What Loop Video is for',
        paragraphs: [
          'The destination decides. Screens, signage players and pages that autoplay a clip exactly once need the repetition baked into the file, because there is no loop button to rely on — a twelve-second shot that must fill a minute is a loop count, not a hope.',
          'Repeat is the mechanical job: the whole file, picture and audio, played 2, 3, 4 or 5 times in a row, copied untouched. Boomerang is the stylistic one: forward once, then the same clip backwards — the palindrome that makes short actions read as continuous motion.',
          'What it does not do: crossfades. The joins are hard cuts — last frame into first frame, forward into backward — with no blending between. If the job is a seamless ambient loop with the end dissolving into the start, a desktop editor that can build that transition is the honest tool.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is ffmpeg.wasm, self-hosted at /ffmpeg — about 32 MB, fetched once, then cached; a single-threaded build with no SharedArrayBuffer requirement, shared with every video tool on this site. The clip\u2019s bytes are written into the engine\u2019s in-memory workspace for the run.',
          'Repeat runs ffmpeg with -stream_loop set to one less than the repeat count — three plays means two extra passes — and -c copy on the output. Stream copy never decodes: the file\u2019s existing packets are repeated end to end, untouched, which is why it is instant, why quality is exactly the source\u2019s, and why it works on any codec. The output keeps the input\u2019s container — MP4, WebM, MOV or MKV.',
          'Boomerang is a filter graph: the input splits in two, one branch runs through the reverse filter, and concat joins the forward and reversed branches into one stream. That is a full re-encode — x264 CRF 20 with the veryfast preset — and the audio is dropped with -an, since a backwards track is rarely wanted. The output is always MP4 with +faststart.',
          'Progress comes from ffmpeg\u2019s own events, Cancel terminates the job outright, and the workspace is cleaned up after every run — input and output alike.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Load a clip two ways: drop a video on the zone — Drop a video to loop, MP4, WebM, MOV or MKV — or press Try a sample clip, which records a short sample in this tab. The probe plays the file and reports its duration, which is what the estimate is built from.',
          'Pick the mode. Repeat carries the hint — the whole file plays N times in a row, stream copy, instant; Boomerang carries — forward once, then the same clip backwards, a full re-encode, video only. In repeat mode the How many times row offers 2x through 5x, and under it the estimate updates live: a 00:12.40 clip plays for 00:37.20 at 3x.',
          'Press the button the mode names — Repeat 3 times, or Make a boomerang. It turns to Looping…, the progress bar is labeled Looping, and Cancel sits beside it. In repeat mode the page adds the reassurance: stream copy — the file repeats untouched, no re-encode, works on any codec.',
          'The result panel plays the actual export before download. Download saves clip-looped-3x.mp4 or clip-boomerang.mp4 — names that state what they are — and the result note repeats the terms: stream-copied untouched with the total duration, or re-encoded, twice the clip length, video only.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Repeat when the file should simply be longer: signage, displays, embeds, a shot that must hold a room. The count is arithmetic — 2x doubles the duration, 5x quintuples it — and because it is stream copy, five plays cost no quality and almost no time. Audio repeats with the picture, end to end, each pass.',
          'Boomerang when the motion reads better backwards: a jump, a throw, a poured liquid, anything whose mirror is a satisfying return. It doubles the length too — forward plus backward — and costs a re-encode, but the result is a palindrome that plays continuously in ways a hard repeat does not.',
          'The audio question answers itself for most cases: boomerang exports video only, because the reversed track would sound exactly as strange as it is. Repeat has no choice to make — the audio is part of the file and travels with it. And the container follows the mode: repeat keeps the input\u2019s, boomerang always writes MP4.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'When you control the player, looping is a playback property — the HTML video loop attribute, a signage player\u2019s repeat setting — and no file change is needed at all. A baked file is the requirement when the destination has no such control: a messaging app, a platform upload, a display that plays once. Desktop editors win when the loop must be seamless with a crossfaded seam; upload sites win on nothing:',
        ],
        list: [
          'Turn one clip into a file that plays 2–5 times without any loop button',
          'Build a forward-then-back boomerang in one pass',
          'Keep source quality exactly, via stream copy',
          'Do it on a machine where nothing can be installed and nothing uploads',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The repeat count is 2 to 5 — a design range, not a hardware one. More repetitions are one more run away: loop 5x, then feed the output back in. The 300 MB cap applies to the input file, with the three-copies reason stated in the refusal.',
          'The joins are hard cuts, and that is by design: repeat butts the file\u2019s last frame against its first, and boomerang turns around at the turnaround frame. Neither mode blends, so a clip whose start and end differ visibly will show the seam — the honest fix is trimming the clip so its ends meet, before looping it.',
          'Boomerang is always a re-encode, so a long clip takes real minutes on the single-threaded engine; repeat, being stream copy, is nearly instant at any size under the cap. Boomerang also always drops audio and always writes MP4 — both stated where the mode is chosen.',
          'Engine failures ask for a reload — the engine loads once, then comes from cache — and ffmpeg errors surface the tail of its own log. Cancel reports itself as canceled, and the engine reloads from cache for the next attempt.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video never uploads. Repeating, reversing and re-encoding run on your CPU inside this tab — the network tab will show nothing but the page itself, which is the check that proves it. The clip\u2019s bytes live in the engine\u2019s in-memory workspace for the run and are deleted when it ends, the looped output included.',
          'What persists is the mode and repeat count, stored in this browser under sow-videoloop-settings-v1. The video file itself is never persisted, and closing the tab leaves nothing behind. The engine, once fetched, comes from the browser cache.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Loop and boomerang are different shapes, and the names keep them straight: a loop is the same content again and again — a circle that restarts; a boomerang is a palindrome — content that runs out and runs back. The first suits holding a scene; the second suits a single action. Choosing wrong is not breakage, just the wrong rhythm.',
          'The -stream_loop count being one less than the plays is worth knowing when reading ffmpeg elsewhere: three plays is two repeats of already-played material. Stream copy makes repeat the rare video operation that is genuinely instant — no decode, no encode, the bytes rearranged and rewritten.',
          'Boomerang\u2019s filter graph — split, reverse, concat — is the same reverse filter Reverse Video uses, with the concat step joining the two halves. That is why the boomerang must re-encode while repeat does not: half of its output is a new stream that did not exist in the file.',
          'Durations are exact arithmetic, shown before the run: repeat multiplies the clip\u2019s length by the count, and boomerang is twice the clip\u2019s length. The estimate line and the result note both print the numbers, so the length of what you download is never a surprise.',
        ],
      },
    ],
  },
}
