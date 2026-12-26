'use client'

// Text Entropy — measures Shannon entropy and character distribution of text.
// All computations happen locally with plain browser APIs; no data leaves this tab.

import { useCallback, useMemo } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextEntropyTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('text-entropy', { includeSpaces: true })

  const analysis = useMemo(() => {
    if (!text) return null
    const chars = settings.includeSpaces ? text : text.replace(/\s/g, '')
    if (!chars) return null
    const freq = new Map<string, number>()
    for (const ch of chars) {
      freq.set(ch, (freq.get(ch) || 0) + 1)
    }
    const total = chars.length
    let entropy = 0
    const dist = [...freq.entries()].map(([char, count]) => {
      const p = count / total
      entropy -= p * Math.log2(p)
      return { char, count, p }
    }).sort((a, b) => b.count - a.count)
    return { total, unique: freq.size, entropy, dist }
  }, [text, settings.includeSpaces])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste or type some text first.')
      return
    }
    toast.success('Analysis updated.')
  }, [text])

  const handleDownload = useCallback(() => {
    if (!analysis) return
    const lines = [
      `Text Entropy Analysis`,
      `Total characters: ${analysis.total}`,
      `Unique characters: ${analysis.unique}`,
      `Shannon entropy: ${analysis.entropy.toFixed(4)} bits/char`,
      '',
      'Character distribution:',
      ...analysis.dist.map(({ char, count, p }) => 
        `${JSON.stringify(char)}: ${count} (${(p * 100).toFixed(2)}%)`
      ),
    ]
    downloadBlob(lines.join('\n'), safeFilename('text-entropy-analysis.txt'), 'text/plain')
  }, [analysis])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves this page." />
      <div className="space-y-2">
        <Label htmlFor="entropy-input">Your text</Label>
        <Textarea
          id="entropy-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text here…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Analyze</Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => setText('')}
          disabled={!text}
        >
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
        {analysis && (
          <>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(
              `Entropy: ${analysis.entropy.toFixed(4)} bits/char — Total: ${analysis.total} chars — Unique: ${analysis.unique}`
            )}>
              <Copy className="mr-2 h-4 w-4" /> Copy summary
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </>
        )}
      </div>
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.includeSpaces}
            onChange={(e) => setSettings({ includeSpaces: e.target.checked })}
            className="h-4 w-4"
          />
          Include spaces
        </label>
      </div>
      {analysis && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Entropy</p>
              <p className="text-2xl font-bold">{analysis.entropy.toFixed(4)}</p>
              <p className="text-xs text-muted-foreground">bits per character</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Total characters</p>
              <p className="text-2xl font-bold">{analysis.total.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Unique characters</p>
              <p className="text-2xl font-bold">{analysis.unique.toLocaleString()}</p>
            </CardContent>
          </Card>
        </div>
      )}
      {analysis && analysis.dist.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <h3 className="mb-3 text-sm font-medium">Character distribution</h3>
            <div className="max-h-64 space-y-2 overflow-y-auto pr-2">
              {analysis.dist.slice(0, 50).map(({ char, count, p }) => (
                <div key={char} className="flex items-center gap-3">
                  <code className="w-8 text-center text-sm">{char === ' ' ? '␣' : char}</code>
                  <Progress value={p * 100} className="h-2 flex-1" />
                  <span className="w-24 text-right text-xs text-muted-foreground">
                    {count} ({(p * 100).toFixed(2)}%)
                  </span>
                </div>
              ))}
            </div>
            {analysis.dist.length > 50 && (
              <Badge variant="secondary" className="mt-3">
                Showing top 50 of {analysis.dist.length}
              </Badge>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}