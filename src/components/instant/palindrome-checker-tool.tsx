'use client'

// Palindrome Checker — checks if a word or phrase reads the same forwards
// and backwards, ignoring case, spaces, and punctuation. Everything runs
// on-device with plain browser APIs; no text ever leaves this tab.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showReversed: true }

function cleanText(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function PalindromeCheckerTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('palindrome-checker', DEFAULTS)

  const cleaned = useMemo(() => cleanText(value), [value])
  const reversed = useMemo(() => cleaned.split('').reverse().join(''), [cleaned])
  const isPalindrome = cleaned.length > 0 && cleaned === reversed

  const handleCopy = async () => {
    if (!cleaned) {
      toast.error('Type or paste something first.')
      return
    }
    const text = `${isPalindrome ? 'Palindrome' : 'Not a palindrome'}: ${cleaned}`
    await copyWithFeedback(text)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="palindrome-input">Word or phrase</Label>
        <Input
          id="palindrome-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. A man, a plan, a canal: Panama"
          className="min-h-11"
          autoComplete="off"
        />
      </div>

      <div className="flex items-center justify-between gap-4 rounded-md border border-border p-3">
        <Label htmlFor="show-reversed" className="text-sm font-normal">
          Show reversed text
        </Label>
        <Switch
          id="show-reversed"
          checked={settings.showReversed}
          onCheckedChange={(checked) => set({ showReversed: checked })}
        />
      </div>

      <div
        className="rounded-md border p-4 text-center"
        role="status"
        aria-live="polite"
      >
        {cleaned.length === 0 ? (
          <p className="text-muted-foreground">
            Type or paste text above to check if it&apos;s a palindrome.
          </p>
        ) : (
          <>
            <p
              className={`text-xl font-semibold ${
                isPalindrome ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {isPalindrome ? 'It\'s a palindrome!' : 'Not a palindrome.'}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Cleaned: <span className="font-mono">{cleaned}</span>
            </p>
            {settings.showReversed && (
              <p className="mt-1 text-sm text-muted-foreground">
                Reversed: <span className="font-mono">{reversed}</span>
              </p>
            )}
          </>
        )}
      </div>

      <Button
        onClick={handleCopy}
        className="min-h-11 w-full sm:w-auto"
        disabled={cleaned.length === 0}
      >
        Copy result
      </Button>
    </div>
  )
}
