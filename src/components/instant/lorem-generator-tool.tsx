'use client'

// Lorem Ipsum Generator — creates classic placeholder text (paragraphs, words,
// or lists) entirely on this device. No text is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'eu', 'fugiat', 'nulla', 'pariatur', 'excepteur',
  'sint', 'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui',
  'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum'
]

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function wordCount(n: number): string {
  const words = []
  for (let i = 0; i < n; i++) {
    words.push(LOREM_WORDS[i % LOREM_WORDS.length])
  }
  let text = words.join(' ')
  text = capitalize(text)
  return text + '.'
}

function paragraphCount(n: number): string {
  const paras = []
  for (let i = 0; i < n; i++) {
    const count = 20 + ((i * 7) % 30)
    paras.push(wordCount(count))
  }
  return paras.join('\n\n')
}

function listCount(n: number): string {
  const items = []
  for (let i = 0; i < n; i++) {
    const count = 3 + ((i * 5) % 8)
    items.push('• ' + wordCount(count))
  }
  return items.join('\n')
}

export function LoremGeneratorTool() {
  const [settings, setSettings] = useToolSettings('lorem-generator', {
    type: 'paragraphs',
    count: 3,
  })

  const [type, setType] = useState(settings.type)
  const [count, setCount] = useState(settings.count)
  const [copied, setCopied] = useState(false)

  const result = useMemo(() => {
    if (!Number.isInteger(count) || count < 1 || count > 100) {
      return ''
    }
    if (type === 'paragraphs') return paragraphCount(count)
    if (type === 'words') return wordCount(count)
    return listCount(count)
  }, [type, count])

  const handleTypeChange = useCallback((value: string) => {
    setType(value)
    settings.type = value
  }, [settings])

  const handleCountChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10)
    if (Number.isNaN(val) || val < 1) {
      setCount(1)
      settings.count = 1
    } else if (val > 100) {
      setCount(100)
      settings.count = 100
    } else {
      setCount(val)
      settings.count = val
    }
  }, [settings])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid count between 1 and 100.')
      return
    }
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet. Enter a valid count.')
      return
    }
    const filename = safeFilename('lorem-ipsum.txt')
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="type">Type</Label>
          <Select value={type} onValueChange={handleTypeChange}>
            <SelectTrigger id="type" className="min-h-11 w-full">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="paragraphs">Paragraphs</SelectItem>
              <SelectItem value="words">Words</SelectItem>
              <SelectItem value="list">List</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="count">Count</Label>
          <Input
            id="count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={handleCountChange}
            className="min-h-11"
          />
        </div>
      </div>
      {result ? (
        <div className="space-y-3">
          <div className="max-h-64 overflow-y-auto rounded-md border bg-background p-3">
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{result}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11">
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter a count between 1 and 100 to generate placeholder text.</p>
      )}
    </div>
  )
}