'use client'

// Regex Tester — live regex testing with match highlighting and capture groups.
// All matching uses the browser's native RegExp engine; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Play, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RegexTesterTool() {
  const [pattern, setPattern] = useState('\\b\\w+@\\w+\\.\\w+\\b')
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState('Contact me at john@example.com or jane@test.org today!')
  const [caseInsensitive, setCaseInsensitive] = useState(false)
  const [multiline, setMultiline] = useState(false)
  const [dotAll, setDotAll] = useState(false)
  const [unicode, setUnicode] = useState(false)
  const settings = useToolSettings('sow-regex-tester-settings-v1', { lastPattern: '' })

  const toggleFlag = useCallback((flag: string, enabled: boolean) => {
    setFlags((prev) => {
      if (enabled && !prev.includes(flag)) return prev + flag
      if (!enabled && prev.includes(flag)) return prev.replace(flag, '')
      return prev
    })
  }, [])

  const { matches, error, groupInfo } = useMemo(() => {
    if (!pattern) return { matches: [], error: 'Enter a pattern first.', groupInfo: null }
    if (!text) return { matches: [], error: 'Enter some test text.', groupInfo: null }
    try {
      const re = new RegExp(pattern, flags)
      const found: { start: number; end: number; text: string }[] = []
      const global = flags.includes('g')
      const localRe = global ? new RegExp(pattern, flags) : re
      let guard = 0
      while (guard < 1000) {
        const m = localRe.exec(text)
        if (!m) break
        found.push({ start: m.index, end: m.index + m[0].length, text: m[0] })
        if (!global) break
        if (m[0].length === 0) {
          localRe.lastIndex++
          if (localRe.lastIndex > text.length) break
        }
        guard++
      }
      const first = found[0]
      let groups: string[] = []
      if (first && re.source.includes('(')) {
        const exec = new RegExp(pattern, flags.replace('g', '')).exec(text)
        if (exec) {
          groups = Array.from({ length: exec.length }, (_, i) => exec[i] ?? '')
        }
      }
      return { matches: found, error: '', groupInfo: groups }
    } catch (e) {
      return { matches: [], error: e instanceof Error ? e.message : 'Invalid regex', groupInfo: null }
    }
  }, [pattern, flags, text])

  const run = useCallback(() => {
    if (!pattern) {
      toast.error('Enter a regex pattern first.')
      return
    }
    if (!text) {
      toast.error('Paste some text to test against.')
      return
    }
    settings.lastPattern = pattern
    toast.success('Regex tested successfully.')
  }, [pattern, text, settings])

  const reset = useCallback(() => {
    setPattern('')
    setText('')
    setFlags('g')
    setCaseInsensitive(false)
    setMultiline(false)
    setDotAll(false)
    setUnicode(false)
    toast.info('Cleared everything.')
  }, [])

  const downloadText = useCallback(() => {
    if (!text) {
      toast.error('Nothing to download.')
      return
    }
    downloadBlob(new Blob([text], { type: 'text/plain' }), safeFilename('regex-test-text.txt'))
  }, [text])

  const renderHighlighted = useCallback(() => {
    if (!text) return <span className="text-muted-foreground">No text yet…</span>
    if (error) return <span className="text-destructive">{error}</span>
    const parts: React.ReactNode[] = []
    let last = 0
    matches.forEach((m, i) => {
      if (m.start > last) parts.push(<span key={`plain-${i}`}>{text.slice(last, m.start)}</span>)
      parts.push(<mark key={`match-${i}`} className="bg-yellow-200 px-0.5 rounded-sm">{m.text}</mark>)
      last = m.end
    })
    if (last < text.length) parts.push(<span key="tail">{text.slice(last)}</span>)
    return parts
  }, [text, error, matches])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All regex matching happens in this tab using your browser's native engine. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="regex-pattern">Pattern</Label>
        <Input
          id="regex-pattern"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="/your-regex/"
          className="min-h-11 font-mono"
        />
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Switch id="flag-i" checked={caseInsensitive} onCheckedChange={(v) => { setCaseInsensitive(v); toggleFlag('i', v) }} />
          <Label htmlFor="flag-i" className="text-sm">i — ignore case</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="flag-m" checked={multiline} onCheckedChange={(v) => { setMultiline(v); toggleFlag('m', v) }} />
          <Label htmlFor="flag-m" className="text-sm">m — multiline</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="flag-s" checked={dotAll} onCheckedChange={(v) => { setDotAll(v); toggleFlag('s', v) }} />
          <Label htmlFor="flag-s" className="text-sm">s — dotall</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="flag-u" checked={unicode} onCheckedChange={(v) => { setUnicode(v); toggleFlag('u', v) }} />
          <Label htmlFor="flag-u" className="text-sm">u — unicode</Label>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="regex-text">Test text</Label>
        <Textarea
          id="regex-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text to test against…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          <Play className="mr-2 h-4 w-4" /> Run
        </Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(pattern)}>
          <Copy className="mr-2 h-4 w-4" /> Copy pattern
        </Button>
        <Button variant="outline" className="min-h-11" onClick={downloadText}>
          <Download className="mr-2 h-4 w-4" /> Download text
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={reset}>
          <RotateCcw className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>

      {flags && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Flags:</span>
          {flags.split('').map((f) => (
            <Badge key={f} variant="secondary" className="font-mono">{f}</Badge>
          ))}
        </div>
      )}

      <div className="rounded-md border bg-background p-3 text-sm leading-relaxed whitespace-pre-wrap">
        {renderHighlighted()}
      </div>

      {!error && matches.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-medium">Match count: {matches.length}</div>
          {groupInfo && groupInfo.length > 1 && (
            <div className="space-y-1">
              <div className="text-sm font-medium">Capture groups (first match):</div>
              {groupInfo.slice(1).map((g, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline">{i + 1}</Badge>
                  <code className="break-all">{g}</code>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!error && matches.length === 0 && text && (
        <div className="text-sm text-muted-foreground">No matches found.</div>
      )}
    </div>
  )
}
