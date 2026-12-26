'use client'

// Age Calculator — computes exact age in years/months/days plus a live
// countdown to the next birthday. All math happens locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { CalendarClock, Copy, PartyPopper } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function AgeCalcTool() {
  const [birthDate, setBirthDate] = useState('')
  const [settings, setSettings] = useToolSettings('age-calc', { showDays: true })

  const result = useMemo(() => {
    if (!birthDate) return null
    const birth = new Date(birthDate)
    if (isNaN(birth.getTime())) {
      return null
    }
    const now = new Date()
    if (birth > now) {
      return null
    }

    let years = now.getFullYear() - birth.getFullYear()
    let months = now.getMonth() - birth.getMonth()
    let days = now.getDate() - birth.getDate()

    if (days < 0) {
      months--
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0)
      days += prevMonth.getDate()
    }
    if (months < 0) {
      years--
      months += 12
    }

    const totalDays = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24))

    const nextBirthday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate())
    if (nextBirthday < now) {
      nextBirthday.setFullYear(nextBirthday.getFullYear() + 1)
    }
    const msUntil = nextBirthday.getTime() - now.getTime()
    const daysUntil = Math.ceil(msUntil / (1000 * 60 * 60 * 24))
    const hoursUntil = Math.floor((msUntil % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    const minutesUntil = Math.floor((msUntil % (1000 * 60 * 60)) / (1000 * 60))

    const weekday = birth.toLocaleDateString(undefined, { weekday: 'long' })

    return { years, months, days, totalDays, daysUntil, hoursUntil, minutesUntil, weekday, nextBirthday }
  }, [birthDate])

  const summaryText = useCallback(() => {
    if (!result) return ''
    const parts = [`Age: ${result.years}y ${result.months}m ${result.days}d`, `Total days: ${result.totalDays}`]
    if (settings.showDays) {
      parts.push(`Next birthday in ${result.daysUntil}d ${result.hoursUntil}h ${result.minutesUntil}m`)
    }
    return parts.join(' • ')
  }, [result, settings.showDays])

  const handleCopy = useCallback(() => {
    const text = summaryText()
    if (text) copyWithFeedback(text)
  }, [summaryText])

  const handleBirthDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setBirthDate(value)
    if (value) {
      const d = new Date(value)
      if (isNaN(d.getTime())) {
        toast.error('Please enter a valid birth date.')
      } else if (d > new Date()) {
        toast.error('Birth date cannot be in the future.')
      }
    }
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your birth date is processed only in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="birth-date">Birth date</Label>
        <Input
          id="birth-date"
          type="date"
          value={birthDate}
          onChange={handleBirthDateChange}
          className="min-h-11"
          max={new Date().toISOString().split('T')[0]}
        />
      </div>

      {result && (
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 pt-6">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-sm font-medium">Your exact age</h3>
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-3xl font-bold">{result.years}</span>
                <span className="text-sm text-muted-foreground">years</span>
                <span className="text-3xl font-bold">{result.months}</span>
                <span className="text-sm text-muted-foreground">months</span>
                <span className="text-3xl font-bold">{result.days}</span>
                <span className="text-sm text-muted-foreground">days</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{result.totalDays.toLocaleString()} total days</Badge>
                <Badge variant="secondary">Born on a {result.weekday}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 pt-6">
              <div className="flex items-center gap-2">
                <PartyPopper className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-sm font-medium">Next birthday countdown</h3>
              </div>
              <div className="flex flex-wrap items-baseline gap-4">
                <div>
                  <span className="text-3xl font-bold">{result.daysUntil}</span>
                  <span className="ml-1 text-sm text-muted-foreground">days</span>
                </div>
                <div>
                  <span className="text-2xl font-bold">{result.hoursUntil}</span>
                  <span className="ml-1 text-sm text-muted-foreground">hours</span>
                </div>
                <div>
                  <span className="text-2xl font-bold">{result.minutesUntil}</span>
                  <span className="ml-1 text-sm text-muted-foreground">minutes</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {result.nextBirthday.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </CardContent>
          </Card>

          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={handleCopy}>
            <Copy className="mr-2 h-4 w-4" />
            Copy summary
          </Button>
        </div>
      )}
    </div>
  )
}
