'use client'

// Subtitle Shifter: fixes the timing layer of a subtitle file. Paste or drop
// an .srt / WebVTT file, shift every cue by a positive or negative offset,
// scale every timestamp by a factor (1.25 for a re-encode that runs faster,
// 25/23.976 for frame-rate drift — fractions accepted), and emit SRT or VTT
// regardless of the input format. The parser is hand-written in this file: a
// cue is an optional identifier, a timing line with the --> arrow, and text
// lines until a blank line; NOTE and STYLE blocks are kept as written, cue
// settings (VTT position/align) survive VTT output and are named as dropped
// when the target is SRT, which has no settings field. Every edge is stated:
// cues pushed before zero are clamped to 00:00:00 and listed, unreadable
// blocks land in the warnings with their line number, nothing vanishes
// silently. The whole job is timestamp arithmetic on plain strings — no
// engine, no network, no storage: reload clears the pasted text entirely.
import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'

type OutFormat = 'srt' | 'vtt'
type Numbering = 'renumber' | 'keep'

const SAMPLE = `1
00:00:01,000 --> 00:00:04,000
The problem is the timing layer.

2
00:00:05,500 --> 00:00:08,000
The words were fine all along.

3
00:00:09,200 --> 00:00:12,000
They just arrived too early.`

interface ParsedCue {
  id: string | null
  start: number
  end: number
  settings: string
  text: string[]
  /** Source line of the timing line (1-based) for the warnings block. */
  line: number
}

interface ParseResult {
  cues: ParsedCue[]
  /** Non-timed blocks (WEBVTT header, NOTE, STYLE) carried through verbatim
   *  when the output stays VTT. */
  header: string | null
  notes: string[]
  warnings: string[]
  inputFormat: 'srt' | 'vtt'
}

/** "HH:MM:SS,mmm" / "MM:SS.mmm" → milliseconds. Returns null when no match. */
function tsToMs(raw: string): number | null {
  const m = raw.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/)
  if (!m) return null
  const h = m[1] ? Number.parseInt(m[1], 10) : 0
  const min = Number.parseInt(m[2], 10)
  const s = Number.parseInt(m[3], 10)
  const ms = Number.parseInt(m[4].padEnd(3, '0'), 10)
  if (min > 59 || s > 59) return null
  return ((h * 60 + min) * 60 + s) * 1000 + ms
}

function msToTs(ms: number, format: OutFormat): string {
  const clamped = Math.max(0, Math.round(ms))
  const h = Math.floor(clamped / 3_600_000)
  const m = Math.floor((clamped % 3_600_000) / 60_000)
  const s = Math.floor((clamped % 60_000) / 1000)
  const milli = clamped % 1000
  const pad = (n: number, w = 2) => String(n).padStart(w, '0')
  const sep = format === 'srt' ? ',' : '.'
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(milli, 3)}`
}

/** The timing-line matcher: start arrow end, optional VTT settings tail. */
const TIMING_RE =
  /^((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})(.*)$/

function parseSubtitles(text: string): ParseResult {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const cues: ParsedCue[] = []
  const notes: string[] = []
  const warnings: string[] = []
  let header: string | null = null
  const isVtt = /^\uFEFF?WEBVTT/.test(lines[0] ?? '')
  const inputFormat: 'srt' | 'vtt' = isVtt ? 'vtt' : 'srt'

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') {
      i += 1
      continue
    }
    // NOTE / STYLE / REGION blocks: keep verbatim, warn nobody — they are
    // legal VTT and carried through when the output stays VTT.
    if (/^(NOTE|STYLE|REGION)\b/.test(line.trim())) {
      const block: string[] = [line]
      i += 1
      while (i < lines.length && lines[i].trim() !== '') {
        block.push(lines[i])
        i += 1
      }
      if (line.trim().startsWith('NOTE')) notes.push(block.join('\n'))
      else if (isVtt) notes.push(block.join('\n'))
      else warnings.push(`Line ${i - block.length + 1}: a ${line.trim().split(/\s/)[0]} block outside WebVTT is kept out of the output.`)
      continue
    }
    if (i === 0 && isVtt) {
      header = line
      i += 1
      continue
    }
    // A cue: optional identifier line, then the timing line, then text.
    let id: string | null = null
    let timingLine: string | null = null
    const timingAt = TIMING_RE.test(line)
    if (timingAt) {
      timingLine = line
    } else if (i + 1 < lines.length && TIMING_RE.test(lines[i + 1])) {
      id = line
      timingLine = lines[i + 1]
      i += 1
    }
    if (!timingLine) {
      warnings.push(`Line ${i + 1}: this block has no readable timing line and is kept out of the output.`)
      // Skip the block.
      while (i < lines.length && lines[i].trim() !== '') i += 1
      continue
    }
    const m = timingLine.match(TIMING_RE)
    const start = m ? tsToMs(m[1]) : null
    const end = m ? tsToMs(m[2]) : null
    const settings = (m?.[3] ?? '').trim()
    if (start === null || end === null) {
      warnings.push(`Line ${i + 1}: the timestamps "${timingLine.trim()}" could not be read as times and the cue is kept out of the output.`)
      while (i < lines.length && lines[i].trim() !== '') i += 1
      continue
    }
    const bodyStart = i + 1
    i += 1
    const textLines: string[] = []
    while (i < lines.length && lines[i].trim() !== '') {
      textLines.push(lines[i])
      i += 1
    }
    if (textLines.length === 0) warnings.push(`Line ${bodyStart}: this cue has timing but no text; it is kept in the output as an empty cue.`)
    cues.push({ id, start, end, settings, text: textLines, line: bodyStart })
  }
  return { cues, header, notes, warnings, inputFormat }
}

/** Factor field: a decimal ("1.25") or a fraction ("25/23.976"). */
function parseFactor(raw: string): number {
  const v = raw.trim()
  if (!v) return 1
  const frac = v.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/)
  if (frac) {
    const a = Number.parseFloat(frac[1])
    const b = Number.parseFloat(frac[2])
    if (Number.isFinite(a) && Number.isFinite(b) && b > 0) return a / b
    return NaN
  }
  const n = Number.parseFloat(v)
  return Number.isFinite(n) && n > 0 ? n : NaN
}

function serialize(result: ParseResult, shiftS: number, factor: number, format: OutFormat, numbering: Numbering): { out: string; clamped: number[]; droppedSettings: number } {
  const shift = Math.round(shiftS * 1000)
  const clamped: number[] = []
  let droppedSettings = 0
  const blocks = result.cues.map((cue, idx) => {
    let start = Math.round(cue.start * factor) + shift
    let end = Math.round(cue.end * factor) + shift
    if (start < 0 || end < 0) {
      clamped.push(idx + 1)
      start = Math.max(0, start)
      end = Math.max(start, end)
    }
    // VTT-only cue settings: kept for VTT output, named as dropped for SRT.
    const keepSettings = format === 'vtt' && cue.settings
    if (format === 'srt' && cue.settings) droppedSettings += 1
    const timing = `${msToTs(start, format)} --> ${msToTs(end, format)}${keepSettings ? ` ${cue.settings}` : ''}`
    let idLine = ''
    if (format === 'srt') {
      const num = numbering === 'keep' && cue.id && /^\d+$/.test(cue.id) ? cue.id : String(idx + 1)
      idLine = num
    } else if (numbering === 'keep' && cue.id) {
      idLine = cue.id
    } else if (numbering === 'renumber') {
      idLine = String(idx + 1)
    }
    return { idLine, timing, text: cue.text }
  })

  const parts: string[] = []
  if (format === 'vtt') {
    parts.push(result.header ?? 'WEBVTT')
    for (const note of result.notes) parts.push(note)
  }
  for (const b of blocks) {
    parts.push([b.idLine, b.timing, ...b.text].filter((l) => l !== '').join('\n'))
  }
  return { out: parts.join('\n\n') + '\n', clamped, droppedSettings }
}

export function SubtitleShiftTool() {
  const [input, setInput] = useState('')
  const [shift, setShift] = useState('0')
  const [factor, setFactor] = useState('1')
  const [format, setFormat] = useState<OutFormat>('srt')
  const [numbering, setNumbering] = useState<Numbering>('renumber')
  const [copied, setCopied] = useState(false)

  const parsed = useMemo(() => (input.trim() ? parseSubtitles(input) : null), [input])
  const shiftN = Number.parseFloat(shift)
  const factorN = parseFactor(factor)
  const validOps = Number.isFinite(shiftN) && Number.isFinite(factorN) && parsed !== null && parsed.cues.length > 0

  const retimed = useMemo(() => {
    if (!parsed || !validOps) return null
    return serialize(parsed, shiftN, factorN, format, numbering)
  }, [parsed, validOps, shiftN, factorN, format, numbering])

  const readFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setInput(reader.result)
    }
    reader.readAsText(file)
  }, [])

  const onFiles = useCallback(
    (files: File[]) => {
      const f = files[0]
      if (!f) return
      if (f.size > 2_000_000) return // subtitle files are tiny; 2 MB is generous
      readFile(f)
    },
    [readFile],
  )

  const copy = useCallback(async () => {
    if (!retimed) return
    const ok = await copyWithFeedback(retimed.out)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    }
  }, [retimed])

  const download = useCallback(() => {
    if (!retimed) return
    const blob = new Blob([retimed.out], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `subtitles-shifted.${format}`)
  }, [retimed, format])

  // Sample only when the panel is otherwise empty — never overwrite work.
  const loadSample = () => {
    if (input.trim() === '') setInput(SAMPLE)
  }

  const clearAll = () => {
    setInput('')
    setShift('0')
    setFactor('1')
    setFormat('srt')
    setNumbering('renumber')
    setCopied(false)
  }

  return (
    <div className="space-y-4">
      <DropZone
        onFiles={onFiles}
        accept=".srt,.vtt,text/plain"
        multiple={false}
        title="Drop a subtitle file"
        hint=".srt or .vtt, plain text — it fills the box below; pasting works too"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
          Try a sample
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ss-input">Subtitle file text</Label>
        <Textarea
          id="ss-input"
          data-testid="ss-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'1\n00:00:01,000 --> 00:00:04,000\nPaste an .srt or a WebVTT file here…'}
          className="min-h-[180px] font-mono text-xs"
          spellCheck={false}
        />
        {parsed && (
          <p data-testid="ss-parse" className="text-xs text-muted-foreground">
            {parsed.cues.length > 0
              ? `${parsed.cues.length} cue${parsed.cues.length === 1 ? '' : 's'} read as ${parsed.inputFormat.toUpperCase()}${parsed.warnings.length > 0 ? ` \u00b7 ${parsed.warnings.length} warning${parsed.warnings.length === 1 ? '' : 's'} below` : ''}`
              : 'No readable cues found — check the timing lines.'}
          </p>
        )}
      </div>

      <div className="grid items-end gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ss-shift">Shift every cue by (seconds, negative moves earlier)</Label>
          <Input
            id="ss-shift"
            type="text"
            inputMode="decimal"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            placeholder="e.g. 2.5 or -3"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ss-factor">Speed scale factor (1.25 for a 25% faster encode; a fraction like 25/23.976 works)</Label>
          <Input
            id="ss-factor"
            type="text"
            inputMode="decimal"
            value={factor}
            onChange={(e) => setFactor(e.target.value)}
            placeholder="e.g. 1.25 or 25/23.976"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div role="group" aria-label="Output format" className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Output:</span>
          {(['srt', 'vtt'] as OutFormat[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={format === f}
              onClick={() => setFormat(f)}
              className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Cue numbering" className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Numbering:</span>
          {(['renumber', 'keep'] as Numbering[]).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={numbering === n}
              onClick={() => setNumbering(n)}
              className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              {n === 'renumber' ? 'Renumber' : 'Keep as-is'}
            </button>
          ))}
        </div>
      </div>

      {parsed && parsed.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3" data-testid="ss-warnings">
          <p className="text-xs font-medium text-foreground">Warnings — nothing was dropped silently</p>
          <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-muted-foreground">
            {parsed.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
            {retimed && retimed.clamped.length > 0 && (
              <li>
                Shifted before zero and clamped to 00:00:00: cue{retimed.clamped.length === 1 ? '' : 's'}{' '}
                {retimed.clamped.join(', ')}.
              </li>
            )}
            {retimed && retimed.droppedSettings > 0 && (
              <li>
                {retimed.droppedSettings} cue{retimed.droppedSettings === 1 ? ' carries' : 's carry'} VTT positioning
                settings, which SRT output cannot represent — switch the output to VTT to keep them.
              </li>
            )}
          </ul>
        </div>
      )}

      {retimed && (
        <div className="space-y-1.5" aria-live="polite">
          <Label htmlFor="ss-output">Retimes result ({format.toUpperCase()})</Label>
          <Textarea
            id="ss-output"
            data-testid="ss-output"
            readOnly
            value={retimed.out}
            className="min-h-[180px] font-mono text-xs"
            spellCheck={false}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => void copy()}>
              {copied ? (
                <Check className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={download} data-testid="ss-download">
              <Download className="size-3.5" aria-hidden="true" /> Download .{format}
            </Button>
          </div>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Only the timing layer moves — the words, line breaks and (for VTT) positioning settings are carried through as
        written. The scale factor multiplies every timestamp, so a video re-encoded 25% faster takes 1.25 and a
        23.976&harr;25 fps mismatch takes 25/23.976 or 23.976/25 as its factor. This page re-times text; for attaching
        subtitles to a video file, the Add Subtitles tool (/video-subtitles) is the bench that runs the encode.
      </p>

      <PrivacyStrip detail="The parser and the retiming are string arithmetic computed in this tab — the file text is never uploaded and never stored. There is no localStorage key, so reload clears the pasted subtitles entirely." />
    </div>
  )
}
