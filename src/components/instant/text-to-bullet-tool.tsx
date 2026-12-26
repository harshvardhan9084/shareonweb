'use client'

// Text To Bullets — converts loose sentences into a clean bulleted list.
// Runs fully client-side: no text ever leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextToBulletTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('text-to-bullet', { smartSplit: true })

  const result = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return ''
    const rawLines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    let lines: string[] = []

    if (settings.smartSplit) {
      for (const line of rawLines) {
        if (line.length > 120) {
          const sentences = line.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [line]
          lines.push(...sentences.map(s => s.trim()).filter(Boolean))
        } else {
          lines.push(line)
        }
      }
    } else {
      lines = rawLines
    }

    return lines.map(l => `• ${l}`).join('\n')
  }, [value, settings.smartSplit])

  const copy = useCallback(() => {
    if (!result) { toast.error('There is nothing to copy yet.'); return }
    copyWithFeedback(result)
  }, [result])

  const download = useCallback(() => {
    if (!result) { toast.error('There is nothing to download yet.'); return }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('bullets.txt'))
  }, [result])

  const clear = useCallback(() => {
    setValue('')
    toast.success('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="src">Your text</Label>
        <Textarea
          id="src"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste loose sentences here…"
          className="min-h-32"
        />
      </div>
      <div className="flex items-center justify-between rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="smart-split">Smart split</Label>
          <p className="text-xs text-muted-foreground">Break long sentences into separate bullets.</p>
        </div>
        <Switch
          id="smart-split"
          checked={settings.smartSplit}
          onCheckedChange={(v) => setSettings({ smartSplit: v })}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={clear} variant="outline" className="min-h-11">
          <Trash2 className="h-4 w-4" /> Clear
        </Button>
        <Button onClick={copy} variant="outline" className="min-h-11" disabled={!result}>
          <Copy className="h-4 w-4" /> Copy
        </Button>
        <Button onClick={download} variant="outline" className="min-h-11" disabled={!result}>
          <Download className="h-4 w-4" /> Download
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-4 text-sm whitespace-pre-wrap">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}