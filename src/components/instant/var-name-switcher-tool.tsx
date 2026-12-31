'use client'

// Variable Name Switcher — converts a list of variable names between
// camelCase, snake_case, kebab-case, and CONSTANT_CASE entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: 'camel' }

const toCamel = (s: string) =>
  s.toLowerCase().replace(/[-_\s]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ''))

const toSnake = (s: string) =>
  s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[-\s]+/g, '_').toLowerCase()

const toKebab = (s: string) =>
  s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[_\s]+/g, '-').toLowerCase()

const toConst = (s: string) => toSnake(s).toUpperCase()

const converters = { camel: toCamel, snake: toSnake, kebab: toKebab, const: toConst }

export function VarNameSwitcherTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('var-name-switcher', DEFAULTS)

  const result = useMemo(() => {
    const convert = converters[settings.target]
    return value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => convert(line))
      .join('\n')
  }, [value, settings.target])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy — enter some variable names first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — enter some variable names first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'variables-converted.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversion happens in this tab — your variable names never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="var-input">Variable names (one per line)</Label>
        <Textarea
          id="var-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={'userName\nuser_name\nuser-name\nUSER_NAME'}
          rows={6}
          className="min-h-28"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="target-style">Target style</Label>
        <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
          <SelectTrigger id="target-style" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose a style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="camel">camelCase</SelectItem>
            <SelectItem value="snake">snake_case</SelectItem>
            <SelectItem value="kebab">kebab-case</SelectItem>
            <SelectItem value="const">CONSTANT_CASE</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} variant="outline" className="min-h-11 flex-1">
          Copy result
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          Download .txt
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="var-output">Converted</Label>
          <Textarea
            id="var-output"
            readOnly
            value={result}
            rows={6}
            className="min-h-28 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
