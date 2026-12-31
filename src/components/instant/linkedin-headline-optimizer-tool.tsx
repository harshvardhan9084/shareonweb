'use client'

// LinkedIn Headline Optimizer — analyzes a headline's character count, keyword
// presence, and engagement patterns, then suggests 3 rewritten headlines.
// All analysis happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { targetRole: '' }

const ACTION_VERBS = ['lead', 'build', 'drive', 'create', 'manage', 'launch', 'grow', 'deliver', 'design', 'develop', 'improve', 'increase', 'reduce', 'transform', 'optimize', 'spearhead', 'pioneer']

const CREDIBILITY_MARKERS = ['expert', 'specialist', 'professional', 'certified', 'award-winning', 'top-rated', '10+', '5+', '100+', '1m+', 'founder', 'owner', 'director', 'manager', 'engineer', 'consultant']

function analyzeHeadline(headline: string, keywords: string[]) {
  const length = headline.trim().length
  const lower = headline.toLowerCase()
  const hasNumber = /\d/.test(headline)
  const actionVerbs = ACTION_VERBS.filter((v) => lower.includes(v))
  const credibility = CREDIBILITY_MARKERS.filter((m) => lower.includes(m))
  const foundKeywords = keywords.filter((k) => k.trim() && lower.includes(k.trim().toLowerCase()))
  const patternScore = (hasNumber ? 1 : 0) + (actionVerbs.length > 0 ? 1 : 0) + (credibility.length > 0 ? 1 : 0)
  return { length, hasNumber, actionVerbs, credibility, foundKeywords, patternScore }
}

function generateHeadlines(headline: string, keywords: string[]) {
  const clean = headline.trim()
  const kw = keywords.filter((k) => k.trim()).map((k) => k.trim())
  const kwString = kw.length > 0 ? kw.slice(0, 3).join(' | ') : ''
  const suggestions: string[] = []

  if (clean) {
    const firstSegment = clean.split(/[|–—,;.]/)[0].trim() || clean
    suggestions.push(`${firstSegment} | ${kwString || 'Open to opportunities'}`.slice(0, 220))
  }

  if (kwString) {
    suggestions.push(`${kwString} | Results-driven professional` .slice(0, 220))
  }

  suggestions.push(`Helping teams succeed | ${kwString || 'Let\'s connect'}`.slice(0, 220))

  return suggestions.filter((s) => s.length > 0 && s.length <= 220)
}

export function LinkedinHeadlineOptimizerTool() {
  const [headline, setHeadline] = useState('')
  const [settings, set] = useToolSettings('linkedin-headline-optimizer', DEFAULTS)
  const [suggestions, setSuggestions] = useState<string[]>([])

  const analysis = useMemo(() => analyzeHeadline(headline, settings.targetRole.split(',').map((s) => s.trim()).filter(Boolean)), [headline, settings.targetRole])

  const run = useCallback(() => {
    if (!headline.trim()) {
      toast.error('Paste your current headline first.')
      return
    }
    if (!settings.targetRole.trim()) {
      toast.error('Enter at least one target role keyword.')
      return
    }
    const generated = generateHeadlines(headline, settings.targetRole.split(',').map((s) => s.trim()).filter(Boolean))
    setSuggestions(generated)
    if (generated.length === 0) {
      toast.error('Could not generate suggestions. Check your headline length.')
    }
  }, [headline, settings.targetRole])

  const counterColor = analysis.length > 220 ? 'text-red-500' : analysis.length > 180 ? 'text-amber-500' : 'text-muted-foreground'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your headline and keywords never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="headline">Current Headline</Label>
        <Textarea
          id="headline"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          placeholder="e.g. Senior Software Engineer | Cloud Architect | AWS Certified"
          className="min-h-11"
          maxLength={300}
        />
        <div className="flex justify-between text-xs">
          <span className={counterColor}>{analysis.length} / 220 characters</span>
          {analysis.length > 220 && <span className="text-red-500">Over limit — trim it.</span>}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="targetRole">Target Role Keywords (comma-separated)</Label>
        <Input
          id="targetRole"
          value={settings.targetRole}
          onChange={(e) => set({ targetRole: e.target.value })}
          placeholder="e.g. Product Manager, SaaS, Growth"
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate Optimized Headlines</Button>
      {analysis.length > 0 && headline.trim() && (
        <div className="space-y-1">
          <p className="text-sm font-medium">Analysis</p>
          <div className="flex flex-wrap gap-2">
            {analysis.hasNumber && <Badge variant="secondary">Contains numbers</Badge>}
            {analysis.actionVerbs.length > 0 && <Badge variant="secondary">Action verbs: {analysis.actionVerbs.slice(0, 2).join(', ')}</Badge>}
            {analysis.credibility.length > 0 && <Badge variant="secondary">Credibility markers</Badge>}
            {analysis.foundKeywords.length > 0 ? (
              <Badge>Matched keywords: {analysis.foundKeywords.join(', ')}</Badge>
            ) : (
              <Badge variant="outline">No keyword matches yet</Badge>
            )}
          </div>
        </div>
      )}
      {suggestions.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-medium">Suggested Headlines</p>
          {suggestions.map((s, i) => (
            <Card key={i} className="p-4 space-y-2">
              <div className="flex items-start gap-2">
                <div className="h-10 w-10 shrink-0 rounded-full bg-muted flex items-center justify-center text-xs font-bold">You</div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">Your Name</p>
                  <p className="text-xs text-muted-foreground">Your headline</p>
                  <p className="text-sm mt-1">{s}</p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(s)}>Copy</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
