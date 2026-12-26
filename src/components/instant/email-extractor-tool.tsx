'use client'

// Email Extractor — scans pasted text or uploaded files for email addresses,
// deduplicates them, and lets the user copy or download the result.
// Everything runs in this tab; no data leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Copy, Download, FileUp, Mail, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function EmailExtractorTool() {
  const [text, setText] = useState('')
  const [results, setResults] = useState<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const settings = useToolSettings('sow-email-extractor-settings-v1', {
    caseSensitive: false,
  })

  const extractEmails = useCallback(
    (input: string): string[] => {
      const pattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
      const matches = input.match(pattern) ?? []
      const seen = new Set<string>()
      const unique: string[] = []
      for (const m of matches) {
        const key = settings.caseSensitive ? m : m.toLowerCase()
        if (!seen.has(key)) {
          seen.add(key)
          unique.push(m)
        }
      }
      return unique
    },
    [settings.caseSensitive]
  )

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some text or upload a file first.')
      return
    }
    const found = extractEmails(text)
    setResults(found)
    if (found.length === 0) {
      toast.info('No email addresses found in the input.')
    } else {
      toast.success(`Found ${found.length} unique email${found.length === 1 ? '' : 's'}.`)
    }
  }, [text, extractEmails])

  const handleFile = useCallback(
    async (file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (!['txt', 'csv', 'json', 'html', 'htm'].includes(ext ?? '')) {
        toast.error('Please upload a .txt, .csv, .json, or .html file.')
        return
      }
      const content = await file.text()
      setText(content)
      const found = extractEmails(content)
      setResults(found)
      if (found.length === 0) {
        toast.info('No email addresses found in that file.')
      } else {
        toast.success(`Found ${found.length} unique email${found.length === 1 ? '' : 's'}.`)
      }
    },
    [extractEmails]
  )

  const clear = useCallback(() => {
    setText('')
    setResults([])
  }, [])

  const download = useCallback(() => {
    if (results.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(results.join('\n'), safeFilename('emails.txt'), 'text/plain')
  }, [results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="src-text">Paste text</Label>
        <Textarea
          id="src-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text containing email addresses…"
          className="min-h-32"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">
          <Mail className="mr-2 h-4 w-4" />
          Extract
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => fileRef.current?.click()}
        >
          <FileUp className="mr-2 h-4 w-4" />
          Upload file
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.csv,.json,.html,.htm"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void handleFile(f)
            e.target.value = ''
          }}
        />
        {results.length > 0 && (
          <Button variant="ghost" className="min-h-11" onClick={clear}>
            <Trash2 className="mr-2 h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Results ({results.length} unique)</Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(results.join('\n'))}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={download}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border bg-background p-3">
            {results.map((email) => (
              <div key={email} className="break-all py-0.5 font-mono text-sm">
                {email}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
