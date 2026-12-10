'use client'

// Printable join sheet for classroom / webinar-room hosts: one big QR of the
// join URL, the session code in very large type, the session title and two
// honest instruction lines — sized for a projector or a printout. Printing
// uses the classic visibility switch: a body class plus a component-local
// @media print style tag hide everything except the printable sheet, and the
// class is removed on afterprint so the page never prints wrong afterwards.

import { useEffect } from 'react'
import QRCode from 'react-qr-code'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { BrandMark } from '@/components/platform/app-icon'

interface QrSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Absolute join URL (joinUrl of the raw session code). */
  url: string
  /** Raw 6-character session code, for the "type the code" line. */
  rawCode: string
  /** Formatted code (7K2-T29) shown in large type. */
  code: string
  /** Optional session title shown at the top of the sheet. */
  title: string | null
}

const PRINT_CLASS = 'sow-print-qr'
const PRINT_STYLE_ID = 'sow-print-qr-style'
const PRINT_CSS =
  '@media print { body.sow-print-qr * {visibility:hidden} body.sow-print-qr .sow-qr-printable, body.sow-print-qr .sow-qr-printable * {visibility:visible} body.sow-print-qr .sow-qr-printable {position:fixed; inset:0; background:#fff} }'

export function QrSheet({ open, onOpenChange, url, rawCode, code, title }: QrSheetProps) {
  // While the sheet is open, keep the print leftovers swept: afterprint
  // removes the class + style tag, and closing/unmounting does the same so
  // a lost afterprint can never leak the class onto the page.
  useEffect(() => {
    if (!open) return
    const cleanup = () => {
      document.body.classList.remove(PRINT_CLASS)
      document.getElementById(PRINT_STYLE_ID)?.remove()
    }
    window.addEventListener('afterprint', cleanup)
    return () => {
      window.removeEventListener('afterprint', cleanup)
      cleanup()
    }
  }, [open])

  function print() {
    if (!document.getElementById(PRINT_STYLE_ID)) {
      const style = document.createElement('style')
      style.id = PRINT_STYLE_ID
      style.textContent = PRINT_CSS
      document.head.appendChild(style)
    }
    document.body.classList.add(PRINT_CLASS)
    window.print()
  }

  let host = ''
  try {
    host = new URL(url).host
  } catch {
    host = ''
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="qr-sheet">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BrandMark className="size-5 text-primary" variant="mono" aria-hidden="true" />
            Join sheet for the room
          </DialogTitle>
          <DialogDescription>
            Put this where the room can see it: a projector, a shared screen or a printout.
          </DialogDescription>
        </DialogHeader>
        <div className="sow-qr-printable mx-auto rounded-xl border bg-white px-6 py-8 text-center">
          {title ? <p className="text-base font-semibold text-gray-900">{title}</p> : null}
          <div className="mx-auto mt-4 w-fit" role="img" aria-label={`QR code for session ${code}`}>
            <QRCode value={url} size={220} />
          </div>
          <p className="mt-5 font-mono text-5xl font-semibold tracking-[0.3em] text-gray-900" translate="no">
            {code}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-gray-700">
            Point a phone camera at the code, or open this session on any device.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-gray-700">
            No camera? Type the code at {host ? `${host}/${rawCode}` : rawCode}
          </p>
        </div>
        <Button variant="outline" className="w-full" data-testid="qr-sheet-print" onClick={print}>
          <Printer className="size-4" aria-hidden="true" /> Print
        </Button>
      </DialogContent>
    </Dialog>
  )
}
