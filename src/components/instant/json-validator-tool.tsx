'use client'

// JSON Validator — validates JSON input with precise error line and column
// reporting. Runs entirely in the browser using native JSON.parse; no data
// ever leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Check, ChevronDown, Copy, Download, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonValidatorTool() {
  const [value, setValue] = useState('')
  const [isValid, setIsValid] = useState<boolean | null>(null)
  const [error, setError] = useState<{ message: string; line: number; column: number } | null>(null)
  const [summary, setSummary] = useState<{ depth: number; keys: number; chars: number } | null>(null)
  const [settings, setSettings] = useToolSettings('json-validator', { live: true })

  const validate = useCallback((text: string) => {
    if (!text.trim()) {
      setIsValid(null)
      setError(null)
      setSummary(null)
      return
    }
    try {
      const parsed = JSON.parse(text)
      setIsValid(true)
      setError(null)
      const keys = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 0
      const depth = (() => {
        let d = 0
        let current: unknown = parsed
        while (current && typeof current === 'object') {
          d++
          current = Array.isArray(current) ? current[0] : Object.values(current as Record<string, unknown>)[0]
        }
        return d
      })()
      setSummary({ depth, keys, chars: text.length })
    } catch (e) {
      setIsValid(false)
      const msg = e instanceof Error ? e.message : String(e)
      const m = msg.match(/position (\d+)/)
      let line = 1
      let column = 1
      if (m) {
        const pos = parseInt(m[1], 10)
        const before = text.slice(0, pos)
        const lines = before.split('\n')
        line = lines.length
        column = lines[lines.length - 1].length + 1
      }
      setError({ message: msg.replace(/ at position \d+/, ''), line, column })
      setSummary(null)
    }
  }, [])

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const text = e.target.value
      setValue(text)
      if (settings.live) validate(text)
    },
    [settings.live, validate],
  )

  const runValidate = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some JSON to validate first.')
      return
    }
    validate(value)
  }, [value, validate])

  const clearAll = useCallback(() => {
    setValue('')
    setIsValid(null)
    setError(null)
    setSummary(null)
  }, [])

  const copyError = useCallback(() => {
    if (!error) return
    const text = `JSON error at line ${error.line}, column ${error.column}: ${error.message}`
    copyWithFeedback(text)
  }, [error])

  const downloadError = useCallback(() => {
    if (!error) return
    const text = `JSON Validation Error\nLine: ${error.line}\nColumn: ${error.column}\nMessage: ${error.message}\n`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('json-error-report.txt'))
  }, [error])

  const statusBadge = useMemo(() => {
    if (isValid === null) return null
    if (isValid) {
      return (
        <Badge className="bg-green-100 text-green-700 border-green-300">
          <Check className="mr-1 h-3 w-3" /> Valid JSON
        </Badge>
      )
    }
    return (
      <Badge className="bg-red-100 text-red-700 border-red-300">
        <X className="mr-1 h-3 w-3" /> Invalid JSON
      </Badge>
    )
  }, [isValid])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={handleChange}
          placeholder={'{\n  "name": "ShareOnWeb",\n  "tools": ["JSON Validator"]\n}'}
          className="min-h-48 font-mono text-sm"
          spellCheck={false}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={runValidate} className="min-h-11">Validate</Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11">Clear</Button>
        {statusBadge}
      </div>
      {isValid && summary && (
        <div className="rounded-md border bg-background p-3 text-sm">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" />
            <span className="font-medium">Valid JSON</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
            <div>Depth: <span className="font-mono text-foreground">{summary.depth}</span></div>
            <div>Top-level keys: <span className="font-mono text-foreground">{summary.keys}</span></div>
            <div>Characters: <span className="font-mono text-foreground">{summary.chars}</span></div>
          </div>
        </div>
      )}
      {!isValid && error && (
        <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm">
          <div className="flex items-center gap-2">
            <X className="h-4 w-4 text-red-600" />
            <span className="font-medium text-red-700">Error at line {error.line}, column {error.column}</span>
          </div>
          <p className="mt-1 font-mono text-xs text-red-700 break-all">{error.message}</p>
          <div className="mt-2 flex gap-2">
            <Button variant="outline" size="sm" onClick={copyError} className="min-h-11">
              <Copy className="mr-1 h-3 w-3" /> Copy error
            </Button>
            <Button variant="outline" size="sm" onClick={downloadError} className="min-h-11">
              <Download className="mr-1 h-3 w-3" /> Download report
            </Button>
          </div>
        </div>
      )}
      <div className="rounded-md border bg-background p-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <ChevronDown className="h-3 w-3" />
          <span className="font-medium">How it works</span>
        </div>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Paste or type your JSON into the editor — validation runs live as you type.</li>
          <li>If there is an error, you will see the exact line and column where the parser stopped.</li>
          <li>Fix the issue and check again — or download the error report for reference.</li>
        </ol>
      </div>
    </div>
  )
}