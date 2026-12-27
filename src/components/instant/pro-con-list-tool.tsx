'use client'

// Pro/Con List — weigh decisions with weighted pros and cons and a scored
// verdict. All computation happens on-device; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface Item {
  id: number
  text: string
  side: 'pro' | 'con'
  weight: number
}

export function ProConListTool() {
  const [settings, set] = useToolSettings('pro-con-list', DEFAULTS)
  const [items, setItems] = useState<Item[]>([])
  const [text, setText] = useState('')
  const [side, setSide] = useState<'pro' | 'con'>('pro')
  const [weight, setWeight] = useState('3')

  const addItem = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Enter a pro or con first.')
      return
    }
    const w = parseInt(weight, 10)
    const safeWeight = isNaN(w) || w < 1 || w > 5 ? 3 : w
    setItems((prev) => [
      ...prev,
      { id: Date.now(), text: trimmed, side, weight: safeWeight },
    ])
    setText('')
  }, [text, side, weight])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setItems([])
  }, [])

  const proScore = items.filter((i) => i.side === 'pro').reduce((s, i) => s + i.weight, 0)
  const conScore = items.filter((i) => i.side === 'con').reduce((s, i) => s + i.weight, 0)
  const total = proScore + conScore
  const proPct = total === 0 ? 0 : Math.round((proScore / total) * 100)
  const conPct = total === 0 ? 0 : Math.round((conScore / total) * 100)

  let verdict = 'Add items to see a verdict.'
  if (items.length > 0) {
    if (proScore > conScore) verdict = 'Pros outweigh cons — go for it.'
    else if (conScore > proScore) verdict = 'Cons outweigh pros — reconsider.'
    else verdict = 'It is a tie — trust your gut.'
  }

  const buildResult = useCallback(() => {
    const lines = ['Pro/Con Analysis', '===============', '']
    lines.push('PROS')
    items.filter((i) => i.side === 'pro').forEach((i) => {
      lines.push(`  [${i.weight}] ${i.text}`)
    })
    lines.push(`Subtotal: ${proScore}`)
    lines.push('')
    lines.push('CONS')
    items.filter((i) => i.side === 'con').forEach((i) => {
      lines.push(`  [${i.weight}] ${i.text}`)
    })
    lines.push(`Subtotal: ${conScore}`)
    lines.push('')
    lines.push(`Total score: ${proScore} pro vs ${conScore} con`)
    lines.push(`Pro share: ${proPct}% | Con share: ${conPct}%`)
    lines.push(`Verdict: ${verdict}`)
    return lines.join('\n')
  }, [items, proScore, conScore, proPct, conPct, verdict])

  const handleCopy = useCallback(async () => {
    if (items.length === 0) {
      toast.error('Add at least one item first.')
      return
    }
    const ok = await copyWithFeedback(buildResult())
    if (!ok) toast.error('Copy failed.')
  }, [items, buildResult])

  const handleDownload = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one item first.')
      return
    }
    const blob = new Blob([buildResult()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'pro-con-list.txt')
  }, [items, buildResult])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your lists never leave your device." />

      <Card>
        <CardContent className="space-y-3 pt-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="item-text">Item</Label>
              <Input
                id="item-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addItem()
                }}
                placeholder="e.g. Higher salary"
                className="min-h-11"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="side-select">Type</Label>
                <Select value={side} onValueChange={(v) => setSide(v as 'pro' | 'con')}>
                  <SelectTrigger id="side-select" className="min-h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="con">Con</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight-select">Weight</Label>
                <Select value={weight} onValueChange={setWeight}>
                  <SelectTrigger id="weight-select" className="min-h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="min-h-8">Pros: {proScore} ({proPct}%)</Badge>
              <Badge variant="secondary" className="min-h-8">Cons: {conScore} ({conPct}%)</Badge>
              <Badge className="min-h-8 bg-primary text-primary-foreground">{verdict}</Badge>
            </div>
            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-md border p-2">
                  <Badge variant={item.side === 'pro' ? 'default' : 'outline'} className="min-h-7 w-12 justify-center">
                    {item.side}
                  </Badge>
                  <span className="flex-1 text-sm break-words">{item.text}</span>
                  <Badge variant="secondary" className="min-h-7 w-10 justify-center">
                    {item.weight}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 min-w-11"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.text}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" onClick={handleCopy}>Copy Result</Button>
              <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download .txt</Button>
              <TwoStepClear
                question="Clear all items?"
                onErase={clearAll}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}