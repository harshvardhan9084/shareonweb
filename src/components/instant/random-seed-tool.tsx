'use client'

// Random Seed Generator — creates cryptographically strong random seeds in hex
// or base64 format using the browser's crypto.getRandomValues API. Everything
// runs on-device; no data leaves this tab.

import { useCallback, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function RandomSeedTool() {
  const settings = useToolSettings('sow-random-seed-settings-v1', {
    format: 'hex',
    bytes: 32,
  })

  const [seed, setSeed] = useState('')

  const generateSeed = useCallback(() => {
    try {
      const bytes = new Uint8Array(settings.bytes)
      crypto.getRandomValues(bytes)
      const out = settings.format === 'hex'
        ? Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
        : btoa(String.fromCharCode(...bytes))
      setSeed(out)
    } catch {
      toast.error('Could not generate a secure seed.')
    }
  }, [settings.format, settings.bytes])

  const handleDownload = useCallback(() => {
    if (!seed) {
      toast.error('Generate a seed first.')
      return
    }
    const ext = settings.format === 'hex' ? 'hex' : 'b64'
    const blob = new Blob([seed], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(`random-seed-${ext}.txt`))
  }, [seed, settings.format])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="seed-format">Format</Label>
        <Select
          value={settings.format}
          onValueChange={(v) => settings.update({ format: v })}
        >
          <SelectTrigger id="seed-format" className="min-h-11">
            <SelectValue placeholder="Select format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hex">Hex</SelectItem>
            <SelectItem value="base64">Base64</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="seed-bytes">Length (bytes)</Label>
          <span className="text-sm text-muted-foreground">{settings.bytes}</span>
        </div>
        <Slider
          id="seed-bytes"
          min={16}
          max={256}
          step={8}
          value={[settings.bytes]}
          onValueChange={([v]) => settings.update({ bytes: v })}
          className="py-2"
        />
      </div>

      <Button onClick={generateSeed} className="min-h-11 w-full sm:w-auto">
        <RefreshCw className="mr-2 h-4 w-4" />
        Generate Seed
      </Button>

      {seed && (
        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <code className="min-h-11 flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {seed}
            </code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(seed)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setSeed('')
                toast.info('Seed cleared.')
              }}
            >
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
