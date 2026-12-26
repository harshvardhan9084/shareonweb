'use client'
// Insurance Tracker — keep policies, premiums and renewal dates in one
// list. Everything stays in this tab; no data ever leaves the device.

import { useCallback, useState } from 'react'
import { CalendarClock, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Policy {
  id: string
  name: string
  type: string
  premium: string
  renewal: string
}

const STORAGE_KEY = 'insurance-list-settings-v1'

export function InsuranceListTool() {
  const [policies, setPolicies] = useState<Policy[]>([])
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [premium, setPremium] = useState('')
  const [renewal, setRenewal] = useState('')
  const [settings, setSettings] = useToolSettings(STORAGE_KEY, { policies: [] as Policy[] })

  const daysUntil = useCallback((dateStr: string) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const target = new Date(dateStr + 'T00:00:00')
    const diff = target.getTime() - today.getTime()
    return Math.ceil(diff / 86400000)
  }, [])

  const addPolicy = useCallback(() => {
    if (!name.trim() || !renewal) {
      toast.error('Please add a policy name and a renewal date.')
      return
    }
    const newPolicy: Policy = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type: type.trim() || 'General',
      premium: premium.trim() || '—',
      renewal,
    }
    const updated = [...policies, newPolicy]
    setPolicies(updated)
    setSettings({ policies: updated })
    setName('')
    setType('')
    setPremium('')
    setRenewal('')
    toast.success('Policy added.')
  }, [name, type, premium, renewal, policies, settings])

  const removePolicy = useCallback((id: string) => {
    const updated = policies.filter((p) => p.id !== id)
    setPolicies(updated)
    setSettings({ policies: updated })
    toast.success('Policy removed.')
  }, [policies, settings])

  const download = useCallback(() => {
    if (policies.length === 0) {
      toast.error('Add at least one policy first.')
      return
    }
    const blob = new Blob([JSON.stringify(policies, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('insurance-policies.json'))
  }, [policies])

  const sorted = [...policies].sort((a, b) => a.renewal.localeCompare(b.renewal))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="policy-name">Policy name</Label>
          <Input id="policy-name" placeholder="e.g. Auto insurance" value={name} onChange={(e) => setName(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="policy-type">Type</Label>
          <Input id="policy-type" placeholder="e.g. Home, Health" value={type} onChange={(e) => setType(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="policy-premium">Premium</Label>
          <Input id="policy-premium" placeholder="e.g. $120/mo" value={premium} onChange={(e) => setPremium(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="policy-renewal">Renewal date</Label>
          <Input id="policy-renewal" type="date" value={renewal} onChange={(e) => setRenewal(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={addPolicy} className="min-h-11 flex-1">
          <Plus className="mr-2 h-4 w-4" /> Add policy
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download list
        </Button>
      </div>
      {sorted.length > 0 && (
        <div className="space-y-2">
          {sorted.map((p) => {
            const days = daysUntil(p.renewal)
            const isPast = days < 0
            return (
              <div key={p.id} className="flex flex-col gap-2 rounded-lg border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {p.type} · {p.premium}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={isPast ? 'secondary' : days <= 30 ? 'default' : 'outline'}>
                    <CalendarClock className="mr-1 h-3 w-3" />
                    {isPast ? `Overdue by ${Math.abs(days)}d` : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days}d`}
                  </Badge>
                  <Button variant="ghost" size="sm" className="min-h-11 min-w-11" onClick={() => removePolicy(p.id)} aria-label={`Delete ${p.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}