'use client'

// package.json Cleaner — sorts and dedupes dependencies in a package.json file.
// All processing happens locally in the browser; no data leaves the device.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, DropZone, PasteButton, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type DepMap = Record<string, string>

function sortDeps(deps: DepMap): DepMap {
  const sorted: DepMap = {}
  Object.keys(deps)
    .sort((a, b) => a.localeCompare(b))
    .forEach((key) => {
      sorted[key] = deps[key]
    })
  return sorted
}

function dedupeDeps(deps: DepMap): DepMap {
  const seen = new Map<string, string>()
  Object.entries(deps).forEach(([name, version]) => {
    const existing = seen.get(name)
    if (!existing) {
      seen.set(name, version)
    } else {
      // Keep the higher version (simple comparison by length, then lexicographic)
      const v1 = version.replace(/[^0-9.]/g, '')
      const v2 = existing.replace(/[^0-9.]/g, '')
      if (v1.length > v2.length || (v1.length === v2.length && v1 > v2)) {
        seen.set(name, version)
      }
    }
  })
  return Object.fromEntries(seen)
}

function cleanJson(input: string, sortEnabled: boolean, dedupeEnabled: boolean): { ok: boolean; output?: string; error?: string } {
  try {
    const parsed = JSON.parse(input)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, error: 'Input must be a JSON object.' }
    }

    const result: Record<string, unknown> = { ...parsed }

    if (sortEnabled || dedupeEnabled) {
      for (const section of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
        if (parsed[section] && typeof parsed[section] === 'object' && !Array.isArray(parsed[section])) {
          let deps: DepMap = { ...parsed[section] }
          if (dedupeEnabled) deps = dedupeDeps(deps)
          if (sortEnabled) deps = sortDeps(deps)
          result[section] = deps
        }
      }
    }

    return { ok: true, output: JSON.stringify(result, null, 2) }
  } catch {
    return { ok: false, error: 'Invalid JSON. Please check your input.' }
  }
}

export function PackageJsonCleanerTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [hasRun, setHasRun] = useState(false)
  const settings = useToolSettings('sow-package-json-cleaner-settings-v1', {
    sortEnabled: true,
    dedupeEnabled: true,
  })

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste a package.json first.')
      return
    }
    const { ok, output, error } = cleanJson(input, settings.sortEnabled, settings.dedupeEnabled)
    if (!ok) {
      toast.error(error ?? 'Something went wrong.')
      setOutput('')
      setHasRun(false)
      return
    }
    setOutput(output ?? '')
    setHasRun(true)
    toast.success('package.json cleaned.')
  }, [input, settings.sortEnabled, settings.dedupeEnabled])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setInput(text)
      const { ok, output, error } = cleanJson(text, settings.sortEnabled, settings.dedupeEnabled)
      if (ok) {
        setOutput(output ?? '')
        setHasRun(true)
      } else {
        toast.error(error ?? 'Invalid JSON.')
      }
    }
    reader.readAsText(file)
  }, [settings.sortEnabled, settings.dedupeEnabled])

  const clearAll = useCallback(() => {
    setInput('')
    setOutput('')
    setHasRun(false)
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your package.json never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="pkg-input">Paste package.json</Label>
        <Textarea
          id="pkg-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'{\n  "name": "my-project",\n  "dependencies": {\n    "react": "^18.0.0",\n    "react": "^19.0.0"\n  }\n}'}
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="sort-toggle"
            checked={settings.sortEnabled}
            onCheckedChange={(v) => settings.set({ ...settings, sortEnabled: v })}
          />
          <Label htmlFor="sort-toggle">Sort alphabetically</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="dedupe-toggle"
            checked={settings.dedupeEnabled}
            onCheckedChange={(v) => settings.set({ ...settings, dedupeEnabled: v })}
          />
          <Label htmlFor="dedupe-toggle">Dedupe (keep highest version)</Label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          Clean package.json
        </Button>
        <PasteButton
          onPaste={(text) => {
            setInput(text)
            const { ok, output, error } = cleanJson(text, settings.sortEnabled, settings.dedupeEnabled)
            if (ok) {
              setOutput(output ?? '')
              setHasRun(true)
            } else {
              toast.error(error ?? 'Invalid JSON.')
            }
          }}
          className="min-h-11"
        />
        <DropZone onFile={handleFile} className="min-h-11" />
        <Button variant="outline" onClick={clearAll} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {hasRun && output && (
        <div className="space-y-2">
          <Label htmlFor="pkg-output">Cleaned result</Label>
          <div className="relative rounded-md border border-border bg-background">
            <pre id="pkg-output" className="max-h-80 overflow-auto p-4 text-sm font-mono whitespace-pre-wrap">{output}</pre>
            <div className="absolute top-2 right-2 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(output)}
              >
                <Copy className="mr-1 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() =>
                  downloadBlob(
                    new Blob([output], { type: 'application/json' }),
                    safeFilename('package.clean.json')
                  )
                }
              >
                <Download className="mr-1 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}

      {!hasRun && input && (
        <p className="text-sm text-muted-foreground">Press &quot;Clean package.json&quot; to process your input.</p>
      )}
    </div>
  )
}
