'use client'

// Regex Builder — generates simple regex patterns for email, date, and IP
// addresses from plain-language choices. All logic runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type PatternType = 'email' | 'date' | 'ip'

const PATTERN_INFO: Record<PatternType, { label: string; hint: string }> = {
  email: { label: 'Email address', hint: 'Matches common email formats like name@example.com' },
  date: { label: 'Date (YYYY-MM-DD)', hint: 'Matches dates in ISO 8601 format' },
  ip: { label: 'IP address (IPv4)', hint: 'Matches dotted-quad IPv4 addresses' },
}

export function RegexGeneratorSimpleTool() {
  const [type, setType] = useState<PatternType>('email')
  const [exact, setExact] = useState(true)
  const [caseInsensitive, setCaseInsensitive] = useState(false)

  const [settings, setSettings] = useToolSettings('regex-generator-simple', {
    type: 'email' as PatternType,
    exact: true,
    caseInsensitive: false,
  })

  const pattern = useMemo(() => {
    let core = ''
    if (type === 'email') {
      core = '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'
    } else if (type === 'date') {
      core = '\\d{4}-\\d{2}-\\d{2}'
    } else {
      core = '\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}'
    }
    let flags = ''
    if (caseInsensitive) flags += 'i'
    if (exact) return `^${core}$` + flags
    return core + flags
  }, [type, exact, caseInsensitive])

  const handleTypeChange = useCallback(
    (value: string) => {
      const next = value as PatternType
      setType(next)
      setSettings({ type: next })
    },
    [settings]
  )

  const handleExactChange = useCallback(
    (checked: boolean) => {
      setExact(checked)
      setSettings({ exact: checked })
    },
    [settings]
  )

  const handleCaseChange = useCallback(
    (checked: boolean) => {
      setCaseInsensitive(checked)
      setSettings({ caseInsensitive: checked })
    },
    [settings]
  )

  const handleCopy = useCallback(() => {
    copyWithFeedback(pattern)
  }, [pattern])

  const handleDownload = useCallback(() => {
    const filename = safeFilename(`regex-${type}.txt`)
    downloadBlob(new Blob([pattern], { type: 'text/plain' }), filename)
    toast.success('Regex downloaded.')
  }, [pattern, type])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="pattern-type">Pattern type</Label>
        <Select value={type} onValueChange={handleTypeChange}>
          <SelectTrigger id="pattern-type" className="min-h-11 w-full">
            <SelectValue placeholder="Select pattern type" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PATTERN_INFO).map(([key, info]) => (
              <SelectItem key={key} value={key}>
                {info.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">{PATTERN_INFO[type].hint}</p>
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="exact-match" className="cursor-pointer">
          Exact match
        </Label>
        <Switch id="exact-match" checked={exact} onCheckedChange={handleExactChange} />
      </div>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="case-insensitive" className="cursor-pointer">
          Case insensitive
        </Label>
        <Switch id="case-insensitive" checked={caseInsensitive} onCheckedChange={handleCaseChange} />
      </div>

      <div className="rounded-md border bg-background p-4">
        <Label className="mb-2 block text-sm font-medium">Generated regex</Label>
        <code className="block break-all font-mono text-sm">{pattern}</code>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
    </div>
  )
}
