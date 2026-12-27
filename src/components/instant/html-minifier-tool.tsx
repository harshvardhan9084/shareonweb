'use client'

// HTML Minifier — removes comments and collapses whitespace safely.
// All processing happens in-browser; nothing leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { removeComments: true, collapseWhitespace: true }

function minifyHtml(input: string, opts: { removeComments: boolean; collapseWhitespace: boolean }): string {
  let out = input

  if (opts.removeComments) {
    out = out.replace(/<!--[\s\S]*?-->/g, '')
  }

  if (opts.collapseWhitespace) {
    out = out.replace(/\s+</g, '<').replace(/>\s+/g, '>').trim()
  }

  return out
}

export function HtmlMinifierTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('html-minifier', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some HTML first.')
      return
    }
    const result = minifyHtml(input, settings)
    setOutput(result)
  }, [input, settings])

  useRunShortcut(run)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="html-input">HTML input</Label>
        <Textarea
          id="html-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your HTML here…"
          rows={10}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="remove-comments"
            checked={settings.removeComments}
            onCheckedChange={(v) => set({ removeComments: v })}
          />
          <Label htmlFor="remove-comments" className="text-sm">Remove comments</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="collapse-whitespace"
            checked={settings.collapseWhitespace}
            onCheckedChange={(v) => set({ collapseWhitespace: v })}
          />
          <Label htmlFor="collapse-whitespace" className="text-sm">Collapse whitespace</Label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Minify</Button>
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => {
            if (!output) {
              toast.error('Run minify first.')
              return
            }
            copyWithFeedback(output)
          }}
        >
          Copy
        </Button>
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => {
            if (!output) {
              toast.error('Run minify first.')
              return
            }
            downloadBlob(new Blob([output], { type: 'text/html' }), 'minified.html')
          }}
        >
          Download
        </Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="html-output">Minified output</Label>
          <Textarea
            id="html-output"
            readOnly
            value={output}
            rows={8}
            className="min-h-32 font-mono text-sm"
          />
          <DownloadAllButton
            files={[{ name: 'minified.html', blob: new Blob([output], { type: 'text/html' }) }]}
            archiveName="minified-html.zip"
          />
        </div>
      )}
    </div>
  )
}
