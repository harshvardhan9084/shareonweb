'use client'

// FAQ Builder — compose clean FAQ sections with consistent formatting.
// Everything runs in this tab; no data is ever sent anywhere.

import { useCallback, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface FaqItem {
  q: string
  a: string
}

export function FaqBuilderTool() {
  const [settings, setSettings] = useToolSettings('faq-builder', {
    headingStyle: 'h2',
  })

  const [items, setItems] = useState<FaqItem[]>([])
  const [q, setQ] = useState('')
  const [a, setA] = useState('')

  const addItem = useCallback(() => {
    const question = q.trim()
    const answer = a.trim()
    if (!question || !answer) {
      toast.error('Both question and answer are required.')
      return
    }
    setItems((prev) => [...prev, { q: question, a: answer }])
    setQ('')
    setA('')
  }, [q, a])

  const removeItem = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const moveItem = useCallback((index: number, direction: -1 | 1) => {
    setItems((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }, [])

  const buildOutput = useCallback(() => {
    const heading = settings.headingStyle === 'h2' ? '##' : '# '
    return items
      .map((item) => `${heading} ${item.q}\n\n${item.a}`)
      .join('\n\n')
  }, [items, settings.headingStyle])

  const copyAll = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one Q&A pair first.')
      return
    }
    copyWithFeedback(buildOutput())
  }, [items, buildOutput])

  const download = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one Q&A pair first.')
      return
    }
    const blob = new Blob([buildOutput()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('faq.txt'))
  }, [items, buildOutput])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="faq-q">Question</Label>
        <Input
          id="faq-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Do you offer refunds?"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="faq-a">Answer</Label>
        <Textarea
          id="faq-a"
          value={a}
          onChange={(e) => setA(e.target.value)}
          placeholder="e.g. Yes, we offer a 30-day money-back guarantee."
          className="min-h-24"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={addItem} className="min-h-11 flex-1">
          <Plus className="mr-2 size-4" />
          Add to FAQ
        </Button>
        <Select
          value={settings.headingStyle}
          onValueChange={(v: string) => setSettings({ headingStyle: v })}
        >
          <SelectTrigger className="min-h-11 sm:w-44">
            <SelectValue placeholder="Heading style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="h2">H2 headings</SelectItem>
            <SelectItem value="h3">H3 headings</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item, index) => (
            <div key={index} className="rounded-md border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium">{item.q}</p>
                  <p className="text-sm text-muted-foreground">{item.a}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 min-w-11 p-0"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                  >
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 min-w-11 p-0"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === items.length - 1}
                    aria-label="Move down"
                  >
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 min-w-11 p-0"
                    onClick={() => removeItem(index)}
                    aria-label="Remove item"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={copyAll} className="min-h-11 flex-1" disabled={items.length === 0}>
          <Copy className="mr-2 size-4" />
          Copy FAQ
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1" disabled={items.length === 0}>
          <Download className="mr-2 size-4" />
          Download .txt
        </Button>
      </div>

      {items.length > 0 && (
        <div className="rounded-md border bg-background p-3">
          <p className="mb-2 text-sm font-medium">Preview</p>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-sm">
            {buildOutput()}
          </pre>
        </div>
      )}
    </div>
  )
}
