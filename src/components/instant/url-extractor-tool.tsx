'use client'

// URL Extractor — pulls every URL out of pasted text, HTML or markdown,
// deduplicates them, and lets you copy or download the list. All scanning
// happens in this tab with a plain regex; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const URL_REGEX = /(?:https?:\/\/|(?:www\.))[^\s<>"'()]+/gi

export function UrlExtractorTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('url-extractor', DEFAULTS)

  const links = useMemo(() => {
    const matches = value.match(URL_REGEX) || []
    const cleaned = matches.map((m) => m.replace(/[.,;:!?]+$/, ''))
    const unique = Array.from(new Set(cleaned))
    return unique
  }, [value])

  const handleDownload = useCallback(() => {
    if (links.length === 0) {
      toast.error('No links to download yet.')
      return
    }
    const blob = new Blob([links.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'extracted-links.txt')
    toast.success('Links downloaded.')
  }, [links])

  const handleCopyAll = useCallback(async () => {
    if (links.length === 0) {
      toast.error('No links to copy yet.')
      return
    }
    const ok = await copyWithFeedback(links.join('\n'))
    if (ok) toast.success('All links copied.')
  }, [links])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The regex scan runs in this tab. Your text never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="url-source">Text, HTML or markdown</Label>
        <Textarea
          id="url-source"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste your text, HTML or markdown here…"
          className="min-h-40"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopyAll} className="min-h-11 flex-1 sm:flex-none">
          Copy all links{links.length > 0 ? ` (${links.length})` : ''}
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" />
          Download .txt
        </Button>
      </div>
      {links.length > 0 && (
        <div className="space-y-2">
          <Label>Extracted links</Label>
          <div className="max-h-64 overflow-y-auto rounded-md border bg-background p-3">
            <ol className="list-decimal space-y-1 pl-5">
              {links.map((link, i) => (
                <li key={i}>
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-sm text-primary underline underline-offset-2"
                  >
                    {link}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}
