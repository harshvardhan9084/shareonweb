'use client'

// Projector Throw — calculates throw distance or screen size from a projector's
// throw ratio. All math happens locally in the browser; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ProjectorThrowTool() {
  const [settings, setSettings] = useToolSettings('projector-throw', {
    mode: 'distance',
    ratio: '1.5',
    screen: '100',
    distance: '150',
  })

  const [mode, setMode] = useState<string>(settings.mode)
  const [ratio, setRatio] = useState<string>(settings.ratio)
  const [screen, setScreen] = useState<string>(settings.screen)
  const [distance, setDistance] = useState<string>(settings.distance)
  const [result, setResult] = useState<string>('')
  const [copied, setCopied] = useState(false)

  const calculate = useCallback(() => {
    const r = parseFloat(ratio)
    if (isNaN(r) || r <= 0) {
      toast.error('Enter a valid throw ratio greater than zero.')
      return
    }

    if (mode === 'distance') {
      const s = parseFloat(screen)
      if (isNaN(s) || s <= 0) {
        toast.error('Enter a valid screen size greater than zero.')
        return
      }
      const d = r * s
      const out = `${d.toFixed(1)} inches (${(d / 12).toFixed(1)} ft)`
      setResult(out)
    } else {
      const d = parseFloat(distance)
      if (isNaN(d) || d <= 0) {
        toast.error('Enter a valid distance greater than zero.')
        return
      }
      const s = d / r
      const out = `${s.toFixed(1)} inches (${(s / 12).toFixed(1)} ft)`
      setResult(out)
    }
  }, [mode, ratio, screen, distance])

  const handleCopy = useCallback(() => {
    if (result) {
      copyWithFeedback(result)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="mode">What do you want to calculate?</Label>
        <Select value={mode} onValueChange={(v) => { setMode(v); setResult('') }}>
          <SelectTrigger id="mode" className="min-h-11">
            <SelectValue placeholder="Select calculation mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="distance">Throw distance from screen size</SelectItem>
            <SelectItem value="screen">Screen size from distance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ratio">Throw ratio (e.g. 1.5)</Label>
        <Input
          id="ratio"
          type="number"
          min="0.1"
          step="0.1"
          value={ratio}
          onChange={(e) => { setRatio(e.target.value); setResult('') }}
          placeholder="1.5"
          className="min-h-11"
        />
      </div>

      {mode === 'distance' ? (
        <div className="space-y-2">
          <Label htmlFor="screen">Screen size (inches, diagonal)</Label>
          <Input
            id="screen"
            type="number"
            min="1"
            step="1"
            value={screen}
            onChange={(e) => { setScreen(e.target.value); setResult('') }}
            placeholder="100"
            className="min-h-11"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="distance">Throw distance (inches)</Label>
          <Input
            id="distance"
            type="number"
            min="1"
            step="1"
            value={distance}
            onChange={(e) => { setDistance(e.target.value); setResult('') }}
            placeholder="150"
            className="min-h-11"
          />
        </div>
      )}

      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {result}
          </code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      )}
    </div>
  )
}
