'use client'

// Brainstorm Grid — generates SCAMPER-based idea grids from a prompt.
// All logic runs in the browser; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { ideasPerCategory: 3 }

const SCAMPER = [
  { key: 'Substitute', prompt: 'What can be substituted to improve this? Consider materials, people, or processes.' },
  { key: 'Combine', prompt: 'What can be combined with this to create something new or more valuable?' },
  { key: 'Adapt', prompt: 'How can this be adapted from another context, industry, or use case?' },
  { key: 'Modify', prompt: 'What can be modified — made larger, smaller, faster, or more efficient?' },
  { key: 'Put to another use', prompt: 'What other uses could this have beyond its current purpose?' },
  { key: 'Eliminate', prompt: 'What elements could be removed or simplified without losing core value?' },
  { key: 'Reverse', prompt: 'What would happen if the process or perspective were reversed or rearranged?' },
]

export function BrainstormGridTool() {
  const [prompt, setPrompt] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('brainstorm-grid', DEFAULTS)

  const generate = useCallback(() => {
    const trimmed = prompt.trim()
    if (!trimmed) {
      toast.error('Enter a prompt or problem first.')
      return
    }

    const lines = SCAMPER.map((cat) => {
      const ideas = Array.from({ length: settings.ideasPerCategory }, (_, i) => {
        return `  ${i + 1}. ${cat.prompt}`
      })
      return `${cat.key}:\n${ideas.join('\n')}`
    })

    const header = `Brainstorm Grid for: "${trimmed}"\n\n`
    const footer = `\nGenerated with SCAMPER framework on ${new Date().toLocaleDateString()}.`
    setResult(header + lines.join('\n\n') + footer)
  }, [prompt, settings.ideasPerCategory])

  const download = useCallback(() => {
    if (!result) {
      toast.error('Generate a grid first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('brainstorm-grid', 'txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your prompt and ideas never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="brainstorm-prompt">Prompt or problem</Label>
        <Input
          id="brainstorm-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. How can we improve our coffee shop?"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ideas-per-category">Ideas per category</Label>
        <Select
          value={String(settings.ideasPerCategory)}
          onValueChange={(v) => set({ ideasPerCategory: Number(v) })}
        >
          <SelectTrigger id="ideas-per-category" className="min-h-11 w-full sm:w-40">
            <SelectValue placeholder="Select count" />
          </SelectTrigger>
          <SelectContent>
            {[2, 3, 4, 5].map((n) => (
              <SelectItem key={n} value={String(n)}>{n} ideas</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={generate} className="min-h-11 flex-1">Generate grid</Button>
        <TwoStepClear
          question="Clear the prompt and result?"
          onErase={() => { setPrompt(''); setResult('') }}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy grid
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              Download .txt
            </Button>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-md border bg-background p-4 text-sm">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}
