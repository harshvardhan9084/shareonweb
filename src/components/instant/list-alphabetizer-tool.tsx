'use client'

// List Alphabetizer — sorts any list alphabetically with natural number ordering
// and reverse option. All processing happens on this device; nothing leaves
// your browser.

import { useCallback, useMemo, useState } from 'react'
import { ArrowDownAZ, ArrowUpAZ, Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ListAlphabetizerTool() {
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)
  const settings = useToolSettings('sow-list-alphabetizer-settings-v1', {
    descending: false,
    natural: true,
  })

  const sortLines = useCallback(
    (lines: string[], descending: boolean, natural: boolean) => {
      const collator = new Intl.Collator(undefined, {
        numeric: natural,
        sensitivity: 'base',
      })
      const sorted = [...lines].sort((a, b) => collator.compare(a, b))
      return descending ? sorted.reverse() : sorted
    },
    []
  )

  const result = useMemo(() => {
    const lines = input.split(/\r?\n/).map((l) => l.trim())
    const nonEmpty = lines.filter((l) => l.length > 0)
    if (nonEmpty.length === 0) return ''
    return sortLines(nonEmpty, settings.descending, settings.natural).join('\n')
  }, [input, settings.descending, settings.natural, sortLines])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Paste a list first.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Paste a list first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('alphabetized-list.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="list-input">Your list (one item per line)</Label>
        <Textarea
          id="list-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'banana\napple\ncherry\nitem10\nitem2'}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <Switch
            id="descending-switch"
            checked={settings.descending}
            onCheckedChange={(v) => settings.set('descending', v)}
          />
          <Label htmlFor="descending-switch" className="text-sm">
            {settings.descending ? 'Z → A' : 'A → Z'}
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="natural-switch"
            checked={settings.natural}
            onCheckedChange={(v) => settings.set('natural', v)}
          />
          <Label htmlFor="natural-switch" className="text-sm">Natural numbers</Label>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Sorted result</Label>
        <div className="rounded-md border border-border bg-background p-3">
          {result ? (
            <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-sm">{result}</pre>
          ) : (
            <p className="text-sm text-muted-foreground">Start typing or paste a list — the sorted result appears here live.</p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleCopy}
          disabled={!result}
        >
          {copied ? <Check className="mr-2 size-4" /> : <Copy className="mr-2 size-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleDownload}
          disabled={!result}
        >
          <Download className="mr-2 size-4" />
          Download
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => setInput('')}
        >
          Clear
        </Button>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowDownAZ className="size-4" />
        <ArrowUpAZ className="size-4" />
        <span>Sorting happens instantly on this device.</span>
      </div>
    </div>
  )
}
