'use client'

// File Entropy View — reads a file with the FileReader API and computes
// Shannon entropy plus a byte histogram. Everything stays on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, formatBytes, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { binCount: 16 }

export function FileEntropyViewTool() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<{ entropy: number; bytes: number; histogram: number[] } | null>(null)
  const [settings, set] = useToolSettings('file-entropy-view', DEFAULTS)

  const analyze = useCallback((f: File) => {
    if (!f || f.size === 0) {
      toast.error('Pick a non-empty file first.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const buf = reader.result as ArrayBuffer
      const arr = new Uint8Array(buf)
      const counts = new Array<number>(256).fill(0)
      for (let i = 0; i < arr.length; i++) counts[arr[i]]++
      let entropy = 0
      for (let i = 0; i < 256; i++) {
        if (counts[i] === 0) continue
        const p = counts[i] / arr.length
        entropy -= p * Math.log2(p)
      }
      const bins = settings.binCount
      const histogram = new Array<number>(bins).fill(0)
      for (let i = 0; i < 256; i++) {
        const bin = Math.min(bins - 1, Math.floor((i / 256) * bins))
        histogram[bin] += counts[i]
      }
      setFile(f)
      setResult({ entropy, bytes: arr.length, histogram })
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsArrayBuffer(f)
  }, [settings.binCount])

  const maxCount = result ? Math.max(...result.histogram) : 1

  const makeReport = useCallback(() => {
    if (!file || !result) return ''
    const lines = [
      'File Entropy Report',
      '===================',
      `File: ${file.name}`,
      `Size: ${formatBytes(result.bytes)} (${result.bytes} bytes)`,
      `Type: ${file.type || 'unknown'}`,
      `Shannon entropy: ${result.entropy.toFixed(4)} bits/byte`,
      '',
      'Byte distribution (histogram):',
    ]
    const bins = settings.binCount
    for (let i = 0; i < bins; i++) {
      const lo = Math.floor((i / bins) * 256)
      const hi = Math.floor(((i + 1) / bins) * 256) - 1
      lines.push(`${lo}-${hi}: ${result.histogram[i]}`)
    }
    return lines.join('\n')
  }, [file, result, settings.binCount])

  const downloadReport = useCallback(() => {
    if (!file || !result) return
    const report = makeReport()
    const blob = new Blob([report], { type: 'text/plain' })
    downloadBlob(blob, `${file.name}.entropy.txt`)
  }, [file, result, makeReport])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The file is read in this tab and never leaves your device." />
      <DropZone
        onFiles={(files) => {
          if (files && files.length > 0) analyze(files[0])
        }}
        title="Drop a file here"
        hint="or click to browse — any file type"
        accept=""
        multiple={false}
      />
      {file && (
        <div className="flex items-center justify-between gap-2 rounded-md border p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(file.size)} · {file.type || 'unknown type'}</p>
          </div>
          <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => analyze(file)}>
            Re-analyze
          </Button>
        </div>
      )}
      <div className="flex items-end gap-3">
        <div className="space-y-2">
          <Label>Histogram bins</Label>
          <Select value={String(settings.binCount)} onValueChange={(v) => set({ binCount: Number(v) })}>
            <SelectTrigger id="bin-select" className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="8">8</SelectItem>
              <SelectItem value="16">16</SelectItem>
              <SelectItem value="32">32</SelectItem>
              <SelectItem value="64">64</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {result && file && (
        <div className="space-y-4">
          <div className="rounded-md border p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-sm text-muted-foreground">Shannon entropy</p>
              <p className="text-2xl font-bold">{result.entropy.toFixed(4)} <span className="text-sm font-normal text-muted-foreground">bits/byte</span></p>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-foreground" style={{ width: `${(result.entropy / 8) * 100}%` }} />
              </div>
              <span className="text-xs text-muted-foreground">{result.entropy > 7.5 ? 'likely encrypted/compressed' : result.entropy > 5 ? 'mixed content' : 'low entropy (text/structured)'}</span>
            </div>
          </div>
          <div className="rounded-md border p-4">
            <p className="mb-3 text-sm font-medium">Byte distribution</p>
            <div className="flex h-32 items-end gap-1">
              {result.histogram.map((count, i) => (
                <div key={i} className="flex-1 rounded-t bg-primary/70" style={{ height: `${(count / maxCount) * 100}%` }} title={`${count} bytes`} />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>0x00</span>
              <span>0x7F</span>
              <span>0xFF</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(`Entropy: ${result.entropy.toFixed(4)} bits/byte (${file.name})`)}>
              Copy summary
            </Button>
            <Button className="min-h-11" onClick={downloadReport}>
              Download report
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}