'use client'

// Find & Replace — a client-side bulk find-and-replace tool with regex and
// case options plus a live change count. All processing happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Replace } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FindReplaceTool() {
  const [input, setInput] = useState('')
  const [find, setFind] = useState('')
  const [replacement, setReplacement] = useState('')
  const [result, setResult] = useState('')
  const [count, setCount] = useState(0)
  const [copied, setCopied] = useState(false)

  const settings = useToolSettings('sow-find-replace-settings-v1', {
    useRegex: false,
    caseSensitive: false,
  })

  const runReplace = useCallback(() => {
    if (!input) {
      toast.error('Enter some text first.')
      return
    }
    if (!find) {
      toast.error('Enter something to find.')
      return
    }

    try {
      let pattern: RegExp
      if (settings.useRegex) {
        pattern = new RegExp(find, settings.caseSensitive ? 'g' : 'gi')
      } else {
        const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        pattern = new RegExp(escaped, settings.caseSensitive ? 'g' : 'gi')
      }

      const matches = input.match(pattern)
      const newCount = matches ? matches.length : 0
      const newResult = input.replace(pattern, replacement)
      setResult(newResult)
      setCount(newCount)

      if (newCount === 0) {
        toast.info('No matches found.')
      }
    } catch {
      toast.error('Invalid regular expression.')
    }
  }, [input, find, replacement, settings.useRegex, settings.caseSensitive])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('find-replace-output.txt'))
  }, [result])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const preview = useMemo(() => {
    if (!find || !input) return 0
    try {
      const flags = settings.caseSensitive ? 'g' : 'gi'
      const source = settings.useRegex ? find : find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const re = new RegExp(source, flags)
      const matches = input.match(re)
      return matches ? matches.length : 0
    } catch {
      return 0
    }
  }, [input, find, settings.useRegex, settings.caseSensitive])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="fr-input">Your text</Label>
        <Textarea
          id="fr-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste or type the text to search…"
          className="min-h-32"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fr-find">Find</Label>
          <Input
            id="fr-find"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Text or regex pattern"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fr-replace">Replace with</Label>
          <Input
            id="fr-replace"
            value={replacement}
            onChange={(e) => setReplacement(e.target.value)}
            placeholder="Replacement text"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="fr-regex"
            checked={settings.useRegex}
            onCheckedChange={(v) => settings.set('useRegex', v)}
          />
          <Label htmlFor="fr-regex" className="cursor-pointer">Regex mode</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="fr-case"
            checked={settings.caseSensitive}
            onCheckedChange={(v) => settings.set('caseSensitive', v)}
          />
          <Label htmlFor="fr-case" className="cursor-pointer">Case sensitive</Label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={runReplace} className="min-h-11">
          <Replace className="mr-2 h-4 w-4" />
          Run replace
        </Button>
        {preview > 0 && (
          <Badge variant="secondary" className="min-h-8">
            {preview} match{preview !== 1 ? 'es' : ''} found
          </Badge>
        )}
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Badge className="min-h-8">
              {count} replacement{count !== 1 ? 's' : ''} made
            </Badge>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                {copied ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                <Download className="mr-1 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-4 text-sm whitespace-pre-wrap">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}
