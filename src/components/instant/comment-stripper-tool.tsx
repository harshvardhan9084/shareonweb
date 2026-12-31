'use client'

// Comment Stripper — removes // and /* */ comments from JS-style code.
// Everything runs in the browser; the source text never leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preserveShebang: true }

export function CommentStripperTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('comment-stripper', DEFAULTS)

  const stripComments = useCallback((code: string): string => {
    let out = ''
    let i = 0
    let inString = false
    let stringChar = ''
    let inTemplate = false
    let inLineComment = false
    let inBlockComment = false

    while (i < code.length) {
      const ch = code[i]
      const next = code[i + 1]

      if (inLineComment) {
        if (ch === '\n') {
          inLineComment = false
          out += ch
        }
        i++
        continue
      }

      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false
          i += 2
          continue
        }
        i++
        continue
      }

      if (inString) {
        out += ch
        if (ch === '\\' && i + 1 < code.length) {
          out += next
          i += 2
          continue
        }
        if (ch === stringChar) {
          inString = false
        }
        i++
        continue
      }

      if (inTemplate) {
        out += ch
        if (ch === '\\' && i + 1 < code.length) {
          out += next
          i += 2
          continue
        }
        if (ch === '`') {
          inTemplate = false
        }
        i++
        continue
      }

      if (ch === '"' || ch === "'") {
        inString = true
        stringChar = ch
        out += ch
        i++
        continue
      }

      if (ch === '`') {
        inTemplate = true
        out += ch
        i++
        continue
      }

      if (ch === '/' && next === '/') {
        inLineComment = true
        i += 2
        continue
      }

      if (ch === '/' && next === '*') {
        inBlockComment = true
        i += 2
        continue
      }

      if (settings.preserveShebang && i === 0 && ch === '#' && next === '!') {
        while (i < code.length && code[i] !== '\n') {
          out += code[i]
          i++
        }
        continue
      }

      out += ch
      i++
    }

    return out.trimEnd() + '\n'
  }, [settings.preserveShebang])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some code first.')
      return
    }
    const out = stripComments(value)
    setResult(out)
    if (out === value) {
      toast('No comments found.')
    } else {
      toast.success('Comments stripped.')
    }
  }, [value, stripComments])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/javascript' })
    downloadBlob(blob, 'stripped.js')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your code is processed in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="comment-stripper-input">Source code</Label>
        <Textarea
          id="comment-stripper-input"
          placeholder="// paste your code here\nfunction hello() {\n  // line comment\n  return 'world'; /* block comment */\n}"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Strip Comments</Button>
        {result && (
          <>
            <Button variant="outline" onClick={() => copyWithFeedback(result)} className="min-h-11">Copy</Button>
            <Button variant="outline" onClick={download} className="min-h-11">Download</Button>
          </>
        )}
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="comment-stripper-output">Result</Label>
          <Textarea
            id="comment-stripper-output"
            readOnly
            value={result}
            className="min-h-44 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
