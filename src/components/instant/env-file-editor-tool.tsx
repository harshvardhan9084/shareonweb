'use client'

// Env File Editor — sorts, formats, and compares .env files locally.
// All parsing and processing happens on this device; nothing is sent to a server.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, FileDiff, FileText, SortAsc } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type EnvLine = { raw: string; key: string; value: string; indent: string; valid: boolean }

function parseEnv(text: string): EnvLine[] {
  return text.split(/\r?\n/).map((raw) => {
    const match = raw.match(/^(\s*)([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!match) return { raw, key: '', value: '', indent: '', valid: false }
    let value = match[3]
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    return { raw, key: match[2], value, indent: match[1], valid: true }
  })
}

function maskValue(value: string): string {
  if (value.length <= 4) return '••••'
  return value.slice(0, 2) + '•'.repeat(Math.min(value.length - 4, 12)) + value.slice(-2)
}

function formatLines(lines: EnvLine[], align: boolean, mask: boolean): string {
  const valid = lines.filter((l) => l.valid)
  const maxKeyLen = align ? Math.max(...valid.map((l) => l.key.length), 0) : 0
  return lines
    .map((l) => {
      if (!l.valid) return l.raw
      const pad = ' '.repeat(Math.max(0, maxKeyLen - l.key.length))
      const shown = mask ? maskValue(l.value) : `"${l.value}"`
      return `${l.indent}${l.key}${pad} = ${shown}`
    })
    .join('\n')
}

function diffLines(a: EnvLine[], b: EnvLine[]): string {
  const aMap = new Map(a.filter((l) => l.valid).map((l) => [l.key, l.value]))
  const bMap = new Map(b.filter((l) => l.valid).map((l) => [l.key, l.value]))
  const keys = new Set([...aMap.keys(), ...bMap.keys()])
  const out: string[] = []
  for (const key of [...keys].sort()) {
    const av = aMap.get(key)
    const bv = bMap.get(key)
    if (av === undefined) out.push(`+ ${key} = ${maskValue(bv!)}`)
    else if (bv === undefined) out.push(`- ${key} = ${maskValue(av)}`)
    else if (av !== bv) out.push(`~ ${key}: ${maskValue(av)} → ${maskValue(bv)}`)
  }
  return out.join('\n') || 'No differences found.'
}

export function EnvFileEditorTool() {
  const [mode, setMode] = useState<'sort' | 'format' | 'diff'>('sort')
  const [input, setInput] = useState('')
  const [compare, setCompare] = useState('')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('env-file-editor', { align: true, mask: true })

  const run = useCallback(() => {
    const lines = parseEnv(input)
    const hasValid = lines.some((l) => l.valid)
    if (!hasValid) {
      toast.error('No valid KEY=value lines found.')
      setResult('')
      return
    }
    let out = ''
    if (mode === 'sort') {
      const sorted = [...lines].sort((a, b) => {
        if (!a.valid) return 1
        if (!b.valid) return -1
        return a.key.localeCompare(b.key)
      })
      out = formatLines(sorted, settings.align, settings.mask)
    } else if (mode === 'format') {
      out = formatLines(lines, settings.align, settings.mask)
    } else {
      if (!compare.trim()) {
        toast.error('Paste a second file to compare.')
        setResult('')
        return
      }
      out = diffLines(parseEnv(input), parseEnv(compare))
    }
    setResult(out)
    if (out) toast.success('Done.')
  }, [input, compare, mode, settings.align, settings.mask])

  const download = useCallback(() => {
    if (!result) return
    const ext = mode === 'diff' ? '.diff.txt' : '.env'
    downloadBlob(new Blob([result], { type: 'text/plain' }), safeFilename(`env-${mode}${ext}`))
  }, [result, mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing and formatting happens in this tab. Your values never leave your device." />
      <Tabs value={mode} onValueChange={(v) => setMode(v as 'sort' | 'format' | 'diff')}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="sort" className="min-h-11 gap-2"><SortAsc className="h-4 w-4" />Sort</TabsTrigger>
          <TabsTrigger value="format" className="min-h-11 gap-2"><FileText className="h-4 w-4" />Format</TabsTrigger>
          <TabsTrigger value="diff" className="min-h-11 gap-2"><FileDiff className="h-4 w-4" />Diff</TabsTrigger>
        </TabsList>
        <TabsContent value="sort" className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="env-src">Your .env content</Label>
            <Textarea id="env-src" value={input} onChange={(e) => setInput(e.target.value)} className="min-h-44 font-mono text-sm" placeholder="API_KEY=abc123&#10;DEBUG=true" />
          </div>
        </TabsContent>
        <TabsContent value="format" className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="env-fmt">Your .env content</Label>
            <Textarea id="env-fmt" value={input} onChange={(e) => setInput(e.target.value)} className="min-h-44 font-mono text-sm" placeholder="API_KEY=abc123&#10;DEBUG=true" />
          </div>
        </TabsContent>
        <TabsContent value="diff" className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="env-a">First .env</Label>
            <Textarea id="env-a" value={input} onChange={(e) => setInput(e.target.value)} className="min-h-32 font-mono text-sm" placeholder="API_KEY=abc123" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="env-b">Second .env</Label>
            <Textarea id="env-b" value={compare} onChange={(e) => setCompare(e.target.value)} className="min-h-32 font-mono text-sm" placeholder="API_KEY=xyz789" />
          </div>
        </TabsContent>
      </Tabs>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={settings.align} onCheckedChange={(v) => setSettings('align', v)} />
          Align equals signs
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={settings.mask} onCheckedChange={(v) => setSettings('mask', v)} />
          Mask values in preview
        </label>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        {mode === 'diff' ? 'Compare files' : mode === 'sort' ? 'Sort keys' : 'Format'}
      </Button>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap font-mono text-sm">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}