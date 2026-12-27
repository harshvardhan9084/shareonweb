'use client'

// Resume ATS Score — compares pasted resume text against a job description to
// produce a match score, keyword gaps, and a suggested insertion order.
// All parsing happens in this tab with plain browser APIs; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minTermLength: 4 }

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'are', 'was', 'were', 'has',
  'have', 'had', 'will', 'would', 'could', 'should', 'can', 'may', 'might',
  'must', 'shall', 'from', 'your', 'you', 'our', 'their', 'they', 'them',
  'its', 'his', 'her', 'him', 'who', 'whom', 'which', 'what', 'when', 'where',
  'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other',
  'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
  'too', 'very', 'just', 'but', 'or', 'if', 'then', 'else', 'also', 'into',
  'over', 'after', 'before', 'between', 'out', 'off', 'on', 'in', 'at', 'by',
  'about', 'up', 'down', 'through', 'during', 'under', 'again', 'further',
  'once', 'here', 'there', 'when', 'where', 'why', 'how', 'because', 'until',
  'while', 'of', 'to', 'as', 'is', 'be', 'been', 'being', 'do', 'does', 'did',
  'doing', 'an', 'a', 'i', 'me', 'my', 'we', 'us', 'our', 'ours', 'they',
  'them', 'their', 'theirs', 'you', 'your', 'yours', 'he', 'she', 'it', 'its',
  'who', 'whom', 'whose', 'which', 'what', 'am', 'are', 'is', 'was', 'were',
  'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did',
  'doing', 'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might',
  'must', 'need', 'needs', 'want', 'wants', 'looking', 'look', 'looking', 'seek',
  'seeking', 'we', 'are', 'seeking', 'position', 'role', 'job', 'work', 'team',
  'company', 'organization', 'client', 'clients', 'project', 'projects', 'tasks',
  'task', 'duties', 'responsibilities', 'responsibility', 'qualifications',
  'qualification', 'requirements', 'requirement', 'skills', 'skill', 'experience',
  'education', 'degree', 'years', 'year', 'minimum', 'preferred', 'plus', 'etc',
  'including', 'include', 'includes', 'such', 'like', 'via', 'using', 'use',
  'used', 'ability', 'abilities', 'strong', 'excellent', 'good', 'great', 'best',
  'must', 'would', 'will', 'shall', 'may', 'might', 'can', 'could', 'should',
  'need', 'needs', 'required', 'requires', 'require', 'have', 'has', 'having',
  'with', 'without', 'based', 'base', 'work', 'working', 'works', 'worked',
  'support', 'supports', 'supported', 'help', 'helps', 'helped', 'manage',
  'manages', 'managed', 'management', 'develop', 'develops', 'developed',
  'development', 'create', 'creates', 'created', 'creation', 'design', 'designs',
  'designed', 'implement', 'implements', 'implemented', 'implementation',
  'maintain', 'maintains', 'maintained', 'maintenance', 'provide', 'provides',
  'provided', 'providing', 'ensure', 'ensures', 'ensured', 'ensuring', 'build',
  'builds', 'built', 'building', 'improve', 'improves', 'improved', 'improving',
  'increase', 'increases', 'increased', 'increasing', 'reduce', 'reduces',
  'reduced', 'reducing', 'deliver', 'delivers', 'delivered', 'delivering', 'lead',
  'leads', 'led', 'leading', 'collaborate', 'collaborates', 'collaborated',
  'collaborating', 'coordinate', 'coordinates', 'coordinated', 'coordinating',
  'analyze', 'analyzes', 'analyzed', 'analyzing', 'evaluate', 'evaluates',
  'evaluated', 'evaluating', 'identify', 'identifies', 'identified', 'identifying',
  'resolve', 'resolves', 'resolved', 'resolving', 'solve', 'solves', 'solved',
  'solving', 'train', 'trains', 'trained', 'training', 'mentor', 'mentors',
  'mentored', 'mentoring', 'supervise', 'supervises', 'supervised', 'supervising',
  'plan', 'plans', 'planned', 'planning', 'organize', 'organizes', 'organized',
  'organizing', 'communicate', 'communicates', 'communicated', 'communicating',
  'write', 'writes', 'wrote', 'written', 'writing', 'present', 'presents',
  'presented', 'presenting', 'negotiate', 'negotiates', 'negotiated', 'negotiating',
  'review', 'reviews', 'reviewed', 'reviewing', 'test', 'tests', 'tested',
  'testing', 'monitor', 'monitors', 'monitored', 'monitoring', 'track', 'tracks',
  'tracked', 'tracking', 'report', 'reports', 'reported', 'reporting', 'prepare',
  'prepares', 'prepared', 'preparing', 'process', 'processes', 'processed',
  'processing', 'handle', 'handles', 'handled', 'handling', 'perform', 'performs',
  'performed', 'performing', 'complete', 'completes', 'completed', 'completing',
  'assist', 'assists', 'assisted', 'assisting', 'participate', 'participates',
  'participated', 'participating', 'contribute', 'contributes', 'contributed',
  'contributing', 'share', 'shares', 'shared', 'sharing', 'learn', 'learns',
  'learned', 'learning', 'understand', 'understands', 'understood', 'understanding',
  'knowledge', 'familiar', 'familiarity', 'proficient', 'proficiency', 'expertise',
  'skilled', 'skil', 'skill', 'skills', 'experience', 'experienced', 'background',
  'track', 'record', 'history', 'prior', 'previous', 'past', 'current', 'present',
  'future', 'new', 'old', 'first', 'last', 'next', 'other', 'another', 'various',
  'multiple', 'several', 'many', 'much', 'some', 'few', 'little', 'lot', 'lots',
  'number', 'amount', 'level', 'high', 'low', 'higher', 'lower', 'highest',
  'lowest', 'senior', 'junior', 'mid', 'entry', 'level', 'full', 'part', 'time',
  'temporary', 'permanent', 'contract', 'intern', 'internship', 'volunteer',
  'volunteering', 'remote', 'onsite', 'on-site', 'hybrid', 'flexible', 'location',
  'salary', 'compensation', 'benefits', 'bonus', 'equity', 'vacation', 'holiday',
  'insurance', 'health', 'dental', 'vision', 'retirement', '401k', 'pension'
])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#\-\/\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
}

function termFreqs(words: string[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const w of words) map.set(w, (map.get(w) || 0) + 1)
  return map
}

export function ResumeAtsScoreTool() {
  const [resume, setResume] = useState('')
  const [job, setJob] = useState('')
  const [settings] = useToolSettings('resume-ats-score', DEFAULTS)

  const analysis = useMemo(() => {
    const resumeWords = tokenize(resume)
    const jobWords = tokenize(job)
    if (resumeWords.length < 10 || jobWords.length < 10) return null

    const resumeFreqs = termFreqs(resumeWords)
    const jobFreqs = termFreqs(jobWords)

    const jobTerms = [...jobFreqs.entries()]
      .filter(([term]) => term.length >= settings.minTermLength)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)

    if (jobTerms.length === 0) return null

    const matched = jobTerms.filter(([term]) => resumeFreqs.has(term))
    const missing = jobTerms.filter(([term]) => !resumeFreqs.has(term))

    const score = Math.round((matched.length / jobTerms.length) * 100)

    const suggestedOrder = missing
      .map(([term]) => term)
      .join(', ')

    const gapReport = [
      'RESUME ATS GAP REPORT',
      '======================',
      `Match score: ${score}%`,
      `Job terms analyzed: ${jobTerms.length}`,
      `Matched: ${matched.length} | Missing: ${missing.length}`,
      '',
      'MISSING KEYWORDS (sorted by job frequency):',
      ...missing.map(([term, count]) => `- ${term} (${count}x)`),
      '',
      'SUGGESTED INSERTION ORDER:',
      suggestedOrder,
      '',
      'PRESENT KEYWORDS:',
      ...matched.map(([term, count]) => `- ${term} (${count}x)`)
    ].join('\n')

    return { score, matched, missing, suggestedOrder, gapReport }
  }, [resume, job, settings.minTermLength])

  const run = useCallback(() => {
    if (resume.trim().length < 50 || job.trim().length < 50) {
      toast.error('Paste at least 50 characters for both resume and job description.')
      return
    }
    if (!analysis) {
      toast.error('Not enough meaningful terms found. Try longer text.')
      return
    }
    toast.success(`Match score: ${analysis.score}%`)
  }, [resume, job, analysis])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This comparison runs entirely in this tab. Your text never leaves your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="resume-input">Your Resume Text</Label>
          <Textarea
            id="resume-input"
            placeholder="Paste your resume text here..."
            value={resume}
            onChange={(e) => setResume(e.target.value)}
            className="min-h-44"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="job-input">Job Description</Label>
          <Textarea
            id="job-input"
            placeholder="Paste the job description here..."
            value={job}
            onChange={(e) => setJob(e.target.value)}
            className="min-h-44"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Analyze Match
      </Button>

      {analysis && (
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Match Score</span>
                <span className="text-3xl font-bold">{analysis.score}%</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-primary transition-all"
                  style={{ width: `${analysis.score}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Keyword Gaps</h3>
            <div className="flex flex-wrap gap-2">
              {analysis.missing.map(([term]) => (
                <Badge key={term} variant="destructive">{term}</Badge>
              ))}
              {analysis.missing.length === 0 && (
                <span className="text-sm text-muted-foreground">No missing keywords — great match!</span>
              )}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Matched Keywords</h3>
            <div className="flex flex-wrap gap-2">
              {analysis.matched.map(([term]) => (
                <Badge key={term} variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                  {term}
                </Badge>
              ))}
              {analysis.matched.length === 0 && (
                <span className="text-sm text-muted-foreground">No matches found yet.</span>
              )}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">Suggested Insertion Order</h3>
            <p className="rounded-md border bg-background p-3 text-sm">{analysis.suggestedOrder}</p>
          </div>

          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() => copyWithFeedback(analysis.gapReport)}
          >
            Copy Gap Report
          </Button>
        </div>
      )}
    </div>
  )
}
