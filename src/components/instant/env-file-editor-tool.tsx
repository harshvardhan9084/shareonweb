'use client'

// Env File Editor — sort, diff, and format .env files entirely on-device.
// Parses KEY=VALUE lines, preserves comments, and never sends data anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download } from 'lucide-react'

const DEFAULTS = { mode: 'sort' as 'sort' | 'diff' | 'format' }

interface EnvEntry {
  key: string
  value: string
  comment?: string
}

function parseEnv(text: string): EnvEntry[] {
  return text.split('\n').map((line, i) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      return { key: '', value: '', comment: line }
    }
    const eq = line.indexOf('=')
    if (eq === -1) {
      return { key: '', value: '', comment: line }
    }
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1)
    }
    if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1)
    }
    return { key, value, comment: undefined }
  })
}

function formatEntries(entries: EnvEntry[]): string {
  const maxKeyLen = Math.max(...entries.filter(e => e.key).map(e => e.key.length), 0)
  return entries.map(e => {
    if (e.comment !== undefined) return e.comment
    const padded = e.key.padEnd(maxKeyLen)
    return `${padded} = "${e.value}"`
  }).join('\n')
}

function sortEntries(entries: EnvEntry[]): EnvEntry[] {
  return [...entries].sort((a, b) => {
    if (!a.key && !b.key) return 0
    if (!a.key) return 1
    if (!b.key) return -1
    return a.key.localeCompare(b.key)
  })
}

function diffEntries(a: EnvEntry[], b: EnvEntry[]): string {
  const aMap = new Map(a.filter(e => e.key).map(e => [e.key, e.value]))
  const bMap = new Map(b.filter(e => e.key).map(e => [e.key, e.value]))
  const allKeys = new Set([...aMap.keys(), ...bMap.keys()])
  const lines: string[] = []
  for (const key of [...allKeys].sort()) {
    const av = aMap.get(key)
    const bv = bMap.get(key)
    if (av === undefined) {
      lines.push(`+ ${key} = "***"`)
    } else if (bv === undefined) {
      lines.push(`- ${key} = "***"`)
    } else if (av !== bv) {
      lines.push(`~ ${key} = "***" (changed)`)
    } else {
      lines.push(`  ${key} = "***"`)
    }
  }
  return lines.join('\n')
}

export function EnvFileEditorTool() {
  const [text, setText] = useState('')
  const [textB, setTextB] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('env-file-editor', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some .env content first.')
      return
    }
    if (settings.mode === 'diff' && !textB.trim()) {
      toast.error('Paste a second file to compare.')
      return
    }
    const entries = parseEnv(text)
    if (settings.mode === 'sort') {
      setResult(formatEntries(sortEntries(entries)))
    } else if (settings.mode === 'format') {
      setResult(formatEntries(entries))
    } else {
      const entriesB = parseEnv(textB)
      setResult(diffEntries(entries, entriesB))
    }
  }, [text, textB, settings.mode])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain' })
    const ext = settings.mode === 'diff' ? 'diff' : 'env'
    downloadBlob(blob, safeFilename(`env-${settings.mode}`, `env-${settings.mode}.${ext}`))
  }, [result, settings.mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing and comparison happens in this tab. Nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="mode">Mode</Label>
        <Select value={settings.mode} onValueChange={(v: string) => set({ mode: v as 'sort' | 'diff' | 'format' })}>
          <SelectTrigger id="mode" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Choose mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sort">Sort</SelectItem>
            <SelectItem value="diff">Compare</SelectItem>
            <SelectItem value="format">Format</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="single" className="w-full">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="single" className="min-h-11">Single file</TabsTrigger>
          <TabsTrigger value="double" className="min-h-11">Two files</TabsTrigger>
        </TabsList>
        <TabsContent value="single" className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="env-input">.env content</Label>
            <Textarea
              id="env-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="KEY=value"
              className="min-h-40 font-mono"
            />
          </div>
        </TabsContent>
        <TabsContent value="double" className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="env-input-b">First file</Label>
            <Textarea
              id="env-input-b"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="KEY=value"
              className="min-h-32 font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="env-input-c">Second file</Label>
            <Textarea
              id="env-input-c"
              value={textB}
              onChange={(e) => setTextB(e.target.value)}
              placeholder="KEY=value"
              className="min-h-32 font-mono"
            />
          </div>
        </TabsContent>
      </Tabs>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        {settings.mode === 'sort' ? 'Sort' : settings.mode === 'diff' ? 'Compare' : 'Format'}
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Label htmlFor="env-output" className="text-sm text-muted-foreground">
              {settings.mode === 'diff' ? 'Diff (values redacted)' : 'Result'}
            </Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <Textarea
            id="env-output"
            value={result}
            readOnly
            className="min-h-40 font-mono"
          />
        </div>
      )}
    </div>
  )
}
