'use client'

// Wedding Website Planner — guides users through wedding website sections
// (story, schedule, registry, travel) and compiles content into a clean,
// formatted document that can be copied or exported as Markdown/plain text.
// Everything runs on-device: no uploads, no servers.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  story: '',
  schedule: '',
  registry: '',
  travel: '',
  format: 'markdown'
}

export function WeddingWebsiteContentPlannerTool() {
  const [settings, set] = useToolSettings('wedding-website-content-planner', DEFAULTS)
  const [showOutput, setShowOutput] = useState(false)

  const compile = useCallback(() => {
    const sections = [
      { title: 'Our Story', content: settings.story.trim() },
      { title: 'Schedule', content: settings.schedule.trim() },
      { title: 'Registry', content: settings.registry.trim() },
      { title: 'Travel', content: settings.travel.trim() }
    ]

    const empty = sections.find((s) => !s.content)
    if (empty) {
      toast.error(`Please fill in the ${empty.title} section first.`)
      return ''
    }

    const lines: string[] = []
    for (const s of sections) {
      if (settings.format === 'markdown') {
        lines.push(`## ${s.title}\n\n${s.content}`)
      } else {
        lines.push(`${s.title.toUpperCase()}\n\n${s.content}`)
      }
      lines.push('')
    }
    return lines.join('\n').trim()
  }, [settings])

  const result = useMemo(() => compile(), [compile])

  const handleDownload = useCallback(() => {
    if (!result) return
    const ext = settings.format === 'markdown' ? 'md' : 'txt'
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('wedding-website-content', ext))
  }, [result, settings.format])

  const handleCopy = useCallback(async () => {
    if (!result) return
    const ok = await copyWithFeedback(result)
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [result])

  const clearAll = useCallback(() => {
    set({ story: '', schedule: '', registry: '', travel: '', format: 'markdown' })
    setShowOutput(false)
    toast.success('All sections cleared.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything you type stays in this tab. Nothing is uploaded or saved anywhere." />

      <div className="space-y-2">
        <Label htmlFor="format">Export format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="format" className="min-h-11 w-full sm:w-48">
            <span>{settings.format === 'markdown' ? 'Markdown' : 'Plain text'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="markdown">Markdown</SelectItem>
            <SelectItem value="plain">Plain text</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="story">Our Story</Label>
        <Textarea
          id="story"
          placeholder="How did you meet? When did you get engaged? Share your story…"
          value={settings.story}
          onChange={(e) => set({ story: e.target.value })}
          className="min-h-28"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="schedule">Schedule</Label>
        <Textarea
          id="schedule"
          placeholder="Ceremony time, reception start, key events…"
          value={settings.schedule}
          onChange={(e) => set({ schedule: e.target.value })}
          className="min-h-28"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="registry">Registry</Label>
        <Textarea
          id="registry"
          placeholder="Where are you registered? Links or details…"
          value={settings.registry}
          onChange={(e) => set({ registry: e.target.value })}
          className="min-h-28"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="travel">Travel</Label>
        <Textarea
          id="travel"
          placeholder="Hotel blocks, airport info, transportation tips…"
          value={settings.travel}
          onChange={(e) => set({ travel: e.target.value })}
          className="min-h-28"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setShowOutput(true)} className="min-h-11">
          Compile content
        </Button>
        <TwoStepClear
          question="Clear all sections?"
          onErase={clearAll}
        />
      </div>

      {showOutput && result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Label className="text-sm font-medium">Preview</Label>
            <span className="text-xs text-muted-foreground">
              {settings.format === 'markdown' ? 'Markdown' : 'Plain text'}
            </span>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-sm whitespace-pre-wrap">
            {result}
          </pre>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleCopy} className="min-h-11">
              Copy
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
