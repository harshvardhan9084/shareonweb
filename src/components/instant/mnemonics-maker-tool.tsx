'use client'

// Mnemonic Maker — turns a list of items into a memorable acronym or sentence hook.
// Everything runs in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'acronym' }

const WORD_BANK = [
  'apple', 'brave', 'clever', 'daring', 'eager', 'friendly', 'gentle', 'happy', 'kind', 'lively',
  'mighty', 'noble', 'open', 'patient', 'quick', 'ready', 'strong', 'true', 'united', 'vivid',
  'wise', 'young', 'zealous', 'bright', 'calm', 'dear', 'earnest', 'fair', 'good', 'honest',
  'just', 'keen', 'loyal', 'merry', 'neat', 'proud', 'quiet', 'rich', 'sweet', 'tender',
  'useful', 'warm', 'bold', 'charming', 'devoted', 'excellent', 'fancy', 'grand', 'hearty'
]

export function MnemonicsMakerTool() {
  const [items, setItems] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('mnemonics-maker', DEFAULTS)

  const itemList = useMemo(() => {
    return items.split('\n').map((s) => s.trim()).filter(Boolean)
  }, [items])

  const makeAcronym = useCallback(() => {
    if (itemList.length === 0) {
      toast.error('Add at least one item first.')
      return ''
    }
    return itemList.map((item) => item[0]?.toUpperCase() ?? '').join('')
  }, [itemList])

  const makeSentence = useCallback(() => {
    if (itemList.length === 0) {
      toast.error('Add at least one item first.')
      return ''
    }
    const shuffled = [...WORD_BANK].sort(() => Math.random() - 0.5)
    const words: string[] = []
    for (let i = 0; i < itemList.length; i++) {
      const firstLetter = itemList[i][0]?.toLowerCase() ?? ''
      if (!firstLetter) {
        words.push('?')
        continue
      }
      const match = shuffled.find((w) => w[0] === firstLetter)
      words.push(match ?? firstLetter)
    }
    const sentence = words.join(' ') + '.'
    return sentence.charAt(0).toUpperCase() + sentence.slice(1)
  }, [itemList])

  const run = useCallback(() => {
    const output = settings.style === 'sentence' ? makeSentence() : makeAcronym()
    setResult(output)
  }, [settings.style, makeSentence, makeAcronym])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your list stays in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="items">Items to remember (one per line)</Label>
        <Textarea
          id="items"
          value={items}
          onChange={(e) => setItems(e.target.value)}
          placeholder={"Planets\nColors\nSteps"}
          className="min-h-32"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="style-select">Style</Label>
        <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
          <SelectTrigger id="style-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="acronym">Acronym</SelectItem>
            <SelectItem value="sentence">Sentence hook</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate mnemonic</Button>
      {result && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
        </div>
      )}
    </div>
  )
}
