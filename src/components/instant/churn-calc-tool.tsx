'use client'

// Churn Calculator — computes monthly churn, retention and LTV from subscriber
// data. All math happens in the browser; no data is sent anywhere.

import { useCallback, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface MonthInput {
  start: string
  lost: string
  arpu: string
}

interface ResultRow {
  label: string
  value: string
}

const emptyMonth: MonthInput = { start: '', lost: '', arpu: '' }

function calcMonth(m: MonthInput): ResultRow[] | null {
  const start = Number(m.start)
  const lost = Number(m.lost)
  const arpu = Number(m.arpu)
  if (!m.start || !m.lost || !m.arpu || !Number.isFinite(start) || !Number.isFinite(lost) || !Number.isFinite(arpu) || start <= 0 || lost < 0 || arpu < 0 || lost > start) {
    return null
  }
  const churn = (lost / start) * 100
  const retention = 100 - churn
  const ltv = retention > 0 ? arpu / (churn / 100) : arpu
  return [
    { label: 'Churn rate', value: `${churn.toFixed(2)}%` },
    { label: 'Retention rate', value: `${retention.toFixed(2)}%` },
    { label: 'LTV (per subscriber)', value: `$${ltv.toFixed(2)}` },
  ]
}

export function ChurnCalcTool() {
  const [month1, setMonth1] = useState<MonthInput>(emptyMonth)
  const [month2, setMonth2] = useState<MonthInput>(emptyMonth)
  const [activeTab, setActiveTab] = useState('single')
  const [settings, setSettings] = useToolSettings('churn-calc', { showCompare: false })

  const setField = useCallback((setter: (m: MonthInput) => void, field: keyof MonthInput, value: string) => {
    setter({ ...month1, [field]: value })
  }, [month1])

  const results1 = calcMonth(month1)
  const results2 = calcMonth(month2)
  const canCompare = activeTab === 'compare' && results1 && results2

  const run = useCallback(() => {
    if (!results1) {
      toast.error('Enter valid numbers for month 1 — lost can\'t exceed starting subscribers.')
      return
    }
    if (activeTab === 'compare' && !results2) {
      toast.error('Enter valid numbers for month 2 too.')
      return
    }
    toast.success('Calculated — churn, retention and LTV are ready.')
  }, [results1, results2, activeTab])

  const resultText = useCallback((rows: ResultRow[]) => {
    return rows.map((r) => `${r.label}: ${r.value}`).join('\n')
  }, [])

  const copyResults = useCallback(() => {
    if (!results1) return
    const text = canCompare
      ? `Month 1\n${resultText(results1)}\n\nMonth 2\n${resultText(results2!)}`
      : resultText(results1)
    copyWithFeedback(text)
  }, [results1, results2, canCompare, resultText])

  const downloadResults = useCallback(() => {
    if (!results1) return
    const text = canCompare
      ? `Month 1\n${resultText(results1)}\n\nMonth 2\n${resultText(results2!)}`
      : resultText(results1)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('churn-results.txt'))
  }, [results1, results2, canCompare, resultText])

  const renderMonth = (label: string, month: MonthInput, setter: (m: MonthInput) => void, results: ResultRow[] | null) => (
    <div className="space-y-4">
      <h3 className="text-sm font-medium">{label}</h3>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor={`${label}-start`}>Starting subscribers</Label>
          <Input
            id={`${label}-start`}
            type="number"
            min="0"
            placeholder="e.g. 1000"
            value={month.start}
            onChange={(e) => setter({ ...month, start: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${label}-lost`}>Lost subscribers</Label>
          <Input
            id={`${label}-lost`}
            type="number"
            min="0"
            placeholder="e.g. 50"
            value={month.lost}
            onChange={(e) => setter({ ...month, lost: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${label}-arpu`}>Revenue per subscriber ($)</Label>
          <Input
            id={`${label}-arpu`}
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 10.00"
            value={month.arpu}
            onChange={(e) => setter({ ...month, arpu: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>
      {results && (
        <div className="space-y-3">
          {results.map((r) => (
            <div key={r.label} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{r.label}</span>
                <span className="font-medium">{r.value}</span>
              </div>
              <Progress
                value={r.label === 'Churn rate' ? Number(r.value.replace('%', '')) : 100 - Number(r.value.replace('%', ''))}
                className="h-2"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your subscriber numbers never leave this device." />
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="single" className="min-h-11">Single month</TabsTrigger>
          <TabsTrigger value="compare" className="min-h-11">Compare months</TabsTrigger>
        </TabsList>
        <TabsContent value="single" className="space-y-4 pt-4">
          {renderMonth('Month 1', month1, setMonth1, results1)}
        </TabsContent>
        <TabsContent value="compare" className="space-y-6 pt-4">
          {renderMonth('Month 1', month1, setMonth1, results1)}
          <div className="border-t pt-4">
            {renderMonth('Month 2', month2, setMonth2, results2)}
          </div>
          {canCompare && (
            <Card>
              <CardContent className="pt-6">
                <div className="grid gap-2 text-sm sm:grid-cols-3">
                  <div className="text-muted-foreground">Churn change</div>
                  <div className="font-medium">
                    {(() => {
                      const c1 = Number(results1[0].value.replace('%', ''))
                      const c2 = Number(results2![0].value.replace('%', ''))
                      const diff = c2 - c1
                      return `${diff > 0 ? '+' : ''}${diff.toFixed(2)}%`
                    })()}
                  </div>
                  <div className="text-xs text-muted-foreground">month 2 vs month 1</div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
        {results1 && (
          <>
            <Button variant="outline" onClick={copyResults} className="min-h-11">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" onClick={downloadResults} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </>
        )}
      </div>
      {settings.showCompare && results1 && results2 && (
        <p className="text-xs text-muted-foreground">Both months show healthy retention — keep it up.</p>
      )}
    </div>
  )
}
