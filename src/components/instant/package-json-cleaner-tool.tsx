'use client'

// package.json Cleaner — sorts and dedupes dependencies in package.json.
// Everything runs on-device with plain JS string/object handling.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { scope: 'both' }

export function PackageJsonCleanerTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('package-json-cleaner', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste your package.json first.')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(input)
    } catch {
      toast.error('That is not valid JSON.')
      return
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      toast.error('package.json must be a JSON object.')
      return
    }
    const obj = parsed as Record<string, unknown>
    const sections = settings.scope === 'both' ? ['dependencies', 'devDependencies'] : [settings.scope]
    for (const section of sections) {
      const value = obj[section]
      if (value === undefined) continue
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        toast.error(`${section} must be an object.`)
        return
      }
      const entries = Object.entries(value as Record<string, unknown>)
      entries.sort((a, b) => a[0].localeCompare(b[0]))
      const deduped: Record<string, unknown> = {}
      for (const [name, version] of entries) {
        deduped[name] = version
      }
      obj[section] = deduped
    }
    const result = JSON.stringify(obj, null, 2)
    setOutput(result)
  }, [input, settings.scope])

  const download = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'application/json' })
    downloadBlob(blob, 'package.json')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your package.json is processed in this tab and never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="pkg-input">package.json content</Label>
        <Textarea
          id="pkg-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='{"name": "my-app", "dependencies": {"react": "^18.0.0", "zod": "^3.0.0", "react": "^18.2.0"}}'
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="scope-select">Sections to clean</Label>
        <Select value={settings.scope} onValueChange={(v) => set({ scope: v })}>
          <SelectTrigger id="scope-select" className="min-h-11 w-full sm:w-64">
            <span>{settings.scope === 'both' ? 'Both' : settings.scope === 'dependencies' ? 'dependencies' : 'devDependencies'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="both">Both</SelectItem>
            <SelectItem value="dependencies">dependencies</SelectItem>
            <SelectItem value="devDependencies">devDependencies</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Clean</Button>
        <Button variant="outline" className="min-h-11" onClick={() => setInput('')} disabled={!input}>
          Clear
        </Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label>Cleaned result</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-sm">{output}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(output)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={download}>Download</Button>
          </div>
        </div>
      )}
    </div>
  )
}
