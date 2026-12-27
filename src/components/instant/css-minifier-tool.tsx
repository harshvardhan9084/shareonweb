'use client'

// CSS Minifier — strips comments and collapses whitespace from CSS text.
// Runs fully client-side with plain string processing; no network calls.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preserveComments: false }

export function CssMinifierTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('css-minifier', DEFAULTS)

  const minify = useCallback((css: string): string => {
    // Strip comments unless preserveComments is enabled
    let text = settings.preserveComments ? css : css.replace(/\/\*[\s\S]*?\*\//g, '')
    // Collapse runs of whitespace (including newlines) to a single space
    text = text.replace(/\s+/g, ' ')
    // Trim leading/trailing whitespace
    text = text.trim()
    // Remove spaces before/after structural characters
    text = text.replace(/\s*([{}:;,])\s*/g, '$1')
    return text
  }, [settings.preserveComments])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some CSS first.')
      return
    }
    const result = minify(input)
    setOutput(result)
    if (!result) {
      toast.error('No CSS found after minifying.')
    }
  }, [input, minify])

  const outputBlob = useCallback(() => {
    return new Blob([output], { type: 'text/css' })
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your CSS never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="css-input">CSS input</Label>
        <Textarea
          id="css-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="/* Example */ body { margin: 0; padding: 0; }"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Minify
        </Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="css-output">Minified output</Label>
          <Textarea
            id="css-output"
            value={output}
            readOnly
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => copyWithFeedback(output)}
            >
              Copy
            </Button>
            <DownloadAllButton
              files={[{ name: 'minified.css', blob: outputBlob() }]}
              archiveName="minified-css.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}
