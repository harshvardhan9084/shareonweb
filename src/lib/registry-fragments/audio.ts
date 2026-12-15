// registry-fragments/audio — the audio category's catalog entries,
// merged from the audio family's Q5 batches (A + B). SEO copy lives in
// seo.ts.

import type { AppDef } from '@/lib/registry'

// registry-fragments/audio-a — batch A of the audio category's Q5 expansion
// (4 tools). One fragment per build agent; the integrator spreads
// AUDIO_APPS into the catalog, merges the SEO maps, and wires the tool
// map. All four are instant, on-device ffmpeg.wasm tools: the audio bytes
// never leave the tab, only control settings persist (sow-<slug>-settings-v1),
// and each page shows the real decoded waveform before any encode.
//
// Copy doctrine (matching video-a.ts): intention-first taglines that read
// under the "Audio & Sound" theme label, honest descriptions that name caps
// and privacy plainly, icons within the existing app-icon key pool.


// registry-fragments/audio-b — batch B of the audio family (4 tools).
//
// One fragment per build agent; the integrator spreads AUDIO_B_APPS into the
// catalog and merges the SEO maps. Copy doctrine matches ai.ts and video-b.ts
// exactly: intention-first taglines under the 90-char cap, honest
// descriptions that mirror what the tools actually do, SEO strings within
// their caps (title <= 55 chars, description 140-160), and icons from the
// existing app-icon pool only.
//
// Data-flow honesty per tool: spectrogram, audio-visualizer and voice-notes
// are on-device / browser-engine tools and say so; tts-export carries the
// ai + serverAssisted register from ai.ts (NOT on-device, says so
// everywhere, nothing stored).


const AUDIO_ACCEPTS = ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac', '.webm']

export const AUDIO_APPS: AppDef[] = [
  {
    id: 'ringtone-trimmer',
    name: 'Ringtone Trimmer',
    category: 'audio',
    status: 'live',
    kind: 'instant',
    tagline:
      'Cut a ringtone out of any song — drag the exact region on the waveform, add edge fades, export M4A, MP3 or WAV.',
    description:
      'A ringtone is a cut with clean edges, and this tool shows the cut before it happens: the real decoded waveform is drawn in the tab, you drag the region (or tap a 15, 20, 30 or 40-second preset centered on your selection or the middle of the file), optional fade-in and fade-out soften both ends, and ffmpeg.wasm cuts exactly what is highlighted — on your CPU, in this tab. The result plays in the tab before the download button matters. Exports M4A (AAC 256 kbps) for phone ringtone slots, MP3 (320 kbps) or WAV. The page caps input at 300 MB because the job holds the file in memory several times over — desktop ffmpeg handles anything bigger. Files never leave the tab; only the format, length and fade choices are remembered.',
    icon: 'audiolines',
    intents: [
      'make a ringtone from a song',
      'ringtone cutter online',
      'trim audio online',
      'iphone ringtone maker m4a',
      'cut mp3 ringtone 30 seconds',
      'song snippet cutter',
      'audio clip cutter free',
      'create ringtone from mp3',
    ],
    features: [
      'Drag the region on the real decoded waveform — the cut is the selection you see',
      'Length presets 15 / 20 / 30 / 40 s, centered on your selection or the middle of the file',
      'Optional fade-in and fade-out edges at 0.5, 1 or 2 s each',
      'Exports M4A (AAC 256 kbps), MP3 (320 kbps) or WAV',
      'Plays the exact exported ringtone in the tab before download',
      '300 MB input cap stated plainly, with the memory reason',
      'Format, length preset and fade choices remembered in sow-ringtone-trimmer-settings-v1 — never the files',
    ],
    howItWorks: [
      'Drop an audio file (or synthesize the sample) — the waveform draws from the decoded bytes',
      'Drag the region or tap a length preset; add edge fades if you want them',
      'Cut, listen to the export in the tab, download',
    ],
    deviceNote: 'ffmpeg.wasm cuts and re-encodes on your CPU in this tab; the audio never uploads.',
    accepts: ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac', '.webm'],
  },
  {
    id: 'audio-normalizer',
    name: 'Audio Normalizer',
    category: 'audio',
    status: 'live',
    kind: 'instant',
    tagline:
      'Bring recordings to one even loudness — the target chosen in plain language, the change proven in numbers.',
    description:
      "Quiet voice memos, jumpy interview levels, a demo that whispers — this tool re-levels audio to a loudness target with ffmpeg's loudnorm filter, entirely in this tab. Three targets in plain language: \u221216 LUFS for podcast delivery, \u221214 LUFS for streaming platforms, \u221223 LUFS for broadcast. The proof is measured, not claimed: before the run the source is decoded and measured (RMS level and peak level in dBFS), after the run the export is measured the same way, and a before/after table shows exactly what moved — with an honest unit note, since dBFS is not LUFS. Exports M4A (AAC 256 kbps), MP3 (320 kbps) or WAV. The 300 MB cap keeps the tab honest; files never leave it, and only the target and format are remembered.",
    icon: 'audiolines',
    intents: [
      'normalize audio loudness',
      'make audio louder online',
      'loudness normalization tool',
      'fix quiet voice recording',
      'podcast loudness -16 lufs',
      'even out audio volume',
      'ebu r128 normalize audio',
      'audio volume leveler free',
    ],
    features: [
      'Three targets in plain language: \u221216 LUFS (podcast), \u221214 LUFS (streaming), \u221223 LUFS (broadcast)',
      'ffmpeg loudnorm with a \u22121.5 dBTP true-peak ceiling and LRA 11',
      'Before/after table measured from the real bytes: RMS level and peak level in dBFS',
      'Honest units note: dBFS measurements, not claimed LUFS readings',
      'Exports M4A (AAC 256 kbps), MP3 (320 kbps) or WAV',
      'Plays the normalized export in the tab before download',
      'Target and format remembered in sow-audio-normalizer-settings-v1 — never the files',
    ],
    howItWorks: [
      'Drop an audio file (or synthesize the sample) — it is decoded and measured in the tab',
      'Pick the loudness target and export format',
      'Run, read the before/after table, listen, download',
    ],
    deviceNote: 'ffmpeg.wasm runs loudnorm on your CPU in this tab; the audio never uploads.',
    accepts: ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac', '.webm'],
  },
  {
    id: 'audio-fade',
    name: 'Fade In/Out',
    category: 'audio',
    status: 'live',
    kind: 'instant',
    tagline: 'Fade a clip in and out with the exact curve drawn over the real waveform before you encode.',
    description:
      'A fade should be a curve you choose, not a guess you hope for. Set fade-in and fade-out lengths (0\u201310 s each) and one of four curves — linear, logarithmic, exponential or quarter-sine (ffmpeg\u2019s tri, log, exp and qsin) — and the envelope is drawn over the real decoded waveform on the real timeline, live, before anything encodes: the rise and fall you see is the shape the encoder applies. Fades longer than the clip are trimmed to fit its real duration, and the result says so. Export WAV or MP3 (320 kbps) and play the result in the tab before download. Runs on ffmpeg.wasm on your CPU; the 300 MB cap is stated with its reason, and only the durations, curve and format are remembered.',
    icon: 'audiolines',
    intents: [
      'add fade to audio',
      'fade out song online',
      'fade in mp3',
      'audio fade in and out tool',
      'smooth ending for a track',
      'fade music clip online',
      'add fade to wav',
    ],
    features: [
      'Fade-in and fade-out lengths from 0 to 10 s, set independently',
      'Four curves: linear, logarithmic, exponential, quarter-sine (ffmpeg tri / log / exp / qsin)',
      'Live envelope proof — the curve is drawn over the real waveform on the real timeline before the encode',
      'Fade lengths beyond the clip are trimmed to fit, stated in the result',
      'Exports WAV or MP3 (320 kbps)',
      'Plays the faded export in the tab before download',
      'Durations, curve and format remembered in sow-audio-fade-settings-v1 — never the files',
    ],
    howItWorks: [
      'Drop an audio file (or synthesize the sample) — the waveform draws from the decoded bytes',
      'Set the fade lengths and curve — the envelope updates live on the waveform',
      'Run, listen to the faded export, download',
    ],
    deviceNote: 'ffmpeg.wasm applies the fades on your CPU in this tab; the audio never uploads.',
    accepts: ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac', '.webm'],
  },
  {
    id: 'voice-changer',
    name: 'Voice Changer',
    category: 'audio',
    status: 'live',
    kind: 'instant',
    tagline:
      'Shift a voice to Deep, Monster, Chipmunk or Squeaky — tempo-compensated, previewed in the tab, exported on-device.',
    description:
      'Move a voice \u221212 to +12 semitones with one slider, or tap a named preset: Deep (\u22126), Monster (\u221210), Chipmunk (+8), Squeaky (+12). The shift is tempo-compensated — asetrate retunes the samples and atempo stretches time back — so the exported file keeps the original duration, with the math shown on the page. The in-tab preview is honest about being approximate: it plays the samples at the shifted rate through Web Audio, so pitch and speed both move, and the page says exactly that before you press Start (nothing auto-plays). The export is the exact shifted audio as WAV or MP3 (320 kbps). The 300 MB cap is stated with its reason; ffmpeg.wasm on your CPU, nothing uploads, and only the semitones and format are remembered.',
    icon: 'audiolines',
    intents: [
      'change voice pitch online',
      'deep voice effect',
      'chipmunk voice maker',
      'monster voice changer',
      'voice pitch shifter',
      'semitone pitch shift audio',
      'make my voice deeper',
      'voice changer online free',
    ],
    features: [
      'Pitch shift \u221212 to +12 semitones on a custom slider',
      'Named presets: Deep \u22126, Monster \u221210, Chipmunk +8, Squeaky +12',
      'Tempo-compensated shift (asetrate + atempo) — duration unchanged, stated with the math',
      'Approximate in-tab preview, labeled honestly; Start/Stop only, never auto-play',
      'Exports WAV or MP3 (320 kbps); plays the exact export before download',
      '300 MB input cap stated plainly, with the memory reason',
      'Semitones and format remembered in sow-voice-changer-settings-v1 — never the files',
    ],
    howItWorks: [
      'Drop an audio file (or synthesize the sample) — the waveform draws from the decoded bytes',
      'Pick a preset or drag the semitone slider; preview in the tab if you want a feel first',
      'Export, listen to the shifted file, download',
    ],
    deviceNote:
      'Preview and encode run on your CPU in this tab (Web Audio + ffmpeg.wasm); the audio never uploads.',
    accepts: ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac', '.webm'],
  },

  {
    id: 'spectrogram',
    name: 'Spectrogram Viewer',
    kind: 'instant',
    category: 'audio',
    status: 'live',
    tagline: 'See any sound as a picture — frequencies over time, computed in this tab.',
    description:
      'Turn a sound into the picture engineers read: a real spectrogram with time running left to right, 0 Hz at the bottom and the Nyquist limit at the top, painted through a hand-rolled radix-2 FFT with a Hann window and your choice of 1024, 2048 or 4096-point frames. Three colormaps (a perceptual magma ramp, grayscale, teal-to-amber) map −90 to −10 dB full scale, and the floor is stated rather than hidden. Hover the canvas to read the exact time, frequency and level under the pointer, play the file with a playhead line sweeping the spectrogram in sync, and export the picture as a PNG. Everything — decode, transform, render, export — is computed in this tab from your file; nothing leaves the browser.',
    icon: 'audiolines',
    intents: [
      'spectrogram generator',
      'view audio frequencies',
      'audio frequency analyzer',
      'see sound as a picture',
      'spectrogram of a song',
      'audio spectrum viewer',
      'fft spectrogram online',
      'what does my audio look like',
    ],
    features: [
      'Real radix-2 FFT with a Hann window — no library, computed on this CPU',
      'Frame size 1024, 2048 or 4096: finer frequency detail vs finer time detail',
      'Three colormaps — perceptual magma, grayscale, teal-to-amber — mapping −90 to −10 dB',
      'Hover readout of exact time, frequency and level at the pointer',
      'Playback with a playhead line synced across the spectrogram',
      'One-click PNG export of the exact canvas you are looking at',
      'Sample audio synthesized in the tab, so you can try it before offering a file',
    ],
    howItWorks: [
      'Drop an audio file (or synthesize the sample) — it decodes in this tab',
      'Pick a frame size and colormap; the spectrogram recomputes in place',
      'Hover to read it, play it with the synced playhead, export the PNG',
    ],
    deviceNote: 'The FFT and the rendering run on your CPU in this tab; the file never uploads.',
    accepts: AUDIO_ACCEPTS,
  },
  {
    id: 'audio-visualizer',
    name: 'Audio Visualizer Export',
    kind: 'instant',
    category: 'audio',
    status: 'live',
    tagline: 'Record your music into an animated video — bars, a wave line or a dual ripple.',
    description:
      'Turn a track into a shareable music video: a live AnalyserNode drives the canvas through your chosen style (frequency bars, a wave line, or a mirrored dual ripple) in teal, amber or monochrome at 720p or 1080p, while the canvas and the audio are captured together and written by MediaRecorder into one WebM. The page is honest about the physics: the capture runs in real time, so a three-minute track takes three minutes, with a live elapsed counter and a Stop button that finalizes early. Nothing auto-starts — playback and capture begin only when you press Generate, and the audio plays out loud so you hear exactly what is being recorded.',
    icon: 'audiolines',
    intents: [
      'music visualizer video',
      'audio visualizer maker',
      'make a video of my song',
      'waveform video export',
      'sound bars video',
      'audio spectrum video',
      'visualize audio and download',
      'podcast clip with waveform',
    ],
    features: [
      'Bars, wave line or dual ripple — drawn from a live AnalyserNode',
      'Teal, amber or monochrome themes on a dark stage',
      '720p or 1080p canvas; what you preview is what gets recorded',
      'WebM capture (VP8/Opus preferred) with an honest codec fallback chain',
      'Real-time capture, stated plainly: elapsed and total, Stop finalizes early',
      'Re-runs tear the previous capture down cleanly — no leaked tracks or nodes',
    ],
    howItWorks: [
      'Drop an audio file (or synthesize the sample) — the still preview shows your style',
      'Press Generate: the track plays and the canvas records in real time',
      'Stop or let it finish, preview the WebM, download',
    ],
    deviceNote:
      'Needs a browser with MediaRecorder and canvas capture (Chrome, Edge, Firefox do). The drawing and the recording run in this tab; the file never uploads.',
    accepts: AUDIO_ACCEPTS,
  },
  {
    id: 'voice-notes',
    name: 'Voice Notes',
    kind: 'instant',
    category: 'audio',
    status: 'live',
    tagline: 'Dictate notes with the browser\u2019s own speech engine — autosaved as you speak.',
    description:
      'Speak a note instead of typing it. The page runs the browser\u2019s own Web Speech API: words land in an editable transcript as they finalize, with interim text shown separately while you are mid-sentence. The transcript autosaves in this browser, so a reload keeps it, and copies or downloads as a .txt with one click. The data flow is stated exactly: recognition runs in the browser\u2019s speech engine — on Chrome that is the browser vendor\u2019s service — so spoken audio goes there, never to ShareOnWeb. A live mic-level meter runs beside it (opened as its own mic stream, honestly labeled), and an optional toggle records the audio to a WebM in this tab \u2014 decidable only before you start, never mid-session.',
    icon: 'mic',
    intents: [
      'speech to text notes',
      'voice memo to text',
      'dictate notes online',
      'voice notes free',
      'voice typing notepad',
      'talk to type',
      'transcribe speech in browser',
      'record a note and get text',
    ],
    features: [
      'Continuous dictation with interim text shown separately from finalized words',
      'Editable mid-session — the transcript is an ordinary textarea',
      'Autosaved in this browser (sow-voice-notes-draft-v1); copy or download as .txt',
      'Eleven languages, with availability depending honestly on the browser',
      'Live mic-level meter, labeled as its own second mic stream',
      'Optional WebM audio capture — toggled before starting, written in this tab',
      'Plain-language alert on browsers without speech recognition; typing still works',
    ],
    howItWorks: [
      'Pick a language, toggle the audio copy if you want it, press Start',
      'Speak — finals land in the transcript, interim words show below it',
      'Edit as you like, then copy, download the .txt, and the WebM if recorded',
    ],
    deviceNote:
      'Needs a browser with the Web Speech API (Chrome, Edge and other Chromium browsers have it; Firefox and Safari do not today) and microphone permission. Recognition runs in the browser\u2019s own speech engine — on Chrome that is the browser vendor\u2019s service, so spoken audio goes there, not to ShareOnWeb.',
  },
  {
    id: 'tts-export',
    name: 'TTS File Export',
    kind: 'instant',
    category: 'audio',
    status: 'live',
    ai: true,
    serverAssisted: true,
    tagline: 'Turn text into a spoken WAV file via the AI gateway — seven voice packs.',
    description:
      'Get speech as a file, not just playback: write up to 4,000 characters, pick one of the gateway\u2019s seven voice packs (tongtong, chuichui, xiaochen, jam, kazi, douji, luodo) and a speed from half to double, and the AI gateway speaks it in sentence-boundary chunks that this tab decodes and stitches into one downloadable WAV. This tool is the honest kind and says so everywhere: the text travels to the AI gateway for the one run you trigger — encrypted, used to speak, nothing stored — and the free daily quota applies. Quality varies by language; these voices are the gateway\u2019s speech packs, characterized in one word each rather than oversold. For on-device playback-only reading, the browser\u2019s own TTS reader does that without sending anything anywhere.',
    icon: 'speech',
    intents: [
      'text to speech file',
      'tts wav download',
      'convert text to audio file',
      'ai voice generator',
      'text to speech free no login',
      'make spoken audio from text',
      'narrate a script to wav',
      'voice over from text',
    ],
    features: [
      'Seven voice packs with one-word honest characterizations — no overselling',
      'Speed from 0.5\u00d7 to 2\u00d7 in 0.1 steps, with the live value shown',
      'Live character counter against the 4,000-per-run cap and the 4-chunk limit',
      'Chunks decoded and assembled into one WAV in this tab; mono/stereo handled',
      'Elapsed timer and honest pacing line while it works — no fake percent',
      'Free daily AI quota meter with the midnight-UTC reset; a Via line names the voice',
      'Voice and speed remembered in sow-tts-export-settings-v1; the text never is',
    ],
    howItWorks: [
      'Write the words (up to 4,000 characters) and pick a voice pack and speed',
      'Generate: the text goes to the AI gateway once, spoken chunk by chunk',
      'The WAV assembles in this tab, plays here, then downloads',
    ],
    deviceNote:
      'Not fully on-device by nature: the text goes to the AI gateway for the one run you trigger, and nothing is stored. The free daily AI quota applies, and the meter shows what is left.',
  },
]
