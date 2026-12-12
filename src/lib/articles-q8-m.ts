import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch M — ringtone-trimmer, audio-normalizer, audio-fade,
// voice-changer, spectrogram. Depth pattern follows the Q7 benchmark: what
// the tool is for, how it works inside the browser, step by step, choosing
// the settings, when it beats the alternatives, honest limits, what happens
// to your content, details worth knowing. Every fact traces to the registry
// entry or the component code.

export const ARTICLES_Q8_M: Record<string, AppArticle> = {
  // ------------------------------------------------------- ringtone-trimmer
  'ringtone-trimmer': {
    lede: [
      'Ringtone Trimmer cuts the exact seconds you want out of any song and hands them back as a ringtone file: the real decoded waveform is drawn in the tab first, you drag the region on it — or tap a 15, 20, 30 or 40-second preset centered where you want — add optional fade-in and fade-out edges at 0.5, 1 or 2 seconds, and export M4A (AAC 256 kbps) for phone ringtone slots, MP3 (320 kbps) or WAV. The cut is the highlighted selection, and a synthesized sample clip lets you try the loop before offering a file of your own.',
      'Everything happens on this device: ffmpeg.wasm does the cutting and re-encoding on your CPU, the result plays in the tab before the download button matters, and the audio never uploads. The page caps input at 300 MB and states the reason — the job holds the file in memory several times over — while desktop ffmpeg handles anything bigger. Only the format, length preset and fade choices are remembered between visits; never the files.',
    ],
    sections: [
      {
        heading: 'What the Ringtone Trimmer is for',
        paragraphs: [
          'A ringtone is a cut with clean edges: a short, self-contained slice of audio a phone can replay in a loop. What separates a ringtone that sounds deliberate from one that sounds clipped is everything around the scissors — where the region starts and ends, whether the ends fade instead of stopping dead, and whether the file lands in a format the phone accepts. This page exists to get all three right, and to show the cut before it happens.',
          'The waveform is the interface. Drop a song, watch it decode, and drag across the part everyone recognizes — the chorus hook, the riff, the two lines that make people reach for the phone. The length presets (15, 20, 30 and 40 seconds) place a region for you, centered on a selection you have already made or on the middle of the file until you drag one. Fades are two toggles with three durations each, and the export formats are labeled with their bitrates so nothing is a mystery at download time.',
          'The jobs it fits are the everyday ones: a ringtone from a favorite song, an alert tone cut from a voice memo, a snippet to send a friend who will make it their own, an uncompressed WAV cut for an editor. One file in, one file out, and the region on screen is the region in the file.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The proof rule comes first: the waveform is drawn from the real decoded audio, not a thumbnail. Dropping a file hands its bytes to the browser’s own decoder — AudioContext.decodeAudioData, on a shared audio context the site’s audio tools reuse — and the decoded samples are painted as the waveform. A second, deferred decode reads the duration so a default region, the middle 30 seconds, can be placed before you ever drag; that default is discarded if you touch the region first.',
          'The cut itself runs on ffmpeg.wasm, an engine fetched once (about 32 MB) and cached after that. The tool seeks the input to your region’s start before decoding (-ss before -i), limits the read to the region’s length, and drops video with -vn. Fades ride ffmpeg’s afade filter, timed from the cut’s own beginning — timestamps restart at zero after a seek, so the fade-out lands at the end of the selection, not somewhere inside the original song. Each format maps to a real codec: AAC at 256 kbps for M4A, libmp3lame at 320 kbps for MP3, PCM 16-bit for WAV.',
          'The result is a blob in this tab, and the result panel plays the exact export before the download button matters. Progress is a percentage bar with its own honesty note — single-threaded on your CPU — and a Cancel button is available for the whole run.',
        ],
      },
      {
        heading: 'Step by step: drop, drag, cut',
        paragraphs: [
          'Drop an audio file onto the zone; the hint names the formats — MP3, M4A, WAV, AAC, OGG, FLAC or WebM — and says the file stays on this device. The waveform draws as it decodes and a region appears around the middle 30 seconds, so there is always something to cut. The line under the presets reads your selection back: “Selection 0:45.0 → 1:15.0 (30.0 s) — presets re-center on it.”',
          'Adjust by dragging the region’s edges, or tap a length preset to re-place it. Under “Length preset” sit the four pills; under “Edge fades”, the Fade in and Fade out toggles each reveal 0.5 s, 1 s and 2 s pills when switched on, with a note that fades longer than the selection are trimmed to fit; under “Export format”, pick M4A (AAC 256 kbps), MP3 (320 kbps) or WAV (PCM 16-bit).',
          'Press “Cut ringtone”. On the first run the engine loads — fetched once, then cached — progress ticks, and the result card appears with the span in its note: “M4A (AAC 256 kbps) — 0:45.0 to 1:15.0 of the source, fade-in and fade-out applied. Listen before you download.” Play it; if the seam sounds wrong, drag and cut again. Nothing downloads until you say so.',
        ],
      },
      {
        heading: 'Choosing the settings that shape the cut',
        paragraphs: [
          'Length first. The presets exist because ringtone slots have conventions: 30 seconds is the tool’s default and the common choice, 15 and 20 suit alert tones, and 40 matches the long-standing ceiling for iPhone ringtones. Presets re-center on whatever is already selected, so the reliable loop is: drag roughly where the hook lives, tap a preset, drag the edges to taste.',
          'Fades decide whether the loop sounds intentional. A ringtone restarts on the phone, and a hard stop at full volume is exactly the seam a one-second fade-out smooths; a short fade-in keeps the first ring from starting on a clipped attack. The three durations are 0.5, 1 and 2 seconds, trimmed to fit a shorter selection. One honest detail: the trimmer’s fades take no curve choice — they ride ffmpeg’s default linear ramp. Where the shape of the fade matters, the Fade In/Out tool on this site is the one with the curve picker.',
          'Format decides where the file can go. M4A (AAC 256 kbps) is what iPhone ringtone slots expect, and the default here. MP3 (320 kbps) is the every-device choice — Android ringtone pickers, messaging apps, editing chains. WAV (PCM 16-bit) is uncompressed and meant for further work rather than a phone. Nothing changes pitch or speed; this is a cut, not a remix.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based ringtone cutters — the mp3cut.net school of site — do the same job at a different price: your song travels to a stranger’s server, waits in a queue, and comes back through ad rails. Audacity is the honest heavyweight — it trims, fades, normalizes, layers and batch-exports, and it is the better tool once a job stops being one cut — but it wants an install and a learning session, and for the single-cut job this page exists for, the browser loop is shorter — no project file, no export dialog. The phone itself is not a cutter: Android takes any audio file its ringtone picker is pointed at, iPhones want M4A in place via GarageBand or a sync, and neither trims a song for you. Against all three, this tool keeps the bytes on your device and the loop tight. Where it fits:',
        ],
        list: [
          'A ringtone from a song you would rather not upload anywhere',
          'A short alert tone cut from a voice memo or a video soundtrack',
          'A quick cut on a locked-down work machine or a phone, where nothing installs',
          'A WAV cut for an editor, with the exact region proven on screen',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 300 MB input cap is the cost of holding everything in this tab: the file is read into memory, decoded for the waveform, and handed to the encoder, so one song exists here several times over. Over-cap files are named and refused with the reason, not accepted and choked on. Bigger jobs belong to desktop ffmpeg or Audacity first.',
          'Decoding is the browser’s job, and browsers differ: MP3, WAV, AAC/M4A and WebM decode nearly everywhere, while FLAC and OGG support varies by browser and platform. If the waveform never draws, the format is the suspect — try a WAV or MP3 copy of the same audio. Engine trouble reports itself: “Engine failed to load. Reload the page and try again — the engine loads once, then comes from cache.”',
          'Two refusals are by design. A region shorter than 0.08 seconds is rejected with “Drag a region on the waveform first — or tap a length preset to place one.” A Cancel mid-run is honest about its consequence: “Canceled — the engine reloads on the next run.” Long files take real time because the engine is single-threaded; the progress line says so.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Cutting and encoding run on your CPU in this tab via ffmpeg.wasm — the audio never uploads. The browser’s network tab can prove it: after the page and the one-time engine fetch (about 32 MB, then cached), nothing moves. The song, the selection and the result exist only in this tab; closing it erases everything except the settings.',
          'What the tool remembers is deliberately small: format, length preset and fade choices, stored in this browser under sow-ringtone-trimmer-settings-v1 so the next visit starts where the last left off. The audio file itself is never persisted — not in storage, not on a server, nowhere.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Ringtone length is convention, not physics: 30 seconds is the common default slot, 40 seconds is the long-standing ceiling for iPhone ringtones, and alert tones live at 15–20. Phones replay the file in a loop, so the end flows back into the start — which is why a fade-out on the last second does more for the result than any amount of precise trimming at the front.',
          'The formats map to real codecs, stated on the pills: AAC 256 kbps in an M4A container for iPhone slots, MP3 320 kbps for everywhere else, WAV PCM 16-bit for further editing. Because the seek happens before the decode (-ss before -i), timestamps restart at zero inside the cut — which is why the fade-out is scheduled from the selection’s own start yet still lands exactly at its end.',
          'The minimum region is 0.08 seconds — small enough to catch only accidents. And the waveform you drag comes from the same kind of decode the export is judged against: if a file decodes badly in this browser, you see it on screen before cutting, not after assigning the ringtone.',
        ],
      },
    ],
  },

  // -------------------------------------------------------- audio-normalizer
  'audio-normalizer': {
    lede: [
      'Audio Normalizer brings a recording to one even loudness, with the target chosen in plain language: −16 LUFS for podcast delivery, −14 LUFS for streaming platforms, −23 LUFS for broadcast. The change is applied by ffmpeg’s loudnorm filter with a −1.5 dBTP true-peak ceiling and LRA 11, and it runs on your CPU in this tab. Quiet voice memos, jumpy interview levels, a demo that whispers — the tool re-levels them to the destination’s expectation.',
      'The proof is measured, not claimed. Before the run, the source is decoded and measured — RMS level and peak level in dBFS; after the run, the export is measured the same way, and a before/after table shows exactly what moved, with an honest unit note: these are dBFS measurements of your real bytes, not LUFS readings. Exports M4A (AAC 256 kbps), MP3 (320 kbps) or WAV, plays the result in the tab before download, and never uploads the file.',
    ],
    sections: [
      {
        heading: 'What the Audio Normalizer is for',
        paragraphs: [
          'Loudness is not volume. Turning a file up in a player changes what you hear; changing the file’s loudness changes what every player, platform and listener gets. A voice memo recorded across a table sits far below a mastered track; an interview where one person leaned away from the microphone jumps and dips between speakers. Normalization moves the whole recording to a target level so it stops being the quiet one in the playlist.',
          'Destinations have expectations, and the three targets name them: podcast apps ask for about −16 LUFS, Spotify and YouTube aim for −14 on music and video, and European broadcast standardizes on −23 LUFS under EBU R128. Delivering at the destination’s target gives the platform less reason to re-level your file on the way through.',
          'What this is not: a compressor. Leveling moves the overall level; it does not flatten the distance between a whisper and a shout inside the recording. Dynamics stay dynamics, held within the loudness range the filter aims at.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Before anything encodes, the source is decoded with the browser’s own decoder and measured, sample by sample, across every channel: the squares of the samples are averaged into an RMS level, the largest absolute sample becomes the peak, and both are expressed in dBFS — decibels relative to digital full scale. Digital silence has no decibels, so it reads as “silence” in the table rather than a fake number.',
          'The change itself is ffmpeg’s loudnorm filter, run as one pass: integrated loudness aimed at your target (I), a true-peak ceiling of −1.5 dBTP (TP), and a loudness range target of 11 (LRA). The export is then decoded and measured exactly like the source, and the before/after table is filled from those two measurements — one from your original bytes, one from the export’s.',
          'If the export cannot be decoded for measurement, the table says so — “The export could not be decoded for measurement here.” — and the file itself stays ready to play and download. The engine (about 32 MB) is fetched once, cached, and runs single-threaded on your CPU with a progress bar and a Cancel button.',
        ],
      },
      {
        heading: 'Step by step: measure, level, prove',
        paragraphs: [
          'Drop an audio file — the zone says “Drop an audio file to level out” and lists MP3, M4A, WAV, AAC, OGG, FLAC and WebM, with the reminder that the file stays on this device. The waveform of the decoded source appears as the proof surface, before anything runs.',
          'Pick the target under “Target loudness”: −16 LUFS, −14 LUFS or −23 LUFS, with a hint line beneath each — “Podcast — the loudness most podcast apps ask for.”, “Streaming — what Spotify and YouTube aim for on music and video.”, “Broadcast — the EBU R128 standard for TV in much of Europe.” Pick the format under “Export format”; a note points out that one-pass loudnorm measures and corrects integrated loudness in a single run.',
          'Press “Normalize”. The table appears first with the source measured — RMS level and peak level, Before — and the After column fills once the export has been decoded and measured, with values like “−23.4 dBFS” or “silence”. The result card names what loudnorm targeted — “loudnorm targeted −16 LUFS with a −1.5 dBTP ceiling (LRA 11). Listen before you download.” — and the download is named after your file, with -normalized appended.',
        ],
      },
      {
        heading: 'Choosing the settings that decide the target',
        paragraphs: [
          'Pick the target by destination, not by taste. Making a podcast episode: −16. Publishing music or video where platforms will normalize anyway: −14 matches what Spotify and YouTube aim for. Delivering to European broadcast: −23, the R128 standard. If in doubt, −16 is the default and a sensible level for spoken content.',
          'The ceiling matters as much as the target. −1.5 dBTP leaves headroom so the encoding step — MP3 and AAC can overshoot their sample peaks when decoded — cannot clip the result. LRA 11 asks loudnorm to keep the recording’s internal loudness spread near 11 LU, which preserves dynamics instead of ironing them flat.',
          'Formats follow the destination too: MP3 (320 kbps) is the default and plays everywhere; M4A (AAC 256 kbps) suits phone and podcast workflows; WAV (PCM 16-bit) hands the leveled audio to further editing uncompressed. Loudness work is re-encoding work — the file is decoded, filtered and re-encoded — so a lossless source saved as MP3 has accepted one lossy generation.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload normalizers re-level your audio on someone else’s server, behind queues and size caps, and the file — sometimes the private kind, like an interview — leaves your machine to get louder. Audacity is the better instrument for anything beyond single-file leveling: its Loudness Normalization effect offers two-pass precision, batch processing through macros, and an editor around it, at the cost of an install and a learning session. Phone editors can raise volume but rarely say to what — and a number you cannot read is not a target. The other honest alternative is doing nothing and letting the platform normalize: workable, but you do not choose the target, and a very quiet source gets boosted with more artifacts than a clean re-level would have added. Against all of those, this page keeps the bytes on your device, and the proof is arithmetic you can read. Where the shape fits:',
        ],
        list: [
          'A voice memo made audible before it is sent',
          'An interview leveled to podcast delivery at −16 LUFS',
          'A demo brought to −14 before it meets a platform’s normalizer',
          'One file, measured, leveled, proven, downloaded',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 300 MB input cap is stated with its reason: the job holds the file in memory — decoded for the before measurement, decoded again for the after measurement — so very large sources are refused by name rather than half-processed. Split long recordings first.',
          'Decoding depends on the browser: MP3, WAV, AAC/M4A and WebM are broadly supported; FLAC and OGG vary. A file the browser cannot decode fails before any processing, which is the failure mode working as intended — better than a normalizer that guesses.',
          'Two honest-table edge cases are worth knowing. Pure digital silence shows “silence” rather than an impossible decibel figure. And if the export itself cannot be decoded for the After measurement, the table prints the reason and leaves the file playable — the leveling happened; only the proof row is missing. Long files take real time on the single-threaded engine; the progress bar says so.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Normalizing and encoding run on your CPU in this tab via ffmpeg.wasm — the audio never uploads. The measurements are taken from the decoded bytes of your actual file and export, in this tab. The browser’s network tab will show the page and the one-time engine fetch, and nothing else.',
          'Only the loudness target and format are remembered between visits, stored in this browser under sow-audio-normalizer-settings-v1. The audio itself is never persisted — not in storage, not on a server.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'LUFS and dBFS measure different things. LUFS (loudness units, full scale) is an integrated, frequency-weighted, gated measure of perceived loudness — the thing platforms standardize on. dBFS is a raw level relative to digital full scale. The table measures dBFS from the real bytes because that is what this page can compute honestly; loudnorm is the filter that aims at the LUFS target. The page states the distinction rather than laundering one into the other.',
          'Peak normalization — the older approach — raises the highest sample to a ceiling and everything else proportionally; it cannot make two differently-dynamic recordings equally loud, because loudness lives in averages, not peaks. Loudness normalization targets perceived loudness, which is why a leveled voice memo and a mastered song can land at the same target while their peaks differ.',
          'The −1.5 dBTP ceiling exists because lossy codecs overshoot: decoding an MP3 or AAC can push peaks above the encoded level, so delivery standards cap true peak below full scale. LRA — loudness range — measures how much the material’s loudness varies; 11 LU is room for dynamics without leaving the quiet parts inaudible.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- audio-fade
  'audio-fade': {
    lede: [
      'Fade In/Out does one job with unusual candor: fade a clip in and out with the exact curve drawn over the real waveform before anything encodes. Set fade-in and fade-out lengths from 0 to 10 seconds each, choose one of four curves — linear, logarithmic, exponential or quarter-sine (ffmpeg’s tri, log, exp and qsin) — and the rise and fall you see is the shape the encoder applies.',
      'The envelope is a filled shape drawn over the decoded waveform on the file’s real timeline, redrawn live on every slider and curve change, so a fade stops being a guess you hope for. Fades longer than the clip are trimmed to fit its real duration, and the result says so. Export WAV (PCM 16-bit) or MP3 (320 kbps), play the faded file in the tab before download; ffmpeg.wasm on your CPU, a 300 MB cap stated with its reason, and nothing uploads.',
    ],
    sections: [
      {
        heading: 'What Fade In/Out is for',
        paragraphs: [
          'A hard edge is a sound nobody chose: a track that starts mid-beat, a clip that stops the instant the last note decays, a loop with a click at the seam. A fade is the smallest edit that fixes all three — a rise from silence at the start, a fall into silence at the end — and it is the edit most often left to chance, because most tools make you imagine the shape instead of seeing it.',
          'This page makes the shape the point. The lengths are yours (0–10 seconds each, independently), the curve is yours (four of them, named), and both are drawn over the actual waveform at the actual timeline positions before the encode runs. The jobs are the usual ones: a smooth ending for a track that stops abruptly, a gentle start for a podcast segment, softened edges for a video clip, loop-friendly ends for a ringtone.',
          'It pairs naturally with the Ringtone Trimmer on this site: trim there, fade here, or fade first and trim after — either order works, because the fade applies to the whole stream and the result is always a new file. Your original is never modified.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The file is decoded with the browser’s own decoder, and the waveform on screen is that decode. On top of it, the envelope is drawn as a filled polygon mapped across the file’s real duration: the fade-in rises from zero over its length, the fade-out falls over the last seconds, and both are recomputed from closed-form curve shapes every time a slider or curve pill changes — before any encode exists.',
          'The drawn shapes mirror ffmpeg’s afade curve families: linear (tri) is a straight ramp; quarter-sine (qsin) is sin(u·π/2), the gentlest at both ends; logarithmic (log) rises quickly then eases off; exponential (exp) starts slow then catches up. The fade-out is drawn as the mirror of the fade-in — gain one minus the curve — so an in/out pair reads symmetric on screen, the way such a pair should.',
          'The encode sends those same lengths and that same curve into ffmpeg’s afade filter: afade=t=in at time zero for the fade-in, afade=t=out starting at the file’s real duration minus the fade-out length. The real duration comes from a fresh decode at run time, so the envelope you watched is built on the same numbers the encoder uses. Fades longer than the clip are clamped to fit, and the result note appends “(trimmed to fit the clip)” when that happened.',
        ],
      },
      {
        heading: 'Step by step: draw the envelope, apply it',
        paragraphs: [
          'Drop an audio file — “Drop an audio file to fade”, with MP3, M4A, WAV, AAC, OGG, FLAC and WebM listed and the file-stays-on-this-device reminder. The waveform draws, and the envelope appears over it immediately at the current settings: 2 seconds in, 3 seconds out, quarter-sine — the defaults.',
          'Shape it. The “Fade-in length” and “Fade-out length” sliders read their values in their labels (“Fade-in length: 2.0 s”) and update the envelope as they move. The Curve pills — Linear, Logarithmic, Exponential, Quarter-sine — swap the shape, and the hint line beneath describes the current one: “Quarter-sine — a smooth quarter wave, gentlest at the ends.” A caption under the canvas holds the promise: the shaded envelope is drawn over the real waveform on the real timeline — that shape is what the encoder applies.',
          'Press “Apply fades” and the result card names exactly what was done — “fade-in 2.0 s, fade-out 3.0 s, quarter-sine curve (trimmed to fit the clip). Listen before you download.” Play the faded export in the tab, then download the file named after yours, with -faded appended.',
        ],
      },
      {
        heading: 'Choosing the settings that shape the fade',
        paragraphs: [
          'Length is the easy part: the sliders run 0 to 10 seconds in 0.1-second steps, independently for in and out, and both at zero is refused — “Set a fade-in or fade-out length above zero first.” — because a run with no fades would be a re-encode for nothing. Fades past the clip’s duration are trimmed to the clip, stated in the result.',
          'Curve is where ears differ from eyes. Linear looks fair and sounds abrupt at the very ends, because hearing is roughly logarithmic — the last few decibels of a linear fade-out rush. Logarithmic rises quickly then eases off, which suits fade-ins you want present fast. Exponential starts slow and catches up, which keeps a fade-out audible longer before it commits to silence. Quarter-sine — the default — is gentlest at both ends, which is why it is the safe choice for loops and ringtone edges.',
          'Format: WAV (PCM 16-bit) when the file continues to an editor or a lossless destination; MP3 (320 kbps) when it is done after this. Either way the tool exports a new file and plays it back before the download button matters — the same proof rule as the rest of the family.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload fade tools apply a fixed-shape fade and show you nothing but the result. Audacity’s envelope tool remains the stronger instrument once fades stop being the whole job — point-by-point envelopes, multi-track mixes, batch processing — but it wants an install, project files and an export dialog per run. Phone editors hide the curve entirely, and on a loop, or in a listener’s first five seconds, the curve matters: a tool that draws it beats a tool that guesses. This page takes the middle path — the full curve, drawn on the real waveform, in a tab, closing the loop quickly for the two-sliders-and-a-curve job, with the same picture of the fade Audacity would give you. Where it fits:',
        ],
        list: [
          'A fade-out for a track whose recording simply stops',
          'Soft edges for a clip headed into a video edit',
          'Loop-friendly ends for a ringtone or an alert tone',
          'A WAV hand-off to an editor, curve intact and pre-verified on screen',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 300 MB cap comes with its reason: the clip is decoded for the waveform and the real duration, and held in memory for the encode. Over-cap files are refused by name. Decoding is the browser’s job; MP3, WAV, AAC/M4A and WebM decode nearly everywhere, FLAC and OGG vary — if the waveform never appears, the format is the suspect.',
          'The envelope is a preview of the encoder’s intent, not a separate editor: the drawn log and exp shapes are the standard closed forms of those curve families, and afade implements the same families — tiny numerical differences are possible, audible ones are not. If both sliders sit at zero, the run is refused rather than re-encoding an unchanged file.',
          'Long files take real time — the engine is single-threaded and the progress line says so — and a mid-run Cancel reports honestly: “Canceled — the engine reloads on the next run.” Engine load failures point at a reload, since the engine is fetched once and cached.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Decoding and the fade encode run on your CPU in this tab via ffmpeg.wasm — the audio never uploads. The envelope drawing, the playback and the download all work from data that exists only in this tab.',
          'What persists is small and stated: fade lengths, curve and format, stored in this browser under sow-audio-fade-settings-v1 so the next visit starts where the last left off. The audio itself is never persisted.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Fades are heard as loudness, and loudness is perceived roughly logarithmically — which is why a straight-line fade sounds uneven at its ends and why the curve picker exists. The four names are ffmpeg’s afade families: tri (linear), log, exp and qsin (quarter-sine). The drawn log and exp shapes are the standard closed forms of those families, and the drawn fade-out is the in-curve reflected — gain one minus the curve — so a pair reads symmetric.',
          'Quarter-sine is the default for a reason: it spends more time near silence and more time near full level than a linear ramp, so it is gentlest exactly where fades matter most — the moment sound appears and the moment it disappears. Linear remains the right choice when the fade should be mechanically even, as in test material.',
          'The envelope proof exists because fade length is relative to real time: a 3-second fade-out on a 10-second clip starts at second 7, and seeing that on the waveform is worth more than any slider reading. And the trimming rule — fades longer than the clip are cut to fit — is stated in the result rather than silently applied, so a fade you meant to be long does not quietly become short.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- voice-changer
  'voice-changer': {
    lede: [
      'Voice Changer moves a recorded voice −12 to +12 semitones with one slider, or taps it there by preset: Deep (−6), Monster (−10), Chipmunk (+8), Squeaky (+12). The export is tempo-compensated — asetrate retunes the samples and atempo stretches time back — so the shifted file keeps the original duration, and the page prints the math: the ratio, and the tempo compensation that cancels it out.',
      'The in-tab preview is honest about being approximate: it plays the samples at the shifted rate through Web Audio, so pitch and speed both move, and the page says exactly that before you press Start preview — nothing auto-plays. The export is the exact shifted audio as WAV (PCM 16-bit) or MP3 (320 kbps), encoded by ffmpeg.wasm on your CPU. The 300 MB cap is stated with its reason; the audio never uploads.',
    ],
    sections: [
      {
        heading: 'What the Voice Changer is for',
        paragraphs: [
          'A semitone shift is the classic voice effect: the same recording, pitched up into cartoon territory or down into trailer-narrator land. The jobs are familiar — a character voice for a clip or a game, an anonymous read for a demo, a deeper guide track for a rough cut, a comedy voicemail — and the presets name the destinations people actually ask for: Deep, Monster, Chipmunk, Squeaky.',
          'One boundary is worth stating plainly: this is a pitch shift, not a voice synthesizer. It moves the whole recording’s pitch; it does not build a new voice, clone one, or separate pitch from timbre. A shifted voice stays recognizable as the same person, shifted — which is exactly what most of these jobs want, and exactly not what a “make me sound like someone else” job wants.',
          'The slider covers −12 to +12 in single-semitone steps, and twelve semitones is one octave, so the range is one octave down to one octave up. The presets are shortcuts to the four shifts with the numbers printed on the pills.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The export’s math is printed on the page because it is the whole trick. The pitch factor p is 2^(semitones/12) — the equal-temperament ratio, where twelve semitones double the frequency. The filter chain is asetrate=sr·p, aresample=sr, atempo=1/p: asetrate plays the samples as if the sample rate were p times higher, which shifts pitch and speeds the file up together; aresample puts the stream back at the original rate; atempo stretches time back out by the exact inverse, so the duration lands where it started.',
          'The chain explains the range: atempo supports stretch factors from 0.5 to 2.0, which is exactly ±12 semitones — the slider’s ends are the filter’s ends. The source is decoded first to learn its real sample rate, because the asetrate figure is computed from it. The engine, ffmpeg.wasm, is fetched once (about 32 MB), cached, and runs single-threaded on your CPU with a progress bar and a Cancel button.',
          'The preview takes a different, cheaper route: an AudioBufferSourceNode plays the decoded file with playbackRate set to p, through Web Audio, right now. That moves pitch and speed together — the same first step as the export, without the compensation — and the page labels it “Approximate in-tab preview” before you press Start preview. Nothing auto-plays, the preview stops when the file or the pitch changes, and it stops when you leave the page.',
        ],
      },
      {
        heading: 'Step by step: preset to export',
        paragraphs: [
          'Drop an audio file — “Drop an audio file to shift”, MP3, M4A, WAV, AAC, OGG, FLAC or WebM, staying on this device — and the decoded waveform appears. Under “Presets”, tap Deep (−6), Monster (−10), Chipmunk (+8) or Squeaky (+12); or drag the “Pitch shift” slider, whose label reads back the value (“Pitch shift: −6 semitones”). The note beneath prints the ratio: “Ratio ×0.707 — the export compensates tempo (×1.414) so the duration stays put.”',
          'Want a feel first? The preview box offers Start preview and Stop preview, with the approximation note beside them: pitch and speed both move in the preview; the exported file is the exact shifted audio and keeps the original duration. Pick the format under “Export format”: WAV (PCM 16-bit) or MP3 (320 kbps).',
          'Press “Shift pitch”. The engine loads on the first run, progress ticks, and the result card names the shift — “−6 semitones (ratio ×0.707), tempo-compensated so the duration is unchanged. Listen before you download.” — with the file named after yours, -pitched appended. Play the exact export in the tab; download when it sounds like the character you meant.',
        ],
      },
      {
        heading: 'Choosing the settings that shape the shift',
        paragraphs: [
          'Presets or slider: the pills land on −6, −10, +8 and +12, and the slider reaches every semitone between −12 and +12. Small shifts (±2 to ±4) read as “same person, different register” and suit guide tracks; the deep end (−6 to −10) is trailer-voice territory; the high end (+8 to +12) is cartoon. Anything past ±10 trades naturalness for effect, and the effect is the point.',
          'Zero semitones is a feature, not a non-choice: the note under the presets says “Zero semitones re-encodes without shifting”, which makes the tool a straight WAV-to-MP3 (or back) converter by leaving the pitch alone.',
          'Format: WAV (PCM 16-bit) is the default and the right pick for further editing or a lossless hand-off; MP3 (320 kbps) for sending around. The tempo compensation costs a little texture — time-stretching is reconstruction, not copying — so if a shift will be judged critically, export WAV and listen before committing to a lossy format.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Real-time voice changers sit in the microphone chain and alter speech as you speak; they are a different tool for a different job. Audacity’s Change Pitch effect does the same class of math with more dials and batch power, and it is the better home once pitch work becomes one step in a larger edit — at the cost of an install and a project workflow. Upload voice-changer sites add a server round-trip to a job that needs none, and phone apps rarely print what they did to the file. This page does the one-file loop — preset, preview, export, listen — in a tab, on a machine where nothing can be installed, with the ratio and the compensation printed on the page and the preview’s approximation labeled rather than hidden. For a file that already exists, the shape fits:',
        ],
        list: [
          'A character voice for a video, podcast skit or game clip',
          'An anonymized read for a demo or screen-share narration',
          'A guide track shifted down for a singer to learn',
          'A straight re-encode with zero shift, as a side effect of leaving the slider at zero',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The ±12-semitone range is not a design opinion; it is the filter’s boundary — atempo stretches time by factors of 0.5 to 2.0, which corresponds exactly to one octave. A job needing more belongs in an editor with a dedicated pitch algorithm.',
          'Decoding is the browser’s job: MP3, WAV, AAC/M4A and WebM are broadly supported, FLAC and OGG vary. The preview has its own failure line — “This browser could not decode this file for the preview — the export may still work.” — because the preview and the export use different machinery. The 300 MB cap is stated with its memory reason, and over-cap files are refused by name.',
          'Quality at the extremes is physics, not a bug: resampling pitch shifts move formants along with the pitch, so +12 sounds squeaky and −10 sounds booming — that is the Monster and Chipmunk effect working as designed. For subtle shifts that keep a voice natural, stay within a few semitones. Long files take real time on the single-threaded engine; the progress line says so.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Decoding, previewing and encoding run on your CPU in this tab via Web Audio and ffmpeg.wasm — the audio never uploads. The preview plays from the decoded buffer in memory; the export is assembled in this tab and handed to the download.',
          'Only the semitone choice and format persist, in this browser under sow-voice-changer-settings-v1. The audio itself is never stored — not in storage, not on a server.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Pitch and tempo are separable only by effort. Playing samples faster raises pitch and shortens time together — the vinyl-speedup effect, and exactly what the preview does. The export separates them with three filters: asetrate changes both, aresample re-anchors the stream, atempo stretches time back. The ratios the page prints come from equal temperament: −6 → ×0.707, −10 → ×0.561, +8 → ×1.587, +12 → ×2.000.',
          'Twelve semitones being one octave is the slider’s whole logic: each semitone multiplies frequency by the twelfth root of two, so the range is exactly one octave down to one octave up, and the tempo compensation at the ends is exactly a 2× time stretch pulled back to normal.',
          'The preview-versus-export difference is deliberate honesty: a fully compensated preview would need the same stretch math as the export, so the tab plays the cheaper approximation and says so before the button. If a shift must be judged precisely, export and listen to the exact file — the result panel plays the real export for exactly that reason.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- spectrogram
  spectrogram: {
    lede: [
      'Spectrogram Viewer turns a sound into the picture engineers read: time running left to right, 0 Hz at the bottom and the Nyquist limit at the top, color carrying level. The transform is real — a hand-rolled radix-2 FFT with a Hann window, over frames of 1,024, 2,048 or 4,096 points — computed in this tab from your decoded file, with three colormaps (a perceptual magma ramp, grayscale, teal-to-amber) mapping −90 to −10 dB full scale.',
      'The floor is stated rather than hidden: anything below −90 dB paints as the floor, and the caption under the canvas says so. Hover to read the exact time, frequency and level under the pointer, click to seek, play the file with a playhead line sweeping the spectrogram in sync, and export the picture as a PNG — the exact canvas you are looking at. Everything is computed here from your file; nothing leaves the browser.',
    ],
    sections: [
      {
        heading: 'What the Spectrogram Viewer is for',
        paragraphs: [
          'A waveform shows loudness over time; a spectrogram shows frequency over time, with level as color. The two answer different questions, and most real audio questions are spectrogram questions: where in the spectrum does this mix carry its energy, does this “lossless” rip really extend above 16 kHz, is that noise a steady hum (a horizontal stripe), a click (a vertical line), or broadband hiss (a fog)?',
          'The jobs it fits are verification and curiosity in equal measure: checking a file’s actual bandwidth before claiming it is high-resolution, finding an edit point by eye, spotting the splatter clipping leaves behind, seeing what a low-pass filter removed, or showing someone what treble, bass and silence look like. It is a viewer and a proof surface — it reads your file; it does not alter it.',
          'It needs no install and no upload, which matters because the files people want to inspect — unreleased mixes, private recordings, someone else’s masters — are exactly the files that should not be posted to an analysis site.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The file is decoded with the browser’s own decoder, and the first channel’s samples are analyzed. The transform is an in-place iterative radix-2 Cooley–Tukey FFT written for this page — bit-reversal permutation first, then the staged butterfly passes; about sixty lines and no library. Each frame is windowed with a Hann window, transformed, and reduced to a single-sided magnitude spectrum, normalized and converted to decibels relative to full scale.',
          'The analysis is fixed at 1,024 columns, decoupled from the display width: frames are spaced across the file by a hop that spans its real duration, so the picture fills whatever width the layout gives without recomputing on resize, and the meta line reports the geometry — 1,024 FFT columns of your chosen frame size, hop N samples. Frames that would run past the end of the clip are zero-padded, so short files still fill every column.',
          'Levels map to color through a 256-entry lookup table built from the three colormaps: magma (the perceptual ramp — equal steps look equally different), grayscale, and a teal-to-amber house palette. The mapping spans −90 to −10 dB full scale, stated in the axis caption; anything quieter than the floor paints as the floor. The analysis is painted once to an offscreen canvas and cached per data-and-colormap, so the per-frame playhead redraw is one scaled draw plus a line — cheap enough to track playback smoothly.',
        ],
      },
      {
        heading: 'Step by step: drop, read, export',
        paragraphs: [
          'Pick the settings or keep the defaults: “Frame size” offers 1,024, 2,048 (the default) and 4,096 points; “Colormap” offers Magma (perceptual), Grayscale and Teal to amber. A caption states the trade — bigger frames resolve frequencies finer and blur time — and notes the choices are remembered in this browser.',
          'Drop an audio file — MP3, WAV, M4A, OGG and friends, decoded in this tab — or use the sample button to synthesize a clip and try the tool before offering a file. While decoding, the page says “Decoding…”; when done, the meta line reports the file’s name, size, duration, sample rate, and the analysis geometry.',
          'Read it. Hover the canvas and the readout line gives the exact spot — “t 0:12.3 · 4.02 kHz · −42.1 dB (full scale; below −90 dB is the floor)” — and the axis caption spells out the ranges: X from 0:00.0 to the file’s duration, Y from 0 Hz at the bottom to the Nyquist limit at the top. Click to seek, ArrowLeft and ArrowRight to step a second, and the player beneath the canvas drives a playhead line across the picture while it plays. “Export PNG” writes the exact canvas you are looking at.',
        ],
      },
      {
        heading: 'Choosing the settings that sharpen the picture',
        paragraphs: [
          'Frame size is the real trade, and the caption names it: bigger frames resolve frequencies finer and blur time. A 4,096-point frame resolves the space between low-frequency harmonics but smears a drum hit across the columns around it; 1,024 points does the opposite. For speech and music-overview work, 2,048 — the default — is the balanced middle; switch to 4,096 to read low-frequency detail, to 1,024 to place events in time.',
          'Colormap is a reading aid, not decoration. Magma is a perceptual ramp — equal level steps look equally different — which makes it the honest default for judging levels by eye. Grayscale is the print-and-report choice. Teal to amber is the site’s palette stretched across the same ramp shape, for when the picture is heading somewhere with house colors.',
          'The hover readout turns the picture back into numbers: time from the column’s position, frequency from the bin’s center, level in dB full scale from the analysis itself. Read it against the stated floor — a region quieter than −90 dB is not stored as a deeper number; it is below the floor and painted as the floor, which is why the caption says so.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Audacity draws a strong spectrogram — selectable, annotatable, multi-view — and remains the better instrument once analysis becomes editing, and its view can zoom into arbitrary selections where this viewer draws the whole file at a fixed 1,024 columns; it also wants an install and a project. Online analyzers that upload the file add a server round-trip to a computation that is local by nature — an FFT is arithmetic on your own bytes. DAW and plugin analyzers are deeper (multichannel, three-dimensional, metered) and heavier. The middle ground this page takes is the quick, honest, shareable read: for “what does this file actually look like”, the tab answers in seconds and hands you the picture. Where it fits:',
        ],
        list: [
          'Checking a file’s real frequency content before calling it lossless or high-resolution',
          'Finding an edit, a click or a hum by eye before opening an editor',
          'A PNG for a report, a class or a bug ticket — the exact canvas, pixel for pixel',
          'Inspecting audio on a locked-down machine or a phone, where nothing installs',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Decoding is the browser’s job, and a file it cannot decode fails with “This browser could not decode this file — the format may be unsupported here.” MP3, WAV, AAC/M4A and WebM decode nearly everywhere; FLAC and OGG vary by browser and platform.',
          'The analysis reads the first channel only, so a stereo file is shown as its left channel — right-channel detail is not in the picture. The fixed 1,024 columns are the other structural fact: a one-hour file spreads its frames across the same number of columns as a ten-second clip, so very long recordings give each column a large hop, and a brief event can fall between columns. For long files, extract the interesting minute first and analyze that.',
          'Memory is the honest cost of decoding: the whole decoded buffer lives in this tab while the page is open, so very long or high-sample-rate files cost RAM and analysis time. No size cap is printed here because nothing is being encoded — the same physics applies anyway. And this is a viewer: it changes nothing, so there is nothing to undo.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Everything — decode, transform, render, export — is computed in this tab from your file; nothing leaves the browser. The FFT runs on your CPU while the page is open, the picture is painted to a local canvas, and the PNG is written by your own browser.',
          'What persists is the settings pair: frame size and colormap, stored in this browser under sow-spectrogram-settings-v1. The audio itself is never stored — the object URL and the decoded buffer live in the tab and are released when it closes or the file is swapped.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The time-frequency trade is the FFT’s law, not a setting’s whim: a frame of N points over a sample rate of SR resolves frequencies in bins of roughly SR/N hertz, and each column represents a moment N samples wide. Double the frame size and you halve the bin width while doubling the time window — the reason 4,096 points finds low-frequency detail and 1,024 points finds drum hits.',
          'The Hann window exists because cutting a frame out of a stream leaves sharp edges that smear energy across bins (spectral leakage); tapering the frame’s edges toward zero is the standard cure, and the raised-cosine shape is the classic choice. The Nyquist limit at the top of the picture is half the sample rate: no analysis can show content above it, because the samples do not carry it.',
          'Reading one comes quickly: sustained tones are horizontal stripes (a note holds a frequency), transients are vertical lines (a click spans every frequency at one instant), harmonics stack as stripes at multiples, and noise is fog. The −90 to −10 dB mapping puts silence at the floor and near-clipping at the ceiling, and a tiny guard in the decibel math keeps pure digital silence from being a division by zero — it simply lands below the floor, as it should.',
        ],
      },
    ],
  },
}
