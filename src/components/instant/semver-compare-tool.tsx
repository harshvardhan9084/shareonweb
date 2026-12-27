'use client'

// Semver Compare — parses two semantic version strings, compares them
// properly (including pre-release tags), and shows which is newer plus the
// bump type. All parsing happens right here in the browser.

import { useMemo } from 'react'
import { ArrowRight, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { left: '', right: '' }

interface ParsedVersion {
  major: number
  minor: number
  patch: number
  pre: string[]
  raw: string
  valid: boolean
}

function parseVersion(input: string): ParsedVersion {
  const trimmed = input.trim()
  const match = trimmed.match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-.]+))?$/)
  if (!match) {
    return { major: 0, minor: 0, patch: 0, pre: [], raw: trimmed, valid: false }
  }
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    pre: match[4] ? match[4].split('.') : [],
    raw: trimmed,
    valid: true,
  }
}

function compareVersions(a: ParsedVersion, b: ParsedVersion): number {
  if (a.major !== b.major) return a.major - b.major
  if (a.minor !== b.minor) return a.minor - b.minor
  if (a.patch !== b.patch) return a.patch - b.patch
  if (a.pre.length === 0 && b.pre.length === 0) return 0
  if (a.pre.length === 0) return 1
  if (b.pre.length === 0) return -1
  const len = Math.min(a.pre.length, b.pre.length)
  for (let i = 0; i < len; i++) {
    const pa = a.pre[i]
    const pb = b.pre[i]
    const na = /^\d+$/.test(pa)
    const nb = /^\d+$/.test(pb)
    if (na && nb) {
      const diff = parseInt(pa, 10) - parseInt(pb, 10)
      if (diff !== 0) return diff
    } else if (na) {
      return 1
    } else if (nb) {
      return -1
    } else {
      const diff = pa.localeCompare(pb)
      if (diff !== 0) return diff
    }
  }
  return a.pre.length - b.pre.length
}

function getBumpType(a: ParsedVersion, b: ParsedVersion): string {
  if (!a.valid || !b.valid) return ''
  const cmp = compareVersions(a, b)
  if (cmp === 0) return 'identical'
  const higher = cmp > 0 ? a : b
  const lower = cmp > 0 ? b : a
  if (higher.major !== lower.major) return 'major'
  if (higher.minor !== lower.minor) return 'minor'
  if (higher.patch !== lower.patch) return 'patch'
  return 'pre-release'
}

export function SemverCompareTool() {
  const [settings, set] = useToolSettings('semver-compare', DEFAULTS)

  const leftVersion = useMemo(() => parseVersion(settings.left), [settings.left])
  const rightVersion = useMemo(() => parseVersion(settings.right), [settings.right])

  const result = useMemo(() => {
    if (!leftVersion.valid && !rightVersion.valid) return null
    if (!leftVersion.valid) return { type: 'invalid-left' as const }
    if (!rightVersion.valid) return { type: 'invalid-right' as const }
    const cmp = compareVersions(leftVersion, rightVersion)
    if (cmp === 0) return { type: 'equal' as const, bump: 'identical' }
    const newer = cmp > 0 ? leftVersion : rightVersion
    return { type: 'newer' as const, newer, bump: getBumpType(leftVersion, rightVersion) }
  }, [leftVersion, rightVersion])

  const handleCopy = async () => {
    if (!result) {
      toast.error('Enter two valid versions first.')
      return
    }
    const text =
      result.type === 'equal'
        ? `${leftVersion.raw} is equal to ${rightVersion.raw}`
        : result.type === 'newer'
          ? `${result.newer.raw} is newer (${result.bump} bump)`
          : 'Invalid version format'
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Copied to clipboard')
  }

  const versionPart = (v: ParsedVersion, label: string) => (
    <div className="rounded-lg border border-border bg-background p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <Badge variant={v.valid ? 'secondary' : 'destructive'}>
          {v.valid ? 'valid' : 'invalid'}
        </Badge>
      </div>
      <div className="font-mono text-lg font-semibold">{v.raw || '—'}</div>
      {v.valid && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            ['major', v.major],
            ['minor', v.minor],
            ['patch', v.patch],
          ].map(([name, val]) => (
            <div key={name} className="rounded-md bg-muted p-2">
              <div className="text-xs text-muted-foreground">{name}</div>
              <div className="text-sm font-semibold">{val}</div>
            </div>
          ))}
        </div>
      )}
      {v.valid && v.pre.length > 0 && (
        <div className="mt-2 text-xs text-muted-foreground">
          pre-release: <span className="font-mono">{v.pre.join('.')}</span>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your versions are compared right here in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-2">
          <Label htmlFor="semver-left">Version A</Label>
          <Input
            id="semver-left"
            value={settings.left}
            onChange={(e) => set({ left: e.target.value })}
            placeholder="1.2.3"
            className="min-h-11 font-mono"
          />
        </div>

        <div className="flex items-end justify-center pb-2">
          <ArrowRight className="hidden h-5 w-5 text-muted-foreground md:block" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="semver-right">Version B</Label>
          <Input
            id="semver-right"
            value={settings.right}
            onChange={(e) => set({ right: e.target.value })}
            placeholder="2.0.0"
            className="min-h-11 font-mono"
          />
        </div>
      </div>

      {result && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {result.type === 'equal' && (
              <Badge className="bg-muted text-muted-foreground">Equal versions</Badge>
            )}
            {result.type === 'newer' && (
              <>
                <Badge className="bg-primary text-primary-foreground">
                  {result.newer.raw} is newer
                </Badge>
                <Badge variant="outline" className="capitalize">
                  {result.bump} bump
                </Badge>
              </>
            )}
            {result.type === 'invalid-left' && (
              <Badge variant="destructive">Version A is invalid</Badge>
            )}
            {result.type === 'invalid-right' && (
              <Badge variant="destructive">Version B is invalid</Badge>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={handleCopy}
          >
            <Copy className="mr-2 h-4 w-4" />
            Copy result
          </Button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {versionPart(leftVersion, 'Version A')}
        {versionPart(rightVersion, 'Version B')}
      </div>
    </div>
  )
}
