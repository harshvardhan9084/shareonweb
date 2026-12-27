'use client'

// Log Tail Filter — reads a large log file in chunks, shows the last N lines,
// applies a regex filter, and optionally highlights matches. All file reading
// happens in this tab with browser APIs; nothing is uploaded.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useFilePick, DropZone, downloadBlob, DownloadAllButton, copyWithFeedback, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { tail: 200, regex: '', highlight: true, level: 'all' }

const LEVELS = ['all', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL']

type ParsedRow = { raw: string; ts: string; level: string; msg: string; match: boolean }

function parseLine(line: string): ParsedRow {
  const tsMatch = line.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/)
  const levelMatch = line.match(/\b(DEBUG|INFO|WARN|ERROR|FATAL)\b/)
  let msg = line
  if (tsMatch) msg = msg.slice(tsMatch[0].length).replace(/^\s*[|:-]?\s*/, '')
  if (levelMatch) msg = msg.replace(levelMatch[0], '').replace(/^\s*[|:-]?\s*/, '')
  return {
    raw: line,
    ts: tsMatch ? tsMatch[0] : '',
    level: levelMatch ? levelMatch[1] : '',
    msg,
    match: true,
  }
}

function filterRows(rows: ParsedRow[], regex: string, level: string): ParsedRow[] {
  let re: RegExp | null = null
  if (regex) {
    try { re = new RegExp(regex) } catch { re = null }
  }
  return rows.filter((r) => {
    if (level !== 'all' && r.level !== level) return false
    if (!re) return true
    try { re.lastIndex = 0; return re.test(r.raw) } catch { return false }
  })
}

export function DataLogTailLiveTool() {
  const [file, setFile] = useState<File | null>(null)
  const [lines, setLines] = useState<string[]>([])
  const [progress, setProgress] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, set] = useToolSettings('data-log-tail-live', DEFAULTS)
  const abortRef = useRef(false)

  const readTail = useCallback(async (f: File) => {
    abortRef.current = false
    const chunkSize = 1024 * 1024
    const total = f.size
    const buffer: string[] = []
    let carry = ''
    let offset = Math.max(0, total - chunkSize * 10)
    setProgress('Reading file…')

    while (offset < total && !abortRef.current) {
      const end = Math.min(offset + chunkSize, total)
      const slice = f.slice(offset, end)
      const text = await slice.text()
      const combined = carry + text
      const parts = combined.split('\n')
      carry = parts.pop() ?? ''
      buffer.push(...parts)
      if (buffer.length > 10000) buffer.splice(0, buffer.length - 10000)
      offset = end
      setProgress(`Read ${Math.round((end / total) * 100)}%`)
      await new Promise((r) => setTimeout(r, 0))
    }
    if (carry) buffer.push(carry)
    setLines(buffer.slice(-5000))
    setProgress('')
  }, [])

  const onFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) { toast.error('No file selected.'); return }
    setFile(f)
    readTail(f).catch(() => toast.error('Failed to read file.'))
  }, [readTail])

  const { pick, input } = useFilePick('.log,.txt,text/plain', false, false, onFiles)

  const parsed = useMemo(() => lines.map(parseLine), [lines])
  const filtered = useMemo(() => filterRows(parsed, settings.regex, settings.level), [parsed, settings.regex, settings.level])
  const tailed = useMemo(() => filtered.slice(-settings.tail), [filtered, settings.tail])
  const matchedCount = useMemo(() => filtered.length, [filtered])

  const download = useCallback(() => {
    const text = tailed.map((r) => r.raw).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, file ? `tail-${file.name}` : 'tail.txt')
  }, [tailed, file])

  const copy = useCallback(async () => {
    const text = tailed.map((r) => r.raw).join('\n')
    const ok = await copyWithFeedback(text)
    setCopied(ok)
  }, [tailed])

  useEffect(() => () => { abortRef.current = true }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All log reading and filtering happens in this browser tab — nothing leaves your device." />
      {!file ? (
        <DropZone onFiles={onFiles} title="Drop your log file" hint="Large files are read in 1 MB chunks" accept=".log,.txt,text/plain" multiple={false} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="min-h-11 px-3">{file.name}</Badge>
            <Badge variant="outline" className="min-h-11 px-3">{formatBytes(file.size)}</Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setFile(null); setLines([]); setProgress('') }}>Change file</Button>
          </div>
          {progress && <p className="text-sm text-muted-foreground">{progress}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tail-count">Lines to show</Label>
              <Input id="tail-count" type="number" min={1} max={5000} value={settings.tail} onChange={(e) => set({ tail: Math.max(1, Math.min(5000, Number(e.target.value) || 1)) })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="level-filter">Level filter</Label>
              <Select value={settings.level} onValueChange={(v) => set({ level: v })}>
                <SelectTrigger id="level-filter" className="min-h-11">{settings.level}</SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="regex-filter">Regex filter</Label>
            <Input id="regex-filter" placeholder="e.g. ERROR|timeout" value={settings.regex} onChange={(e) => set({ regex: e.target.value })} className="min-h-11 font-mono" />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Switch id="highlight" checked={settings.highlight} onCheckedChange={(v) => set({ highlight: v })} />
              <Label htmlFor="highlight" className="cursor-pointer">Highlight matches</Label>
            </div>
            <Badge variant="secondary">{matchedCount} lines match</Badge>
          </div>
          <ScrollArea className="h-72 rounded-md border bg-background">
            <div className="p-3 font-mono text-xs leading-5">
              {tailed.map((r, i) => (
                <div key={i} className="flex gap-2">
                  {r.ts && <span className="text-muted-foreground shrink-0">{r.ts}</span>}
                  {r.level && <span className="shrink-0 font-semibold text-primary">{r.level}</span>}
                  <span className={settings.highlight && r.match ? 'bg-yellow-200 dark:bg-yellow-800 rounded px-0.5' : ''}>{r.msg}</span>
                </div>
              ))}
              {tailed.length === 0 && <p className="text-muted-foreground">No lines match the current filter.</p>}
            </div>
          </ScrollArea>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copy} variant="outline" className="min-h-11">{copied ? 'Copied' : 'Copy'}</Button>
            <Button onClick={download} className="min-h-11">Download filtered</Button>
            <DownloadAllButton files={[{ name: file.name.replace(/\.(log|txt)$/i, '') + '-filtered.txt', blob: new Blob([tailed.map((r) => r.raw).join('\n')], { type: 'text/plain' }) }]} archiveName="log-tail.zip" />
          </div>
        </div>
      )}
      {input}
    </div>
  )
}
