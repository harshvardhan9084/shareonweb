'use client'

// JSON to ENV — flatten nested JSON objects into .env style KEY=value lines.
// Everything runs in the browser using plain FileReader and Blob APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { DownloadAllButton, useFilePick, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { upper: true }

interface JsonNode {
  [key: string]: JsonNode | string | number | boolean | null | JsonNode[]
}

function flatten(obj: JsonNode, prefix = '', upper: boolean): string[] {
  const lines: string[] = []
  for (const [key, value] of Object.entries(obj)) {
    const name = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      lines.push(...flatten(value as JsonNode, name, upper))
    } else {
      const finalKey = upper ? name.toUpperCase() : name
      const val = Array.isArray(value) ? JSON.stringify(value) : String(value)
      lines.push(`${finalKey}=${val}`)
    }
  }
  return lines
}

interface FileSystemDirectoryHandle {
  values(): AsyncIterableIterator<{ kind: string; name: string; getFile(): Promise<File> }>
}

export function JsonToEnvTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [files, setFiles] = useState<{ name: string; blob: Blob }[]>([])
  const [settings, set] = useToolSettings('json-to-env', DEFAULTS)

  const run = useCallback((text: string) => {
    if (!text.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(text) as JsonNode
      const lines = flatten(parsed, '', settings.upper)
      setResult(lines.join('\n'))
    } catch {
      toast.error('That is not valid JSON.')
    }
  }, [settings.upper])

  const handleText = useCallback((text: string) => {
    setInput(text)
    run(text)
  }, [run])

  const handleFiles = useCallback((picked: File[]) => {
    const newFiles = picked.map((f) => ({
      name: f.name.replace(/\.json$/i, '') + '.env',
      blob: new Blob([], { type: 'text/plain' })
    }))
    setFiles((prev) => [...prev, ...newFiles])
    picked.forEach((f) => {
      const reader = new FileReader()
      reader.onload = () => {
        const text = String(reader.result || '')
        setInput(text)
        run(text)
      }
      reader.readAsText(f)
    })
  }, [run])

  const { pick, input: fileInput } = useFilePick('application/json', true, false, handleFiles)

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'output.env')
  }, [result])

  const handleDownloadAll = useCallback(() => {
    if (files.length === 0 && !result) {
      toast.error('No files to download.')
      return
    }
    const updated = files.map((f) => ({
      ...f,
      blob: new Blob([result], { type: 'text/plain' })
    }))
    if (updated.length === 0) {
      updated.push({ name: 'output.env', blob: new Blob([result], { type: 'text/plain' }) })
    }
    return updated
  }, [files, result])

  const downloadAll = useMemo(() => handleDownloadAll(), [handleDownloadAll])

  const handlePickFolder = useCallback(() => {
    const w = window as Window & { showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle> }
    if (typeof w.showDirectoryPicker === 'function') {
      w.showDirectoryPicker().then(async (dir) => {
        const promises: Promise<File>[] = []
        for await (const entry of dir.values()) {
          if (entry.kind === 'file' && entry.name.endsWith('.json')) {
            promises.push(entry.getFile())
          }
        }
        Promise.all(promises).then(handleFiles)
      }).catch(() => toast.error('Could not open that folder.'))
    } else {
      toast.error('Folder picker needs Chrome or Edge.')
    }
  }, [handleFiles])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="JSON parsing and flattening happen in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          placeholder='{"name": "hello", "nested": {"port": 3000}}'
          value={input}
          onChange={(e) => handleText(e.target.value)}
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => run(input)} className="min-h-11">Convert</Button>
        <Button variant="outline" onClick={pick} className="min-h-11">Pick JSON file</Button>
        <Button variant="outline" onClick={handlePickFolder} className="min-h-11">Pick folder</Button>
        <TwoStepClear question="Clear input and output?" onErase={() => { setInput(''); setResult(''); setFiles([]) }} />
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor="key-case">Key case</Label>
        <Select value={settings.upper ? 'upper' : 'lower'} onValueChange={(v) => set({ upper: v === 'upper' })}>
          <SelectTrigger id="key-case" className="min-h-11 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="upper">Uppercase</SelectItem>
            <SelectItem value="lower">Lowercase</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Output</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm font-mono">{result}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download .env</Button>
            {downloadAll && downloadAll.length > 0 && (
              <DownloadAllButton files={downloadAll} archiveName="env-batch.zip" />
            )}
          </div>
        </div>
      )}
      {fileInput}
    </div>
  )
}
