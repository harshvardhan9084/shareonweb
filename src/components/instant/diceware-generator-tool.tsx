'use client'

// Diceware Generator — rolls cryptographic dice to build passphrases from a
// word list, entirely on this device using the Web Crypto API.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const WORD_LIST = [
  'abacus', 'abbey', 'abyss', 'acorn', 'adobe', 'agate', 'alder', 'alley', 'amber', 'anvil',
  'apron', 'arcade', 'aroma', 'arrow', 'aspen', 'atlas', 'auburn', 'avocado', 'awning', 'aztec',
  'bacon', 'badge', 'bagel', 'bamboo', 'banjo', 'barge', 'barn', 'basil', 'baton', 'bayou',
  'beacon', 'beetle', 'bison', 'blazer', 'blimp', 'blizzard', 'blossom', 'bobcat', 'bongo', 'boulder',
  'bramble', 'breeze', 'brick', 'bristle', 'bronze', 'buckle', 'buffalo', 'bunting', 'burrow', 'butter',
  'cactus', 'cajun', 'camel', 'candle', 'canoe', 'canyon', 'capybara', 'caribou', 'carnival', 'cascade',
  'cedar', 'chalk', 'chasm', 'cheetah', 'cherry', 'chime', 'cinema', 'citrus', 'clover', 'cobalt',
  'comet', 'conch', 'condor', 'copper', 'coral', 'corridor', 'cosmos', 'cotton', 'coyote', 'crane',
  'crimson', 'crystal', 'cub', 'curlew', 'cyclone', 'cypress', 'dahlia', 'dandelion', 'dart', 'dawn',
  'delta', 'denim', 'desert', 'diamond', 'dill', 'dingo', 'diode', 'dolphin', 'dome', 'dove',
  'dragon', 'dune', 'eagle', 'eclipse', 'ember', 'emerald', 'fable', 'falcon', 'fern', 'ferret',
  'fiddle', 'fjord', 'flamingo', 'flint', 'flute', 'foam', 'fossil', 'foxglove', 'fresco', 'frog',
  'galaxy', 'garden', 'garnet', 'gecko', 'geyser', 'ginger', 'glacier', 'goblin', 'gondola', 'granite',
  'grape', 'grove', 'gull', 'harbor', 'harvest', 'hazel', 'heather', 'heron', 'hickory', 'honey',
  'horizon', 'horseshoe', 'huckleberry', 'hummingbird', 'hurricane', 'hyacinth', 'ibex', 'iceberg', 'iguana', 'iris',
  'ironwood', 'ivory', 'ivy', 'jade', 'jaguar', 'jasper', 'jasmine', 'jay', 'jelly', 'juniper',
  'kale', 'kayak', 'kestrel', 'kingfisher', 'kiwi', 'koala', 'kumquat', 'labyrinth', 'lagoon', 'larch',
  'lark', 'lava', 'lemur', 'lichen', 'lightning', 'lilac', 'llama', 'lobster', 'lotus', 'lynx',
  'macaw', 'magnet', 'mango', 'mantis', 'maple', 'marble', 'marsh', 'meadow', 'mercury', 'mica',
  'mint', 'mirage', 'mist', 'mole', 'mongoose', 'monsoon', 'moonstone', 'moose', 'mosaic', 'moss',
  'mountain', 'mule', 'murmur', 'muskrat', 'mustang', 'myrtle', 'nacho', 'nectar', 'newt', 'nickel',
  'nightingale', 'nimbus', 'noble', 'nomad', 'notebook', 'nutmeg', 'oasis', 'ocean', 'octopus', 'olive',
  'onyx', 'opossum', 'opuntia', 'orchid', 'oriole', 'otter', 'owl', 'oxalis', 'oyster', 'paddle',
  'panda', 'papaya', 'parrot', 'patch', 'peacock', 'pebble', 'pelican', 'pepper', 'periwinkle', 'petal',
  'phoenix', 'piano', 'pigeon', 'pine', 'pixel', 'plum', 'poppy', 'porpoise', 'prairie', 'prism',
  'puffin', 'puma', 'quartz', 'quail', 'quarry', 'quasar', 'quill', 'quiver', 'rabbit', 'raccoon',
  'radish', 'rainbow', 'raven', 'reef', 'rhino', 'ribbon', 'river', 'robin', 'rocket', 'rose',
  'ruby', 'saffron', 'salamander', 'salmon', 'sapphire', 'sardine', 'savanna', 'scallop', 'scorpion', 'seabird',
  'seal', 'seaweed', 'serpent', 'shale', 'shark', 'sheep', 'shell', 'shimmer', 'shoal', 'sierra',
  'silk', 'silver', 'skylark', 'slate', 'sleet', 'sloth', 'snow', 'solar', 'sparrow', 'spruce',
  'squid', 'squirrel', 'starling', 'steppe', 'stone', 'storm', 'strawberry', 'sunflower', 'swan', 'tangerine',
  'temple', 'tern', 'thistle', 'thunder', 'tiger', 'timber', 'topaz', 'tornado', 'toucan', 'trout',
  'tulip', 'tundra', 'turquoise', 'turtle', 'umbrella', 'valley', 'violet', 'vulcan', 'walnut', 'warbler',
  'waterfall', 'wattle', 'weasel', 'whale', 'willow', 'wombat', 'wren', 'yarrow', 'zebra', 'zenith',
]

export function DicewareGeneratorTool() {
  const settings = useToolSettings('sow-diceware-generator-settings-v1', {
    words: 6,
    separator: 'space',
    addNumber: false,
  })

  const [passphrase, setPassphrase] = useState('')
  const [copied, setCopied] = useState(false)

  const separatorChar = useMemo(() => {
    switch (settings.separator) {
      case 'dash': return '-'
      case 'dot': return '.'
      default: return ' '
    }
  }, [settings.separator])

  const rollDice = useCallback(async (sides: number) => {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    return (buf[0] % sides) + 1
  }, [])

  const generatePassphrase = useCallback(async () => {
    const count = settings.words || 6
    if (count < 3 || count > 10) {
      toast.error('Word count must be between 3 and 10.')
      return
    }
    const words: string[] = []
    for (let i = 0; i < count; i++) {
      const roll = await rollDice(WORD_LIST.length)
      words.push(WORD_LIST[roll - 1])
    }
    let phrase = words.join(separatorChar)
    if (settings.addNumber) {
      const num = Math.floor(Math.random() * 1000)
      phrase += separatorChar + String(num).padStart(3, '0')
    }
    setPassphrase(phrase)
    setCopied(false)
  }, [settings.words, settings.addNumber, separatorChar, rollDice])

  const handleGenerate = useCallback(() => {
    generatePassphrase().catch(() => toast.error('Could not generate a passphrase.'))
  }, [generatePassphrase])

  const handleCopy = useCallback(() => {
    if (!passphrase) {
      toast.error('Generate a passphrase first.')
      return
    }
    copyWithFeedback(passphrase)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [passphrase])

  const handleDownload = useCallback(() => {
    if (!passphrase) {
      toast.error('Generate a passphrase first.')
      return
    }
    const lines = Array.from({ length: 10 }, () => passphrase)
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('diceware-passphrases.txt'))
  }, [passphrase])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No words or passphrases ever leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="word-count">Number of words</Label>
          <Select
            id="word-count"
            value={String(settings.words)}
            onValueChange={(v) => settings.set({ words: Number(v) })}
            className="min-h-11"
          >
            {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={String(n)}>{n} words</option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="separator">Separator</Label>
          <Select
            id="separator"
            value={settings.separator}
            onValueChange={(v) => settings.set({ separator: v })}
            className="min-h-11"
          >
            <option value="space">Space</option>
            <option value="dash">Dash (-)</option>
            <option value="dot">Dot (.)</option>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="add-number">Add random number suffix</Label>
          <p className="text-xs text-muted-foreground">Adds a 3-digit number for extra strength.</p>
        </div>
        <Switch
          id="add-number"
          checked={settings.addNumber}
          onCheckedChange={(v) => settings.set({ addNumber: v })}
        />
      </div>

      <Button onClick={handleGenerate} className="min-h-11 w-full sm:w-auto">
        <RefreshCw className="mr-2 h-4 w-4" />
        Generate passphrase
      </Button>

      {passphrase && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{passphrase}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span className="ml-1">{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            Download batch (10)
          </Button>
        </div>
      )}
    </div>
  )
}
