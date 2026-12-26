'use client'

// Blank Line Remover — strips empty lines or collapses multiple blank lines
// into one. All processing happens in this tab; nothing is sent to a server.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BlankLineRemoverTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('blank-line-remover', {
    mode: 'strip',
  })

  const process = useCallback(() => {
    if (!input.trim()) {
      setResult('')
      toast.error('Paste or type some text first.')
      return
    }

    const lines = input.split(/\r?\n/)
    let output: string[]

    if (settings.mode === 'strip') {
      output = lines.filter((line) => line.trim().length > 0)
    } else {
      output = []
      let blankRun = 0
      for (const line of lines) {
        if (line.trim().length === 0) {
          blankRun += 1
          if (blankRun === 1) output.push('')
        } else {
          blankRun = 0
          output.push(line)
        }
      }
      // Trim trailing blank lines
      while (output.length > 0 && output[output.length - 1].trim().length === 0) {
        output.pop()
      }
    }

    const cleaned = output.join('\n')
    setResult(cleaned)
    if (!cleaned) toast.error('Nothing left after cleaning — check your input.')
  }, [input, settings.mode])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('No result to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('blank-line-remover.txt'))
  }, [result])

  const clearAll = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No text leaves your device." />

      <div className="space-y-2">
        <Label>Mode</Label>
        <RadioGroup
          value={settings.mode}
          onValueChange={(value) => setSettings('mode', value)}
          className="flex flex-col gap-2 sm:flex-row sm:gap-4"
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="strip" id="mode-strip" className="min-h-11 min-w-11" />
            <Label htmlFor="mode-strip" className="text-sm font-normal">Strip all blank lines</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="collapse" id="mode-collapse" className="min-h-11 min-w-11" />
            <Label htmlFor="mode-collapse" className="text-sm font-normal">Collapse blanks into one</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <Label htmlFor="input-text">Input text</Label>
        <Textarea
          id="input-text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your text here…"
          className="min-h-40 min-h-11"
          rows={8}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
        <Button onClick={process} className="min-h-11 w-full sm:w-auto">
          Remove blank lines
        </Button>
        <Button
          variant="outline"
          onClick={clearAll}
          className="min-h-11 w-full sm:w-auto"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="result-text">Result</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-2">
            <Textarea
              id="result-text"
              value={result}
              readOnly
              className="min-h-40 flex-1 min-h-11"
              rows={8}
            />
            <div className="flex gap-2 sm:flex-col">
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={() => copyWithFeedback(result)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}