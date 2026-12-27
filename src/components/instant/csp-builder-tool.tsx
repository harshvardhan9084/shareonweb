'use client'

// CSP Builder — assemble a Content-Security-Policy header string from a
// checklist of directives. Everything runs on this device; nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Copy, Download, Trash2, ShieldCheck } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  directives: {
    'default-src': true,
    'script-src': true,
    'style-src': true,
    'img-src': true,
    'connect-src': true,
    'font-src': false,
    'object-src': false,
    'frame-src': false,
    'media-src': false,
    'worker-src': false,
  },
  values: {
    'default-src': "'self'",
    'script-src': "'self'",
    'style-src': "'self'",
    'img-src': "'self' data:",
    'connect-src': "'self'",
    'font-src': "'self' https://fonts.gstatic.com",
    'object-src': "'none'",
    'frame-src': "'self'",
    'media-src': "'self'",
    'worker-src': "'self'",
  },
}

const DIRECTIVES = [
  'default-src',
  'script-src',
  'style-src',
  'img-src',
  'connect-src',
  'font-src',
  'object-src',
  'frame-src',
  'media-src',
  'worker-src',
]

export function CspBuilderTool() {
  const [settings, set] = useToolSettings('csp-builder', DEFAULTS)
  const [editingDirective, setEditingDirective] = useState<string | null>(null)

  const toggleDirective = useCallback(
    (directive: string) => {
      set({
        directives: {
          ...settings.directives,
          [directive]: !settings.directives[directive],
        },
      })
    },
    [settings.directives, set],
  )

  const setDirectiveValue = useCallback(
    (directive: string, value: string) => {
      set({
        values: {
          ...settings.values,
          [directive]: value,
        },
      })
    },
    [settings.values, set],
  )

  const cspHeader = useMemo(() => {
    const parts = DIRECTIVES.filter((d) => settings.directives[d])
      .map((d) => `${d} ${settings.values[d]}`.trim())
      .filter((p) => p.length > 0)
    return parts.length > 0 ? parts.join('; ') : ''
  }, [settings])

  const handleCopy = useCallback(() => {
    if (!cspHeader) {
      toast.error('Enable at least one directive first.')
      return
    }
    copyWithFeedback(cspHeader)
  }, [cspHeader])

  const handleDownload = useCallback(() => {
    if (!cspHeader) {
      toast.error('Enable at least one directive first.')
      return
    }
    const blob = new Blob([cspHeader], { type: 'text/plain' })
    downloadBlob(blob, 'csp-header.txt')
  }, [cspHeader])

  const handleReset = useCallback(() => {
    set(DEFAULTS)
    setEditingDirective(null)
    toast.success('Reset to defaults.')
  }, [set])

  const activeCount = DIRECTIVES.filter((d) => settings.directives[d]).length

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your policy is built in this tab and never sent anywhere." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <h2 className="text-base font-semibold">Directives</h2>
          <Badge variant="secondary">{activeCount} active</Badge>
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleReset}>
          <Trash2 className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {DIRECTIVES.map((directive) => (
          <div
            key={directive}
            className="flex flex-col gap-2 rounded-lg border border-border p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`directive-${directive}`}
                  checked={settings.directives[directive]}
                  onCheckedChange={() => toggleDirective(directive)}
                  className="h-5 w-5"
                />
                <Label htmlFor={`directive-${directive}`} className="font-mono text-sm">
                  {directive}
                </Label>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11 px-2"
                onClick={() =>
                  setEditingDirective(editingDirective === directive ? null : directive)
                }
              >
                {editingDirective === directive ? 'Done' : 'Edit'}
              </Button>
            </div>
            {settings.directives[directive] && (
              <div className="flex items-center gap-2">
                <Input
                  id={`value-${directive}`}
                  value={settings.values[directive]}
                  onChange={(e) => setDirectiveValue(directive, e.target.value)}
                  placeholder="e.g. 'self' https://example.com"
                  className="min-h-11 font-mono text-sm"
                  disabled={editingDirective !== directive}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <Label htmlFor="csp-output" className="text-sm font-medium">
            CSP Header
          </Label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleCopy}
              disabled={!cspHeader}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleDownload}
              disabled={!cspHeader}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
        <textarea
          id="csp-output"
          readOnly
          value={cspHeader || 'Select at least one directive to see your header.'}
          className="min-h-24 w-full resize-y rounded-md border border-border bg-background p-3 font-mono text-sm text-muted-foreground"
          aria-label="Generated CSP header"
        />
      </div>
    </div>
  )
}
