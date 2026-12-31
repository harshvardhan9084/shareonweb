'use client'

// Reference Request Email — generates a polite, personalized reference request
// email template. All text is built in the browser with template strings; no
// data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  referrer: '',
  relationship: '',
  jobTarget: '',
  deadline: '',
}

export function ReferenceRequestEmailTool() {
  const [settings, set] = useToolSettings('reference-request-email', DEFAULTS)
  const [email, setEmail] = useState('')

  const generateEmail = useCallback(() => {
    const { referrer, relationship, jobTarget, deadline } = settings

    if (!referrer.trim() || !relationship.trim() || !jobTarget.trim()) {
      toast.error('Please fill in referrer name, relationship, and job target.')
      return
    }

    const deadlinePhrase = deadline.trim()
      ? ` by ${new Date(deadline).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}`
      : ''

    const subject = `Reference request for ${jobTarget.trim()}`
    const body = `Dear ${referrer.trim()},\n\nI hope this message finds you well. We've known each other through our time together as ${relationship.trim()}, and I've always valued your insight and support.\n\nI'm currently applying for a position as ${jobTarget.trim()}, and I believe your perspective on my work would be incredibly valuable to my application. If you're comfortable, would you be willing to write a brief reference for me? I'd need it${deadlinePhrase}.\n\nI truly appreciate your time and consideration. Please let me know if there's anything I can do to make the process easier for you.\n\nBest regards,\n[Your Name]\n\nP.S. After you've sent the reference, I'll follow up with a thank-you note to express my gratitude.`

    setEmail(subject + '\n\n' + body)
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your inputs never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="referrer">Referrer&apos;s name</Label>
        <Input
          id="referrer"
          value={settings.referrer}
          onChange={(e) => set({ referrer: e.target.value })}
          placeholder="e.g. Dr. Sarah Chen"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="relationship">Your relationship</Label>
        <Input
          id="relationship"
          value={settings.relationship}
          onChange={(e) => set({ relationship: e.target.value })}
          placeholder="e.g. former manager at Acme Corp"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="jobTarget">Job target</Label>
        <Input
          id="jobTarget"
          value={settings.jobTarget}
          onChange={(e) => set({ jobTarget: e.target.value })}
          placeholder="e.g. Senior Software Engineer at XYZ"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="deadline">Deadline (optional)</Label>
        <Input
          id="deadline"
          type="date"
          value={settings.deadline}
          onChange={(e) => set({ deadline: e.target.value })}
          className="min-h-11"
        />
      </div>

      <Button onClick={generateEmail} className="min-h-11 w-full sm:w-auto">
        Generate email
      </Button>

      {email && (
        <div className="space-y-2">
          <Label htmlFor="email-output">Your email</Label>
          <Textarea
            id="email-output"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-64"
            readOnly
          />
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() => copyWithFeedback(email)}
          >
            Copy email
          </Button>
        </div>
      )}
    </div>
  )
}
