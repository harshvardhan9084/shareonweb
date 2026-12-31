'use client'

// Compose File Validator — validates docker-compose.yml text client-side.
// Parses YAML with a minimal parser, checks required fields, and offers a copyable skeleton.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

function parseYaml(text: string): any {
  const lines = text.split(/\r?\n/)
  const root: any = {}
  const stack: { indent: number; obj: any }[] = [{ indent: -1, obj: root }]

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '')
    if (!line.trim() || line.trim().startsWith('#')) continue

    const indent = line.match(/^ */)![0].length
    const content = line.trim()
    const colonIdx = content.indexOf(':')
    if (colonIdx === -1) continue

    const key = content.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '')
    const value = content.slice(colonIdx + 1).trim()

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop()
    }

    const current = stack[stack.length - 1].obj
    if (value) {
      if (value.startsWith('[') && value.endsWith(']')) {
        current[key] = value.slice(1, -1).split(',').map(s => s.trim())
      } else if (/^-?\d+$/.test(value)) {
        current[key] = Number(value)
      } else if (value === 'true' || value === 'false') {
        current[key] = value === 'true'
      } else {
        current[key] = value
      }
    } else {
      const child: any = {}
      current[key] = child
      stack.push({ indent, obj: child })
    }
  }

  return root
}

function buildSkeleton(doc: any): string {
  const lines: string[] = []
  if (!doc.version) lines.push('version: "3.8"')
  lines.push('services:')
  const services = doc.services || {}
  for (const name of Object.keys(services)) {
    const svc = services[name]
    lines.push(`  ${name}:`)
    if (!svc.image && !svc.build) {
      lines.push('    build: .')
      lines.push('    image: your-image:latest')
    }
    if (!svc.ports) lines.push('    ports:')
    if (!svc.volumes) lines.push('    volumes:')
    if (!svc.environment) lines.push('    environment:')
    if (!svc.restart) lines.push('    restart: unless-stopped')
    if (!svc.healthcheck) lines.push('    healthcheck:')
  }
  return lines.join('\n')
}

export function DockerComposeValidatorTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ doc: any; issues: string[]; serviceCount: number; networkCount: number } | null>(null)
  const [settings, set] = useToolSettings('docker-compose-validator', DEFAULTS)

  const validate = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste a docker-compose.yml first.')
      return
    }

    let doc: any
    try {
      doc = parseYaml(text)
    } catch {
      toast.error('Could not parse YAML — check the syntax.')
      return
    }

    const issues: string[] = []
    const services = doc.services || {}
    const serviceNames = Object.keys(services)

    if (!doc.version) issues.push('Missing top-level "version" key (recommended).')
    if (serviceNames.length === 0) issues.push('No "services" section found.')
    for (const name of serviceNames) {
      const svc = services[name]
      if (!svc.image && !svc.build) issues.push(`Service "${name}" is missing required "image" or "build".`)
      if (!svc.healthcheck) issues.push(`Service "${name}" has no healthcheck (recommended).`)
      if (!svc.restart) issues.push(`Service "${name}" has no restart policy (recommended).`)
      if (!svc.environment) issues.push(`Service "${name}" has no environment section (recommended).`)
    }

    setResult({
      doc,
      issues,
      serviceCount: serviceNames.length,
      networkCount: Object.keys(doc.networks || {}).length,
    })
  }, [text])

  const copySkeleton = useCallback(() => {
    if (!result) return
    const skeleton = buildSkeleton(result.doc)
    copyWithFeedback(skeleton)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This parses and checks your compose file entirely in this tab — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="compose-input">docker-compose.yml</Label>
        <Textarea
          id="compose-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="version: '3.8'\nservices:\n  web:\n    image: nginx"
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <Button onClick={validate} className="min-h-11 w-full sm:w-auto">Validate</Button>

      {result && (
        <>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{result.serviceCount} services</Badge>
            <Badge variant="secondary">{result.networkCount} networks</Badge>
            <Badge variant={result.issues.length ? 'destructive' : 'default'}>
              {result.issues.length ? `${result.issues.length} issue(s)` : 'All good'}
            </Badge>
          </div>

          {result.issues.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Issues</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {result.issues.map((issue, i) => (
                  <p key={i} className="text-sm text-muted-foreground">• {issue}</p>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Services JSON</CardTitle>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copySkeleton}>
                Copy Fix Skeleton
              </Button>
            </CardHeader>
            <CardContent>
              <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs font-mono">
                {JSON.stringify(result.doc.services, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}