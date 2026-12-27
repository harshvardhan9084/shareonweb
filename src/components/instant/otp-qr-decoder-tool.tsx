'use client'

// OTP QR Decoder — reads a QR image containing an otpauth:// URI, parses
// the fields (secret, algorithm, digits, period, label), and explains any
// unsupported parameters. Runs entirely on this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface OtpFields {
  label: string
  secret: string
  algorithm: string
  digits: string
  period: string
  extras: { key: string; value: string }[]
}

interface BarcodeDetectorInterface {
  detect(image: CanvasImageSource): Promise<{ rawValue: string }[]>
}

declare const BarcodeDetector: {
  new (options?: { formats?: string[] }): BarcodeDetectorInterface
}

function parseOtpauth(uri: string): OtpFields | null {
  if (!uri.startsWith('otpauth://')) return null
  const schemeEnd = uri.indexOf('/', 'otpauth://'.length)
  if (schemeEnd === -1) return null
  const type = uri.slice('otpauth://'.length, schemeEnd)
  const rest = uri.slice(schemeEnd + 1)
  const qIndex = rest.indexOf('?')
  const labelPart = qIndex === -1 ? rest : rest.slice(0, qIndex)
  const query = qIndex === -1 ? '' : rest.slice(qIndex + 1)
  const params = new URLSearchParams(query)
  const secret = params.get('secret') ?? ''
  if (!secret) return null
  const algorithm = (params.get('algorithm') ?? 'SHA1').toUpperCase()
  const digits = params.get('digits') ?? '6'
  const period = params.get('period') ?? '30'
  const extras: { key: string; value: string }[] = []
  params.forEach((value, key) => {
    if (!['secret', 'algorithm', 'digits', 'period'].includes(key)) {
      extras.push({ key, value })
    }
  })
  return { label: decodeURIComponent(labelPart) || type, secret, algorithm, digits, period, extras }
}

export function OtpQrDecoderTool() {
  const [fields, setFields] = useState<OtpFields | null>(null)
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('otp-qr-decoder', DEFAULTS)
  void settings
  void set

  const decodeImage = useCallback(async (file: File) => {
    setError('')
    try {
      const img = new Image()
      const url = URL.createObjectURL(file)
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('Could not load image'))
        img.src = url
      })
      const canvas = canvasRef.current
      if (!canvas) return
      const scale = Math.min(1, 800 / Math.max(img.width, img.height))
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      const detector = new BarcodeDetector({ formats: ['qr_code'] })
      const codes = await detector.detect(canvas)
      if (!codes.length) {
        setError('No QR code found in that image.')
        toast.error('No QR code found in that image.')
        return
      }
      const raw = codes[0].rawValue
      const parsed = parseOtpauth(raw)
      if (!parsed) {
        setError('That QR does not contain an otpauth:// URI.')
        toast.error('That QR does not contain an otpauth:// URI.')
        return
      }
      setFields(parsed)
      toast.success('QR decoded successfully.')
    } catch {
      setError('QR decoding is not available in this browser.')
      toast.error('QR decoding is not available in this browser.')
    }
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    if (files[0]) decodeImage(files[0])
  }, [decodeImage])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. The image and secret never leave your device." />
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <DropZone
        onFiles={handleFiles}
        title="Drop a QR code image here"
        hint="PNG, JPG, or WebP containing an otpauth:// QR code"
        accept="image/*"
        multiple={false}
      />
      {error && (
        <p className="text-sm text-destructive" role="alert">{error}</p>
      )}
      {fields && (
        <Card>
          <CardContent className="space-y-4 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <Label className="text-xs text-muted-foreground">Label</Label>
                <p className="truncate font-medium">{fields.label}</p>
              </div>
              <Badge variant="secondary">otpauth</Badge>
            </div>
            <Separator />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Secret</Label>
                <p className="break-all font-mono text-sm">{fields.secret}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Algorithm</Label>
                <p className="text-sm">{fields.algorithm}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Digits</Label>
                <p className="text-sm">{fields.digits}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Period (s)</Label>
                <p className="text-sm">{fields.period}</p>
              </div>
            </div>
            {fields.extras.length > 0 && (
              <>
                <Separator />
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Extra parameters</Label>
                  <p className="text-sm text-muted-foreground">
                    These parameters are not standard for otpauth and are ignored by most
                    authenticator apps. You can safely ignore them when setting up manually.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {fields.extras.map((ex) => (
                      <Badge key={ex.key} variant="outline" className="font-mono text-xs">
                        {ex.key}={ex.value}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
            <Separator />
            <p className="text-sm text-muted-foreground">
              This tool decodes the URI but does not generate codes. Copy the secret into your
              authenticator app manually to set up the account.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(fields.secret)}
              >
                Copy secret
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(fields.label)}
              >
                Copy label
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}