'use client'

// Find & Replace — bulk find and replace with regex and case options,
// live preview, change count, copy, and download. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  useRegex: false,
  caseSensitive: false,
  mode: 'all',
}

export function FindReplaceTool() {
  const [text, setText] = useState('')
  const [find, setFind] = useState('')
  const [replace, setReplace] = useState('')
  const [settings, set] = useToolSettings('find-replace', DEFAULTS)

  const { count, output } = useMemo(() => {
    if (!find) return { count: 0, output: text }
    try {
      const flags = settings.caseSensitive ? 'g' : 'gi'
      const search = settings.useRegex ? new RegExp(find, flags) : new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags)
      const matches = text.match(search)
      const count = matches ? matches.length : 0
      return { count, output: text.replace(search, replace) }
    } catch {
      return { count: 0, output: text }
    }
  }, [text, find, replace, settings])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some text first.')
      return
    }
    if (!find) {
      toast.error('Enter something to find.')
      return
    }
    if (settings.useRegex) {
      try {
        new RegExp(find, 'g')
      } catch {
        toast.error('Invalid regular expression.')
        return
      }
    }
    if (count === 0) {
      toast.info('No matches found.')
      return
    }
    setText(output)
    toast.success(`Replaced ${count} occurrence${count === 1 ? '' : 's'}.`)
  }, [text, find, output, count, settings.useRegex])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), 'find-replace-result.txt')
  }, [output])

  const regexError = settings.useRegex && find ? (() => {
    try {
      new RegExp(find, 'g')
      return false
    } catch {
      return true
    }
  })() : false

  const handleClear = useCallback(() => {
    setText('')
    setFind('')
    setReplace('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="find-replace-input">Your text</Label>
        <Textarea
          id="find-replace-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type the text you want to edit…"
          className="min-h-32"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="find-replace-find">Find</Label>
          <Input
            id="find-replace-find"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Text or regex…"
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="find-replace-replace">Replace with</Label>
          <Input
            id="find-replace-replace"
            value={replace}
            onChange={(e) => setReplace(e.target.value)}
            placeholder="Replacement…"
            className="min-h-11 font-mono"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="find-replace-regex"
            checked={settings.useRegex}
            onCheckedChange={(v) => set({ useRegex: v })}
          />
          <Label htmlFor="find-replace-regex" className="cursor-pointer">Use regex</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="find-replace-case"
            checked={settings.caseSensitive}
            onCheckedChange={(v) => set({ caseSensitive: v })}
          />
          <Label htmlFor="find-replace-case" className="cursor-pointer">Case sensitive</Label>
        </div>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="find-replace-mode" className="min-h-11 w-40">
            <SelectValue placeholder="Replace all" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Replace all</SelectItem>
            <SelectItem value="first">First only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {regexError && (
        <p className="text-sm text-destructive">That regex is invalid. Check the pattern.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          Replace {count > 0 ? `${count} occurrence${count === 1 ? '' : 's'}` : ''}
        </Button>
        <Button variant="outline" onClick={() => copyWithFeedback(output)} disabled={!output} className="min-h-11">
          Copy result
        </Button>
        <Button variant="outline" onClick={handleDownload} disabled={!output} className="min-h-11">
          Download .txt
        </Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={handleClear}
        />
      </div>

      {text && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Preview</Label>
            <span className={cn('text-sm', count > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>
              {count} change{count === 1 ? '' : 's'}
            </span>
          </div>
          <div className="rounded-md border bg-background p-3 text-sm whitespace-pre-wrap break-words max-h-64 overflow-y-auto">
            {output || 'No matches yet.'}
          </div>
        </div>
      )}
    </div>
  )
}