'use client'

// Inline Citation Flagger — scans a pasted draft for missing, repeated, or
// cluttered citations, highlights them inline, and offers one-click format fixes.
// All parsing happens in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { format: 'APA' }

type Flag = { start: number; end: number; kind: 'missing' | 'repeat' | 'cluster'; note: string }

function parseFlags(text: string): Flag[] {
  const flags: Flag[] = []
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? []
  let offset = 0
  for (const raw of sentences) {
    const s = raw.trim()
    const idx = text.indexOf(raw, offset)
    if (idx < 0) continue
    offset = idx + raw.length
    const hasCitation = /\[\d+(?:\s*,\s*\d+)*\]|\[[^\]]+\]/.test(s)
    if (!hasCitation && s.length > 10) {
      flags.push({ start: idx, end: idx + raw.length, kind: 'missing', note: 'Sentence ends without a citation.' })
    } else if (hasCitation) {
      const cites = s.match(/\[[^\]]+\]/g) ?? []
      if (cites.length > 1 && new Set(cites).size === 1) {
        flags.push({ start: idx, end: idx + raw.length, kind: 'repeat', note: 'Identical citation repeated.' })
      }
      if (cites.length > 3) {
        flags.push({ start: idx, end: idx + raw.length, kind: 'cluster', note: 'Citation cluster is too long.' })
      }
    }
  }
  return flags
}

function applyFix(text: string, flag: Flag, format: string): string {
  const snippet = text.slice(flag.start, flag.end).trimEnd()
  const suffix = format === 'APA' ? ' (Author, Year).' : format === 'MLA' ? ' (Author page).' : ' (Author, Year, p. X).'
  return text.slice(0, flag.start) + snippet + suffix + text.slice(flag.end)
}

export function CitationInlineFlaggerTool() {
  const [text, setText] = useState('')
  const [flags, setFlags] = useState<Flag[]>([])
  const [running, setRunning] = useState(false)
  const [settings, set] = useToolSettings('citation-inline-flagger', DEFAULTS)

  const scan = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste a draft first.')
      return
    }
    setRunning(true)
    const found = parseFlags(text)
    setFlags(found)
    setRunning(false)
    toast.success(found.length ? `Found ${found.length} flag${found.length === 1 ? '' : 's'}.` : 'No citation issues found.')
  }, [text])

  const cleanText = useMemo(() => {
    if (!flags.length) return text
    let out = text
    for (const f of [...flags].reverse()) out = applyFix(out, f, settings.format)
    return out
  }, [text, flags, settings.format])

  const report = useMemo(() => {
    if (!flags.length) return []
    return flags.map((f, i) => ({
      name: `Flag ${i + 1} (${f.kind})`,
      blob: new Blob([`${f.kind.toUpperCase()}: ${f.note}\nLocation: ${f.start}-${f.end}\nSnippet: ${text.slice(f.start, f.end).trim()}`], { type: 'text/plain' }),
    }))
  }, [flags, text])

  const fixOne = useCallback((index: number) => {
    const f = flags[index]
    if (!f) return
    const fixed = applyFix(text, f, settings.format)
    setText(fixed)
    setFlags(flags.filter((_, i) => i !== index))
    toast.success('Citation format applied.')
  }, [flags, text, settings.format])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your draft stays in this tab. No text is ever sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="draft">Research draft or essay</Label>
        <Textarea id="draft" value={text} onChange={(e) => setText(e.target.value)} className="min-h-44" placeholder="Paste your text here…" />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="format">Citation format</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
            <SelectTrigger id="format" className="min-h-11 w-40">
              <SelectValue placeholder="Select format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="APA">APA</SelectItem>
              <SelectItem value="MLA">MLA</SelectItem>
              <SelectItem value="Chicago">Chicago</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={scan} disabled={running} className="min-h-11 w-full sm:w-auto">
          {running ? 'Scanning…' : 'Scan'}
        </Button>
        <TwoStepClear
          question="Clear the draft and all flags?"
          onErase={() => { setText(''); setFlags([]) }}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>
      {flags.length > 0 && (
        <div className="space-y-3">
          <Separator />
          <h3 className="text-sm font-medium">Inline flags</h3>
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-3">
            {flags.map((f, i) => (
              <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Badge variant={f.kind === 'missing' ? 'destructive' : f.kind === 'repeat' ? 'secondary' : 'outline'} className="shrink-0">
                  {f.kind}
                </Badge>
                <span className="flex-1 text-sm">{f.note}</span>
                <span className="text-xs text-muted-foreground">“{text.slice(f.start, f.end).trim().slice(0, 60)}{text.slice(f.start, f.end).trim().length > 60 ? '…' : ''}”</span>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => fixOne(i)}>
                  Fix with {settings.format}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
      {flags.length > 0 && (
        <div className="space-y-2">
          <Separator />
          <h3 className="text-sm font-medium">Cleaned copy-ready text</h3>
          <Textarea value={cleanText} readOnly className="min-h-32" />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="min-h-11" onClick={() => copyWithFeedback(cleanText)}>Copy cleaned text</Button>
            <Button variant="outline" className="min-h-11" onClick={() => downloadBlob(new Blob([cleanText], { type: 'text/plain' }), 'cleaned-text.txt')}>
              Download
            </Button>
            <DownloadAllButton files={report} archiveName="citation-report.zip" />
          </div>
        </div>
      )}
    </div>
  )
}