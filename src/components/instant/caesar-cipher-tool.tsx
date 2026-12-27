'use client'

// Caesar Cipher — shift letters by any amount with an automatic
// all-shifts view. Runs entirely on this device using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { shift: 3, allShifts: false }

function caesar(text: string, shift: number): string {
  return text.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97
    return String.fromCharCode(((ch.charCodeAt(0) - base + shift + 26) % 26) + base)
  })
}

export function CaesarCipherTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('caesar-cipher', DEFAULTS)

  const result = useMemo(() => caesar(input, settings.shift), [input, settings.shift])

  const allShifts = useMemo(() => {
    if (!settings.allShifts) return []
    return Array.from({ length: 26 }, (_, i) => ({
      shift: i,
      text: caesar(input, i),
    }))
  }, [input, settings.allShifts])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter some text first.')
      return
    }
    toast.success('Done — text shifted.')
  }, [input])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="caesar-input">Text</Label>
        <Input
          id="caesar-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text to shift…"
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="caesar-shift">Shift amount</Label>
          <Select
            value={String(settings.shift)}
            onValueChange={(v) => set({ shift: Number(v) })}
          >
            <SelectTrigger id="caesar-shift" className="min-h-11">
              <span>{settings.shift}</span>
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 51 }, (_, i) => i - 25).map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n > 0 ? `+${n}` : n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end space-x-2">
          <div className="flex items-center gap-2 pb-1">
            <Switch
              id="caesar-all-shifts"
              checked={settings.allShifts}
              onCheckedChange={(v) => set({ allShifts: v })}
            />
            <Label htmlFor="caesar-all-shifts" className="text-sm">
              Show all shifts
            </Label>
          </div>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Shift text
      </Button>

      {input && (
        <div className="space-y-2">
          <Label>Result (shift {settings.shift})</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}

      {settings.allShifts && input && (
        <div className="space-y-2">
          <Label>All 26 shifts</Label>
          <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border p-2">
            {allShifts.map(({ shift, text }) => (
              <div
                key={shift}
                className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-muted"
              >
                <span className="w-8 shrink-0 text-muted-foreground">
                  {shift > 0 ? `+${shift}` : shift}
                </span>
                <code className="flex-1 break-all">{text}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(text)}
                >
                  <span className="sr-only">Copy shift {shift}</span>
                  Copy
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
