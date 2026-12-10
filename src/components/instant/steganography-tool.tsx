'use client'

// Steganography — hide a text message in the least significant bits of a PNG,
// and read it back. Canvas-based, entirely in this tab.
//
// The real bit layout (fixed, documented, and stated on the page so anyone
// can build a compatible reader):
//   * Payload stream: four ASCII magic bytes 'S' 'G' 'W' '1' (0x53 0x47 0x57
//     0x31), then the message byte-length as a 4-byte LITTLE-ENDIAN integer,
//     then the UTF-8 message bytes.
//   * Each byte is written most-significant bit first. Each bit replaces the
//     least-significant bit of one color channel, in R → G → B channel order
//     (alpha is never touched), walking pixels in scanline order: top-left →
//     bottom-right, row by row.
//   * Capacity = width × height × 3 bits. The header always costs 8 bytes
//     (4 magic + 4 length), so a message of L bytes needs 8×(L+8) bits.
//
// Honesty decisions:
//   * JPEG (and every other lossy format) is refused BY NAME with the real
//     reason: JPEG discards the least significant bits on every re-encode, so
//     anything hidden in them does not survive. PNG in, PNG out — the only
//     format where the exact pixels this tool wrote are the pixels a reader
//     will see.
//   * The capacity verdict comes BEFORE encoding, with the exact shortfall in
//     bits when a message does not fit — never a silent truncation.
//   * The proof surface shows original and stego side by side precisely
//     because they should look identical; their BYTE sizes differ (a new PNG
//     stream) while their VISIBLE pixels differ by at most 1/256 per channel.
//   * The fragility is stated plainly: any re-encode, resize, screenshot or
//     format change destroys the payload. Only the exact PNG this tool (or a
//     compatible LSB writer) produced will reveal.
//   * Strict UTF-8 validation on reveal names the byte offset of any damage
//     instead of showing replacement characters as if they were the message.
//   * This page writes NOTHING to storage — not even preferences. The image
//     and the message live in this tab's memory only.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Download, Eye, Image as ImageIcon, TriangleAlert, Wand2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'

// ------------------------------------------------------------------ helpers --

const MAGIC = [0x53, 0x47, 0x57, 0x31] // 'S','G','W','1'
const HEADER_BYTES = 8
const PIXEL_CAP = 100_000_000 // 100 MP — the same ceiling the image tools use

interface Utf8Ok {
  ok: true
}
interface Utf8Fail {
  ok: false
  at: number
  value: number
}

/** Hand-rolled strict UTF-8 validation so failures name the byte offset. */
function utf8Validate(bytes: Uint8Array): Utf8Ok | Utf8Fail {
  const n = bytes.length
  let i = 0
  while (i < n) {
    const b = bytes[i]
    if (b < 0x80) {
      i += 1
    } else if ((b & 0xe0) === 0xc0) {
      if (b < 0xc2) return { ok: false, at: i, value: b } // overlong two-byte ASCII
      if (i + 1 >= n || (bytes[i + 1] & 0xc0) !== 0x80) return { ok: false, at: i, value: b }
      i += 2
    } else if ((b & 0xf0) === 0xe0) {
      if (i + 2 >= n || (bytes[i + 1] & 0xc0) !== 0x80 || (bytes[i + 2] & 0xc0) !== 0x80) {
        return { ok: false, at: i, value: b }
      }
      const b1 = bytes[i + 1]
      if (b === 0xe0 && b1 < 0xa0) return { ok: false, at: i, value: b } // overlong
      if (b === 0xed && b1 >= 0xa0) return { ok: false, at: i, value: b } // UTF-16 surrogate
      i += 3
    } else if ((b & 0xf8) === 0xf0) {
      // F5–F7 would encode beyond U+10FFFF — invalid lead bytes outright.
      if (b > 0xf4) return { ok: false, at: i, value: b }
      if (
        i + 3 >= n ||
        (bytes[i + 1] & 0xc0) !== 0x80 ||
        (bytes[i + 2] & 0xc0) !== 0x80 ||
        (bytes[i + 3] & 0xc0) !== 0x80
      ) {
        return { ok: false, at: i, value: b }
      }
      const b1 = bytes[i + 1]
      if (b === 0xf0 && b1 < 0x90) return { ok: false, at: i, value: b } // overlong
      if (b === 0xf4 && b1 > 0x8f) return { ok: false, at: i, value: b } // beyond U+10FFFF
      i += 4
    } else {
      return { ok: false, at: i, value: b }
    }
  }
  return { ok: true }
}

interface ImageInfo {
  name: string
  bytes: number
  width: number
  height: number
}

interface EncodeResult {
  originalUrl: string
  stegoUrl: string
  originalBytes: number
  stegoBytes: number
  hiddenBytes: number
  blob: Blob
}

interface RevealResult {
  text: string
  bytes: number
}

// ---------------------------------------------------------------- component --

export function SteganographyTool() {
  const [mode, setMode] = useState<'hide' | 'reveal'>('hide')
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [encodeResult, setEncodeResult] = useState<EncodeResult | null>(null)
  const [encodeError, setEncodeError] = useState<string | null>(null)
  const [revealResult, setRevealResult] = useState<RevealResult | null>(null)
  const [revealError, setRevealError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const bitmapRef = useRef<ImageBitmap | null>(null)
  const fileRef = useRef<File | null>(null)
  const urlRef = useRef<string[]>([])

  // Revoke every object URL this session created when the tool unmounts —
  // and the two from a replaced proof pair when a new run starts.
  function revokeUrls() {
    for (const u of urlRef.current) URL.revokeObjectURL(u)
    urlRef.current = []
  }
  useEffect(() => {
    return () => revokeUrls()
  }, [])

  const messageBytes = useMemo(() => new TextEncoder().encode(message), [message])

  const capacity = useMemo(() => {
    if (!imageInfo) return null
    const availableBits = imageInfo.width * imageInfo.height * 3
    const neededBits = 8 * (messageBytes.length + HEADER_BYTES)
    return { availableBits, neededBits, fits: neededBits <= availableBits }
  }, [imageInfo, messageBytes.length])

  async function loadFile(file: File, presetMessage?: string) {
    setImageError(null)
    setEncodeError(null)
    setRevealError(null)
    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name)
    if (!isPng) {
      const kind = /\.(jpe?g)$/i.test(file.name) || file.type === 'image/jpeg' ? 'a JPEG' : `“${file.name}”`
      setImageError(
        `${kind[0].toUpperCase()}${kind.slice(1)} is not a PNG, and PNG is all this page takes — JPEG is lossy: it throws away the least significant bits on every re-encode, so a payload hidden in them does not survive. Hide into (or reveal from) the exact PNG bytes instead.`,
      )
      return
    }
    let bitmap: ImageBitmap
    try {
      bitmap = await createImageBitmap(file)
    } catch {
      setImageError('That file could not be decoded as an image — the pixels never reached the canvas, so there is nothing to hide in or read from.')
      return
    }
    if (bitmap.width * bitmap.height > PIXEL_CAP) {
      bitmap.close()
      setImageError(`That image is ${(bitmap.width * bitmap.height / 1e6).toFixed(1)} MP — the ceiling is 100 MP, because the pixel array is held and walked in this tab's memory.`)
      return
    }
    revokeUrls()
    bitmapRef.current?.close()
    bitmapRef.current = bitmap
    fileRef.current = file
    setImageInfo({ name: file.name, bytes: file.size, width: bitmap.width, height: bitmap.height })
    setEncodeResult(null)
    setRevealResult(null)
    if (presetMessage !== undefined) setMessage(presetMessage)
    if (presetMessage !== undefined) {
      // The sample flow: load, prefill, then run the whole hide in one click.
      void runEncode(presetMessage)
    } else if (mode === 'reveal') {
      void runReveal()
    }
  }

  async function runEncode(messageOverride?: string) {
    const bitmap = bitmapRef.current
    const file = fileRef.current
    if (!bitmap || !file) return
    const text = messageOverride ?? message
    const bytes = new TextEncoder().encode(text)
    setEncodeError(null)
    if (bytes.length === 0) {
      setEncodeError('Type a message first — hiding nothing produces a PNG that only contains a header.')
      return
    }
    const availableBits = bitmap.width * bitmap.height * 3
    const neededBits = 8 * (bytes.length + HEADER_BYTES)
    if (neededBits > availableBits) {
      const shortfall = neededBits - availableBits
      setEncodeError(`Does not fit — short by exactly ${shortfall.toLocaleString()} bits (${Math.ceil(shortfall / 8)} bytes). Shorten the message or use a larger image.`)
      return
    }
    setBusy(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('canvas unavailable')
      ctx.drawImage(bitmap, 0, 0)
      const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height)
      const px = img.data

      // Payload: magic + little-endian length + message bytes (the layout in
      // the header comment, and the same layout the reveal step reads).
      const payload = new Uint8Array(HEADER_BYTES + bytes.length)
      payload.set(MAGIC)
      payload[4] = bytes.length & 0xff
      payload[5] = (bytes.length >>> 8) & 0xff
      payload[6] = (bytes.length >>> 16) & 0xff
      payload[7] = (bytes.length >>> 24) & 0xff
      payload.set(bytes, HEADER_BYTES)

      // One bit per R, G, B channel (alpha untouched), MSB-first per byte,
      // scanline order. Index math: bit i lands on pixel i/3, channel i%3.
      let bitIdx = 0
      for (let byteIdx = 0; byteIdx < payload.length; byteIdx++) {
        const byte = payload[byteIdx]
        for (let b = 7; b >= 0; b--) {
          const bit = (byte >> b) & 1
          const pxIdx = ((bitIdx / 3) | 0) * 4 + (bitIdx % 3)
          px[pxIdx] = (px[pxIdx] & 0xfe) | bit
          bitIdx++
        }
      }
      ctx.putImageData(img, 0, 0)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('could not re-encode the PNG')
      // Drop the previous proof pair's URLs right before minting the new one —
      // the state swap below happens in the same task, so nothing re-renders
      // against a revoked URL.
      revokeUrls()
      const originalUrl = URL.createObjectURL(file)
      const stegoUrl = URL.createObjectURL(blob)
      urlRef.current.push(originalUrl, stegoUrl)
      setEncodeResult({
        originalUrl,
        stegoUrl,
        originalBytes: file.size,
        stegoBytes: blob.size,
        hiddenBytes: bytes.length,
        blob,
      })
    } catch {
      setEncodeError('The encode failed unexpectedly — the canvas refused the pixel pass.')
    } finally {
      setBusy(false)
    }
  }

  function runReveal() {
    const bitmap = bitmapRef.current
    if (!bitmap) return
    setRevealError(null)
    setRevealResult(null)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('canvas unavailable')
      ctx.drawImage(bitmap, 0, 0)
      const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height)
      const px = img.data
      const availableBits = bitmap.width * bitmap.height * 3
      if (availableBits < HEADER_BYTES * 8) {
        setRevealError(`That image is too small to carry a header (${availableBits} bits available, ${HEADER_BYTES * 8} needed).`)
        return
      }
      const readBit = (i: number): number => px[((i / 3) | 0) * 4 + (i % 3)] & 1
      const readByte = (start: number): number => {
        let v = 0
        for (let b = 0; b < 8; b++) v = (v << 1) | readBit(start + b)
        return v
      }

      const magic = [readByte(0), readByte(8), readByte(16), readByte(24)]
      if (magic[0] !== MAGIC[0] || magic[1] !== MAGIC[1] || magic[2] !== MAGIC[2] || magic[3] !== MAGIC[3]) {
        setRevealError('The first pixels do not carry the SGW1 signature — this image was not written by this tool, or it was re-encoded, resized, screenshotted or converted since it was (all of which destroy the payload).')
        return
      }
      // Length is little-endian: the same order the encoder wrote it.
      const lenBytes = [readByte(32), readByte(40), readByte(48), readByte(56)]
      const len = lenBytes[0] | (lenBytes[1] << 8) | (lenBytes[2] << 16) | (lenBytes[3] << 24)
      if (len < 0 || 8 * (len + HEADER_BYTES) > availableBits) {
        setRevealError(`The header says the message is ${len.toLocaleString()} bytes, but this image can hold at most ${Math.floor((availableBits / 8) - HEADER_BYTES).toLocaleString()} — a re-encode or resize scrambled the header, or this PNG was never the carrier.`)
        return
      }
      const out = new Uint8Array(len)
      for (let i = 0; i < len; i++) out[i] = readByte(HEADER_BYTES * 8 + i * 8)
      const check = utf8Validate(out)
      if (!check.ok) {
        setRevealError(`The restored bytes fail UTF-8 decoding at byte ${check.at} (value 0x${check.value.toString(16).padStart(2, '0')}) — the payload is damaged. The magic and length survived, so the damage starts inside the message itself.`)
        return
      }
      setRevealResult({ text: new TextDecoder('utf-8').decode(out), bytes: len })
    } catch {
      setRevealError('The reveal failed unexpectedly — the canvas refused the pixel pass.')
    }
  }

  // The sample draws a colorful 320×200 scene in-tab (gradient + shapes, no
  // fetch), re-encodes it as a real PNG File, loads it through the normal
  // pipeline and prefills a short message — one click then shows the whole
  // hide → proof → download flow.
  function loadSample() {
    setMode('hide')
    setImageError(null)
    setEncodeError(null)
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 200
    const ctx = c.getContext('2d')
    if (!ctx) return
    const sky = ctx.createLinearGradient(0, 0, 320, 200)
    sky.addColorStop(0, '#fef3c7')
    sky.addColorStop(0.55, '#fda4af')
    sky.addColorStop(1, '#fbbf24')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 320, 200)
    ctx.fillStyle = '#059669'
    ctx.beginPath()
    ctx.arc(240, 64, 42, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1c1917'
    ctx.fillRect(48, 120, 96, 60)
    ctx.fillStyle = '#fafaf9'
    ctx.beginPath()
    ctx.moveTo(48, 120)
    ctx.lineTo(96, 76)
    ctx.lineTo(144, 120)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#7c2d12'
    ctx.beginPath()
    ctx.ellipse(200, 150, 60, 24, 0, 0, Math.PI * 2)
    ctx.fill()
    const demoMessage = 'This message rode in on the least significant bits.'
    c.toBlob((blob) => {
      if (!blob) return
      const file = new File([blob], 'shareonweb-sample.png', { type: 'image/png' })
      void loadFile(file, demoMessage)
    }, 'image/png')
  }

  return (
    <div className="space-y-4">
      {/* mode picker */}
      <div className="flex w-fit gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Hide or reveal">
        {(['hide', 'reveal'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m)
              if (m === 'reveal' && bitmapRef.current) runReveal()
            }}
            className={
              mode === m
                ? 'rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                : 'rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
            }
          >
            {m === 'hide' ? 'Hide a message' : 'Reveal a message'}
          </button>
        ))}
      </div>

      {/* drop zone — one image serves both modes */}
      <div data-testid="steg-drop">
        <DropZone
          onFiles={(files) => void loadFile(files[0])}
          accept="image/png"
          multiple={false}
          title="Drop one PNG"
          hint=".png only — JPEG is lossy and its least significant bits do not survive; the exact pixels are the point here."
        />
      </div>

      {imageError && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          <TriangleAlert className="mr-1.5 inline size-4 align-[-3px]" aria-hidden="true" />
          {imageError}
        </p>
      )}

      {imageInfo && (
        <p className="text-sm text-muted-foreground">
          <ImageIcon className="mr-1 inline size-4 text-primary align-[-3px]" aria-hidden="true" />
          {imageInfo.name} · {imageInfo.width}×{imageInfo.height} px · {formatBytes(imageInfo.bytes)}
        </p>
      )}

      {/* capacity — readout BEFORE encoding, exact numbers, verdict spelled out */}
      {mode === 'hide' && imageInfo && capacity && (
        <div data-testid="steg-capacity" className="rounded-xl border bg-card p-4" role="status">
          <p className="text-sm font-semibold">Capacity check — before anything is written</p>
          <div className="mt-2 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
            <p>
              Available: {imageInfo.width}×{imageInfo.height}×3 ={' '}
              <span className="font-mono text-foreground">{capacity.availableBits.toLocaleString()}</span> bits ({formatBytes(capacity.availableBits / 8)})
            </p>
            <p>
              Needed: 8 × ({messageBytes.length.toLocaleString()} message bytes + {HEADER_BYTES} header bytes) ={' '}
              <span className="font-mono text-foreground">{capacity.neededBits.toLocaleString()}</span> bits
            </p>
          </div>
          {messageBytes.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Type a message to see the verdict.</p>
          ) : capacity.fits ? (
            <p className="mt-2 flex items-center gap-2 text-sm font-medium text-primary">
              <Check className="size-4" aria-hidden="true" />
              Fits — the payload would use {Math.max(1, Math.round((capacity.neededBits / capacity.availableBits) * 100))}% of the pixel room.
            </p>
          ) : (
            <p className="mt-2 flex items-center gap-2 text-sm font-medium text-destructive">
              <X className="size-4" aria-hidden="true" />
              Does not fit — short by exactly {(capacity.neededBits - capacity.availableBits).toLocaleString()} bits ({Math.ceil((capacity.neededBits - capacity.availableBits) / 8)} bytes). Nothing is written.
            </p>
          )}
        </div>
      )}

      {mode === 'hide' ? (
        <>
          <div className="rounded-xl border bg-card p-4">
            <Label htmlFor="steg-message">Message to hide (UTF-8)</Label>
            <Textarea
              id="steg-message"
              data-testid="steg-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Short and exact — every re-encode of the exported PNG elsewhere will destroy this"
              className="mt-2 min-h-20 max-h-40 overflow-y-auto font-mono text-sm"
              spellCheck={false}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" data-testid="steg-encode" onClick={() => void runEncode()} disabled={!imageInfo || busy}>
                <Eye className="size-4" aria-hidden="true" /> Write it into the pixels
              </Button>
              <Button type="button" size="sm" variant="outline" data-testid="steg-sample" onClick={loadSample}>
                <Wand2 className="size-4" aria-hidden="true" /> Draw the sample image and hide a message
              </Button>
            </div>
            {!imageInfo && (
              <p className="mt-2 text-xs text-muted-foreground">Load a PNG first — the button enables once the pixels are in memory.</p>
            )}
            {encodeError && (
              <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {encodeError}
              </p>
            )}
          </div>

          {encodeResult && (
            <div data-testid="steg-result" className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">Proof — the two should look identical</p>
                <Button type="button" size="sm" variant="outline" onClick={() => downloadBlob(encodeResult.blob, 'hidden-message.png')}>
                  <Download className="size-4" aria-hidden="true" /> Download the stego PNG
                </Button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <figure className="min-w-0">
                  <img src={encodeResult.originalUrl} alt="The original PNG, before any bits were written" className="max-h-80 w-full rounded-lg border bg-muted object-contain" />
                  <figcaption className="mt-1.5 text-xs text-muted-foreground">Original · {formatBytes(encodeResult.originalBytes)}</figcaption>
                </figure>
                <figure className="min-w-0">
                  <img src={encodeResult.stegoUrl} alt="The stego PNG, carrying the hidden message in its least significant bits" className="max-h-80 w-full rounded-lg border bg-muted object-contain" />
                  <figcaption className="mt-1.5 text-xs text-muted-foreground">With the message · {formatBytes(encodeResult.stegoBytes)}</figcaption>
                </figure>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {encodeResult.hiddenBytes.toLocaleString()} bytes are riding in the least significant bits. The two
                byte sizes differ because the PNG stream is rebuilt; the visible pixels differ by at most 1/256
                per channel — the eye cannot see it, but the bytes can be read back exactly.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Reveal from the loaded PNG</p>
            <Button type="button" size="sm" variant="outline" onClick={runReveal} disabled={!imageInfo}>
              <Eye className="size-4" aria-hidden="true" /> Read the bits
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Reading happens automatically when an image loads in this mode — the button re-runs it.
          </p>
          {revealError && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {revealError}
            </p>
          )}
          {revealResult && (
            <div className="mt-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
              <p className="flex items-center gap-2 text-sm font-medium text-primary">
                <Check className="size-4" aria-hidden="true" /> Found — {revealResult.bytes.toLocaleString()} bytes decoded as strict UTF-8:
              </p>
              <code data-testid="steg-reveal" className="mt-2 block break-all font-mono text-sm" aria-label="The revealed message">
                {revealResult.text}
              </code>
            </div>
          )}
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Fragility, honestly: any re-encode, resize, screenshot or format change destroys the
            payload — only the exact PNG this tool (or a compatible LSB writer) produced will reveal.
            If an &ldquo;obviously same-looking&rdquo; image refuses, that is why.
          </p>
        </div>
      )}

      {/* the fixed layout, stated for anyone building a compatible reader */}
      <p className="text-xs leading-relaxed text-muted-foreground">
        The layout, so others can decode: the header is the four ASCII bytes S G W 1, then the
        message byte-length as a 4-byte little-endian integer, then the message bytes. Bits go in
        most-significant first, one per color channel in R, G, B order (alpha untouched), pixels
        walked in scanline order from the top-left. Channel order and direction are fixed —
        a reader on any platform can follow them.
      </p>

      <PrivacyStrip detail="This page writes nothing to storage — not even preferences. The image and the message live in this tab's memory only; a reload wipes everything, the encode and reveal are plain canvas math on this device, and no pixel or byte is ever uploaded." />
    </div>
  )
}
