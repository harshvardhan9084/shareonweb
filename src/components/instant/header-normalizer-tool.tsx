'use client'

// Header Normalizer — normalizes CSV headers to snake_case, camelCase, or
// Title Case. Fully on-device: parses text/file input, transforms headers,
// and outputs a copyable/downloadable result.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, FileDown, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  PrivacyStrip,
  DropZone,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  formatBytes,
  useFilePick,
  PasteButton,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

export function HeaderNormalizerTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [fileName, setFileName] = useState('')
  const [hasRun, setHasRun] = useState(false)

  const [settings, setSettings] = useToolSettings('header-normalizer', {
    style: 'snake' as 'snake' | 'camel' | 'title',
  })

  const normalizeWord = useCallback(
    (word: string) => {
      const clean = word
        .trim()
        .replace(/^["']+|["']+$/g, '')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[^a-zA-Z0-9]+/g, ' ')
        .trim()

      if (!clean) return ''

      if (settings.style === 'snake') {
        return clean.toLowerCase().split(/\s+/).join('_')
      }

      if (settings.style === 'camel') {
        const parts = clean.toLowerCase().split(/\s+/)
        const first = parts[0]
        const rest = parts.slice(1).map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        return [first, ...rest].join('')
      }

      // title
      return clean
        .split(/\s+/)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
        .join(' ')
    },
    [settings.style],
  )

  const parseCSVLine = useCallback((line: string): string[] => {
    const headers: string[] = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"' && line[i - 1] !== '\\') {
        inQuotes = !inQuotes
        current += ch
      } else if (ch === ',' && !inQuotes) {
        headers.push(current.trim())
        current = ''
      } else {
        current += ch
      }
    }
    headers.push(current.trim())
    return headers
  }, [])

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste CSV headers or drop a file first.')
      setResult('')
      setHasRun(false)
      return
    }

    const firstLine = trimmed.split(/\r?\n/)[0]
    const headers = parseCSVLine(firstLine)
    const normalized = headers.map(normalizeWord)
    const out = normalized.join(',')

    if (!out || normalized.some((h) => !h)) {
      toast.error('Could not find valid CSV headers.')
      setResult('')
      setHasRun(false)
      return
    }

    setResult(out)
    setHasRun(true)
  }, [input, normalizeWord, parseCSVLine])

  const handleFile = useCallback(
    (file: File) => {
      setFileName(file.name)
      const reader = new FileReader()
      reader.onload = (e) => {
        const text = String(e.target?.result ?? '')
        setInput(text)
        toast.success(`Loaded ${file.name} (${formatBytes(file.size)})`)
      }
      reader.readAsText(file)
    },
    [],
  )

  const { pickFile } = useFilePick(handleFile)

  const downloadCSV = useCallback(() => {
    if (!result) return
    const base = fileName ? safeFilename(fileName.replace(/\.csv$/i, '')) : 'headers'
    downloadBlob(new Blob([result], { type: 'text/csv' }), `${base}-normalized.csv`)
  }, [result, fileName])

  const clearAll = useCallback(() => {
    setInput('')
    setResult('')
    setFileName('')
    setHasRun(false)
    toast.success('Cleared everything.')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your headers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="header-input">CSV headers</Label>
        <textarea
          id="header-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'name,email,phone_number,Join Date\n'}
          className="min-h-28 w-full rounded-md border bg-background px-3 py-2 text-sm"
          aria-label="CSV headers input"
        />
        <div className="flex flex-wrap gap-2">
          <PasteButton onPaste={(text) => setInput((prev) => prev + text)} />
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={pickFile}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Choose file
          </Button>
        </div>
        <DropZone onFile={handleFile} className="mt-2" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="style-select">Case style</Label>
        <Select
          value={settings.style}
          onValueChange={(v: string) => setSettings(v as 'snake' | 'camel' | 'title')}
        >
          <SelectTrigger id="style-select" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Select style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="snake">snake_case</SelectItem>
            <SelectItem value="camel">camelCase</SelectItem>
            <SelectItem value="title">Title Case</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Normalize
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={clearAll}
          aria-label="Clear everything"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {hasRun && result && (
        <div className="space-y-3">
          <Label htmlFor="result-output">Normalized headers</Label>
          <div className="flex items-start gap-2">
            <code
              id="result-output"
              className="flex-1 break-all rounded-md border bg-background p-3 text-sm"
            >
              {result}
            </code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="default"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={downloadCSV}
            >
              <Download className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
