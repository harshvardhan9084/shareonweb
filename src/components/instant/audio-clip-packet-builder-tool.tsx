'use client'

// Audio Clip Packet Builder — trim, normalize, and fade up to 10 audio clips,
// then download them as WAV files with a PDF cue sheet. Everything runs in the
// browser using the Web Audio API, Canvas, and JSZip.

import { useCallback, useState, useRef } from 'react'
import { toast } from 'sonner'
import JSZip from 'jszip'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { normalize: true, fadeIn: 0, fadeOut: 0 }

interface Clip {
  id: number
  file: File
  buffer: AudioBuffer
  start: number
  end: number
  normalize: boolean
  fadeIn: number
  fadeOut: number
  duration: number
}

interface ClipDraft {
  start: number
  end: number
  fadeIn: number
  fadeOut: number
  normalize: boolean
}

const MAX_CLIPS = 10

function wavFromBuffer(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const numFrames = buffer.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const dataSize = numFrames * blockAlign
  const bufferSize = 44 + dataSize
  const arrayBuffer = new ArrayBuffer(bufferSize)
  const view = new DataView(arrayBuffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bytesPerSample * 8, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  const channelData: Float32Array[] = []
  for (let ch = 0; ch < numChannels; ch++) {
    channelData.push(buffer.getChannelData(ch))
  }

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let sample = channelData[ch][i]
      sample = Math.max(-1, Math.min(1, sample))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

function normalizeBuffer(buffer: AudioBuffer): AudioBuffer {
  let peak = 0
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]))
  }
  if (peak < 0.001) return buffer
  const gain = 0.95 / peak
  const out = new AudioBuffer({ length: buffer.length, numberOfChannels: buffer.numberOfChannels, sampleRate: buffer.sampleRate })
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch)
    const dst = out.getChannelData(ch)
    for (let i = 0; i < src.length; i++) dst[i] = src[i] * gain
  }
  return out
}

function trimBuffer(buffer: AudioBuffer, start: number, end: number, fadeIn: number, fadeOut: number): AudioBuffer {
  const sampleRate = buffer.sampleRate
  const startFrame = Math.floor(start * sampleRate)
  const endFrame = Math.floor(end * sampleRate)
  const length = Math.max(1, endFrame - startFrame)
  const out = new AudioBuffer({ length, numberOfChannels: buffer.numberOfChannels, sampleRate })
  const fadeInFrames = Math.floor(fadeIn * sampleRate)
  const fadeOutFrames = Math.floor(fadeOut * sampleRate)
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const src = buffer.getChannelData(ch)
    const dst = out.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      const srcIdx = startFrame + i
      let sample = srcIdx < buffer.length ? src[srcIdx] : 0
      if (i < fadeInFrames && fadeInFrames > 0) sample *= i / fadeInFrames
      if (i >= length - fadeOutFrames && fadeOutFrames > 0) {
        sample *= (length - i) / fadeOutFrames
      }
      dst[i] = sample
    }
  }
  return out
}

function msToTime(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function AudioClipPacketBuilderTool() {
  const [clips, setClips] = useState<Clip[]>([])
  const [drafts, setDrafts] = useState<Record<number, ClipDraft>>({})
  const [busy, setBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [settings, set] = useToolSettings('audio-clip-packet-builder', DEFAULTS)

  const pickFiles = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const remaining = MAX_CLIPS - clips.length
    if (files.length > remaining) {
      toast.error(`You can add up to ${MAX_CLIPS} clips total.`)
    }
    const list = Array.from(files).slice(0, remaining)
    const audioCtx = new AudioContext()
    const newClips: Clip[] = []
    for (const file of list) {
      if (!file.type.startsWith('audio/') && !file.name.toLowerCase().endsWith('.wav') && !file.name.toLowerCase().endsWith('.mp3') && !file.name.toLowerCase().endsWith('.ogg')) {
        toast.error(`${file.name} is not a supported audio format.`)
        continue
      }
      try {
        const arrayBuf = await file.arrayBuffer()
        const buffer = await audioCtx.decodeAudioData(arrayBuf)
        const duration = buffer.duration
        if (duration < 0.01) {
          toast.error(`${file.name} has zero duration and was skipped.`)
          continue
        }
        const id = Date.now() + Math.random()
        newClips.push({ id, file, buffer, start: 0, end: duration, normalize: settings.normalize, fadeIn: settings.fadeIn, fadeOut: settings.fadeOut, duration })
        setDrafts(prev => ({ ...prev, [id]: { start: 0, end: duration, fadeIn: settings.fadeIn, fadeOut: settings.fadeOut, normalize: settings.normalize } }))
      } catch {
        toast.error(`Could not decode ${file.name}.`)
      }
    }
    if (newClips.length > 0) setClips(prev => [...prev, ...newClips])
    audioCtx.close()
  }, [clips.length, settings])

  const updateDraft = useCallback((id: number, patch: Partial<ClipDraft>) => {
    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }, [])

  const removeClip = useCallback((id: number) => {
    setClips(prev => prev.filter(c => c.id !== id))
    setDrafts(prev => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [])

  const buildPacket = useCallback(async () => {
    if (clips.length === 0) {
      toast.error('Add at least one audio clip first.')
      return
    }
    setBusy(true)
    try {
      const zip = new JSZip()
      const cueRows: { name: string; duration: string; fades: string }[] = []
      for (const clip of clips) {
        const draft = drafts[clip.id]
        const start = draft?.start ?? clip.start
        const end = draft?.end ?? clip.end
        if (end - start < 0.01) {
          toast.error(`${clip.file.name} has zero duration after trimming and was skipped.`)
          continue
        }
        let buffer = trimBuffer(clip.buffer, start, end, draft?.fadeIn ?? 0, draft?.fadeOut ?? 0)
        if (draft?.normalize ?? settings.normalize) buffer = normalizeBuffer(buffer)
        const wav = wavFromBuffer(buffer)
        const baseName = safeFilename(clip.file.name.replace(/\.(wav|mp3|ogg|m4a|flac)$/i, ''), 'clip')
        zip.file(`${baseName}.wav`, wav)
        const fades: string[] = []
        if ((draft?.fadeIn ?? 0) > 0) fades.push(`in ${(draft?.fadeIn ?? 0).toFixed(1)}s`)
        if ((draft?.fadeOut ?? 0) > 0) fades.push(`out ${(draft?.fadeOut ?? 0).toFixed(1)}s`)
        cueRows.push({ name: `${baseName}.wav`, duration: formatDuration(end - start), fades: fades.length ? fades.join(', ') : 'none' })
      }
      if (cueRows.length === 0) {
        toast.error('No valid clips to package.')
        setBusy(false)
        return
      }
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib')
      const pdfDoc = await PDFDocument.create()
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
      const page = pdfDoc.addPage([595, 842])
      let y = 790
      page.drawText('Audio Clip Packet Cue Sheet', { x: 40, y, size: 18, font, color: rgb(0, 0, 0) })
      y -= 28
      page.drawText(`Generated ${new Date().toLocaleDateString()} · ${cueRows.length} clips`, { x: 40, y, size: 11, font, color: rgb(0.3, 0.3, 0.3) })
      y -= 30
      page.drawText('File', { x: 40, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) })
      page.drawText('Duration', { x: 350, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) })
      page.drawText('Fades', { x: 440, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) })
      y -= 18
      for (const row of cueRows) {
        if (y < 50) {
          const newPage = pdfDoc.addPage([595, 842])
          y = 790
        }
        page.drawText(row.name.length > 40 ? row.name.slice(0, 37) + '...' : row.name, { x: 40, y, size: 10, font })
        page.drawText(row.duration, { x: 350, y, size: 10, font })
        page.drawText(row.fades, { x: 440, y, size: 10, font })
        y -= 16
      }
      const pdfBytes = await pdfDoc.save()
      zip.file('cue-sheet.pdf', pdfBytes)
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      downloadBlob(zipBlob, 'audio-clip-packet.zip')
      toast.success(`Packaged ${cueRows.length} clips.`)
    } catch {
      toast.error('Something went wrong while building the packet.')
    } finally {
      setBusy(false)
    }
  }, [clips, drafts, settings.normalize])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All audio is decoded and edited in this tab — nothing ever leaves your device." />
      <input ref={fileInputRef} type="file" accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={pickFiles} className="min-h-11">Add audio clips</Button>
        <span className="text-sm text-muted-foreground">{clips.length} / {MAX_CLIPS} clips</span>
      </div>
      {clips.length > 0 && (
        <div className="space-y-4">
          {clips.map(clip => {
            const draft = drafts[clip.id] ?? { start: 0, end: clip.duration, fadeIn: 0, fadeOut: 0, normalize: settings.normalize }
            const durMs = clip.duration * 1000
            const startMs = draft.start * 1000
            const endMs = draft.end * 1000
            return (
              <div key={clip.id} className="rounded-lg border bg-background p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{clip.file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(clip.file.size)} · {formatDuration(clip.duration)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{formatDuration(draft.end - draft.start)}</Badge>
                    <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeClip(clip.id)}>Remove</Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Start: {msToTime(startMs)}</Label>
                  <Slider value={[startMs]} min={0} max={endMs - 100} step={50} onValueChange={([v]) => updateDraft(clip.id, { start: v / 1000 })} className="min-h-11" />
                  <Label className="text-xs">End: {msToTime(endMs)}</Label>
                  <Slider value={[endMs]} min={startMs + 100} max={durMs} step={50} onValueChange={([v]) => updateDraft(clip.id, { end: v / 1000 })} className="min-h-11" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs">Fade in: {draft.fadeIn.toFixed(1)}s</Label>
                    <Slider value={[draft.fadeIn * 1000]} min={0} max={5000} step={100} onValueChange={([v]) => updateDraft(clip.id, { fadeIn: v / 1000 })} className="min-h-11" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Fade out: {draft.fadeOut.toFixed(1)}s</Label>
                    <Slider value={[draft.fadeOut * 1000]} min={0} max={5000} step={100} onValueChange={([v]) => updateDraft(clip.id, { fadeOut: v / 1000 })} className="min-h-11" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox id={`norm-${clip.id}`} checked={draft.normalize} onCheckedChange={(v) => updateDraft(clip.id, { normalize: v === true })} />
                  <Label htmlFor={`norm-${clip.id}`} className="text-sm">Normalize loudness</Label>
                </div>
              </div>
            )
          })}
          <Separator />
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={buildPacket} disabled={busy} className="min-h-11 flex-1">{busy ? 'Packaging…' : 'Download packet (ZIP + PDF)'}</Button>
            <Button variant="outline" className="min-h-11" onClick={() => { setClips([]); setDrafts({}) }}>Clear all</Button>
          </div>
        </div>
      )}
    </div>
  )
}