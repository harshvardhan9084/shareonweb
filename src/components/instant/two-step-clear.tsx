'use client'

// TwoStepClear — the shared destructive "clear everything" control.
//
// One click used to erase real work in tools whose payload is a life, not a
// calculation: punches, invoices, bibliographies, schemas, a tray of grabbed
// frames. This component makes erasure a two-step act — the trigger is
// replaced inline by a question with Erase / Keep buttons, and if the person
// walks away the question reverts after a few seconds. Tools whose data is
// small or regenerable keep their one-click clears.

import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'

export function TwoStepClear({
  question,
  onErase,
  trigger,
  className,
  confirmLabel = 'Erase',
  keepLabel = 'Keep',
  testId,
}: {
  /** The inline question, e.g. "Erase every punch this week?" */
  question: string
  /** Called only after the person presses the confirm button. */
  onErase: () => void
  /** Optional custom trigger content; defaults to a "Clear all" ghost button. */
  trigger?: React.ReactNode
  /** Layout classes for the confirming row (defaults to an inline flex). */
  className?: string
  confirmLabel?: string
  keepLabel?: string
  testId?: string
}) {
  const [confirming, setConfirming] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const eraseRef = useRef<HTMLButtonElement>(null)
  const wasConfirming = useRef(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  // Keyboard continuity: the confirm row REPLACES the trigger in place, so
  // without help focus drops to <body> and keyboard users restart tabbing
  // from the top of the page. Move focus onto the Erase button when the row
  // appears, and hand it back to the trigger when the row leaves — whether
  // that was Keep, the ~6s revert, or a completed erase.
  useEffect(() => {
    if (confirming) {
      wasConfirming.current = true
      eraseRef.current?.focus()
    } else if (wasConfirming.current) {
      wasConfirming.current = false
      triggerRef.current?.focus()
    }
  }, [confirming])

  const arm = () => {
    setConfirming(true)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setConfirming(false), 6000)
  }

  const erase = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    setConfirming(false)
    onErase()
  }

  if (confirming) {
    return (
      <span className={className ?? 'flex flex-wrap items-center gap-2 text-xs'}>
        {/* alert role so the appearing question is announced — the row
            auto-reverts after ~6s, so a silent appearance would be missed */}
        <span role="alert">{question}</span>
        <Button
          ref={eraseRef}
          type="button"
          size="sm"
          variant="destructive"
          className="h-11 sm:h-8"
          onClick={erase}
          data-testid={testId ? `${testId}-erase` : undefined}
        >
          {confirmLabel}
        </Button>
        <Button type="button" size="sm" variant="ghost" className="h-11 sm:h-8" onClick={() => setConfirming(false)}>
          {keepLabel}
        </Button>
      </span>
    )
  }

  return (
    <Button ref={triggerRef} type="button" size="sm" variant="ghost" className="h-11 text-muted-foreground sm:h-9" onClick={arm} data-testid={testId}>
      {trigger ?? (
        <>
          <Trash2 className="size-4" aria-hidden="true" /> Clear all
        </>
      )}
    </Button>
  )
}
