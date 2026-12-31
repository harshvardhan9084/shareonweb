'use client'

// QR Version Decoder — detects the version of a QR code from an uploaded image
// by locating its finder patterns and alignment patterns, then reports capacity
// and prints a schematic matrix. All image processing happens on this device
// via the Canvas API.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useFilePick, PrivacyStrip, copyWithFeedback, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

// QR alignment pattern positions per version (module coordinates of the top-left
// alignment pattern center, used for version detection). Index = version - 1.
const ALIGNMENT_POSITIONS: (number[] | null)[] = [
  null, // v1: no alignment pattern
  [6, 18], // v2
  [6, 22], // v3
  [6, 26], // v4
  [6, 30], // v5
  [6, 34], // v6
  [6, 22, 38], // v7
  [6, 24, 42], // v8
  [6, 26, 46], // v9
  [6, 28, 50], // v10
  [6, 30, 54], // v11
  [6, 32, 58], // v12
  [6, 34, 62], // v13
  [6, 26, 46, 66], // v14
  [6, 26, 48, 70], // v15
  [6, 26, 50, 74], // v16
  [6, 30, 54, 78], // v17
  [6, 30, 56, 82], // v18
  [6, 30, 58, 86], // v19
  [6, 34, 62, 90], // v20
  [6, 28, 50, 72, 94], // v21
  [6, 26, 50, 74, 98], // v22
  [6, 30, 54, 78, 102], // v23
  [6, 28, 54, 80, 106], // v24
  [6, 32, 58, 84, 110], // v25
  [6, 30, 58, 86, 114], // v26
  [6, 34, 62, 90, 118], // v27
  [6, 26, 50, 74, 98, 122], // v28
  [6, 30, 54, 78, 102, 126], // v29
  [6, 26, 52, 78, 104, 130], // v30
  [6, 30, 56, 82, 108, 134], // v31
  [6, 34, 60, 86, 112, 138], // v32
  [6, 30, 58, 86, 114, 142], // v33
  [6, 34, 62, 90, 118, 146], // v34
  [6, 30, 54, 78, 102, 126, 150], // v35
  [6, 24, 50, 76, 102, 128, 154], // v36
  [6, 28, 54, 80, 106, 132, 158], // v37
  [6, 32, 58, 84, 110, 136, 162], // v38
  [6, 26, 54, 82, 110, 138, 166], // v39
  [6, 30, 58, 86, 114, 142, 170], // v40
]

// Capacity tables per version (index = version - 1): [numeric, alphanumeric, byte]
const CAPACITY: [number, number, number][] = [
  [41, 25, 17],
  [77, 47, 32],
  [127, 77, 53],
  [187, 114, 78],
  [255, 154, 106],
  [322, 195, 134],
  [370, 224, 154],
  [461, 279, 192],
  [552, 335, 230],
  [652, 395, 271],
  [772, 468, 321],
  [883, 535, 367],
  [1022, 619, 425],
  [1101, 667, 458],
  [1250, 758, 520],
  [1408, 854, 586],
  [1550, 938, 644],
  [1729, 1046, 718],
  [1903, 1153, 792],
  [2061, 1249, 858],
  [2232, 1352, 929],
  [2409, 1460, 1003],
  [2620, 1588, 1091],
  [2812, 1704, 1171],
  [3057, 1853, 1273],
  [3283, 1990, 1367],
  [3517, 2132, 1465],
  [3669, 2223, 1528],
  [3909, 2369, 1628],
  [4158, 2520, 1732],
  [4417, 2677, 1840],
  [4686, 2840, 1952],
  [4965, 3009, 2068],
  [5253, 3183, 2188],
  [5529, 3351, 2303],
  [5836, 3537, 2431],
  [6153, 3729, 2563],
  [6479, 3927, 2699],
  [6743, 4087, 2809],
  [7089, 4296, 2953],
]

function detectVersionFromImage(img: HTMLImageElement): number | null {
  const size = Math.max(img.width, img.height)
  if (size < 21) return null
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(img, 0, 0, size, size)
  const data = ctx.getImageData(0, 0, size, size).data

  // Find the three finder patterns by scanning for the classic 1:1:3:1:1
  // dark-light-dark-light-dark horizontal ratio.
  const finderCenters: { x: number; y: number }[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const dark = data[i] < 128
      if (!dark) continue
      // measure run lengths: dark, light, dark, light, dark
      let run1 = 0
      while (x + run1 < size && data[((y * size + x + run1) * 4)] < 128) run1++
      let run2 = 0
      while (x + run1 + run2 < size && data[((y * size + x + run1 + run2) * 4)] >= 128) run2++
      let run3 = 0
      while (x + run1 + run2 + run3 < size && data[((y * size + x + run1 + run2 + run3) * 4)] < 128) run3++
      let run4 = 0
      while (x + run1 + run2 + run3 + run4 < size && data[((y * size + x + run1 + run2 + run3 + run4) * 4)] >= 128) run4++
      let run5 = 0
      while (x + run1 + run2 + run3 + run4 + run5 < size && data[((y * size + x + run1 + run2 + run3 + run4 + run5) * 4)] < 128) run5++
      if (
        run3 > run1 * 2.5 && run3 > run5 * 2.5 &&
        Math.abs(run1 - run5) < Math.max(run1, run5) * 0.4
      ) {
        const cx = x + run1 + run2 + run3 / 2
        const cy = y
        if (!finderCenters.some((f) => Math.abs(f.x - cx) < size * 0.02 && Math.abs(f.y - cy) < size * 0.02)) {
          finderCenters.push({ x: cx, y: cy })
        }
      }
      x += run1 + run2 + run3 + run4 + run5 - 1
    }
  }

  if (finderCenters.length < 3) return null

  // Compute module size from the distance between finder centers.
  // Finder centers are 14 modules apart (7 modules from each edge to center).
  const centers = finderCenters.slice(0, 3)
  const d1 = Math.hypot(centers[0].x - centers[1].x, centers[0].y - centers[1].y)
  const d2 = Math.hypot(centers[0].x - centers[2].x, centers[0].y - centers[2].y)
  const d3 = Math.hypot(centers[1].x - centers[2].x, centers[1].y - centers[2].y)
  const minDist = Math.min(d1, d2, d3)
  const moduleSize = minDist / 14
  if (moduleSize < 1) return null

  // Estimate version from module count: size / moduleSize
  const estimatedModules = Math.round(size / moduleSize)
  const version = Math.round((estimatedModules - 17) / 4)
  if (version < 1 || version > 40) return null

  // Verify with alignment pattern positions: check for alignment patterns in
  // the expected positions for this version.
  const positions = ALIGNMENT_POSITIONS[version - 1]
  if (!positions) return null

  // Check the bottom-right alignment pattern (last position pair)
  const lastPos = positions[positions.length - 1]
  const ax = Math.round(lastPos * moduleSize)
  const ay = Math.round(lastPos * moduleSize)

  // Sample a small area around the expected alignment center
  let darkCount = 0
  let total = 0
  const r = Math.max(1, Math.round(moduleSize * 1.5))
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const px = ax + dx
      const py = ay + dy
      if (px < 0 || py < 0 || px >= size || py >= size) continue
      const idx = (py * size + px) * 4
      if (data[idx] < 128) darkCount++
      total++
    }
  }

  // Alignment pattern is 5x5 dark modules with a 3x3 light center and 1x1 dark
  // center. Expect roughly 60-80% dark.
  const darkRatio = total > 0 ? darkCount / total : 0
  if (darkRatio < 0.4) return null

  return version
}

function buildMatrix(version: number): string[][] {
  const n = 17 + version * 4
  const matrix: string[][] = Array.from({ length: n }, () => Array(n).fill(' '))

  // Draw finder patterns (top-left, top-right, bottom-left)
  const drawFinder = (row: number, col: number) => {
    for (let i = -1; i <= 7; i++) {
      for (let j = -1; j <= 7; j++) {
        const r = row + i
        const c = col + j
        if (r < 0 || r >= n || c < 0 || c >= n) continue
        const inOuter = i >= 0 && i <= 6 && j >= 0 && j <= 6
        const inInner = i >= 2 && i <= 4 && j >= 2 && j <= 4
        const inCenter = i === 3 && j === 3
        matrix[r][c] = inCenter || (inOuter && !inInner) ? '█' : ' '
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, n - 7)
  drawFinder(n - 7, 0)

  // Draw alignment patterns
  const positions = ALIGNMENT_POSITIONS[version - 1]
  if (positions) {
    for (const p of positions) {
      for (const q of positions) {
        // Skip positions that overlap finder patterns
        if ((p === 6 && q === 6) || (p === 6 && q === n - 7) || (p === n - 7 && q === 6)) continue
        for (let i = -2; i <= 2; i++) {
          for (let j = -2; j <= 2; j++) {
            const r = p + i
            const c = q + j
            if (r < 0 || r >= n || c < 0 || c >= n) continue
            const dist = Math.max(Math.abs(i), Math.abs(j))
            matrix[r][c] = dist === 2 || dist === 0 ? '█' : ' '
          }
        }
      }
    }
  }

  return matrix
}

export function QrVersionDecoderTool() {
  const [image, setImage] = useState<string | null>(null)
  const [result, setResult] = useState<{ version: number; matrix: string[][] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [settings] = useToolSettings('qr-version-decoder', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    setFileSize(file.size)
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const version = detectVersionFromImage(img)
        if (!version) {
          setResult(null)
          setError('not a standard QR')
          toast.error('not a standard QR')
          return
        }
        setError(null)
        setResult({ version, matrix: buildMatrix(version) })
      }
      img.onerror = () => {
        setError('Could not read that image.')
        toast.error('Could not read that image.')
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const summary = useCallback(() => {
    if (!result) return ''
    const { version } = result
    const [numeric, alpha, byte] = CAPACITY[version - 1]
    const modules = 17 + version * 4
    return `QR version ${version} (${modules}×${modules} modules) — numeric: ${numeric}, alphanumeric: ${alpha}, byte: ${byte}`
  }, [result])

  const downloadSummary = useCallback(() => {
    if (!result) return
    const text = summary()
    const blob = new Blob([text], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `qr-version-${result.version}-summary.txt`
    a.click()
    URL.revokeObjectURL(a.href)
  }, [result, summary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is read by the Canvas API in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="qr-upload">QR code image</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button onClick={pick} className="min-h-11">Choose image</Button>
          {input}
          {fileName && (
            <span className="text-sm text-muted-foreground">{fileName} · {formatBytes(fileSize)}</span>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="rounded-md border p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-semibold">QR version {result.version}</p>
                <p className="text-sm text-muted-foreground">
                  {17 + result.version * 4}×{17 + result.version * 4} modules
                </p>
              </div>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary())}>
                Copy summary
              </Button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="rounded-md bg-muted p-3">
                <p className="text-xs text-muted-foreground">Numeric</p>
                <p className="text-xl font-bold">{CAPACITY[result.version - 1][0]}</p>
              </div>
              <div className="rounded-md bg-muted p-3">
                <p className="text-xs text-muted-foreground">Alphanumeric</p>
                <p className="text-xl font-bold">{CAPACITY[result.version - 1][1]}</p>
              </div>
              <div className="rounded-md bg-muted p-3">
                <p className="text-xs text-muted-foreground">Byte</p>
                <p className="text-xl font-bold">{CAPACITY[result.version - 1][2]}</p>
              </div>
            </div>
          </div>

          <div className="rounded-md border p-4">
            <p className="mb-3 text-sm font-medium">Version matrix</p>
            <div className="overflow-x-auto">
              <pre className="inline-block text-[8px] leading-[8px] sm:text-[10px] sm:leading-[10px]">
                {result.matrix.map((row) => row.join('')).join('\n')}
              </pre>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={downloadSummary}>
              Download summary
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
