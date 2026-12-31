'use client'

// Passphrase Generator — creates memorable multi-word passphrases from a built-in
// word list using crypto.getRandomValues for real randomness, with a live entropy
// readout. Everything runs on this device; nothing is ever uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { words: 5, separator: 'hyphen', digit: false }

const WORDS = [
  'acorn','beacon','cactus','dolphin','ember','falcon','garden','harbor',
  'island','jasmine','kettle','lantern','meadow','nectar','orchid','paddle',
  'quartz','river','sunset','tiger','umbrella','voyage','willow','yonder',
  'zephyr','amber','birch','coral','dawn','echo','fjord','glacier',
  'harvest','ivory','juniper','kelp','lagoon','mosaic','nova','oasis',
  'pebble','quiver','raven','saffron','tundra','uplift','valley','whisper',
  'yield','zenith','aster','boulder','cinder','drift','elixir','fathom',
  'grove','hollow','inlet','jigsaw','kaleidoscope','lichen','murmur','nimbus',
  'opal','prow','quill','ripple','sable','tide','understory','verdant',
  'wander','xenon','yucca','zigzag'
]

const SEPARATORS: Record<string, string> = {
  hyphen: '-',
  dot: '.',
  space: ' '
}

function pickWord(): string {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return WORDS[buf[0] % WORDS.length]
}

function randomDigit(): string {
  const buf = new Uint8Array(1)
  crypto.getRandomValues(buf)
  return String(buf[0] % 10)
}

function estimateEntropy(words: number, digit: boolean): number {
  const wordEntropy = words * Math.log2(WORDS.length)
  const digitEntropy = digit ? Math.log2(10) : 0
  return Math.round((wordEntropy + digitEntropy) * 10) / 10
}

export function PassphraseGeneratorTool() {
  const [settings, set] = useToolSettings('passphrase-generator', DEFAULTS)
  const [result, setResult] = useState('')

  const generate = useCallback(() => {
    const sep = SEPARATORS[settings.separator]
    const words = Array.from({ length: settings.words }, () => pickWord())
    let phrase = words.join(sep)
    if (settings.digit) phrase += sep + randomDigit()
    setResult(phrase)
    const entropy = estimateEntropy(settings.words, settings.digit)
    toast.success(`Generated — ~${entropy} bits of entropy`)
  }, [settings.words, settings.separator, settings.digit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using crypto.getRandomValues. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="word-count">Number of words</Label>
          <Select value={String(settings.words)} onValueChange={(v) => set({ words: Number(v) })}>
            <SelectTrigger id="word-count" className="min-h-11 w-full">
              <SelectValue placeholder="Words" />
            </SelectTrigger>
            <SelectContent>
              {[3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20].map((n) => (
                <SelectItem key={n} value={String(n)}>{n} words</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="separator">Separator</Label>
          <Select value={settings.separator} onValueChange={(v) => set({ separator: v })}>
            <SelectTrigger id="separator" className="min-h-11 w-full">
              <SelectValue placeholder="Separator" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hyphen">Hyphen (-)</SelectItem>
              <SelectItem value="dot">Dot (.)</SelectItem>
              <SelectItem value="space">Space ( )</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-4">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={settings.digit}
          onChange={(e) => set({ digit: e.target.checked })}
        />
        <span className="text-sm">Add a random digit at the end</span>
      </label>

      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate passphrase</Button>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm">
              {result}
            </code>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Estimated entropy: ~{estimateEntropy(settings.words, settings.digit)} bits
          </p>
        </div>
      )}
    </div>
  )
}
