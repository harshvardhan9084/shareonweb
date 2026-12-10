'use client'

// Voice Notes — speech-to-text notes on the browser's own Web Speech API
// (SpeechRecognition / webkitSpeechRecognition, continuous + interimResults).
//
// The data flow here is the honest kind and the page says it plainly: the
// recognition runs in the browser's speech engine — on Chromium that engine
// is the browser vendor's speech service — so spoken audio goes THERE, not
// to ShareOnWeb; nothing about the note touches a ShareOnWeb server. The
// transcript lives in this tab and in its localStorage autosave
// (sow-voice-notes-draft-v1). Support is probed after mount: a browser
// without speech recognition gets a plain-language alert and keeps the
// manual typing path; nothing pretends to listen. The mic level meter opens
// the microphone a second time, alongside recognition (the engine opens it
// itself) — labeled as such. The optional "save the audio too" toggle must
// be decided BEFORE starting: while a session is live it locks, and when on,
// the meter's own stream is written to a WebM in this tab. Every session
// carries a run id so a stale recognition callback can never write into a
// new session; unmount aborts recognition, stops all tracks and cancels the
// meter loop.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Mic, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
  safeFilename,
} from '@/components/instant/instant-kit'
import { getAudioContext, AudioResult } from '@/components/instant/audio-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { useDraft } from '@/hooks/use-draft'

/* ------------------------- Web Speech API typing --------------------------- */

// The DOM lib here does not declare SpeechRecognition, so the tool carries
// minimal local interfaces — no `any`, no global declarations.
interface SpeechRecognitionAltLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean
  readonly length: number
  item(index: number): SpeechRecognitionAltLike
  [index: number]: SpeechRecognitionAltLike
}

interface SpeechRecognitionResultListLike {
  readonly length: number
  item(index: number): SpeechRecognitionResultLike
  [index: number]: SpeechRecognitionResultLike
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number
  readonly results: SpeechRecognitionResultListLike
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string
  readonly message?: string
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
}

interface SpeechRecognitionCtor {
  new (): SpeechRecognitionLike
}

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/* --------------------------------- settings -------------------------------- */

const LANGUAGES: Array<{ id: string; label: string }> = [
  { id: 'en-US', label: 'English (US)' },
  { id: 'en-GB', label: 'English (UK)' },
  { id: 'en-IN', label: 'English (India)' },
  { id: 'hi-IN', label: 'Hindi' },
  { id: 'es-ES', label: 'Spanish (Spain)' },
  { id: 'fr-FR', label: 'French' },
  { id: 'de-DE', label: 'German' },
  { id: 'pt-BR', label: 'Portuguese (Brazil)' },
  { id: 'ru-RU', label: 'Russian' },
  { id: 'ja-JP', label: 'Japanese' },
  { id: 'zh-CN', label: 'Chinese, Mandarin' },
]

interface VoiceNotesSettings {
  lang: string
  saveAudio: boolean
}

// Module-scope constant (useToolSettings doctrine): language and the
// save-audio toggle persist; the words themselves never do.
const DEFAULTS: VoiceNotesSettings = { lang: 'en-US', saveAudio: false }

const DRAFT_KEY = 'sow-voice-notes-draft-v1'

/* ------------------------------ mic meter bits ----------------------------- */

const METER_SEGMENTS = 20
// Meter segment bands: green through ~70%, amber to ~90%, red near clipping
// — the same calibration as the recorder and device-test mic meters.
const meterBand = (i: number): string =>
  i < 14 ? 'bg-emerald-600' : i < 18 ? 'bg-amber-600' : 'bg-destructive'

/** Honest fallback chain for the optional audio capture: Opus WebM first,
 *  bare WebM next, MP4 last (Safari's recorder only answers mp4). */
function pickAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
}

/* ---------------------------------- tool ----------------------------------- */

interface VoiceRefs {
  stream: MediaStream | null
  source: MediaStreamAudioSourceNode | null
  analyser: AnalyserNode | null
  raf: number
  recorder: MediaRecorder | null
}

export function VoiceNotesTool() {
  const [settings, set] = useToolSettings<VoiceNotesSettings>('voice-notes', DEFAULTS)
  const lang = LANGUAGES.some((l) => l.id === settings.lang) ? settings.lang : 'en-US'
  const saveAudio = settings.saveAudio === true

  // The transcript autosaves via the house useDraft hook — the same shape
  // text-tool uses. Interim text is deliberately not persisted.
  const [draft, setDraft, { hydrated }] = useDraft<{ text: string }>(DRAFT_KEY, { text: '' })
  const text = draft.text

  const [support, setSupport] = useState<'unknown' | 'yes' | 'no'>('unknown')
  const [active, setActive] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [meterNote, setMeterNote] = useState<string | null>(null)
  const [level, setLevel] = useState(0)
  const [copied, setCopied] = useState(false)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [recAvailable, setRecAvailable] = useState<boolean | null>(null)

  const recRef = useRef<SpeechRecognitionLike | null>(null)
  const sessionRef = useRef(0)
  const activeRef = useRef(false)
  const meterRef = useRef<VoiceRefs>({ stream: null, source: null, analyser: null, raf: 0, recorder: null })
  const meterGateRef = useRef({ last: 0 })
  const audioChunksRef = useRef<Blob[]>([])

  // Support probes after mount (the repo's deferred-probe pattern — these
  // pages are server-rendered, so a render-time check would mismatch).
  useEffect(() => {
    const t = window.setTimeout(() => {
      setSupport(getRecognitionCtor() ? 'yes' : 'no')
      setRecAvailable(pickAudioMime() !== '')
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  /** Stop the meter loop, its recorder (if any) and every track it opened. */
  const closeMeter = useCallback(() => {
    const m = meterRef.current
    cancelAnimationFrame(m.raf)
    m.raf = 0
    if (m.recorder && m.recorder.state !== 'inactive') {
      try {
        m.recorder.stop()
      } catch {
        /* already stopped */
      }
    }
    m.recorder = null
    m.source?.disconnect()
    m.source = null
    m.analyser = null
    m.stream?.getTracks().forEach((tr) => tr.stop())
    m.stream = null
    setLevel(0)
  }, [])

  // Unmount: invalidate the session, abort recognition, release the mic.
  useEffect(() => {
    return () => {
      sessionRef.current += 1
      activeRef.current = false
      try {
        recRef.current?.abort()
      } catch {
        /* engine already gone */
      }
      recRef.current = null
      closeMeter()
    }
  }, [closeMeter])

  const appendFinal = useCallback(
    (chunk: string) => {
      const clean = chunk.trim()
      if (!clean) return
      setDraft((d) => {
        const prev = d.text
        const sep = prev.length > 0 && !/\s$/.test(prev) ? ' ' : ''
        return { ...d, text: `${prev}${sep}${clean}` }
      })
    },
    [setDraft],
  )

  const openMeter = useCallback(
    async (run: number) => {
      setError(null)
      setMeterNote(null)
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (sessionRef.current !== run) {
          stream.getTracks().forEach((tr) => tr.stop())
          return
        }
        const ctx = getAudioContext()
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 1024
        source.connect(analyser)
        const m = meterRef.current
        m.stream = stream
        m.source = source
        m.analyser = analyser
        const buf = new Uint8Array(analyser.fftSize)
        const tick = () => {
          if (sessionRef.current !== run) return
          analyser.getByteTimeDomainData(buf)
          let sum = 0
          for (let i = 0; i < buf.length; i++) {
            const v = (buf[i] - 128) / 128
            sum += v * v
          }
          const rms = Math.sqrt(sum / buf.length)
          const now = performance.now()
          // Commit at most ~11 times a second — the analyser runs per frame
          // but a 60 fps re-render buys nothing on a 20-segment meter.
          if (now - meterGateRef.current.last > 90) {
            meterGateRef.current.last = now
            setLevel(Math.min(1, rms * 4))
          }
          m.raf = requestAnimationFrame(tick)
        }
        m.raf = requestAnimationFrame(tick)

        // Optional parallel capture: the SAME stream the meter reads, written
        // to a WebM in this tab. Only reachable when toggled on before start.
        if (saveAudio) {
          const mime = pickAudioMime()
          if (!mime) {
            setMeterNote('This browser cannot record audio, so the WebM copy is off — the transcript still works.')
          } else {
            const rec = new MediaRecorder(stream, { mimeType: mime })
            audioChunksRef.current = []
            rec.ondataavailable = (e) => {
              if (sessionRef.current === run && e.data.size > 0) audioChunksRef.current.push(e.data)
            }
            rec.onstop = () => {
              if (sessionRef.current !== run) return
              const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
              if (blob.size > 0) setAudioBlob(blob)
            }
            rec.start(250)
            m.recorder = rec
          }
        }
      } catch {
        setMeterNote(
          'The level meter could not open the microphone (permission or hardware) — recognition itself may still work, and if it does not, its own alert will say so.',
        )
      }
    },
    [saveAudio],
  )

  const start = useCallback(async () => {
    const Ctor = getRecognitionCtor()
    if (!Ctor || activeRef.current) return
    const run = ++sessionRef.current
    setError(null)
    setMeterNote(null)
    setAudioBlob(null)
    setInterim('')
    activeRef.current = true
    setActive(true)

    const rec = new Ctor()
    rec.lang = lang
    rec.continuous = true
    rec.interimResults = true
    rec.maxAlternatives = 1
    rec.onresult = (e) => {
      if (sessionRef.current !== run) return
      let pending = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        const alt = result[0]
        const chunk = alt && typeof alt.transcript === 'string' ? alt.transcript : ''
        if (!chunk) continue
        if (result.isFinal) appendFinal(chunk)
        else pending += chunk
      }
      setInterim(pending.trim())
    }
    rec.onerror = (e) => {
      if (sessionRef.current !== run) return
      if (e.error === 'no-speech') return // the engine ends quietly; onend restarts it
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        activeRef.current = false
        setActive(false)
        closeMeter()
        setError(
          'Microphone permission was denied — recognition cannot run without it. This page records nothing by default either way.',
        )
      } else if (e.error === 'audio-capture') {
        activeRef.current = false
        setActive(false)
        closeMeter()
        setError('No microphone was found to listen to.')
      } else if (e.error === 'network') {
        setError(
          'The speech engine could not reach its service — on most browsers recognition needs a network connection.',
        )
      } else {
        setError(`The speech engine reported: ${e.error}`)
      }
    }
    rec.onend = () => {
      if (sessionRef.current !== run || !activeRef.current) return
      // Continuous sessions still end spuriously on some engines; restart
      // while the session is live, exactly like the interim flow expects.
      try {
        rec.start()
      } catch {
        /* already started — nothing to do */
      }
    }
    recRef.current = rec
    try {
      rec.start()
    } catch {
      activeRef.current = false
      setActive(false)
      setError('The speech engine refused to start — reload the page and try again.')
      return
    }
    await openMeter(run)
  }, [lang, appendFinal, openMeter, closeMeter])

  const stop = useCallback(() => {
    sessionRef.current += 1
    activeRef.current = false
    setActive(false)
    setInterim('')
    try {
      recRef.current?.stop()
    } catch {
      /* engine already stopped */
    }
    recRef.current = null
    closeMeter()
  }, [closeMeter])

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0
  const charCount = [...text].length

  const downloadTxt = useCallback(() => {
    if (!text.trim()) return
    const nameGuess = text.trim().split(/\s+/).slice(0, 6).join(' ')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `${safeFilename(nameGuess, 'voice-notes')}.txt`)
  }, [text])

  const copyTranscript = useCallback(async () => {
    if (!text.trim()) return
    const ok = await copyWithFeedback(text)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    }
  }, [text])

  const unsupported = support === 'no'

  return (
    <div>
      <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Pick a language, then press Start and speak — the words land in the transcript as the engine finalizes them.</li>
        <li>Fix, retype or restructure the transcript any time, even mid-session — it is an ordinary editable textarea.</li>
        <li>Copy it, download it as .txt, and — if you toggled it before starting — grab the WebM audio too.</li>
      </ol>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="voice-notes-lang">Language</Label>
          <Select
            value={lang}
            onValueChange={(v) => set({ lang: v })}
            disabled={active}
          >
            <SelectTrigger id="voice-notes-lang" className="w-52 min-h-[44px]" data-testid="voice-notes-lang">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-3 pb-1">
          <Switch
            id="voice-notes-save-audio"
            data-testid="voice-notes-save-audio"
            checked={saveAudio}
            onCheckedChange={(v) => set({ saveAudio: v })}
            disabled={active}
          />
          <Label htmlFor="voice-notes-save-audio" className="text-sm">
            Save the audio too (WebM)
          </Label>
        </div>
        <p className="pb-2 text-xs text-muted-foreground">
          {active
            ? 'Language and the audio toggle lock while a session is live — decide before you start.'
            : recAvailable === false
              ? 'This browser cannot record audio, so the WebM copy is unavailable — the transcript still works.'
              : 'The audio toggle must be decided before starting. Availability of each language depends on the browser.'}
        </p>
      </div>

      {unsupported && (
        <p
          role="alert"
          data-testid="voice-notes-unsupported"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          This browser has no speech recognition for web pages. Chrome, Edge and other Chromium
          browsers carry one; Firefox and Safari do not today. You can still type the note by hand
          below — nothing on this page will pretend to listen.
        </p>
      )}
      {error && (
        <p
          role="alert"
          data-testid="voice-notes-error"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!active ? (
          <Button
            type="button"
            className="min-h-[44px]"
            disabled={unsupported}
            onClick={() => void start()}
            data-testid="voice-notes-start"
          >
            <Mic className="mr-1 h-4 w-4" aria-hidden="true" /> Start listening
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="min-h-[44px]"
            onClick={stop}
            data-testid="voice-notes-stop"
          >
            <Square className="mr-1 h-4 w-4" aria-hidden="true" /> Stop
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="min-h-[44px]"
          disabled={!text.trim()}
          onClick={() => void copyTranscript()}
          data-testid="voice-notes-copy"
        >
          {copied ? (
            <Check className="mr-1 h-4 w-4 text-primary" aria-hidden="true" />
          ) : (
            <Copy className="mr-1 h-4 w-4" aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-[44px]"
          disabled={!text.trim()}
          onClick={downloadTxt}
          data-testid="voice-notes-download-txt"
        >
          <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Download .txt
        </Button>
        <span className="text-xs text-muted-foreground" data-testid="voice-notes-counts">
          {wordCount.toLocaleString()} words · {charCount.toLocaleString()} characters
          {hydrated ? '' : ' · restoring draft…'}
        </span>
      </div>

      <div className="mt-4">
        <Textarea
          value={text}
          onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
          className="min-h-[220px] text-base leading-relaxed"
          placeholder="Speak, or type here — the note autosaves in this browser as you work."
          aria-label="Transcript, editable while listening"
          data-testid="voice-notes-transcript"
        />
      </div>
      <p
        role="status"
        aria-live="polite"
        data-testid="voice-notes-interim"
        className="mt-2 min-h-[1.25rem] text-sm text-muted-foreground"
      >
        {active ? (interim ? `… ${interim}` : 'Listening — interim words appear here, then land in the transcript as they finalize.') : ''}
      </p>

      <div className="mt-4 rounded-lg border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-muted-foreground">Mic level (RMS)</span>
          <span className="font-mono text-xs text-muted-foreground">{Math.round(level * 100)}%</span>
        </div>
        <div
          className="mt-2 flex h-3 w-full gap-0.5"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(level * 100)}
          aria-label="Microphone input level"
          data-testid="voice-notes-meter"
        >
          {Array.from({ length: METER_SEGMENTS }, (_, i) => (
            <span
              key={i}
              className={`h-full flex-1 rounded-sm ${
                i < Math.round(level * METER_SEGMENTS) ? meterBand(i) : 'bg-muted'
              }`}
            />
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {meterNote ??
            (saveAudio
              ? 'Honest plumbing: recognition opens the microphone itself, and this page opens it a second time for this meter — the browser may show two mic indicators. When Save audio is on, that second stream is the one written to the WebM in this tab; it never uploads.'
              : 'Honest plumbing: recognition opens the microphone itself, and this page opens it a second time for this meter — the browser may show two mic indicators while you speak. This meter listens but never records.')}
        </p>
      </div>

      {audioBlob && (
        <div className="mt-4">
          <AudioResult
            blob={audioBlob}
            filename="voice-notes.webm"
            note="Recorded by this tab alongside recognition (WebM audio) — plays here before download."
            testId="voice-notes-audio-result"
          />
        </div>
      )}

      <PrivacyStrip detail="Your speech goes to your browser's own speech engine — on Chrome that is the browser vendor's service; it never touches ShareOnWeb's servers. The transcript lives in this tab and its autosave (sow-voice-notes-draft-v1), the language and save-audio choices in sow-voice-notes-settings-v1, and the optional WebM never leaves your device." />
    </div>
  )
}
