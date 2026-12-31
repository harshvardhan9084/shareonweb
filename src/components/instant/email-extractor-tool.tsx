'use client'

// Email Extractor — pulls every email address from pasted text or files,
// deduplicated and sorted. All parsing happens in this tab with plain regex.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { sort: true }

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g

function extractEmails(text: string): string[] {
  const matches = text.match(EMAIL_RE) ?? []
  const unique = [...new Set(matches.map((e) => e.toLowerCase()))]
  return unique.sort()
}

export function EmailExtractorTool() {
  const [text, setText] = useState('')
  const [emails, setEmails] = useState<string[]>([])
  const [settings, set] = useToolSettings('email-extractor', DEFAULTS)

  const run = useCallback(
    (source: string) => {
      if (!source.trim()) {
        setEmails([])
        toast.error('Paste some text or drop a file first.')
        return
      }
      const found = extractEmails(source)
      if (settings.sort) found.sort()
      setEmails(found)
      if (found.length === 0) {
        toast.error('No email addresses found in that content.')
      } else {
        toast.success(`Found ${found.length} unique email${found.length === 1 ? '' : 's'}.`)
      }
    },
    [settings.sort]
  )

  const handleFile = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const content = String(reader.result ?? '')
        setText(content)
        run(content)
      }
      reader.onerror = () => toast.error('Could not read that file.')
      reader.readAsText(file)
    },
    [run]
  )

  const download = useCallback(() => {
    if (emails.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([emails.join('\n') + '\n'], { type: 'text/plain' })
    downloadBlob(blob, 'emails.txt')
  }, [emails])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All text and files are processed in this tab — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="email-input">Paste text with emails</Label>
        <Textarea
          id="email-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            run(e.target.value)
          }}
          placeholder="Paste any text containing email addresses…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => run(text)} className="min-h-11">Extract Emails</Button>
        <Button variant="outline" className="min-h-11" onClick={download} disabled={emails.length === 0}>
          Download .txt
        </Button>
      </div>
      {emails.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm text-muted-foreground">
              {emails.length} unique email{emails.length === 1 ? '' : 's'}
            </Label>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setEmails([])}>
              Clear
            </Button>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border bg-background p-3">
            <ul className="space-y-1">
              {emails.map((email) => (
                <li key={email} className="break-all font-mono text-sm">
                  {email}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
