'use client'

// Semver Compare — parses two semantic version strings, validates them, and
// reports which is newer and what kind of bump separates them. All parsing
// happens in this tab with plain browser APIs; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ParsedVersion {
  major: number
  minor: number
  patch: number
  prerelease: string[]
}

function parseVersion(raw: string): ParsedVersion | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(trimmed)
  if (!match) return null
  const prerelease = match[4] ? match[4].split('.') : []
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), prerelease }
}

function compareParsed(a: ParsedVersion, b: ParsedVersion): number {
  if (a.major !== b.major) return a.major - b.major
  if (a.minor !== b.minor) return a.minor - b.minor
  if (a.patch !== b.patch) return a.patch - b.patch
  if (a.prerelease.length === 0 && b.prerelease.length === 0) return 0
  if (a.prerelease.length === 0) return 1
  if (b.prerelease.length === 0) return -1
  const len = Math.max(a.prerelease.length, b.prerelease.length)
  for (let i = 0; i < len; i++) {
    const ai = a.prerelease[i]
    const bi = b.prerelease[i]
    if (ai === undefined) return -1
    if (bi === undefined) return 1
    const aNum = /^\d+$/.test(ai)
    const bNum = /^\d+$/.test(bi)
    if (aNum && bNum) {
      const diff = Number(ai) - Number(bi)
      if (diff !== 0) return diff
    } else if (aNum !== bNum) {
      return aNum ? -1 : 1
    } else {
      const diff = ai.localeCompare(bi)
      if (diff !== 0) return diff
    }
  }
  return 0
}

function bumpType(a: ParsedVersion, b: ParsedVersion): string {
  const diff = compareParsed(a, b)
  if (diff === 0) return 'identical'
  const [older, newer] = diff < 0 ? [a, b] : [b, a]
  if (newer.major > older.major) return 'major'
  if (newer.minor > older.minor) return 'minor'
  if (newer.patch > older.patch) return 'patch'
  return 'pre-release'
}

export function SemverCompareTool() {
  const [v1, setV1] = useState('1.2.3')
  const [v2, setV2] = useState('2.0.0')
  const [settings, setSettings] = useToolSettings('semver-compare', { uppercase: false })

  const result = useMemo(() => {
    const a = parseVersion(v1)
    const b = parseVersion(v2)
    if (!a || !b) return null
    const cmp = compareParsed(a, b)
    const bump = bumpType(a, b)
    const relation = cmp === 0 ? 'is equal to' : cmp < 0 ? 'is older than' : 'is newer than'
    const summary = `${v1.trim()} ${relation} ${v2.trim()} (${bump} bump)`
    return settings.uppercase ? summary.toUpperCase() : summary
  }, [v1, v2, settings.uppercase])

  const invalid = useMemo(() => {
    const messages: string[] = []
    if (v1.trim() && !parseVersion(v1)) messages.push('First version is not valid semver.')
    if (v2.trim() && !parseVersion(v2)) messages.push('Second version is not valid semver.')
    return messages
  }, [v1, v2])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter two valid versions first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Enter two valid versions first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('semver-compare.txt'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your versions never leave this device." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="semver-v1">First version</Label>
          <Input
            id="semver-v1"
            value={v1}
            onChange={(e) => setV1(e.target.value)}
            placeholder="1.2.3"
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="semver-v2">Second version</Label>
          <Input
            id="semver-v2"
            value={v2}
            onChange={(e) => setV2(e.target.value)}
            placeholder="2.0.0"
            className="min-h-11 font-mono"
          />
        </div>
      </div>
      {invalid.length > 0 && (
        <div className="rounded-md border border-border bg-background p-3 text-sm text-muted-foreground" role="alert">
          {invalid.map((msg, i) => (
            <p key={i}>{msg}</p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy} disabled={!result}>
          {result ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          Copy result
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload} disabled={!result}>
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
      {result && (
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-sm font-medium">Result</p>
          <p className="mt-1 break-all font-mono text-sm">{result}</p>
        </div>
      )}
    </div>
  )
}