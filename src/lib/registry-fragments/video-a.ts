// registry-fragments/video-a — batch A of the Q2 video category (8 tools).
//
// One fragment per build agent; the integrator spreads VIDEO_A_APPS into the
// catalog, merges the SEO maps, and reconciles the 'video' category literal
// (the AppCategory union gains 'video' in the same integration pass, so a
// type error on that literal alone is expected here and nothing else).
//
// Copy doctrine: intention-first taglines that read under the "Video" theme
// label, honest descriptions that mirror exactly what the on-device ffmpeg
// tools do, and SEO strings within their caps (title <= 55 chars, description
// 140-160). Icons use existing keys from the app-icon pool only.

import type { AppDef } from '@/lib/registry'

export const VIDEO_A_APPS: AppDef[] = [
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
]

export const VIDEO_A_SEO_TITLES: Record<string, string> = {
  'video-to-audio': 'Video to MP3 — Extract Audio as MP3, M4A or WAV',
  'video-mute': 'Remove Audio from Video — Mute MP4, WebM, MOV',
  'video-speed': 'Change Video Speed — Slow Motion and Fast Forward',
  'video-rotate': 'Rotate a Video — 90, 180 Degrees and Flip',
  'video-crop': 'Crop a Video — Keep Any Region in Your Browser',
  'video-resize': 'Resize Video — 1080p, 720p and SD Web Sizes',
  'video-fps': 'Change Video Frame Rate — Convert to 30 or 24 FPS',
  'video-join': 'Join Videos — Merge Clips in Your Browser',
}

export const VIDEO_A_SEO_DESCRIPTIONS: Record<string, string> = {
  'video-to-audio':
    'Extract audio from a video in your browser: MP3 at 320, 192 or 128 kbps, AAC M4A or WAV. The track is demuxed on-device — duration unchanged, nothing uploads.',
  'video-mute':
    'Mute a video by stripping its audio track with stream copy — no re-encode, seconds not minutes, quality unchanged. MP4, MOV, MKV and WebM keep their container.',
  'video-speed':
    'Speed a video up or down from 0.25x to 4x in your browser. Audio resamples to match or mutes; pitch shifts with speed. Proof preview before the encode runs.',
  'video-rotate':
    'Rotate a video 90 or 180 degrees, or flip it horizontally or vertically. A proof frame from your own file previews the result before the on-device encode.',
  'video-crop':
    'Crop a video to any region in your browser. Sizes are forced even for encoders, ratio presets center the crop, and a proof frame shows the kept region first.',
  'video-resize':
    'Resize a video to 1920, 1280, 854, 640 or 480 pixels wide with the aspect kept. Optional 30 or 24 fps retime. Honest warning when the target upscales.',
  'video-fps':
    'Convert a video to 60, 30, 24 or 15 fps on this device. Lower rates shrink the file; higher rates duplicate frames and add no detail. Audio is copied.',
  'video-join':
    'Join 2 to 6 video clips in your browser. Fast stream copy for matching files, or a letterboxed re-encode into the first clip\u2019s size. Nothing uploads.',
}
