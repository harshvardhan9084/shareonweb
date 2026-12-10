'use client'

// Text-to-speech reader built on the browser's own speechSynthesis engine.
// The text is split into sentences first, and each sentence is queued as its
// own utterance whose onend advances to the next one — so the active
// sentence is exactly known at all times, which is what drives the live
// highlight in the preview (boundary events, the alternative, are unreliable
// across browsers). A sentence longer than the utterance cap is hard-split
// into sub-chunks that share its highlight, because every major browser
// silently truncates or stalls a single long utterance. Voice, rate, pitch
// and volume come from the installed voices; the voice list is loaded in an
// effect (it arrives asynchronously via the voiceschanged event), never
// during render. Every playback run carries a generation id: stop, a new
// start and unmount all bump it, so callbacks from a cancelled utterance can
// never resurrect an old queue midway through a new one. When the browser
// has no synthesis support, or no installed voices, the page says so
// honestly instead of pretending to play.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { FileUp } from 'lucide-react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

/** Pure sentence splitter: cut after runs of terminal punctuation
 *  (. ! ? …, so a run like "?!" counts once) only when the punctuation is
 *  followed by whitespace or the end of the text — which is why "3.5",
 *  "v1.2" and decimals never split mid-number. Punctuation stays attached
 *  to the sentence it ends. A fragment with no ending punctuation and fewer
 *  than ~3 words is merged into the previous sentence ("Hi there. ok" reads
 *  as one sentence, not a clipped two-word utterance); a lone leading
 *  fragment has nothing to merge into and stands as-is. Text without any
 *  terminal punctuation is a single sentence; empty input yields none. */
export function splitSentences(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  const raw: string[] = []
  const cuts = /[.!?…]+(?=\s|$)/g
  let start = 0
  let cut: RegExpExecArray | null
  while ((cut = cuts.exec(trimmed)) !== null) {
    const end = cut.index + cut[0].length
    const piece = trimmed.slice(start, end).trim()
    if (piece) raw.push(piece)
    start = end
    while (start < trimmed.length && /\s/.test(trimmed[start])) start += 1
  }
  const tail = trimmed.slice(start).trim()
  if (tail) raw.push(tail)
  const sentences: string[] = []
  for (const piece of raw) {
    const unterminated = !/[.!?…]$/.test(piece)
    const fewWords = piece.split(/\s+/).length < 3
    if (sentences.length > 0 && unterminated && fewWords) {
      sentences[sentences.length - 1] = `${sentences[sentences.length - 1]} ${piece}`
    } else {
      sentences.push(piece)
    }
  }
  return sentences
}

/** One utterance in the playback queue: the sentence it belongs to (for the
 *  highlight) and the text actually handed to the engine. */
interface SpeakChunk {
  sentence: number
  text: string
}

/** Engines truncate or stall one very long utterance, so a sentence beyond
 *  this cap is hard-split into sub-chunks that all map to the same highlight. */
const UTTERANCE_CAP = 220

function buildQueue(sentences: string[]): SpeakChunk[] {
  const queue: SpeakChunk[] = []
  sentences.forEach((sentence, si) => {
    if (sentence.length <= UTTERANCE_CAP) {
      queue.push({ sentence: si, text: sentence })
      return
    }
    for (let i = 0; i < sentence.length; i += UTTERANCE_CAP) {
      queue.push({ sentence: si, text: sentence.slice(i, i + UTTERANCE_CAP).trim() })
    }
  })
  return queue
}

const SAMPLE =
  'Reading aloud is one of the oldest proofreading tricks. Your ear catches what your eye slides past: the repeated word, the missing comma, the sentence that never ends. Set a slower rate for proofreading, a faster one for getting through an article, and pick the voice that stays clear to you for long stretches.'

/** The TTS panel settings that persist between visits (sow-tts-settings-v1):
 *  voice, rate, pitch and volume. The typed text is deliberately NOT here —
 *  it is a payload and can be sensitive, so it keeps zero persistence even
 *  though useDraft could carry it. There is no export format to remember:
 *  the browser's speech engine plays, it does not render a file. */
interface TtsSettings {
  voiceURI: string
  rate: number
  pitch: number
  volume: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: TtsSettings = {
  voiceURI: '',
  rate: 1,
  pitch: 1,
  volume: 1,
}

/** Text-file drop-in cap: this tool reads plain text only, and the input is
 *  a textarea, not a document viewer — 200 KB is already ~30k words. */
const TEXT_FILE_CAP = 200 * 1024
const TEXT_FILE_CAP_LABEL = '200 KB'

function isTextFile(f: File): boolean {
  return /\.(txt|md|markdown)$/i.test(f.name) || f.type === 'text/plain' || f.type === 'text/markdown'
}

/** Decode raw text-file bytes to a string. Honors a leading BOM (UTF-8,
 *  UTF-16LE, UTF-16BE — TextDecoder strips it when decoding), then tries
 *  strict UTF-8 and falls back to Windows-1252, the classic Windows default
 *  whose curly quotes live at 0x93/0x94. Reading with the wrong charset would
 *  otherwise load mojibake and read it aloud. Windows-1252 maps every byte,
 *  so this always returns text. */
function decodeTextBytes(bytes: Uint8Array): { text: string; encoding: string } {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(bytes), encoding: 'UTF-8' }
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(bytes), encoding: 'UTF-16 LE' }
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: new TextDecoder('utf-16be').decode(bytes), encoding: 'UTF-16 BE' }
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'UTF-8' }
  } catch {
    return { text: new TextDecoder('windows-1252').decode(bytes), encoding: 'Windows-1252' }
  }
}

function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

// ---------------------------------------------------------------- drop-anywhere
// Card-level drag & drop: the whole tool card accepts a drop, not just a
// button. The same helper shape the file tools use; a text file dropped
// anywhere lands in the input after the same checks as the button.

function DropAnywhere({
  onFiles,
  testid,
  className,
  children,
}: {
  onFiles: (files: File[]) => void
  testid?: string
  className?: string
  children: ReactNode
}) {
  const [active, setActive] = useState(false)
  return (
    <div
      className={cn(
        'relative rounded-xl transition-shadow',
        active && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
        className,
      )}
      onDragEnter={(e) => {
        e.preventDefault()
        setActive(true)
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
        setActive(false)
      }}
      onDrop={(e) => {
        setActive(false)
        if (e.nativeEvent.defaultPrevented) return
        e.preventDefault() // keep the browser from opening the file
        const files = Array.from(e.dataTransfer.files)
        if (files.length) onFiles(files)
        else if (e.dataTransfer.types.includes('text/plain')) {
          toast.info('That was text, not a file — drop files instead of text')
        }
      }}
    >
      {children}
      {active && (
        <div
          data-testid={testid}
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-xl border-2 border-dashed border-primary bg-primary/5"
        >
          <p className="rounded-full border border-primary/30 bg-background/95 px-4 py-2 text-sm font-medium text-primary shadow-sm">
            Drop a .txt or .md file anywhere on this card
          </p>
        </div>
      )}
    </div>
  )
}

/** Capability probe via useSyncExternalStore — the React-19-correct way to
 *  branch on a browser API without reading window during render: the server
 *  snapshot says "not supported", the client snapshot checks the real API,
 *  and React reconciles the two right after hydration. */
const noopSubscribe = () => () => {}

export function TtsTool() {
  // The text itself is a payload and can be sensitive — it never persists.
  const [text, setText] = useState(SAMPLE)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  const [sentenceIndex, setSentenceIndex] = useState(-1)
  const [loaded, setLoaded] = useState<{ name: string; words: number; encoding?: string } | null>(null)
  const [pendingLoad, setPendingLoad] = useState<{ name: string; encoding?: string; text: string } | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  // Playback-side failure line (distinct from fileError): two utterances in a
  // row failing usually means the chosen voice cannot speak at all.
  const [playError, setPlayError] = useState<string | null>(null)
  const runRef = useRef(0)
  const errStreakRef = useRef(0)
  const textFileRef = useRef<HTMLInputElement | null>(null)

  // panel settings, persisted in this browser (sow-tts-settings-v1) and
  // restored on mount — voice, rate, pitch and volume come back where they
  // were left; the text stays session-only (see above)
  const [settings, set] = useToolSettings('tts', DEFAULTS)
  const { voiceURI, rate, pitch, volume } = settings
  // The voice list loads asynchronously; the loader below must see the current
  // stored voice without re-running on every settings change, so mirror it in
  // a ref (synced in an effect, never read during render).
  const voiceURIRef = useRef(voiceURI)
  useEffect(() => {
    voiceURIRef.current = voiceURI
  }, [voiceURI])

  const supported = useSyncExternalStore(
    noopSubscribe,
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
    () => false,
  )
  const support: 'ok' | 'none' = supported ? 'ok' : 'none'

  const sentences = useMemo(() => splitSentences(text), [text])
  const utterances = useMemo(() => buildQueue(sentences), [sentences])

  // The voice list arrives asynchronously (voiceschanged event, sometimes
  // only after a short delay) — load it from timeouts and the subscription,
  // never synchronously in the effect body. A stored voice that still exists
  // in the installed list wins; otherwise the default preference picks one.
  useEffect(() => {
    if (!supported) return
    const synth = window.speechSynthesis
    const load = () => {
      const list = synth.getVoices()
      if (list.length) {
        setVoices(list)
        const prev = voiceURIRef.current
        if (!(prev && list.some((v) => v.voiceURI === prev))) {
          const preferred =
            list.find((v) => v.lang.startsWith('en') && v.localService) ??
            list.find((v) => v.lang.startsWith('en')) ??
            list[0]
          set({ voiceURI: preferred?.voiceURI ?? '' })
        }
      }
    }
    const t0 = setTimeout(load, 0)
    synth.addEventListener('voiceschanged', load)
    const t1 = setTimeout(load, 400)
    return () => {
      clearTimeout(t0)
      clearTimeout(t1)
      synth.removeEventListener('voiceschanged', load)
      runRef.current += 1
      synth.cancel()
    }
  }, [supported, set])

  function stop() {
    runRef.current += 1
    window.speechSynthesis?.cancel()
    setSpeaking(false)
    setPaused(false)
    setSentenceIndex(-1)
    setPlayError(null)
  }

  /** Start (or restart) playback at a sentence — used by Read aloud
   *  (sentence 0) and by clicking any line in the preview. The run id
   *  captured here makes every callback of this queue inert the moment
   *  stop, another start or unmount bumps it, so a cancelled utterance can
   *  never advance the queue that replaced it. Pause/resume still operates
   *  on the current utterance through speechSynthesis itself. */
  function startFrom(sentence: number) {
    if (support !== 'ok') return
    if (sentence < 0 || sentence >= sentences.length) return
    const synth = window.speechSynthesis
    synth.cancel()
    const run = ++runRef.current
    errStreakRef.current = 0
    setSpeaking(true)
    setPaused(false)
    setSentenceIndex(sentence)
    setPlayError(null)
    const queue = buildQueue(sentences)
    const first = queue.findIndex((c) => c.sentence >= sentence)
    if (first === -1) return
    const speakChunk = (i: number) => {
      if (runRef.current !== run) return
      if (i >= queue.length) {
        setSpeaking(false)
        setPaused(false)
        setSentenceIndex(-1)
        return
      }
      const u = new SpeechSynthesisUtterance(queue[i].text)
      const v = voices.find((x) => x.voiceURI === voiceURI)
      if (v) {
        u.voice = v
        u.lang = v.lang
      }
      u.rate = rate
      u.pitch = pitch
      u.volume = volume
      u.onstart = () => {
        if (runRef.current === run) setSentenceIndex(queue[i].sentence)
      }
      u.onend = () => {
        if (runRef.current !== run) return
        errStreakRef.current = 0 // a clean end resets the failure streak
        speakChunk(i + 1)
      }
      u.onerror = () => {
        if (runRef.current !== run) return
        errStreakRef.current += 1
        if (errStreakRef.current >= 2) {
          // Two consecutive failures — the voice itself is not working; stop
          // instead of gliding through the rest as silence.
          setSpeaking(false)
          setPaused(false)
          setSentenceIndex(-1)
          setPlayError('Speech playback failed — try another voice.')
          return
        }
        speakChunk(i + 1)
      }
      synth.speak(u)
    }
    speakChunk(first)
  }

  function read() {
    startFrom(0)
  }

  function togglePause() {
    const synth = window.speechSynthesis
    if (!speaking) return
    if (paused) {
      synth.resume()
      setPaused(false)
    } else {
      synth.pause()
      setPaused(true)
    }
  }

  // ------------------------------------------------------ text-file drop-in

  function applyLoad(name: string, content: string, encoding?: string) {
    stop() // sentence indices refer to the old text — never let a queue linger
    setText(content)
    setLoaded({ name, words: countWords(content), encoding })
    setPendingLoad(null)
    setFileError(null)
  }

  function queueLoad(name: string, content: string, encoding?: string) {
    // Two-step when the input already carries real text (anything beyond the
    // untouched sample): the confirm below states what will be replaced.
    if (text.trim().length > 0 && text !== SAMPLE) {
      setPendingLoad({ name, text: content, encoding })
      return
    }
    applyLoad(name, content, encoding)
  }

  function handleTextFiles(files: File[]) {
    setFileError(null)
    const f = files.find(isTextFile)
    if (!f) {
      setFileError(
        'Only .txt and .md files load here — PDFs and DOCX are not supported; the document tools (chat-with-pdf, pdf-text) read those formats.',
      )
      return
    }
    if (f.size > TEXT_FILE_CAP) {
      const mb = f.size / (1024 * 1024)
      setFileError(
        `“${f.name}” is ${mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(f.size / 1024)} KB`} — the limit here is ${TEXT_FILE_CAP_LABEL}. Paste the section you need instead.`,
      )
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (!(reader.result instanceof ArrayBuffer)) {
        setFileError(`Could not read “${f.name}” — the browser returned no data.`)
        return
      }
      const { text: content, encoding } = decodeTextBytes(new Uint8Array(reader.result))
      if (!content.trim()) {
        setFileError(`“${f.name}” is empty — there is nothing to read aloud.`)
        return
      }
      queueLoad(f.name, content, encoding)
    }
    reader.onerror = () => {
      setFileError(`Could not read “${f.name}” — the browser refused the file.`)
    }
    // Read raw bytes and charset-detect: readAsText's default UTF-8 turns a
    // Windows-1252 file into mojibake that would then be read aloud.
    reader.readAsArrayBuffer(f)
  }

  const disabled = support !== 'ok' || sentences.length === 0

  return (
    <DropAnywhere onFiles={handleTextFiles} testid="tts-dropanycard" className="space-y-4">
      {support === 'none' && (
        <p role="status" data-testid="tts-unsupported" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          This browser has no speech synthesis engine — the Web Speech API is not available here, so the page
          can only prepare text, not speak it. Chrome, Edge and Safari all ship one.
        </p>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tts-input">Text to read aloud</Label>
          <span data-testid="tts-chunks" className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            {sentences.length} {sentences.length === 1 ? 'sentence' : 'sentences'}
            {utterances.length > sentences.length ? ` · ${utterances.length} utterances` : ''}
          </span>
        </div>
        <Textarea
          id="tts-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-40 max-h-64 overflow-y-auto text-sm"
          placeholder="Paste an article, an email, your own draft…"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11"
          data-testid="tts-file-input"
          title="Loading a file replaces the text in the input"
          onClick={() => textFileRef.current?.click()}
        >
          <FileUp className="size-4" aria-hidden="true" />
          Load a .txt or .md file
        </Button>
        <span className="text-xs text-muted-foreground">
          Up to {TEXT_FILE_CAP_LABEL} · loading replaces the text above · or drop the file anywhere on this card
        </span>
        {loaded && (
          <span
            data-testid="tts-loaded-name"
            role="status"
            className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground"
          >
            Loaded {loaded.name} · {loaded.words.toLocaleString()} words
            {loaded.encoding ? ` · ${loaded.encoding}` : ''}
          </span>
        )}
        <input
          ref={textFileRef}
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [])
            if (files.length) handleTextFiles(files)
            e.target.value = ''
          }}
        />
      </div>

      {fileError && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {fileError}
        </p>
      )}

      {pendingLoad && (
        <div role="group" aria-label="Confirm replacing the text" className="rounded-lg border border-amber-600/40 bg-amber-500/10 px-3 py-2.5 text-sm">
          <p className="text-amber-800 dark:text-amber-300">
            “{pendingLoad.name}” ({countWords(pendingLoad.text).toLocaleString()}{' '}
            {countWords(pendingLoad.text) === 1 ? 'word' : 'words'}) will replace the text currently in the input.
          </p>
          <div className="mt-2 flex gap-2">
            <Button type="button" size="sm" onClick={() => applyLoad(pendingLoad.name, pendingLoad.text, pendingLoad.encoding)}>
              Replace text
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setPendingLoad(null)}>
              Keep current text
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tts-voice">Voice ({voices.length} installed)</Label>
          <Select value={voiceURI} onValueChange={(v) => set({ voiceURI: v })} disabled={voices.length === 0}>
            <SelectTrigger id="tts-voice" className="w-full" aria-label="Voice">
              <SelectValue placeholder={voices.length === 0 ? 'No voices installed' : 'Pick a voice'} />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {voices.map((v) => (
                <SelectItem key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang}){v.localService ? '' : ' · network'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="tts-rate">Rate</Label>
            <input
              id="tts-rate"
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={rate}
              onChange={(e) => set({ rate: Number.parseFloat(e.target.value) })}
              className="w-full"
              aria-valuetext={`${rate.toFixed(1)} times`}
            />
            <p data-testid="tts-rate" className="text-center text-xs font-medium tabular-nums text-muted-foreground">
              {rate.toFixed(1)}×
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tts-pitch">Pitch</Label>
            <input
              id="tts-pitch"
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={pitch}
              onChange={(e) => set({ pitch: Number.parseFloat(e.target.value) })}
              className="w-full"
            />
            <p data-testid="tts-pitch" className="text-center text-xs font-medium tabular-nums text-muted-foreground">
              {pitch.toFixed(1)}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tts-volume">Volume</Label>
            <input
              id="tts-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => set({ volume: Number.parseFloat(e.target.value) })}
              className="w-full"
              aria-valuetext={`${Math.round(volume * 100)} percent`}
            />
            <p data-testid="tts-volume" className="text-center text-xs font-medium tabular-nums text-muted-foreground">
              {Math.round(volume * 100)}%
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" id="tts-read" onClick={read} disabled={disabled}>
          Read aloud
        </Button>
        <Button type="button" variant="outline" onClick={togglePause} disabled={!speaking}>
          {paused ? 'Resume' : 'Pause'}
        </Button>
        <Button type="button" variant="outline" onClick={stop} disabled={!speaking}>
          Stop
        </Button>
        {speaking && (
          <span data-testid="tts-progress" className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground" aria-live="polite">
            {paused ? 'Paused' : 'Speaking'} — sentence {Math.max(sentenceIndex + 1, 1)} of {sentences.length}
          </span>
        )}
      </div>

      {playError && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {playError}
        </p>
      )}

      {sentences.length > 1 && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="text-sm font-semibold">Sentence preview</p>
            <p className="text-xs text-muted-foreground">Click a line to start reading there</p>
          </div>
          <ol className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {sentences.map((sentence, i) => {
              const current = speaking && i === sentenceIndex
              const spoken = speaking && sentenceIndex !== -1 && i < sentenceIndex
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => startFrom(i)}
                    disabled={support !== 'ok'}
                    aria-current={current ? 'true' : undefined}
                    title={`Read from sentence ${i + 1}`}
                    className={cn(
                      'flex min-h-11 w-full items-start rounded-lg border px-3 py-2.5 text-left text-[13px] leading-relaxed transition-colors',
                      current
                        ? 'border-primary/50 bg-primary/5 font-medium'
                        : spoken
                          ? 'border-transparent bg-muted/30 text-muted-foreground/70'
                          : 'text-muted-foreground hover:bg-muted/40',
                    )}
                  >
                    <span className="mr-2 shrink-0 font-mono text-xs">{i + 1}</span>
                    <span className="min-w-0">{sentence}</span>
                    <span className="sr-only"> — read from here</span>
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">
            Each sentence is spoken as its own utterance, so the accent line is always exactly what you
            hear — lines already read dim, lines ahead stay plain. Browsers cut off single long
            utterances, so a sentence longer than {UTTERANCE_CAP} characters is still chunked internally
            before it reaches the engine.
          </p>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Voices are whatever your operating system and browser ship — nothing is downloaded here. The tool
        prefers a locally installed English voice by default; network voices are labelled, since they can be
        slower and may stop working offline.
      </p>

      <PrivacyStrip detail="Speech runs through the browser's own engine on this device — the text is not uploaded anywhere, is never stored (it can be sensitive), and nothing is recorded. Your voice, rate and pitch settings stay in this browser (sow-tts-settings-v1)." />
    </DropAnywhere>
  )
}
