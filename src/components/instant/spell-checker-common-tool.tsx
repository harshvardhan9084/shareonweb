'use client'

// Common Typo Finder — flags frequent English typos and repeated words
// using a built-in list. Everything runs on this device in your browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const TYPOS: Record<string, string> = {
  recieve: 'receive',
  seperate: 'separate',
  definately: 'definitely',
  occured: 'occurred',
  ocurred: 'occurred',
  untill: 'until',
  writting: 'writing',
  wich: 'which',
  teh: 'the',
  adress: 'address',
  allright: 'alright',
  alot: 'a lot',
  becuase: 'because',
  begining: 'beginning',
  beleive: 'believe',
  calender: 'calendar',
  cant: "can't",
  cemetary: 'cemetery',
  comming: 'coming',
  completly: 'completely',
  concensus: 'consensus',
  concious: 'conscious',
  disappear: 'disappear',
  dissapoint: 'disappoint',
  embarass: 'embarrass',
  enviroment: 'environment',
  exicting: 'exciting',
  familar: 'familiar',
  finaly: 'finally',
  foriegn: 'foreign',
  forsee: 'foresee',
  freind: 'friend',
  goverment: 'government',
  grammer: 'grammar',
  happend: 'happened',
  harrass: 'harass',
  imediately: 'immediately',
  independant: 'independent',
  intresting: 'interesting',
  judgement: 'judgment',
  knowlege: 'knowledge',
  liason: 'liaison',
  libary: 'library',
  maintence: 'maintenance',
  millenium: 'millennium',
  mispell: 'misspell',
  neccessary: 'necessary',
  occassion: 'occasion',
  occurence: 'occurrence',
  oppurtunity: 'opportunity',
  paralell: 'parallel',
  peice: 'piece',
  persistant: 'persistent',
  posession: 'possession',
  prefered: 'preferred',
  priviledge: 'privilege',
  publically: 'publicly',
  quanitity: 'quantity',
  receit: 'receipt',
  recomended: 'recommended',
  refered: 'referred',
  relevent: 'relevant',
  religous: 'religious',
  rember: 'remember',
  resevoir: 'reservoir',
  rumour: 'rumor',
  sacrafice: 'sacrifice',
  seige: 'siege',
  similiar: 'similar',
  specifc: 'specific',
  succesful: 'successful',
  suprise: 'surprise',
  thier: 'their',
  threshhold: 'threshold',
  tommorow: 'tomorrow',
  truely: 'truly',
  unforseen: 'unforeseen',
  unfortunatly: 'unfortunately',
  useing: 'using',
  vaccum: 'vacuum',
  vegatable: 'vegetable',
  wierd: 'weird',
  wroten: 'written',
  yeild: 'yield',
}

const DEFAULTS = { checkRepeats: true }

interface Match {
  index: number
  length: number
  original: string
  suggestion: string
  type: 'typo' | 'repeat'
}

export function SpellCheckerCommonTool() {
  const [text, setText] = useState('')
  const [matches, setMatches] = useState<Match[]>([])
  const [settings, set] = useToolSettings('spell-checker-common', DEFAULTS)

  const scan = useCallback((value: string) => {
    const found: Match[] = []
    const lower = value.toLowerCase()
    const words = lower.match(/[a-z']+/g) || []
    let offset = 0

    for (let i = 0; i < words.length; i++) {
      const word = words[i]
      const idx = lower.indexOf(word, offset)
      if (idx === -1) continue
      offset = idx + word.length

      if (TYPOS[word]) {
        found.push({ index: idx, length: word.length, original: word, suggestion: TYPOS[word], type: 'typo' })
      }

      if (settings.checkRepeats && i > 0 && word === words[i - 1] && word.length > 1) {
        found.push({ index: idx, length: word.length, original: word, suggestion: word, type: 'repeat' })
      }
    }
    setMatches(found)
  }, [settings.checkRepeats])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setText(value)
    scan(value)
  }, [scan])

  const clear = useCallback(() => {
    setText('')
    setMatches([])
  }, [])

  const corrected = useMemo(() => {
    if (!text || !matches.length) return text
    let result = text
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i]
      result = result.slice(0, m.index) + m.suggestion + result.slice(m.index + m.length)
    }
    return result
  }, [text, matches])

  const copyCorrected = useCallback(async () => {
    if (!corrected) {
      toast.error('Nothing to copy yet.')
      return
    }
    const ok = await copyWithFeedback(corrected)
    if (!ok) toast.error('Copy failed.')
  }, [corrected])

  const download = useCallback(() => {
    if (!corrected) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([corrected], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'corrected-text.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [corrected])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is scanned in this tab using plain JavaScript. Nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="typo-input">Your text</Label>
        <Textarea
          id="typo-input"
          value={text}
          onChange={handleChange}
          placeholder="Paste or type your text here…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.checkRepeats}
            onChange={(e) => set({ checkRepeats: e.target.checked })}
            className="h-5 w-5"
          />
          Check repeated words
        </label>
        <TwoStepClear
          question="Clear all text?"
          onErase={clear}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={copyCorrected} className="min-h-11" disabled={!matches.length}>
          Copy corrected
        </Button>
        <Button onClick={download} variant="outline" className="min-h-11" disabled={!matches.length}>
          Download
        </Button>
      </div>
      {matches.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">
            {matches.length} {matches.length === 1 ? 'issue' : 'issues'} found
          </h3>
          <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border border-border p-3">
            {matches.map((m, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="secondary">{m.type === 'typo' ? 'typo' : 'repeat'}</Badge>
                <span className="line-through text-muted-foreground">{m.original}</span>
                <span aria-hidden="true">→</span>
                <span className="font-medium">{m.suggestion}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {!matches.length && text && (
        <p className="text-sm text-muted-foreground">No common typos or repeated words found.</p>
      )}
    </div>
  )
}