'use client'

// File Entropy View — measures Shannon entropy and byte distribution of a file
// to help spot compression or encryption. All computation happens locally
// using FileReader and typed arrays; no file data leaves this device.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, FileSearch, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  formatBytes,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface EntropyResult {
  entropy: number
  size: number
  topBytes: { byte: number; count: number; pct: number }[]
  hint: string
}

function computeEntropy(buffer: ArrayBuffer): EntropyResult {
  const bytes = new Uint8Array(buffer)
  if (bytes.length === 0) {
    return { entropy: 0, size: 0, topBytes: [], hint: 'Empty file — nothing to analyze.' }
  }
  const counts = new Uint32Array(256)
  for (let i = 0; i < bytes.length; i++) counts[bytes[i]]++

  let entropy = 0
  for (let i = 0; i < 256; i++) {
    if (counts[i] === 0) continue
    const p = counts[i] / bytes.length
    entropy -= p * Math.log2(p)
  }

  const topBytes = Array.from({ length: 256 }, (_, i) => ({
    byte: i,
    count: counts[i],
    pct: (counts[i] / bytes.length) * 100,
  }))
    .filter((b) => b.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  const hint =
    entropy > 7.5
      ? 'Very high entropy — likely encrypted or already compressed.'
      : entropy > 5.5
        ? 'High entropy — possibly compressed or random data.'
        : entropy > 3.5
          ? 'Moderate entropy — mixed content, some structure.'
          : 'Low entropy — repetitive or highly structured content.'

  return { entropy, size: bytes.length, topBytes, hint }
}

export function FileEntropyViewTool() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<EntropyResult | null>(null)
  const [settings, setSettings] = useToolSettings('file-entropy-view', {
    showHint: true,
  })

  const analyze = useCallback(async (f: File) => {
    if (!f) {
      toast.error('Pick a file first.')
      return
    }
    if (f.size === 0) {
      setFile(f)
      setResult({ entropy: 0, size: 0, topBytes: [], hint: 'Empty file — nothing to analyze.' })
      return
    }
    try {
      const buffer = await f.arrayBuffer()
      setResult(computeEntropy(buffer))
      setFile(f)
    } catch {
      toast.error('Could not read that file.')
    }
  }, [])

  const clear = useCallback(() => {
    setFile(null)
    setResult(null)
  }, [])

  const downloadReport = useCallback(() => {
    if (!result || !file) return
    const lines = [
      `File: ${file.name}`,
      `Size: ${formatBytes(result.size)} (${result.size} bytes)`,
      `Shannon entropy: ${result.entropy.toFixed(4)} bits/byte`,
      `Compression hint: ${result.hint}`,
      '',
      'Top byte values:',
      ...result.topBytes.map(
        (b) =>
          `  0x${b.byte.toString(16).padStart(2, '0')} — ${b.count} (${b.pct.toFixed(2)}%)`,
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(`${file.name}-entropy.txt`))
  }, [result, file])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your file never leaves this device." />

      <DropZone
        onFile={analyze}
        accept=".bin,.dat,.txt,.zip,.gz,.pdf,.png,.jpg,.mp3,.mp4"
        label="Drop a file here or click to browse"
      />

      {file && (
        <div className="rounded-md border bg-background p-3 text-sm">
          <div className="flex items-center gap-2">
            <FileSearch className="h-4 w-4 text-muted-foreground" />
            <span className="flex-1 truncate font-medium">{file.name}</span>
            <span className="text-muted-foreground">{formatBytes(file.size)}</span>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11 min-w-11 p-2"
              onClick={clear}
              aria-label="Clear file"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-md border bg-background p-4">
              <p className="text-sm font-medium text-muted-foreground">Shannon entropy</p>
              <p className="mt-1 text-2xl font-semibold">
                {result.entropy.toFixed(4)} <span className="text-sm font-normal text-muted-foreground">bits/byte</span>
              </p>
              <Progress
                value={(result.entropy / 8) * 100}
                className="mt-3"
                aria-label="Entropy level"
              />
            </div>
            <div className="rounded-md border bg-background p-4">
              <p className="text-sm font-medium text-muted-foreground">File size</p>
              <p className="mt-1 text-2xl font-semibold">
                {formatBytes(result.size)}
                <span className="text-sm font-normal text-muted-foreground"> ({result.size.toLocaleString()} bytes)</span>
              </p>
            </div>
          </div>

          {settings.showHint && (
            <div className="rounded-md border border-border bg-muted/50 p-3 text-sm">
              {result.hint}
            </div>
          )}

          {result.topBytes.length > 0 && (
            <div className="rounded-md border bg-background p-4">
              <p className="mb-3 text-sm font-medium text-muted-foreground">Top byte values</p>
              <div className="space-y-2">
                {result.topBytes.map((b) => (
                  <div key={b.byte} className="flex items-center gap-3 text-sm">
                    <code className="w-12 shrink-0 rounded bg-muted px-2 py-1 text-center">
                      0x{b.byte.toString(16).padStart(2, '0')}
                    </code>
                    <Progress
                      value={b.pct}
                      className="h-2 flex-1"
                      aria-label={`Byte 0x${b.byte.toString(16)} frequency`}
                    />
                    <span className="w-24 shrink-0 text-right text-muted-foreground">
                      {b.count.toLocaleString()} ({b.pct.toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(`File: ${file?.name}\nEntropy: ${result.entropy.toFixed(4)} bits/byte\nHint: ${result.hint}`)}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy summary
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={downloadReport}>
              <Download className="mr-2 h-4 w-4" /> Download report
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
