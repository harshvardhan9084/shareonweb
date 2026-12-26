'use client'

// Security Headers Grader — grades pasted HTTP response headers against security
// best practices and gives missing-header guidance. All parsing and grading
// happens locally in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Download, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const HEADER_RULES = [
  {
    name: 'Strict-Transport-Security',
    desc: 'Forces HTTPS connections and prevents protocol downgrade attacks.',
    add: 'Strict-Transport-Security: max-age=31536000; includeSubDomains',
  },
  {
    name: 'Content-Security-Policy',
    desc: 'Restricts which resources the browser can load, mitigating XSS.',
    add: 'Content-Security-Policy: default-src \'self\'',
  },
  {
    name: 'X-Content-Type-Options',
    desc: 'Prevents MIME sniffing of response bodies.',
    add: 'X-Content-Type-Options: nosniff',
  },
  {
    name: 'X-Frame-Options',
    desc: 'Stops clickjacking by controlling frame embedding.',
    add: 'X-Frame-Options: DENY',
  },
  {
    name: 'Referrer-Policy',
    desc: 'Controls how much referrer info is shared with other sites.',
    add: 'Referrer-Policy: strict-origin-when-cross-origin',
  },
  {
    name: 'Permissions-Policy',
    desc: 'Restricts browser features like camera or microphone access.',
    add: 'Permissions-Policy: camera=(), microphone=(), geolocation=()',
  },
  {
    name: 'Cross-Origin-Opener-Policy',
    desc: 'Isolates your page from cross-origin windows for security.',
    add: 'Cross-Origin-Opener-Policy: same-origin',
  },
  {
    name: 'Cross-Origin-Resource-Policy',
    desc: 'Prevents other origins from loading your resources.',
    add: 'Cross-Origin-Resource-Policy: same-origin',
  },
  {
    name: 'Cross-Origin-Embedder-Policy',
    desc: 'Requires cross-origin resources to opt into embedding.',
    add: 'Cross-Origin-Embedder-Policy: require-corp',
  },
  {
    name: 'Cache-Control',
    desc: 'Prevents sensitive responses from being cached by shared caches.',
    add: 'Cache-Control: no-store',
  },
]

type Grade = { letter: string; color: string; label: string }

function gradeFor(score: number): Grade {
  if (score >= 90) return { letter: 'A', color: 'bg-green-500', label: 'Excellent' }
  if (score >= 80) return { letter: 'B', color: 'bg-lime-500', label: 'Good' }
  if (score >= 70) return { letter: 'C', color: 'bg-yellow-500', label: 'Fair' }
  if (score >= 60) return { letter: 'D', color: 'bg-orange-500', label: 'Poor' }
  return { letter: 'F', color: 'bg-red-500', label: 'Critical' }
}

export function SecurityHeadersGraderTool() {
  const [input, setInput] = useState('')
  const [settings, setSettings] = useToolSettings('security-headers-v1', { strict: true })

  const { grade, missing, present, score } = useMemo(() => {
    if (!input.trim()) {
      return { grade: null, missing: [], present: [], score: 0 }
    }
    const lines = input.split(/\r?\n/)
    const presentHeaders = new Set(
      lines
        .map((l) => l.split(':')[0]?.trim().toLowerCase())
        .filter(Boolean),
    )
    const present = HEADER_RULES.filter((r) => presentHeaders.has(r.name.toLowerCase()))
    const missing = HEADER_RULES.filter((r) => !presentHeaders.has(r.name.toLowerCase()))
    const score = Math.round((present.length / HEADER_RULES.length) * 100)
    return { grade: gradeFor(score), missing, present, score }
  }, [input])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some response headers first.')
      return
    }
    const g = gradeFor(score)
    const lines = [
      `Security Headers Grade: ${g.letter} (${g.label})`,
      `Score: ${score}/100`,
      '',
      `Present (${present.length}):`,
      ...present.map((h) => `  ✓ ${h.name}`),
      '',
      `Missing (${missing.length}):`,
      ...missing.map((h) => `  ✗ ${h.name} — ${h.add}`),
    ]
    const report = lines.join('\n')
    copyWithFeedback(report)
  }, [input, score, present, missing])

  const download = useCallback(() => {
    if (!input.trim()) {
      toast.error('Nothing to download yet.')
      return
    }
    const g = gradeFor(score)
    const content = [
      `Security Headers Report`,
      `Grade: ${g.letter} (${g.label})`,
      `Score: ${score}/100`,
      '',
      `Present (${present.length}):`,
      ...present.map((h) => `  ✓ ${h.name}`),
      '',
      `Missing (${missing.length}):`,
      ...missing.map((h) => `  ✗ ${h.name} — ${h.add}`),
    ].join('\n')
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('security-headers-report.txt'))
  }, [input, score, present, missing])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your headers are never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="headers-input">Response headers</Label>
        <Textarea
          id="headers-input"
          placeholder="Paste raw headers here, one per line…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Grade Headers</Button>
        <Button variant="outline" onClick={download} disabled={!input.trim()} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" />
          Download Report
        </Button>
        <Button variant="ghost" onClick={() => setInput('')} disabled={!input.trim()} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {input.trim() && grade && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className={`flex h-14 w-14 items-center justify-center rounded-full ${grade.color} text-white`}>
                  <span className="text-2xl font-bold">{grade.letter}</span>
                </div>
                <div>
                  <p className="text-lg font-semibold">{grade.label}</p>
                  <p className="text-sm text-muted-foreground">Score: {score}/100</p>
                </div>
              </div>
              <Progress value={score} className="h-2" />
            </CardContent>
          </Card>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-green-600" />
              <h3 className="text-sm font-semibold">Present ({present.length})</h3>
            </div>
            {present.length === 0 ? (
              <p className="text-sm text-muted-foreground">No security headers detected.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {present.map((h) => (
                  <Badge key={h.name} variant="secondary">{h.name}</Badge>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Missing ({missing.length})</h3>
            {missing.length === 0 ? (
              <p className="text-sm text-green-600">All recommended headers are present. Great job!</p>
            ) : (
              <div className="space-y-2">
                {missing.map((h) => (
                  <div key={h.name} className="rounded-md border border-border p-3 space-y-1">
                    <p className="text-sm font-medium">{h.name}</p>
                    <p className="text-xs text-muted-foreground">{h.desc}</p>
                    <code className="block break-all rounded bg-background px-2 py-1 text-xs">{h.add}</code>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
