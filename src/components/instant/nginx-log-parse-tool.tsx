'use client'

// Nginx Log Parser — parses nginx access logs into status, path, IP, and
// timing stats. All parsing happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface LogStats {
  total: number
  statuses: Record<string, number>
  paths: Record<string, number>
  ips: Record<string, number>
  times: number[]
}

const NGNX_PATTERN = /^(\S+) \S+ \S+ \[([^\]]+)\] "(?:GET|POST|PUT|DELETE|HEAD|OPTIONS|PATCH) (\S+) HTTP\/\d\.\d" (\d{3}) (\S+)(?: "([^"]*)" "([^"]*)" "([^"]*)" (\d+\.\d+))?/

export function NginxLogParseTool() {
  const [logs, setLogs] = useState('')
  const [fileContent, setFileContent] = useState('')
  const [settings, setSettings] = useToolSettings('nginx-log-parse', { topN: 10 })

  const parseLogs = useCallback((text: string): LogStats => {
    const stats: LogStats = { total: 0, statuses: {}, paths: {}, ips: {}, times: [] }
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    for (const line of lines) {
      const m = line.match(NGNX_PATTERN)
      if (!m) continue
      stats.total++
      const ip = m[1]
      const path = m[3]
      const status = m[4]
      const time = m[8] ? parseFloat(m[8]) : undefined
      stats.ips[ip] = (stats.ips[ip] || 0) + 1
      stats.paths[path] = (stats.paths[path] || 0) + 1
      stats.statuses[status] = (stats.statuses[status] || 0) + 1
      if (time !== undefined) stats.times.push(time)
    }
    return stats
  }, [])

  const stats = useMemo(() => {
    const text = logs || fileContent
    if (!text.trim()) return null
    const parsed = parseLogs(text)
    return parsed.total > 0 ? parsed : null
  }, [logs, fileContent, parseLogs])

  const topPaths = useMemo(() => {
    if (!stats) return []
    return Object.entries(stats.paths)
      .sort((a, b) => b[1] - a[1])
      .slice(0, settings.topN)
  }, [stats, settings.topN])

  const topIps = useMemo(() => {
    if (!stats) return []
    return Object.entries(stats.ips)
      .sort((a, b) => b[1] - a[1])
      .slice(0, settings.topN)
  }, [stats, settings.topN])

  const timeStats = useMemo(() => {
    if (!stats || stats.times.length === 0) return null
    const sorted = [...stats.times].sort((a, b) => a - b)
    const sum = sorted.reduce((a, b) => a + b, 0)
    return {
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: sum / sorted.length,
      median: sorted[Math.floor(sorted.length / 2)],
    }
  }, [stats])

  const buildSummary = useCallback(() => {
    if (!stats) return ''
    const lines = [
      `Nginx Log Summary`,
      `Total requests: ${stats.total}`,
      ``,
      `Status codes:`,
      ...Object.entries(stats.statuses)
        .sort((a, b) => b[1] - a[1])
        .map(([code, count]) => `  ${code}: ${count}`),
      ``,
      `Top ${settings.topN} paths:`,
      ...topPaths.map(([path, count]) => `  ${path}: ${count}`),
      ``,
      `Top ${settings.topN} IPs:`,
      ...topIps.map(([ip, count]) => `  ${ip}: ${count}`),
    ]
    if (timeStats) {
      lines.push(
        ``,
        `Request time (seconds):`,
        `  min: ${timeStats.min.toFixed(3)}`,
        `  avg: ${timeStats.avg.toFixed(3)}`,
        `  median: ${timeStats.median.toFixed(3)}`,
        `  max: ${timeStats.max.toFixed(3)}`,
      )
    }
    return lines.join('\n')
  }, [stats, topPaths, topIps, timeStats, settings.topN])

  const handleDownload = useCallback(() => {
    const summary = buildSummary()
    if (!summary) return
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('nginx-log-summary.txt'))
    toast.success('Summary downloaded')
  }, [buildSummary])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      setFileContent(text)
      setLogs('')
      toast.success(`Loaded ${file.name}`)
    }
    reader.readAsText(file)
  }, [])

  const clearAll = useCallback(() => {
    setLogs('')
    setFileContent('')
    toast.success('Cleared')
  }, [])

  const maxStatus = useMemo(() => {
    if (!stats) return 0
    return Math.max(...Object.values(stats.statuses), 1)
  }, [stats])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your logs never leave your browser." />

      <div className="space-y-2">
        <Label htmlFor="nginx-logs">Nginx access logs</Label>
        <Textarea
          id="nginx-logs"
          value={logs}
          onChange={(e) => {
            setLogs(e.target.value)
            setFileContent('')
          }}
          placeholder="Paste nginx access logs here…"
          className="min-h-40 font-mono text-xs"
        />
      </div>

      <DropZone onFile={handleFile} accept=".log,.txt,text/plain" />

      {!stats && (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Paste logs above or drop a .log file to see stats.
        </div>
      )}

      {stats && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-sm">
              {stats.total} requests
            </Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download summary
            </Button>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={clearAll}>
              <Trash2 className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status codes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(stats.statuses)
                .sort((a, b) => b[1] - a[1])
                .map(([code, count]) => (
                  <div key={code} className="flex items-center gap-2">
                    <span className="w-12 text-sm font-medium">{code}</span>
                    <Progress value={(count / maxStatus) * 100} className="flex-1" />
                    <span className="w-12 text-right text-sm text-muted-foreground">{count}</span>
                  </div>
                ))}
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top paths</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {topPaths.map(([path, count]) => (
                  <div key={path} className="flex items-center justify-between gap-2 text-sm">
                    <code className="truncate text-xs">{path}</code>
                    <span className="shrink-0 text-muted-foreground">{count}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top IPs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {topIps.map(([ip, count]) => (
                  <div key={ip} className="flex items-center justify-between gap-2 text-sm">
                    <code className="truncate text-xs">{ip}</code>
                    <span className="shrink-0 text-muted-foreground">{count}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {timeStats && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Request time (seconds)</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <div>
                  <div className="text-muted-foreground">min</div>
                  <div className="font-medium">{timeStats.min.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">avg</div>
                  <div className="font-medium">{timeStats.avg.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">median</div>
                  <div className="font-medium">{timeStats.median.toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">max</div>
                  <div className="font-medium">{timeStats.max.toFixed(3)}</div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
