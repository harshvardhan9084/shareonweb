'use client'

// Log Statement Cleaner — removes console.log and print debug lines from code.
// Uses regex-based text processing entirely in the browser, no server involved.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  consoleLog: true,
  consoleWarn: true,
  consoleError: true,
  consoleInfo: false,
  consoleDebug: false,
  printStmt: true
}

export function ConsoleLogCleanerTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('console-log-cleaner', DEFAULTS)

  const patterns = useMemo(() => {
    const p: RegExp[] = []
    if (settings.consoleLog) p.push(/console\.log\s*\([\s\S]*?\)\s*;?/g)
    if (settings.consoleWarn) p.push(/console\.warn\s*\([\s\S]*?\)\s*;?/g)
    if (settings.consoleError) p.push(/console\.error\s*\([\s\S]*?\)\s*;?/g)
    if (settings.consoleInfo) p.push(/console\.info\s*\([\s\S]*?\)\s*;?/g)
    if (settings.consoleDebug) p.push(/console\.debug\s*\([\s\S]*?\)\s*;?/g)
    if (settings.printStmt) p.push(/^\s*print\s*\([\s\S]*?\)\s*;?/gm)
    return p
  }, [settings])

  const cleaned = useMemo(() => {
    if (!input.trim()) return ''
    let result = input
    for (const pattern of patterns) {
      result = result.replace(pattern, '')
    }
    // Clean up leftover empty lines
    result = result.replace(/\n\s*\n\s*\n/g, '\n\n')
    return result
  }, [input, patterns])

  const removedCount = useMemo(() => {
    if (!input.trim()) return 0
    let count = 0
    for (const pattern of patterns) {
      const matches = input.match(pattern)
      if (matches) count += matches.length
    }
    return count
  }, [input, patterns])

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some code first.')
      return
    }
    if (removedCount === 0) {
      toast.info('No matching log statements found.')
    } else {
      toast.success(`Removed ${removedCount} log statement${removedCount === 1 ? '' : 's'}.`)
    }
  }, [input, removedCount])

  const downloadBlob = useCallback(() => {
    if (!cleaned) return
    const blob = new Blob([cleaned], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = safeFilename('cleaned-code.txt')
    a.click()
    URL.revokeObjectURL(url)
  }, [cleaned])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your code is processed in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="code-input">Your code</Label>
        <Textarea
          id="code-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste code with console.log or print statements..."
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-4 rounded-md border border-border p-4">
        <div className="flex items-center gap-2">
          <Switch
            id="console-log"
            checked={settings.consoleLog}
            onCheckedChange={(v) => set({ consoleLog: v })}
          />
          <Label htmlFor="console-log" className="text-sm">console.log</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="console-warn"
            checked={settings.consoleWarn}
            onCheckedChange={(v) => set({ consoleWarn: v })}
          />
          <Label htmlFor="console-warn" className="text-sm">console.warn</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="console-error"
            checked={settings.consoleError}
            onCheckedChange={(v) => set({ consoleError: v })}
          />
          <Label htmlFor="console-error" className="text-sm">console.error</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="console-info"
            checked={settings.consoleInfo}
            onCheckedChange={(v) => set({ consoleInfo: v })}
          />
          <Label htmlFor="console-info" className="text-sm">console.info</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="console-debug"
            checked={settings.consoleDebug}
            onCheckedChange={(v) => set({ consoleDebug: v })}
          />
          <Label htmlFor="console-debug" className="text-sm">console.debug</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="print-stmt"
            checked={settings.printStmt}
            onCheckedChange={(v) => set({ printStmt: v })}
          />
          <Label htmlFor="print-stmt" className="text-sm">print()</Label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">Clean Code</Button>
        {removedCount > 0 && (
          <Badge variant="secondary" className="min-h-8">
            {removedCount} removed
          </Badge>
        )}
      </div>

      {cleaned && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="cleaned-output">Cleaned code</Label>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(cleaned)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={downloadBlob}
              >
                Download
              </Button>
            </div>
          </div>
          <Textarea
            id="cleaned-output"
            readOnly
            value={cleaned}
            className="min-h-40 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
