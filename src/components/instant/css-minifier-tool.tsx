'use client'

// CSS Minifier — strips comments and collapses whitespace from CSS
// entirely in the browser, so your stylesheet never leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CssMinifierTool() {
  const [value, setValue] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('css-minifier', { removeLastSemicolon: false })

  const minify = useCallback((css: string): string => {
    if (!css.trim()) return ''

    let out = ''
    let i = 0
    const len = css.length
    let inString: string | null = null
    let inComment = false
    let inUrl = false
    let parenDepth = 0

    const isWhitespace = (ch: string) => ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f'

    const flushWhitespace = () => {
      if (out.length > 0 && !isWhitespace(out[out.length - 1])) {
        out += ' '
      }
    }

    while (i < len) {
      const ch = css[i]
      const next = css[i + 1]

      // Comments
      if (!inString && !inComment && ch === '/' && next === '*') {
        inComment = true
        i += 2
        continue
      }
      if (inComment) {
        if (ch === '*' && next === '/') {
          inComment = false
          i += 2
          continue
        }
        i++
        continue
      }

      // Strings (single and double quotes)
      if (!inString && (ch === '"' || ch === "'")) {
        inString = ch
        out += ch
        i++
        continue
      }
      if (inString) {
        out += ch
        if (ch === '\\' && next) {
          out += next
          i += 2
          continue
        }
        if (ch === inString) {
          inString = null
        }
        i++
        continue
      }

      // url( — preserve contents including whitespace
      if (ch === 'u' && css.slice(i, i + 4).toLowerCase() === 'url(') {
        inUrl = true
        parenDepth = 0
        out += 'url('
        i += 4
        continue
      }
      if (inUrl) {
        out += ch
        if (ch === '(') parenDepth++
        if (ch === ')') {
          parenDepth--
          if (parenDepth === 0) inUrl = false
        }
        i++
        continue
      }

      // Whitespace handling
      if (isWhitespace(ch)) {
        flushWhitespace()
        i++
        continue
      }

      // Trim spaces around punctuation
      if ('{};:,'.includes(ch)) {
        while (out.length > 0 && isWhitespace(out[out.length - 1])) {
          out = out.slice(0, -1)
        }
        out += ch
        if (ch === '{' || ch === '}') {
          while (i + 1 < len && isWhitespace(css[i + 1])) i++
        }
        i++
        continue
      }

      out += ch
      i++
    }

    // Clean up extra spaces at boundaries
    out = out.replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').replace(/}\s*/g, '}')

    // Remove trailing semicolon before closing brace if requested
    if (settings.removeLastSemicolon) {
      out = out.replace(/;}/g, '}')
    }

    return out.trim()
  }, [settings.removeLastSemicolon])

  const result = useMemo(() => minify(value), [value, minify])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy — enter some CSS first.')
      return
    }
    await copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — enter some CSS first.')
      return
    }
    const blob = new Blob([result], { type: 'text/css' })
    downloadBlob(blob, safeFilename('styles.min.css'))
    toast.success('Downloaded minified CSS.')
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Cleared input.')
  }, [])

  const originalSize = new TextEncoder().encode(value).length
  const minifiedSize = new TextEncoder().encode(result).length
  const savedPercent = originalSize > 0 ? Math.round(((originalSize - minifiedSize) / originalSize) * 100) : 0

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your CSS never leaves your device." />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="css-input">CSS input</Label>
          {value && (
            <Button variant="ghost" size="sm" className="h-11 px-3" onClick={handleClear} aria-label="Clear input">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
        <Textarea
          id="css-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="/* Example */ body { margin: 0; padding: 0; }"
          className="min-h-40 font-mono text-sm"
          aria-describedby="css-hint"
        />
        <p id="css-hint" className="text-xs text-muted-foreground">
          Paste your stylesheet here — comments are stripped and whitespace collapses.
        </p>
      </div>

      {value && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="css-output">Minified output</Label>
            <span className="text-xs text-muted-foreground">
              {originalSize.toLocaleString()} → {minifiedSize.toLocaleString()} bytes
              {savedPercent > 0 && ` (${savedPercent}% smaller)`}
            </span>
          </div>
          <Textarea
            id="css-output"
            value={result}
            readOnly
            className="min-h-32 font-mono text-sm"
            aria-label="Minified CSS output"
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
              <Download className="h-4 w-4" />
              Download .min.css
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}