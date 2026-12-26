'use client'

// Anagram Checker — compares two words or phrases to see if they use the same
// letters (ignoring spaces, punctuation, and case). Everything is computed
// locally with plain browser APIs; nothing is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function AnagramCheckerTool() {
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [settings, setSettings] = useToolSettings('anagram-checker', {
    ignoreCase: true,
    ignorePunctuation: true,
  })

  const normalize = useCallback(
    (text: string) => {
      let normalized = text
      if (settings.ignoreCase) normalized = normalized.toLowerCase()
      if (settings.ignorePunctuation) {
        normalized = normalized.replace(/[^\p{L}\p{N}]/gu, '')
      }
      return normalized.split('').sort().join('')
    },
    [settings.ignoreCase, settings.ignorePunctuation]
  )

  const isAnagram = useMemo(() => {
    if (!first.trim() || !second.trim()) return null
    return normalize(first) === normalize(second)
  }, [first, second, normalize])

  const handleCopy = useCallback(() => {
    if (isAnagram === null) {
      toast.error('Type both words or phrases first.')
      return
    }
    const verdict = isAnagram ? 'anagrams' : 'not anagrams'
    copyWithFeedback(`"${first}" and "${second}" are ${verdict}.`)
  }, [first, second, isAnagram])

  const handleDownload = useCallback(() => {
    if (isAnagram === null) {
      toast.error('Type both words or phrases first.')
      return
    }
    const verdict = isAnagram ? 'are anagrams' : 'are not anagrams'
    const content = `Anagram Checker Result\n\n"${first}" and "${second}" ${verdict}.\n`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('anagram-result.txt'))
  }, [first, second, isAnagram])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="first-word">First word or phrase</Label>
          <Input
            id="first-word"
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            placeholder="e.g. listen"
            className="min-h-11"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="second-word">Second word or phrase</Label>
          <Input
            id="second-word"
            value={second}
            onChange={(e) => setSecond(e.target.value)}
            placeholder="e.g. silent"
            className="min-h-11"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </div>

      {isAnagram !== null && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              {isAnagram ? (
                <>
                  <Check className="h-5 w-5 text-green-600" aria-hidden="true" />
                  <span>These are anagrams</span>
                </>
              ) : (
                <>
                  <X className="h-5 w-5 text-red-600" aria-hidden="true" />
                  <span>These are not anagrams</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-sm text-muted-foreground">
              {isAnagram
                ? `"${first}" and "${second}" use the same letters.`
                : `"${first}" and "${second}" differ in their letter counts.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleCopy}
              >
                <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                Copy verdict
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                Download
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isAnagram === null && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/50 p-3">
          <Badge variant="secondary" className="shrink-0">
            Tip
          </Badge>
          <p className="text-sm text-muted-foreground">
            Type both words or phrases to see the live result.
          </p>
        </div>
      )}
    </div>
  )
}
