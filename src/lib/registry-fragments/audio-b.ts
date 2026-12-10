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

import type { AppDef } from '@/lib/registry'

const AUDIO_ACCEPTS = ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.flac', '.webm']

export const AUDIO_B_APPS: AppDef[] = [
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

export const AUDIO_B_SEO_TITLES: Record<string, string> = {
  spectrogram: 'Spectrogram Viewer — See Sound as a Picture',
  'audio-visualizer': 'Audio Visualizer — Export Your Music as a Video',
  'voice-notes': 'Voice Notes — Speech to Text in Your Browser',
  'tts-export': 'TTS File Export — Text to a Spoken WAV via AI',
}

export const AUDIO_B_SEO_DESCRIPTIONS: Record<string, string> = {
  spectrogram:
    'Turn any audio file into a real spectrogram in your browser — FFT computed in this tab, hover to read time, frequency and dB, export a PNG. Nothing uploads.',
  'audio-visualizer':
    'Record an animated video of your audio — bars, wave or dual ripple, teal, amber or monochrome, 720p or 1080p. Captured in real time here; nothing uploads.',
  'voice-notes':
    'Dictate notes with your browser\u2019s own speech engine and keep the transcript as a text file. Speech goes to your browser\u2019s vendor, never to ShareOnWeb\u2019s servers.',
  'tts-export':
    'Turn text into a spoken WAV with the AI gateway\u2019s voice packs. The text goes to the gateway once, is not stored, and the audio assembles in your browser.',
}
