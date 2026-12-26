'use client'

// Mnemonic Maker — builds acronyms and memory hooks from a list of items.
// Runs entirely client-side: no network, no server, just plain text processing.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Lightbulb } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Style = 'acronym' | 'sentence' | 'hybrid'

export function MnemonicsMakerTool() {
  const [text, setText] = useState('')
  const [style, setStyle] = useState<Style>('acronym')
  const [doubleLetters, setDoubleLetters] = useState(false)
  const settings = useToolSettings('sow-mnemonics-maker-settings-v1', {
    style: 'acronym' as Style,
    doubleLetters: false,
  })

  const items = useMemo(() => {
    return text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
  }, [text])

  const result = useMemo(() => {
    if (items.length === 0) return ''
    if (style === 'acronym') {
      return items.map((item) => item[0].toUpperCase()).join('')
    }
    if (style === 'sentence') {
      return items
        .map((item) => {
          const first = item[0]
          if (doubleLetters && item.length > 1 && item[1].toLowerCase() === first.toLowerCase()) {
            return item.slice(0, 2).toUpperCase()
          }
          return first.toUpperCase()
        })
        .join('. ')
        + '.'
    }
    // hybrid: acronym for the first word, then sentence-style rest
    const letters = items.map((item) => item[0].toUpperCase())
    const sentence = items
      .slice(1)
      .map((item) => {
        const first = item[0]
        if (doubleLetters && item.length > 1 && item[1].toLowerCase() === first.toLowerCase()) {
          return item.slice(0, 2).toUpperCase()
        }
        return first.toUpperCase()
      })
      .join('. ')
    return letters[0] + (sentence ? ' — ' + sentence + '.' : '')
  }, [items, style, doubleLetters])

  const run = useCallback(() => {
    if (items.length < 2) {
      toast.error('Enter at least two items, one per line.')
      return
    }
    setStyle(style)
    setDoubleLetters(doubleLetters)
    settings.style = style
    settings.doubleLetters = doubleLetters
    toast.success('Mnemonic generated!')
  }, [items.length, style, doubleLetters, settings])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('mnemonic.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your list and mnemonic stay in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="mnemonics-input">Your list (one item per line)</Label>
        <Textarea
          id="mnemonics-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g.\nMilk\nEggs\nBread"
          className="min-h-32"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="mnemonics-style">Style</Label>
          <Select value={style} onValueChange={(v) => setStyle(v as Style)}>
            <SelectTrigger id="mnemonics-style" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="acronym">Acronym (letters only)</SelectItem>
              <SelectItem value="sentence">Sentence (letters with periods)</SelectItem>
              <SelectItem value="hybrid">Hybrid (first letter + sentence)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end space-x-2">
          <Checkbox
            id="mnemonics-double"
            checked={doubleLetters}
            onCheckedChange={(v) => setDoubleLetters(v === true)}
          />
          <Label htmlFor="mnemonics-double" className="cursor-pointer">Double letters (e.g. &quot;AA&quot;)</Label>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <Lightbulb className="mr-2 h-4 w-4" />
        Generate
      </Button>
      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
