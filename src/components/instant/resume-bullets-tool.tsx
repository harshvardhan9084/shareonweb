'use client'

// Resume Bullet Tuner — rewrites plain resume bullets into action-verb + metric
// structure. Runs entirely in the browser: no resume data ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const VERB_MAP: Record<string, string> = {
  helped: 'accelerated',
  worked: 'executed',
  made: 'engineered',
  did: 'delivered',
  got: 'secured',
  gave: 'provided',
  used: 'leveraged',
  created: 'developed',
  fixed: 'resolved',
  improved: 'elevated',
  managed: 'directed',
  led: 'spearheaded',
  built: 'architected',
  wrote: 'authored',
  handled: 'administered',
  assisted: 'supported',
  participated: 'contributed',
  was: 'served as',
}

const WEAK_PHRASES = ['responsible for', 'in charge of', 'tasked with', 'helped to', 'worked on', 'was involved in']

function tuneBullet(raw: string): string {
  let bullet = raw.trim().replace(/\.$/, '')
  if (!bullet) return ''

  // Strip leading bullets/dashes
  bullet = bullet.replace(/^[-•*\d.\s]+/, '')

  // Remove weak phrases
  for (const phrase of WEAK_PHRASES) {
    const re = new RegExp(`^${phrase}\\s+`, 'i')
    bullet = bullet.replace(re, '')
  }

  // Find first word
  const firstWord = bullet.split(/\s+/)[0]?.toLowerCase() ?? ''
  const replacement = VERB_MAP[firstWord]
  if (replacement) {
    bullet = bullet.replace(/^\S+/, replacement)
  } else {
    bullet = bullet.charAt(0).toUpperCase() + bullet.slice(1)
  }

  // Append metric placeholder if no number present
  if (!/\d/.test(bullet)) {
    bullet += ' [metric: e.g. 20% increase]'
  }

  return bullet
}

export function ResumeBulletsTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('resume-bullets', { capitalize: true })

  const bullets = useMemo(() => input.split('\n').map(s => s.trim()).filter(Boolean), [input])

  const run = useCallback(() => {
    if (!bullets.length) {
      toast.error('Paste at least one resume bullet first.')
      return
    }
    const tuned = bullets.map(tuneBullet).filter(Boolean)
    if (!tuned.length) {
      toast.error('Could not parse any bullet from that input.')
      return
    }
    const out = tuned.join('\n')
    setResult(out)
    toast.success(`Tuned ${tuned.length} bullet${tuned.length === 1 ? '' : 's'}.`)
  }, [bullets])

  const handleDownload = useCallback(() => {
    if (!result) return
    downloadBlob(result, safeFilename('tuned-resume-bullets.txt'), 'text/plain')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your resume never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="bullets-input">Paste your resume bullets (one per line)</Label>
        <Textarea
          id="bullets-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={"Helped the marketing team with social media\nResponsible for quarterly sales reports\nWorked with engineers to ship new features"}
          className="min-h-40"
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <Sparkles className="mr-2 h-4 w-4" />
        Tune Bullets
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
            <Label className="flex-1">Tuned bullets</Label>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" /> Copy All
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
          <pre className="whitespace-pre-wrap rounded-md border border-border bg-background p-4 text-sm leading-relaxed">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}
