'use client'

// Pro/Con List — weigh decisions with weighted pros and cons and a scored verdict.
// Everything is computed locally in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Item { id: number; text: string; weight: number }

const WEIGHTS = [1, 2, 3, 4, 5]

export function ProConListTool() {
  const [pros, setPros] = useState<Item[]>([])
  const [cons, setCons] = useState<Item[]>([])
  const [proText, setProText] = useState('')
  const [conText, setConText] = useState('')
  const [proWeight, setProWeight] = useState(3)
  const [conWeight, setConWeight] = useState(3)
  const [settings, setSettings] = useToolSettings('pro-con-list', { title: 'My Decision' })

  const addItem = useCallback((list: 'pro' | 'con') => {
    const text = list === 'pro' ? proText.trim() : conText.trim()
    const weight = list === 'pro' ? proWeight : conWeight
    if (!text) {
      toast.error('Type a point first.')
      return
    }
    if (text.length > 500) {
      toast.error('Keep each point under 500 characters.')
      return
    }
    const item = { id: Date.now() + Math.random(), text, weight }
    if (list === 'pro') {
      setPros(p => [...p, item])
      setProText('')
    } else {
      setCons(c => [...c, item])
      setConText('')
    }
  }, [proText, conText, proWeight, conWeight])

  const removeItem = useCallback((list: 'pro' | 'con', id: number) => {
    if (list === 'pro') setPros(p => p.filter(i => i.id !== id))
    else setCons(c => c.filter(i => i.id !== id))
  }, [])

  const updateWeight = useCallback((list: 'pro' | 'con', id: number, weight: number) => {
    const upd = (items: Item[]) => items.map(i => i.id === id ? { ...i, weight } : i)
    if (list === 'pro') setPros(upd)
    else setCons(upd)
  }, [])

  const { proScore, conScore, verdict, margin } = useMemo(() => {
    const ps = pros.reduce((s, i) => s + i.weight, 0)
    const cs = cons.reduce((s, i) => s + i.weight, 0)
    if (ps === 0 && cs === 0) return { proScore: 0, conScore: 0, verdict: 'Add points to see a verdict', margin: 0 }
    if (ps > cs) return { proScore: ps, conScore: cs, verdict: 'Pros win', margin: ps - cs }
    if (cs > ps) return { proScore: ps, conScore: cs, verdict: 'Cons win', margin: cs - ps }
    return { proScore: ps, conScore: cs, verdict: 'Tie', margin: 0 }
  }, [pros, cons])

  const renderList = (list: 'pro' | 'con') => {
    const items = list === 'pro' ? pros : cons
    const text = list === 'pro' ? proText : conText
    const setText = list === 'pro' ? setProText : setConText
    const weight = list === 'pro' ? proWeight : conWeight
    const setWeight = list === 'pro' ? setProWeight : setConWeight
    return (
      <div className="space-y-2">
        <Label htmlFor={list === 'pro' ? 'pro-input' : 'con-input'}>{list === 'pro' ? 'Pros' : 'Cons'}</Label>
        <div className="flex gap-2">
          <Input
            id={list === 'pro' ? 'pro-input' : 'con-input'}
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') addItem(list) }}
            placeholder={list === 'pro' ? 'Add a pro…' : 'Add a con…'}
            className="min-h-11 flex-1"
          />
          <Select value={String(weight)} onValueChange={v => setWeight(Number(v))} aria-label="Weight">
            {WEIGHTS.map(w => (
              <option key={w} value={String(w)}>{w}</option>
            ))}
          </Select>
          <Button onClick={() => addItem(list)} className="min-h-11" aria-label={`Add ${list}`}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {items.length > 0 && (
          <ul className="space-y-1">
            {items.map(item => (
              <li key={item.id} className="flex items-center gap-2 rounded-md border border-border p-2">
                <span className="flex-1 break-words text-sm">{item.text}</span>
                <select
                  value={item.weight}
                  onChange={e => updateWeight(list, item.id, Number(e.target.value))}
                  className="min-h-11 rounded-md border bg-background px-2 text-sm"
                  aria-label={`Weight for ${item.text}`}
                >
                  {WEIGHTS.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => removeItem(list, item.id)}
                  aria-label={`Remove ${item.text}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  const downloadList = useCallback(() => {
    const lines = [
      settings.title,
      `Verdict: ${verdict} (margin ${margin})`,
      '',
      'PROS:',
      ...pros.map(p => `  [${p.weight}] ${p.text}`),
      '',
      'CONS:',
      ...cons.map(c => `  [${c.weight}] ${c.text}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(`${settings.title}.txt`))
  }, [settings.title, verdict, margin, pros, cons])

  const copyList = useCallback(() => {
    const lines = [
      settings.title,
      `Verdict: ${verdict} (margin ${margin})`,
      '',
      'PROS:',
      ...pros.map(p => `  [${p.weight}] ${p.text}`),
      '',
      'CONS:',
      ...cons.map(c => `  [${c.weight}] ${c.text}`),
    ]
    copyWithFeedback(lines.join('\n'))
  }, [settings.title, verdict, margin, pros, cons])

  const clearAll = useCallback(() => {
    if (pros.length === 0 && cons.length === 0) {
      toast.error('Nothing to clear.')
      return
    }
    setPros([])
    setCons([])
    toast.success('List cleared.')
  }, [pros.length, cons.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="title">Decision title</Label>
        <Input
          id="title"
          value={settings.title}
          onChange={e => setSettings('title', e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {renderList('pro')}
        {renderList('con')}
      </div>
      <div className="rounded-md border border-border p-4 text-center">
        <p className="text-sm text-muted-foreground">Verdict</p>
        <p className="text-xl font-semibold">{verdict}</p>
        {proScore + conScore > 0 && (
          <p className="mt-1 text-sm text-muted-foreground">
            Pros {proScore} vs Cons {conScore} — margin {margin}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={copyList} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button onClick={downloadList} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <Button onClick={clearAll} variant="outline" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
    </div>
  )
}
