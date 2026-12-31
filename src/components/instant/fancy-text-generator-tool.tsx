'use client'

// Fancy Text Generator — converts plain text into bold, italic, script,
// and fullwidth Unicode styles. All transformations happen on-device via
// simple character mapping tables, so nothing leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'bold' }

const STYLE_MAPS = {
  bold: {
    from: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    to: '𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵'
  },
  italic: {
    from: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    to: '𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧'
  },
  script: {
    from: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    to: '𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵𝒶𝒷𝒸𝒹𝒺𝒻𝒼𝒽𝒾𝒿𝓀𝓁𝓂𝓃𝓄𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏'
  },
  fullwidth: {
    from: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    to: 'ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ０１２３４５６７８９'
  }
}

function transformText(text: string, style: keyof typeof STYLE_MAPS): string {
  const map = STYLE_MAPS[style]
  return text
    .split('')
    .map((ch) => {
      const idx = map.from.indexOf(ch)
      return idx >= 0 ? map.to[idx] : ch
    })
    .join('')
}

export function FancyTextGeneratorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('fancy-text-generator', DEFAULTS)

  const result = useMemo(() => transformText(text, settings.style as keyof typeof STYLE_MAPS), [text, settings.style])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Type something first to generate a style.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleClear = useCallback(() => {
    setText('')
    set({ style: 'bold' })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is transformed in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="fancy-input">Your text</Label>
        <Input
          id="fancy-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type something…"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="fancy-style">Style</Label>
        <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
          <SelectTrigger id="fancy-style" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Choose a style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bold">Bold</SelectItem>
            <SelectItem value="italic">Italic</SelectItem>
            <SelectItem value="script">Script</SelectItem>
            <SelectItem value="fullwidth">Fullwidth</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
          Copy result
        </Button>
        <TwoStepClear
          question="Clear the text and reset style?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>

      {result && (
        <div className="rounded-md border bg-background p-3">
          <p className="break-all text-sm">{result}</p>
        </div>
      )}
    </div>
  )
}
