'use client'

// Text Case Converter — switches text between sentence, Title, UPPER, lower,
// and iNVERSE cases entirely in the browser. No server involved.

import { useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextCaseConvertTool() {
  const [text, setText] = useState('')
  const [settings, setSettings] = useToolSettings('text-case-convert', {
    mode: 'sentence'
  })

  const convert = useMemo(() => {
    if (!text) return ''
    switch (settings.mode) {
      case 'title':
        return text.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      case 'upper':
        return text.toUpperCase()
      case 'lower':
        return text.toLowerCase()
      case 'inverse':
        return text.split('').map((c) => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('')
      case 'sentence':
      default:
        return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
    }
  }, [text, settings.mode])

  const handleCopy = () => {
    if (!convert) {
      toast.error('Nothing to copy — enter some text first.')
      return
    }
    copyWithFeedback(convert)
  }

  const handleDownload = () => {
    if (!convert) {
      toast.error('Nothing to download — enter some text first.')
      return
    }
    downloadBlob(new Blob([convert], { type: 'text/plain' }), safeFilename('text-case-output.txt'))
  }

  const handleClear = () => {
    setText('')
    toast.success('Cleared.')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="case-input">Text</Label>
        <Input
          id="case-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here…"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="case-mode">Case style</Label>
        <Select
          value={settings.mode}
          onValueChange={(v) => setSettings({ mode: v })}
        >
          <SelectTrigger id="case-mode" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose a case" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sentence">Sentence case</SelectItem>
            <SelectItem value="title">Title Case</SelectItem>
            <SelectItem value="upper">UPPERCASE</SelectItem>
            <SelectItem value="lower">lowercase</SelectItem>
            <SelectItem value="inverse">iNVERSE</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <Button variant="ghost" onClick={handleClear} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {convert && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {convert}
            </code>
          </div>
        </div>
      )}
    </div>
  )
}
