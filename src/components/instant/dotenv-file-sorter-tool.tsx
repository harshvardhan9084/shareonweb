'use client'

// Dotenv Sorter — sorts keys alphabetically, groups by prefix, removes
// duplicates keeping the last, preserves comments, and aligns equals signs.
// All processing happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { groupByPrefix: true, alignEquals: true }

type ParsedLine = {
  key: string
  value: string
  comment: string
  raw: string
  warning?: string
}

export function DotenvFileSorterTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('dotenv-file-sorter', DEFAULTS)

  const parse = useCallback((text: string): ParsedLine[] => {
    const lines = text.split(/\r?\n/)
    const result: ParsedLine[] = []
    let pendingComment = ''

    for (const raw of lines) {
      const trimmed = raw.trim()
      if (!trimmed) continue
      if (trimmed.startsWith('#')) {
        pendingComment = pendingComment ? pendingComment + '\n' + trimmed : trimmed
        continue
      }
      const eq = trimmed.indexOf('=')
      if (eq === -1) {
        result.push({ key: trimmed, value: '', comment: pendingComment, raw })
        pendingComment = ''
        continue
      }
      let key = trimmed.slice(0, eq).trim()
      let value = trimmed.slice(eq + 1).trim()
      let warning: string | undefined
      if (trimmed.slice(0, eq) !== key || trimmed.slice(eq + 1) !== value) {
        warning = 'Spaces around ='
      }
      if (value.includes('#') && !value.startsWith('"') && !value.startsWith("'")) {
        warning = warning ? warning + '; unquoted #' : 'Unquoted #'
      }
      result.push({ key, value, comment: pendingComment, raw, warning })
      pendingComment = ''
    }
    return result
  }, [])

  const process = useCallback((lines: ParsedLine[]): { output: string; warnings: string[] } => {
    const map = new Map<string, ParsedLine>()
    const warnings: string[] = []
    for (const line of lines) {
      if (line.warning) warnings.push(`${line.key}: ${line.warning}`)
      map.set(line.key, line)
    }
    const entries = Array.from(map.values())
    if (settings.groupByPrefix) {
      entries.sort((a, b) => {
        const aPrefix = a.key.includes('_') ? a.key.split('_')[0] : ''
        const bPrefix = b.key.includes('_') ? b.key.split('_')[0] : ''
        if (aPrefix !== bPrefix) return aPrefix.localeCompare(bPrefix)
        return a.key.localeCompare(b.key)
      })
    } else {
      entries.sort((a, b) => a.key.localeCompare(b.key))
    }
    const maxLen = settings.alignEquals ? Math.max(...entries.map((e) => e.key.length), 0) : 0
    const output = entries.map((e) => {
      const commentBlock = e.comment ? e.comment + '\n' : ''
      const key = settings.alignEquals ? e.key.padEnd(maxLen) : e.key
      const value = e.value ? ' ' + e.value : ''
      return commentBlock + `${key}=${value}`
    }).join('\n')
    return { output, warnings }
  }, [settings.groupByPrefix, settings.alignEquals])

  const result = useMemo(() => {
    if (!input.trim()) return { output: '', warnings: [] as string[] }
    const lines = parse(input)
    return process(lines)
  }, [input, parse, process])

  const handleCopy = useCallback(async () => {
    if (!result.output) {
      toast.error('Nothing to copy yet.')
      return
    }
    await copyWithFeedback(result.output)
  }, [result.output])

  const handleDownload = useCallback(() => {
    if (!result.output) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result.output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('sorted.env'))
  }, [result.output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your .env content never leaves this tab." />
      <div className="space-y-2">
        <Label htmlFor="env-input">Paste .env content</Label>
        <Textarea
          id="env-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="APP_NAME=my-app"
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="group-prefix"
            checked={settings.groupByPrefix}
            onCheckedChange={(v) => set({ groupByPrefix: v })}
          />
          <Label htmlFor="group-prefix">Group by prefix</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="align-equals"
            checked={settings.alignEquals}
            onCheckedChange={(v) => set({ alignEquals: v })}
          />
          <Label htmlFor="align-equals">Align equals signs</Label>
        </div>
      </div>
      {result.warnings.length > 0 && (
        <Alert variant="default">
          <AlertDescription>
            <span className="font-medium">Warnings:</span>
            <ul className="mt-1 list-inside list-disc text-sm">
              {result.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {result.output && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Sorted output</Label>
            <TwoStepClear
              question="Clear output?"
              onErase={() => setInput('')}
            />
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 font-mono text-sm">
            {result.output}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11">Copy</Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11">Download .env</Button>
          </div>
        </div>
      )}
    </div>
  )
}