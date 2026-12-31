'use client'

// Log Viewer — filter and highlight log files by level and keyword.
// Everything runs in this tab; no log data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { DropZone, downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  level: 'all',
  keyword: ''
}

const LEVEL_COLORS: Record<string, string> = {
  DEBUG: 'bg-muted text-muted-foreground',
  INFO: 'bg-blue-500/15 text-blue-700',
  WARN: 'bg-amber-500/15 text-amber-700',
  ERROR: 'bg-red-500/15 text-red-700'
}

function detectLevel(line: string): string {
  const lower = line.toLowerCase()
  if (lower.includes('error') || lower.includes('exception') || lower.includes('fatal')) return 'ERROR'
  if (lower.includes('warn') || lower.includes('warning')) return 'WARN'
  if (lower.includes('debug') || lower.includes('trace')) return 'DEBUG'
  if (lower.includes('info') || lower.includes('notice')) return 'INFO'
  return 'INFO'
}

function highlight(line: string, keyword: string) {
  if (!keyword.trim()) return line
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = line.split(new RegExp(`(${escaped})`, 'gi'))
  return parts.map((part, i) =>
    part.toLowerCase() === keyword.toLowerCase() ? (
      <mark key={i} className="bg-yellow-200 text-black rounded-sm px-0.5">{part}</mark>
    ) : (
      part
    )
  )
}

export function LogViewerTool() {
  const [source, setSource] = useState('')
  const [settings, set] = useToolSettings('log-viewer', DEFAULTS)

  const lines = useMemo(() => source.split(/\r?\n/).filter(l => l.trim()), [source])

  const counts = useMemo(() => {
    const c: Record<string, number> = { DEBUG: 0, INFO: 0, WARN: 0, ERROR: 0 }
    for (const line of lines) {
      const lvl = detectLevel(line)
      c[lvl] = (c[lvl] || 0) + 1
    }
    return c
  }, [lines])

  const filteredLines = useMemo(() => {
    return lines.filter(line => {
      const level = detectLevel(line)
      if (settings.level !== 'all' && level !== settings.level) return false
      if (settings.keyword.trim() && !line.toLowerCase().includes(settings.keyword.toLowerCase())) return false
      return true
    })
  }, [lines, settings.level, settings.keyword])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result)
      setSource(text)
      toast.success(`Loaded ${file.name} — ${text.split(/\r?\n/).filter(l => l.trim()).length} lines`)
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [])

  const run = useCallback(() => {
    if (!source.trim()) {
      toast.error('Paste a log or drop a file first.')
      return
    }
    if (filteredLines.length === 0) {
      toast.info('No lines match the current filters.')
      return
    }
  }, [source, filteredLines])

  const handleCopy = useCallback(async () => {
    const text = filteredLines.join('\n')
    if (!text) {
      toast.error('Nothing to copy yet.')
      return
    }
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Filtered log copied.')
  }, [filteredLines])

  const handleDownload = useCallback(() => {
    const text = filteredLines.join('\n')
    if (!text) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'filtered.log')
    toast.success('Filtered log downloaded.')
  }, [filteredLines])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your logs are parsed right here in this tab — nothing is ever uploaded." />

      <DropZone
        onFiles={handleFiles}
        title="Drop a log file"
        hint="or paste below — .log, .txt, any text file"
        accept=".log,.txt,text/plain"
      />

      <div className="space-y-2">
        <Label htmlFor="log-source">Log source</Label>
        <Textarea
          id="log-source"
          value={source}
          onChange={e => setSource(e.target.value)}
          placeholder="Paste your log lines here…"
          className="min-h-40 font-mono text-xs"
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="level-filter">Level filter</Label>
          <Select value={settings.level} onValueChange={v => set({ level: v })}>
            <SelectTrigger id="level-filter" className="min-h-11 w-40">
              <span>{settings.level === 'all' ? 'All levels' : settings.level}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All levels</SelectItem>
              <SelectItem value="DEBUG">DEBUG</SelectItem>
              <SelectItem value="INFO">INFO</SelectItem>
              <SelectItem value="WARN">WARN</SelectItem>
              <SelectItem value="ERROR">ERROR</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-40 space-y-2">
          <Label htmlFor="keyword">Highlight keyword</Label>
          <input
            id="keyword"
            value={settings.keyword}
            onChange={e => set({ keyword: e.target.value })}
            placeholder="e.g. timeout"
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
          />
        </div>

        <Button onClick={run} className="min-h-11">Apply</Button>
        <TwoStepClear
          question="Clear the log source?"
          onErase={() => setSource('')}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(counts).map(([lvl, n]) => (
          <Badge key={lvl} className={LEVEL_COLORS[lvl]}>
            {lvl}: {n}
          </Badge>
        ))}
        <Badge variant="outline">Matched: {filteredLines.length}</Badge>
      </div>

      {filteredLines.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy filtered
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download .log
            </Button>
          </div>
          <div className="max-h-96 overflow-auto rounded-md border bg-background p-3">
            <pre className="text-xs leading-relaxed font-mono whitespace-pre-wrap break-all">
              {filteredLines.map((line, i) => (
                <div key={i} className="flex gap-2">
                  <span className="text-muted-foreground select-none shrink-0">{i + 1}</span>
                  <span className="flex-1">{highlight(line, settings.keyword)}</span>
                </div>
              ))}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}