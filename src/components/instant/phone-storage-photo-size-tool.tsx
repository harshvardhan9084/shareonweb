'use client'

// Photo Storage Calculator — estimates phone storage used by photos and
// projects savings from compression. All math and file reading happen in
// this tab; nothing is uploaded anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { count: '1000', avgSize: '3.5', ratio: '50' }

const RATIOS = [
  { value: '25', label: '25% (light)' },
  { value: '50', label: '50% (moderate)' },
  { value: '75', label: '75% (aggressive)' },
]

export function PhoneStoragePhotoSizeTool() {
  const [settings, set] = useToolSettings('phone-storage-photo-size', DEFAULTS)
  const [uploadedAvg, setUploadedAvg] = useState<number | null>(null)
  const [uploadedCount, setUploadedCount] = useState<number | null>(null)
  const [result, setResult] = useState<string>('')

  const parseNum = (s: string) => {
    const n = parseFloat(s)
    return isNaN(n) || n < 0 ? null : n
  }

  const run = useCallback(() => {
    const count = parseNum(settings.count)
    const avg = parseNum(settings.avgSize)
    const ratio = parseNum(settings.ratio)
    if (!count || count <= 0) {
      toast.error('Enter a photo count greater than zero.')
      return
    }
    if (!avg || avg <= 0) {
      toast.error('Enter an average photo size greater than zero.')
      return
    }
    if (!ratio || ratio < 0 || ratio > 100) {
      toast.error('Compression ratio must be between 0 and 100.')
      return
    }
    const totalMB = count * avg
    const optimizedMB = totalMB * (1 - ratio / 100)
    const savedMB = totalMB - optimizedMB
    const savedPct = ratio
    const report = [
      `Photo count: ${count.toLocaleString()}`,
      `Average size: ${avg.toFixed(2)} MB per photo`,
      `Total space used: ${totalMB.toLocaleString(undefined, { maximumFractionDigits: 1 })} MB (${(totalMB / 1024).toFixed(2)} GB)`,
      `Compression ratio: ${ratio}%`,
      `Projected optimized size: ${optimizedMB.toLocaleString(undefined, { maximumFractionDigits: 1 })} MB (${(optimizedMB / 1024).toFixed(2)} GB)`,
      `Savings: ${savedMB.toLocaleString(undefined, { maximumFractionDigits: 1 })} MB (${savedPct}%)`,
    ].join('\n')
    setResult(report)
  }, [settings])

  const handleFiles = useCallback((files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'))
    if (images.length === 0) {
      toast.error('No images found in that folder.')
      return
    }
    const total = images.reduce((sum, f) => sum + f.size, 0)
    const avgMB = total / images.length / (1024 * 1024)
    setUploadedAvg(avgMB)
    setUploadedCount(images.length)
    set({ avgSize: avgMB.toFixed(2) })
    toast.success(`Found ${images.length} images. Average size: ${avgMB.toFixed(2)} MB.`)
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations and file reading happen in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="photo-count">Number of photos</Label>
          <Input
            id="photo-count"
            type="number"
            min="1"
            step="1"
            value={settings.count}
            onChange={(e) => set({ count: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="avg-size">Average size (MB)</Label>
          <Input
            id="avg-size"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.avgSize}
            onChange={(e) => set({ avgSize: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ratio">Compression ratio</Label>
          <Select value={settings.ratio} onValueChange={(v: string) => set({ ratio: v })}>
            <SelectTrigger id="ratio" className="min-h-11 w-full">
              <SelectValue placeholder="Select ratio" />
            </SelectTrigger>
            <SelectContent>
              {RATIOS.map((r) => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {uploadedAvg !== null && (
        <p className="text-sm text-muted-foreground">
          Uploaded {uploadedCount} images — real average: {uploadedAvg.toFixed(2)} MB. The average size field has been updated.
        </p>
      )}

      <DropZone
        onFiles={handleFiles}
        title="Upload a folder of images"
        hint="Get the real average size from your own photos"
        accept="image/*"
        multiple={true}
      />

      {result && (
        <div className="space-y-3">
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm">{result}</pre>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => copyWithFeedback(result)}
          >
            Copy report
          </Button>
        </div>
      )}
    </div>
  )
}
