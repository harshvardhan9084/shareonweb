'use client'

// Passphrase Generator — creates memorable multi-word passphrases with entropy
// readout. All word lists and randomness are local; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const WORDS = [
  'apple', 'breeze', 'canyon', 'dolphin', 'ember', 'falcon', 'glacier', 'harbor',
  'iris', 'jasmine', 'kettle', 'lagoon', 'meadow', 'nectar', 'orbit', 'pixel',
  'quartz', 'ripple', 'summit', 'tundra', 'umbra', 'velvet', 'willow', 'xenon',
  'yonder', 'zephyr', 'acorn', 'blossom', 'cedar', 'dune', 'eclipse', 'fern',
  'grove', 'horizon', 'ivory', 'juniper', 'kelp', 'lichen', 'moss', 'nova',
  'oasis', 'pebble', 'quill', 'raven', 'sierra', 'thistle', 'uplands', 'violet',
  'wander', 'yarrow', 'beacon', 'cinder', 'drift', 'echo', 'fable', 'glimmer',
  'heather', 'inlet', 'jewel', 'kestrel', 'lumen', 'mirage', 'nimbus', 'onyx',
  'prism', 'quiver', 'reed', 'sage', 'talisman', 'umbell', 'vale', 'whisper',
  'xyloid', 'yield', 'zinnia', 'aster', 'boulder', 'comet', 'dusk', 'emberly',
  'foxtail', 'granite', 'hazel', 'icicle', 'jade', 'kite', 'larkspur', 'marlin',
  'nightjar', 'olive', 'pampas', 'quokka', 'ravenna', 'saffron', 'thyme', 'umber',
  'vireo', 'wren', 'xeriscape', 'yucca', 'zest', 'amber', 'brook', 'coral',
  'dawn', 'elm', 'flint', 'gale', 'hollow', 'inkwell', 'juniper', 'kale',
  'linden', 'murmur', 'nocturne', 'orchid', 'pine', 'quarry', 'rushes', 'snow',
  'tide', 'ursa', 'vista', 'winter', 'xenolith', 'young', 'zenith'
]

const SEPARATORS = [
  { label: 'Dash', value: '-' },
  { label: 'Dot', value: '.' },
  { label: 'Space', value: ' ' },
  { label: 'Underscore', value: '_' },
]

function generatePassphrase(wordCount: number, separator: string, addNumber: boolean, titleCase: boolean): string {
  const picked: string[] = []
  for (let i = 0; i < wordCount; i++) {
    const idx = Math.floor(Math.random() * WORDS.length)
    let word = WORDS[idx]
    if (titleCase) {
      word = word.charAt(0).toUpperCase() + word.slice(1)
    }
    picked.push(word)
  }
  let phrase = picked.join(separator)
  if (addNumber) {
    phrase += Math.floor(Math.random() * 100)
  }
  return phrase
}

function estimateEntropy(wordCount: number, addNumber: boolean): number {
  const wordEntropy = Math.log2(WORDS.length) * wordCount
  const numberEntropy = addNumber ? Math.log2(100) : 0
  return Math.round(wordEntropy + numberEntropy)
}

export function PassphraseGeneratorTool() {
  const settings = useToolSettings('passphrase-generator-settings-v1', {
    wordCount: 4,
    separator: '-',
    addNumber: false,
    titleCase: false,
  })

  const [passphrase, setPassphrase] = useState(() =>
    generatePassphrase(settings.wordCount, settings.separator, settings.addNumber, settings.titleCase)
  )
  const [copied, setCopied] = useState(false)

  const regenerate = useCallback(() => {
    const next = generatePassphrase(settings.wordCount, settings.separator, settings.addNumber, settings.titleCase)
    setPassphrase(next)
  }, [settings.wordCount, settings.separator, settings.addNumber, settings.titleCase])

  const handleCopy = useCallback(() => {
    copyWithFeedback(passphrase)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [passphrase])

  const handleDownload = useCallback(() => {
    const filename = safeFilename('passphrase.txt')
    downloadBlob(new Blob([passphrase], { type: 'text/plain' }), filename)
    toast.success('Passphrase downloaded.')
  }, [passphrase])

  const entropy = estimateEntropy(settings.wordCount, settings.addNumber)

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Words and randomness are generated locally — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="word-count">Word count: {settings.wordCount}</Label>
        <Slider
          id="word-count"
          min={3}
          max={8}
          step={1}
          value={[settings.wordCount]}
          onValueChange={(value) => settings.set({ wordCount: value[0] })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="separator">Separator</Label>
        <Select
          value={settings.separator}
          onValueChange={(value) => settings.set({ separator: value })}
        >
          <SelectTrigger id="separator" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Pick a separator" />
          </SelectTrigger>
          <SelectContent>
            {SEPARATORS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="add-number" className="cursor-pointer">Add a number</Label>
          <Switch
            id="add-number"
            checked={settings.addNumber}
            onCheckedChange={(checked) => settings.set({ addNumber: checked })}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="title-case" className="cursor-pointer">Title case</Label>
          <Switch
            id="title-case"
            checked={settings.titleCase}
            onCheckedChange={(checked) => settings.set({ titleCase: checked })}
          />
        </div>
      </div>

      <div className="rounded-md border bg-background p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="break-all font-mono text-lg leading-relaxed">{passphrase}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Estimated entropy: <span className="font-medium text-foreground">{entropy} bits</span>
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={regenerate} aria-label="Regenerate passphrase">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={handleCopy} aria-label="Copy passphrase">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={handleDownload} aria-label="Download passphrase">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
