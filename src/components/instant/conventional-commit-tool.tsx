'use client'

// Commit Message Builder — craft conventional commit messages with type,
// scope, summary, body, and footer helpers. Everything runs on this device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  type: 'feat',
  scope: '',
  summary: '',
  body: '',
  footer: '',
}

const TYPES = [
  { value: 'feat', label: 'feat — new feature' },
  { value: 'fix', label: 'fix — bug fix' },
  { value: 'docs', label: 'docs — documentation' },
  { value: 'style', label: 'style — formatting' },
  { value: 'refactor', label: 'refactor — code change' },
  { value: 'perf', label: 'perf — performance' },
  { value: 'test', label: 'test — tests' },
  { value: 'build', label: 'build — build system' },
  { value: 'ci', label: 'ci — continuous integration' },
  { value: 'chore', label: 'chore — maintenance' },
  { value: 'revert', label: 'revert — revert commit' },
]

export function ConventionalCommitTool() {
  const [settings, set] = useToolSettings('conventional-commit', DEFAULTS)
  const [showClear, setShowClear] = useState(false)

  const formatted = useMemo(() => {
    const header = settings.scope
      ? `${settings.type}(${settings.scope}): ${settings.summary}`
      : `${settings.type}: ${settings.summary}`
    const parts = [header]
    if (settings.body.trim()) parts.push('', settings.body.trim())
    if (settings.footer.trim()) parts.push('', settings.footer.trim())
    return parts.join('\n')
  }, [settings])

  const handleCopy = async () => {
    if (!settings.summary.trim()) {
      toast.error('Please write a summary first.')
      return
    }
    await copyWithFeedback(formatted)
  }

  const handleDownload = () => {
    if (!settings.summary.trim()) {
      toast.error('Please write a summary first.')
      return
    }
    const blob = new Blob([formatted], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`${settings.type}-${settings.summary.slice(0, 20) || 'commit'}.txt`))
  }

  const handleClear = () => {
    set({ type: 'feat', scope: '', summary: '', body: '', footer: '' })
    setShowClear(false)
    toast.success('Cleared all fields.')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your commit text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="type">Type</Label>
        <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
          <SelectTrigger id="type" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="scope">Scope (optional)</Label>
        <Input
          id="scope"
          placeholder="e.g. auth, api, ui"
          value={settings.scope}
          onChange={(e) => set({ scope: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="summary">Summary</Label>
        <Input
          id="summary"
          placeholder="Short description of the change"
          value={settings.summary}
          onChange={(e) => set({ summary: e.target.value })}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">
          {settings.summary.length}/50 characters
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="body">Body (optional)</Label>
        <Textarea
          id="body"
          placeholder="Detailed description of the change..."
          value={settings.body}
          onChange={(e) => set({ body: e.target.value })}
          className="min-h-24"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="footer">Footer (optional)</Label>
        <Input
          id="footer"
          placeholder="BREAKING CHANGE: ... or Closes #123"
          value={settings.footer}
          onChange={(e) => set({ footer: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Formatted message</Label>
        <pre className="rounded-md border bg-background p-3 text-sm whitespace-pre-wrap break-words min-h-20">
          {formatted}
        </pre>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          Download
        </Button>
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={() => setShowClear(true)}
        >
          Clear
        </Button>
      </div>

      <TwoStepClear
        question="Clear commit fields?"
        onErase={handleClear}
        confirmLabel="Clear"
        trigger={
          <Button variant="ghost" className="hidden">
            Clear
          </Button>
        }
      />
    </div>
  )
}