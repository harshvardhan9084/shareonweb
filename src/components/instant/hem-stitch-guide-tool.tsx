'use client'

// Hem Stitch Guide — recommends a stitch type for a given fabric and hem width,
// shows step-by-step instructions, estimates thread consumption, and offers a
// printable card. All logic runs in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { fabric: 'cotton', width: 2 }

const FABRICS: Record<string, { label: string; stitch: string; reason: string; steps: string[]; threadPerCm: number }> = {
  denim: {
    label: 'Denim',
    stitch: 'Blind hem',
    reason: 'Denim is heavy and stiff; a blind hem keeps the seam discreet while handling the weight.',
    steps: [
      'Fold the hem up to your desired width and press.',
      'Fold the raw edge under by 6 mm and pin in place.',
      'Using a blind hem stitch on your machine, catch only a few threads of the outer fabric.',
      'Stitch along the fold, keeping the needle just catching the fold edge.',
      'Press the hem flat from the wrong side.'
    ],
    threadPerCm: 3.2
  },
  knit: {
    label: 'Knit',
    stitch: 'Twin-needle',
    reason: 'Knit stretches; a twin needle creates a flexible stitch that moves with the fabric.',
    steps: [
      'Set up your machine with a twin needle and a stretch stitch or zigzag.',
      'Fold the hem to the wrong side and pin.',
      'Stitch from the right side, 2 cm from the fold.',
      'The two needles create parallel lines with a zigzag on the back, allowing stretch.',
      'Trim excess fabric close to the stitches if needed.'
    ],
    threadPerCm: 2.8
  },
  silk: {
    label: 'Silk',
    stitch: 'Rolled hem',
    reason: 'Silk is delicate; a rolled hem gives a tiny, elegant finish without bulk.',
    steps: [
      'Use a rolled hem foot on your machine, or hand-roll the edge.',
      'Fold the edge over twice, about 3 mm each time.',
      'Stitch close to the inner fold, using a straight stitch.',
      'Work slowly to keep the fabric from puckering.',
      'Press gently with a low-heat iron.'
    ],
    threadPerCm: 1.6
  },
  cotton: {
    label: 'Cotton',
    stitch: 'Slip stitch',
    reason: 'Cotton is stable and easy to press; a slip stitch creates a nearly invisible finish by hand.',
    steps: [
      'Fold the hem up and press.',
      'Fold the raw edge under by 5 mm and baste if needed.',
      'Thread a hand needle and knot the end.',
      'Pick up a few threads of the garment fabric, then pass the needle through the fold.',
      'Repeat every 5 mm, keeping the thread tension light.',
      'Finish and press the hem.'
    ],
    threadPerCm: 2.2
  },
  linen: {
    label: 'Linen',
    stitch: 'Slip stitch',
    reason: 'Linen is crisp and prone to fraying; a slip stitch secures the fold neatly and invisibly.',
    steps: [
      'Fold the hem up and press firmly.',
      'Fold the raw edge under by 8 mm to prevent fraying.',
      'Using a hand needle, catch a few threads of the fabric, then go through the fold.',
      'Continue every 6 mm, keeping stitches even and loose.',
      'Press the completed hem on the wrong side.'
    ],
    threadPerCm: 2.4
  }
}

export function HemStitchGuideTool() {
  const [settings, set] = useToolSettings('hem-stitch-guide', DEFAULTS)
  const [width, setWidth] = useState(settings.width)

  const fabric = FABRICS[settings.fabric] || FABRICS.cotton
  const stitch = fabric.stitch
  const threadMeters = useMemo(() => ((fabric.threadPerCm * width * 2) / 100).toFixed(2), [fabric.threadPerCm, width])

  const run = useCallback(() => {
    if (!settings.fabric) {
      toast.error('Choose a fabric type first.')
      return
    }
    const fallback = settings.fabric === 'unknown' ? 'consult sample' : stitch
    toast.success(`Recommended: ${fallback}`)
  }, [settings.fabric, stitch])

  const downloadCard = useCallback(() => {
    const content = [
      'Hem Stitch Guide',
      `Fabric: ${fabric.label}`,
      `Hem width: ${width} cm`,
      `Stitch: ${stitch}`,
      `Reason: ${fabric.reason}`,
      '',
      'Steps:',
      ...fabric.steps.map((s, i) => `${i + 1}. ${s}`),
      '',
      `Thread estimate: ${threadMeters} m per garment`
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain' })
    return [{ name: safeFilename('hem-stitch-guide.txt'), blob }]
  }, [fabric, width, stitch, threadMeters])

  const cardText = useMemo(() => [
    'Hem Stitch Guide',
    `Fabric: ${fabric.label}`,
    `Hem width: ${width} cm`,
    `Stitch: ${stitch}`,
    `Reason: ${fabric.reason}`,
    '',
    'Steps:',
    ...fabric.steps.map((s, i) => `${i + 1}. ${s}`),
    '',
    `Thread estimate: ${threadMeters} m per garment`
  ].join('\n'), [fabric, width, stitch, threadMeters])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your fabric selections never leave your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fabric-select">Fabric type</Label>
            <Select value={settings.fabric} onValueChange={(v) => set({ fabric: v })}>
              <SelectTrigger id="fabric-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select fabric" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(FABRICS).map(([key, f]) => (
                  <SelectItem key={key} value={key}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="width-slider">Hem width</Label>
              <span className="text-sm text-muted-foreground">{width} cm</span>
            </div>
            <Slider
              id="width-slider"
              min={1}
              max={8}
              step={1}
              value={[width]}
              onValueChange={(v) => setWidth(v[0])}
              className="min-h-11"
            />
          </div>

          <Button onClick={run} className="min-h-11 w-full sm:w-auto">
            Get recommendation
          </Button>
        </div>

        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-base">{stitch}</Badge>
              <span className="text-sm text-muted-foreground">{width} cm hem</span>
            </div>
            <p className="text-sm">{fabric.reason}</p>
            <Separator />
            <div>
              <h3 className="text-sm font-medium">Steps</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
                {fabric.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Thread estimate</span>
              <span className="text-sm font-medium">{threadMeters} m / garment</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(cardText)}>
                Copy card
              </Button>
              <DownloadAllButton files={downloadCard()} archiveName="hem-stitch-guide.zip" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
