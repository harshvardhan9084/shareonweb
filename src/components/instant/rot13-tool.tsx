'use client'

// ROT13 — Rotate letters by 13 positions (or any custom shift) to
// obfuscate or de-obfuscate text. Everything runs in this tab, so your
// input never leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function Rot13Tool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'rot13' | 'custom'>('rot13')
  const [shift, setShift] = useState(13)
  const [settings, setSettings] = useToolSettings('rot13', { mode: 'rot13' as 'rot13' | 'custom', shift: 13 })

  const effectiveShift = mode === 'rot13' ? 13 : shift

  const rotated = useMemo(() => {
    if (!input) return ''
    let out = ''
    for (const ch of input) {
      const code = ch.charCodeAt(0)
      if (code >= 65 && code <= 90) {
        out += String.fromCharCode(((code - 65 + effectiveShift) % 26) + 65)
      } else if (code >= 97 && code <= 122) {
        out += String.fromCharCode(((code - 97 + effectiveShift) % 26) + 97)
      } else {
        out += ch
      }
    }
    return out
  }, [input, effectiveShift])

  const handleCopy = useCallback(() => {
    if (!rotated) {
      toast.error('Nothing to copy.')
      return
    }
    copyWithFeedback(rotated)
  }, [rotated])

  const handleDownload = useCallback(() => {
    if (!rotated) {
      toast.error('Nothing to download.')
      return
    }
    const blob = new Blob([rotated], { type: 'text/plain;charset=utf-8' })
    const name = safeFilename('rot13-output.txt')
    downloadBlob(blob, name)
  }, [rotated])

  const handleClear = useCallback(() => {
    setInput('')
    setShift(13)
    setMode('rot13')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="rot-input">Text</Label>
        <Textarea
          id="rot-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text to rotate…"
          rows={4}
          className="min-h-11 resize-y"
        />
      </div>

      <div className="space-y-2">
        <Label>Mode</Label>
        <div className="flex gap-2">
          <Button
            variant={mode === 'rot13' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => {
              setMode('rot13')
              settings.mode = 'rot13'
            }}
          >
            ROT13
          </Button>
          <Button
            variant={mode === 'custom' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => {
              setMode('custom')
              settings.mode = 'custom'
            }}
          >
            Custom Shift
          </Button>
        </div>
      </div>

      {mode === 'custom' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="rot-shift">Shift</Label>
            <span className="text-sm text-muted-foreground">{shift}</span>
          </div>
          <Slider
            id="rot-shift"
            min={1}
            max={25}
            step={1}
            value={[shift]}
            onValueChange={(v) => {
              setShift(v[0])
              settings.shift = v[0]
            }}
            className="py-2"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none" disabled={!rotated}>
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none" disabled={!rotated}>
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <Button variant="ghost" onClick={handleClear} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {rotated && (
        <div className="space-y-2">
          <Label>Output</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm">
              {rotated}
            </code>
          </div>
        </div>
      )}
    </div>
  )
}
