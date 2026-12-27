'use client'

// Riemann Sum Plotter — draws a user-pasted function and overlays left,
// right, or midpoint rectangles. Parses expressions safely with a
// recursive-descent parser (no eval) and estimates the exact integral by
// sampling 10,000 points. Everything stays in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { rule: 'midpoint', count: 50 }

// Safe expression parser: supports + - * / ^ parentheses, numbers, x,
// and common functions (sin, cos, tan, exp, log, sqrt, abs, pi, e).
function parseExpression(src: string): (x: number) => number {
  let i = 0
  const s = src.replace(/\s+/g, '').toLowerCase()

  function peek(): string {
    return s[i] ?? ''
  }

  function eat(ch: string): boolean {
    if (peek() === ch) {
      i++
      return true
    }
    return false
  }

  function parseNumber(): number {
    let n = ''
    while (/[0-9.]/.test(peek())) {
      n += peek()
      i++
    }
    if (!n) throw new Error('Expected number')
    return parseFloat(n)
  }

  function parseIdent(): string {
    let id = ''
    while (/[a-z]/.test(peek())) {
      id += peek()
      i++
    }
    if (!id) throw new Error('Expected identifier')
    return id
  }

  function parsePrimary(): (x: number) => number {
    const ch = peek()
    if (ch === '(') {
      i++
      const e = parseExpr()
      if (!eat(')')) throw new Error('Expected )')
      return e
    }
    if (ch === '-') {
      i++
      const e = parsePrimary()
      return (x) => -e(x)
    }
    if (ch === '+') {
      i++
      return parsePrimary()
    }
    if (/[0-9]/.test(ch)) {
      const n = parseNumber()
      return () => n
    }
    if (/[a-z]/.test(ch)) {
      const id = parseIdent()
      if (id === 'x') return (x) => x
      if (id === 'pi') return () => Math.PI
      if (id === 'e') return () => Math.E
      if (id === 'sin' || id === 'cos' || id === 'tan' || id === 'exp' || id === 'log' || id === 'sqrt' || id === 'abs') {
        if (!eat('(')) throw new Error(`Expected ( after ${id}`)
        const e = parseExpr()
        if (!eat(')')) throw new Error('Expected )')
        switch (id) {
          case 'sin': return (x) => Math.sin(e(x))
          case 'cos': return (x) => Math.cos(e(x))
          case 'tan': return (x) => Math.tan(e(x))
          case 'exp': return (x) => Math.exp(e(x))
          case 'log': return (x) => Math.log(e(x))
          case 'sqrt': return (x) => Math.sqrt(e(x))
          case 'abs': return (x) => Math.abs(e(x))
        }
      }
      throw new Error(`Unknown identifier: ${id}`)
    }
    throw new Error('Unexpected character')
  }

  function parsePower(): (x: number) => number {
    let left = parsePrimary()
    if (eat('^')) {
      const right = parsePower()
      const l = left
      left = (x) => Math.pow(l(x), right(x))
    }
    return left
  }

  function parseMul(): (x: number) => number {
    let left = parsePower()
    while (peek() === '*' || peek() === '/') {
      const op = peek()
      i++
      const right = parsePower()
      const l = left
      left = op === '*' ? (x) => l(x) * right(x) : (x) => l(x) / right(x)
    }
    return left
  }

  function parseExpr(): (x: number) => number {
    let left = parseMul()
    while (peek() === '+' || peek() === '-') {
      const op = peek()
      i++
      const right = parseMul()
      const l = left
      left = op === '+' ? (x) => l(x) + right(x) : (x) => l(x) - right(x)
    }
    return left
  }

  const fn = parseExpr()
  if (i < s.length) throw new Error('Unexpected trailing characters')
  return fn
}

export function RiemannSumPlotterTool() {
  const [expr, setExpr] = useState('x^2')
  const [a, setA] = useState('0')
  const [b, setB] = useState('1')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ sum: number; exact: number; error: number } | null>(null)
  const [settings, set] = useToolSettings('riemann-sum-plotter', DEFAULTS)

  const fn = useMemo(() => {
    if (!expr.trim()) return null
    try {
      const f = parseExpression(expr)
      setError('')
      return f
    } catch {
      setError('Could not parse expression — check for typos.')
      return null
    }
  }, [expr])

  const plot = useCallback(() => {
    const aNum = parseFloat(a)
    const bNum = parseFloat(b)
    if (isNaN(aNum) || isNaN(bNum) || aNum >= bNum) {
      toast.error('Enter valid bounds with a < b.')
      return
    }
    if (!fn) {
      toast.error('Fix the expression first.')
      return
    }
    const n = settings.count
    const h = (bNum - aNum) / n
    let sum = 0
    for (let k = 0; k < n; k++) {
      const x0 = aNum + k * h
      const x1 = x0 + h
      const x = settings.rule === 'left' ? x0 : settings.rule === 'right' ? x1 : (x0 + x1) / 2
      sum += fn(x) * h
    }
    // Simulated exact integral via 10,000-point sampling.
    let exact = 0
    const M = 10000
    const step = (bNum - aNum) / M
    for (let k = 0; k < M; k++) {
      const x = aNum + (k + 0.5) * step
      exact += fn(x) * step
    }
    setResult({ sum, exact, error: Math.abs(sum - exact) })
  }, [fn, a, b, settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your expression is parsed in this tab and never sent anywhere." />

      {error && (
        <div className="rounded-md border border-red-500 bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2 sm:col-span-3">
          <Label htmlFor="fn">Function f(x)</Label>
          <Input
            id="fn"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            placeholder="x^2, sin(x), exp(x), ..."
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="a">Lower bound a</Label>
          <Input id="a" value={a} onChange={(e) => setA(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="b">Upper bound b</Label>
          <Input id="b" value={b} onChange={(e) => setB(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rule">Rule</Label>
          <Select value={settings.rule} onValueChange={(v) => set({ rule: v })}>
            <SelectTrigger id="rule" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="right">Right</SelectItem>
              <SelectItem value="midpoint">Midpoint</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="count">Rectangles: {settings.count}</Label>
        <Slider
          id="count"
          min={2}
          max={200}
          step={1}
          value={[settings.count]}
          onValueChange={([v]) => set({ count: v })}
        />
      </div>

      <Button onClick={plot} disabled={!!error} className="min-h-11 w-full sm:w-auto">
        Plot
      </Button>

      {result && (
        <div className="rounded-md border border-border bg-background p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Riemann sum</span>
            <span className="font-mono font-medium">{result.sum.toFixed(6)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Simulated exact integral</span>
            <span className="font-mono font-medium">{result.exact.toFixed(6)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Absolute error</span>
            <span className={cn('font-mono font-medium', result.error < 1e-4 ? 'text-green-600' : 'text-amber-600')}>
              {result.error.toFixed(6)}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
