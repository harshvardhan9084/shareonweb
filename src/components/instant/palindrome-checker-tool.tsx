'use client'

// Palindrome Checker — checks if a word or phrase reads the same forward and backward,
// ignoring case and punctuation. All logic runs locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PalindromeCheckerTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('palindrome-checker', { live: true })

  const normalize = useCallback((text: string) => {
    return text.toLowerCase().replace(/[^a-z0-9]/g, '')
  }, [])

  const { isPalindrome, normalized } = useMemo(() => {
    const clean = normalize(value)
    if (!clean) return { isPalindrome: null, normalized: '' }
    return { isPalindrome: clean === clean.split('').reverse().join(''), normalized: clean }
  }, [value, normalize])

  const check = useCallback(() => {
    if (!normalized) {
      toast.error('Enter a word or phrase first.')
      return
    }
    if (settings.live) return
    // If not live, still show a toast for clarity
    toast.success(isPalindrome ? 'Yes, it is a palindrome.' : 'No, it is not a palindrome.')
  }, [normalized, isPalindrome, settings.live])

  const copyResult = useCallback(() => {
    if (isPalindrome === null) {
      toast.error('Nothing to copy yet.')
      return
    }
    const verdict = isPalindrome ? 'is a palindrome' : 'is not a palindrome'
    copyWithFeedback(`"${value.trim()}" ${verdict}.`)
  }, [value, isPalindrome])

  const clear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays in this tab — no text is ever sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="palindrome-input">Word or phrase</Label>
        <Input
          id="palindrome-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type something like 'never odd or even'"
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={check} className="min-h-11">
          Check
        </Button>
        <Button variant="outline" className="min-h-11" onClick={copyResult}>
          <Copy className="mr-2 h-4 w-4" />
          Copy verdict
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={clear}>
          <X className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {isPalindrome !== null && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center gap-2">
            {isPalindrome ? (
              <Badge className="bg-green-500/15 text-green-700">
                <Check className="mr-1 h-3.5 w-3.5" />
                Palindrome
              </Badge>
            ) : (
              <Badge variant="destructive">Not a palindrome</Badge>
            )}
          </div>
          {normalized && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Compared text:</p>
              <code className="block break-all rounded bg-muted p-2 text-sm">{normalized}</code>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
