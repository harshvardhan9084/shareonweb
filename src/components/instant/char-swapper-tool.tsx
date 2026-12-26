'use client'

// Character Swapper — swaps lookalike characters (O/0, l/1) to help debug
// codes and keys. Everything runs locally in this tab using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CharSwapperTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const settings = useToolSettings('char-swapper-settings-v1', { mode: 'o-to-zero' })

  const swapMap = useMemo(() => {
    switch (settings.mode) {
      case 'o-to-zero':
        return { 'O': '0', 'o': '0' }
      case 'zero-to-o':
        return { '0': 'O' }
      case 'l-to-one':
        return { 'l': '1', 'I': '1' }
      case 'one-to-l':
        return { '1': 'l' }
      case 'all-confusables':
        return { 'O': '0', 'o': '0', 'l': '1', 'I': '1' }
      default:
        return { 'O': '0', 'o': '0' }
    }
  }, [settings.mode])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste or type some text first.')
      setResult('')
      return
    }
    const out = value.split('').map((ch) => swapMap[ch] ?? ch).join('')
    setResult(out)
  }, [value, swapMap])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(result, safeFilename('char-swapped.txt'), 'text/plain')
  }, [result])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="src">Input text</Label>
        <Input
          id="src"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste a code, key, or serial number…"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="mode">Swap direction</Label>
        <Select
          id="mode"
          value={settings.mode}
          onValueChange={(v) => settings.set({ mode: v })}
          className="min-h-11"
        >
          <option value="o-to-zero">O → 0 (letter to zero)</option>
          <option value="zero-to-o">0 → O (zero to letter)</option>
          <option value="l-to-one">l/I → 1 (letter to one)</option>
          <option value="one-to-l">1 → l (one to letter)</option>
          <option value="all-confusables">All lookalikes (O/0, l/1)</option>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Swap characters
        </Button>
        <Button variant="outline" onClick={handleClear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="out">Result</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code
              id="out"
              className="flex-1 break-all rounded-md border bg-background p-3 text-sm"
            >
              {result}
            </code>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11 flex-1 sm:flex-none"
                onClick={handleCopy}
              >
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11 flex-1 sm:flex-none"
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