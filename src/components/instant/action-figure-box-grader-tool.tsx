'use client'

// Action Figure Box Grader — grades a package on four condition inputs
// (creases, window clarity, blister, card bend) and produces a 1-10 score,
// a display recommendation, and a PDF storage guide. All logic runs in the
// browser; nothing is sent anywhere.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const DEFAULTS = { creases: 0, window: 0, blister: 0, card: 0 }

const SEVERITY_LABELS = ['None', 'Light', 'Moderate', 'Heavy', 'Severe']

function gradeFrom(creases: number, window: number, blister: number, card: number) {
  // Weighted scoring: card bend and creases matter most, then blister, then window.
  const score = 10 - (creases * 1.4 + card * 1.4 + blister * 1.1 + window * 0.8)
  const clamped = Math.max(1, Math.min(10, Math.round(score * 10) / 10))
  const verdict = clamped >= 9 ? 'Mint' : clamped >= 7.5 ? 'Near Mint' : clamped >= 6 ? 'Excellent' : clamped >= 4.5 ? 'Good' : clamped >= 3 ? 'Fair' : 'Poor'
  return { grade: clamped, verdict }
}

function displayRec(grade: number) {
  if (grade >= 9) return 'Display in a UV-protective acrylic case on a shelf, away from direct sunlight.'
  if (grade >= 7.5) return 'Keep in a backing board and poly bag; display in a low-light, low-humidity spot.'
  if (grade >= 6) return 'Store flat in a comic bag with a rigid backing board to prevent further bend.'
  if (grade >= 4.5) return 'Store flat in a protective sleeve; avoid stacking heavy items on top.'
  if (grade >= 3) return 'Keep in a sealed bag with a backing board; minimize handling.'
  return 'Treat as a loose figure — store the box flat in a padded box for archival purposes.'
}

async function buildPdf(grade: number, verdict: string, rec: string) {
  const doc = await PDFDocument.create()
  const page = doc.addPage([612, 792]) // US Letter
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)

  page.drawText('Action Figure Box Storage Guide', { x: 50, y: 740, size: 20, font: bold, color: rgb(0.1, 0.1, 0.2) })
  page.drawText(`Box Grade: ${grade.toFixed(1)} / 10 — ${verdict}`, { x: 50, y: 700, size: 14, font, color: rgb(0.2, 0.2, 0.2) })
  page.drawText('Recommended Display / Backing:', { x: 50, y: 660, size: 12, font: bold, color: rgb(0.2, 0.2, 0.2) })
  page.drawText(rec, { x: 50, y: 635, size: 11, font, color: rgb(0.3, 0.3, 0.3), maxWidth: 512 })

  page.drawText('Preservation tips:', { x: 50, y: 560, size: 13, font: bold, color: rgb(0.2, 0.2, 0.2) })
  const tips = [
    'Keep out of direct sunlight — UV fades card art and window plastic.',
    'Store upright in a sturdy box or on a shelf with no pressure on the card.',
    'Maintain 40–50% humidity — too dry cracks plastic, too damp warps cardboard.',
    'Avoid handling the box by its edges; use cotton gloves for high-value pieces.',
    'Never use tape directly on the card; use acid-free archival sleeves or bags.',
    'Keep away from heat sources and basements with temperature swings.',
  ]
  tips.forEach((tip, i) => {
    page.drawText(`${i + 1}. ${tip}`, { x: 50, y: 525 - i * 24, size: 10, font, color: rgb(0.3, 0.3, 0.3), maxWidth: 512 })
  })

  const bytes = await doc.save()
  return new Blob([bytes as BlobPart], { type: 'application/pdf' })
}

export function ActionFigureBoxGraderTool() {
  const [settings, set] = useToolSettings('action-figure-box-grader', DEFAULTS)

  const { grade, verdict } = useMemo(
    () => gradeFrom(settings.creases, settings.window, settings.blister, settings.card),
    [settings.creases, settings.window, settings.blister, settings.card]
  )
  const rec = useMemo(() => displayRec(grade), [grade])

  const handleSlider = useCallback(
    (field: 'creases' | 'window' | 'blister' | 'card', value: number[]) => {
      set({ [field]: value[0] })
    },
    [set]
  )

  const copySummary = useCallback(async () => {
    const text = `Action Figure Box Grade: ${grade.toFixed(1)}/10 (${verdict})\nRecommendation: ${rec}`
    const ok = await copyWithFeedback(text)
    if (!ok) toast.error('Could not copy the summary.')
  }, [grade, verdict, rec])

  const handleDownload = useCallback(async () => {
    try {
      const blob = await buildPdf(grade, verdict, rec)
      if (blob.size === 0) {
        toast.error('Could not create the PDF.')
        return
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'action-figure-box-storage-guide.pdf'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('PDF storage guide downloaded.')
    } catch {
      toast.error('Could not generate the PDF.')
    }
  }, [grade, verdict, rec])

  const sliderRows = [
    { key: 'creases' as const, label: 'Box creases' },
    { key: 'window' as const, label: 'Window clarity' },
    { key: 'blister' as const, label: 'Blister detachment' },
    { key: 'card' as const, label: 'Card bend' },
  ]

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All grading logic runs on this device. Your inputs never leave your browser." />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-5 pt-6">
            {sliderRows.map((row) => (
              <div key={row.key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`${row.key}-slider`}>{row.label}</Label>
                  <Badge variant="secondary" className="min-w-16 justify-center">
                    {SEVERITY_LABELS[settings[row.key]]}
                  </Badge>
                </div>
                <Slider
                  id={`${row.key}-slider`}
                  min={0}
                  max={4}
                  step={1}
                  value={[settings[row.key]]}
                  onValueChange={(v) => handleSlider(row.key, v)}
                  className="min-h-11"
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-muted-foreground">Box grade</span>
              <span className="text-4xl font-bold">{grade.toFixed(1)}<span className="text-lg text-muted-foreground"> / 10</span></span>
            </div>
            <Badge className="text-sm">{verdict}</Badge>
            <div className="rounded-md border bg-background p-3 text-sm">
              <p className="font-medium text-muted-foreground">Display / backing recommendation</p>
              <p className="mt-1">{rec}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11 flex-1" onClick={copySummary}>
                Copy summary
              </Button>
              <Button className="min-h-11 flex-1" onClick={handleDownload}>
                Download PDF guide
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}