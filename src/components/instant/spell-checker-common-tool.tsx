'use client'

// Common Typo Finder — checks text against a built-in list of frequent English
// misspellings and flags repeated adjacent words. All processing happens in
// this tab; nothing is transmitted anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const COMMON_TYPOS: Record<string, string> = {
  teh: 'the',
  recieve: 'receive',
  seperate: 'separate',
  definately: 'definitely',
  occured: 'occurred',
  untill: 'until',
  wierd: 'weird',
  acheive: 'achieve',
  beleive: 'believe',
  calender: 'calendar',
  comming: 'coming',
  enviroment: 'environment',
  excercise: 'exercise',
  freind: 'friend',
  goverment: 'government',
  immediatly: 'immediately',
  neccessary: 'necessary',
  occassion: 'occasion',
  persistant: 'persistent',
  posession: 'possession',
  priviledge: 'privilege',
  publically: 'publicly',
  recomend: 'recommend',
  refered: 'referred',
  suprise: 'surprise',
  tommorow: 'tomorrow',
  writting: 'writing',
  adress: 'address',
  alot: 'a lot',
  begining: 'beginning',
  buisness: 'business',
  cemetary: 'cemetery',
  colledge: 'college',
  concious: 'conscious',
  dicide: 'decide',
  dissapear: 'disappear',
  embarass: 'embarrass',
  familar: 'familiar',
  foriegn: 'foreign',
  garantee: 'guarantee',
  harrass: 'harass',
  independant: 'independent',
  inteligent: 'intelligent',
  knive: 'knife',
  libary: 'library',
  maintence: 'maintenance',
  neccessarily: 'necessarily',
  occuring: 'occurring',
  paralell: 'parallel',
  peice: 'piece',
  possable: 'possible',
  prefered: 'preferred',
  probaly: 'probably',
  relevent: 'relevant',
  rember: 'remember',
  responce: 'response',
  ruff: 'rough',
  sence: 'sense',
  shcool: 'school',
  similiar: 'similar',
  specificaly: 'specifically',
  sucess: 'success',
  thier: 'their',
  truely: 'truly',
  unfortunatly: 'unfortunately',
  useing: 'using',
  wich: 'which',
  writen: 'written',
  agian: 'again',
  allways: 'always',
  appearence: 'appearance',
  arive: 'arrive',
  atempt: 'attempt',
  baisc: 'basic',
  becuase: 'because',
  betwen: 'between',
  chnage: 'change',
  claimes: 'claims',
  comitee: 'committee',
  compleatly: 'completely',
  concider: 'consider',
  consistant: 'consistent',
  controll: 'control',
  coudl: 'could',
  daugther: 'daughter',
  decied: 'decided',
  deliever: 'deliver',
  depand: 'depend',
  diffrent: 'different',
  dificult: 'difficult',
  doens: 'doesn',
  eiter: 'either',
  enought: 'enough',
  equel: 'equal',
  especaily: 'especially',
  exmaple: 'example',
  expalin: 'explain',
  frist: 'first',
  gaurd: 'guard',
  gril: 'grill',
  happend: 'happened',
  hge: 'huge',
  holliday: 'holiday',
  hte: 'the',
  htere: 'there',
  htis: 'this',
  iam: 'I am',
  idia: 'idea',
  immediatley: 'immediately',
  interupt: 'interrupt',
  intrest: 'interest',
  jelous: 'jealous',
  jstu: 'just',
  kown: 'know',
  langauge: 'language',
  lern: 'learn',
  liason: 'liaison',
  litte: 'little',
  mannage: 'manage',
  meassure: 'measure',
  mesage: 'message',
  nerver: 'never',
  noone: 'no one',
  nothign: 'nothing',
  nubmer: 'number',
  ocasion: 'occasion',
  offical: 'official',
  opion: 'opinion',
  orgin: 'origin',
  palce: 'place',
  peolpe: 'people',
  plaese: 'please',
  posotive: 'positive',
  practicle: 'practical',
  prersident: 'president',
  probelm: 'problem',
  proffesional: 'professional',
  promiss: 'promise',
  publich: 'publish',
  qeustion: 'question',
  realy: 'really',
  recoginze: 'recognize',
  remeber: 'remember',
  responsibilty: 'responsibility',
  resteraunt: 'restaurant',
  rythym: 'rhythm',
  sciense: 'science',
  shoudl: 'should',
  smae: 'same',
  somthing: 'something',
  speach: 'speech',
  speling: 'spelling',
  stnad: 'stand',
  straing: 'strange',
  sucessful: 'successful',
  superviser: 'supervisor',
  tkae: 'take',
  todya: 'today',
  trafic: 'traffic',
  tryed: 'tried',
  veyr: 'very',
  wating: 'waiting',
  whcih: 'which',
  widht: 'width',
  withing: 'within',
  wroking: 'working',
  yuo: 'you',
}

interface Finding {
  line: number
  word: string
  suggestion?: string
  type: 'typo' | 'repeat'
}

export function SpellCheckerCommonTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('spell-checker-common', {
    checkRepeats: true,
    checkTypos: true,
  })

  const findings = useMemo<Finding[]>(() => {
    if (!text.trim()) return []
    const lines = text.split(/\r?\n/)
    const out: Finding[] = []

    lines.forEach((line, i) => {
      const words = line.match(/[A-Za-z']+/g) || []
      let prev = ''
      for (const raw of words) {
        const lower = raw.toLowerCase()
        if (settings.checkTypos && COMMON_TYPOS[lower]) {
          out.push({ line: i + 1, word: raw, suggestion: COMMON_TYPOS[lower], type: 'typo' })
        }
        if (settings.checkRepeats && prev === lower && lower.length > 1) {
          out.push({ line: i + 1, word: raw, type: 'repeat' })
        }
        prev = lower
      }
    })

    return out
  }, [text, settings.checkRepeats, settings.checkTypos])

  const report = useMemo(() => {
    if (findings.length === 0) return ''
    const header = 'Common Typo Finder Report'
    const body = findings
      .map((f) => {
        const line = `Line ${f.line}`
        if (f.type === 'typo' && f.suggestion) {
          return `${line}: "${f.word}" — did you mean "${f.suggestion}"?`
        }
        if (f.type === 'typo') return `${line}: "${f.word}" — possible misspelling.`
        return `${line}: repeated word "${f.word}".`
      })
      .join('\n')
    return `${header}\n${'='.repeat(header.length)}\n${body}`
  }, [findings])

  const handleDownload = useCallback(() => {
    if (!report) {
      toast.error('No findings to download yet.')
      return
    }
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('typo-report.txt'))
  }, [report])

  const clearAll = useCallback(() => {
    setText('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="typo-source">Your text</Label>
        <Textarea
          id="typo-source"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text here…"
          className="min-h-40"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm min-h-11">
          <input
            type="checkbox"
            checked={settings.checkTypos}
            onChange={(e) => setSettings({ checkTypos: e.target.checked })}
            className="h-4 w-4"
          />
          Common typos
        </label>
        <label className="flex items-center gap-2 text-sm min-h-11">
          <input
            type="checkbox"
            checked={settings.checkRepeats}
            onChange={(e) => setSettings({ checkRepeats: e.target.checked })}
            className="h-4 w-4"
          />
          Repeated words
        </label>
        <div className="flex-1" />
        <Button variant="outline" onClick={clearAll} className="min-h-11">Clear</Button>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="text-sm px-3 py-1">
          {findings.length} {findings.length === 1 ? 'finding' : 'findings'}
        </Badge>
        <div className="flex-1" />
        <Button
          variant="outline"
          onClick={() => copyWithFeedback(report)}
          disabled={!report}
          className="min-h-11"
        >
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} disabled={!report} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
      {findings.length > 0 && (
        <div className="rounded-md border bg-background p-3 space-y-2 max-h-80 overflow-y-auto">
          {findings.map((f, idx) => (
            <div key={idx} className="text-sm flex items-start gap-2">
              <span className="text-muted-foreground shrink-0">L{f.line}</span>
              {f.type === 'typo' ? (
                <span>
                  <span className="font-medium">"{f.word}"</span>{' '}
                  {f.suggestion ? (
                    <>
                      → <span className="text-green-600 dark:text-green-400">"{f.suggestion}"</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">possible misspelling</span>
                  )}
                </span>
              ) : (
                <span>
                  <span className="font-medium">"{f.word}"</span>{' '}
                  <span className="text-muted-foreground">repeated</span>
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      {text.trim() && findings.length === 0 && (
        <p className="text-sm text-muted-foreground">No common typos or repeated words found.</p>
      )}
    </div>
  )
}
