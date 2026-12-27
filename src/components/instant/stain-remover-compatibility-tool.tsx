'use client'

// Stain Remover Checker — matches stains to fabrics, warns on unsafe
// combinations, and produces a step-by-step treatment plan. All logic runs
// in the browser; no data is transmitted anywhere.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { stain: 'coffee', fabric: 'cotton' }

const STAINS = [
  { id: 'coffee', label: 'Coffee' },
  { id: 'blood', label: 'Blood' },
  { id: 'oil', label: 'Oil' },
  { id: 'wine', label: 'Wine' },
]

const FABRICS = [
  { id: 'synthetic', label: 'Synthetic' },
  { id: 'delicate', label: 'Delicate' },
  { id: 'cotton', label: 'Cotton' },
]

const ADVICE: Record<string, { steps: string[]; warning?: string }> = {
  'coffee-synthetic': {
    steps: ['Blot with a dry cloth.', 'Rinse with cold water.', 'Apply a mild detergent directly.', 'Rinse again and air dry.'],
  },
  'coffee-delicate': {
    steps: ['Blot gently.', 'Rinse with cold water.', 'Dab with a diluted gentle detergent.', 'Rinse and lay flat to dry.'],
  },
  'coffee-cotton': {
    steps: ['Blot the stain.', 'Rinse with cold water.', 'Apply a small amount of dish soap.', 'Rub gently and rinse.', 'Wash normally if fabric allows.'],
  },
  'blood-synthetic': {
    steps: ['Rinse with cold water immediately.', 'Apply a few drops of dish soap.', 'Work it in gently.', 'Rinse thoroughly.'],
  },
  'blood-delicate': {
    steps: ['Soak in cold water for 10 minutes.', 'Dab with a soft cloth.', 'Use a diluted enzyme cleaner.', 'Rinse and air dry.'],
  },
  'blood-cotton': {
    steps: ['Soak in cold water.', 'Rub with a bar of mild soap.', 'Rinse and repeat if needed.', 'Wash in cold water.'],
  },
  'oil-synthetic': {
    steps: ['Sprinkle baking soda on the stain.', 'Let it sit for 15 minutes.', 'Brush off the powder.', 'Apply dish soap and rinse.'],
  },
  'oil-delicate': {
    steps: ['Dab with a paper towel.', 'Sprinkle cornstarch.', 'Let sit for 20 minutes.', 'Brush off and rinse with cold water.'],
  },
  'oil-cotton': {
    steps: ['Cover with baking soda.', 'Wait 15 minutes.', 'Scrub gently with a brush.', 'Wash with hot water and detergent.'],
  },
  'wine-synthetic': {
    steps: ['Blot the spill.', 'Rinse with cold water.', 'Apply a mixture of salt and water.', 'Rinse and air dry.'],
  },
  'wine-delicate': {
    steps: ['Blot carefully.', 'Rinse with cold water.', 'Dab with diluted white vinegar.', 'Rinse and lay flat to dry.'],
  },
  'wine-cotton': {
    steps: ['Cover with salt.', 'Let sit for 5 minutes.', 'Rinse with cold water.', 'Apply a drop of dish soap.', 'Wash as usual.'],
  },
}

const WARNINGS: Record<string, string> = {
  'blood-delicate': 'Avoid hot water — it sets the stain.',
  'oil-delicate': 'Do not rub hard; it can damage fibers.',
  'wine-delicate': 'Do not use bleach or strong chemicals.',
  'coffee-delicate': 'Do not wring or twist the fabric.',
}

export function StainRemoverCompatibilityTool() {
  const [settings, set] = useToolSettings('stain-remover-compatibility', DEFAULTS)

  const advice = useMemo(() => ADVICE[`${settings.stain}-${settings.fabric}`], [settings.stain, settings.fabric])
  const warning = useMemo(() => WARNINGS[`${settings.stain}-${settings.fabric}`], [settings.stain, settings.fabric])

  const handleCopy = useCallback(async () => {
    const text = `${settings.stain} on ${settings.fabric}:\n${advice.steps.join('\n')}`
    const copied = await copyWithFeedback(text)
    if (copied) toast.success('Plan copied to clipboard.')
  }, [advice, settings])

  const handleDownload = useCallback(() => {
    const text = `Stain Remover Plan\n${settings.stain} on ${settings.fabric}\n\n${advice.steps.join('\n')}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'stain-plan.txt')
  }, [advice, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="stain-select">Stain type</Label>
          <Select value={settings.stain} onValueChange={(v) => set({ stain: v })}>
            <SelectTrigger id="stain-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select a stain" />
            </SelectTrigger>
            <SelectContent>
              {STAINS.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fabric-select">Fabric type</Label>
          <Select value={settings.fabric} onValueChange={(v) => set({ fabric: v })}>
            <SelectTrigger id="fabric-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select a fabric" />
            </SelectTrigger>
            <SelectContent>
              {FABRICS.map((f) => (
                <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="capitalize">{settings.stain}</Badge>
            <span className="text-muted-foreground">on</span>
            <Badge className="capitalize">{settings.fabric}</Badge>
          </div>

          {warning && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              ⚠ {warning}
            </p>
          )}

          <Separator />

          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {advice.steps.map((step, i) => (
              <li key={i} className="text-foreground">{step}</li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} variant="outline" className="min-h-11 sm:flex-1">
          Copy plan
        </Button>
        <Button onClick={handleDownload} className="min-h-11 sm:flex-1">
          Download reference card
        </Button>
      </div>
    </div>
  )
}
