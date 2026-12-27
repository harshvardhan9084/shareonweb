'use client'

// ASCII Table — look up any character's decimal, hex, octal, and binary codes.
// Everything runs in this tab with plain browser APIs; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { groupBinary: true }

type Row = {
  char: string
  decimal: number
  hex: string
  octal: string
  binary: string
}

function formatBinary(n: number, group: boolean): string {
  const bin = n.toString(2).padStart(8, '0')
  return group ? bin.replace(/(.{4})/g, '$1 ').trim() : bin
}

export function AsciiTableTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('ascii-table', DEFAULTS)

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    for (const ch of text) {
      const code = ch.codePointAt(0) ?? 0
      out.push({
        char: ch,
        decimal: code,
        hex: code.toString(16).toUpperCase().padStart(2, '0'),
        octal: code.toString(8).padStart(3, '0'),
        binary: formatBinary(code, settings.groupBinary),
      })
    }
    return out
  }, [text, settings.groupBinary])

  const csv = useMemo(() => {
    const header = 'Character,Decimal,Hex,Octal,Binary'
    const lines = rows.map((r) => `${r.char},${r.decimal},${r.hex},${r.octal},${r.binary.replace(/ /g, '')}`)
    return [header, ...lines].join('\n')
  }, [rows])

  const handleDownload = useCallback(() => {
    if (!rows.length) {
      toast.error('Type a character first.')
      return
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'ascii-table.csv')
  }, [rows.length, csv])

  const handleCopyRow = useCallback((row: Row) => {
    copyWithFeedback(`${row.char}\t${row.decimal}\t${row.hex}\t${row.octal}\t${row.binary}`)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No characters leave your device." />
      <div className="space-y-2">
        <Label htmlFor="ascii-input">Character or string</Label>
        <Input
          id="ascii-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Hello! 42"
          className="min-h-11"
        />
      </div>
      <div className="flex items-center gap-2">
        <input
          id="group-binary"
          type="checkbox"
          checked={settings.groupBinary}
          onChange={(e) => set({ groupBinary: e.target.checked })}
          className="h-4 w-4"
        />
        <Label htmlFor="group-binary" className="text-sm font-normal">Group binary digits in nibbles</Label>
      </div>
      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="max-h-80 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b text-left text-muted-foreground">
                  <th className="p-2 font-medium">Char</th>
                  <th className="p-2 font-medium">Decimal</th>
                  <th className="p-2 font-medium">Hex</th>
                  <th className="p-2 font-medium">Octal</th>
                  <th className="p-2 font-medium">Binary</th>
                  <th className="p-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="p-2 font-mono">{row.char}</td>
                    <td className="p-2 font-mono">{row.decimal}</td>
                    <td className="p-2 font-mono">{row.hex}</td>
                    <td className="p-2 font-mono">{row.octal}</td>
                    <td className="p-2 font-mono">{row.binary}</td>
                    <td className="p-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => handleCopyRow(row)}
                      >
                        Copy
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(csv)}>
              Copy all as CSV
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
