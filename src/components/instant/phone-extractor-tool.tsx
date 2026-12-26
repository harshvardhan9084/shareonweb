'use client'

// Phone Extractor — scans text for phone numbers in common formats and
// normalizes them to E.164 style (+country code number). All processing
// happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PhoneExtractorTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('phone-extractor', { international: true })

  // Match phone numbers: optional +, optional country code, then 7-15 digits
  // with optional separators (space, dash, dot, parentheses).
  const extractPhones = useCallback((text: string): string[] => {
    if (!text.trim()) return []
    const regex = /\+?[\d\s().-]{7,20}/g
    const matches = text.match(regex) || []
    return matches
      .map((m) => m.trim())
      .filter((m) => /\d/.test(m))
      .map((m) => {
        // Strip all non-digit chars except leading +
        const digits = m.replace(/[^\d+]/g, '')
        return digits
      })
      .filter((m) => m.length >= 7 && m.length <= 15)
      .map((m) => {
        // If no + and international is on, assume US default country code 1
        if (settings.international && !m.startsWith('+')) {
          // If it's already 10 digits, assume US; if 11 starts with 1, keep
          if (m.length === 10) return '+' + '1' + m
          if (m.length === 11 && m.startsWith('1')) return '+' + m
        }
        return m.startsWith('+') ? m : '+' + m
      })
      .filter((v, i, arr) => arr.indexOf(v) === i)
  }, [settings.international])

  const results = useMemo(() => extractPhones(value), [value, extractPhones])

  const handleCopy = useCallback(() => {
    if (!results.length) {
      toast.error('No phone numbers found to copy.')
      return
    }
    copyWithFeedback(results.join('\n'))
  }, [results])

  const handleDownload = useCallback(() => {
    if (!results.length) {
      toast.error('No phone numbers found to download.')
      return
    }
    const blob = new Blob([results.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('phone-numbers.txt'))
  }, [results])

  const handleClear = useCallback(() => {
    setValue('')
    toast.success('Cleared input.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No text leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="phone-input">Text containing phone numbers</Label>
        <Textarea
          id="phone-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste any text with phone numbers..."
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleCopy}
          disabled={!results.length}
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleDownload}
          disabled={!results.length}
        >
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleClear}
          disabled={!value}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {results.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Found</span>
            <Badge variant="secondary" className="min-h-6">{results.length}</Badge>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border bg-background p-3">
            <ul className="space-y-1">
              {results.map((phone, i) => (
                <li key={i} className="font-mono text-sm break-all">
                  {phone}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {!results.length && value.trim() && (
        <p className="text-sm text-muted-foreground">No phone numbers found in that text.</p>
      )}
    </div>
  )
}
