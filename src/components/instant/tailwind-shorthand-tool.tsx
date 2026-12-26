'use client'

// Tailwind Class Sorter — sorts and deduplicates Tailwind class lists by layer
// order. Everything runs in the browser; no server involved.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const LAYER_ORDER = ['base', 'components', 'utilities']
const PREFIX_TO_LAYER: Array<[string, number]> = [
  ['tw-', 0],
  ['group-', 1],
  ['peer-', 1],
  ['dark:', 2],
  ['sm:', 2],
  ['md:', 2],
  ['lg:', 2],
  ['xl:', 2],
  ['2xl:', 2],
  ['hover:', 2],
  ['focus:', 2],
  ['active:', 2],
  ['disabled:', 2],
  ['first:', 2],
  ['last:', 2],
  ['odd:', 2],
  ['even:', 2],
  ['visited:', 2],
  ['checked:', 2],
  ['focus-within:', 2],
  ['focus-visible:', 2],
  ['motion-safe:', 2],
  ['motion-reduce:', 2],
  ['aria-', 2],
  ['data-', 2],
]

function layerIndex(cls: string): number {
  for (const [prefix, idx] of PREFIX_TO_LAYER) {
    if (cls.startsWith(prefix)) return idx
  }
  return 2
}

function sortClasses(classes: string[]): string {
  const seen = new Set<string>()
  const unique: string[] = []
  for (const cls of classes) {
    if (!cls || seen.has(cls)) continue
    seen.add(cls)
    unique.push(cls)
  }
  unique.sort((a, b) => {
    const la = layerIndex(a)
    const lb = layerIndex(b)
    if (la !== lb) return la - lb
    return a.localeCompare(b)
  })
  return unique.join(' ')
}

export function TailwindShorthandTool() {
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('tailwind-shorthand', { live: true })

  const result = useMemo(() => {
    if (!input.trim()) return ''
    const parts = input.trim().split(/\s+/)
    return sortClasses(parts)
  }, [input])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('tailwind-classes.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your classes never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="tailwind-input">Tailwind classes</Label>
        <Textarea
          id="tailwind-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. p-4 bg-blue-500 text-white hover:bg-blue-600 p-4"
          className="min-h-32 min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            if (!result) {
              toast.error('Paste some classes first.')
              return
            }
            setInput(result)
          }}
          className="min-h-11"
        >
          Sort
        </Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11">
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <code className="block whitespace-pre-wrap break-words rounded-md border bg-background p-3 text-sm">
            {result}
          </code>
        </div>
      )}
    </div>
  )
}