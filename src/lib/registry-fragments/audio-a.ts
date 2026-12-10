// registry-fragments/audio-a — batch A of the audio category's Q5 expansion
// (4 tools). One fragment per build agent; the integrator spreads
// AUDIO_A_APPS into the catalog, merges the SEO maps, and wires the tool
// map. All four are instant, on-device ffmpeg.wasm tools: the audio bytes
// never leave the tab, only control settings persist (sow-<slug>-settings-v1),
// and each page shows the real decoded waveform before any encode.
//
// Copy doctrine (matching video-a.ts): intention-first taglines that read
// under the "Audio & Sound" theme label, honest descriptions that name caps
// and privacy plainly, icons within the existing app-icon key pool.

import type { AppDef } from '@/lib/registry'

export const AUDIO_A_APPS: AppDef[] = [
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
]

export const AUDIO_A_SEO_TITLES: Record<string, string> = {
  'ringtone-trimmer': 'Ringtone Trimmer — Cut a Song into a Ringtone',
  'audio-normalizer': 'Audio Normalizer — Even Loudness in Your Browser',
  'audio-fade': 'Fade In/Out — Add Fades to Audio in Your Browser',
  'voice-changer': 'Voice Changer — Shift Voice Pitch in Your Browser',
}

export const AUDIO_A_SEO_DESCRIPTIONS: Record<string, string> = {
  'ringtone-trimmer':
    'Cut a ringtone from any song in your browser: drag the region on the real waveform, add edge fades, export M4A, MP3 or WAV. On-device, nothing uploads.',
  'audio-normalizer':
    'Normalize audio loudness to \u221216, \u221214 or \u221223 LUFS with ffmpeg loudnorm, on your device. A real before/after RMS and peak table proves the change.',
  'audio-fade':
    'Add fade-in and fade-out to any audio clip with linear, log, exponential or quarter-sine curves, drawn over the waveform live. WAV or MP3, nothing uploads.',
  'voice-changer':
    'Shift a voice \u221212 to +12 semitones with Deep, Monster, Chipmunk and Squeaky presets. Tempo-compensated, previewed in-tab, exported on-device.',
}
