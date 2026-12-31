'use client'

// Resume Bullet Tuner — rewrites resume bullets into action-verb + metric
// structure. Runs entirely on-device with plain string processing.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { metrics: '1' }

const ACTION_VERBS = [
  'Drove', 'Led', 'Built', 'Launched', 'Increased', 'Reduced', 'Improved',
  'Streamlined', 'Managed', 'Created', 'Delivered', 'Executed', 'Optimized',
  'Transformed', 'Accelerated', 'Engineered', 'Pioneered', 'Orchestrated',
  'Revitalized', 'Spearheaded'
]

const METRICS = [
  'improving efficiency by 25%',
  'boosting revenue by 30%',
  'cutting costs by 15%',
  'increasing customer satisfaction by 20%',
  'reducing turnaround time by 40%',
  'growing user base by 35%',
  'saving $50K annually',
  'raising productivity by 18%'
]

export function ResumeBulletsTool() {
  const [bullets, setBullets] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('resume-bullets', DEFAULTS)

  const rewrite = useCallback(() => {
    const lines = bullets.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Paste at least one resume bullet first.')
      return
    }
    if (lines.length > 10) {
      toast.error('Please limit to 10 bullets at a time.')
      return
    }
    const metricCount = parseInt(settings.metrics, 10)
    const out = lines.map((line, i) => {
      const cleaned = line.replace(/^[-•*]\s*/, '').replace(/\.$/, '')
      const verb = ACTION_VERBS[i % ACTION_VERBS.length]
      const chosenMetrics = Array.from({ length: metricCount }, (_, j) =>
        METRICS[(i * 2 + j) % METRICS.length]
      )
      const metricPart = chosenMetrics.length > 0
        ? ` (${chosenMetrics.join(', ')})`
        : ''
      return `${verb} ${cleaned.charAt(0).toLowerCase()}${cleaned.slice(1)}${metricPart}.`
    })
    setResult(out.join('\n'))
    toast.success('Rewrote ' + out.length + ' bullet' + (out.length > 1 ? 's' : '') + '.')
  }, [bullets, settings.metrics])

  const getDownloadFiles = useCallback(() => {
    if (!result) {
      toast.error('Rewrite some bullets first.')
      return []
    }
    const blob = new Blob([result], { type: 'text/plain' })
    return [{ name: safeFilename('resume-bullets.txt'), blob }]
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your resume never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="bullets">Resume bullets (one per line, max 10)</Label>
        <Textarea
          id="bullets"
          value={bullets}
          onChange={(e) => setBullets(e.target.value)}
          placeholder="e.g. Managed a team of developers"
          rows={5}
          className="min-h-11"
        />
        <TwoStepClear
          question="Clear all bullets?"
          onErase={() => { setBullets(''); setResult('') }}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="metrics-select">Metrics per bullet</Label>
        <Select value={settings.metrics} onValueChange={(v) => set({ metrics: v })}>
          <SelectTrigger id="metrics-select" className="min-h-11 w-full sm:w-48">
            <span>{settings.metrics === '0' ? 'None' : settings.metrics === '1' ? 'One metric' : 'Two metrics'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">No metrics</SelectItem>
            <SelectItem value="1">One metric</SelectItem>
            <SelectItem value="2">Two metrics</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={rewrite} className="min-h-11 w-full sm:w-auto">Rewrite bullets</Button>
      {result && (
        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <Textarea
              readOnly
              value={result}
              rows={6}
              className="flex-1 min-h-11 font-mono text-sm"
              aria-label="Rewritten resume bullets"
            />
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
          </div>
          <DownloadAllButton files={getDownloadFiles()} archiveName="resume-bullets.txt" />
        </div>
      )}
    </div>
  )
}
