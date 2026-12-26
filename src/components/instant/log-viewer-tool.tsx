'use client'

// Log Viewer — filter and highlight log files by level and keyword.
// Everything is processed locally in the browser; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function LogViewerTool() {
  const [logText, setLogText] = useState('')
  const [level, setLevel] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [showOnlyMatched, setShowOnlyMatched] = useState(false)

  const settings = useToolSettings('sow-log-viewer-settings-v1', {
    level: 'all',
    keyword: '',
    showOnlyMatched: false,
  })

  const lines = useMemo(() => logText.split(/\r?\n/), [logText])

  const levelPattern = useMemo(() => {
    if (level === 'all') return null
    return new RegExp(`\\b(${level})\\b`, 'i')
  }, [level])

  const keywordPattern = useMemo(() => {
    const kw = keyword.trim()
    if (!kw) return null
    try {
      return new RegExp(kw, 'i')
    } catch {
      return null
    }
  }, [keyword])

  const matchedLines = useMemo(() => {
    return lines.filter((line) => {
      if (levelPattern && !levelPattern.test(line)) return false
      if (keywordPattern && !keywordPattern.test(line)) return false
      return true
    })
  }, [lines, levelPattern, keywordPattern])

  const visibleLines = showOnlyMatched ? matchedLines : lines
  const matchedCount = matchedLines.length

  const highlightLine = useCallback(
    (line: string) => {
      let parts: React.ReactNode[] = [line]
      if (keywordPattern) {
        parts = []
        let lastIndex = 0
        let match: RegExpExecArray | null
        const re = new RegExp(keywordPattern.source, 'gi')
        while ((match = re.exec(line)) !== null) {
          if (match.index > lastIndex) {
            parts.push(line.slice(lastIndex, match.index))
          }
          parts.push(
            <mark key={match.index} className="rounded bg-yellow-200 px-0.5 text-inherit">
              {match[0]}
            </mark>,
          )
          lastIndex = match.index + match[0].length
          if (match[0].length === 0) re.lastIndex++
        }
        parts.push(line.slice(lastIndex))
      }
      return parts
    },
    [keywordPattern],
  )

  const levelColor = (line: string) => {
    if (/\bERROR\b/i.test(line)) return 'text-red-600'
    if (/\bWARN\b/i.test(line)) return 'text-amber-600'
    if (/\bDEBUG\b/i.test(line)) return 'text-blue-600'
    if (/\bINFO\b/i.test(line)) return 'text-emerald-600'
    return 'text-foreground'
  }

  const copyFiltered = useCallback(() => {
    if (matchedLines.length === 0) {
      toast.error('No lines match the current filters.')
      return
    }
    copyWithFeedback(matchedLines.join('\n'))
  }, [matchedLines])

  const downloadFiltered = useCallback(() => {
    if (matchedLines.length === 0) {
      toast.error('No lines match the current filters.')
      return
    }
    const blob = new Blob([matchedLines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('filtered-log.txt'))
  }, [matchedLines])

  const clearAll = useCallback(() => {
    setLogText('')
    setKeyword('')
    setLevel('all')
    setShowOnlyMatched(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Logs are processed entirely on this device. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="log-input">Paste your log text</Label>
        <Textarea
          id="log-input"
          value={logText}
          onChange={(e) => setLogText(e.target.value)}
          placeholder="INFO  Starting service…\nWARN  Disk usage high\nERROR Failed to connect"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="level-filter">Level</Label>
          <Select value={level} onValueChange={(v) => { setLevel(v); settings.level = v }}>
            <SelectTrigger id="level-filter" className="min-h-11 w-full sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="INFO">INFO</SelectItem>
              <SelectItem value="WARN">WARN</SelectItem>
              <SelectItem value="ERROR">ERROR</SelectItem>
              <SelectItem value="DEBUG">DEBUG</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 flex-1">
          <Label htmlFor="keyword-filter">Keyword</Label>
          <Input
            id="keyword-filter"
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); settings.keyword = e.target.value }}
            placeholder="e.g. timeout"
            className="min-h-11 font-mono"
          />
        </div>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => { setShowOnlyMatched(!showOnlyMatched); settings.showOnlyMatched = !showOnlyMatched }}
        >
          {showOnlyMatched ? 'Show all' : 'Only matched'}
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={clearAll} aria-label="Clear all">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {matchedCount} / {lines.length} lines match
        </span>
        <Button variant="outline" size="sm" className="min-h-11" onClick={copyFiltered}>
          <Copy className="mr-2 h-4 w-4" /> Copy filtered
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={downloadFiltered}>
          <Download className="mr-2 h-4 w-4" /> Download filtered
        </Button>
      </div>

      {visibleLines.length > 0 && (
        <div className="rounded-md border bg-background p-3">
          <div className="max-h-96 overflow-y-auto font-mono text-xs leading-5">
            {visibleLines.map((line, i) => (
              <div key={i} className={`whitespace-pre-wrap px-1 py-0.5 ${levelColor(line)}`}>
                {highlightLine(line)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
