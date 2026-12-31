'use client'

// Nginx Log Parser — breaks Nginx access logs into status, path, IP and
// timing stats. Everything is parsed with plain string and regex operations
// in this tab, so no log data ever leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { format: 'combined' }

interface Stats {
  total: number
  status: Record<string, number>
  paths: Array<{ key: string; count: number }>
  ips: Array<{ key: string; count: number }>
  times: number[]
}

const LOG_REGEX = {
  combined: /^(\S+) (\S+) (\S+) \[([^\]]+)\] "([^"]+)" (\d{3}) (\S+) "([^"]*)" "([^"]*)"(?: (\S+))?/,
  common: /^(\S+) (\S+) (\S+) \[([^\]]+)\] "([^"]+)" (\d{3}) (\S+)/,
}

function parseLine(line: string, format: string): { status: string; path: string; ip: string; time?: number } | null {
  const match = line.match(LOG_REGEX[format as keyof typeof LOG_REGEX])
  if (!match) return null
  const [, ip, , , , request, status, , , , timeStr] = match
  const path = request.split(' ')[1] ?? '/'
  const time = timeStr ? parseFloat(timeStr) : undefined
  return { status, path, ip, time }
}

export function NginxLogParseTool() {
  const [log, setLog] = useState('')
  const [stats, setStats] = useState<Stats | null>(null)
  const [settings, set] = useToolSettings('nginx-log-parse', DEFAULTS)

  const analyze = useCallback(() => {
    const lines = log.split(/\r?\n/).filter((l) => l.trim())
    if (lines.length === 0) {
      toast.error('Paste some Nginx log lines first.')
      return
    }

    const status: Record<string, number> = {}
    const pathCount: Record<string, number> = {}
    const ipCount: Record<string, number> = {}
    const times: number[] = []
    let total = 0

    for (const line of lines) {
      const parsed = parseLine(line, settings.format)
      if (!parsed) continue
      total++
      status[parsed.status] = (status[parsed.status] ?? 0) + 1
      pathCount[parsed.path] = (pathCount[parsed.path] ?? 0) + 1
      ipCount[parsed.ip] = (ipCount[parsed.ip] ?? 0) + 1
      if (parsed.time !== undefined && !Number.isNaN(parsed.time)) times.push(parsed.time)
    }

    if (total === 0) {
      toast.error('No lines matched the selected log format.')
      return
    }

    const sortByCount = (obj: Record<string, number>) =>
      Object.entries(obj)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([key, count]) => ({ key, count }))

    setStats({
      total,
      status,
      paths: sortByCount(pathCount),
      ips: sortByCount(ipCount),
      times,
    })
  }, [log, settings.format])

  const downloadJson = useCallback(() => {
    if (!stats) return
    const blob = new Blob([JSON.stringify(stats, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('nginx-log-stats.json'))
  }, [stats])

  const copyJson = useCallback(() => {
    if (!stats) return
    copyWithFeedback(JSON.stringify(stats, null, 2))
  }, [stats])

  const avgTime = stats?.times.length ? stats.times.reduce((a, b) => a + b, 0) / stats.times.length : 0
  const maxTime = stats?.times.length ? Math.max(...stats.times) : 0
  const sortedTimes = stats?.times.length ? [...stats.times].sort((a, b) => a - b) : []
  const p95 = sortedTimes.length ? sortedTimes[Math.floor(sortedTimes.length * 0.95)] : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your log lines are parsed only in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="log-input">Nginx access log</Label>
        <Textarea
          id="log-input"
          value={log}
          onChange={(e) => setLog(e.target.value)}
          placeholder="Paste your access log lines here, one per line…"
          className="min-h-44 font-mono text-xs"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="format-select">Log format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="format-select" className="min-h-11 w-full sm:w-64">
            <span>{settings.format === 'combined' ? 'Combined (with response time)' : 'Common'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="combined">Combined (with response time)</SelectItem>
            <SelectItem value="common">Common</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={analyze} className="min-h-11 flex-1">Analyze</Button>
        <TwoStepClear question="Clear the log and results?" onErase={() => { setLog(''); setStats(null) }} />
      </div>

      {stats && (
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 pt-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{stats.total} lines parsed</Badge>
                <Badge variant="secondary">{Object.keys(stats.status).length} status codes</Badge>
                <div className="ml-auto flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-11" onClick={copyJson}>
                    Copy JSON
                  </Button>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={downloadJson}>
                    Download JSON
                  </Button>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-sm font-semibold">Status codes</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Object.entries(stats.status).map(([code, count]) => (
                    <div key={code} className="rounded-md border p-2 text-center">
                      <div className="text-lg font-bold">{code}</div>
                      <div className="text-xs text-muted-foreground">{count} requests</div>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold">Top paths</h3>
                  <ul className="mt-2 space-y-1">
                    {stats.paths.map((p) => (
                      <li key={p.key} className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-mono">{p.key}</span>
                        <span className="text-muted-foreground">{p.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Top IPs</h3>
                  <ul className="mt-2 space-y-1">
                    {stats.ips.map((ip) => (
                      <li key={ip.key} className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-mono">{ip.key}</span>
                        <span className="text-muted-foreground">{ip.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {stats.times.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <h3 className="text-sm font-semibold">Response times (seconds)</h3>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <div className="rounded-md border p-2 text-center">
                        <div className="text-lg font-bold">{avgTime.toFixed(3)}</div>
                        <div className="text-xs text-muted-foreground">Average</div>
                      </div>
                      <div className="rounded-md border p-2 text-center">
                        <div className="text-lg font-bold">{p95.toFixed(3)}</div>
                        <div className="text-xs text-muted-foreground">95th percentile</div>
                      </div>
                      <div className="rounded-md border p-2 text-center">
                        <div className="text-lg font-bold">{maxTime.toFixed(3)}</div>
                        <div className="text-xs text-muted-foreground">Max</div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
