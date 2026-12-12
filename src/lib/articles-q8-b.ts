import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch B — video-to-audio, video-mute, video-speed, video-rotate,
// video-crop. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_B: Record<string, AppArticle> = {
  // ---------------------------------------------------------- video-to-audio
  'video-to-audio': {
    lede: [
      'Video to Audio pulls the sound track out of a video and hands it back as an audio file: MP3 at 320, 192 or 128 kbps, AAC M4A at 192 or 128, or uncompressed WAV PCM 16-bit. The audio is your video\u2019s own track — the duration stays exactly the same, and no source-video quality is involved, because the picture is discarded, not converted. A recorded lecture becomes something to listen to on a commute, an interview\u2019s track becomes material for transcription, and a clip\u2019s soundtrack becomes the song you actually wanted to keep.',
      'Everything runs on this device. ffmpeg.wasm — a WebAssembly build of ffmpeg — executes in this tab on your CPU: drop a video, pick a format and bitrate, press Extract audio, and listen to the export in the tab before you download it. The engine itself, about 32 MB, is fetched from this site once and served from the browser cache afterwards; nothing else moves. There is no account, no queue and no upload, and the export takes its name from your video.',
    ],
    sections: [
      {
        heading: 'What Video to Audio is for',
        paragraphs: [
          'The job is older than the tools that make it hard: you have a video file, and you want the sound in it without the picture. Lectures recorded for watching that will really be listened to. Interview footage whose audio is the deliverable. Conference talks, webinars and stage recordings where the camera never moves and the value is entirely in the track. Music clips where the song is the point and the video is packaging. This page takes the file you already have and returns its audio, alone, in the format you choose.',
          'It is worth being clear about what does not happen, because the page says so itself: no source-video quality is involved. The picture is discarded, not converted, so there is no resolution to lose and no video bitrate to argue about. The audio is the video\u2019s own track, demuxed from the container and re-encoded to audio only — which is why the export\u2019s duration matches the video exactly, and why the video\u2019s sharpness, codec or file size have nothing to do with the result.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The engine is ffmpeg.wasm, a WebAssembly build of ffmpeg compiled to run inside a browser tab. This site self-hosts it: about 32 MB, fetched from the site\u2019s own /ffmpeg path on the first job and served from the browser cache after that. The build is single-threaded, so it runs on any browser without the special flags multithreaded wasm requires. When you press the button, the video\u2019s bytes are read into memory and written into the engine\u2019s in-memory filesystem, and ffmpeg is invoked with the exact command line the job needs.',
          'That command starts with -i for the input and -vn to throw the video stream away, then picks the audio encoder your format implies: libmp3lame with a bitrate flag for MP3, the native aac encoder for M4A, or pcm_s16le for WAV. Decoding and re-encoding happen on your CPU, and the progress bar is fed by the encoder\u2019s own percentage — the line under it says plainly that the work is single-threaded and long clips take real time. A failed engine load is reported with the advice to reload the page, since the engine comes from cache afterwards; Cancel terminates the running job, and the engine reloads from cache in a second or two on the next run.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a video onto the zone titled \u201cDrop a video to pull its audio\u201d — the hint underneath names MP4, WebM, MOV and MKV — or press \u201cTry a sample clip\u201d, which records a short test clip in this tab rather than fetching one from anywhere. The probe then plays your actual file locally, with a scrubber and a line showing the name, size, dimensions and duration in plain text.',
          'Pick the format from the Audio format row — MP3, M4A (AAC) or WAV — and a bitrate from the row beside it: 320, 192 or 128 kbps for MP3, 192 or 128 for M4A. The bitrate row disappears for WAV, which has none. Then press \u201cExtract audio\u201d; while it runs the button reads \u201cExtracting…\u201d, a Cancel button sits beside it, and the engine status line above walks from \u201cLoading the ffmpeg engine…\u201d to \u201cEngine ready\u201d.',
          'The result panel plays the exact export through an audio player before you download, sizes it against the source with the difference shown as a percentage, and carries a note repeating the fact that matters here: the audio is the video\u2019s own track, duration unchanged. The file downloads under your video\u2019s name with the new extension — lecture.mp3, not a generic output name.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'MP3 is the compatibility choice: it plays on everything, and at 192 kbps — the default — speech and most music come through cleanly. 320 kbps is the setting for music you intend to keep; 128 kbps is the size-saver for voice, where the difference is rarely audible.',
          'M4A (AAC) is the modern alternative and the native audio codec inside MP4 video: the page offers 192 and 128 kbps, and the format is the natural pick when the audio is headed onward into video editing rather than straight to ears.',
          'WAV is the no-compromise option: PCM 16-bit, every sample uncompressed, no bitrate to choose — the page hides the bitrate row when WAV is selected, and its result note warns that you should expect a large file. Pick WAV when the audio is going into editing and you do not want a second lossy generation; pick MP3 or M4A when it is headed for listeners. Whichever format and bitrate you choose is remembered between visits, so the next export starts where the last left off.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'An upload-based converter site can do this job too, but the file does the travelling: a private lecture, an internal interview or unreleased music ends up on somebody else\u2019s server, often behind a queue, sometimes behind an account. Here the video never leaves the tab, and there is no queue because your CPU is the worker.',
          'Desktop ffmpeg produces the same result with the same command, and desktop audio editors add tools this page does not pretend to have — batch conversion, trimming while converting, loudness normalization, channel remixing. This page converts the track as-is, exactly as it sits in the container, and its home jobs are the one-offs:',
        ],
        list: [
          'Turn a recorded lecture into audio for the commute',
          'Pull the interview track out of footage for transcription',
          'Keep the song from a clip without keeping gigabytes of video',
          'Convert on a work laptop or a phone, where nothing can be installed',
          'Keep confidential audio off other people\u2019s servers',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The cap is 300 MB per video, and the reason is stated where it bites: the job holds the file in memory three times over — the File object, the bytes copied out of it, and ffmpeg\u2019s own copy inside the wasm heap. A file over the cap is refused with its size named before any processing starts. Desktop ffmpeg handles anything bigger; hand this page a smaller file and it does the rest.',
          'The engine itself can fail to load — a flaky connection during that first ~32 MB fetch is the usual cause — and the error says so, with the advice to reload the page and try again, because the engine comes from cache after the first success. If a run fails, the error box shows the engine\u2019s own final log lines rather than a generic message; a video with no audio track fails there, and a corrupted file usually announces itself the same way.',
          'Codec reality runs through the whole page: the probe is an ordinary browser video player, so a file whose codec this browser cannot decode will not preview — and cannot be processed, because the engine reads what the browser cannot play. And the honest speed story: encoding is single-threaded on your CPU, so a long video takes proportionally long. Cancel is real, not decorative.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video never uploads. Decoding and encoding run on your CPU inside this tab, and the browser\u2019s network inspector will show nothing but this page and the one-time engine fetch — no file traffic before, during or after the job. You can watch it not happen.',
          'What the page remembers lives in this browser only, under sow-videotoaudio-settings-v1: the format and bitrate you chose, so the next visit starts where the last left off. The video file itself is never persisted; close the tab and it is gone.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Container and codec are different things, and this tool ignores the former: MP4, MOV, MKV and WebM are wrappers around the streams inside, so the tool takes the audio stream from any of them and never minds the wrapper. What it does mind is the audio codec itself, which the browser\u2019s decoder must understand.',
          'Re-encoding has a consequence worth knowing: the audio inside a video is almost always a lossy codec already — AAC in MP4, Opus in WebM — so an MP3 or M4A export is a second lossy generation of it. At the bitrates offered the difference is rarely audible, but the honest escape hatch is WAV: no further loss, at the cost of a much larger file. Duration is unchanged in every format, because nothing touches the track\u2019s timeline.',
          'The -vn in the command is why video quality is a non-issue: the picture is simply not invited to the output. And the sample clip, if you use one, is a couple of seconds of test pattern recorded through MediaRecorder on a canvas in this tab — so trying the tool requires offering it nothing at all.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- video-mute
  'video-mute': {
    lede: [
      'Mute Video deletes a video\u2019s audio track without re-encoding a single frame of the picture. The job is a remux: the video stream is copied exactly as it is into a fresh container, so a large file finishes in seconds and the quality is bit-identical to the source — nothing decodes and nothing re-encodes, so there is no generation loss to worry about. MP4, MOV, MKV and WebM keep their own container; anything else comes out as MP4.',
      'It runs on this device via ffmpeg.wasm — your CPU, in this tab, with the ~32 MB engine fetched once from this site and served from the cache afterwards. One toggle decides whether subtitle and data tracks go with the audio, the muted result plays in the tab before you download it, and the output keeps your video\u2019s name and, where possible, its container.',
    ],
    sections: [
      {
        heading: 'What Mute Video is for',
        paragraphs: [
          'The soundtrack is the part of a clip you cannot always publish: background music you have no license for, a conversation that was not meant for the feed, a private remark picked up by a lapel mic. Removing the audio track makes the picture publishable on its own terms — clips you will score yourself, b-roll destined for an editor who will replace the sound anyway, background loops where any audio is noise, and footage where what was said was fine live and not fine archived.',
          'The tool removes the track entirely; it does not lower the volume, fade it out or duck it under narration — for any of those you want an editor. And it is the mirror image of the Video to Audio page: that one keeps the sound and discards the picture; this one keeps the picture and discards the sound.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The command is short, and that is the whole point: -i for the input, -an to drop audio, and -c:v copy, which tells ffmpeg to move the video stream into the new container without decoding a single frame. A re-encode decodes every frame to raw pixels and rebuilds it; a stream copy moves the compressed packets across untouched, so the picture in the export is bit-for-bit the picture in the source. That is why the job takes seconds on a large file instead of minutes, and why the result note can promise quality unchanged.',
          'The output container mirrors the input for MP4, MOV, MKV and WebM; a file with any other extension remuxes to MP4. For MP4 and MOV output the command adds ffmpeg\u2019s faststart flag, which moves the container\u2019s index to the front of the file so a player — including the result panel in this tab — can start playback before the whole file has loaded.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop the video onto \u201cDrop a video to mute\u201d — the hint names MP4, WebM, MOV and MKV — or record the sample clip, which is drawn and captured in this tab and never fetched. The probe plays the actual file locally, with its name, size, dimensions and duration in plain text below the player, and a scrubber if you want to check anything.',
          'One decision sits below the probe: the switch labelled \u201cAlso strip subtitle and data tracks\u201d, with a short line under it explaining the trade-off. Then press \u201cRemove audio track\u201d — the button reads \u201cMuting…\u201d while the remux runs, a Cancel button sits beside it, and the progress bar labelled Remuxing is fed by the engine\u2019s real percentage.',
          'The result panel plays the muted export in the tab before you download, sizes it against the source, and states the outcome in one line: \u201cNo re-encode — seconds not minutes, quality unchanged\u201d, with the subtitle note appended if that toggle was on. The file keeps your video\u2019s name and its container\u2019s extension.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'There is one setting, and it exists because of a container quirk. With the toggle off, an MP4 remux re-wraps subtitle streams as mov_text — a re-encode of that stream, ironically the only re-encoding in the building — and some containers refuse subtitle streams outright, which can fail the job. With the toggle on, only the picture is kept and subtitles and data streams are dropped at the door.',
          'So: a plain video with no subtitles needs no decision either way. A file with burned-in captions keeps them regardless — burned-in text is part of the picture, and the picture is copied untouched; this toggle concerns subtitle streams, which are text carried alongside the video. A file with soft subs you want gone gets the switch flipped. The choice is remembered between visits; the video is not.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A phone or desktop editor asked to mute a clip will usually re-export the whole thing, recompressing the picture on the way out — the audio is gone and the video has taken a quality hit it did not need. An upload site has the same habit plus the upload. A remux has neither: the picture never decodes, so it cannot degrade, and nothing travels.',
          'Desktop ffmpeg runs this exact command too, and it is the better tool when you want more than this page offers — picking one of several audio tracks rather than dropping them all, muting and trimming in one pass, or batch-processing a folder of clips. This page\u2019s version is for the one file in front of you, on a machine where nothing is installed, right now.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 300 MB cap applies as it does across the video family, for the same reason — the job holds the file in memory three times over: the File object, the bytes copied out of it, and ffmpeg\u2019s own copy inside the wasm heap. An over-cap file is refused with its size named before anything runs.',
          'Because the export is a stream copy, the output plays exactly as well as the browser plays the source codec. The probe and the result panel are ordinary browser players: a file whose codec this browser cannot decode will remux perfectly and still refuse to preview — the bytes are fine, the player is the limit. An already-silent file is harmless here: the command drops whatever audio there is, and a file with none simply passes through the same remux.',
          'Engine failures and cancels behave like the rest of the family: a failed engine load is reported with the advice to reload and retry from cache, Cancel terminates the job immediately and the engine reloads on the next run, and a failed remux surfaces the engine\u2019s own final log lines in the error box.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Nothing uploads, ever — the remux runs on your CPU in this tab, and the network inspector will show the page and the one-time engine fetch and nothing else. The strip-extra toggle is the only thing stored, in this browser, under sow-videomute-settings-v1; the video itself is never persisted and disappears when the tab does.',
          'That asymmetry is deliberate: a toggle is a preference worth remembering, a video is content worth protecting. The muted result lives in the tab as a blob until you download it or close the page.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Stream copy explains the speed; faststart explains the feel of playback. The flag reorders the MP4 index to the file\u2019s front, so the first frames can play while the rest is still arriving — which is why the in-tab result player starts promptly on a large file, and why the export behaves well when hosted on the web.',
          'mov_text is the MP4 answer to subtitle streams, and it is container-level text, not burned-in pixels: soft subs ride alongside the picture and a player shows or hides them at will. Burning captions into the frames is a different operation entirely, and this page does not do it.',
          'Size moves only by what leaves: the export is smaller than the source by roughly the space the dropped track occupied, plus or minus container overhead. Everything else — every frame, at its original bitrate — is the same bytes in a new box.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- video-speed
  'video-speed': {
    lede: [
      'Video Speed re-times a clip anywhere from 0.25x to 4x: presets at 0.5x, 1x, 1.5x, 2x and 4x, plus a custom slider that moves in 0.05 steps across the whole range. The picture is rebuilt with ffmpeg\u2019s setpts filter and a full re-encode; the audio is resampled to match the new pace through a chain of atempo stages, or one toggle mutes it instead. A live estimate shows how long your clip will be at the chosen speed before you run anything.',
      'The page is upfront about the one thing this operation cannot do: preserve pitch. This is a plain resample — audio pitch rises when the clip speeds up and falls when it slows down — and the result note repeats it after every run. Everything happens on this device via ffmpeg.wasm: the probe plays your real clip before the encode, the encode runs on your CPU in this tab, and the result plays here before you download.',
    ],
    sections: [
      {
        heading: 'What Video Speed is for',
        paragraphs: [
          'Speed is a story tool as much as a technical one. Speed a slow process up into a time-lapse people will actually watch. Slow footage down so a detail — a ball\u2019s trajectory, a hand\u2019s movement, a sign gone past too fast — becomes readable. Condense b-roll so thirty seconds of establishment shots take ten. Fit a clip into a slot it is slightly too long for.',
          'The tool gives you the numbers before you commit: once the probe has read your file, a line under the slider states the arithmetic in plain terms — a 12.0s clip plays for 6.0s at 2.00x — so the decision is made against your actual footage, not against a guess. What it does not do is smooth: there are no speed ramps, no ease-in and ease-out, no interpolation inventing in-between frames; one constant factor, start to finish.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The picture is re-timed with setpts, ffmpeg\u2019s presentation-timestamp filter: each frame\u2019s timestamp is multiplied by the reciprocal of your speed, so a 2x run stamps every frame at half its original interval. Because the stream\u2019s timing changes shape, a re-encode is unavoidable — the output is rebuilt through the x264 encoder at CRF 20 on the veryfast preset, frame by frame, which the page says plainly near the button.',
          'The audio gets the same treatment through atempo, ffmpeg\u2019s tempo filter, which has a hard ceiling of 2.0 per stage. The page splits any factor into legal stages automatically: 4x becomes a chain of 2.0 and 2.0, 0.25x becomes 0.5 and 0.5, and 1.5x needs only one stage. The resampled audio is then encoded as AAC at 128 kbps; the mute toggle replaces all of it with -an, dropping audio entirely. The output is always MP4, with the faststart flag so it starts playing before it finishes loading.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a video onto \u201cDrop a video to speed up or slow down\u201d, or press \u201cTry a sample clip\u201d for a short clip recorded in this tab. The probe plays your file locally and reports its duration; the moment it does, the estimate line under the slider starts computing your clip\u2019s new length at whatever speed is selected.',
          'Choose the speed: a preset button or the slider, labelled \u201cCustom speed — 1.50x (0.25–4, step 0.05)\u201d. Decide about audio with the switch \u201cMute the audio instead of resampling it\u201d. Then press \u201cRun at 1.50x\u201d — the button always names the current factor — and watch the honest progress line: a percentage, with the reminder that this is single-threaded on your CPU.',
          'The result panel plays the retimed export in the tab, sizes it against the source, and names the trade: \u201c2.00x — re-encoded (x264 CRF 20). Audio pitch rises or falls with the speed — a plain resample, no pitch preservation\u201d, or simply \u201cAudio removed\u201d if you muted. The download is named for the factor, like \u201c2x-clip.mp4\u201d.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Start from the destination. Time-lapse wants 4x, the preset and the ceiling. Slow-motion study wants 0.25x to 0.5x. Condensing footage usually reads well at 1.5x to 2x — brisk rather than obviously sped up. The slider\u2019s 0.05 steps exist for fitting: when a clip must land on an exact duration, nudge it until the estimate line says so.',
          'The audio decision matters more than the speed decision for most clips. Speech slowed down becomes unintelligible and sped up becomes comic, and music carries the pitch shift obviously — muting is the honest fix whenever the soundtrack was placeholder material anyway, or whenever you plan to lay new audio under the clip. The pitch note is a limit, not a bug: preserving pitch while changing tempo is a different algorithm, and this page does not pretend to run it.',
          'One preset worth understanding: 1x changes nothing about timing — running it simply re-encodes the clip to MP4, audio included. That makes it a quiet WebM-to-MP4 converter, but as a speed job it is a no-op.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload sites change speed too, with the same trade-offs plus the upload; desktop editors add speed ramps, pitch-corrected time stretches and interpolation. Where a desktop editor is genuinely better: a shot that should glide from 1x to 3x, slowed footage that must not stutter, speech that must stay intelligible at 1.5x. This page runs one constant factor with an honest pitch caveat, and does it without installing anything or uploading the file.',
          'Against the same-operation alternatives, the case is the family\u2019s usual one — your CPU, your file, no account — and the typical jobs are single-clip and immediate:',
        ],
        list: [
          'Double-speed a screen recording before sending it',
          'Turn a long process into a watchable time-lapse at 4x',
          'Slow one movement down so it can be studied or copied',
          'Fit a clip to an exact slot using the 0.05-step slider and the duration estimate',
          'Do it on a locked-down machine or a phone, on a file that should not upload',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 300 MB cap applies — the job holds the file three times over in memory: the File object, the bytes copied out of it, and the wasm heap\u2019s own copy — and over-cap files are refused with their size named before processing. The re-encode is the slow path of this family: every frame is decoded and rebuilt, single-threaded on your CPU, so a long clip takes proportionally long. Cancel terminates the job, and the engine reloads from cache on the next run.',
          'Pitch is the documented limit, and it bears repeating: at 4x a voice sounds like tape played fast, at 0.5x like tape played slow. Mute is the clean answer when the original audio was disposable. The probe needs the browser to decode the input — a codec this browser cannot play cannot be processed here either — and a failed engine load is reported with the reload-and-retry advice, since the engine comes from cache after the first success.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The video never uploads: the retime and re-encode run on your CPU in this tab, and the only network traffic is the page itself and the one-time ~32 MB engine fetch. The speed and mute choice are remembered in this browser under sow-videospeed-settings-v1; the file is never persisted and is gone when the tab closes. The result lives in the tab as a blob until you download it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'setpts multiplies timestamps, not frames: every frame stays, none are dropped or invented, so 4x packs the same frames into a quarter of the time and players present them faster. That is why there is no blur and no ghosting — and also why extreme slow motion simply holds the same frames longer rather than showing new in-between ones.',
          'The atempo ceiling is the filter\u2019s own spec, not a page choice: one stage can stretch or compress by at most 2.0, so larger factors chain stages whose product is your speed. The page builds that chain for you and keeps it to the fewest stages the factor allows.',
          'CRF 20 is a quality target rather than a bitrate dial: the encoder spends whatever bytes the content needs to hold that quality, so a clip sped up to a quarter of its length is usually a smaller file, not a worse one. The veryfast preset trades some compression efficiency for encode speed, which matters when every frame passes through a single wasm thread. Audio is re-encoded to AAC 128 kbps in every run, mute aside.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ video-rotate
  'video-rotate': {
    lede: [
      'Rotate Video turns a clip the way it should have been filmed: 90 degrees clockwise or counter-clockwise, a full 180, or a flip — horizontal or vertical. A proof frame rendered from your own file shows the exact resulting orientation before you commit to the encode, and an output-dimensions readout states what the frame becomes, transposed for quarter-turns.',
      'Rotation rewrites frame geometry, so a re-encode is unavoidable and the page says so plainly instead of pretending otherwise: x264 at CRF 20, with the audio track stream-copied untouched. Everything runs on this device via ffmpeg.wasm — your CPU, in this tab — and the result plays here before you download it.',
    ],
    sections: [
      {
        heading: 'What Rotate Video is for',
        paragraphs: [
          'Phones film sideways more often than anyone plans to. The clip plays upright in the phone\u2019s own gallery, which honors the rotation flag in the metadata — and then plays sideways on a laptop player, a web embed, an editor\u2019s timeline or a TV\u2019s media box, which read the pixels instead. Rotating the actual pixels ends the argument: the clip is upright everywhere, on every player, from now on.',
          'Flips are a different job with the same buttons: a horizontal flip mirrors the frame, which fixes footage filmed through glass or water or makes a mirrored effect on purpose; a vertical flip turns the frame upside-down without turning it around. And 180 degrees is the fix for the clip that really was filmed upside-down — a phone mounted wrong, a microscope rig, a gimbal in its wrong mode.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The rotation maps to ffmpeg\u2019s geometry filters directly: transpose=1 for 90 degrees clockwise, transpose=2 for counter-clockwise, and a 180-degree turn is a horizontal flip plus a vertical one. Those filters rewrite the frame\u2019s geometry, so every frame must be decoded, transformed and re-encoded — x264 at CRF 20 on the veryfast preset. The audio stream, which rotation does not concern, is stream-copied untouched, and the MP4 output carries the faststart flag.',
          'The proof frame is the honest part. While you scrub, the page grabs a real frame from your file — seeking in a detached video element and drawing it to a canvas — then renders it through the same canvas transform the ffmpeg filter applies: the same translate, rotate and scale. What you see in the proof is the real result orientation, not an approximation, and it updates as you drag the scrubber, debounced so dragging does not seek on every tick.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a video onto \u201cDrop a video to rotate or flip\u201d — sideways phone clips are the intended guest — or record the sample clip. The probe plays the file locally with a scrubber, and the moment metadata arrives the proof machinery picks a default moment half a second in, or mid-clip for very short files.',
          'Pick the operation from the Rotation row: \u201c90° clockwise\u201d, \u201c90° counter-clockwise\u201d, \u201c180°\u201d, \u201cFlip horizontal\u201d or \u201cFlip vertical\u201d. Underneath, a readout does the arithmetic out loud: \u201cSource 1920×1080 — output 1080×1920 (transposed)\u201d for a quarter-turn, unchanged otherwise. Scrub until the proof frame shows a moment worth judging — the caption timestamps it — and the proof redraws through the new operation as you go.',
          'Press \u201cApply 90° clockwise\u201d — the button always names the chosen operation — and the encode runs with a real progress percentage, a Cancel button beside it. The result panel plays the rotated export in the tab before the download, and the file is named for the operation, like \u201ccw-holiday.mp4\u201d.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Match the operation to how the clip was filmed wrong. Sideways from a phone held the wrong way: the quarter-turn that matches, and the proof frame settles which of clockwise or counter-clockwise is correct in two seconds. Filmed upside-down: 180°. Filmed through a window with the reflection stealing the shot: horizontal flip. Text in frame is the flip caveat — a mirror flips the words too, which is a fix for reflections and a bug for titles.',
          'If the destination expects a particular shape — a platform asking for portrait, a slot cut for landscape — the dimensions readout is the number to check before the encode, because a quarter-turn swaps width and height and nothing else about the frame.',
          'The chosen operation is remembered between visits, so a batch of clips from the same misfilmed session starts with the right button already selected. The proof moment is per-file, as a frame choice should be; only the operation is a setting.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Some players and platforms honor rotation metadata and rotate on playback — which is why a sideways clip sometimes looks fine on the device it came from and wrong everywhere else. Setting metadata is a flag flip; rewriting pixels is an encode. This page rewrites the pixels, because pixels are what every player, editor and embed actually shows, and the re-encode is the honest price of that.',
          'Against upload sites the case is the family\u2019s standard one, sharpened here: rotation jobs are usually personal footage, and there is no reason for it to travel. Desktop editors handle rotation too, with everything else; this page is for the single clip, the locked-down machine, the moment between filming and sending. A desktop tool is genuinely better for batches of clips, for legacy material that needs careful deinterlacing, or when the rotation should be combined with a trim, a speed change or a crop in one pass.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 300 MB cap applies across the family — the job holds the file three times over in memory — and over-cap files are refused with their size named. The re-encode is the slow path: every frame decoded, transformed and rebuilt, single-threaded on your CPU; long clips take proportionally long, and Cancel terminates the job with the engine reloading from cache on the next run.',
          'The proof frame depends on the browser, not the engine: it is grabbed by seeking a video element, with a six-second decode timeout and a three-second seek timeout in the grabber. A file the browser cannot decode shows no proof at all and cannot be processed either; a file that decodes but seeks slowly may simply show the proof late. Codec support is the boundary for this whole page — whatever the browser plays, the tool can rotate.',
          'Audio is stream-copied, which also means it is not fixed: a clip whose audio is already odd stays odd. And the proof is a single frame — it proves geometry, not motion; the result panel\u2019s in-tab playback is the motion proof.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The file never uploads. Rotation and re-encoding run on your CPU in this tab via ffmpeg.wasm; the network inspector shows the page and the one-time ~32 MB engine fetch, nothing else. The chosen operation is the only thing persisted — sow-videorotate-settings-v1, in this browser — because an operation is a preference, while the video and the proof-frame time are per-file selections that vanish with the tab.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Metadata rotation and pixel rotation are different fixes for the same mistake. A display-matrix flag tells a well-behaved player to twist the frame at playback; the transpose filter twists the frame itself. The flag is free and reversible and ignored by plenty of the software that will ever open the file; the pixels are universal and cost a re-encode. This page sells the second, and says so.',
          'Quarter-turns swap dimensions — a 1920×1080 frame becomes 1080×1920 — and the readout states that before the encode, because a destination expecting one shape or the other cares. Flips and 180-degree turns leave dimensions alone.',
          'The audio track is copied, not re-encoded, so its quality is exactly what it was. And CRF 20 is a quality target: the encoder spends the bytes the picture needs to hold that quality, which is why the export\u2019s size tracks the content of the footage rather than a preset dial.',
        ],
      },
    ],
  },

  // -------------------------------------------------------------- video-crop
  'video-crop': {
    lede: [
      'Crop Video keeps a rectangular region of the frame and cuts the rest away — no scaling, no smoothing, just a smaller frame containing exactly what you kept. Width, height and position are clamped to the source dimensions and forced to even numbers, because video encoders need even sizes; ratio presets for 16:9, 1:1, 9:16 and 4:5 recompute a centered crop for you.',
      'Before the encode runs, a proof frame grabbed from your own file dims everything outside the crop rect, so the kept region is visible up front — the real keep/drop split, not a diagram. The crop re-encodes the picture at x264 CRF 20 while the audio stream-copies untouched, and all of it runs on this device via ffmpeg.wasm, in this tab, on your CPU.',
    ],
    sections: [
      {
        heading: 'What Crop Video is for',
        paragraphs: [
          'Frames arrive with too much in them: letterbox bars around a screencast, an accidental sliver of desktop at the edge, a quarter of the frame spent on empty ceiling. Cropping cuts that away. The platform jobs are the common ones: a 9:16 crop turns horizontal footage vertical for shorts and reels, 1:1 squares a clip for a feed, 4:5 fills more of a social timeline, and a hand-set rect zooms the frame down to the one region that matters.',
          'Cropping is not resizing, and the difference is the point: nothing is scaled. The kept region stays at its original resolution, pixel for pixel, so a crop never blurs; the frame simply gets smaller. What it is not: a zoom that adds detail — the kept pixels are all there are — and not an animated crop; one rectangle, chosen once, applies to the whole clip.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The crop is ffmpeg\u2019s crop filter with your four numbers — crop=W:H:X:Y, the width and height of the kept rect and its top-left offset. Everything outside is discarded before encoding, and the picture re-encodes through the x264 encoder at CRF 20 on the veryfast preset, because a changed frame size demands a rebuild. The audio stream-copies untouched, and the MP4 output carries the faststart flag.',
          'The even-number rule is encoder reality, and the page enforces it rather than explaining it away: video encoders need even dimensions, so the tool floors every width and height to an even value — with a floor of 2 — and clamps position so the rect cannot leave the frame. Ratio presets compute the largest centered crop of that ratio that fits the source, with the same evenness applied.',
          'The proof is drawn from your file, not from a diagram: a real frame is grabbed at your scrub position, painted to a canvas, and everything outside the rect is dimmed under a translucent black overlay while the kept region stays bright inside a white outline. Like the rest of the family\u2019s proofs, it redraws as you scrub, debounced so dragging does not seek on every tick.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop the video onto \u201cDrop a video to crop\u201d, or record the sample clip. The probe reads the source dimensions the moment the file\u2019s metadata arrives and seeds the crop rect — full frame on the Source preset — and a status line admits it when that has not happened yet: \u201cWaiting for the probe to read the video\u2019s dimensions — if it never does, this browser cannot decode the file.\u201d',
          'Pick a ratio preset — Source, 16:9, 1:1, 9:16, 4:5 — or set the four fields by hand: Width (px, even), Height (px, even), X offset, Y offset. Editing a field by hand switches the preset to custom, and every value is clamped and floored to even as you type. A readout keeps the arithmetic visible — like \u201cKeeping 1080×1080px at (420, 0) of a 1920×1080 source — sizes are forced even because encoders need even dimensions.\u201d',
          'Scrub the probe to a representative moment and check the proof frame beside it: dimmed areas are cut away, the bright rect is kept, and the caption timestamps the frame. Press \u201cCrop video\u201d — the button stays disabled until the rect is valid — and the encode runs with a real progress percentage. The result plays in the tab before download, named for the kept region, like \u201ccropped-1080x1080-clip.mp4\u201d.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Ratio presets exist because the destinations do: 9:16 for vertical shorts and reels, 1:1 for square feeds, 4:5 for portrait-adjacent timelines, 16:9 to tighten a widescreen frame. Each recomputes a centered crop — the largest of its ratio that fits — which is right when the subject is centered and a starting point when it is not: edit X and Y by hand to slide the rect, and the readout keeps score.',
          'Hand-set W, H, X and Y is for the jobs presets cannot name: cutting a watermark out of one corner, framing a moving subject with margin, matching a client\u2019s exact pixel spec. The evenness and clamping are guardrails, not restrictions to fight — an odd width would be rejected by the encoder downstream anyway.',
          'The ratio preset is remembered between visits; the numeric rect is deliberately not persisted, because it is a per-file selection, meaningless for the next file with different dimensions.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Editors crop too, and do more: keyframed crops that slide over time, blurred-out regions, masks. Where a desktop editor is genuinely better is any of those — motion in the crop, anonymizing a face or a license plate, combining the crop with a trim or a speed change in one pass. This page cuts one static rectangle and says so; its home jobs are the ones that description covers:',
        ],
        list: [
          'Cut letterbox bars or desktop edges off a screencast',
          'Reframe horizontal footage to 9:16, 1:1 or 4:5 for a platform',
          'Zoom the frame down to the one region that carries the information',
          'Trim a watermark or a burned-in overlay off the edge of the frame',
          'Do it on a machine where nothing can be installed, on a file that should not upload',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 300 MB family cap applies — the job holds the file three times over in memory — and the rect is validated before any work starts: an out-of-bounds crop gets a message naming the real source dimensions and suggesting a ratio preset or a fix to W/H/X/Y, and the button stays disabled until the rect is inside again.',
          'The probe is the decoder here: the tool\u2019s numbers come from the browser\u2019s read of the file, so a codec this browser cannot decode never gets past \u201cWaiting for the probe…\u201d. The re-encode is single-threaded on your CPU and long clips take proportionally long — Cancel terminates the job, and the engine reloads from cache on the next run. A failed engine load is reported with the reload-and-retry advice.',
          'Two expectations worth calibrating: cropping cannot add detail — a crop of a soft region is a smaller soft region — and it cuts the whole clip, not a section of it; trimming time is a different job.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Cropping and re-encoding run on your CPU in this tab via ffmpeg.wasm — the video never uploads, and the network inspector will show the page plus the one-time ~32 MB engine fetch and nothing else. The stored preference is the ratio preset alone (sow-videocrop-settings-v1, in this browser); the crop numbers are never persisted, because they belong to the file, not to you across visits. Close the tab and the video, the rect and the result all go with it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Crop and scale are different tools that overlap on the surface: cropping discards pixels and keeps the survivors at full resolution, scaling keeps every pixel and makes it smaller. Cropping a horizontal source to vertical therefore does not zoom — the kept slice is as sharp as the original and no richer in detail. If the destination needs a bigger picture, that is a resize, which this page does not do.',
          'Even numbers come from how encoders store frames, in blocks; the tool\u2019s floor-to-even means a typed 1081 becomes 1080 before the encode, and the same rule is why the smallest possible rect is 2×2 pixels.',
          'At CRF 20 the encoder targets a quality, not a size, so a smaller frame usually costs fewer bytes — the result panel shows the export\u2019s size against the source before you decide anything. And the audio, stream-copied, is exactly the track that went in.',
        ],
      },
    ],
  },
}
