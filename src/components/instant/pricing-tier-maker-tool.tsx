'use client'

// Pricing Tier Designer — build good/better/best pricing tiers with feature
// mapping. Everything runs locally in this tab; nothing is uploaded.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Tier = { name: string; price: string }
type Feature = { label: string; tiers: [boolean, boolean, boolean] }

const defaultTiers: Tier[] = [
  { name: 'Good', price: '9' },
  { name: 'Better', price: '19' },
  { name: 'Best', price: '39' },
]

const defaultFeatures: Feature[] = [
  { label: 'Basic support', tiers: [true, true, true] },
  { label: 'Advanced analytics', tiers: [false, true, true] },
  { label: 'Priority support', tiers: [false, false, true] },
]

export function PricingTierMakerTool() {
  const [settings, setSettings] = useToolSettings('pricing-tier-maker', {
    tiers: defaultTiers,
    features: defaultFeatures,
  })
  const [tiers, setTiers] = useState<Tier[]>(settings.tiers)
  const [features, setFeatures] = useState<Feature[]>(settings.features)

  const tierChange = useCallback((i: number, field: 'name' | 'price', value: string) => {
    setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, [field]: value } : t)))
  }, [])

  const featureChange = useCallback((i: number, label: string) => {
    setFeatures((prev) => prev.map((f, idx) => (idx === i ? { ...f, label } : f)))
  }, [])

  const toggleFeatureTier = useCallback((fIdx: number, tIdx: number) => {
    setFeatures((prev) =>
      prev.map((f, idx) =>
        idx === fIdx
          ? {
              ...f,
              tiers: f.tiers.map((v, ti) => (ti === tIdx ? !v : v)) as [boolean, boolean, boolean],
            }
          : f,
      ),
    )
  }, [])

  const addFeature = useCallback(() => {
    setFeatures((prev) => [...prev, { label: '', tiers: [false, false, false] }])
  }, [])

  const removeFeature = useCallback((i: number) => {
    setFeatures((prev) => prev.filter((_, idx) => idx !== i))
  }, [])

  const buildText = useCallback(() => {
    const header = ['Feature', ...tiers.map((t) => `${t.name || 'Tier'} · $${t.price || '0'}`)].join(' | ')
    const rows = features.map((f) => [f.label || 'Untitled', ...f.tiers.map((v) => (v ? 'Yes' : '—'))].join(' | '))
    return [header, ...rows].join('\n')
  }, [tiers, features])

  const copyAll = useCallback(() => {
    const text = buildText()
    if (!features.length) {
      toast.error('Add at least one feature first.')
      return
    }
    copyWithFeedback(text)
  }, [buildText, features.length])

  const download = useCallback(() => {
    const text = buildText()
    if (!features.length) {
      toast.error('Add at least one feature first.')
      return
    }
    downloadBlob(new Blob([text], { type: 'text/plain' }), safeFilename('pricing-tiers.txt'))
  }, [buildText, features.length])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div>
        <Label className="mb-2 block">Tiers</Label>
        <div className="grid grid-cols-3 gap-2">
          {tiers.map((tier, i) => (
            <div key={i} className="space-y-2">
              <Input
                aria-label={`Tier ${i + 1} name`}
                value={tier.name}
                onChange={(e) => tierChange(i, 'name', e.target.value)}
                placeholder={`Tier ${i + 1}`}
                className="min-h-11"
              />
              <div className="flex items-center gap-1">
                <span className="text-muted-foreground">$</span>
                <Input
                  aria-label={`Tier ${i + 1} price`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={tier.price}
                  onChange={(e) => tierChange(i, 'price', e.target.value)}
                  placeholder="0"
                  className="min-h-11"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <Label>Features</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addFeature}>
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
        </div>
        <div className="space-y-2">
          {features.map((feature, fIdx) => (
            <div key={fIdx} className="rounded-md border p-3">
              <div className="flex items-center gap-2">
                <Input
                  aria-label={`Feature ${fIdx + 1} label`}
                  value={feature.label}
                  onChange={(e) => featureChange(fIdx, e.target.value)}
                  placeholder="Feature name"
                  className="min-h-11 flex-1"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => removeFeature(fIdx)}
                  aria-label={`Remove feature ${fIdx + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {tiers.map((tier, tIdx) => (
                  <label key={tIdx} className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={feature.tiers[tIdx]}
                      onCheckedChange={() => toggleFeatureTier(fIdx, tIdx)}
                      aria-label={`${feature.label || 'Feature'} in ${tier.name || `Tier ${tIdx + 1}`}`}
                    />
                    <span className="truncate">{tier.name || `Tier ${tIdx + 1}`}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Live preview</Label>
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2 text-left font-medium">Feature</th>
                {tiers.map((tier, i) => (
                  <th key={i} className="p-2 text-left font-medium">
                    {tier.name || `Tier ${i + 1}`} · ${tier.price || '0'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {features.map((feature, fIdx) => (
                <tr key={fIdx} className="border-b last:border-0">
                  <td className="p-2">{feature.label || 'Untitled'}</td>
                  {feature.tiers.map((v, tIdx) => (
                    <td key={tIdx} className="p-2">
                      {v ? 'Yes' : '—'}
                    </td>
                  ))}
                </tr>
              ))}
              {features.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-2 text-muted-foreground">
                    Add a feature to see it here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={copyAll} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy table
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>
    </div>
  )
}
