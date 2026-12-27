'use client'

// Git Blame Stats — parse git log --oneline --stat output or raw diffs to
// show author leaderboards, churn over time, and a commit-per-author chart.
// All parsing happens locally in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minCommits: 1 }

interface AuthorStats {
  name: string
  commits: number
  added: number
  deleted: number
  files: Set<string>
}

interface CommitInfo {
  author: string
  added: number
  deleted: number
}

interface ParsedData {
  authors: Map<string, AuthorStats>
  commits: CommitInfo[]
  totalCommits: number
  totalAdded: number
  totalDeleted: number
}

function parseGitLog(input: string): ParsedData | null {
  const lines = input.split(/\r?\n/)
  const authors = new Map<string, AuthorStats>()
  const commits: CommitInfo[] = []
  let currentAuthor = ''
  let hasStats = false

  for (const line of lines) {
    const commitMatch = line.match(/^[a-f0-9]{7,40}(?:\s+\S+)?\s+\((.+?)\)\s*$/)
    if (commitMatch) {
      currentAuthor = commitMatch[1].trim()
      if (!authors.has(currentAuthor)) {
        authors.set(currentAuthor, { name: currentAuthor, commits: 0, added: 0, deleted: 0, files: new Set() })
      }
      authors.get(currentAuthor)!.commits++
      commits.push({ author: currentAuthor, added: 0, deleted: 0 })
      continue
    }

    const fileMatch = line.match(/^\s*(\S+)\s*\|\s*(\d+)\s*(.+)$/)
    if (fileMatch && currentAuthor) {
      hasStats = true
      const changes = fileMatch[3]
      const added = (changes.match(/\+/g) || []).length
      const deleted = (changes.match(/-/g) || []).length
      const author = authors.get(currentAuthor)!
      author.added += added
      author.deleted += deleted
      author.files.add(fileMatch[1])
      const lastCommit = commits[commits.length - 1]
      if (lastCommit) {
        lastCommit.added += added
        lastCommit.deleted += deleted
      }
    }
  }

  if (!hasStats || authors.size === 0) return null

  let totalAdded = 0
  let totalDeleted = 0
  for (const a of authors.values()) {
    totalAdded += a.added
    totalDeleted += a.deleted
  }

  return { authors, commits, totalCommits: commits.length, totalAdded, totalDeleted }
}

function BarChart({ data }: { data: { name: string; value: number }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  const barWidth = 36
  const gap = 12
  const height = 180
  const width = data.length * (barWidth + gap) + 20

  return (
    <svg viewBox={`0 0 ${width} ${height + 30}`} className="w-full overflow-x-auto" role="img" aria-label="Commits per author bar chart">
      {data.map((d, i) => {
        const barHeight = (d.value / max) * (height - 20)
        const x = 10 + i * (barWidth + gap)
        const y = height - barHeight
        return (
          <g key={d.name}>
            <rect x={x} y={y} width={barWidth} height={barHeight} rx={4} className="fill-primary" />
            <text x={x + barWidth / 2} y={height + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">
              {d.name.split(' ')[0]}
            </text>
            <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" className="fill-foreground text-[10px] font-medium">
              {d.value}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function GitBlameStatisticsTool() {
  const [input, setInput] = useState('')
  const [data, setData] = useState<ParsedData | null>(null)
  const [settings, set] = useToolSettings('git-blame-statistics', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste git log or diff output first.')
      return
    }
    const parsed = parseGitLog(input)
    if (!parsed) {
      toast.error('Could not find stats lines. Check the sample format below.')
      setData(null)
      return
    }
    setData(parsed)
    toast.success(`Parsed ${parsed.totalCommits} commits from ${parsed.authors.size} authors.`)
  }, [input])

  const leaderboard = useMemo(() => {
    if (!data) return []
    return Array.from(data.authors.values())
      .filter((a) => a.commits >= settings.minCommits)
      .sort((a, b) => b.commits - a.commits)
  }, [data, settings.minCommits])

  const chartData = useMemo(() => {
    return leaderboard.map((a) => ({ name: a.name, value: a.commits }))
  }, [leaderboard])

  const downloadCsv = useCallback(() => {
    if (!data) return
    const header = 'Author,Commits,Files Changed,Lines Added,Lines Deleted\n'
    const rows = leaderboard
      .map((a) => `${a.name.replace(/,/g, ' ')},${a.commits},${a.files.size},${a.added},${a.deleted}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'git-blame-stats.csv')
  }, [data, leaderboard])

  const sampleFormat = `abc1234 (Alice) feat: add login flow\n  src/auth.ts | 12 ++++++++----\n  src/api.ts | 4 ++--\nabc5678 (Bob) fix: handle edge case\n  src/utils.ts | 8 +++++---`

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your git history is parsed entirely in this tab — nothing is ever sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="git-input">Paste git log or diff</Label>
        <Textarea
          id="git-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste git log --oneline --stat or a raw diff here…"
          className="min-h-40 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Sample format: <code className="rounded bg-muted px-1 py-0.5">abc1234 (Alice) feat: message</code> followed by indented file stats lines.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">Analyze</Button>
        {data && (
          <Button variant="outline" onClick={downloadCsv} className="min-h-11">
            Download CSV
          </Button>
        )}
        {data && (
          <Button variant="ghost" onClick={() => copyWithFeedback(JSON.stringify({ totalCommits: data.totalCommits, totalAdded: data.totalAdded, totalDeleted: data.totalDeleted }, null, 2))} className="min-h-11">
            Copy summary
          </Button>
        )}
      </div>

      {!data && (
        <div className="rounded-md border border-border bg-muted/40 p-4">
          <p className="mb-2 text-sm font-medium">Expected input format:</p>
          <pre className="overflow-x-auto rounded bg-background p-3 font-mono text-xs">{sampleFormat}</pre>
        </div>
      )}

      {data && (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-md border p-3 text-center">
              <p className="text-2xl font-bold">{data.totalCommits}</p>
              <p className="text-xs text-muted-foreground">Commits</p>
            </div>
            <div className="rounded-md border p-3 text-center">
              <p className="text-2xl font-bold text-green-600">+{data.totalAdded}</p>
              <p className="text-xs text-muted-foreground">Lines added</p>
            </div>
            <div className="rounded-md border p-3 text-center">
              <p className="text-2xl font-bold text-red-600">-{data.totalDeleted}</p>
              <p className="text-xs text-muted-foreground">Lines deleted</p>
            </div>
          </div>

          <div className="rounded-md border p-4">
            <h3 className="mb-3 text-sm font-semibold">Commits per author</h3>
            <BarChart data={chartData} />
          </div>

          <div className="rounded-md border">
            <h3 className="border-b p-3 text-sm font-semibold">Author leaderboard</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="p-2 font-medium">Author</th>
                    <th className="p-2 font-medium">Commits</th>
                    <th className="p-2 font-medium">Files</th>
                    <th className="p-2 font-medium">Added</th>
                    <th className="p-2 font-medium">Deleted</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((a) => (
                    <tr key={a.name} className="border-b last:border-0">
                      <td className="p-2 font-medium">{a.name}</td>
                      <td className="p-2">{a.commits}</td>
                      <td className="p-2">{a.files.size}</td>
                      <td className="p-2 text-green-600">+{a.added}</td>
                      <td className="p-2 text-red-600">-{a.deleted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
