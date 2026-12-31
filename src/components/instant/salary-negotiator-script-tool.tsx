'use client'

// Salary Negotiator Script — builds a structured negotiation script with stages,
// timing cues, and counter-offer phrasing. All logic runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  offer: '',
  target: '',
  experience: '',
  benchmark: '',
}

const STAGES = [
  { id: 'research', label: 'Research' },
  { id: 'opening', label: 'Opening' },
  { id: 'lowball', label: 'Lowball Response' },
  { id: 'close', label: 'Close' },
] as const

type StageId = typeof STAGES[number]['id']

export function SalaryNegotiatorScriptTool() {
  const [settings, set] = useToolSettings('salary-negotiator-script', DEFAULTS)
  const [activeStage, setActiveStage] = useState<StageId>('research')

  const offer = parseFloat(settings.offer)
  const target = parseFloat(settings.target)
  const experience = parseInt(settings.experience, 10)
  const benchmark = settings.benchmark ? parseFloat(settings.benchmark) : NaN

  const delta = useMemo(() => {
    if (!isNaN(offer) && !isNaN(target)) return target - offer
    return NaN
  }, [offer, target])

  const experienceLevel = useMemo(() => {
    if (isNaN(experience)) return 'mid'
    if (experience < 2) return 'early'
    if (experience < 8) return 'mid'
    return 'senior'
  }, [experience])

  const buildScript = useCallback((stage: StageId): string => {
    const expPhrase =
      experienceLevel === 'early'
        ? 'I am early in my career but I bring strong skills and I am a fast learner.'
        : experienceLevel === 'senior'
        ? 'I have deep experience and a track record of delivering results.'
        : 'I bring solid experience and a proven ability to contribute quickly.'

    const gapPhrase =
      isNaN(delta)
        ? 'I would like to find a number that works for both of us.'
        : delta > 20000
        ? 'There is a meaningful gap between the offer and my target, and I believe my value justifies closing it.'
        : delta > 0
        ? 'I think we are close, and I would like to find a middle ground.'
        : 'I am excited about this role and I think we can reach an agreement.'

    switch (stage) {
      case 'research':
        return `Before the conversation:\n\n1. Know your number: your target is ${isNaN(target) ? 'not set' : `$${target.toLocaleString()}`}.\n2. Know the market: ${isNaN(benchmark) ? 'no benchmark provided — research typical ranges for your role and location.' : `the market benchmark you entered is $${benchmark.toLocaleString()}.`}\n3. Prepare your evidence: list 2-3 concrete achievements that show your impact.\n4. Practice your opening out loud with a timer. Keep it under 60 seconds.`

      case 'opening':
        return `Opening (first 2 minutes):\n\n"Thank you for the offer. I am genuinely excited about this role and the team. ${expPhrase} I have reviewed the full package, and I would like to discuss the base salary. My target is $${isNaN(target) ? '[your target]' : target.toLocaleString()}, and I am confident that reflects my experience and the value I will bring."\n\nThen pause and let them respond. Do not fill the silence.`

      case 'lowball':
        return `If the response is far below your target (lowball):\n\n"I appreciate that number. To be transparent, it is below what I expected based on my experience and the market. ${gapPhrase} I would like to propose $${isNaN(target) ? '[your target]' : target.toLocaleString()} as a more appropriate figure. Can we explore that?"\n\nTiming cue: wait 3-5 seconds after their response before you speak.`

      case 'close':
        return `Closing (last 3 minutes):\n\n"I think we are close. If we can settle on $${isNaN(target) ? '[your target]' : target.toLocaleString()}, I am ready to move forward. Can we make that work?"\n\nIf they ask for time: "Of course. How about we reconnect on Thursday? I am happy to keep the conversation going."\n\nIf they agree: confirm the number in writing and thank them.`
    }
  }, [delta, experienceLevel, target, benchmark])

  const run = useCallback(() => {
    if (settings.offer.trim() === '' || settings.target.trim() === '' || settings.experience.trim() === '') {
      toast.error('Enter your offer, target, and experience years first.')
      return
    }
    if (isNaN(offer) || isNaN(target)) {
      toast.error('Offer and target must be numbers.')
      return
    }
    if (offer <= 0 || target <= 0) {
      toast.error('Offer and target must be greater than zero.')
      return
    }
    if (settings.benchmark.trim() !== '' && isNaN(benchmark)) {
      toast.error('Market benchmark must be a number if provided.')
      return
    }
    setActiveStage('opening')
    toast.success('Script ready — review each stage below.')
  }, [settings, offer, target, benchmark])

  const clearAll = useCallback(() => {
    set({ offer: '', target: '', experience: '', benchmark: '' })
    setActiveStage('research')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your salary numbers and script are generated in this tab and never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="offer">Current offer ($)</Label>
          <Input
            id="offer"
            type="number"
            placeholder="75000"
            value={settings.offer}
            onChange={(e) => set({ offer: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target">Target salary ($)</Label>
          <Input
            id="target"
            type="number"
            placeholder="90000"
            value={settings.target}
            onChange={(e) => set({ target: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="experience">Experience (years)</Label>
          <Input
            id="experience"
            type="number"
            placeholder="5"
            value={settings.experience}
            onChange={(e) => set({ experience: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="benchmark">Market benchmark ($, optional)</Label>
          <Input
            id="benchmark"
            type="number"
            placeholder="85000"
            value={settings.benchmark}
            onChange={(e) => set({ benchmark: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Generate Script
        </Button>
        <TwoStepClear
          onErase={clearAll}
          question="Clear all salary inputs and reset the script?"
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {STAGES.map((stage) => (
            <Button
              key={stage.id}
              variant={activeStage === stage.id ? 'default' : 'outline'}
              size="sm"
              className="min-h-11"
              onClick={() => setActiveStage(stage.id)}
            >
              {stage.label}
            </Button>
          ))}
        </div>

        <div className="rounded-md border bg-background p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">{STAGES.find((s) => s.id === activeStage)?.label}</h3>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(buildScript(activeStage))}
            >
              Copy stage
            </Button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-muted-foreground">
            {buildScript(activeStage)}
          </pre>
        </div>
      </div>
    </div>
  )
}