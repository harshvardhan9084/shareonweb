'use client'

// Paste Unifier — merges multiple pasted text chunks into one clean block.
// All processing happens locally with plain browser APIs; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PasteUnifierTool() {
  const [chunks, setChunks] = useState([''])
  const [separator, setSeparator] = useState('newline')
  const [customSep, setCustomSep] = useState('')
  const [settings, setSettings] = useToolSettings('paste-unifier', { collapseBlanks: true })

  const sepValue = separator === 'custom' ? customSep : separator === 'space' ? ' ' : separator === 'comma' ? ', ' : '\n'

  const buildResult = useCallback(() => {
    const trimmed = chunks.map(c => c.trim()).filter(Boolean)
    if (trimmed.length === 0) return ''
    let merged = trimmed.join(sepValue)
    if (settings.collapseBlanks) {
      merged = merged.replace(/\n{3,}/g, '\n\n')
    }
    return merged
  }, [chunks, sepValue, settings.collapseBlanks])

  const result = buildResult()

  const updateChunk = (i: number, v: string) => {
    setChunks(prev => prev.map((c, idx) => (idx === i ? v : c)))
  }

  const addChunk = () => setChunks(prev => [...prev, ''])

  const removeChunk = (i: number) => {
    if (chunks.length === 1) {
      setChunks([''])
      return
    }
    setChunks(prev => prev.filter((_, idx) => idx !== i))
  }

  const handleCopy = () => {
    if (!result) {
      toast.error('Paste at least one chunk first.')
      return
    }
    copyWithFeedback(result)
  }

  const handleDownload = () => {
    if (!result) {
      toast.error('Paste at least one chunk first.')
      return
    }
    const fname = safeFilename('paste-unified.txt')
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), fname)
    toast.success('Downloaded.')
  }

  const handleClear = () => {
    setChunks([''])
    setCustomSep('')
    setSeparator('newline')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Pasted chunks</Label>
        <div className="space-y-2">
          {chunks.map((c, i) => (
            <div key={i} className="flex items-start gap-2">
              <Textarea
                value={c}
                onChange={e => updateChunk(i, e.target.value)}
                placeholder={`Chunk ${i + 1}`}
                className="min-h-11 flex-1"
                aria-label={`Chunk ${i + 1}`}
              />
              <Button
                variant="outline"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeChunk(i)}
                aria-label={`Remove chunk ${i + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button onClick={addChunk} variant="outline" className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add chunk
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sep">Separator</Label>
          <Select value={separator} onValueChange={setSeparator}>
            <SelectTrigger id="sep" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newline">New line</SelectItem>
              <SelectItem value="space">Space</SelectItem>
              <SelectItem value="comma">Comma</SelectItem>
              <SelectItem value="custom">Custom…</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {separator === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="custom-sep">Custom separator</Label>
            <Input
              id="custom-sep"
              value={customSep}
              onChange={e => setCustomSep(e.target.value)}
              placeholder="e.g. — "
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="result">Merged result</Label>
        <Textarea
          id="result"
          readOnly
          value={result}
          placeholder="Your merged text will appear here…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          className="min-h-11"
          onClick={handleCopy}
          disabled={!result}
        >
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleDownload}
          disabled={!result}
        >
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <TwoStepClear
          onClear={handleClear}
          label="Clear all"
          confirmLabel="Confirm clear?"
        />
      </div>
    </div>
  )
}
