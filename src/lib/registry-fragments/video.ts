// registry-fragments/video — the video category's catalog entries,
// merged from the Q2 build batches (A + B) into one category file: the
// batch split was build history, not meaning. SEO copy lives in seo.ts.

import type { AppDef } from '@/lib/registry'

// registry-fragments/video-a — batch A of the Q2 video category (8 tools).
//
// One fragment per build agent; the integrator spreads VIDEO_APPS into the
// catalog, merges the SEO maps, and reconciles the 'video' category literal
// (the AppCategory union gains 'video' in the same integration pass, so a
// type error on that literal alone is expected here and nothing else).
//
// Copy doctrine: intention-first taglines that read under the "Video" theme
// label, honest descriptions that mirror exactly what the on-device ffmpeg
// tools do, and SEO strings within their caps (title <= 55 chars, description
// 140-160). Icons use existing keys from the app-icon pool only.


// registry-fragments/video-b — batch B of the Q2 video category (7 tools).
//
// One fragment per build agent; the integrator spreads VIDEO_B_APPS into the
// catalog, merges the SEO maps, and reconciles the 'video' category literal
// (the AppCategory union gains 'video' in the same integration pass, so a
// type error on that literal alone is expected here and nothing else).
//
// Copy doctrine: intention-first taglines under the 90-char cap, honest
// descriptions that mirror exactly what the on-device tools do, and SEO
// strings within their caps (title <= 55 chars, description 140-160).
// Icons use existing keys from the app-icon pool only.

export const VIDEO_APPS: AppDef[] = [
  {
    id: 'video-to-audio',
    name: 'Video to Audio',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Extract the sound track from a video as MP3, M4A or WAV — right in your browser.',
    description:
      'Pull the audio out of a video and keep it as MP3 (320, 192 or 128 kbps), AAC M4A (192 or 128 kbps) or uncompressed WAV. The audio is your video\'s own track — duration stays the same and no source-video quality is involved, because the picture is discarded, not converted. You listen to the export in the tab before downloading, and everything runs on this device via ffmpeg.wasm.',
    icon: 'audiolines',
    intents: [
      'video to mp3',
      'extract audio from video',
      'mp4 to mp3 converter',
      'video to wav',
      'rip audio from mp4',
      'convert video to m4a',
      'get the sound from a video',
      'mp4 audio extractor',
    ],
    features: [
      'MP3 at 320, 192 or 128 kbps; AAC M4A at 192 or 128; WAV PCM 16-bit uncompressed',
      'Duration unchanged — the track is demuxed and re-encoded to audio only',
      'Honest note: no source-video quality is involved, the picture is discarded',
      'Plays the exported audio in the tab before you download',
      'Works with MP4, WebM, MOV and MKV inputs',
      'Format and bitrate remembered between visits',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe plays it locally',
      'Pick the format and bitrate',
      'Extract, listen in the tab, download',
    ],
    deviceNote: 'ffmpeg.wasm decodes and re-encodes the audio on your CPU in this tab; the file never uploads.',
  },
  {
    id: 'video-mute',
    name: 'Mute Video',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: "Strip a video's audio track in seconds — stream copy, no re-encode, quality unchanged.",
    description:
      'Delete the audio track from a video without touching the picture. The tool remuxes: the video stream is copied as-is into a fresh container, so a large file finishes in seconds and the quality is bit-identical. MP4, MOV, MKV and WebM keep their own container, and an optional toggle also drops subtitle and data tracks.',
    icon: 'volume-2',
    intents: [
      'remove audio from video',
      'mute a video',
      'strip sound from mp4',
      'delete audio track from video',
      'video without sound',
      'make a silent video',
      'remove sound from a clip',
    ],
    features: [
      'Stream copy — no re-encode, so quality is bit-identical',
      'Finishes in seconds even on large files',
      'Keeps the original container for MP4, MOV, MKV and WebM inputs',
      'Optional toggle also strips subtitle and data tracks',
      'Plays the muted result in the tab before you download',
    ],
    howItWorks: [
      'Drop the video — the probe plays it locally',
      'Choose whether subtitles and data tracks go too',
      'Mute, preview the result, download',
    ],
    deviceNote: 'The remux runs on your CPU in this tab via ffmpeg.wasm; the video never uploads.',
  },
  {
    id: 'video-speed',
    name: 'Video Speed',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Speed a clip up or slow it down from 0.25x to 4x, with a preview before the encode.',
    description:
      'Make a clip play faster or slower — presets at 0.5x, 1x, 1.5x, 2x and 4x, plus a custom slider from 0.25x to 4x in 0.05 steps. The picture is re-timed with setpts and the audio is resampled to match, or one toggle mutes it instead. Honest caveat, printed on the page: this is a plain resample, so audio pitch rises when you speed up and falls when you slow down — there is no pitch preservation.',
    icon: 'gauge',
    intents: [
      'speed up a video',
      'slow motion video',
      'change video speed',
      'make a video 2x faster',
      'time-lapse a clip',
      'double speed video',
      'video speed changer',
    ],
    features: [
      'Presets 0.5x, 1x, 1.5x, 2x, 4x plus a 0.25–4x slider in 0.05 steps',
      'Audio resampled to match the new pace, or muted with one toggle',
      'Honest pitch note: rises or falls with speed, no pitch preservation',
      'Live duration estimate for the clip at the chosen speed',
      'Speed and mute choice remembered between visits',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe plays it locally',
      'Pick a speed preset or drag the custom slider',
      'Run the re-encode, preview the result, download',
    ],
    deviceNote: 'Retime and re-encode run on your CPU in this tab via ffmpeg.wasm; nothing uploads.',
  },
  {
    id: 'video-rotate',
    name: 'Rotate Video',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Turn a sideways phone clip upright, or flip it — with a proof frame before the encode.',
    description:
      'Rotate a clip 90 degrees clockwise or counter-clockwise, turn it 180, or flip it horizontally or vertically. A proof frame rendered from your own file shows the exact resulting orientation before you commit to the encode. Rotation rewrites the frame geometry, so a re-encode is unavoidable — the tool is upfront about that instead of pretending otherwise.',
    icon: 'frame',
    intents: [
      'rotate a video',
      'fix a sideways video',
      'turn video 90 degrees',
      'flip a video horizontally',
      'mirror a video',
      'rotate mp4 online',
      'upside down video fix',
    ],
    features: [
      '90 degrees clockwise, 90 counter-clockwise, 180, horizontal flip, vertical flip',
      'Proof frame drawn through the same canvas transform as the export',
      'Scrub the input to pick the moment the proof shows',
      'Output dimensions readout — transposed for quarter-turns',
      'Re-encode at x264 CRF 20; the audio track is stream-copied untouched',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe plays it locally',
      'Pick the rotation and scrub to a proof frame',
      'Apply, preview the rotated result, download',
    ],
    deviceNote: 'Rotation and re-encode run on your CPU in this tab via ffmpeg.wasm; the file never uploads.',
  },
  {
    id: 'video-crop',
    name: 'Crop Video',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Cut a video down to the region you want — a proof shows exactly what stays first.',
    description:
      'Keep a rectangular region of the frame and cut the rest away. Width, height and position are clamped to the source dimensions and forced to even numbers, because video encoders need even sizes; ratio presets (16:9, 1:1, 9:16, 4:5) recompute a centered crop for you. A proof frame dims everything outside the crop rect so you see exactly what stays before the encode runs.',
    icon: 'circle-dot',
    intents: [
      'crop a video',
      'cut edges off a video',
      'video crop tool',
      'crop video to 1:1',
      'crop vertical video from horizontal',
      'trim video frame borders',
      'zoom into part of a video',
    ],
    features: [
      'W/H/X/Y clamped to the source and forced even — encoders need even sizes',
      'Ratio presets: Source, 16:9, 1:1, 9:16, 4:5 — recomputed centered',
      'Proof frame dims everything outside the crop rect before the encode',
      'Scrub the input to pick the moment the proof shows',
      'Re-encode at x264 CRF 20; the audio track is stream-copied untouched',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe reads its dimensions',
      'Pick a ratio preset or set W/H/X/Y by hand',
      'Check the dimmed proof frame, crop, download',
    ],
    deviceNote: 'Cropping and re-encoding run on your CPU in this tab via ffmpeg.wasm; nothing uploads.',
  },
  {
    id: 'video-resize',
    name: 'Resize Video',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Scale a video to 1080p, 720p or smaller for the web — aspect ratio kept, honestly.',
    description:
      'Scale a clip to 1920, 1280, 854, 640 or 480 pixels wide with the aspect ratio kept and the height snapped to an even number (scale=W:-2). Optionally retime to 30 or 24 fps in the same pass. If the target is wider than the source, the page says so plainly: upscaling adds pixels, not detail.',
    icon: 'expand',
    intents: [
      'resize a video',
      'compress video resolution',
      'scale video to 720p',
      'make a video smaller dimensions',
      'convert 4k video to 1080p',
      'video size reducer',
      'downscale video for web',
    ],
    features: [
      'Target widths: Keep, 1920, 1280, 854, 640, 480 — aspect kept, height even',
      'Optional retime to 30 or 24 fps in the same pass',
      'Honest enlarge warning when the target beats the source width',
      'Proof frame drawn at the target size before the encode',
      'Re-encode at x264 CRF 20; the audio track is stream-copied untouched',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe reports the source size',
      'Pick a target width and optionally a frame rate',
      'Run, preview the resized result, download',
    ],
    deviceNote: 'Scaling and re-encoding run on your CPU in this tab via ffmpeg.wasm; the file never uploads.',
  },
  {
    id: 'video-fps',
    name: 'Video Frame Rate',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Convert a clip to 60, 30, 24 or 15 fps — smaller when lower, honest about duplicates.',
    description:
      'Convert a clip to 60, 30, 24 or 15 frames per second on this device. Lowering the rate genuinely shrinks the file; raising it duplicates existing frames — it cannot add detail that was never captured, and the page tells you that up front. The audio track is stream-copied untouched.',
    icon: 'film',
    intents: [
      'change video frame rate',
      'convert video to 30 fps',
      'convert video to 24 fps',
      'make video 60 fps',
      'reduce video fps',
      'video fps converter',
      'lower frame rate video',
    ],
    features: [
      'Targets: 60, 30, 24 or 15 fps',
      'Lowering the rate shrinks the file — motion loses smoothness, told honestly',
      'Raising the rate duplicates frames; no invented detail',
      'Re-encode at x264 CRF 20; audio stream-copied',
      'Frame-rate choice remembered between visits',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe plays it locally',
      'Pick the target frame rate',
      'Run, preview the result, download',
    ],
    deviceNote: 'Retime and re-encode run on your CPU in this tab via ffmpeg.wasm; the file never uploads.',
  },
  {
    id: 'video-join',
    name: 'Join Videos',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Stitch 2–6 clips into one video — instant stream copy or honest letterboxed re-encode.',
    description:
      'Stitch two to six clips into one file, in the order you list them. Fast mode stream-copies through the concat demuxer — instant, but every clip must already share codec and resolution, and when ffmpeg refuses the page says exactly that. Re-encode mode scales and letterboxes each clip into the first clip\'s frame size — slower, but it always works. Per-clip first-frame thumbnails are grabbed from your files so the order is visible before you run.',
    icon: 'file-stack',
    intents: [
      'join videos',
      'merge video clips',
      'combine videos into one',
      'concatenate mp4 files',
      'stitch clips together',
      'merge two videos',
      'video concatenation tool',
    ],
    features: [
      '2 to 6 clips, joined in the order listed, with per-clip thumbnails',
      'Fast stream copy via the concat demuxer — instant for matching clips',
      'Re-encode letterboxes every clip into the first clip\'s dimensions',
      'Honest failure copy: mismatched codecs are named, not hidden',
      '300 MB total input cap, stated plainly with the reason',
    ],
    howItWorks: [
      'Drop 2–6 clips in order — each shows its first frame',
      'Pick Fast (stream copy) or Re-encode (letterbox)',
      'Join, preview the combined video, download',
    ],
    deviceNote: 'Concatenation and any re-encode run on your CPU in this tab via ffmpeg.wasm; clips never upload.',
  },

  {
    id: 'video-reverse',
    name: 'Reverse Video',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Play a clip backwards — picture and audio reversed, previewed in the tab before download.',
    description:
      'Run a video backwards: the picture plays in reverse and the audio either runs backwards with it or is dropped. Every frame is decoded, buffered and re-encoded (x264 CRF 20), so the export is a real reversed file, not a trick of the player. The page warns honestly when the clip passes 60 seconds — reversing buffers every frame in memory — and the reversed result plays in the tab before you download.',
    icon: 'shuffle',
    intents: [
      'reverse a video',
      'play video backwards',
      'backwards video effect',
      'reverse clip with audio',
      'make a video play in reverse',
      'reversed boomerang clip',
      'flip video timeline',
    ],
    features: [
      'Picture runs through ffmpeg\u2019s reverse filter; audio reverses too or is dropped',
      'Optional reversed audio as AAC 128 kbps with one checkbox',
      'Honest warning past 60 seconds — every frame buffers in memory',
      'Re-encode at x264 CRF 20, veryfast preset, web-optimized MP4',
      'Plays the reversed export in the tab before you download',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe plays it locally',
      'Choose whether the audio reverses too',
      'Reverse, preview the backwards clip, download',
    ],
    deviceNote: 'Reversing runs on your CPU in this tab via ffmpeg.wasm; the file never uploads.',
  },
  {
    id: 'video-loop',
    name: 'Loop Video',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Repeat a clip a set number of times or turn it into a boomerang — instantly or re-encoded.',
    description:
      'Loop a video two honest ways. Repeat plays the whole file 2 to 5 times end to end through stream copy — instant, quality untouched, audio included. Boomerang concatenates the clip with a reversed copy of itself for the forward-then-back effect, which is a real re-encode and exports video only — the reversed audio sounds odd in most cases. The result plays in the tab before download.',
    icon: 'circle-dot',
    intents: [
      'loop a video',
      'repeat video n times',
      'boomerang video',
      'make video loop forever',
      'forward and reverse clip',
      'video loop maker',
      'play clip over and over',
    ],
    features: [
      'Repeat 2, 3, 4 or 5 times via stream copy — instant, quality unchanged',
      'Boomerang mode: forward then reverse, concatenated into one clip',
      'Honest note: boomerang exports video only — reversed audio sounds odd',
      'Duration estimate for the repeated clip before you run',
      'Re-encode at x264 CRF 20 when the mode needs it, MP4 web-optimized',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe plays it locally',
      'Pick Repeat or Boomerang and the repeat count',
      'Loop, preview the result, download',
    ],
    deviceNote: 'Looping runs on your CPU in this tab via ffmpeg.wasm; the file never uploads.',
  },
  {
    id: 'video-subtitles',
    name: 'Add Subtitles',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Attach an .srt as a selectable track or burn the text into the picture — your call.',
    description:
      'Give a video subtitles two ways: attach the .srt as a soft mov_text track inside an MP4 (streams copied untouched, track selectable in players that support soft subs), or burn the text into every frame with a full re-encode. The .srt is parsed in the tab so the first cues show before anything runs, and if this engine cannot render burned text the page says exactly that and points at Attach.',
    icon: 'captions',
    intents: [
      'add subtitles to video',
      'attach srt to mp4',
      'burn subtitles into video',
      'embed captions in video',
      'srt to mp4',
      'hardcode subtitles',
      'soft subtitle track',
    ],
    features: [
      'Attach: soft mov_text track, video and audio stream-copied untouched',
      'Burn in: text rendered into the frames, visible in any player',
      'Language tag for the track (3-letter code, defaults to eng)',
      'The first .srt cues are parsed and shown before you run',
      'Honest fallback: if burn-in cannot render, the page says use Attach',
    ],
    howItWorks: [
      'Drop a video and the matching .srt — the first cues show below',
      'Pick Attach (soft track) or Burn in (re-encode)',
      'Run, preview the subtitled video, download',
    ],
    deviceNote: 'Attaching and burning run on your CPU in this tab via ffmpeg.wasm; the video and .srt never upload.',
  },
  {
    id: 'frames-to-video',
    name: 'Images to Video',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Turn 2–50 images into one slideshow video, letterboxed to a single frame size.',
    description:
      'Build a video from a stack of images: each picture is decoded with orientation honored, letterboxed onto a black canvas sized to the largest image\u2019s even-rounded dimensions, and encoded into one MP4 at your chosen pace — half a second to two seconds per frame. A proof strip shows the exact composited frames before the encode, because the sheet you see is the frame you get.',
    icon: 'images',
    intents: [
      'images to video',
      'photo slideshow maker',
      'make video from pictures',
      'png sequence to mp4',
      'image sequence to video',
      'frames to video',
      'slideshow from photos',
    ],
    features: [
      '2–50 images in, one even-sized shared frame out — letterboxed, centered',
      'EXIF orientation honored on decode, with an HTML-image fallback',
      'Half a second to 2 seconds per frame; the total runtime is shown',
      'Proof strip of the first composited frames before the encode',
      'yuv420p x264 CRF 20 MP4, web-optimized and player-safe',
    ],
    howItWorks: [
      'Drop 2–50 images — they are letterboxed and shown as a strip',
      'Pick the time each frame stays on screen',
      'Encode, preview the slideshow, download',
    ],
    deviceNote: 'Decoding, letterboxing and the encode run on your CPU in this tab via ffmpeg.wasm; the images never upload.',
  },
  {
    id: 'video-metadata',
    name: 'Remove Video Metadata',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Strip the tags and chapters a camera baked in — a remux, not a re-encode.',
    description:
      'Remove the personal metadata riding inside a video: title, author, creation date, comments, encoder lines and chapter lists are all dropped, while every video and audio stream is copied bit-for-bit into a fresh container. That makes it a remux, not a re-encode — playback is identical and the size is near-identical, with the before/after byte sizes printed on the result card.',
    icon: 'file-scan',
    intents: [
      'remove video metadata',
      'strip video tags',
      'delete creation date from video',
      'remove exif from video',
      'video privacy metadata',
      'clean mp4 metadata',
      'remove chapters from video',
    ],
    features: [
      'Drops global tags: title, author, creation date, comments, encoder lines',
      'Removes chapter lists while every stream is copied untouched',
      'Stream copy — quality bit-identical, size near-identical, seconds not minutes',
      'Keeps the container: MP4, WebM, MOV or MKV in, same out',
      'Before/after byte sizes printed on the result card',
    ],
    howItWorks: [
      'Drop a video — the probe plays it locally',
      'Run the scrub — one remux pass, no choices to make',
      'Check the before/after sizes, preview, download',
    ],
    deviceNote: 'The remux runs on your CPU in this tab via ffmpeg.wasm; the file never uploads.',
  },
  {
    id: 'video-watermark',
    name: 'Video Watermark',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Stamp text or a logo onto a video — proof frame first, encode second.',
    description:
      'Brand a video with a text stamp or a logo image. The stamp is rendered on a transparent canvas sized to your video, composited onto a real frame grabbed from your file as a proof before any encoding, then overlaid and re-encoded once. Text sizes as a share of video height, logos keep their aspect ratio, and position, opacity and margin are remembered between visits — the logo file never is.',
    icon: 'stamp',
    intents: [
      'add watermark to video',
      'video watermark maker',
      'stamp logo on video',
      'add text to video',
      'brand a video',
      'put my logo on a clip',
      'watermark mp4',
    ],
    features: [
      'Text or logo stamps on a 9-position grid with opacity and margin controls',
      'Text scales with video height; logos keep their aspect ratio',
      'Proof frame rendered from your file BEFORE the encode runs',
      'The stamp becomes part of the picture — honest about that; audio is copied',
      'Settings persist between visits; the logo file never does',
    ],
    howItWorks: [
      'Drop a video (or record the sample clip) — the probe plays it locally',
      'Set the stamp: text or logo, size, position, opacity, margin',
      'Check the proof frame, stamp, preview, download',
    ],
    deviceNote: 'Stamping runs on your CPU in this tab via ffmpeg.wasm; the video and logo never upload.',
  },
  {
    id: 'gif-loop',
    name: 'GIF Loop Count',
    category: 'video',
    status: 'live',
    kind: 'instant',
    tagline: 'Change how many times a GIF repeats — lossless byte patch, no re-encode.',
    description:
      'Set an animated GIF to repeat forever, a fixed number of times, or stop after one pass — without re-encoding a single frame. The tool reads the file\u2019s bytes, reports the loop count it currently carries, and rewrites the Netscape loop block in place (inserting one when the file has none). No encode — the loop count is patched in the bytes; every other byte stays identical.',
    icon: 'frame',
    intents: [
      'change gif loop count',
      'make gif loop forever',
      'stop gif from looping',
      'gif play once',
      'edit gif loop',
      'gif infinite loop',
      'fix gif repeat count',
    ],
    features: [
      'Reports the current loop honestly: forever, N times, or no loop block',
      'Forever, fixed 1–100, or effectively once — all via the loop count field',
      'Lossless: every byte except the loop count is untouched',
      'Inserts a fresh loop block after the color table when the file has none',
      'Dimensions read from the logical screen descriptor and shown up front',
    ],
    howItWorks: [
      'Drop a GIF — its size, dimensions and current loop are read in the tab',
      'Pick Forever or a fixed count',
      'Patch, check the preview, download',
    ],
    deviceNote: 'A synchronous byte patch in this tab — no engine loads, nothing uploads.',
  },
]
