'use client'

// Commit Message Builder — compose conventional commit messages with type,
// scope, and body helpers. Everything runs on this device.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ConventionalCommitTool() {
  const settings = useToolSettings('sow-conventional-commit-settings-v1', {
    type: 'feat',
    scope: '',
    subject: '',
    body: ''
  })

  const [type, setType] = useState(settings.type)
  const [scope, setScope] = useState(settings.scope)
  const [subject, setSubject] = useState(settings.subject)
  const [body, setBody] = useState(settings.body)

  const commitTypes = [
    { value: 'feat', label: 'feat — new feature' },
    { value: 'fix', label: 'fix — bug fix' },
    { value: 'docs', label: 'docs — documentation only' },
    { value: 'style', label: 'style — formatting, no logic change' },
    { value: 'refactor', label: 'refactor — code change, no fix/feature' },
    { value: 'perf', label: 'perf — performance improvement' },
    { value: 'test', label: 'test — adding/updating tests' },
    { value: 'build', label: 'build — build system or dependencies' },
    { value: 'ci', label: 'ci — CI configuration' },
    { value: 'chore', label: 'chore — maintenance tasks' },
    { value: 'revert', label: 'revert — revert a previous commit' },
    { value: 'improvement', label: 'improvement — non-breaking improvement' }
  ]

  const buildMessage = useCallback(() => {
    if (!subject.trim()) {
      toast.error('Write a short subject first.')
      return null
    }
    const scopePart = scope.trim() ? `(${scope.trim()})` : ''
    const header = `${type}${scopePart}: ${subject.trim()}`
    const bodyPart = body.trim() ? `\n\n${body.trim()}` : ''
    return header + bodyPart
  }, [type, scope, subject, body])

  const handleCopy = useCallback(() => {
    const msg = buildMessage()
    if (msg) copyWithFeedback(msg)
  }, [buildMessage])

  const handleDownload = useCallback(() => {
    const msg = buildMessage()
    if (msg) {
      const filename = safeFilename(subject.trim() || 'commit-message') + '.txt'
      downloadBlob(new Blob([msg], { type: 'text/plain' }), filename)
      toast.success('Commit message downloaded.')
    }
  }, [buildMessage, subject])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="commit-type">Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger id="commit-type" className="min-h-11 w-full">
            <SelectValue placeholder="Select a type" />
          </SelectTrigger>
          <SelectContent>
            {commitTypes.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="commit-scope">Scope (optional)</Label>
        <Input
          id="commit-scope"
          placeholder="e.g. ui, api, auth"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="commit-subject">Subject</Label>
        <Input
          id="commit-subject"
          placeholder="Short description of the change"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="commit-body">Body (optional)</Label>
        <Textarea
          id="commit-body"
          placeholder="Longer explanation, why and what"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="min-h-28"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy Message
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>
      <div className="rounded-md border bg-background p-4">
        <p className="mb-2 text-sm font-medium text-muted-foreground">Preview</p>
        <code className="block whitespace-pre-wrap break-all font-mono text-sm">
          {type}{scope.trim() ? `(${scope.trim()})` : ''}: {subject || 'Your subject here'}
          {body.trim() ? `\n\n${body.trim()}` : ''}
        </code>
      </div>
    </div>
  )
}
