'use client'

// Case Study Condenser — condenses a long project description into a 3-line
// case study (challenge/solution/result) using plain sentence extraction.
// Everything runs in this tab; no text ever leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const MIN_INPUT = 50

function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[\.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function detectMetrics(line: string): string {
  return line.replace(
    /([$€£]\s?\d+(?:[.,]\d+)?%?|\d+(?:[.,]\d+)?%|\d+(?:[.,]\d+)?\s?(?:x|×|hrs?|hours?|days?|weeks?|months?|minutes?|min|secs?|seconds?|users?|people|clients?|revenue|cost|savings|reduction|increase|decrease|faster|slower|more|less))/gi,
    (m) => `**${m}**`
  )
}

function buildCaseStudy(input: string): string {
  const sentences = splitSentences(input)
  if (sentences.length === 0) return ''

  const challenge = sentences[0]
  let solution = sentences[1] ?? ''
  let result = sentences[2] ?? ''

  if (sentences.length >= 4) {
    solution = sentences.slice(1, 3).join(' ')
    result = sentences.slice(3, 5).join(' ')
  } else if (sentences.length === 3) {
    solution = sentences[1]
    result = sentences[2]
  } else if (sentences.length === 2) {
    solution = sentences[1]
    result = 'The project delivered measurable results.'
  } else {
    solution = 'We built and shipped a solution tailored to the client\'s needs.'
    result = 'The project delivered measurable results.'
  }

  return [
    `Challenge: ${detectMetrics(challenge)}`,
    `Solution: ${detectMetrics(solution)}`,
    `Result: ${detectMetrics(result)}`,
  ].join('\n')
}

export function PortfolioCaseStudyCondenserTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  useToolSettings('portfolio-case-study-condenser', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste a project description first.')
      return
    }
    if (trimmed.length < MIN_INPUT) {
      setOutput(trimmed)
      toast.info('Input is short — showing it as-is.')
      return
    }
    setOutput(buildCaseStudy(trimmed))
  }, [input])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Condense something first.')
      return
    }
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'case-study.txt')
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="case-study-input">Project description, quote, or outline</Label>
        <Textarea
          id="case-study-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your long project description here…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Condense</Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="case-study-output">Condensed case study</Label>
          <pre
            id="case-study-output"
            className="whitespace-pre-wrap rounded-md border bg-background p-3 text-sm leading-relaxed"
          >
            {output.replace(/\*\*/g, '')}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={() => copyWithFeedback(output)}>Copy</Button>
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={handleDownload}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
