'use client'

// Path Converter — converts paths between Unix and Windows styles, normalizes
// slashes, and handles drive letters. All logic is plain string processing
// that runs entirely in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { mode: 'unix-to-windows' }

function convertPath(path: string, mode: string): string {
  const trimmed = path.trim()
  if (!trimmed) return ''

  if (mode === 'normalize') {
    return trimmed.replace(/\\/g, '/')
  }

  if (mode === 'unix-to-windows') {
    const normalized = trimmed.replace(/\//g, '\\')
    if (normalized.startsWith('\\')) {
      return 'C:' + normalized
    }
    return normalized
  }

  // windows-to-unix
  const withoutDrive = trimmed.replace(/^[A-Za-z]:/, '')
  return withoutDrive.replace(/\\/g, '/').replace(/^\//, '')
}

export function UnixPathConvertTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('unix-path-convert', DEFAULTS)

  const run = useCallback(() => {
    const lines = input.split('\n').filter((l) => l.trim())
    if (lines.length === 0) {
      toast.error('Paste a path first.')
      setResult('')
      return
    }
    const converted = lines.map((line) => convertPath(line, settings.mode)).join('\n')
    setResult(converted)
  }, [input, settings.mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All path conversion happens right here in your browser. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="path-input">Paths</Label>
        <Textarea
          id="path-input"
          placeholder={"/home/user/file.txt\nC:\\Users\\name\\file.txt"}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="mode-select">Conversion mode</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unix-to-windows">Unix → Windows</SelectItem>
            <SelectItem value="windows-to-unix">Windows → Unix</SelectItem>
            <SelectItem value="normalize">Normalize slashes</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Convert</Button>
        <TwoStepClear
          question="Clear all paths and results?"
          onErase={() => { setInput(''); setResult('') }}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 whitespace-pre-wrap break-all rounded-md border bg-background p-3 font-mono text-sm">
              {result}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}