'use client'

// Lorem Ipsum Generator — generates classic placeholder text (paragraphs, words,
// or lists) entirely on-device using plain browser APIs. No network requests.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  type: 'paragraphs',
  amount: 3,
  classicOpener: true,
}

const WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'eu', 'fugiat', 'nulla', 'pariatur', 'excepteur',
  'sint', 'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui',
  'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum',
]

function pickWord(): string {
  return WORDS[Math.floor(Math.random() * WORDS.length)]
}

function sentence(): string {
  const len = 8 + Math.floor(Math.random() * 8) // 8-15 words
  const words = Array.from({ length: len }, () => pickWord())
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1)
  return words.join(' ') + '.'
}

function paragraph(): string {
  const sentences = 3 + Math.floor(Math.random() * 4) // 3-6 sentences
  return Array.from({ length: sentences }, () => sentence()).join(' ')
}

function generateText(type: string, amount: number, classicOpener: boolean): string {
  if (type === 'words') {
    const count = Math.min(amount, 100)
    const words = Array.from({ length: count }, () => pickWord())
    if (classicOpener && words.length > 0) {
      words[0] = 'Lorem'
      if (words.length > 1) words[1] = 'ipsum'
    }
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1)
    return words.join(' ') + '.'
  }

  if (type === 'list') {
    const count = Math.min(amount, 20)
    const items = Array.from({ length: count }, () => `• ${sentence()}`)
    if (classicOpener && items.length > 0) {
      items[0] = '• Lorem ipsum dolor sit amet, consectetur adipiscing elit.'
    }
    return items.join('\n')
  }

  // paragraphs
  const count = Math.min(amount, 20)
  const paras = Array.from({ length: count }, () => paragraph())
  if (classicOpener && paras.length > 0) {
    paras[0] = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. ' + paras[0]
  }
  return paras.join('\n\n')
}

export function LoremGeneratorTool() {
  const [settings, set] = useToolSettings('lorem-generator', DEFAULTS)
  const [result, setResult] = useState('')

  const handleGenerate = useCallback(() => {
    const out = generateText(settings.type, settings.amount, settings.classicOpener)
    if (!out.trim()) {
      toast.error('Could not generate text — try again.')
      return
    }
    setResult(out)
    toast.success('Placeholder text generated.')
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Generate something first.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'lorem-ipsum.txt')
  }, [result])

  const outputLabel = useMemo(() => {
    if (!result) return ''
    if (settings.type === 'words') return `${result.split(/\s+/).length} words`
    if (settings.type === 'list') return `${result.split('\n').filter(Boolean).length} bullets`
    return `${result.split('\n\n').length} paragraphs`
  }, [result, settings.type])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All text is generated locally in this tab — nothing is sent anywhere." />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="type-select">Output type</Label>
          <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
            <SelectTrigger id="type-select" className="w-full min-h-11">
              <span>{settings.type === 'paragraphs' ? 'Paragraphs' : settings.type === 'words' ? 'Words' : 'List'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="paragraphs">Paragraphs</SelectItem>
              <SelectItem value="words">Words</SelectItem>
              <SelectItem value="list">List</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="amount-slider">Amount</Label>
            <span className="text-sm text-muted-foreground">
              {settings.amount} {settings.type === 'paragraphs' ? 'paragraphs' : settings.type === 'words' ? 'words' : 'bullets'}
            </span>
          </div>
          <Slider
            id="amount-slider"
            min={1}
            max={settings.type === 'words' ? 100 : 20}
            step={1}
            value={[settings.amount]}
            onValueChange={(v) => set({ amount: v[0] })}
            className="min-h-11"
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="classic-toggle">Classic opener</Label>
            <p className="text-xs text-muted-foreground">Start with “Lorem ipsum dolor sit amet…”</p>
          </div>
          <Switch
            id="classic-toggle"
            checked={settings.classicOpener}
            onCheckedChange={(v) => set({ classicOpener: v })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleGenerate} className="min-h-11 flex-1">
          Generate
        </Button>
        <TwoStepClear
          question="Clear generated text?"
          onErase={() => setResult('')}
        />
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{outputLabel}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                Download .txt
              </Button>
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto rounded-md border bg-background p-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{result}</p>
          </div>
        </div>
      )}
    </div>
  )
}