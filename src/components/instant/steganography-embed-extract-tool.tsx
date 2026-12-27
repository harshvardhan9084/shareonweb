'use client'

// Hidden Message Embedder — embeds a secret message into the least-significant
// bits of a PNG's pixel channels using a passphrase-seeded pseudo-random order.
// Extraction recovers the message with the same passphrase. All processing uses
// the Canvas API in this tab; nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { passphrase: '' }

const MESSAGE_TERMINATOR = 0

function hashPassphrase(passphrase: string): number {
  let hash = 2166136261
  for (let i = 0; i < passphrase.length; i++) {
    hash ^= passphrase.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildChannelOrder(width: number, height: number, passphrase: string): number[] {
  const total = width * height * 4
  const order = Array.from({ length: total }, (_, i) => i)
  const rand = mulberry32(hashPassphrase(passphrase))
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function messageToBits(message: string): number[] {
  const bytes = new TextEncoder().encode(message)
  const bits: number[] = []
  for (const byte of bytes) {
    for (let i = 7; i >= 0; i--) {
      bits.push((byte >> i) & 1)
    }
  }
  for (let i = 0; i < 8; i++) bits.push(0)
  return bits
}

function bitsToMessage(bits: number[]): string {
  const bytes: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | (bits[i + j] ?? 0)
    }
    if (byte === MESSAGE_TERMINATOR) break
    bytes.push(byte)
  }
  try {
    return new TextDecoder().decode(new Uint8Array(bytes))
  } catch {
    return ''
  }
}

export function SteganographyEmbedExtractTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageName, setImageName] = useState('')
  const [imageSize, setImageSize] = useState(0)
  const [message, setMessage] = useState('')
  const [capacity, setCapacity] = useState(0)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [extracted, setExtracted] = useState('')
  const [settings, set] = useToolSettings('steganography-embed-extract', DEFAULTS)
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.includes('png')) {
      toast.error('Please choose a PNG image.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0)
        originalCanvasRef.current = canvas
        setImage(img)
        setImageName(file.name)
        setImageSize(file.size)
        setCapacity(Math.floor((img.width * img.height * 4) / 8) - 1)
        setResultBlob(null)
        setExtracted('')
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const embed = useCallback(() => {
    if (!image || !originalCanvasRef.current) {
      toast.error('Upload a PNG image first.')
      return
    }
    if (!message.trim()) {
      toast.error('Enter a message to embed.')
      return
    }
    if (!settings.passphrase) {
      toast.error('Enter a passphrase.')
      return
    }
    const bits = messageToBits(message)
    if (bits.length > capacity) {
      toast.error(`Message too long. Capacity is ${formatBytes(capacity)}.`)
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(originalCanvasRef.current, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const order = buildChannelOrder(canvas.width, canvas.height, settings.passphrase)
    for (let i = 0; i < bits.length; i++) {
      const channel = order[i]
      data[channel] = (data[channel] & 0xfe) | bits[i]
    }
    ctx.putImageData(imageData, 0, 0)
    canvas.toBlob((blob) => {
      if (blob) {
        setResultBlob(blob)
        toast.success('Message embedded successfully.')
      }
    }, 'image/png')
  }, [image, message, settings.passphrase, capacity])

  const extract = useCallback(() => {
    if (!image || !originalCanvasRef.current) {
      toast.error('Upload a PNG image first.')
      return
    }
    if (!settings.passphrase) {
      toast.error('Enter the passphrase used for embedding.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(originalCanvasRef.current, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const order = buildChannelOrder(canvas.width, canvas.height, settings.passphrase)
    const bits: number[] = []
    for (let i = 0; i < data.length; i++) {
      const channel = order[i]
      bits.push(data[channel] & 1)
      if (bits.length > 8 && bits.slice(bits.length - 8).every((b) => b === 0)) break
    }
    const decoded = bitsToMessage(bits)
    if (!decoded) {
      toast.error('No message found. Check the passphrase.')
      setExtracted('')
      return
    }
    setExtracted(decoded)
    toast.success('Message extracted.')
  }, [image, settings.passphrase])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image and message never leave your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop a PNG image here"
        hint={imageName ? `${imageName} (${formatBytes(imageSize)}) — capacity ${formatBytes(capacity)}` : 'PNG only, up to a few thousand pixels'}
        accept="image/png"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="message-input">Secret message</Label>
        <Input
          id="message-input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type the message to hide"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="passphrase-input">Passphrase</Label>
        <Input
          id="passphrase-input"
          type="password"
          value={settings.passphrase}
          onChange={(e) => set({ passphrase: e.target.value })}
          placeholder="Same passphrase for embed and extract"
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={embed} className="min-h-11 flex-1">Embed message</Button>
        <Button onClick={extract} variant="outline" className="min-h-11 flex-1">Extract message</Button>
      </div>
      {resultBlob && (
        <Button
          variant="secondary"
          className="min-h-11 w-full"
          onClick={() => downloadBlob(resultBlob, imageName.replace(/\.png$/i, '') + '-embedded.png')}
        >
          Download embedded image
        </Button>
      )}
      {extracted && (
        <div className="rounded-md border bg-background p-3">
          <p className="text-sm font-medium text-muted-foreground">Extracted message:</p>
          <p className="mt-1 break-all text-sm">{extracted}</p>
        </div>
      )}
    </div>
  )
}
