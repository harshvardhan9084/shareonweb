import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch N — audio-visualizer, voice-notes, tts-export,
// email-assistant, meeting-notes. Depth pattern: what it is, how it works in
// this tab, step-by-step, choosing settings, when it beats the alternatives,
// honest limits, where your content goes, details worth knowing. Every fact
// traces to the registry entry or the component code.

export const ARTICLES_Q8_N: Record<string, AppArticle> = {
  // -------------------------------------------------------- audio-visualizer
  'audio-visualizer': {
    lede: [
      'Audio Visualizer Export turns a track into a shareable music video: drop an MP3, WAV, M4A, OGG or FLAC file, pick a style — frequency bars, a wave line or a mirrored dual ripple — a color theme in teal, amber or monochrome, and a resolution of 720p or 1080p, and the animation is drawn live while the audio plays. The canvas and the sound are captured together into one WebM file you download and post.',
      'Everything happens in this tab: a Web Audio AnalyserNode computes the spectrum, the canvas draws thirty frames a second, and MediaRecorder writes the video while the track plays out loud — so you hear exactly what is being recorded. The page is honest about the physics: capture runs in real time, so a three-minute track takes three minutes, with a live elapsed counter and a Stop button that finalizes early. Nothing auto-starts — playback and capture begin only when you press Generate.',
    ],
    sections: [
      {
        heading: 'What Audio Visualizer Export is for',
        paragraphs: [
          'A static waveform image says a track exists; motion says it is playing. Social feeds autoplay video and ignore bare audio files, so musicians, podcasters and teachers who want their sound seen need a video — and the usual routes are a desktop editor or an upload-based generator. This page is the third route: the track stays on the device, the video is written by the tab, and the whole loop takes about the length of the track itself.',
          'The tool is deliberately narrow. It makes one continuous take of one audio file in one visual style — no cuts, no captions, no timeline, no audio editing. If the job is trimming a clip or adding text, do that before or after; this page\u2019s job is the moving picture itself, done locally and without pretense.',
        ],
      },
      {
        heading: 'How the recording works inside the tab',
        paragraphs: [
          'The file is decoded in the tab first — the line under the drop zone reports its name, size, duration and sample rate once decoding succeeds. Pressing Generate builds the audio graph: the track\u2019s output flows through a source node into an AnalyserNode, and from there to both a recording destination and the speakers, so capture and playback share one stream and the room never goes quiet while the video is being made.',
          'The AnalyserNode runs a 2,048-point FFT, which yields 1,024 frequency bins plus the raw time-domain samples the wave styles draw. A thirty-frames-per-second loop reads both and calls the same drawing function used for the still preview — which is why what you preview is exactly what gets recorded. Bars mode averages the bins into 96 bars; the wave line traces the signal around its midline; the dual ripple draws the same signal twice, mirrored above and below the center, the lower copy dimmer.',
          'MediaRecorder takes the canvas stream and the audio track together and writes WebM, preferring VP8 with Opus audio and falling back to VP9 or a bare WebM container depending on what the browser answers.',
        ],
      },
      {
        heading: 'Step by step: from file to WebM',
        paragraphs: [
          'Set the three controls — Style, Color theme, Resolution — then drop an audio file onto the zone or press the sample button to load a demo track. The canvas shows a still preview of your chosen look at the chosen resolution, labeled as a still, and the line under the buttons confirms the file decoded with its duration and sample rate.',
          'Press Generate video. The track plays out loud and the caption under the canvas reads Captured N of M, with the page stating in the same breath that the capture runs in real time. Stop and finalize ends the run early and still hands back the file; otherwise the recording finalizes on its own when the track ends.',
          'The result card plays the WebM before you download it, named after your track, with the dimensions and codec in the note. Swapping the file mid-capture tears the run down cleanly — nothing half-written ever survives as a result.',
        ],
      },
      {
        heading: 'Choosing the style, theme and resolution',
        paragraphs: [
          'Style follows the music: bars respond to the spectrum, so drums and vowels make visible jumps; the wave line follows the raw waveform and reads calmer; the dual ripple is the wave line\u2019s mirrored twin for a symmetrical stage. Theme is taste — teal is the default, amber is warmer, monochrome disappears into whatever page the video is embedded in.',
          'Resolution is 1280 × 720 by default and 1920 × 1080 for full-bleed embeds; both render at the same real-time pace, and the bigger canvas costs drawing work, not extra minutes. All three settings persist in this browser, so the next video matches the last.',
          'Because the still preview and the recording share one drawing function, you can arrange the entire look before a single frame is captured — the preview is not an approximation of the video, it is the video, paused.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop editors do this job and fifty others, at the cost of install, learning curve and license; upload-based visualizers want your track on their server before they draw anything. This page fits the space between, and these are its home jobs:',
        ],
        list: [
          'Give a song, a podcast clip or a lecture excerpt a picture a feed will autoplay',
          'Make the video on a locked-down work machine or a phone, where nothing can be installed',
          'Keep an unreleased track on the device while it is visualized',
          'Re-render the same file in another style or resolution in one pass',
          'Know the file is honest: what you previewed is exactly what the video contains',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Real time is the honest cost: there is no faster-than-playback export, and the trade is stated under the canvas while the capture runs. If only a clip is needed, Stop and finalize at the right moment rather than waiting out the whole track.',
          'Support is probed, not assumed: a browser without MediaRecorder or canvas capture gets a plain notice naming Chrome, Edge and Firefox as the browsers that can, and the page will not pretend otherwise. Decode failures say the format may be unsupported here. If the audio engine is suspended, the error says to press play once anywhere and retry. If the recorder never confirms it started within five seconds, or fails mid-capture, the run is abandoned and the partial file discarded — the page never hands back a half-written video as a result.',
          'Output is WebM, which browsers and most modern editors accept directly; a workflow that demands MP4 needs one conversion step downstream.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The audio is decoded, analyzed and drawn in this tab, and the recording is written by this tab — nothing is uploaded at any step, which the browser\u2019s network tab will confirm. The audio file itself is never stored anywhere, not even locally.',
          'What persists is small and stated: style, theme and resolution are remembered in this browser (key sow-audio-visualizer-settings-v1) so the next video matches the last. The finished WebM lives in the tab only until you download it; leaving the page discards it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The 2,048-point FFT and the 0.8 smoothing constant are why the motion looks fluid instead of jittery: smoothing blends each frame\u2019s spectrum with the previous one. The 96 bars are not 96 separate frequencies but averaged slices of the 1,024 bins, which is why the display reads as shape rather than noise.',
          'VP8 with Opus is the first choice in the codec chain because it plays everywhere a WebM plays; the chain is checked against the browser before recording starts, and the chosen format is named in the result note. Capture runs at thirty frames per second, and the elapsed counter updates every quarter second from the track\u2019s own clock, so it stays truthful even if the drawing loop hiccups.',
          'And because the speakers are fed from the same graph as the recorder, the capture does not mute the room — the page routes the sound both ways on purpose, which is also why hearing a problem in the audio means it is in the video too.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- voice-notes
  'voice-notes': {
    lede: [
      'Voice Notes turns speech into text while you talk. The page runs the browser\u2019s own speech engine — the Web Speech API — so words land in an editable transcript as they finalize, with the still-uncertain interim words shown separately below while you are mid-sentence. The transcript autosaves in this browser as you speak, and copies or downloads as a plain .txt when you are done. It is dictation, not a recorder: the text is the product.',
      'The data flow is stated exactly, because it matters: recognition runs in the browser\u2019s speech engine, and on Chrome that engine is the browser vendor\u2019s service — so spoken audio goes there, never to ShareOnWeb. A live mic-level meter runs beside the transcript and opens the microphone a second time, labeled as such. An optional toggle records the audio to a WebM in this tab — a decision that can only be made before you start, never mid-session.',
    ],
    sections: [
      {
        heading: 'What Voice Notes is for',
        paragraphs: [
          'Speaking is faster than typing for a first draft, and some moments leave no hands for a keyboard — walking, cooking, holding a coffee. This page covers those moments: talk, watch the words arrive, fix them in place, take the text away. The transcript is an ordinary editable textarea, so retyping a mangled word mid-session is allowed and expected, and the draft is never lost to a reload.',
          'It is a dictation tool, not a meeting recorder: one microphone, one voice, no speaker labels. A rambling three-voice meeting belongs to the transcript you paste into AI Meeting Notes; this page is for the note one person speaks — grocery lists, first drafts of emails, the idea you would otherwise forget by the stairs.',
        ],
      },
      {
        heading: 'How the dictation works inside the tab',
        paragraphs: [
          'Recognition runs on the browser\u2019s speech engine in continuous mode with interim results on. When the engine finalizes a phrase, the text is appended to the transcript with a single space of glue; the not-yet-final words appear on a separate line underneath, so the note itself only ever contains settled text. Interim words are deliberately not saved.',
          'Engines end sessions spuriously even in continuous mode, so while the session is live the page restarts recognition automatically; a quiet stretch is ignored rather than treated as an error. Support is probed after the page mounts: a browser without speech recognition gets a plain-language alert and keeps the typing path — nothing on this page pretends to listen.',
          'The mic-level meter is honest plumbing, and the page says so: recognition opens the microphone itself, and the page opens it a second time to compute the loudness you see as a twenty-segment meter. When Save the audio is on, that second stream is also what gets written to the WebM — Opus in WebM where the browser supports it, MP4 where only Safari\u2019s recorder answers.',
        ],
      },
      {
        heading: 'Step by step: from speech to .txt',
        paragraphs: [
          'Pick a language, decide on Save the audio too (WebM) — both lock while a session is live — and press Start listening. The browser asks for microphone permission; granting it is what lets both the engine and the meter hear you.',
          'Speak. Finalized words land in the transcript; the line below shows what is still being interpreted. Edit any time, even mid-session — the counter beside the buttons reports words and characters as they change.',
          'Press Stop when done. Copy flips to Copied; Download .txt saves the transcript named after its first six words; and if the audio toggle was on, the WebM result plays in the tab before you download it. The autosave means a reload brings the note back exactly as you left it.',
        ],
      },
      {
        heading: 'Choosing the language and the audio toggle',
        paragraphs: [
          'Eleven languages are listed — English (US, UK and India), Hindi, Spanish (Spain), French, German, Portuguese (Brazil), Russian, Japanese and Mandarin — and the page is honest that availability depends on the browser, because the engine, not this site, does the recognizing. Pick the variant that matches the accent: English (India) behaves differently from English (US) on the same sentence. Switching language is a between-sessions move: the selector locks while listening, because the engine is started with the language it is given.',
          'The audio toggle defaults to off because most notes do not need their sound kept, and audio is heavier to keep than text. When it matters — a quote you want to re-hear, a phone number dictated too fast — turn it on before pressing Start; the switch locks the moment the session goes live.',
          'The meter\u2019s color bands calibrate your distance to the microphone: green through roughly seventy percent of the scale, amber toward ninety, red near clipping, which means back off or lower your voice. It listens and never records unless the toggle is on.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Phone memo apps keep the audio and leave the typing to you; transcription services upload the recording to somebody else\u2019s servers; scattered browser voice-typing exists but lives in whatever input happens to be focused. This page keeps the whole loop in one place:',
        ],
        list: [
          'Capture a thought while walking and edit the text, not the audio',
          'Draft an email or document by voice on a machine where nothing can be installed',
          'Get a rough transcript without uploading your voice to a transcription site',
          'Dictate in one of eleven languages, with the draft autosaved as you speak',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Browser support comes first: Chrome, Edge and other Chromium browsers carry a speech engine; Firefox and Safari do not today. The page detects this and says so plainly, leaving the textarea working for ordinary typing — the note can still be written by hand.',
          'Recognition mostly needs a network connection, because the engine is a service; the page relays that in plain words when the engine reports it. Permission denials get a message that recognition cannot run without the microphone — and that the page records nothing by default either way. A missing microphone gets its own line. If the meter fails but recognition works, the note continues; the meter is a display, not the pipeline.',
          'Accuracy tracks the microphone, the room and the language: single-voice dictation in a quiet room does well; crosstalk and background music do not. Treat the transcript as a first draft and fix names, which engines miss most often — the edit box is there for exactly that pass. Long silences are handled quietly: the engine may end its session on a pause, and the page restarts it while the session is still live, so stopping to think does not stop the note.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Speech goes to your browser\u2019s own speech engine — on Chrome that is the browser vendor\u2019s service — and it never touches ShareOnWeb\u2019s servers, because nothing on this page runs through one. That is the honest shape of browser dictation: the recognition is not on-device, but the destination is your browser\u2019s vendor, not this site.',
          'What stays here is the text: the transcript lives in the tab and its autosave (sow-voice-notes-draft-v1), and the language and audio-toggle choices in sow-voice-notes-settings-v1. The optional WebM is written in this tab and never leaves the device.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The split between finals and interim is the design idea worth knowing: everything in the transcript is settled text, so editing mid-session never collides with incoming words, and the autosave keeps the settled text rather than the guesswork.',
          'The meter commits roughly eleven updates a second rather than sixty, because a twenty-segment display gains nothing from frame-rate refresh — and its math is the raw signal\u2019s RMS, not a smoothed decoration. The .txt filename comes from the first six words of the note, so a folder of dictations reads itself.',
          'Each session carries an internal run id, which is why a stale callback from a stopped engine can never write into a new session — the kind of plumbing that only shows up when it prevents a wrong thing from happening. The two mic indicators a browser may show during a session belong to the same honesty: one stream is the engine\u2019s, one is the meter\u2019s, and the label under the meter says which is which.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- tts-export
  'tts-export': {
    lede: [
      'TTS File Export turns text into a spoken WAV file: write up to 4,000 characters, pick one of seven voice packs and a speed from half to double, and the AI gateway speaks the text in sentence-boundary chunks that this tab decodes and stitches into one downloadable file. The difference from playback-only readers matters when the destination is a video edit, a slide deck or a podcast intro — anywhere that needs audio you can drop into a timeline.',
      'The tool is the honest kind about its one trip: the text travels to the site\u2019s AI gateway for the single run you trigger — encrypted, used to speak, nothing stored — and the audio assembles in this tab. The free daily quota applies, shared across the AI tools with a meter on the page. Quality varies by language; the voices are the gateway\u2019s speech packs, characterized in one word each rather than oversold.',
    ],
    sections: [
      {
        heading: 'What TTS File Export is for',
        paragraphs: [
          'A spoken file has jobs playback cannot do: a narration track to lay under a video, an audio version of a blog post, listening practice at half speed, a placeholder voice line for a demo. The browser\u2019s own text-to-speech covers reading aloud, and it does so without sending anything anywhere — but it produces nothing you can keep. This page exists for the keep-it case.',
          'It is a speech generator, not an audio editor: one continuous take of one text, one voice, one speed. There is no per-word timing, no music bed, no mixing. If the job is performance, this is the scratch track; if the job is utility — accessibility, narration, practice — it is the finished product.',
        ],
      },
      {
        heading: 'How the run works, locally and at the gateway',
        paragraphs: [
          'The local half comes first. The page counts your text the way the gateway will — trimmed — against the 4,000-character cap, and a client-side copy of the gateway\u2019s chunker estimates how the text will be split: sentences accumulate up to 1,000 characters per speech chunk, at most four chunks per run. Both numbers update live, so you know the shape of the run before spending it.',
          'One request goes to /api/ai/tts-file. The gateway splits the text at sentence boundaries — the speech service caps a single request, so long text is spoken chunk by chunk — and returns the audio as base64 WAV chunks. This tab decodes each chunk, concatenates them into one buffer (a mono chunk feeding a stereo run, or the reverse, is copied into every channel rather than dropped), encodes the WAV locally, and plays it back before the download.',
          'The client waits up to two minutes, because four chunks are four network round trips; while it works, the run button counts real elapsed seconds instead of showing a percent nothing can measure.',
        ],
      },
      {
        heading: 'Step by step: from text to WAV',
        paragraphs: [
          'Write or paste the words — the quota meter at the top of the page shows today\u2019s remaining runs before you spend one. The counter under the box reads N / 4,000 characters — counted the way the gateway counts it, trimmed — and the chunk estimate sits beside it; crossing either limit turns the message red and stops the run until the text is trimmed or split into two runs.',
          'Pick a voice pack — the list shows each name with its one-word characterization — and set the Speed slider, whose live value reads 1.0× by default. Press Generate audio file; the button counts Working… Ns while the chunks are spoken, and the pacing line says plainly that each paragraph takes a few seconds.',
          'The finished file plays in the tab first, with a note giving the chunk count and the duration of speech, then downloads as tts-voice.wav. A Via line names the voice that produced it, so the file\u2019s origin stays traceable after the download.',
        ],
      },
      {
        heading: 'Choosing the voice pack and speed',
        paragraphs: [
          'Seven packs are offered: tongtong (warm), chuichui (lively), xiaochen (steady), jam (British), kazi (clear), douji (flowing) and luodo (expressive). The one-word labels are deliberately restrained — the honest way to choose is to run your own text through two or three candidates and listen, because quality varies by language and no label survives every sentence.',
          'Speed runs 0.5× to 2× in 0.1 steps. Half speed suits language practice and dense technical text; double speed suits proofreading a long script by ear. The gateway clamps the value to the same range, so what the slider shows is what the service receives. The live value sits beside the slider, so 1.3× reads as 1.3× before the run, and the choice persists for the next visit.',
          'Voice and speed persist in this browser (sow-tts-export-settings-v1); the text itself never does. A fresh visit starts with an empty box on purpose, because the words can be sensitive and they are the payload.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'The browser\u2019s own reader is private but fileless; commercial voice services want an account and meter credits per character. This page sits between: a real file, no login, a published daily quota. Its home jobs:',
        ],
        list: [
          'Narrate a script into a WAV for a video or slide edit, without an account',
          'Produce listening practice from any text at half speed',
          'Give a blog post or announcement a spoken version to embed',
          'Generate one-off voice lines where a subscription is overkill',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Two caps shape the input, and the page refuses before wasting the trip: past 4,000 characters the gateway answers with a 413, and so does text that would need more than four speech chunks — the practical ceiling for text with few sentence boundaries, such as a long unpunctuated list. The counter\u2019s estimate shows both problems before the button is pressed. Text shorter than two characters is refused too.',
          'The error lines are the gateway\u2019s own, rendered verbatim: the daily quota exhausted, with the meter showing what is left; the speech service unavailable; the honest timeout message suggesting a shorter text. There is no percent bar because there is nothing to measure — the elapsed counter is the truthful signal.',
          'Quality varies by language, and the page says so rather than overselling the packs. The output is WAV — larger than MP3 but universally editable; convert downstream if file size matters more than compatibility. A run that fails partway simply reports the error — nothing half-assembled is presented as a result.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The text travels to the AI gateway over an encrypted request for this one run and is not stored; the audio comes back and is assembled in this tab. That is the whole journey — one stop, no account, no history. For a tool whose entire input is the payload, that is the claim that matters, and the notice under the tool repeats it every time.',
          'What persists locally is stated: only voice and speed (sow-tts-export-settings-v1). The words never do. The finished WAV plays in the tab until you download it and is not kept by the page after that.',
          'The run consumes one unit of the free daily AI quota — 25 per day per IP, shared across the AI tools, resetting at midnight UTC — and the meter on the page shows what is left.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The chunking is sentence-boundary work, and the estimate on the page is trustworthy because its client-side copy of the chunker mirrors the gateway\u2019s — the same splitting rules, down to how an over-long sentence is divided word by word. An estimate of three chunks means three chunks.',
          'WAV rather than MP3 is a deliberate trade: the gateway speaks chunks and the tab stitches them, and an uncompressed format assembles without codec surprises — every editor and browser reads it, at the cost of file size.',
          'And one run always takes the whole text — there is no per-paragraph batch mode, by design: fewer trips, one quota unit, one file. If a script is longer than the cap, split it where the argument splits and the two files will join cleanly in any editor.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- email-assistant
  'email-assistant': {
    lede: [
      'AI Email Assistant covers the three email jobs that eat the day: Write turns a short brief into a sendable email, Improve cleans up a draft you already have without touching its intent or its facts, and Reply reads the incoming email plus your optional points and drafts the answer. Six tones from Professional to Casual shape the register. No scaffolding, no fake signatures, no \u201cHere is your email\u201d wrapper — what comes back is the body you would paste into the compose window.',
      'The honesty is stated once and enforced everywhere: the text you provide travels to the site\u2019s AI gateway for the one run you trigger and is never stored; the draft itself lives in this tab and autosaves in this browser, so a reload hands it back rather than losing it. A Regenerate button gives a second take without retyping anything.',
    ],
    sections: [
      {
        heading: 'What AI Email Assistant is for',
        paragraphs: [
          'Most email is not art; it is follow-ups, reminders, apologies and replies, and the blank page is the expensive part. This page is for the everyday message: a client who went quiet, a landlord with a broken heater, a vendor asking for a decision, a polite decline. You supply the facts and the goal; the draft comes back as prose you would actually send after a pass of your own.',
          'It is not for everything: mass marketing that needs a template system, and legal or medical correspondence where every word belongs to counsel. The tool drafts; the judgment, the names and the send button stay yours — it never touches a mailbox.',
        ],
      },
      {
        heading: 'How a draft is produced',
        paragraphs: [
          'The local half is the fields. Each mode asks for exactly what it needs: Write wants the brief — what the email should say and achieve — with at least a sentence of raw material; Improve wants your draft as-is; Reply wants the email you are answering plus, optionally, the points your reply should cover. A 24,000-character cap bounds the input, and the tone selector sits beside the run button.',
          'One request goes to the gateway\u2019s email task. The server builds the prompt per mode — Improve is told to fix grammar and clarity while keeping the sender\u2019s intent and any facts exactly and adding no new claims; Write is told to produce the email, with a subject line first when the brief implies one; Reply is given the incoming text and your points together.',
          'The system prompt forbids the scaffolding: no explanations before or after, no placeholder brackets unless the brief forces them, output only the email body. The draft appears in a card with Copy, and a Via line names the model and provider that produced it. One request, one answer: Regenerate is the retry rather than a conversation, because nothing is remembered between runs.',
        ],
      },
      {
        heading: 'Step by step: brief to sendable email',
        paragraphs: [
          'Pick the tab — Write, Improve a draft or Reply. The fields follow the mode, labeled in plain words: What should the email say and achieve?, Paste your draft — it will be cleaned up, not rewritten into something else, and The email you are replying to above Points your reply should cover (optional). In Write mode a Paste button fills the brief from the clipboard, and a sample brief is loaded to show the shape of a good one.',
          'Choose the tone and press Write, Improve or Draft reply — or ⌘/Ctrl+Enter. The draft card appears with the result; Copy takes the text; Regenerate runs a second take on the same inputs without retyping anything.',
          'Clear all resets the mode, the fields and the saved draft in one click — the autosave is wiped along with them, so a reload will not resurrect yesterday\u2019s brief.',
        ],
      },
      {
        heading: 'Choosing the mode and tone',
        paragraphs: [
          'The mode matters more than the tone. Write is the from-scratch case; Improve is deliberately conservative — it fixes grammar, clarity and flow and refuses to invent claims, which is the difference between an edit and a rewrite; Reply is the highest-leverage one, because the incoming email carries most of the context and your points field decides what the answer actually covers.',
          'Tone changes the register, never the facts. Professional is the default and suits first contact; Friendly softens a reminder; Direct drops the hedging when the ask needs to be unmissable; Apologetic owns the mistake plainly; Persuasive makes the case and the ask explicit; Casual suits the colleague you email daily.',
          'Brief quality decides draft quality: dates, amounts, names and the actual ask in the input are what make the output sendable. A vague brief produces a vague draft, honestly. Numbers, deadlines and names pasted into the brief are carried into the draft; the tool is told not to invent new ones.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A general chatbot will write the email too — after you negotiate the prompt and delete the pleasantries around the answer; a mail client\u2019s canned responses cannot take a brief. This page keeps the loop at three fields and one click:',
        ],
        list: [
          'Turn three bullet points into a follow-up that reads like you wrote it',
          'Clean up a tense email without changing what you committed to',
          'Draft a reply that actually covers the points you list, not a generic thank-you',
          'Get a second take with Regenerate instead of retyping a prompt into a chat window',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The readiness rules are visible: a Write brief needs at least ten characters, a Reply needs at least twenty of the incoming email, and anything over the 24,000-character cap is refused with a trim-it message rather than silently truncated. The run button stays disabled until the mode\u2019s minimum is met, so an empty run cannot spend quota.',
          'Errors come back as the gateway\u2019s own words: the daily quota exhausted, with the meter showing what is left and the midnight-UTC reset; the service unavailable; a failed run. The subject line appears only when the mode is Write and the brief implies one — Reply and Improve produce bodies, because the subject already exists in the thread.',
          'The draft autosaves with the fields (sow-email-assistant-v1), so a reload hands the work back; the Via caption is the one thing not persisted, since it describes a run rather than content. And Improve keeps facts exactly by instruction — if the draft needs new content, that is a Write job, not an Improve job.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The text you provide travels to the AI provider for each run — the brief, the draft or the incoming email — and the answers make one stop at ShareOnWeb\u2019s server on the way; nothing is stored there. That is the honest shape of a gateway tool, and the notice under the tool says it every time rather than burying it.',
          'Locally, the input and the last result autosave to this browser\u2019s localStorage so a reload does not lose them; Clear all wipes both. The run consumes one unit of the shared daily AI quota — 25 per day per IP, resetting at midnight UTC.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The gateway caps the answer\u2019s length, so an email that needs to be genuinely long — a contract recap, a multi-thread summary — should be drafted in sections rather than one run. The formatting rule is worth knowing too: no subject line unless the brief implies one, which is why Improve and Reply outputs paste cleanly into a reply window.',
          'The placeholder rule cuts both ways: the draft will not invent a [Name] unless your brief forces a name, so put the recipient and the specifics in the brief when they matter. Tone words do real work — a brief that says what went wrong gets a better Apologetic draft than one that only asks for apologies.',
          '⌘/Ctrl+Enter runs from any field, and Copy takes the whole draft including a subject line when one was produced. Regenerate always works from the same fields, so changing the brief first and regenerating second is the honest loop.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- meeting-notes
  'meeting-notes': {
    lede: [
      'AI Meeting Notes turns the transcript you already have into the minutes you were going to write anyway. Drop a Zoom export, voice-recorder text or your own shorthand, and get a two-sentence overview, the decisions actually made, action items with owners — or an honest Unassigned — the questions left open, and the next steps, in the meeting\u2019s own language. The structure is the standard minutes skeleton, so the output drops into a recap email or a wiki page without reformatting.',
      'The tool is told not to invent anything: names keep their spelling, numbers keep their value, and unclear points land under Open questions instead of being smoothed into confident prose. The file, if you drop one, is read on this device first; only the text travels to the AI gateway, once, to build the minutes — and nothing is stored.',
    ],
    sections: [
      {
        heading: 'What AI Meeting Notes is for',
        paragraphs: [
          'Every meeting ends with the same debt: notes owed. The recording or the raw transcript usually exists — a Zoom export, a recorder file transcribed elsewhere, a stream of shorthand — but it is forty minutes of unstructured speech, and the reader needs five headings. This page does that conversion: text in, minutes out, one pass.',
          'It is an organizer of text, not a listener: it does not record the meeting (Voice Notes dictates live) and it does not separate speakers by voice (it reads whatever names the transcript carries). Feed it the messiest transcript you have; the instruction to structure without inventing is the product.',
        ],
      },
      {
        heading: 'How the minutes are produced',
        paragraphs: [
          'The local half is the reading. A dropped file is parsed on this device: pdf.js extracts the text of a PDF — the first twenty-five pages — mammoth reads a DOCX, and TXT or MD files are read as-is, with the source named and sized under the drop zone. The extracted text lands in the same editable box as a paste, so fixing a garbled line before the run costs nothing. Pasted text works the same; either way the box holds up to 24,000 characters and a run needs at least a short paragraph of material.',
          'One request goes to the gateway\u2019s meeting-notes task with the transcript as the payload. The prompt fixes the structure — Overview in two sentences, then Decisions, Action items with the owner in parentheses when the transcript names one and Unassigned when it does not, Open questions, Next steps — and repeats the guardrails: keep the meeting\u2019s language, keep names exactly as spelled, never invent facts, names or numbers, and put anything unclear under Open questions.',
          'The minutes come back as plain text with simple headings, land in the card, and are yours to fix before they are yours to send.',
        ],
      },
      {
        heading: 'Step by step: transcript to minutes',
        paragraphs: [
          'Drop a transcript — the zone reads Drop a transcript (TXT, MD, DOCX, PDF), and the hint says the file is read on this device first — or paste the raw notes into the box below it, with a Paste button for the clipboard. The Loaded line confirms the source file\u2019s name and size once the text is extracted.',
          'Press Write the minutes, or ⌘/Ctrl+Enter. The card fills with the five sections; read it against the meeting as you remember it and fix anything — a name spelled differently than the transcript had it, an owner that should move.',
          'Copy takes the whole minutes text; Download .md saves it as a markdown file for the wiki. Load sample restores the built-in demo transcript and its minutes; Clear all wipes the transcript and the minutes together. The sample is worth one look before the first real run — it shows the input the tool expects and the shape of the minutes it returns.',
        ],
      },
      {
        heading: 'Choosing what to feed it',
        paragraphs: [
          'The tool has one setting-shaped decision, and it is the input. A transcript with speaker names at line starts produces owners on action items; a transcript without them produces Unassigned everywhere, honestly. Dates, amounts and numbers in the input are what keep the minutes factual — the tool is told to copy them, not interpret them.',
          'Language follows the transcript: the minutes are written in the meeting\u2019s own language, so a Hindi meeting produces Hindi minutes without a translation step. Shorthand is acceptable — rough notes become structured minutes the same way a verbatim transcript does, as long as the material names its actors.',
          'After the run, the minutes are ordinary text: edit a heading, split an action item, reassign an owner. The output is a first draft of a document people will read, and the last mile of judgment stays with you.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'The meeting platform\u2019s own AI needs the recording, uploads every word of it and sits behind a subscription; a human note-taker costs a participant\u2019s attention for the whole hour. This page takes the text that already exists and makes one pass:',
        ],
        list: [
          'Turn a Zoom transcript export into minutes before the recap email is due',
          'Structure voice-recorder text from an in-person meeting nobody recorded on the platform',
          'Pull decisions and owners out of a rambling transcript without reading it twice',
          'Do it on a shared or borrowed machine, with nothing installed and nothing stored',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The file failures are named, not silent: a PDF whose text does not extract — a scan — is refused with the advice to run it through OCR Studio first and paste the text here; an unreadable file gets a plain could-not-read line. PDF extraction covers the first twenty-five pages, so a longer document needs trimming; the 24,000-character cap and the minimum length are enforced with messages that say which one you hit.',
          'Gateway errors arrive verbatim: the daily quota exhausted, with the meter and its midnight-UTC reset on the page; the service unavailable; a failed run. A refused input consumes no quota — the input guards run before the run is counted.',
          'The no-invention rule is a strong instruction, not magic: check numbers, dates and owner spellings against the transcript before the minutes travel. Unassigned is a feature — an action item without a named owner is marked rather than guessed — but it is also a signal to go back and find out who actually took the job. Open questions is where ambiguity belongs — a decision the transcript half-states surfaces there instead of being sharpened into a false certainty.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Reading the file happens in your browser, and only the pasted or extracted text travels to the AI gateway, once, to build the minutes — nothing is stored on any server. The uploaded file itself never leaves the device; even its name and size live only as a transient label in the tab.',
          'What persists locally is a draft in this browser\u2019s localStorage (sow-meeting-notes-v1): the transcript and the minutes survive a reload, stay on this device, and Clear all wipes them. The run consumes one unit of the shared daily AI quota — 25 per day per IP, resetting at midnight UTC. Because the gateway keeps no copy, a second pass over the same transcript costs another quota unit and nothing else.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The section order is the convention because it mirrors how minutes are read: what the meeting was, what it settled, who does what, what remains unresolved, what happens next. Action items carry owners in parentheses exactly when the transcript names one — the honest default is Unassigned, which reads as a task, not a guess.',
          'Transcript hygiene pays directly: speaker names at the start of lines, decisions said as decisions, numbers spoken clearly. The tool copies what it finds; it cannot infer an owner the transcript never named.',
          'The .md download makes the wiki or the recap email a paste away, and the gateway caps the answer\u2019s length — a marathon session with a dozen decisions may compress harder than you would like. The honest fix is a second pass with the later half of the transcript, merged into one document afterward.',
        ],
      },
    ],
  },
}
