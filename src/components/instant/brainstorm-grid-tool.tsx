'use client'

// Brainstorm Grid — applies the SCAMPER creative-thinking framework to any prompt
// and renders a grid of category prompts with sample ideas. All generation happens
// in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Lightbulb } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const SCAMPER = [
  { key: 'Substitute', verb: 'Substitute', question: 'What can be replaced with something else?', hint: 'Swap a material, a person, or an ingredient with an alternative.' },
  { key: 'Combine', verb: 'Combine', question: 'What can be merged or blended together?', hint: 'Merge two features, two products, or two audiences into one.' },
  { key: 'Adapt', verb: 'Adapt', question: 'What can be borrowed from another context?', hint: 'Take a solution from a different industry and apply it here.' },
  { key: 'Modify', verb: 'Modify', question: 'What can be enlarged, shrunk, or changed?', hint: 'Change the scale, the shape, or the speed of the current idea.' },
  { key: 'Put to another use', verb: 'Put to another use', question: 'How else could this be used?', hint: 'Find a new audience or a new scenario for the existing concept.' },
  { key: 'Eliminate', verb: 'Eliminate', question: 'What can be removed or simplified?', hint: 'Cut a feature, a step, or a part to make it leaner.' },
  { key: 'Reverse', verb: 'Reverse', question: 'What can be flipped or turned upside down?', hint: 'Reverse the order, the roles, or the direction of the process.' },
]

export function BrainstormGridTool() {
  const [prompt, setPrompt] = useState('')
  const settings = useToolSettings('brainstorm-grid-settings-v1', { showHints: true })

  const grid = useMemo(() => {
    if (!prompt.trim()) return []
    const safePrompt = prompt.trim()
    return SCAMPER.map((c) => ({
      ...c,
      idea: settings.showHints ? `${c.hint} For example, “${safePrompt}” could be explored this way.` : c.hint,
    }))
  }, [prompt, settings.showHints])

  const handleCopy = useCallback(() => {
    if (!grid.length) {
      toast.error('Enter a topic or product first.')
      return
    }
    const text = grid
      .map((c) => `${c.verb} — ${c.question}\n  ${c.idea}`)
      .join('\n\n')
    copyWithFeedback(text)
  }, [grid])

  const handleDownload = useCallback(() => {
    if (!grid.length) {
      toast.error('Enter a topic or product first.')
      return
    }
    const text = `Brainstorm Grid for: ${prompt.trim()}\n\n` + grid
      .map((c) => `${c.verb} — ${c.question}\n  ${c.idea}`)
      .join('\n\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'brainstorm-grid.txt')
  }, [grid, prompt])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="prompt">Your product or topic</Label>
        <Textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. a reusable water bottle"
          className="min-h-24"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} variant="outline" className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy grid
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>
      {grid.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {grid.map((c) => (
            <Card key={c.key}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-muted-foreground" />
                  <Badge variant="secondary">{c.verb}</Badge>
                </div>
                <p className="text-sm font-medium">{c.question}</p>
                <p className="text-sm text-muted-foreground">{c.idea}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
