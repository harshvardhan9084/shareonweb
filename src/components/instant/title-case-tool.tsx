'use client'

// Title Case — AP-style title casing with small-word handling.
// Everything runs locally in this tab; no text leaves the device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preserveCaps: true }

const SMALL_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'if',
  'in', 'into', 'nor', 'of', 'on', 'onto', 'or', 'per', 'so', 'than',
  'that', 'the', 'to', 'up', 'upon', 'via', 'with', 'yet',
])

function capitalizeWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
}

function titleCaseLine(line: string, preserveCaps: boolean): string {
  return line
    .split(/\s+/)
    .filter(Boolean)
    .map((raw, idx, arr) => {
      const isFirst = idx === 0
      const isLast = idx === arr.length - 1
      const isAllCaps = /^[A-Z0-9]+$/.test(raw)
      const isHyphenated = raw.includes('-')

      if (isHyphenated) {
        return raw
          .split('-')
          .map((part, pIdx, parts) => {
            const lower = part.toLowerCase()
            if (!isFirst && !isLast && pIdx > 0 && pIdx < parts.length - 1 && SMALL_WORDS.has(lower)) {
              return lower
            }
            return preserveCaps && isAllCaps ? part : capitalizeWord(part)
          })
          .join('-')
      }

      const lower = raw.toLowerCase()
      if (!isFirst && !isLast && SMALL_WORDS.has(lower)) {
        return lower
      }
      if (preserveCaps && isAllCaps) {
        return raw
      }
      return capitalizeWord(raw)
    })
    .join(' ')
}

export function TitleCaseTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('title-case', DEFAULTS)

  const result = useMemo(() => {
    if (!value.trim()) return ''
    return value
      .split(/\n+/)
      .map((line) => titleCaseLine(line, settings.preserveCaps))
      .join('\n')
  }, [value, settings.preserveCaps])

  const handleCopy = async () => {
    if (!result) {
      toast.error('Nothing to copy yet — type a headline first.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (!ok) toast.error('Could not copy. Your browser may have blocked it.')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="title-input">Your headline</Label>
        <Textarea
          id="title-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type or paste a headline…"
          rows={4}
          className="min-h-11 resize-y"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="title-output">Title case result</Label>
        <Textarea
          id="title-output"
          value={result}
          placeholder="Your title-cased text appears here…"
          readOnly
          className="min-h-11 resize-y"
        />
      </div>

      <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={handleCopy}>
        Copy result
      </Button>

      <div className="flex items-center gap-2">
        <input
          id="preserve-caps"
          type="checkbox"
          checked={settings.preserveCaps}
          onChange={(e) => set({ preserveCaps: e.target.checked })}
          className="h-4 w-4"
        />
        <Label htmlFor="preserve-caps" className="text-sm text-muted-foreground">
          Keep all-caps words (like NASA) as-is
        </Label>
      </div>
    </div>
  )
}