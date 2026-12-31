'use client'

// Nurse Handoff Email Draft — creates a concise, formatted handoff email from
// structured shift notes. Everything runs locally in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  template: 'SBAR',
  subject: '',
  shiftTime: '07:00',
  nurseName: '',
  keyConcerns: '',
  patientText: '',
  showFull: false,
}

const TEMPLATES = {
  SBAR: {
    subject: (shift: string, nurse: string) => `Handoff Report — ${shift} shift to ${nurse || 'oncoming nurse'}`,
    body: (patients: string[], shift: string, nurse: string, concerns: string) => `Subject: Handoff Report — ${shift} shift to ${nurse || 'oncoming nurse'}

Hi ${nurse || 'there'},

Here is the handoff for the ${shift} shift.

SITUATION:
${patients.length ? patients.map(p => `- ${p}`).join('\n') : 'No patients on the list.'}

BACKGROUND:
${concerns || 'No additional background noted.'}

ASSESSMENT:
All patients stable per current notes.

RECOMMENDATION:
Please review the above and reach out if you have any questions.

Thanks,
[Your Name]`,
  },
  concise: {
    subject: (shift: string, nurse: string) => `Handoff — ${shift} to ${nurse || 'oncoming nurse'}`,
    body: (patients: string[], shift: string, nurse: string, concerns: string) => `Subject: Handoff — ${shift} to ${nurse || 'oncoming nurse'}

Hi ${nurse || 'there'},

Quick handoff for ${shift}:

${patients.length ? patients.map(p => `• ${p}`).join('\n') : 'No patients on the list.'}

${concerns ? `Key concerns: ${concerns}` : 'No key concerns.'}

Thanks!`,
  },
  narrative: {
    subject: (shift: string, nurse: string) => `Full Handoff Report — ${shift} shift to ${nurse || 'oncoming nurse'}`,
    body: (patients: string[], shift: string, nurse: string, concerns: string) => `Subject: Full Handoff Report — ${shift} shift to ${nurse || 'oncoming nurse'}

Hi ${nurse || 'there'},

Here is the full handoff report for the ${shift} shift.

PATIENTS:
${patients.length ? patients.map(p => `- ${p}`).join('\n') : 'No patients on the list.'}

KEY CONCERNS:
${concerns || 'None noted.'}

Please review and let me know if you need anything else.

Best,
[Your Name]`,
  },
}

export function NurseHandoffEmailDraftTool() {
  const [settings, set] = useToolSettings('nurse-handoff-email-draft', DEFAULTS)

  const patients = useMemo(() => {
    return settings.patientText
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
  }, [settings.patientText])

  const draftEmail = useMemo(() => {
    const tpl = TEMPLATES[settings.template as keyof typeof TEMPLATES]
    const body = tpl.body(patients, settings.shiftTime, settings.nurseName, settings.keyConcerns)
    const subject = settings.subject || tpl.subject(settings.shiftTime, settings.nurseName)
    return `${subject}\n\n${body}`
  }, [settings.template, settings.shiftTime, settings.nurseName, settings.keyConcerns, settings.subject, patients])

  const visibleEmail = useMemo(() => {
    if (settings.showFull) return draftEmail
    const lines = draftEmail.split('\n')
    if (lines.length > 18) return lines.slice(0, 18).join('\n') + '\n… [see full]'
    return draftEmail
  }, [draftEmail, settings.showFull])

  const copyEmail = useCallback(() => {
    if (!patients.length && !settings.keyConcerns) {
      toast.error('Add at least one patient or a key concern first.')
      return
    }
    copyWithFeedback(draftEmail)
  }, [draftEmail, patients.length, settings.keyConcerns])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No patient data is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shift-time">Shift Time</Label>
          <Input
            id="shift-time"
            type="time"
            value={settings.shiftTime}
            onChange={(e) => set({ shiftTime: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="nurse-name">Oncoming Nurse</Label>
          <Input
            id="nurse-name"
            placeholder="e.g. Jamie"
            value={settings.nurseName}
            onChange={(e) => set({ nurseName: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="patient-list">Patient List (one per line: name, room, notes)</Label>
        <Textarea
          id="patient-list"
          placeholder="Jane Doe, Rm 201, stable post-op"
          value={settings.patientText}
          onChange={(e) => set({ patientText: e.target.value })}
          className="min-h-28"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="key-concerns">Key Concerns</Label>
        <Textarea
          id="key-concerns"
          placeholder="e.g. Watch vitals on 301; family meeting at 14:00"
          value={settings.keyConcerns}
          onChange={(e) => set({ keyConcerns: e.target.value })}
          className="min-h-20"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="template-select">Template</Label>
          <Select
            value={settings.template}
            onValueChange={(v) => set({ template: v })}
          >
            <SelectTrigger id="template-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a template" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SBAR">SBAR</SelectItem>
              <SelectItem value="concise">Concise Bullet</SelectItem>
              <SelectItem value="narrative">Full Narrative</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="subject">Subject Line (auto-generated)</Label>
          <Input
            id="subject"
            value={settings.subject}
            onChange={(e) => set({ subject: e.target.value })}
            className="min-h-11"
            placeholder="Auto-generated if left blank"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id="show-full"
          checked={settings.showFull}
          onCheckedChange={(v) => set({ showFull: v })}
        />
        <Label htmlFor="show-full" className="text-sm">Show full email</Label>
      </div>

      <div className="space-y-2">
        <Label htmlFor="draft-preview">Email Draft</Label>
        <Textarea
          id="draft-preview"
          readOnly
          value={visibleEmail}
          className="min-h-64 font-mono text-xs"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={copyEmail} className="min-h-11">Copy Email</Button>
        <TwoStepClear
          onErase={() => set(DEFAULTS)}
          question="Clear all fields?"
          confirmLabel="Yes, clear"
          keepLabel="Cancel"
        />
      </div>
    </div>
  )
}
