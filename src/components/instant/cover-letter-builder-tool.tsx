'use client'

// Cover Letter Builder — assembles a cover letter from job details and reusable
// paragraphs. Everything is processed in this tab, so no text is ever sent
// anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Paragraph {
  id: number
  text: string
  include: boolean
}

const DEFAULT_PARAGRAPHS: Paragraph[] = [
  { id: 1, text: 'I am writing to express my interest in the [Job Title] position at [Company]. I believe my skills and experience align well with the requirements of the role.', include: true },
  { id: 2, text: 'In my previous role at [Previous Company], I developed strong skills in [Skill 1] and [Skill 2]. I successfully [Key Achievement], which resulted in [Positive Outcome].', include: true },
  { id: 3, text: 'I am particularly drawn to [Company] because of [Reason]. I admire the company\'s commitment to [Value] and would be excited to contribute to that mission.', include: true },
  { id: 4, text: 'Thank you for considering my application. I would welcome the opportunity to discuss how my background can benefit your team. I look forward to hearing from you.', include: true },
]

export function CoverLetterBuilderTool() {
  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [paragraphs, setParagraphs] = useState<Paragraph[]>(DEFAULT_PARAGRAPHS)
  const settings = useToolSettings('sow-cover-letter-builder-settings-v1', {
    includeGreeting: true,
    includeClosing: true,
  })

  const addParagraph = useCallback(() => {
    setParagraphs((prev) => [
      ...prev,
      { id: Date.now(), text: '', include: true },
    ])
  }, [])

  const updateParagraph = useCallback((id: number, text: string) => {
    setParagraphs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, text } : p)),
    )
  }, [])

  const toggleParagraph = useCallback((id: number) => {
    setParagraphs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, include: !p.include } : p)),
    )
  }, [])

  const removeParagraph = useCallback((id: number) => {
    setParagraphs((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const buildLetter = useCallback((): string => {
    const sections: string[] = []

    if (settings.includeGreeting) {
      sections.push('Dear Hiring Manager,')
    }

    if (jobTitle || company) {
      const line = `Re: ${[jobTitle, company].filter(Boolean).join(' at ')}`
      sections.push(line)
    }

    const selected = paragraphs.filter((p) => p.include && p.text.trim())
    if (selected.length === 0) {
      toast.error('Add at least one paragraph with text.')
      return ''
    }

    sections.push(...selected.map((p) => p.text.trim()))

    if (settings.includeClosing) {
      sections.push('Sincerely,', '[Your Name]')
    }

    return sections.join('\n\n')
  }, [jobTitle, company, paragraphs, settings])

  const handleDownload = useCallback(() => {
    const letter = buildLetter()
    if (!letter) return
    const filename = safeFilename(`${company || 'cover-letter'}-${jobTitle || 'application'}.txt`)
    downloadBlob(new Blob([letter], { type: 'text/plain' }), filename)
    toast.success('Cover letter downloaded.')
  }, [buildLetter, company, jobTitle])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="job-title">Job Title</Label>
          <Input
            id="job-title"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Software Engineer"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input
            id="company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g. Acme Corp"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Paragraphs</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addParagraph}>
            <Plus className="mr-2 h-4 w-4" />
            Add Paragraph
          </Button>
        </div>

        {paragraphs.map((p) => (
          <div key={p.id} className="flex items-start gap-3 rounded-md border border-border p-3">
            <Checkbox
              checked={p.include}
              onCheckedChange={() => toggleParagraph(p.id)}
              aria-label="Include this paragraph"
              className="mt-3"
            />
            <Textarea
              value={p.text}
              onChange={(e) => updateParagraph(p.id, e.target.value)}
              placeholder="Write your paragraph here…"
              className="min-h-20 flex-1"
            />
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => removeParagraph(p.id)}
              aria-label="Remove paragraph"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={settings.includeGreeting}
            onCheckedChange={(v) => settings.set({ ...settings, includeGreeting: !!v })}
          />
          Include greeting
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={settings.includeClosing}
            onCheckedChange={(v) => settings.set({ ...settings, includeClosing: !!v })}
          />
          Include closing
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => { const letter = buildLetter(); if (letter) copyWithFeedback(letter) }} className="min-h-11 flex-1 sm:flex-none">
          <Copy className="mr-2 h-4 w-4" />
          Copy Letter
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>

      <div className="rounded-md border border-border bg-background p-4">
        <Label className="mb-2 block">Preview</Label>
        <div className="whitespace-pre-wrap text-sm text-muted-foreground">
          {buildLetter() || 'Your cover letter will appear here as you type.'}
        </div>
      </div>
    </div>
  )
}
