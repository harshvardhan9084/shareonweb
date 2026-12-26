'use client'

// PIN Generator — creates cryptographically random numeric PINs using the
// browser's built-in crypto.getRandomValues API. Every digit comes from a
// true random source, and since it's all done in this tab, nothing is ever
// sent to a server or logged anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PinGeneratorTool() {
  const [length, setLength] = useState(6)
  const [allowLeadingZero, setAllowLeadingZero] = useState(false)
  const [pin, setPin] = useState('')
  const [batch, setBatch] = useState<string[]>([])
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('pin-generator', {
    length: 6,
    allowLeadingZero: false,
  })

  const generatePin = useCallback(
    (len: number, allowZero: boolean): string => {
      if (len < 1 || len > 100) return ''
      const digits = new Uint8Array(len)
      crypto.getRandomValues(digits)
      let result = ''
      for (let i = 0; i < len; i++) {
        let digit = digits[i] % 10
        if (i === 0 && digit === 0 && !allowZero) {
          digit = 1 + (digits[i] % 9)
        }
        result += String(digit)
      }
      return result
    },
    []
  )

  const generateBatch = useCallback(
    (len: number, allowZero: boolean): string[] => {
      return Array.from({ length: 10 }, () => generatePin(len, allowZero))
    },
    [generatePin]
  )

  const run = useCallback(() => {
    if (length < 1 || length > 100) {
      toast.error('Length must be between 1 and 100 digits.')
      return
    }
    const newPin = generatePin(length, allowLeadingZero)
    setPin(newPin)
    setBatch(generateBatch(length, allowLeadingZero))
    setCopied(false)
  }, [length, allowLeadingZero, generatePin, generateBatch])

  const handleLengthChange = useCallback(
    (value: number[]) => {
      const newLength = value[0]
      setLength(newLength)
      settings.length = newLength
      const newPin = generatePin(newLength, allowLeadingZero)
      setPin(newPin)
      setBatch(generateBatch(newLength, allowLeadingZero))
      setCopied(false)
    },
    [allowLeadingZero, generatePin, generateBatch, settings]
  )

  const handleAllowZeroChange = useCallback(
    (checked: boolean) => {
      setAllowLeadingZero(checked)
      settings.allowLeadingZero = checked
      const newPin = generatePin(length, checked)
      setPin(newPin)
      setBatch(generateBatch(length, checked))
      setCopied(false)
    },
    [length, generatePin, generateBatch, settings]
  )

  const handleCopy = useCallback(() => {
    if (!pin) return
    copyWithFeedback(pin)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [pin])

  const handleDownload = useCallback(() => {
    if (batch.length === 0) return
    const content = batch.join('\n')
    const blob = new Blob([content], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(`pins-${length}-digit.txt`))
  }, [batch, length])

  const previewPins = useMemo(() => {
    return batch.slice(0, 5)
  }, [batch])

  const validLength = length >= 1 && length <= 100

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="PINs are generated entirely in this tab using the Web Crypto API. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="pin-length">PIN length: {length} digits</Label>
        <Slider
          id="pin-length"
          min={1}
          max={100}
          step={1}
          value={[length]}
          onValueChange={handleLengthChange}
          className="min-h-11"
          aria-label="PIN length"
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>1</span>
          <span>100</span>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Switch
          id="allow-leading-zero"
          checked={allowLeadingZero}
          onCheckedChange={handleAllowZeroChange}
        />
        <Label htmlFor="allow-leading-zero" className="cursor-pointer">Allow leading zero</Label>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto" disabled={!validLength}>
        <RefreshCw className="mr-2 h-4 w-4" />
        Generate
      </Button>

      {pin && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-lg font-mono tracking-wider">
              {pin}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleCopy}
              aria-label="Copy PIN"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Batch preview (10 total)</h3>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
                aria-label="Download PINs"
              >
                <Download className="mr-2 h-4 w-4" />
                Download all
              </Button>
            </div>
            <div className="rounded-md border p-3">
              <ul className="space-y-1">
                {previewPins.map((p, i) => (
                  <li key={i} className="font-mono text-sm">
                    {p}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                …and {batch.length - previewPins.length} more in the download.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
