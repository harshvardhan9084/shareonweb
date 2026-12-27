'use client'

// Robots.txt Generator — builds a valid robots.txt file with rules and
// sitemap lines. Everything runs on this device; no server involved.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Trash2, Plus, Download, Copy } from 'lucide-react'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Rule {
  id: number
  path: string
  allow: boolean
}

interface AgentGroup {
  id: number
  agent: string
  rules: Rule[]
}

const DEFAULTS = {
  agents: [{ id: 1, agent: '*', rules: [{ id: 1, path: '/', allow: true }] }] as AgentGroup[],
  sitemaps: [''] as string[],
}

let nextId = 2

function newRule(): Rule {
  return { id: nextId++, path: '', allow: true }
}

function newAgent(): AgentGroup {
  return { id: nextId++, agent: '', rules: [newRule()] }
}

export function RobotsTxtGeneratorTool() {
  const [settings, set] = useToolSettings('robots-txt-generator', DEFAULTS)
  const [result, setResult] = useState('')

  const buildRobotsTxt = useCallback((): string => {
    const lines: string[] = []

    settings.agents.forEach((agent) => {
      if (!agent.agent.trim()) return
      lines.push(`User-agent: ${agent.agent.trim()}`)
      agent.rules.forEach((rule) => {
        if (!rule.path.trim()) return
        const directive = rule.allow ? 'Allow' : 'Disallow'
        lines.push(`${directive}: ${rule.path.trim()}`)
      })
      lines.push('')
    })

    settings.sitemaps.forEach((sitemap) => {
      if (sitemap.trim()) {
        lines.push(`Sitemap: ${sitemap.trim()}`)
      }
    })

    return lines.join('\n').trim()
  }, [settings])

  const generate = useCallback(() => {
    const out = buildRobotsTxt()
    setResult(out)
    if (!out) {
      toast.error('Add at least one user agent with a rule or a sitemap.')
    }
  }, [buildRobotsTxt])

  const updateAgent = useCallback((agentId: number, agent: string) => {
    set({
      agents: settings.agents.map((a) => (a.id === agentId ? { ...a, agent } : a)),
    })
  }, [settings.agents, set])

  const updateRule = useCallback((agentId: number, ruleId: number, patch: Partial<Rule>) => {
    set({
      agents: settings.agents.map((a) =>
        a.id === agentId
          ? { ...a, rules: a.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)) }
          : a,
      ),
    })
  }, [settings.agents, set])

  const addRule = useCallback((agentId: number) => {
    set({
      agents: settings.agents.map((a) =>
        a.id === agentId ? { ...a, rules: [...a.rules, newRule()] } : a,
      ),
    })
  }, [settings.agents, set])

  const removeRule = useCallback((agentId: number, ruleId: number) => {
    set({
      agents: settings.agents.map((a) =>
        a.id === agentId
          ? { ...a, rules: a.rules.filter((r) => r.id !== ruleId) }
          : a,
      ),
    })
  }, [settings.agents, set])

  const addAgent = useCallback(() => {
    set({ agents: [...settings.agents, newAgent()] })
  }, [settings.agents, set])

  const removeAgent = useCallback((agentId: number) => {
    set({ agents: settings.agents.filter((a) => a.id !== agentId) })
  }, [settings.agents, set])

  const updateSitemap = useCallback((index: number, value: string) => {
    const next = [...settings.sitemaps]
    next[index] = value
    set({ sitemaps: next })
  }, [settings.sitemaps, set])

  const addSitemap = useCallback(() => {
    set({ sitemaps: [...settings.sitemaps, ''] })
  }, [settings.sitemaps, set])

  const removeSitemap = useCallback((index: number) => {
    set({ sitemaps: settings.sitemaps.filter((_, i) => i !== index) })
  }, [settings.sitemaps, set])

  const handleDownload = useCallback(() => {
    if (!result) {
      generate()
      if (!result) return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'robots.txt')
  }, [result, generate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No uploads, no servers." />

      <div className="space-y-2">
        <Label>User agents</Label>
        {settings.agents.map((agent) => (
          <div key={agent.id} className="space-y-2 rounded-md border p-3">
            <div className="flex gap-2">
              <div className="flex-1 space-y-2">
                <Label htmlFor={`agent-${agent.id}`}>User-agent</Label>
                <Input
                  id={`agent-${agent.id}`}
                  value={agent.agent}
                  onChange={(e) => updateAgent(agent.id, e.target.value)}
                  placeholder="*"
                  className="min-h-11"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                className="mt-6 min-h-11 min-w-11"
                onClick={() => removeAgent(agent.id)}
                aria-label="Remove user agent"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2">
              {agent.rules.map((rule) => (
                <div key={rule.id} className="flex items-end gap-2">
                  <div className="space-y-1">
                    <Label htmlFor={`rule-${rule.id}`}>Rule</Label>
                    <select
                      id={`rule-${rule.id}`}
                      value={rule.allow ? 'allow' : 'disallow'}
                      onChange={(e) => updateRule(agent.id, rule.id, { allow: e.target.value === 'allow' })}
                      className="min-h-11 rounded-md border bg-background px-3 text-sm"
                    >
                      <option value="allow">Allow</option>
                      <option value="disallow">Disallow</option>
                    </select>
                  </div>
                  <div className="flex-1 space-y-1">
                    <Label htmlFor={`path-${rule.id}`}>Path</Label>
                    <Input
                      id={`path-${rule.id}`}
                      value={rule.path}
                      onChange={(e) => updateRule(agent.id, rule.id, { path: e.target.value })}
                      placeholder="/private"
                      className="min-h-11"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="min-h-11 min-w-11"
                    onClick={() => removeRule(agent.id, rule.id)}
                    aria-label="Remove rule"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => addRule(agent.id)}>
                <Plus className="mr-2 h-4 w-4" /> Add rule
              </Button>
            </div>
          </div>
        ))}
        <Button variant="outline" className="w-full min-h-11" onClick={addAgent}>
          <Plus className="mr-2 h-4 w-4" /> Add user agent
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Sitemaps</Label>
        {settings.sitemaps.map((sitemap, index) => (
          <div key={index} className="flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor={`sitemap-${index}`}>Sitemap URL</Label>
              <Input
                id={`sitemap-${index}`}
                type="url"
                value={sitemap}
                onChange={(e) => updateSitemap(index, e.target.value)}
                placeholder="https://example.com/sitemap.xml"
                className="min-h-11"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeSitemap(index)}
              aria-label="Remove sitemap"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" className="w-full min-h-11" onClick={addSitemap}>
          <Plus className="mr-2 h-4 w-4" /> Add sitemap
        </Button>
      </div>

      <Button onClick={generate} className="w-full min-h-11 sm:w-auto">
        Generate robots.txt
      </Button>

      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
            <Button
              variant="outline"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => copyWithFeedback(result)}
              aria-label="Copy robots.txt"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={handleDownload} aria-label="Download robots.txt">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
