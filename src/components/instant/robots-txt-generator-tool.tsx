'use client'

// Robots.txt Generator — builds a valid robots.txt file with rules and
// sitemap lines. All logic runs in the browser; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Rule {
  id: number
  agent: string
  allow: string
  disallow: string
}

export function RobotsTxtGeneratorTool() {
  const [settings, setSettings] = useToolSettings('robots-txt-generator', { sitemap: '' })
  const [rules, setRules] = useState<Rule[]>([
    { id: 1, agent: '*', allow: '', disallow: '/admin' },
  ])
  const [sitemap, setSitemap] = useState(settings.sitemap)
  const [result, setResult] = useState('')

  const updateRule = useCallback((id: number, field: keyof Rule, value: string) => {
    setRules(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r))
  }, [])

  const addRule = useCallback(() => {
    setRules(prev => [...prev, { id: Date.now(), agent: '*', allow: '', disallow: '' }])
  }, [])

  const removeRule = useCallback((id: number) => {
    setRules(prev => prev.filter(r => r.id !== id))
  }, [])

  const generate = useCallback(() => {
    const lines: string[] = []

    for (const rule of rules) {
      if (!rule.agent.trim()) {
        toast.error('Every rule needs a user-agent.')
        return
      }
      lines.push(`User-agent: ${rule.agent.trim()}`)
      if (rule.allow.trim()) lines.push(`Allow: ${rule.allow.trim()}`)
      if (rule.disallow.trim()) lines.push(`Disallow: ${rule.disallow.trim()}`)
      lines.push('')
    }

    if (sitemap.trim()) {
      if (!/^https?:\/\//i.test(sitemap.trim())) {
        toast.error('Sitemap URL must start with http:// or https://')
        return
      }
      lines.push(`Sitemap: ${sitemap.trim()}`)
    }

    const output = lines.join('\n').trim()
    if (!output) {
      toast.error('Add at least one rule or a sitemap.')
      return
    }
    setResult(output)
    settings.sitemap = sitemap
  }, [rules, sitemap, settings])

  const download = useCallback(() => {
    if (!result) return
    downloadBlob(result, safeFilename('robots.txt'), 'text/plain')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label>Rules</Label>
        {rules.map(rule => (
          <div key={rule.id} className="rounded-md border p-3 space-y-2">
            <div className="flex gap-2">
              <div className="flex-1">
                <Label htmlFor={`agent-${rule.id}`} className="text-xs">User-agent</Label>
                <Input
                  id={`agent-${rule.id}`}
                  value={rule.agent}
                  onChange={(e) => updateRule(rule.id, 'agent', e.target.value)}
                  placeholder="*"
                  className="min-h-11 mt-1"
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 self-end"
                onClick={() => removeRule(rule.id)}
                aria-label="Remove rule"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <Label htmlFor={`allow-${rule.id}`} className="text-xs">Allow path</Label>
                <Input
                  id={`allow-${rule.id}`}
                  value={rule.allow}
                  onChange={(e) => updateRule(rule.id, 'allow', e.target.value)}
                  placeholder="/public"
                  className="min-h-11 mt-1"
                />
              </div>
              <div>
                <Label htmlFor={`disallow-${rule.id}`} className="text-xs">Disallow path</Label>
                <Input
                  id={`disallow-${rule.id}`}
                  value={rule.disallow}
                  onChange={(e) => updateRule(rule.id, 'disallow', e.target.value)}
                  placeholder="/admin"
                  className="min-h-11 mt-1"
                />
              </div>
            </div>
          </div>
        ))}
        <Button variant="outline" className="min-h-11 w-full" onClick={addRule}>
          <Plus className="h-4 w-4 mr-2" /> Add rule
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="sitemap">Sitemap URL (optional)</Label>
        <Input
          id="sitemap"
          type="url"
          value={sitemap}
          onChange={(e) => setSitemap(e.target.value)}
          placeholder="https://example.com/sitemap.xml"
          className="min-h-11"
        />
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
        Generate robots.txt
      </Button>
      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-start gap-2">
            <pre className="flex-1 overflow-x-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap break-all">
              {result}
            </pre>
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
