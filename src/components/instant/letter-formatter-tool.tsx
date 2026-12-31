'use client'

// Letter Formatter — builds a formal letter in standard block layout from
// user-entered fields. All formatting happens in the browser via plain string
// operations; nothing leaves this tab.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  sender: 'Your Name\nYour Street Address\nCity, State ZIP',
  recipient: 'Recipient Name\nCompany / Title\nStreet Address\nCity, State ZIP',
  date: '',
  subject: '',
  salutation: 'Dear Mr./Ms. Last Name,',
  body: 'I am writing to ...',
  closing: 'Sincerely,',
}

function buildLetter(s: typeof DEFAULTS): string {
  const dateLine = s.date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const subjectLine = s.subject.trim() ? `Re: ${s.subject.trim()}` : ''
  return [
    s.sender.trim(),
    '',
    dateLine,
    '',
    s.recipient.trim(),
    '',
    subjectLine,
    '',
    s.salutation.trim(),
    '',
    s.body.trim(),
    '',
    s.closing.trim(),
    '',
    '_________________________',
    s.sender.trim().split('\n')[0] ?? '',
  ]
    .filter((line) => line !== '')
    .join('\n')
}

export function LetterFormatterTool() {
  const [settings, set] = useToolSettings('letter-formatter', DEFAULTS)

  const letter = useMemo(() => buildLetter(settings), [settings])

  const handleCopy = useCallback(() => {
    if (!letter.trim()) {
      toast.error('The letter is empty — add some text first.')
      return
    }
    copyWithFeedback(letter)
  }, [letter])

  const handleDownload = useCallback(() => {
    if (!letter.trim()) {
      toast.error('The letter is empty — add some text first.')
      return
    }
    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(settings.subject.trim() || 'letter', 'letter.txt'))
  }, [letter, settings.subject])

  const field = (key: keyof typeof DEFAULTS, label: string, multiline = false) =>
    multiline ? (
      <div className="space-y-2">
        <Label htmlFor={`letter-${key}`}>{label}</Label>
        <Textarea
          id={`letter-${key}`}
          value={settings[key]}
          onChange={(e) => set({ [key]: e.target.value })}
          className="min-h-24"
          rows={4}
        />
      </div>
    ) : (
      <div className="space-y-2">
        <Label htmlFor={`letter-${key}`}>{label}</Label>
        <Input
          id={`letter-${key}`}
          value={settings[key]}
          onChange={(e) => set({ [key]: e.target.value })}
          className="min-h-11"
        />
      </div>
    )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your letter never leaves your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          {field('sender', 'Sender (your details)', true)}
          {field('recipient', 'Recipient', true)}
          {field('date', 'Date')}
          {field('subject', 'Subject')}
          {field('salutation', 'Salutation')}
          {field('closing', 'Closing')}
          {field('body', 'Body', true)}
        </div>

        <div className="space-y-4">
          <Label htmlFor="letter-preview">Live preview</Label>
          <pre
            id="letter-preview"
            className="whitespace-pre-wrap break-words rounded-md border bg-background p-4 text-sm font-mono leading-relaxed min-h-[400px]"
          >
            {letter}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
              Copy letter
            </Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1 sm:flex-none">
              Download .txt
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
