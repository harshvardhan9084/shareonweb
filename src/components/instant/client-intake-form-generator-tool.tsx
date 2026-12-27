'use client'

// Client Intake Builder — lets a freelancer assemble a custom client intake form
// by toggling common questions and adding their own. Generates two standalone
// HTML files (intake form + response viewer) and a text summary. All on-device.

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  budget: true,
  timeline: true,
  references: false,
  goals: true,
}

const COMMON_QUESTIONS = [
  { id: 'budget', label: 'What is your budget range for this project?' },
  { id: 'timeline', label: 'What is your desired timeline or deadline?' },
  { id: 'references', label: 'Please share links to examples you like.' },
  { id: 'goals', label: 'What are the main goals for this project?' },
]

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function buildIntakeHtml(questions: { id: string; label: string }[]) {
  const fields = questions
    .map(
      (q, i) => `    <div class="field">\n      <label for="q${i}">${escapeHtml(q.label)}</label>\n      <textarea id="q${i}" name="q${i}" rows="3"></textarea>\n    </div>`
    )
    .join('\n')
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Client Intake Form</title>\n  <style>\n    body { font-family: system-ui, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #1a1a1a; line-height: 1.6; }\n    h1 { font-size: 1.5rem; margin-bottom: 4px; }\n    .subtitle { color: #666; margin-bottom: 24px; }\n    .field { margin-bottom: 16px; }\n    label { display: block; font-weight: 600; margin-bottom: 6px; }\n    textarea { width: 100%; min-height: 72px; padding: 10px; border: 1px solid #ccc; border-radius: 6px; font: inherit; }\n    button { background: #111; color: #fff; border: 0; padding: 12px 20px; border-radius: 6px; font: inherit; cursor: pointer; }\n    button:hover { opacity: 0.9; }\n  </style>\n</head>\n<body>\n  <h1>Client Intake Form</h1>\n  <p class="subtitle">Please fill this out before our first call.</p>\n  <form id="intakeForm">\n${fields}\n    <button type="submit">Submit</button>\n  </form>\n  <script>\n    document.getElementById('intakeForm').addEventListener('submit', function(e) {\n      e.preventDefault();\n      const data = {};\n      new FormData(e.target).forEach(function(value, key) { data[key] = value; });\n      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });\n      const a = document.createElement('a');\n      a.href = URL.createObjectURL(blob);\n      a.download = 'intake-response.json';\n      a.click();\n      URL.revokeObjectURL(a.href);\n    });\n  </script>\n</body>\n</html>`
}

function buildViewerHtml(questions: { id: string; label: string }[]) {
  const rows = questions
    .map(
      (q, i) => `    <div class="answer">\n      <h3>${escapeHtml(q.label)}</h3>\n      <p id="a${i}">—</p>\n    </div>`
    )
    .join('\n')
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Client Intake Responses</title>\n  <style>\n    body { font-family: system-ui, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; color: #1a1a1a; line-height: 1.6; }\n    h1 { font-size: 1.5rem; margin-bottom: 24px; }\n    .answer { border: 1px solid #e5e5e5; border-radius: 8px; padding: 16px; margin-bottom: 12px; }\n    .answer h3 { margin: 0 0 8px; font-size: 1rem; }\n    .answer p { margin: 0; color: #444; white-space: pre-wrap; }\n    input { padding: 10px; border: 1px solid #ccc; border-radius: 6px; font: inherit; margin-right: 8px; width: 70%; }\n    button { background: #111; color: #fff; border: 0; padding: 10px 16px; border-radius: 6px; font: inherit; cursor: pointer; }\n  </style>\n</head>\n<body>\n  <h1>Client Intake Responses</h1>\n  <div style="margin-bottom: 20px;">\n    <input type="file" id="responseFile" accept=".json">\n    <button onclick="loadResponse()">Load Response</button>\n  </div>\n${rows}\n  <script>\n    function loadResponse() {\n      const file = document.getElementById('responseFile').files[0];\n      if (!file) return;\n      const reader = new FileReader();\n      reader.onload = function(e) {\n        try {\n          const data = JSON.parse(e.target.result);\n          ${questions.map((_, i) => `document.getElementById('a${i}').textContent = data['q${i}'] || '—';`).join('\n          ')}\n        } catch (err) { alert('Could not read that JSON file.'); }\n      };\n      reader.readAsText(file);\n    }\n  </script>\n</body>\n</html>`
}

function buildTextSummary(questions: { id: string; label: string }[]) {
  return questions.map((q, i) => `${i + 1}. ${q.label}`).join('\n')
}

export function ClientIntakeFormGeneratorTool() {
  const [settings, set] = useToolSettings('client-intake-form-generator', DEFAULTS)
  const [customQuestions, setCustomQuestions] = useState('')

  const allQuestions = [
    ...COMMON_QUESTIONS.filter((q) => settings[q.id as keyof typeof settings]),
    ...customQuestions
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ id: `custom-${s}`, label: s })),
  ]

  const downloadAll = () => {
    if (allQuestions.length === 0) {
      toast.error('Select or add at least one question.')
      return
    }
    const html = buildIntakeHtml(allQuestions)
    const viewer = buildViewerHtml(allQuestions)
    downloadBlob(new Blob([html], { type: 'text/html' }), 'client-intake-form.html')
    downloadBlob(new Blob([viewer], { type: 'text/html' }), 'client-intake-viewer.html')
  }

  const copySummary = () => {
    if (allQuestions.length === 0) {
      toast.error('Add at least one question first.')
      return
    }
    copyWithFeedback(buildTextSummary(allQuestions))
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your questions never leave your device." />

      <div>
        <h2 className="mb-2 text-sm font-medium">Common questions</h2>
        <div className="space-y-2">
          {COMMON_QUESTIONS.map((q) => (
            <label key={q.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border p-3 text-sm">
              <Checkbox
                checked={settings[q.id as keyof typeof settings]}
                onCheckedChange={(checked) => set({ [q.id]: checked })}
              />
              {q.label}
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="custom-questions">Custom questions (one per line)</Label>
        <textarea
          id="custom-questions"
          value={customQuestions}
          onChange={(e) => setCustomQuestions(e.target.value)}
          placeholder="What is your preferred communication style?\nDo you have a brand guide?"
          className="min-h-24 w-full rounded-md border bg-background p-3 text-sm"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={downloadAll} className="min-h-11">Download HTML files</Button>
        <Button variant="outline" onClick={copySummary} className="min-h-11">Copy text summary</Button>
      </div>

      {allQuestions.length > 0 && (
        <div className="rounded-md border bg-background p-4">
          <h3 className="mb-2 text-sm font-medium">Live preview</h3>
          <div className="max-h-64 overflow-y-auto space-y-3">
            {allQuestions.map((q, i) => (
              <div key={`${q.id}-${i}`} className="space-y-1">
                <label className="text-sm font-medium">{q.label}</label>
                <textarea className="min-h-16 w-full rounded-md border bg-muted p-2 text-sm" disabled />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
