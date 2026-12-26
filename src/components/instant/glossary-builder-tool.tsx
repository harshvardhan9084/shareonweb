'use client'

// Glossary Builder — turns rough notes (term: definition or term — definition)
// into a clean, alphabetized glossary. All parsing and formatting happens
// locally in this tab; nothing is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface GlossaryEntry {
  term: string
  definition: string
}

function parseGlossary(input: string, separator: string): GlossaryEntry[] {
  const lines = input.split(/\r?\n/)
  const entries: GlossaryEntry[] = []
  const sepRegex = separator === 'colon'
    ? /^\s*([^:]+?)\s*:\s*(.+?)\s*$/
    : /^\s*([^—]+?)\s*[—–-]\s*(.+?)\s*$/

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const match = trimmed.match(sepRegex)
    if (match && match[1] && match[2]) {
      entries.push({ term: match[1].trim(), definition: match[2].trim() })
    }
  }
  return entries
}

function formatGlossary(entries: GlossaryEntry[]): string {
  if (entries.length === 0) return ''
  const sorted = [...entries].sort((a, b) => a.term.localeCompare(b.term, undefined, { sensitivity: 'base' }))
  return sorted.map(e => `${e.term}: ${e.definition}`).join('\n')
}

export function GlossaryBuilderTool() {
  const [notes, setNotes] = useState('')
  const [settings, setSettings] = useToolSettings('glossary-builder', { separator: 'colon' })

  const entries = useMemo(() => parseGlossary(notes, settings.separator), [notes, settings.separator])
  const result = useMemo(() => formatGlossary(entries), [entries])

  const handleBuild = useCallback(() => {
    if (!notes.trim()) {
      toast.error('Paste some notes first.')
      return
    }
    if (entries.length === 0) {
      toast.error('No term/definition pairs found. Try a different separator.')
      return
    }
    toast.success(`Built ${entries.length} glossary ${entries.length === 1 ? 'entry' : 'entries'}.`)
  }, [notes, entries])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('glossary.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your notes never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="notes">Rough notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={'term: definition\nterm — definition\n...'}
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="separator">Separator</Label>
          <Select value={settings.separator} onValueChange={(v) => settings.separator = v as 'colon' | 'dash'}>
            <SelectTrigger id="separator" className="min-h-11 w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="colon">Colon ( : )</SelectItem>
              <SelectItem value="dash">Em dash ( — )</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handleBuild} className="min-h-11 w-full sm:w-auto">
          Build glossary
        </Button>
      </div>

      {entries.length > 0 && (
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Glossary</h3>
            <Badge variant="secondary">{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</Badge>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border bg-background p-3">
            <pre className="whitespace-pre-wrap font-sans text-sm">{result}</pre>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
