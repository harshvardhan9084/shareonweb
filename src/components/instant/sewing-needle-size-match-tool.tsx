'use client'

// Sewing Needle Match — recommends hand and machine needle sizes based on
// fabric weight and thread type. All data is computed locally in this tab;
// nothing leaves your device.

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fabric: 'medium', thread: 'polyester' }

const FABRICS = [
  { id: 'light', label: 'Light (voile, chiffon)' },
  { id: 'medium', label: 'Medium (quilting cotton, linen)' },
  { id: 'heavy', label: 'Heavy (canvas, twill)' },
  { id: 'denim', label: 'Denim' },
  { id: 'leather', label: 'Leather' },
]

const THREADS = [
  { id: 'cotton', label: 'Cotton' },
  { id: 'polyester', label: 'Polyester' },
  { id: 'silk', label: 'Silk' },
  { id: 'metallic', label: 'Metallic' },
]

interface NeedleRec {
  handMetric: string
  handUS: string
  machineMetric: string
  machineUS: string
  note: string
}

const RECS: Record<string, Record<string, NeedleRec>> = {
  light: {
    cotton: { handMetric: '5–8 (0.75–1.0 mm)', handUS: '4–7', machineMetric: '60/8–70/10', machineUS: '8–10', note: 'Use a sharp, fine needle to avoid snagging delicate fabric.' },
    polyester: { handMetric: '6–8 (0.80–1.0 mm)', handUS: '5–7', machineMetric: '65/9–75/11', machineUS: '9–11', note: 'Polyester thread glides well; a fine sharp needle keeps stitches invisible.' },
    silk: { handMetric: '5–7 (0.75–0.90 mm)', handUS: '4–6', machineMetric: '60/8–70/10', machineUS: '8–10', note: 'Silk thread pairs with silk fabric; use a super-fine needle.' },
    metallic: { handMetric: '7–9 (0.90–1.10 mm)', handUS: '6–8', machineMetric: '70/10–80/12', machineUS: '10–12', note: 'Metallic thread needs a larger eye and a slightly bigger needle to prevent shredding.' },
  },
  medium: {
    cotton: { handMetric: '7–9 (0.90–1.10 mm)', handUS: '6–8', machineMetric: '75/11–90/14', machineUS: '11–14', note: 'A universal or sharp needle works well for most medium-weight cottons.' },
    polyester: { handMetric: '8–10 (1.00–1.20 mm)', handUS: '7–9', machineMetric: '80/12–90/14', machineUS: '12–14', note: 'Polyester thread on medium fabric is a classic combo; a universal needle is fine.' },
    silk: { handMetric: '7–9 (0.90–1.10 mm)', handUS: '6–8', machineMetric: '70/10–80/12', machineUS: '10–12', note: 'Silk thread is thin; a medium-sharp needle keeps the fabric from puckering.' },
    metallic: { handMetric: '9–11 (1.10–1.30 mm)', handUS: '8–10', machineMetric: '80/12–90/14', machineUS: '12–14', note: 'Use a needle with a larger eye (like a topstitch or jeans needle) for metallic thread.' },
  },
  heavy: {
    cotton: { handMetric: '10–12 (1.20–1.40 mm)', handUS: '9–11', machineMetric: '90/14–100/16', machineUS: '14–16', note: 'A sharp or jeans needle handles heavy cotton weaves without bending.' },
    polyester: { handMetric: '10–12 (1.20–1.40 mm)', handUS: '9–11', machineMetric: '90/14–100/16', machineUS: '14–16', note: 'Heavy fabric calls for a sturdy needle; polyester thread is a good match.' },
    silk: { handMetric: '9–11 (1.10–1.30 mm)', handUS: '8–10', machineMetric: '80/12–90/14', machineUS: '12–14', note: 'Silk thread on heavy fabric works, but use a slightly larger needle to avoid breakage.' },
    metallic: { handMetric: '11–14 (1.30–1.60 mm)', handUS: '10–13', machineMetric: '90/14–100/16', machineUS: '14–16', note: 'Metallic thread needs a bigger eye; a topstitch needle is ideal.' },
  },
  denim: {
    cotton: { handMetric: '11–14 (1.30–1.60 mm)', handUS: '10–13', machineMetric: '100/16–110/18', machineUS: '16–18', note: 'Use a jeans or denim needle — it has a stronger shaft and a sharp point.' },
    polyester: { handMetric: '11–14 (1.30–1.60 mm)', handUS: '10–13', machineMetric: '100/16–110/18', machineUS: '16–18', note: 'Denim is tough; a jeans needle with a reinforced blade prevents breakage.' },
    silk: { handMetric: '10–12 (1.20–1.40 mm)', handUS: '9–11', machineMetric: '90/14–100/16', machineUS: '14–16', note: 'Silk thread on denim is unusual; a larger needle helps prevent shredding.' },
    metallic: { handMetric: '12–14 (1.40–1.60 mm)', handUS: '11–13', machineMetric: '100/16–110/18', machineUS: '16–18', note: 'Metallic thread on denim needs a large-eye needle, like a topstitch or jeans needle.' },
  },
  leather: {
    cotton: { handMetric: '12–14 (1.40–1.60 mm)', handUS: '11–13', machineMetric: '100/16–110/18', machineUS: '16–18', note: 'Use a leather needle — it has a cutting point that pierces leather cleanly.' },
    polyester: { handMetric: '12–14 (1.40–1.60 mm)', handUS: '11–13', machineMetric: '100/16–110/18', machineUS: '16–18', note: 'Polyester thread is strong; pair it with a leather-point needle.' },
    silk: { handMetric: '11–14 (1.30–1.60 mm)', handUS: '10–13', machineMetric: '90/14–110/18', machineUS: '14–18', note: 'Silk thread on leather is delicate; use a leather needle and test on scraps.' },
    metallic: { handMetric: '12–16 (1.40–1.80 mm)', handUS: '11–15', machineMetric: '100/16–110/18', machineUS: '16–18', note: 'Metallic thread on leather is challenging; a large-eye leather needle is best.' },
  },
}

const ANATOMY = [
  { part: 'Point', desc: 'The tip that pierces the fabric; shape varies (sharp, ballpoint, leather).' },
  { part: 'Eye', desc: 'The hole where the thread passes through; size must fit the thread.' },
  { part: 'Shaft', desc: 'The main body of the needle; thickness determines the hole size in fabric.' },
  { part: 'Groove', desc: 'A channel on the front that protects the thread as it passes through fabric.' },
  { part: 'Scarf', desc: 'A cutout above the eye that helps the bobbin hook catch the thread.' },
  { part: 'Shank', desc: 'The top part that fits into the sewing machine or needle holder.' },
]

export function SewingNeedleSizeMatchTool() {
  const [settings, set] = useToolSettings('sewing-needle-size-match', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const rec = RECS[settings.fabric][settings.thread]

  const handleCopy = async () => {
    const text = `Fabric: ${FABRICS.find((f) => f.id === settings.fabric)?.label}\nThread: ${THREADS.find((t) => t.id === settings.thread)?.label}\nHand needle: ${rec.handMetric} (US ${rec.handUS})\nMachine needle: ${rec.machineMetric} (US ${rec.machineUS})\nNote: ${rec.note}`
    const ok = await copyWithFeedback(text)
    setCopied(ok)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All recommendations are computed locally in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fabric-select">Fabric weight</Label>
          <Select value={settings.fabric} onValueChange={(v) => set({ fabric: v })}>
            <SelectTrigger id="fabric-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select fabric" />
            </SelectTrigger>
            <SelectContent>
              {FABRICS.map((f) => (
                <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="thread-select">Thread type</Label>
          <Select value={settings.thread} onValueChange={(v) => set({ thread: v })}>
            <SelectTrigger id="thread-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select thread" />
            </SelectTrigger>
            <SelectContent>
              {THREADS.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recommended needle sizes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border p-3">
              <p className="text-sm font-medium text-muted-foreground">Hand sewing</p>
              <p className="mt-1 text-lg font-semibold">{rec.handMetric}</p>
              <p className="text-sm text-muted-foreground">US size {rec.handUS}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-sm font-medium text-muted-foreground">Machine sewing</p>
              <p className="mt-1 text-lg font-semibold">{rec.machineMetric}</p>
              <p className="text-sm text-muted-foreground">US size {rec.machineUS}</p>
            </div>
          </div>
          <div className="rounded-md bg-muted p-3 text-sm">
            <Badge variant="outline" className="mr-2">Tip</Badge>
            {rec.note}
          </div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={handleCopy}>
            {copied ? 'Copied!' : 'Copy results'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cross-reference table</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Thread</th>
                  <th className="py-2 pr-4 font-medium">Hand (metric)</th>
                  <th className="py-2 pr-4 font-medium">Hand (US)</th>
                  <th className="py-2 pr-4 font-medium">Machine (metric)</th>
                  <th className="py-2 font-medium">Machine (US)</th>
                </tr>
              </thead>
              <tbody>
                {THREADS.map((t) => {
                  const r = RECS[settings.fabric][t.id]
                  return (
                    <tr key={t.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium">{t.label}</td>
                      <td className="py-2 pr-4">{r.handMetric}</td>
                      <td className="py-2 pr-4">{r.handUS}</td>
                      <td className="py-2 pr-4">{r.machineMetric}</td>
                      <td className="py-2">{r.machineUS}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Needle anatomy</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {ANATOMY.map((a) => (
              <div key={a.part} className="rounded-md border p-3">
                <p className="font-medium">{a.part}</p>
                <p className="mt-1 text-sm text-muted-foreground">{a.desc}</p>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <p className="text-sm text-muted-foreground">
            Needle sizes follow the standard metric (European) numbering where a larger number means a thicker needle. US sizes are the common retail labeling.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
