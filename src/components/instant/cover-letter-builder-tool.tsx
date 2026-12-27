'use client'

// Cover Letter Builder — assemble a cover letter from reusable paragraphs.
// All text stays in this tab; the letter is built with plain string logic.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  name: '',
  email: '',
  phone: '',
  role: '',
  company: '',
  personal: '',
  skills: '',
  closing: '',
  greeting: 'Dear Hiring Manager,'
}

const GREETINGS = ['Dear Hiring Manager,', 'Dear [Company] Team,', 'To Whom It May Concern,']

function safeFilename(s: string, fallback: string): string {
  const cleaned = s.trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase()
  return cleaned || fallback
}

export function CoverLetterBuilderTool() {
  const [settings, set] = useToolSettings('cover-letter-builder', DEFAULTS)
  const [letter, setLetter] = useState('')

  const buildLetter = useCallback(() => {
    const { name, email, phone, role, company, personal, skills, closing, greeting } = settings
    if (!name.trim() || !role.trim() || !company.trim()) {
      toast.error('Please fill in your name, role, and company.')
      return ''
    }
    const contact = [email.trim(), phone.trim()].filter(Boolean).join(' | ')
    const body = [
      personal.trim(),
      skills.trim(),
      closing.trim()
    ].filter(Boolean).join('\n\n')
    if (!body) {
      toast.error('Add at least one paragraph.')
      return ''
    }
    const greetingLine = greeting.replace('[Company]', company.trim())
    const lines = [
      name.trim(),
      contact,
      '',
      greetingLine,
      '',
      `I am writing to apply for the ${role.trim()} position at ${company.trim()}.`,
      '',
      body,
      '',
      'Sincerely,',
      name.trim()
    ]
    return lines.filter((line, i) => line !== '' || lines[i - 1] !== '').join('\n')
  }, [settings])

  const run = useCallback(() => {
    const out = buildLetter()
    setLetter(out)
  }, [buildLetter])

  const download = useCallback(() => {
    if (!letter) {
      toast.error('Build the letter first.')
      return
    }
    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' })
    const filename = safeFilename(settings.role || 'cover-letter', 'cover-letter') + '.txt'
    downloadBlob(blob, filename)
  }, [letter, settings.role])

  const setField = useCallback((field: string, value: string) => {
    set({ [field]: value })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" placeholder="Jane Doe" value={settings.name} onChange={(e) => setField('name', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="jane@example.com" value={settings.email} onChange={(e) => setField('email', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" placeholder="555-123-4567" value={settings.phone} onChange={(e) => setField('phone', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="role">Job role</Label>
          <Input id="role" placeholder="Frontend Developer" value={settings.role} onChange={(e) => setField('role', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input id="company" placeholder="Acme Inc." value={settings.company} onChange={(e) => setField('company', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="greeting">Greeting</Label>
          <Select value={settings.greeting} onValueChange={(v) => setField('greeting', v)}>
            <SelectTrigger id="greeting" className="min-h-11">
              <span>{settings.greeting}</span>
            </SelectTrigger>
            <SelectContent>
              {GREETINGS.map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="personal">Personal paragraph (why you fit)</Label>
        <Textarea id="personal" placeholder="I have five years of experience building accessible web apps..." value={settings.personal} onChange={(e) => setField('personal', e.target.value)} className="min-h-24" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="skills">Skills paragraph</Label>
        <Textarea id="skills" placeholder="My core strengths include React, TypeScript, and design systems..." value={settings.skills} onChange={(e) => setField('skills', e.target.value)} className="min-h-24" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="closing">Closing paragraph</Label>
        <Textarea id="closing" placeholder="I would welcome the chance to discuss how I can contribute..." value={settings.closing} onChange={(e) => setField('closing', e.target.value)} className="min-h-24" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Build letter</Button>
        <Button variant="outline" onClick={download} disabled={!letter} className="min-h-11">Download .txt</Button>
        <TwoStepClear
          question="Clear all fields and reset the letter?"
          onErase={() => { set(DEFAULTS); setLetter('') }}
        />
      </div>
      {letter && (
        <div className="space-y-2">
          <Label htmlFor="preview">Letter preview</Label>
          <div className="rounded-md border bg-background p-4">
            <pre id="preview" className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{letter}</pre>
          </div>
          <Button variant="outline" onClick={() => copyWithFeedback(letter)} className="min-h-11 w-full sm:w-auto">Copy letter</Button>
        </div>
      )}
    </div>
  )
}
