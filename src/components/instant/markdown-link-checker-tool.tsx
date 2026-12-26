'use client'

// Markdown Link Checker — finds broken relative links and duplicate anchors
// in markdown. All parsing and checking happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Link2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function MarkdownLinkCheckerTool() {
  const [value, setValue] = useState('')
  const [showAll, setShowAll] = useState(false)
  const settings = useToolSettings('sow-markdown-link-checker-settings-v1', {
    checkExternal: true,
  })

  const issues = useMemo(() => {
    if (!value.trim()) return []
    const lines = value.split('\n')
    const result: { line: number; type: 'relative' | 'anchor' | 'external'; message: string; raw: string }[] = []
    const anchors = new Map<string, number>()
    const anchorRegex = /^\s*#{1,6}\s+(.+)$/
    const inlineAnchorRegex = /\[([^\]]+)\]\(#([^)]+)\)/g
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g
    const normalizeAnchor = (s: string): string =>
      s.trim().toLowerCase().replace(/[^\w\u00C0-\uFFFF-]+/g, '-').replace(/^-+|-+$/g, '') || 'section'

    const addAnchor = (id: string, lineNo: number, raw: string) => {
      const norm = normalizeAnchor(id)
      if (anchors.has(norm)) {
        result.push({ line: lineNo, type: 'anchor', message: `Duplicate anchor "${norm}" (first appears on line ${anchors.get(norm)})`, raw })
      } else {
        anchors.set(norm, lineNo)
      }
    }

    lines.forEach((line, i) => {
      const lineNo = i + 1
      const anchorMatch = line.match(anchorRegex)
      if (anchorMatch) {
        addAnchor(anchorMatch[1], lineNo, line)
      }

      let m
      inlineAnchorRegex.lastIndex = 0
      while ((m = inlineAnchorRegex.exec(line)) !== null) {
        addAnchor(m[2], lineNo, line)
      }

      if (settings.checkExternal) {
        linkRegex.lastIndex = 0
        while ((m = linkRegex.exec(line)) !== null) {
          const target = m[2].trim()
          if (!target) continue
          if (/^https?:\/\//.test(target)) {
            if (/\s/.test(target)) {
              result.push({ line: lineNo, type: 'external', message: `External URL contains spaces: "${target}"`, raw: line })
            }
          } else if (/^www\./.test(target)) {
            result.push({ line: lineNo, type: 'external', message: `External URL missing protocol: "${target}"`, raw: line })
          } else if (!target.startsWith('#') && !target.startsWith('/') && !target.startsWith('mailto:') && !target.startsWith('tel:') && !target.startsWith('http') && !target.startsWith('ftp') && !target.startsWith('file:')) {
            const cleanPath = target.split('#')[0].replace(/^\//, '')
            if (!cleanPath) continue
            const parts = cleanPath.split('/')
            const name = parts[parts.length - 1]
            const hasExtension = name.includes('.')
            if (!hasExtension) {
              result.push({ line: lineNo, type: 'relative', message: `Relative link likely broken (no file extension): "${target}"`, raw: line })
            }
          }
        }
      }
    })
    return result
  }, [value, settings.checkExternal])

  const visibleIssues = showAll ? issues : issues.slice(0, 50)

  const downloadReport = useCallback(() => {
    const header = `Markdown Link Checker Report — ${new Date().toLocaleString()}`
    const body = issues.map(i => `Line ${i.line} [${i.type}]: ${i.message}`).join('\n')
    const content = `${header}\n\n${body || 'No issues found.'}\n`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('markdown-link-report.txt'))
  }, [issues])

  const copyReport = useCallback(() => {
    const body = issues.map(i => `Line ${i.line} [${i.type}]: ${i.message}`).join('\n')
    if (!body) {
      toast.error('No issues to copy.')
      return
    }
    copyWithFeedback(body)
  }, [issues])

  const clear = useCallback(() => {
    setValue('')
    setShowAll(false)
    toast.success('Cleared input.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="md-input">Markdown</Label>
        <Textarea
          id="md-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste your markdown here…"
          className="min-h-[200px] font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={clear} variant="outline" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
        {issues.length > 0 && (
          <>
            <Button onClick={copyReport} variant="outline" className="min-h-11">
              <Copy className="mr-2 h-4 w-4" /> Copy report
            </Button>
            <Button onClick={downloadReport} variant="outline" className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </>
        )}
      </div>
      <Separator />
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-medium">Issues ({issues.length})</h2>
          {issues.length === 0 && value.trim() && (
            <Badge variant="outline" className="text-green-600">All clear</Badge>
          )}
        </div>
        {issues.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {value.trim() ? 'No issues found in your markdown.' : 'Paste markdown above to start checking.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {visibleIssues.map((issue, idx) => (
              <li key={idx} className="rounded-md border border-border bg-background p-3 text-sm">
                <div className="flex items-start gap-2">
                  <Badge variant="secondary" className="mt-0.5 shrink-0">Line {issue.line}</Badge>
                  <Badge variant="outline" className="mt-0.5 shrink-0">{issue.type}</Badge>
                  <span className="break-all">{issue.message}</span>
                </div>
                <code className="mt-2 block max-h-24 overflow-auto rounded bg-muted p-2 text-xs">{issue.raw}</code>
              </li>
            ))}
          </ul>
        )}
        {issues.length > 50 && !showAll && (
          <Button variant="ghost" className="min-h-11 w-full" onClick={() => setShowAll(true)}>
            Show all {issues.length} issues
          </Button>
        )}
      </div>
    </div>
  )
}