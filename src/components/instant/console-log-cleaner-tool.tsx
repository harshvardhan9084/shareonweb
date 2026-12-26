'use client'

// Log Statement Cleaner — scans code and strips console.log / console.warn /
// console.error / console.info / console.debug and optional print() lines.
// Everything is processed locally in this tab with plain regex; no network calls.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ConsoleLogCleanerTool() {
  const [source, setSource] = useState('')
  const settings = useToolSettings('sow-console-log-cleaner-settings-v1', { removePrint: false })

  const clean = useCallback((code: string, removePrint: boolean) => {
    if (!code.trim()) return ''
    const consolePattern = /console\.(log|warn|error|info|debug)\s*\([^;]*?\)\s*;?/gs
    let cleaned = code.replace(consolePattern, '')
    if (removePrint) {
      const printPattern = /print\s*\([^;]*?\)\s*;?/gs
      cleaned = cleaned.replace(printPattern, '')
    }
    return cleaned
  }, [])

  const result = useMemo(() => clean(source, settings.removePrint), [source, settings.removePrint, clean])
  const removedCount = useMemo(() => {
    if (!source.trim()) return 0
    const matches = source.match(/console\.(log|warn|error|info|debug)\s*\([^;]*?\)\s*;?/gs) || []
    const printMatches = settings.removePrint ? (source.match(/print\s*\([^;]*?\)\s*;?/gs) || []) : []
    return matches.length + printMatches.length
  }, [source, settings.removePrint])

  const handleClear = () => {
    setSource('')
    toast.info('Input cleared')
  }

  const handleDownload = () => {
    if (!result.trim()) {
      toast.error('Nothing to download — clean your code first.')
      return
    }
    const filename = safeFilename('cleaned-code.txt')
    downloadBlob(result, filename, 'text/plain')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="src-code">Source code</Label>
        <Textarea
          id="src-code"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="Paste your code with console.log / print lines here…"
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="remove-print"
            checked={settings.removePrint}
            onCheckedChange={(v) => settings.set('removePrint', v)}
          />
          <Label htmlFor="remove-print" className="text-sm">Also remove print() lines</Label>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleClear}>
            <Trash2 className="mr-2 h-4 w-4" /> Clear
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="out-code">Cleaned output</Label>
          {removedCount > 0 && (
            <span className="text-xs text-muted-foreground">
              Removed {removedCount} line{removedCount === 1 ? '' : 's'}
            </span>
          )}
        </div>
        <Textarea
          id="out-code"
          value={result}
          readOnly
          placeholder="Cleaned code will appear here…"
          className="min-h-44 font-mono text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => {
              if (!result.trim()) {
                toast.error('Nothing to copy — clean your code first.')
                return
              }
              copyWithFeedback(result)
            }}
          >
            <Copy className="mr-2 h-4 w-4" /> Copy
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={handleDownload}
          >
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
          {removedCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Check className="h-3 w-3" /> Done
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
