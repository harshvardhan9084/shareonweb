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

import type { AppDef } from '@/lib/registry'

export const VIDEO_B_APPS: AppDef[] = [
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

export const VIDEO_B_SEO_TITLES: Record<string, string> = {
  'video-reverse': 'Reverse a Video — Play It Backwards, With Audio',
  'video-loop': 'Loop a Video — Repeat N Times or Boomerang It',
  'video-subtitles': 'Add Subtitles to a Video — Soft Track or Burn In',
  'frames-to-video': 'Turn Images Into a Video — Slideshow from Pictures',
  'video-metadata': 'Remove Video Metadata — Strip Tags and Chapters',
  'video-watermark': 'Add a Watermark to a Video — Text or Logo Stamp',
  'gif-loop': 'Change GIF Loop Count — Forever or Fixed, Lossless',
}

export const VIDEO_B_SEO_DESCRIPTIONS: Record<string, string> = {
  'video-reverse':
    'Play a video backwards in your browser. Picture and audio are reversed on this device via ffmpeg.wasm, with a preview of the reversed clip before download.',
  'video-loop':
    'Loop a video in your browser: repeat the whole file 2–5 times with instant stream copy, or boomerang it forward-then-backward with a re-encode. Nothing uploads.',
  'video-subtitles':
    'Add subtitles to a video in your browser: attach an .srt as a selectable soft track with stream copy, or burn the text into the frames with a re-encode.',
  'frames-to-video':
    'Turn 2 to 50 images into a slideshow video in your browser. Each picture is letterboxed to one frame size and encoded on this device — nothing uploads.',
  'video-metadata':
    'Remove a video\u2019s metadata in your browser: title, author, creation date, comments and chapters are stripped while every stream is copied untouched — a remux.',
  'video-watermark':
    'Watermark a video with text or a logo in your browser. A proof frame from your own file shows the stamp before the on-device encode runs. Nothing uploads.',
  'gif-loop':
    'Change a GIF\u2019s loop count in your browser — forever or a fixed number of repeats. A lossless byte patch with no re-encode; every other byte stays untouched.',
}
