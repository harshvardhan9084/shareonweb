'use client'

// CRC32 Calculator — computes the standard CRC-32 checksum (IEEE 802.3) for
// text or files entirely on this device. Uses the browser's FileReader and
// TextEncoder, so no data ever leaves this tab.

import { useCallback, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function Crc32CalcTool() {
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileHash, setFileHash] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [settings, setSettings] = useToolSettings('crc32-calc', {})

  const crc32 = useCallback((data: Uint8Array): string => {
    let crc = 0xFFFFFFFF
    for (let i = 0; i < data.length; i++) {
      crc ^= data[i]
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1))
      }
    }
    return (crc ^ 0xFFFFFFFF).toString(16).padStart(8, '0').toUpperCase()
  }, [])

  const textHash = useMemo(() => {
    if (!text) return ''
    const bytes = new TextEncoder().encode(text)
    return crc32(bytes)
  }, [text, crc32])

  const handleFilePick = useCallback(
    (picked: File | null) => {
      if (!picked) return
      setFile(picked)
      setFileName(picked.name)
      setFileSize(formatBytes(picked.size))
      const reader = new FileReader()
      reader.onload = () => {
        const bytes = new Uint8Array(reader.result as ArrayBuffer)
        setFileHash(crc32(bytes))
        toast.success('Checksum computed for ' + picked.name)
      }
      reader.onerror = () => toast.error('Could not read that file.')
      reader.readAsArrayBuffer(picked)
    },
    [crc32]
  )

  const handleDownload = useCallback(() => {
    const activeHash = file ? fileHash : textHash
    if (!activeHash) {
      toast.error('Nothing to download yet.')
      return
    }
    const content = file
      ? `${fileName}\t${activeHash}\t${fileSize}\n`
      : `CRC32:\t${activeHash}\nText:\t${text}\n`
    const blob = new Blob([content], { type: 'text/plain' })
    const base = file ? safeFilename(fileName.replace(/\.[^.]*$/, '')) : 'crc32'
    downloadBlob(blob, `${base}-crc32.txt`)
    toast.success('Checksum downloaded.')
  }, [file, fileHash, textHash, text, fileName, fileSize])

  const handleCopy = useCallback(() => {
    const activeHash = file ? fileHash : textHash
    if (!activeHash) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(activeHash)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [file, fileHash, textHash])

  const handleClear = useCallback(() => {
    setText('')
    setFile(null)
    setFileHash('')
    setFileName('')
    setFileSize('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [])

  const activeHash = file ? fileHash : textHash
  const activeLabel = file ? fileName : 'text'

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="CRC32 is computed in this tab with plain browser APIs. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="crc32-text">Text input</Label>
        <Textarea
          id="crc32-text"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setFile(null)
            setFileHash('')
            setFileName('')
            setFileSize('')
            if (fileInputRef.current) fileInputRef.current.value = ''
          }}
          placeholder="Type or paste text here…"
          className="min-h-24 resize-y font-mono text-sm"
        />
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">or</span>
        <Button
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-11"
        >
          <FileText className="mr-2 h-4 w-4" />
          Choose a file
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
        />
      </div>

      {file && (
        <div className="rounded-md border border-border bg-background p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">{fileName}</span>
            <span className="shrink-0 text-muted-foreground">{fileSize}</span>
          </div>
        </div>
      )}

      <div className="rounded-md border border-border bg-background p-4">
        <div className="flex items-center justify-between">
          <Label className="text-sm text-muted-foreground">CRC32 checksum</Label>
          <span className="text-xs text-muted-foreground">{activeLabel}</span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 break-all rounded-md bg-muted px-3 py-2 font-mono text-base tracking-wide">
            {activeHash || '—'}
          </code>
        </div>
        {activeHash && (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              onClick={handleCopy}
              variant="outline"
              className="min-h-11 flex-1"
            >
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button onClick={handleDownload} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        )}
      </div>

      {(text || file) && (
        <div className="flex justify-end">
          <TwoStepClear
            onConfirm={handleClear}
            label="Clear"
            confirmLabel="Sure?"
            className="min-h-11"
          />
        </div>
      )}
    </div>
  )
}
