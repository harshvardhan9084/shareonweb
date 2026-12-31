'use client'

// Scope Change Request Form — builds a one-page change-order PDF from a short
// description. All rendering happens in the browser via Canvas; nothing leaves
// this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { hourlyRate: 75 }

export function ProjectScopeRequestFormTool() {
  const [settings, set] = useToolSettings('project-scope-request-form', DEFAULTS)
  const [projectTitle, setProjectTitle] = useState('')
  const [originalScope, setOriginalScope] = useState('')
  const [newWork, setNewWork] = useState('')
  const [reason, setReason] = useState('')
  const [hours, setHours] = useState('')
  const [blob, setBlob] = useState<Blob | null>(null)

  const suggestedFee = hours && !isNaN(Number(hours))
    ? Number(hours) * settings.hourlyRate
    : null

  const generatePdf = useCallback(async () => {
    if (!projectTitle.trim() || !originalScope.trim() || !newWork.trim() || !reason.trim()) {
      toast.error('Fill in project title, original scope, new work, and reason.')
      return
    }
    const width = 795 // 8.5in at 96dpi
    const height = 1050 // 11in
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    // Header
    ctx.fillStyle = '#1e293b'
    ctx.font = 'bold 28px Georgia, serif'
    ctx.fillText(projectTitle || 'Project Title', 60, 70)
    ctx.font = '16px Arial, sans-serif'
    ctx.fillStyle = '#475569'
    ctx.fillText('Scope Change Request', 60, 100)
    // Date line
    ctx.fillStyle = '#64748b'
    ctx.font = '12px Arial, sans-serif'
    ctx.fillText('Date: ' + new Date().toLocaleDateString(), 60, 130)
    // Original scope
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 14px Arial, sans-serif'
    ctx.fillText('Original Scope', 60, 180)
    ctx.fillStyle = '#334155'
    ctx.font = '13px Arial, sans-serif'
    ctx.fillText(originalScope, 60, 200, width - 120)
    // New work
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 14px Arial, sans-serif'
    ctx.fillText('New Requested Work', 60, 260)
    ctx.fillStyle = '#334155'
    ctx.font = '13px Arial, sans-serif'
    ctx.fillText(newWork, 60, 280, width - 120)
    // Reason
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 14px Arial, sans-serif'
    ctx.fillText('Reason for Change', 60, 340)
    ctx.fillStyle = '#334155'
    ctx.font = '13px Arial, sans-serif'
    ctx.fillText(reason, 60, 360, width - 120)
    // Fee
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 14px Arial, sans-serif'
    ctx.fillText('Suggested Additional Fee', 60, 420)
    ctx.fillStyle = '#334155'
    ctx.font = '13px Arial, sans-serif'
    if (suggestedFee !== null) {
      ctx.fillText('$' + suggestedFee.toFixed(2), 60, 440)
    } else {
      ctx.fillText('—', 60, 440)
    }
    // Signature block
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 14px Arial, sans-serif'
    ctx.fillText('Client Signature', 60, 520)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(60, 545)
    ctx.lineTo(360, 545)
    ctx.stroke()
    ctx.fillStyle = '#64748b'
    ctx.font = '12px Arial, sans-serif'
    ctx.fillText('Date', 60, 575)
    ctx.beginPath()
    ctx.moveTo(60, 590)
    ctx.lineTo(360, 590)
    ctx.stroke()
    // Footer
    ctx.fillStyle = '#94a3b8'
    ctx.font = '11px Arial, sans-serif'
    ctx.fillText('Generated on this device', 60, height - 40)
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'application/pdf')
    })
    if (!blob) {
      toast.error('Could not generate PDF.')
      return
    }
    setBlob(blob)
    toast.success('PDF generated.')
  }, [projectTitle, originalScope, newWork, reason, suggestedFee])

  const handleDownload = useCallback(() => {
    if (!blob) return
    const file = safeFilename(projectTitle || 'scope-change', 'scope-change')
    downloadBlob(blob, file + '.pdf')
  }, [blob, projectTitle])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="project-title">Project Title</Label>
        <Input id="project-title" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="e.g. Website Redesign" className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="original-scope">Original Scope Summary</Label>
        <Textarea id="original-scope" value={originalScope} onChange={(e) => setOriginalScope(e.target.value)} placeholder="What was originally agreed?" className="min-h-24" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="new-work">New Requested Work</Label>
        <Textarea id="new-work" value={newWork} onChange={(e) => setNewWork(e.target.value)} placeholder="What extra work is needed?" className="min-h-24" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="reason">Reason for Change</Label>
        <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this change requested?" className="min-h-24" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="rate">Hourly Rate ($)</Label>
          <Input id="rate" type="number" min="0" value={settings.hourlyRate} onChange={(e) => set({ hourlyRate: Number(e.target.value) || 0 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Estimated Hours (optional)</Label>
          <Input id="hours" type="number" min="0" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="e.g. 5" className="min-h-11" />
        </div>
      </div>
      {suggestedFee !== null && (
        <p className="text-sm text-muted-foreground">Suggested additional fee: <span className="font-semibold text-foreground">${suggestedFee.toFixed(2)}</span></p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={generatePdf} className="min-h-11">Generate PDF</Button>
        {blob && (
          <DownloadAllButton
            files={[{ name: safeFilename(projectTitle || 'scope-change', 'scope-change') + '.pdf', blob }]}
            archiveName="scope-change.pdf"
          />
        )}
        {blob && (
          <Button variant="outline" onClick={handleDownload} className="min-h-11">Download</Button>
        )}
      </div>
    </div>
  )
}
