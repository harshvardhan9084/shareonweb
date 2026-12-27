'use client'

// Blank Line Remover — strips empty lines or collapses multiple blanks into one.
// All processing happens in this tab with plain string operations; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { mode: 'remove' as 'remove' | 'collapse' }

export function BlankLineRemoverTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('blank-line-remover', DEFAULTS)

  const cleanText = useCallback((text: string, mode: 'remove' | 'collapse') => {
    if (!text) return ''
    const lines = text.split(/\r?\n/)
    let cleaned: string[]
    if (mode === 'remove') {
      cleaned = lines.filter(line => line.trim() !== '')
    } else {
      cleaned = []
      let blankRun = false
      for (const line of lines) {
        if (line.trim() === '') {
          if (!blankRun) {
            cleaned.push('')
            blankRun = true
          }
        } else {
          cleaned.push(line)
          blankRun = false
        }
      }
    }
    return cleaned.join('\n').replace(/\n+$/, '')
  }, [])

  const run = useCallback(() => {
    const out = cleanText(value, settings.mode)
    setResult(out)
    if (!value.trim()) {
      toast.error('Paste or type some text first.')
    } else if (!out) {
      toast.error('No lines remained after cleaning.')
    }
  }, [value, settings.mode, cleanText])

  const handlePaste = useCallback((text: string) => {
    setValue(text)
    setResult(cleanText(text, settings.mode))
  }, [settings.mode, cleanText])

  const handleFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setValue(text)
      setResult(cleanText(text, settings.mode))
    }
    reader.readAsText(file)
  }, [settings.mode, cleanText])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'blank-line-remover.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'remove' | 'collapse' })}>
            <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-56">
              <span>{settings.mode === 'remove' ? 'Remove all blank lines' : 'Collapse blanks to one'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="remove">Remove all blank lines</SelectItem>
              <SelectItem value="collapse">Collapse blanks to one</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <PasteButton target="text input" onPaste={handlePaste} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="source-text">Your text</Label>
        <Textarea
          id="source-text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or type text with blank lines here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Clean text</Button>
        <Button variant="outline" className="min-h-11" onClick={() => { setValue(''); setResult('') }}>
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Cleaned result</Label>
            <span className="text-xs text-muted-foreground">{result.split('\n').length} lines</span>
          </div>
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap font-mono text-sm">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
