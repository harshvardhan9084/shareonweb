'use client'

// Camel Case Converter — converts text into camelCase, PascalCase, or dot.case
// for code naming. Fully on-device: no text ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'camel' as 'camel' | 'pascal' | 'dot' }

function toCase(word: string, mode: 'camel' | 'pascal' | 'dot') {
  const clean = word.replace(/[^a-zA-Z0-9]+/g, ' ').trim()
  if (!clean) return ''
  const words = clean.split(/\s+/)
  if (mode === 'dot') {
    return words.map((w) => w.toLowerCase()).join('.')
  }
  const first = mode === 'pascal' ? words[0].charAt(0).toUpperCase() + words[0].slice(1).toLowerCase() : words[0].toLowerCase()
  const rest = words.slice(1).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
  return [first, ...rest].join('')
}

export function CamelCaseConvertTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('camel-case-convert', DEFAULTS)

  const results = useMemo(() => {
    if (!input.trim()) return []
    const lines = input.split(/\r?\n/)
    return lines.map((line) => ({ original: line, converted: toCase(line, settings.mode) }))
  }, [input, settings.mode])

  const handlePaste = useCallback((text: string) => {
    setInput(text)
    if (!text.trim()) toast.error('Pasted text is empty.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="camel-input">Text to convert</Label>
        <Textarea
          id="camel-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text — one item per line..."
          className="min-h-32"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="camel-mode">Case style</Label>
        <Select
          value={settings.mode}
          onValueChange={(v) => set({ mode: v as 'camel' | 'pascal' | 'dot' })}
        >
          <SelectTrigger id="camel-mode" className="w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="camel">camelCase</SelectItem>
            <SelectItem value="pascal">PascalCase</SelectItem>
            <SelectItem value="dot">dot.case</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          <Label>Results</Label>
          <ul className="space-y-2">
            {results.map((item, i) => (
              <li key={i} className="flex items-center gap-2">
                <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
                  {item.converted || <span className="text-muted-foreground">(empty line)</span>}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => {
                    if (item.converted) {
                      copyWithFeedback(item.converted)
                    } else {
                      toast.error('Nothing to copy on this line.')
                    }
                  }}
                >
                  Copy
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
