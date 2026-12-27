'use client'

// Character Set Counter — counts letters, digits, symbols and scripts in a
// document. All analysis happens locally in the browser using Unicode data.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, PrivacyStrip, PasteButton, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { showPercentages: true }

const SCRIPT_RANGES: Array<{ name: string; regex: RegExp }> = [
  { name: 'Latin', regex: /[\u0041-\u005A\u0061-\u007A\u00C0-\u00FF\u0100-\u017F]/ },
  { name: 'Cyrillic', regex: /[\u0400-\u04FF]/ },
  { name: 'Greek', regex: /[\u0370-\u03FF]/ },
  { name: 'Arabic', regex: /[\u0600-\u06FF]/ },
  { name: 'Hebrew', regex: /[\u0590-\u05FF]/ },
  { name: 'CJK', regex: /[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/ },
  { name: 'Devanagari', regex: /[\u0900-\u097F]/ },
  { name: 'Thai', regex: /[\u0E00-\u0E7F]/ },
]

function categorizeChar(ch: string): string {
  if (/\s/.test(ch)) return 'Spaces'
  if (/[0-9]/.test(ch)) return 'Digits'
  if (/[\p{L}]/u.test(ch)) return 'Letters'
  if (/[\p{P}]/u.test(ch)) return 'Punctuation'
  if (/[\p{S}]/u.test(ch)) return 'Symbols'
  if (/[\p{M}]/u.test(ch)) return 'Marks'
  if (/[\p{Z}]/u.test(ch)) return 'Separators'
  return 'Other'
}

function detectScripts(text: string): string[] {
  const found = new Set<string>()
  for (const ch of text) {
    if (!/[\p{L}]/u.test(ch)) continue
    for (const script of SCRIPT_RANGES) {
      if (script.regex.test(ch)) {
        found.add(script.name)
        break
      }
    }
  }
  return Array.from(found)
}

export function CharsetCounterTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('charset-counter', DEFAULTS)

  const analysis = useMemo(() => {
    const categories: Record<string, number> = {}
    let total = 0
    for (const ch of text) {
      const cat = categorizeChar(ch)
      categories[cat] = (categories[cat] || 0) + 1
      total++
    }
    const scripts = detectScripts(text)
    const bytes = new TextEncoder().encode(text).length
    return { categories, total, scripts, bytes }
  }, [text])

  const categoryOrder = ['Letters', 'Digits', 'Punctuation', 'Symbols', 'Spaces', 'Marks', 'Separators', 'Other']
  const activeCategories = categoryOrder.filter((c) => (analysis.categories[c] || 0) > 0)

  const handlePaste = useCallback((pasted: string) => {
    setText(pasted)
    toast.success('Text pasted')
  }, [])

  const handleCopy = useCallback(async () => {
    const lines = [
      'Character Set Counter Report',
      `Total characters: ${analysis.total}`,
      `Total bytes: ${analysis.bytes}`,
      '',
      'Categories:',
      ...activeCategories.map((c) => `  ${c}: ${analysis.categories[c]}`),
      '',
      `Scripts detected: ${analysis.scripts.join(', ') || 'none'}`,
    ]
    await copyWithFeedback(lines.join('\n'))
  }, [analysis, activeCategories])

  const reportBlob = useMemo(() => {
    const report = {
      totalCharacters: analysis.total,
      totalBytes: analysis.bytes,
      categories: analysis.categories,
      scripts: analysis.scripts,
    }
    return new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
  }, [analysis])

  const clearAll = useCallback(() => {
    setText('')
    toast.success('Cleared')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All analysis happens in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="charset-input">Your text</Label>
          <PasteButton target="text input" onPaste={handlePaste} />
        </div>
        <Textarea
          id="charset-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste text here…"
          className="min-h-32 min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy} disabled={!text}>
          Copy report
        </Button>
        <DownloadAllButton
          files={[{ name: safeFilename('charset-report.json'), blob: reportBlob }]}
          archiveName="charset-report.zip"
        />
        <Button variant="ghost" size="sm" className="min-h-11" onClick={clearAll} disabled={!text}>
          Clear
        </Button>
      </div>

      {text && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Category breakdown</h3>
                <Badge variant="secondary">{analysis.total} chars</Badge>
              </div>
              {activeCategories.map((cat) => {
                const count = analysis.categories[cat]
                const percent = analysis.total > 0 ? Math.round((count / analysis.total) * 100) : 0
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{cat}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                    {settings.showPercentages && <Progress value={percent} className="h-2" />}
                  </div>
                )
              })}
              {activeCategories.length === 0 && <p className="text-sm text-muted-foreground">No characters yet.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-4">
              <h3 className="text-sm font-medium">Scripts detected</h3>
              <div className="flex flex-wrap gap-2">
                {analysis.scripts.map((script) => (
                  <Badge key={script} variant="outline">{script}</Badge>
                ))}
                {analysis.scripts.length === 0 && <p className="text-sm text-muted-foreground">No letters found.</p>}
              </div>
              <div className="pt-2 text-sm text-muted-foreground">
                Bytes: <span className="font-medium text-foreground">{analysis.bytes}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
