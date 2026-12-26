'use client'

// Invisible Character Reveal — scans text for zero-width and control characters
// and displays them as labeled codes. Runs fully on-device; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Download, ScanSearch, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface InvisibleChar {
  char: string
  code: string
  name: string
  index: number
  context: string
}

const INVISIBLE_MAP: Record<string, { name: string }> = {
  '\u200B': { name: 'Zero Width Space' },
  '\u200C': { name: 'Zero Width Non-Joiner' },
  '\u200D': { name: 'Zero Width Joiner' },
  '\uFEFF': { name: 'Zero Width No-Break Space' },
  '\u200E': { name: 'Left-to-Right Mark' },
  '\u200F': { name: 'Right-to-Left Mark' },
  '\u202A': { name: 'Left-to-Right Embedding' },
  '\u202B': { name: 'Right-to-Left Embedding' },
  '\u202C': { name: 'Pop Directional Formatting' },
  '\u202D': { name: 'Left-to-Right Override' },
  '\u202E': { name: 'Right-to-Left Override' },
  '\u2060': { name: 'Word Joiner' },
  '\u2061': { name: 'Function Application' },
  '\u2062': { name: 'Invisible Times' },
  '\u2063': { name: 'Invisible Separator' },
  '\u2064': { name: 'Invisible Plus' },
  '\u0000': { name: 'Null Character' },
  '\u0009': { name: 'Tab' },
  '\u000A': { name: 'Line Feed' },
  '\u000D': { name: 'Carriage Return' },
  '\u0085': { name: 'Next Line' },
  '\u2028': { name: 'Line Separator' },
  '\u2029': { name: 'Paragraph Separator' },
  '\u001B': { name: 'Escape' },
  '\u0007': { name: 'Bell' },
  '\u0008': { name: 'Backspace' },
  '\u000C': { name: 'Form Feed' },
}

export function InvisibleCharsRevealTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('invisible-chars-reveal', { removeAll: false })

  const matches = useMemo<InvisibleChar[]>(() => {
    const found: InvisibleChar[] = []
    for (let i = 0; i < value.length; i++) {
      const ch = value[i]
      const info = INVISIBLE_MAP[ch]
      if (info) {
        const start = Math.max(0, i - 10)
        const end = Math.min(value.length, i + 11)
        found.push({
          char: ch,
          code: 'U+' + ch.codePointAt(0)?.toString(16).toUpperCase().padStart(4, '0'),
          name: info.name,
          index: i,
          context: value.slice(start, end),
        })
      }
    }
    return found
  }, [value])

  const cleaned = useMemo(() => {
    if (!settings.removeAll) return value
    let out = ''
    for (let i = 0; i < value.length; i++) {
      if (!INVISIBLE_MAP[value[i]]) out += value[i]
    }
    return out
  }, [value, settings.removeAll])

  const handleCopyCleaned = useCallback(() => {
    if (!cleaned) {
      toast.error('There is no cleaned text to copy.')
      return
    }
    copyWithFeedback(cleaned)
  }, [cleaned])

  const handleDownload = useCallback(() => {
    if (!cleaned) {
      toast.error('There is no cleaned text to download.')
      return
    }
    const blob = new Blob([cleaned], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('invisible-chars-cleaned.txt'))
  }, [cleaned])

  const handleClear = useCallback(() => {
    setValue('')
    toast.success('Input cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="invisible-input">Your text</Label>
        <Textarea
          id="invisible-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or type text that may contain invisible characters…"
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="remove-all"
            checked={settings.removeAll}
            onCheckedChange={(checked) => setSettings({ removeAll: checked })}
          />
          <Label htmlFor="remove-all" className="text-sm">Remove invisible characters in output</Label>
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      <Separator />
      <div className="flex items-center gap-2">
        <ScanSearch className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Found {matches.length} invisible character{matches.length === 1 ? '' : 's'}</h2>
      </div>
      {matches.length === 0 ? (
        <p className="text-sm text-muted-foreground">No invisible characters detected. Your text looks clean.</p>
      ) : (
        <div className="space-y-2">
          {matches.slice(0, 50).map((m) => (
            <div key={`${m.index}-${m.code}`} className="rounded-md border border-border bg-background p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{m.code}</Badge>
                <Badge>{m.name}</Badge>
                <span className="text-muted-foreground">at position {m.index}</span>
              </div>
              <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                …{m.context.replace(m.char, '⟨' + m.code + '⟩')}…
              </p>
            </div>
          ))}
          {matches.length > 50 && (
            <p className="text-xs text-muted-foreground">Showing first 50 of {matches.length} — copy the cleaned text to remove them all.</p>
          )}
        </div>
      )}
      <Separator />
      <div className="space-y-2">
        <Label htmlFor="cleaned-output">Cleaned output</Label>
        <Textarea
          id="cleaned-output"
          value={cleaned}
          readOnly
          className="min-h-24 font-mono text-xs"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopyCleaned} className="min-h-11">Copy cleaned text</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
