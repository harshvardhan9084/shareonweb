'use client'

// UUID Batch Generator — generates UUIDs (v4/v7) or NanoIDs in bulk.
// All randomness comes from the browser's crypto.getRandomValues, so
// everything stays on this device.

import { useCallback, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'
const HEX_CHARS = '0123456789abcdef'
const HEX_DASHES = [8, 13, 18, 23]

function hexByte(b: number): string {
  return HEX_CHARS[b >> 4] + HEX_CHARS[b & 15]
}

function uuidV4(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  let out = ''
  for (let i = 0; i < 16; i++) {
    if (HEX_DASHES.includes(i)) out += '-'
    out += hexByte(bytes[i]!)
  }
  return out
}

function uuidV7(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  const now = Date.now()
  bytes[0] = (now >> 24) & 0xff
  bytes[1] = (now >> 16) & 0xff
  bytes[2] = (now >> 8) & 0xff
  bytes[3] = now & 0xff
  bytes[4] = (bytes[4]! & 0x0f) | 0x70
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  let out = ''
  for (let i = 0; i < 16; i++) {
    if (HEX_DASHES.includes(i)) out += '-'
    out += hexByte(bytes[i]!)
  }
  return out
}

function nanoId(length: number, alphabet: string): string {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i]! % alphabet.length]
  }
  return out
}

export function UuidBatchTool() {
  const [type, setType] = useState('uuid4')
  const [count, setCount] = useState(10)
  const [length, setLength] = useState(21)
  const [alphabet, setAlphabet] = useState(DEFAULT_CHARS)
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('uuid-batch', { type: 'uuid4', count: 10, length: 21, alphabet: DEFAULT_CHARS })

  const generate = useCallback(() => {
    if (Number.isNaN(count) || count < 1 || count > 1000) {
      toast.error('Count must be between 1 and 1000.')
      return
    }
    if (type === 'nanoid') {
      if (Number.isNaN(length) || length < 1 || length > 256) {
        toast.error('NanoID length must be between 1 and 256.')
        return
      }
      if (!alphabet || alphabet.length < 2) {
        toast.error('Character set needs at least 2 characters.')
        return
      }
    }
    const ids: string[] = []
    for (let i = 0; i < count; i++) {
      ids.push(type === 'nanoid' ? nanoId(length, alphabet) : type === 'uuid7' ? uuidV7() : uuidV4())
    }
    setResult(ids.join('\n'))
    toast.success(`Generated ${count} ${type.toUpperCase()}s.`)
  }, [type, count, length, alphabet])

  const download = useCallback(() => {
    if (!result) {
      toast.error('Generate something first.')
      return
    }
    const ext = type === 'nanoid' ? 'nanoid' : type
    downloadBlob(new Blob([result], { type: 'text/plain' }), safeFilename(`uuids-${ext}.txt`))
  }, [result, type])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All identifiers are generated in this tab using your browser's crypto. Nothing leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="id-type">Type</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger id="id-type" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="uuid4">UUID v4</SelectItem>
            <SelectItem value="uuid7">UUID v7</SelectItem>
            <SelectItem value="nanoid">NanoID</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="count">Count ({count})</Label>
          <Input
            id="count"
            type="number"
            min={1}
            max={1000}
            value={count}
            onChange={(e) => setCount(parseInt(e.target.value, 10) || 0)}
            className="min-h-11"
          />
        </div>
        {type === 'nanoid' && (
          <div className="space-y-2">
            <Label htmlFor="length">Length ({length})</Label>
            <Input
              id="length"
              type="number"
              min={1}
              max={256}
              value={length}
              onChange={(e) => setLength(parseInt(e.target.value, 10) || 0)}
              className="min-h-11"
            />
          </div>
        )}
      </div>
      {type === 'nanoid' && (
        <div className="space-y-2">
          <Label htmlFor="alphabet">Character set</Label>
          <Input
            id="alphabet"
            value={alphabet}
            onChange={(e) => setAlphabet(e.target.value)}
            className="min-h-11 font-mono"
          />
          <p className="text-xs text-muted-foreground">Use any characters you like — letters, digits, symbols.</p>
        </div>
      )}
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">
        <RefreshCw className="mr-2 h-4 w-4" />
        Generate
      </Button>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="output">Result</Label>
          <Textarea
            id="output"
            readOnly
            value={result}
            className="min-h-44 font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy all
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}