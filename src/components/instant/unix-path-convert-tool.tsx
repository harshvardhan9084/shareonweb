'use client'

// Path Converter — converts between Unix and Windows path styles and normalizes
// slashes. All logic runs in the browser on this device; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function UnixPathConvertTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('unix-path-convert', {
    target: 'auto',
    normalize: false,
  })

  const convertPath = useCallback((path: string, target: string, normalize: boolean): string => {
    if (!path) return ''
    let out = path.trim()
    const hasDrive = /^[a-zA-Z]:/.test(out)
    const hasUnix = out.includes('/')
    const hasWin = out.includes('\\')
    const isWin = hasDrive || (!hasUnix && hasWin)
    const toWin = target === 'windows' || (target === 'auto' && !isWin)
    if (toWin) {
      if (hasDrive) {
        out = out.replace(/^([a-zA-Z]):/, '$1:')
      } else if (/^\//.test(out)) {
        out = out.slice(1)
        out = out.replace(/\//g, '\\')
        if (out && !out.startsWith('\\')) out = '\\' + out
        if (out === '') out = '\\'
      } else {
        out = out.replace(/\//g, '\\')
      }
      out = out.replace(/\\{2,}/g, '\\')
      out = out.replace(/\\$/, '')
    } else {
      out = out.replace(/\\/g, '/')
      out = out.replace(/\/{2,}/g, '/')
      out = out.replace(/\/$/, '')
      if (out && !out.startsWith('/')) out = '/' + out
      if (out === '') out = '/'
    }
    if (normalize) {
      out = out.replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/\/$/, '')
      if (out && !out.startsWith('/')) out = '/' + out
      if (out === '') out = '/'
      if (toWin) {
        out = out.replace(/\//g, '\\')
        out = out.replace(/\\{2,}/g, '\\')
        out = out.replace(/\\$/, '')
        if (out && !out.startsWith('\\')) out = '\\' + out
        if (out === '') out = '\\'
      }
    }
    return out
  }, [])

  const result = useMemo(() => convertPath(value, settings.target, settings.normalize), [value, settings.target, settings.normalize, convertPath])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), safeFilename('path-converted.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Cleared input.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="path-input">Path</Label>
        <Input
          id="path-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. /home/user/docs/file.txt"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="target-style">Target style</Label>
        <Select
          id="target-style"
          value={settings.target}
          onValueChange={(v: string) => setSettings({ target: v })}
        >
          <option value="auto">Auto-detect</option>
          <option value="unix">Unix (forward slashes)</option>
          <option value="windows">Windows (backslashes)</option>
        </Select>
      </div>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="normalize-switch" className="text-sm">Normalize slashes</Label>
        <Switch
          id="normalize-switch"
          checked={settings.normalize}
          onCheckedChange={(v: boolean) => setSettings({ normalize: v })}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            if (!value) {
              toast.error('Enter a path first.')
              return
            }
            copyWithFeedback(result)
          }}
          className="min-h-11 flex-1 sm:flex-none"
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy result
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button variant="ghost" onClick={handleClear} className="min-h-11 flex-1 sm:flex-none" aria-label="Clear input">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
            <Label className="text-sm text-muted-foreground">Converted</Label>
          </div>
          <code className="block break-all rounded-md border bg-background p-3 text-sm font-mono">
            {result}
          </code>
        </div>
      )}
    </div>
  )
}