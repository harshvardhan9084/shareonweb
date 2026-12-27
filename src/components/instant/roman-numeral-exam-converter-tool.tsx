'use client'

// Roman Numeral Helper — converts between Arabic and Roman numerals with a
// practice mode. All logic runs on-device; nothing leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'convert' }

function toRoman(num: number): string {
  if (num < 1 || num > 4999) return ''
  const table: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ]
  let result = ''
  for (const [value, symbol] of table) {
    while (num >= value) {
      result += symbol
      num -= value
    }
  }
  return result
}

function fromRoman(roman: string): number {
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
  const upper = roman.trim().toUpperCase()
  let total = 0
  for (let i = 0; i < upper.length; i++) {
    const current = map[upper[i]]
    const next = map[upper[i + 1]]
    if (!current) return -1
    if (next && current < next) {
      total -= current
    } else {
      total += current
    }
  }
  return total >= 1 && total <= 4999 ? total : -1
}

export function RomanNumeralExamConverterTool() {
  const [settings, set] = useToolSettings('roman-numeral-exam-converter', DEFAULTS)
  const [convertInput, setConvertInput] = useState('')
  const [convertResult, setConvertResult] = useState('')
  const [practiceQuestion, setPracticeQuestion] = useState('')
  const [practiceAnswer, setPracticeAnswer] = useState('')
  const [practiceResult, setPracticeResult] = useState('')
  const [score, setScore] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [wrongCount, setWrongCount] = useState(0)

  const generateQuestion = useCallback(() => {
    if (Math.random() < 0.5) {
      const num = Math.floor(Math.random() * 4999) + 1
      setPracticeQuestion(String(num))
    } else {
      const num = Math.floor(Math.random() * 4999) + 1
      setPracticeQuestion(toRoman(num))
    }
    setPracticeAnswer('')
    setPracticeResult('')
    setWrongCount(0)
  }, [])

  const checkAnswer = useCallback(() => {
    if (!practiceQuestion || !practiceAnswer.trim()) {
      toast.error('Type your answer first.')
      return
    }
    const isRoman = /^[IVXLCDM]+$/.test(practiceQuestion)
    const userAnswer = practiceAnswer.trim()
    let correct = false
    let correctAnswer = ''
    if (isRoman) {
      const num = fromRoman(practiceQuestion)
      correctAnswer = String(num)
      correct = userAnswer === String(num)
    } else {
      const num = parseInt(practiceQuestion, 10)
      correctAnswer = toRoman(num)
      correct = userAnswer.toUpperCase() === correctAnswer
    }
    setAttempts((a) => a + 1)
    if (correct) {
      setScore((s) => s + 1)
      setPracticeResult('Correct!')
      toast.success('Correct!')
      setTimeout(generateQuestion, 800)
    } else {
      const newWrong = wrongCount + 1
      setWrongCount(newWrong)
      if (newWrong >= 3) {
        setPracticeResult(`Correct answer: ${correctAnswer}`)
        toast.error(`Correct answer: ${correctAnswer}`)
        setTimeout(generateQuestion, 1200)
      } else {
        setPracticeResult('Wrong, try again.')
        toast.error('Wrong, try again.')
      }
    }
  }, [practiceQuestion, practiceAnswer, wrongCount, generateQuestion])

  const runConvert = useCallback(() => {
    const input = convertInput.trim()
    if (!input) {
      toast.error('Enter a number or Roman numeral.')
      return
    }
    if (/^[0-9]+$/.test(input)) {
      const num = parseInt(input, 10)
      if (num < 1 || num > 4999) {
        toast.error('Number must be between 1 and 4999.')
        setConvertResult('')
        return
      }
      const roman = toRoman(num)
      setConvertResult(roman)
    } else if (/^[IVXLCDM]+$/.test(input.toUpperCase())) {
      const num = fromRoman(input)
      if (num === -1) {
        toast.error('Invalid Roman numeral.')
        setConvertResult('')
        return
      }
      setConvertResult(String(num))
    } else {
      toast.error('Invalid input. Use digits or Roman numerals.')
      setConvertResult('')
    }
  }, [convertInput])

  const startPractice = useCallback(() => {
    setScore(0)
    setAttempts(0)
    generateQuestion()
  }, [generateQuestion])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="mode-select">Mode</Label>
        <Select
          value={settings.mode}
          onValueChange={(v) => set({ mode: v })}
        >
          <SelectTrigger id="mode-select" className="w-full sm:w-64">
            <span>{settings.mode === 'convert' ? 'Convert' : 'Practice'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="convert">Convert</SelectItem>
            <SelectItem value="practice">Practice</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.mode === 'convert' && (
        <Card>
          <CardHeader>
            <CardTitle>Convert</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="convert-input">Arabic number or Roman numeral</Label>
              <Input
                id="convert-input"
                value={convertInput}
                onChange={(e) => setConvertInput(e.target.value)}
                placeholder="e.g. 42 or XLII"
                className="min-h-11"
              />
            </div>
            <Button onClick={runConvert} className="min-h-11 w-full sm:w-auto">
              Convert
            </Button>
            {convertResult && (
              <div className="flex items-center gap-2">
                <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
                  {convertResult}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(convertResult)}
                >
                  Copy
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {settings.mode === 'practice' && (
        <Card>
          <CardHeader>
            <CardTitle>Practice</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!practiceQuestion ? (
              <Button onClick={startPractice} className="min-h-11 w-full sm:w-auto">
                Start Practice
              </Button>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div className="text-2xl font-bold">{practiceQuestion}</div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">Score: {score}</Badge>
                    <Badge variant="outline">Attempts: {attempts}</Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="practice-answer">Your answer</Label>
                  <Input
                    id="practice-answer"
                    value={practiceAnswer}
                    onChange={(e) => setPracticeAnswer(e.target.value)}
                    placeholder="Type your conversion"
                    className="min-h-11"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') checkAnswer()
                    }}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={checkAnswer} className="min-h-11 flex-1 sm:flex-none">
                    Check
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-11 flex-1 sm:flex-none"
                    onClick={generateQuestion}
                  >
                    Skip
                  </Button>
                </div>
                {practiceResult && (
                  <p className="text-sm text-muted-foreground">{practiceResult}</p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
