'use client'

// CSP Builder — assemble Content-Security-Policy header strings from a set of
// common directives. All logic stays in this tab; no network calls.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type DirectiveKey = 'default-src' | 'script-src' | 'style-src' | 'img-src' | 'connect-src' | 'font-src' | 'object-src' | 'frame-ancestors'

export function CspBuilderTool() {
  const [settings, setSettings] = useToolSettings('csp-builder', {
    defaultSrc: "'self'",
    scriptSrc: "'self'",
    styleSrc: "'self'",
    imgSrc: "'self' data:",
    connectSrc: "'self'",
    fontSrc: "'self' data:",
    objectSrc: "'none'",
    frameAncestors: "'self'",
    enabled: {
      'default-src': true,
      'script-src': true,
      'style-src': true,
      'img-src': true,
      'connect-src': true,
      'font-src': true,
      'object-src': true,
      'frame-ancestors': false,
    } as Record<DirectiveKey, boolean>,
  })

  const directiveMeta: Record<DirectiveKey, { label: string; placeholder: string }> = {
    'default-src': { label: 'default-src', placeholder: "'self'" },
    'script-src': { label: 'script-src', placeholder: "'self'" },
    'style-src': { label: 'style-src', placeholder: "'self'" },
    'img-src': { label: 'img-src', placeholder: "'self' data:" },
    'connect-src': { label: 'connect-src', placeholder: "'self'" },
    'font-src': { label: 'font-src', placeholder: "'self' data:" },
    'object-src': { label: 'object-src', placeholder: "'none'" },
    'frame-ancestors': { label: 'frame-ancestors', placeholder: "'self'" },
  }

  const valueFor = (key: DirectiveKey): string => {
    switch (key) {
      case 'default-src': return settings.defaultSrc
      case 'script-src': return settings.scriptSrc
      case 'style-src': return settings.styleSrc
      case 'img-src': return settings.imgSrc
      case 'connect-src': return settings.connectSrc
      case 'font-src': return settings.fontSrc
      case 'object-src': return settings.objectSrc
      case 'frame-ancestors': return settings.frameAncestors
    }
  }

  const setValue = (key: DirectiveKey, value: string) => {
    switch (key) {
      case 'default-src': settings.setDefaultSrc(value); break
      case 'script-src': settings.setScriptSrc(value); break
      case 'style-src': settings.setStyleSrc(value); break
      case 'img-src': settings.setImgSrc(value); break
      case 'connect-src': settings.setConnectSrc(value); break
      case 'font-src': settings.setFontSrc(value); break
      case 'object-src': settings.setObjectSrc(value); break
      case 'frame-ancestors': settings.setFrameAncestors(value); break
    }
  }

  const toggleDirective = (key: DirectiveKey) => {
    settings.setEnabled({ ...settings.enabled, [key]: !settings.enabled[key] })
  }

  const csp = useMemo(() => {
    const parts: string[] = []
    ;(Object.keys(directiveMeta) as DirectiveKey[]).forEach((key) => {
      if (settings.enabled[key]) {
        const value = valueFor(key).trim()
        if (value) parts.push(`${key} ${value}`)
      }
    })
    return parts.join('; ')
  }, [settings])

  const handleCopy = useCallback(() => {
    if (!csp) {
      toast.error('Nothing to copy yet — enable at least one directive.')
      return
    }
    copyWithFeedback(csp)
  }, [csp])

  const handleDownload = useCallback(() => {
    if (!csp) {
      toast.error('Nothing to download yet — enable at least one directive.')
      return
    }
    downloadBlob(new Blob([csp], { type: 'text/plain' }), safeFilename('csp-header.txt'))
  }, [csp])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This tool runs entirely in your browser. Nothing leaves this tab." />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Directives</h2>
          <div className="space-y-3">
            {(Object.keys(directiveMeta) as DirectiveKey[]).map((key) => (
              <div key={key} className="flex items-start gap-3 rounded-md border border-border p-3">
                <Switch
                  id={`switch-${key}`}
                  checked={settings.enabled[key]}
                  onCheckedChange={() => toggleDirective(key)}
                  className="mt-1"
                  aria-label={`Toggle ${directiveMeta[key].label}`}
                />
                <div className="flex-1 space-y-2">
                  <Label htmlFor={`value-${key}`} className="block text-sm font-medium">
                    {directiveMeta[key].label}
                  </Label>
                  <Input
                    id={`value-${key}`}
                    value={valueFor(key)}
                    onChange={(e) => setValue(key, e.target.value)}
                    placeholder={directiveMeta[key].placeholder}
                    className="min-h-11 font-mono text-sm"
                    disabled={!settings.enabled[key]}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Live header</h2>
          <div className="rounded-md border border-border bg-muted p-4">
            <code className="block whitespace-pre-wrap break-all font-mono text-sm">
              {csp || 'Enable a directive to see your header here.'}
            </code>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleCopy} className="min-h-11 gap-2" disabled={!csp}>
              <Copy className="h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 gap-2" disabled={!csp}>
              <Download className="h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
