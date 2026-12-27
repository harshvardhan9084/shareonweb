'use client'

// Regex Builder — build simple regex patterns for email, date, and IP from
// plain-language choices. Everything runs in this tab with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { type: 'email', flags: '' }

export function RegexGeneratorSimpleTool() {
  const [settings, set] = useToolSettings('regex-generator-simple', DEFAULTS)
  const [pattern, setPattern] = useState('')

  const buildPattern = useCallback(() => {
    let p = ''
    switch (settings.type) {
      case 'email':
        p = '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        break
      case 'date':
        p = '^(19|20)\d{2}[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])$'
        break
      case 'ip':
        p = '^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$'
        break
    }
    if (settings.flags) p = p + '/' + settings.flags
    setPattern(p)
    if (!p) toast.error('Pick a pattern type first.')
  }, [settings])

  const downloadPattern = useCallback(() => {
    if (!pattern) {
      toast.error('Generate a pattern first.')
      return
    }
    const blob = new Blob([pattern], { type: 'text/plain' })
    downloadBlob(blob, 'regex-pattern.txt')
  }, [pattern])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pattern-type">Pattern Type</Label>
          <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
            <SelectTrigger id="pattern-type" className="min-h-11 w-full">
              <span>{settings.type === 'email' ? 'Email' : settings.type === 'date' ? 'Date' : 'IP Address'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="ip">IP Address</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="flags">Flags</Label>
          <Select value={settings.flags} onValueChange={(v) => set({ flags: v })}>
            <SelectTrigger id="flags" className="min-h-11 w-full">
              <span>{settings.flags || 'None'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">None</SelectItem>
              <SelectItem value="i">i (case-insensitive)</SelectItem>
              <SelectItem value="g">g (global)</SelectItem>
              <SelectItem value="gi">gi (both)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={buildPattern} className="min-h-11 w-full sm:w-auto">
        Generate Regex
      </Button>
      {pattern && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{pattern}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(pattern)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadPattern}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
          <TwoStepClear
            question="Clear the generated regex?"
            onErase={() => { setPattern(''); set({ type: 'email', flags: '' }) }}
          />
        </div>
      )}
    </div>
  )
}
