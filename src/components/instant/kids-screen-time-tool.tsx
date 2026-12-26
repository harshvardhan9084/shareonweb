'use client'

// Screen Time Planner — track each child's daily screen allowance on this device.
// All usage data is stored locally in the browser; nothing is ever sent anywhere.

import { useCallback, useState } from 'react'
import { Baby, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Child {
  id: string
  name: string
  allowance: number
  used: number
  activeSince: number | null
}

interface Settings {
  children: Child[]
}

const DEFAULT_SETTINGS: Settings = { children: [] }

function elapsedMinutes(child: Child): number {
  if (!child.activeSince) return child.used
  return child.used + (Date.now() - child.activeSince) / 60000
}

function remainingMinutes(child: Child, nowUsed: number): number {
  return Math.max(0, Math.round(child.allowance - nowUsed))
}

export function KidsScreenTimeTool() {
  const [settings, setSettings] = useToolSettings<Settings>('kids-screen-time-settings-v1', DEFAULT_SETTINGS)
  const [name, setName] = useState('')
  const [allowance, setAllowance] = useState('90')
  const [now, setNow] = useState(Date.now())

  const tick = useCallback(() => setNow(Date.now()), [])

  const addChild = useCallback(() => {
    const trimmed = name.trim()
    const mins = parseInt(allowance, 10)
    if (!trimmed) {
      toast.error('Enter a name for the child.')
      return
    }
    if (trimmed.length > 30) {
      toast.error('Name must be 30 characters or fewer.')
      return
    }
    if (!mins || mins <= 0 || mins > 1440) {
      toast.error('Allowance must be between 1 and 1440 minutes.')
      return
    }
    const child: Child = {
      id: crypto.randomUUID(),
      name: trimmed,
      allowance: mins,
      used: 0,
      activeSince: null,
    }
    setSettings({ children: [...settings.children, child] })
    setName('')
    setAllowance('90')
    toast.success(`${trimmed} added.`)
  }, [name, allowance, settings.children, setSettings])

  const toggleSession = useCallback(
    (id: string) => {
      setSettings({
        children: settings.children.map((c) => {
          if (c.id !== id) return c
          if (c.activeSince) {
            const used = c.used + (Date.now() - c.activeSince) / 60000
            return { ...c, used, activeSince: null }
          }
          return { ...c, activeSince: Date.now() }
        }),
      })
      tick()
    },
    [settings.children, setSettings, tick]
  )

  const removeChild = useCallback(
    (id: string) => {
      const child = settings.children.find((c) => c.id === id)
      setSettings({ children: settings.children.filter((c) => c.id !== id) })
      if (child) toast.success(`${child.name} removed.`)
    },
    [settings.children, setSettings]
  )

  const updateAllowance = useCallback(
    (id: string, mins: number) => {
      if (!mins || mins <= 0 || mins > 1440) {
        toast.error('Allowance must be between 1 and 1440 minutes.')
        return
      }
      setSettings({
        children: settings.children.map((c) => (c.id === id ? { ...c, allowance: mins } : c)),
      })
    },
    [settings.children, setSettings]
  )

  const resetChild = useCallback(
    (id: string) => {
      setSettings({
        children: settings.children.map((c) => (c.id === id ? { ...c, used: 0, activeSince: null } : c)),
      })
      tick()
    },
    [settings.children, setSettings, tick]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Baby className="h-5 w-5" aria-hidden="true" />
            Add a child
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="child-name">Child&apos;s name</Label>
            <Input
              id="child-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Maya"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="child-allowance">Daily allowance (minutes)</Label>
            <Input
              id="child-allowance"
              type="number"
              min={1}
              max={1440}
              value={allowance}
              onChange={(e) => setAllowance(e.target.value)}
              className="min-h-11"
            />
          </div>
          <Button onClick={addChild} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add child
          </Button>
        </CardContent>
      </Card>

      {settings.children.length === 0 ? (
        <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
          No children yet. Add one above to start tracking screen time.
        </p>
      ) : (
        settings.children.map((child) => {
          const used = elapsedMinutes(child)
          const remaining = remainingMinutes(child, used)
          const pct = Math.min(100, (used / child.allowance) * 100)
          const isActive = child.activeSince !== null
          return (
            <Card key={child.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{child.name}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={remaining === 0 ? 'destructive' : 'secondary'}>
                      {remaining} min left
                    </Badge>
                    {isActive && <Badge variant="outline">In session</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Progress value={pct} className="h-2" aria-label={`${Math.round(pct)}% of allowance used`} />
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
                  <span>
                    {Math.round(used)} min used of {child.allowance} min
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`allowance-${child.id}`} className="sr-only">
                        Daily allowance for {child.name}
                      </Label>
                      <Input
                        id={`allowance-${child.id}`}
                        type="number"
                        min={1}
                        max={1440}
                        value={child.allowance}
                        onChange={(e) => updateAllowance(child.id, parseInt(e.target.value, 10))}
                        className="h-11 w-24"
                      />
                    </div>
                    <Button
                      variant="outline"
                      className="min-h-11"
                      onClick={() => toggleSession(child.id)}
                    >
                      {isActive ? (
                        <>
                          <Pause className="mr-2 h-4 w-4" aria-hidden="true" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Play className="mr-2 h-4 w-4" aria-hidden="true" />
                          Start
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      className="min-h-11"
                      onClick={() => resetChild(child.id)}
                      aria-label={`Reset ${child.name}'s usage`}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-11"
                      onClick={() => removeChild(child.id)}
                      aria-label={`Remove ${child.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })
      )}
    </div>
  )
}
