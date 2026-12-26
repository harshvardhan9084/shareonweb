'use client'

// Comment Stripper — removes // and /* */ comments from JS-style code.
// Everything runs in the browser; no code ever leaves this tab.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CommentStripperTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, setSettings] = useToolSettings('comment-stripper', { preserveShebang: true })

  const stripComments = useCallback((code: string): string => {
    let result = ''
    let i = 0
    let inLineComment = false
    let inBlockComment = false
    let inString: string | null = null

    // Preserve shebang line if enabled
    if (settings.preserveShebang && code.startsWith('#!')) {
      const newline = code.indexOf('\n')
      if (newline === -1) return code
      result = code.slice(0, newline + 1)
      i = newline + 1
    }

    while (i < code.length) {
      const char = code[i]
      const next = code[i + 1]

      if (inLineComment) {
        if (char === '\n') {
          inLineComment = false
          result += char
        }
        i++
        continue
      }

      if (inBlockComment) {
        if (char === '*' && next === '/') {
          inBlockComment = false
          i += 2
          continue
        }
        i++
        continue
      }

      if (inString) {
        result += char
        if (char === '\\' && i + 1 < code.length) {
          result += next
          i += 2
          continue
        }
        if (char === inString) inString = null
        i++
        continue
      }

      if (char === '"' || char === "'" || char === '`') {
        inString = char
        result += char
        i++
        continue
      }

      if (char === '/' && next === '/') {
        inLineComment = true
        i += 2
        continue
      }

      if (char === '/' && next === '*') {
        inBlockComment = true
        i += 2
        continue
      }

      result += char
      i++
    }

    return result
  }, [settings.preserveShebang])

  const handleInput = useCallback((value: string) => {
    setInput(value)
    setOutput(stripComments(value))
  }, [stripComments])

  const handleClear = useCallback(() => {
    setInput('')
    setOutput('')
  }, [])

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('Nothing to copy yet — paste some code first.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Nothing to download yet — paste some code first.')
      return
    }
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('stripped-code.txt'))
  }, [output])

  const removedCount = input.length - output.length

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your code is never sent anywhere." />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="code-input">Code with comments</Label>
            {removedCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {removedCount} chars removed
              </Badge>
            )}
          </div>
          <Textarea
            id="code-input"
            value={input}
            onChange={(e) => handleInput(e.target.value)}
            placeholder={'// Paste your code here...\nfunction hello() {\n  // a line comment\n  /* a block comment */\n  return \'hello\'\n}'}
            className="min-h-48 font-mono text-sm"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="code-output">Stripped code</Label>
          <Textarea
            id="code-output"
            value={output}
            readOnly
            placeholder="Cleaned code appears here live…"
            className="min-h-48 font-mono text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11" disabled={!output}>
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11" disabled={!output}>
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button onClick={handleClear} variant="ghost" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
    </div>
  )
}
