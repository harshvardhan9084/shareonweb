'use client'

// Template Literal Converter — converts JS strings to template literals and back.
// Handles escaping of backticks, ${, and backslashes. Runs fully on-device.

import { useCallback, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TemplateLiteralConvertTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('template-literal-convert', {
    toTemplate: true,
    keepExpressions: true,
  })

  const convert = useCallback(() => {
    if (!value.trim()) {
      toast.error('Enter some text to convert.')
      setResult('')
      return
    }

    let out: string
    if (settings.toTemplate) {
      // Escape backticks, ${, and backslashes
      let escaped = value.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$')
      // If not keeping expressions, also escape ${ sequences
      if (!settings.keepExpressions) {
        escaped = escaped.replace(/\$\{/g, '\\$\\{')
      }
      out = '`' + escaped + '`'
    } else {
      // Unescape backticks, ${, and backslashes
      let unescaped = value.replace(/^`|`$/g, '')
      unescaped = unescaped.replace(/\\`/g, '`').replace(/\\\$/g, '$').replace(/\\\\/g, '\\')
      if (settings.keepExpressions) {
        unescaped = unescaped.replace(/\\\$\\{/g, '${')
      }
      out = unescaped
    }

    setResult(out)
  }, [value, settings])

  const handleDownload = useCallback(() => {
    if (!result) return
    const filename = safeFilename('template-literal-output.txt')
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="tlc-input">Input text</Label>
        <Input
          id="tlc-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. Hello ${name}!"
          className="min-h-11 font-mono"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="tlc-direction"
            checked={settings.toTemplate}
            onCheckedChange={(checked) => setSettings({ toTemplate: checked })}
          />
          <Label htmlFor="tlc-direction" className="cursor-pointer">
            {settings.toTemplate ? 'String → Template literal' : 'Template literal → String'}
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="tlc-expressions"
            checked={settings.keepExpressions}
            onCheckedChange={(checked) => setSettings({ keepExpressions: checked })}
          />
          <Label htmlFor="tlc-expressions" className="cursor-pointer">
            Keep {'${...}'} expressions
          </Label>
        </div>
      </div>

      <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
        <ArrowRightLeft className="mr-2 h-4 w-4" />
        Convert
      </Button>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="tlc-result">Result</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <code
              id="tlc-result"
              className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono"
            >
              {result}
            </code>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
