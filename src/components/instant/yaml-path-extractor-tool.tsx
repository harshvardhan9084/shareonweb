'use client'

// YAML Path Extractor — parses YAML entirely in this tab using a small
// hand-rolled parser. Lists every leaf node as a dot-path with its value,
// type, and filters. Nothing ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { filterMode: 'substring' as 'substring' | 'regex' }

type Leaf = { path: string; value: string; type: string; depth: number }

function tokenize(src: string): Array<{ type: 'indent' | 'key' | 'value' | 'eol' | 'comment' | 'text'; text: string; line: number }> {
  const tokens: Array<{ type: 'indent' | 'key' | 'value' | 'eol' | 'comment' | 'text'; text: string; line: number }> = []
  const lines = src.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const indentMatch = line.match(/^( *)/)
    const indent = indentMatch ? indentMatch[1].length : 0
    tokens.push({ type: 'indent', text: ' '.repeat(indent), line: i + 1 })
    const rest = line.slice(indent)
    if (!rest.trim() || rest.trim().startsWith('#')) {
      tokens.push({ type: 'comment', text: rest, line: i + 1 })
      tokens.push({ type: 'eol', text: '\n', line: i + 1 })
      continue
    }
    const colonIdx = rest.search(/:( |$)/)
    if (colonIdx === -1) {
      tokens.push({ type: 'value', text: rest.trim(), line: i + 1 })
    } else {
      const key = rest.slice(0, colonIdx).trim()
      const val = rest.slice(colonIdx + 1).trim()
      tokens.push({ type: 'key', text: key, line: i + 1 })
      if (val) tokens.push({ type: 'value', text: val, line: i + 1 })
    }
    tokens.push({ type: 'eol', text: '\n', line: i + 1 })
  }
  return tokens
}

function parseYaml(src: string): { leaves: Leaf[]; error?: string; maxDepth: number } {
  const tokens = tokenize(src)
  const leaves: Leaf[] = []
  let maxDepth = 0
  let error: string | undefined

  const stack: Array<{ key: string; indent: number; isArray: boolean }> = []
  const arrayCounters: number[] = []

  let i = 0
  while (i < tokens.length) {
    if (tokens[i].type === 'eol' || tokens[i].type === 'comment') {
      i++
      continue
    }
    if (tokens[i].type !== 'indent') {
      error = `Unexpected token at line ${tokens[i].line}`
      break
    }
    const indent = tokens[i].text.length
    i++
    if (i >= tokens.length || tokens[i].type !== 'key') {
      error = `Expected a key at line ${tokens[i]?.line ?? tokens.length}`
      break
    }
    const key = tokens[i].text
    i++

    while (stack.length && stack[stack.length - 1].indent >= indent) {
      if (stack[stack.length - 1].isArray) {
        arrayCounters.pop()
      }
      stack.pop()
    }

    let currentPath = stack.map((s) => s.key).join('.')
    if (currentPath) currentPath += '.'
    currentPath += key

    const depth = stack.length + 1
    maxDepth = Math.max(maxDepth, depth)

    let value = ''
    let type = 'null'
    let hasValue = false

    if (i < tokens.length && tokens[i].type === 'value') {
      value = tokens[i].text
      hasValue = true
      i++
    }

    if (hasValue) {
      if (value === 'null' || value === '~') type = 'null'
      else if (/^[-+]?\d+$/.test(value)) type = 'integer'
      else if (/^[-+]?\d*\.\d+$/.test(value)) type = 'float'
      else if (/^(true|false)$/i.test(value)) type = 'boolean'
      else type = 'string'
      leaves.push({ path: currentPath, value, type, depth })
    } else {
      // Check if this is a block sequence: next non-empty line has more indent and starts with '-'
      let j = i
      while (j < tokens.length && (tokens[j].type === 'eol' || tokens[j].type === 'comment')) j++
      if (j < tokens.length && tokens[j].type === 'indent') {
        const nextIndent = tokens[j].text.length
        let k = j + 1
        if (k < tokens.length && tokens[k].type === 'value' && tokens[k].text.startsWith('-')) {
          // It's an array — we'll handle items as they come.
          // Push a placeholder so children indent correctly.
          stack.push({ key, indent, isArray: true })
          arrayCounters.push(0)
          continue
        }
        if (nextIndent > indent) {
          stack.push({ key, indent, isArray: false })
          continue
        }
      }
      // Empty value
      leaves.push({ path: currentPath, value: '', type: 'null', depth })
    }
  }

  if (error) return { leaves, error, maxDepth }
  return { leaves, maxDepth }
}

export function YamlPathExtractorTool() {
  const [input, setInput] = useState('')
  const [filter, setFilter] = useState('')
  const [settings, set] = useToolSettings('yaml-path-extractor', DEFAULTS)

  const parsed = useMemo(() => {
    if (!input.trim()) return { leaves: [], error: undefined, maxDepth: 0 }
    return parseYaml(input)
  }, [input])

  const filteredLeaves = useMemo(() => {
    if (!parsed.error && !filter.trim()) return parsed.leaves
    if (parsed.error) return []
    try {
      const re = settings.filterMode === 'regex' ? new RegExp(filter) : null
      return parsed.leaves.filter((leaf) => {
        if (!filter.trim()) return true
        if (re) return re.test(leaf.path)
        return leaf.path.toLowerCase().includes(filter.toLowerCase())
      })
    } catch {
      return []
    }
  }, [parsed, filter, settings.filterMode])

  const filterError = useMemo(() => {
    if (settings.filterMode === 'regex' && filter.trim()) {
      try {
        new RegExp(filter)
        return null
      } catch {
        return 'Invalid regex'
      }
    }
    return null
  }, [filter, settings.filterMode])

  const handleClear = useCallback(() => {
    setInput('')
    setFilter('')
    toast.success('Cleared')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="YAML is parsed in this tab with a pure-JS parser. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="yaml-input">Paste YAML</Label>
        <textarea
          id="yaml-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="users:\n  - name: Alice\n    age: 30\n  - name: Bob\n    age: 25"
          className="min-h-40 w-full rounded-md border bg-background p-3 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2 flex-1">
          <Label htmlFor="filter-input">Filter paths</Label>
          <Input
            id="filter-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="substring or regex"
            className="min-h-11 font-mono"
          />
          {filterError && <p className="text-sm text-destructive">{filterError}</p>}
        </div>
        <div className="space-y-2">
          <Label>Filter mode</Label>
          <Select value={settings.filterMode} onValueChange={(v) => set({ filterMode: v as 'substring' | 'regex' })}>
            <SelectTrigger id="filter-mode" className="min-h-11 w-full sm:w-36">
              <SelectValue placeholder="Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="substring">Substring</SelectItem>
              <SelectItem value="regex">Regex</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <TwoStepClear
          question="Clear input and filter?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>

      {parsed.error ? (
        <div className="rounded-md border border-destructive bg-destructive/10 p-4">
          <p className="text-sm font-semibold text-destructive">Malformed YAML</p>
          <p className="mt-1 text-sm text-muted-foreground">{parsed.error}</p>
        </div>
      ) : input.trim() ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
            <span className="rounded-full border bg-background px-3 py-1">{filteredLeaves.length} leaves</span>
            <span className="rounded-full border bg-background px-3 py-1">max depth {parsed.maxDepth}</span>
          </div>
          {filteredLeaves.length === 0 ? (
            <p className="text-sm text-muted-foreground">No leaves match your filter.</p>
          ) : (
            <div className="max-h-96 overflow-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-background">
                  <tr className="border-b text-left">
                    <th className="px-3 py-2 font-medium">Path</th>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2 font-medium">Value</th>
                    <th className="px-3 py-2 font-medium">Copy</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeaves.map((leaf, idx) => (
                    <tr key={idx} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="px-3 py-2 font-mono text-xs">{leaf.path}</td>
                      <td className="px-3 py-2">
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{leaf.type}</span>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs break-all max-w-40">{leaf.value}</td>
                      <td className="px-3 py-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-9"
                          onClick={() => copyWithFeedback(leaf.path)}
                        >
                          Copy
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Paste YAML above to see its leaf paths.</p>
      )}
    </div>
  )
}