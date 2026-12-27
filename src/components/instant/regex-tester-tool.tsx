'use client'

// Regex Tester — live regex matching with highlight and capture group details.
// All matching happens in-browser with the native RegExp engine.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  flags: 'g',
  pattern: '',
  text: ''
}

export function RegexTesterTool() {
  const [settings, set] = useToolSettings('regex-tester', DEFAULTS)
  const [matches, setMatches] = useState<Array<{ index: number; text: string; groups: Record<string, string | undefined> }>>([])
  const [error, setError] = useState('')

  const runTest = useCallback((pattern: string, text: string, flags: string) => {
    if (!pattern.trim()) {
      setError('Enter a regular expression pattern.')
      setMatches([])
      return
    }
    if (!text) {
      setError('Enter some test text.')
      setMatches([])
      return
    }
    try {
      const re = new RegExp(pattern, flags)
      const results: Array<{ index: number; text: string; groups: Record<string, string | undefined> }> = []
      let m: RegExpExecArray | null
      while ((m = re.exec(text)) !== null) {
        const groups: Record<string, string | undefined> = {}
        if (m.groups) {
          for (const key of Object.keys(m.groups)) {
            groups[key] = m.groups[key]
          }
        }
        results.push({ index: m.index, text: m[0], groups })
        if (m[0].length === 0) re.lastIndex++
        if (results.length > 1000) break
      }
      setMatches(results)
      setError('')
      if (results.length === 0) {
        toast.info('No matches found.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid pattern.')
      setMatches([])
    }
  }, [])

  const highlighted = useMemo(() => {
    if (!settings.text || !settings.pattern || error) return settings.text
    try {
      const re = new RegExp(settings.pattern, settings.flags)
      let result = ''
      let last = 0
      let m: RegExpExecArray | null
      while ((m = re.exec(settings.text)) !== null) {
        const start = m.index
        const end = start + m[0].length
        result += settings.text.slice(last, start)
        result += `<mark class="bg-primary/20 text-primary rounded px-0.5">${settings.text.slice(start, end)}</mark>`
        last = end
        if (m[0].length === 0) re.lastIndex++
        if (result.length > 50000) break
      }
      result += settings.text.slice(last)
      return result
    } catch {
      return settings.text
    }
  }, [settings.pattern, settings.text, settings.flags, error])

  const report = useMemo(() => {
    if (matches.length === 0) return ''
    const lines = matches.map((m, i) => `Match ${i + 1} @ ${m.index}: "${m.text}"`)
    return lines.join('\n')
  }, [matches])

  const matchBlobs = useMemo(() => {
    return matches.map((m, i) => ({
      name: `match-${i + 1}.txt`,
      blob: new Blob([m.text], { type: 'text/plain' })
    }))
  }, [matches])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your patterns and text never leave this device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pattern">Regular Expression</Label>
          <Input
            id="pattern"
            placeholder="e.g. \\d+"
            value={settings.pattern}
            onChange={(e) => {
              set({ pattern: e.target.value })
              runTest(e.target.value, settings.text, settings.flags)
            }}
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="flags">Flags</Label>
          <Select
            value={settings.flags}
            onValueChange={(v) => {
              set({ flags: v })
              runTest(settings.pattern, settings.text, v)
            }}
          >
            <SelectTrigger id="flags" className="min-h-11">
              <span>{settings.flags || 'none'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="g">g (global)</SelectItem>
              <SelectItem value="gi">gi (global + ignore case)</SelectItem>
              <SelectItem value="gm">gm (global + multiline)</SelectItem>
              <SelectItem value="gs">gs (global + dotall)</SelectItem>
              <SelectItem value="gu">gu (global + unicode)</SelectItem>
              <SelectItem value="gim">gim (global + ignore case + multiline)</SelectItem>
              <SelectItem value="gimu">gimu (global + ignore case + multiline + unicode)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="test-text">Test Text</Label>
        <textarea
          id="test-text"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
          placeholder="Paste or type your test text here…"
          value={settings.text}
          onChange={(e) => {
            set({ text: e.target.value })
            runTest(settings.pattern, e.target.value, settings.flags)
          }}
        />
      </div>

      {error && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="rounded-md border bg-background p-3">
        <div className="mb-2 text-sm font-medium">Preview</div>
        {settings.text ? (
          <div className="text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: highlighted }} />
        ) : (
          <div className="text-sm text-muted-foreground">Matches will appear here.</div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Matches ({matches.length})</Label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(matches.map(m => m.text).join('\n'))}
              disabled={matches.length === 0}
            >
              Copy Matches
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(report)}
              disabled={matches.length === 0}
            >
              Copy Report
            </Button>
            <DownloadAllButton files={matchBlobs} archiveName="matches.zip" />
          </div>
        </div>
        {matches.length > 0 && (
          <div className="max-h-48 overflow-y-auto rounded-md border p-3 space-y-2">
            {matches.map((m, i) => (
              <div key={i} className="rounded bg-muted p-2 text-sm">
                <div className="font-medium">Match {i + 1} @ {m.index}</div>
                <div className="font-mono break-all">"{m.text}"</div>
                {Object.keys(m.groups).length > 0 && (
                  <div className="mt-1 text-xs text-muted-foreground">
                    {Object.entries(m.groups).map(([k, v]) => (
                      <div key={k}><span className="font-medium">{k}:</span> {v ?? '(empty)'}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
