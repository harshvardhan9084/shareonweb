'use client'

// Title Case — converts headlines to AP-style title case.
// All logic runs on-device; no text leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const SMALL_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of',
  'on', 'or', 'so', 'the', 'to', 'up', 'via', 'yet',
])

const SPECIAL_WORDS: Record<string, string> = {
  'iphone': 'iPhone',
  'ipad': 'iPad',
  'macos': 'macOS',
  'ios': 'iOS',
  'android': 'Android',
  'ai': 'AI',
  'api': 'API',
  'html': 'HTML',
  'css': 'CSS',
  'javascript': 'JavaScript',
  'typescript': 'TypeScript',
  'json': 'JSON',
  'sql': 'SQL',
  'url': 'URL',
  'pdf': 'PDF',
  'gif': 'GIF',
  'jpeg': 'JPEG',
  'png': 'PNG',
  'svg': 'SVG',
  'ui': 'UI',
  'ux': 'UX',
  'us': 'US',
  'uk': 'UK',
  'eu': 'EU',
  'nasa': 'NASA',
  'fbi': 'FBI',
  'cia': 'CIA',
  'nyc': 'NYC',
  'la': 'LA',
  'vegas': 'Vegas',
  'mcdonald': 'McDonald',
  "mcdonald's": "McDonald's",
  'mcdonalds': 'McDonald\'s',
  'o': 'O',
  'e': 'E',
  'v': 'V',
  'x': 'X',
  'z': 'Z',
}

function toTitleCase(text: string): string {
  return text
    .split(/\s+/)
    .map((word, index, arr) => {
      const clean = word.replace(/[^\p{L}\p{N}']/gu, '')
      if (!clean) return word

      const lower = clean.toLowerCase()
      const isFirst = index === 0
      const isLast = index === arr.length - 1
      const isSmall = SMALL_WORDS.has(lower)
      const special = SPECIAL_WORDS[lower]

      if (special && (isFirst || isLast)) return special
      if (special) return special
      if (isSmall && !isFirst && !isLast) return lower

      return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase()
    })
    .join(' ')
}

export function TitleCaseTool() {
  const [input, setInput] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const settings = useToolSettings('sow-title-case-settings-v1', {
    preserveAllCaps: true,
  })

  const result = useMemo(() => {
    if (!input.trim()) return ''
    return toTitleCase(input)
  }, [input])

  const handleFile = useCallback(async () => {
    const file = await useFilePick('.txt,text/plain')
    if (!file) return
    const text = await file.text()
    setInput(text)
    setFileName(file.name)
    toast.success('File loaded')
  }, [])

  const handleCopy = useCallback(async () => {
    if (!result) return
    await copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const base = fileName ? fileName.replace(/\.txt$/i, '') : 'title-case'
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`${base}-title-case.txt`))
  }, [result, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="title-input">Your headline</Label>
        <Textarea
          id="title-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste your headline here…"
          className="min-h-32"
        />
        <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={handleFile}>
          <Upload className="mr-2 h-4 w-4" />
          {fileName ? `Replace ${fileName}` : 'Upload .txt'}
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="rounded-md border bg-background p-3">
            <p className="whitespace-pre-wrap break-words text-sm">{result}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
