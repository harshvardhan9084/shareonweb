'use client'

// Letter Formatter — formats formal letters with a standard block layout.
// Everything runs locally; no servers involved.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function LetterFormatterTool() {
  const [settings, setSettings] = useToolSettings('letter-formatter', {
    sender: '',
    recipient: '',
    date: todayYMD(),
    subject: '',
    body: '',
  })

  const [sender, setSender] = useState(settings.sender)
  const [recipient, setRecipient] = useState(settings.recipient)
  const [date, setDate] = useState(settings.date)
  const [subject, setSubject] = useState(settings.subject)
  const [body, setBody] = useState(settings.body)
  const [copied, setCopied] = useState(false)

  const saveSettings = useCallback(() => {
    settings.update({ sender, recipient, date, subject, body })
  }, [settings, sender, recipient, date, subject, body])

  const buildLetter = useCallback(() => {
    const trimmedSender = sender.trim()
    const trimmedRecipient = recipient.trim()
    const trimmedSubject = subject.trim()
    const trimmedBody = body.trim()

    if (!trimmedSender) {
      toast.error('Please add your sender details.')
      return ''
    }
    if (!trimmedRecipient) {
      toast.error('Please add the recipient details.')
      return ''
    }
    if (!trimmedBody) {
      toast.error('Please write the letter body.')
      return ''
    }

    const lines = [
      trimmedSender,
      '',
      date || todayYMD(),
      '',
      trimmedRecipient,
      '',
      trimmedSubject ? `Re: ${trimmedSubject}` : '',
      trimmedSubject ? '' : '',
      trimmedBody,
    ]

    return lines.filter((line, idx) => !(line === '' && lines[idx - 1] === '')).join('\n')
  }, [sender, recipient, date, subject, body])

  const letter = buildLetter()

  const handleCopy = useCallback(() => {
    if (!letter) return
    copyWithFeedback(letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [letter])

  const handleDownload = useCallback(() => {
    if (!letter) return
    const filename = safeFilename(subject || 'letter') + '.txt'
    downloadBlob(new Blob([letter], { type: 'text/plain' }), filename)
  }, [letter, subject])

  const handleClear = useCallback(() => {
    setSender('')
    setRecipient('')
    setDate(todayYMD())
    setSubject('')
    setBody('')
    settings.update({ sender: '', recipient: '', date: todayYMD(), subject: '', body: '' })
  }, [settings])

  const handleFieldChange = (field: 'sender' | 'recipient' | 'date' | 'subject' | 'body', value: string) => {
    if (field === 'sender') setSender(value)
    if (field === 'recipient') setRecipient(value)
    if (field === 'date') setDate(value)
    if (field === 'subject') setSubject(value)
    if (field === 'body') setBody(value)
    saveSettings()
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sender">Sender details</Label>
          <Textarea
            id="sender"
            value={sender}
            onChange={(e) => handleFieldChange('sender', e.target.value)}
            placeholder="Your name\nYour address\nCity, State ZIP"
            className="min-h-24"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="recipient">Recipient details</Label>
          <Textarea
            id="recipient"
            value={recipient}
            onChange={(e) => handleFieldChange('recipient', e.target.value)}
            placeholder="Recipient name\nCompany\nAddress"
            className="min-h-24"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" value={date} onChange={(e) => handleFieldChange('date', e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="subject">Subject (optional)</Label>
          <Input id="subject" value={subject} onChange={(e) => handleFieldChange('subject', e.target.value)} placeholder="Re: inquiry about…" className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="body">Letter body</Label>
        <Textarea
          id="body"
          value={body}
          onChange={(e) => handleFieldChange('body', e.target.value)}
          placeholder="Dear Mr. Smith,\n\nI am writing to…"
          className="min-h-40"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} disabled={!letter} className="min-h-11 flex-1 sm:flex-none">
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy letter'}
        </Button>
        <Button variant="outline" onClick={handleDownload} disabled={!letter} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button variant="ghost" onClick={handleClear} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {letter && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm leading-relaxed">{letter}</pre>
        </div>
      )}
    </div>
  )
}
