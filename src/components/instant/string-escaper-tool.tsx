'use client'

// String Escaper — escapes text for JavaScript, JSON, Python, or SQL literals.
// All escaping happens locally in the browser; nothing is ever sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Lang = 'js' | 'json' | 'python' | 'sql'

function escapeForLang(value: string, lang: Lang): string {
  switch (lang) {
    case 'js':
      return value
        .replace(/\\/g, '\\\\')
        .replace(/\'/g, '\\\'')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t')
        .replace(/\b/g, '\\b')
        .replace(/\f/g, '\\f')
        .replace(/\v/g, '\\v')
    case 'json':
      return value
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t')
        .replace(/\b/g, '\\b')
        .replace(/\f/g, '\\f')
    case 'python':
      return value
        .replace(/\\/g, '\\\\')
        .replace(/\'/g, '\\\'')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t')
        .replace(/\b/g, '\\b')
        .replace(/\f/g, '\\f')
    case 'sql':
      return value
        .replace(/\'/g, '\'\'')
        .replace(/\\/g, '\\\\')
  }
}

export function StringEscaperTool() {
  const [value, setValue] = useState('')
  const [lang, setLang] = useState<Lang>('js')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('string-escaper', { lastLang: 'js' as Lang })

  const result = useMemo(() => escapeForLang(value, lang), [value, lang])

  const handleLangChange = useCallback((next: string) => {
    const l = next as Lang
    setLang(l)
    setSettings({ lastLang: l })
  }, [settings])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy — type something first.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — type something first.')
      return
    }
    const filename = safeFilename('escaped-' + lang + '.txt')
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), filename)
  }, [result, lang])

  const handleClear = useCallback(() => {
    setValue('')
    toast.success('Input cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="esc-input">Text to escape</Label>
        <Input
          id="esc-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or type your string here…"
          className="min-h-11 font-mono"
        />
      </div>
      <Tabs value={lang} onValueChange={handleLangChange}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="js" className="min-h-11 flex-1 sm:flex-none">JavaScript</TabsTrigger>
          <TabsTrigger value="json" className="min-h-11 flex-1 sm:flex-none">JSON</TabsTrigger>
          <TabsTrigger value="python" className="min-h-11 flex-1 sm:flex-none">Python</TabsTrigger>
          <TabsTrigger value="sql" className="min-h-11 flex-1 sm:flex-none">SQL</TabsTrigger>
        </TabsList>
        <TabsContent value="js" className="mt-2 text-sm text-muted-foreground">Escapes backslashes, quotes, and control characters for JS string literals.</TabsContent>
        <TabsContent value="json" className="mt-2 text-sm text-muted-foreground">Produces a valid JSON string literal with quotes and control characters escaped.</TabsContent>
        <TabsContent value="python" className="mt-2 text-sm text-muted-foreground">Escapes for Python string literals, including single and double quotes.</TabsContent>
        <TabsContent value="sql" className="mt-2 text-sm text-muted-foreground">Doubles single quotes and escapes backslashes for SQL string literals.</TabsContent>
      </Tabs>
      <div className="space-y-2">
        <Label htmlFor="esc-result">Escaped result</Label>
        <div className="rounded-md border bg-background p-3">
          <code id="esc-result" className="block min-h-11 break-all whitespace-pre-wrap text-sm font-mono">
            {result || 'Your escaped text will appear here.'}
          </code>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button onClick={handleCopy} disabled={!result} className="min-h-11 w-full sm:w-auto">
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button onClick={handleDownload} disabled={!result} variant="outline" className="min-h-11 w-full sm:w-auto">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <TwoStepClear onConfirm={handleClear} className="min-h-11 w-full sm:w-auto" />
      </div>
    </div>
  )
}
