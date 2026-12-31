'use client'

// Contract Renewal Tracker — tracks freelance contract end dates, shows days
// until expiry with 30/60/90-day alerts, and exports to CSV. All data stays
// in this browser via localStorage; no server involvement.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { contracts: [] as Contract[] }

interface Contract {
  id: string
  client: string
  start: string
  end: string
  notice: number
  status: 'active' | 'renewed' | 'ended'
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + 'T00:00:00')
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86400000)
}

function alertLevel(days: number): 'danger' | 'warning' | 'info' | null {
  if (days < 0) return null
  if (days <= 30) return 'danger'
  if (days <= 60) return 'warning'
  if (days <= 90) return 'info'
  return null
}

export function FreelanceContractRenewalDateTrackerTool() {
  const [settings, set] = useToolSettings('freelance-contract-renewal-date-tracker', DEFAULTS)
  const [client, setClient] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [notice, setNotice] = useState('30')

  const addContract = useCallback(() => {
    if (!client.trim()) {
      toast.error('Enter a client name.')
      return
    }
    if (!start || !end) {
      toast.error('Pick both start and end dates.')
      return
    }
    const noticeNum = parseInt(notice, 10)
    if (isNaN(noticeNum) || noticeNum < 0) {
      toast.error('Notice period must be a positive number.')
      return
    }
    const newContract: Contract = {
      id: crypto.randomUUID(),
      client: client.trim(),
      start,
      end,
      notice: noticeNum,
      status: 'active',
    }
    set({ contracts: [...settings.contracts, newContract] })
    setClient('')
    setStart('')
    setEnd('')
    setNotice('30')
    toast.success('Contract added.')
  }, [client, start, end, notice, settings.contracts, set])

  const updateStatus = useCallback((id: string, status: Contract['status']) => {
    set({ contracts: settings.contracts.map(c => c.id === id ? { ...c, status } : c) })
  }, [settings.contracts, set])

  const removeContract = useCallback((id: string) => {
    set({ contracts: settings.contracts.filter(c => c.id !== id) })
  }, [settings.contracts, set])

  const exportCsv = useCallback(() => {
    const rows = [
      ['Client', 'Start', 'End', 'Notice (days)', 'Status', 'Days until expiry'],
      ...settings.contracts.map(c => [
        c.client,
        c.start,
        c.end,
        String(c.notice),
        c.status,
        String(daysUntil(c.end)),
      ]),
    ]
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('contract-tracker.csv', 'contract-tracker.csv'))
    toast.success('CSV downloaded.')
  }, [settings.contracts])

  const sorted = useMemo(() => {
    return [...settings.contracts].sort((a, b) => a.end.localeCompare(b.end))
  }, [settings.contracts])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All contract data stays in this browser tab — nothing is sent anywhere." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="client">Client</Label>
            <Input id="client" value={client} onChange={e => setClient(e.target.value)} placeholder="Acme Corp" className="min-h-11" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="start">Start date</Label>
              <Input id="start" type="date" value={start} onChange={e => setStart(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">End date</Label>
              <Input id="end" type="date" value={end} onChange={e => setEnd(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notice">Notice period (days)</Label>
              <Input id="notice" type="number" min={0} value={notice} onChange={e => setNotice(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={addContract} className="min-h-11 flex-1">Add contract</Button>
            <Button variant="outline" onClick={exportCsv} className="min-h-11 flex-1" disabled={settings.contracts.length === 0}>Export CSV</Button>
          </div>
        </CardContent>
      </Card>

      {sorted.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">No contracts yet. Add your first one above.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map(c => {
            const days = daysUntil(c.end)
            const level = alertLevel(days)
            return (
              <Card key={c.id}>
                <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{c.client}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.start} → {c.end} · {c.notice}-day notice
                    </p>
                    <p className="text-sm">
                      {days < 0 ? (
                        <span className="text-muted-foreground">Expired {Math.abs(days)} days ago</span>
                      ) : (
                        <span>Expires in <span className="font-semibold">{days}</span> days</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {c.status === 'active' && level && (
                      <Badge variant={level === 'danger' ? 'destructive' : level === 'warning' ? 'secondary' : 'outline'}>
                        {level === 'danger' ? '≤30 days' : level === 'warning' ? '≤60 days' : '≤90 days'}
                      </Badge>
                    )}
                    <Badge variant={c.status === 'active' ? 'default' : 'secondary'}>
                      {c.status}
                    </Badge>
                    {c.status === 'active' && (
                      <>
                        <Button size="sm" variant="outline" className="min-h-11" onClick={() => updateStatus(c.id, 'renewed')}>Renewed</Button>
                        <Button size="sm" variant="outline" className="min-h-11" onClick={() => updateStatus(c.id, 'ended')}>Ended</Button>
                      </>
                    )}
                    <Button size="sm" variant="ghost" className="min-h-11" onClick={() => removeContract(c.id)}>Remove</Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {settings.contracts.length > 0 && (
        <TwoStepClear
          question="Clear all contracts?"
          onErase={() => set({ contracts: [] })}
        />
      )}
    </div>
  )
}