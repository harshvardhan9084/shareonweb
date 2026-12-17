'use client'

// File Type Identifier — what is this file, really? Drops any file, reads a
// small window of its bytes, and names the format from its signature: the
// magic bytes at the head, the ZIP central-directory window at the tail for
// container sub-identification (DOCX, XLSX, EPUB, JAR, APK are all ZIPs
// wearing different names), and an all-text heuristic for documents that
// have no signature at all.
//
// Honesty doctrine: a signature check is a read, not a parse. The tool says
// what the bytes identify, compares that against the filename's own
// extension, and states the verdict — agreement, mismatch, or a file with no
// extension at all. Sub-identification inside ZIP containers is a heuristic
// window read and the page says so; a renamed file fools an extension
// checker, not this one.
//
// Hydration doctrine: the SSR render is the idle drop panel; nothing reads
// until a file arrives.

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropZone, PrivacyStrip, copyWithFeedback, formatBytes } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

type Hit = {
  name: string
  detail?: string
  mime?: string
}

const HEX_HEAD_BYTES = 64
const READ_HEAD = 65536
const READ_TAIL = 65536

function bytesOf(buf: ArrayBuffer): Uint8Array {
  return new Uint8Array(buf)
}

function ascii(buf: Uint8Array, start: number, len: number): string {
  let out = ''
  for (let i = start; i < Math.min(start + len, buf.length); i++) {
    const b = buf[i]
    out += b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.'
  }
  return out
}

function has(buf: Uint8Array | null, needle: string, from = 0): boolean {
  if (!buf || needle.length === 0) return false
  const n = new TextEncoder().encode(needle)
  outer: for (let i = from; i <= buf.length - n.length; i++) {
    for (let j = 0; j < n.length; j++) {
      if (buf[i + j] !== n[j]) continue outer
    }
    return true
  }
  return false
}

function fourCC(buf: Uint8Array, offset: number): string {
  return ascii(buf, offset, 4)
}

/** The signature table. Order matters: the most specific container checks
 *  run first, and the ZIP family reads the tail window before it answers. */
function identify(head: Uint8Array, tail: Uint8Array | null, size: number): Hit[] {
  const hits: Hit[] = []
  const asciiHead = ascii(head, 0, Math.min(head.length, 4096))
  const textWindow = (buf: Uint8Array | null) => (buf ? ascii(buf, 0, buf.length) : '')

  // ZIP family: PK\x03\x04 local header (or the empty/spanned markers).
  if (head[0] === 0x50 && head[1] === 0x4b && (head[2] === 0x03 || head[2] === 0x05 || head[2] === 0x07)) {
    const window = textWindow(head) + textWindow(tail)
    if (has(head, '[Content_Types].xml') || has(tail, '[Content_Types].xml')) {
      if (has(head, 'word/') || has(tail, 'word/')) hits.push({ name: 'Word document (DOCX)', detail: 'ZIP container with a word/ part', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
      else if (has(head, 'xl/') || has(tail, 'xl/')) hits.push({ name: 'Excel workbook (XLSX)', detail: 'ZIP container with an xl/ part', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      else if (has(head, 'ppt/') || has(tail, 'ppt/')) hits.push({ name: 'PowerPoint presentation (PPTX)', detail: 'ZIP container with a ppt/ part', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })
      else hits.push({ name: 'Office Open XML (OOXML)', detail: 'ZIP container with [Content_Types].xml; the exact app part was not in the window', mime: 'application/zip' })
    } else if (has(head, 'mimetype') && (has(head, 'application/epub+zip') || has(tail, 'application/epub+zip'))) {
      hits.push({ name: 'EPUB e-book', detail: 'ZIP container whose mimetype entry says epub', mime: 'application/epub+zip' })
    } else if (has(head, 'META-INF/MANIFEST.MF') || has(tail, 'META-INF/MANIFEST.MF')) {
      hits.push({ name: 'Java archive (JAR)', detail: 'ZIP container with a JAR manifest', mime: 'application/java-archive' })
    } else if (has(head, 'AndroidManifest.xml') || has(head, 'classes.dex') || has(tail, 'AndroidManifest.xml')) {
      hits.push({ name: 'Android package (APK)', detail: 'ZIP container with an Android manifest', mime: 'application/vnd.android.package-archive' })
    } else if (has(head, 'mimetype') && has(head, 'application/vnd.oasis.opendocument')) {
      hits.push({ name: 'OpenDocument (ODF)', detail: 'ZIP container whose mimetype entry names an OpenDocument type', mime: 'application/zip' })
    } else {
      hits.push({ name: 'ZIP archive', detail: 'the local file header at byte 0; no known container part in the read window', mime: 'application/zip' })
    }
  }

  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) hits.push({ name: 'JPEG image', mime: 'image/jpeg' })
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) hits.push({ name: 'PNG image', mime: 'image/png' })
  if (asciiHead.startsWith('GIF87a')) hits.push({ name: 'GIF image (87a)', mime: 'image/gif' })
  if (asciiHead.startsWith('GIF89a')) hits.push({ name: 'GIF image (89a)', mime: 'image/gif' })
  if (fourCC(head, 0) === 'RIFF' && fourCC(head, 8) === 'WEBP') hits.push({ name: 'WebP image', detail: `RIFF container, WEBP form`, mime: 'image/webp' })
  if (fourCC(head, 0) === 'RIFF' && fourCC(head, 8) === 'WAVE') hits.push({ name: 'WAV audio', detail: 'RIFF container, WAVE form', mime: 'audio/wav' })
  if (fourCC(head, 0) === 'RIFF' && fourCC(head, 8) === 'AVI ') hits.push({ name: 'AVI video', detail: 'RIFF container, AVI form', mime: 'video/x-msvideo' })
  if (head[0] === 0x42 && head[1] === 0x4d && size >= 14) hits.push({ name: 'BMP image', mime: 'image/bmp' })
  if (head[0] === 0 && head[1] === 0 && head[2] === 1 && head[3] === 0 && size >= 6) hits.push({ name: 'ICO icon', mime: 'image/x-icon' })
  if (head[0] === 0 && head[1] === 0 && head[2] === 2 && head[3] === 0 && size >= 6) hits.push({ name: 'CUR cursor', mime: 'image/x-icon' })
  if ((head[0] === 0x49 && head[1] === 0x49 && head[2] === 0x2a && head[3] === 0) || (head[0] === 0x4d && head[1] === 0x4d && head[2] === 0 && head[3] === 0x2a)) hits.push({ name: 'TIFF image', mime: 'image/tiff' })
  if (asciiHead.startsWith('%PDF-')) hits.push({ name: 'PDF document', detail: `header reads ${asciiHead.slice(0, 8).trim()}`, mime: 'application/pdf' })
  if (head[0] === 0x1f && head[1] === 0x8b) hits.push({ name: 'GZIP archive', mime: 'application/gzip' })
  if (head[0] === 0x37 && head[1] === 0x7a && head[2] === 0xbc && head[3] === 0xaf && head[4] === 0x27 && head[5] === 0x1c) hits.push({ name: '7-Zip archive', mime: 'application/x-7z-compressed' })
  if (asciiHead.startsWith('Rar!')) hits.push({ name: 'RAR archive', mime: 'application/vnd.rar' })
  if (size >= 262 && ascii(head, 257, 5) === 'ustar') hits.push({ name: 'TAR archive', detail: 'ustar magic at byte 257', mime: 'application/x-tar' })
  if (asciiHead.startsWith('ID3')) hits.push({ name: 'MP3 audio (ID3v2 tag first)', mime: 'audio/mpeg' })
  if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0 && (head[1] & 0x06) !== 0) hits.push({ name: 'MP3 audio (frame sync)', detail: 'no ID3 tag; the MPEG frame header starts at byte 0', mime: 'audio/mpeg' })
  if (asciiHead.startsWith('fLaC')) hits.push({ name: 'FLAC audio', mime: 'audio/flac' })
  if (asciiHead.startsWith('OggS')) hits.push({ name: 'OGG container', mime: 'application/ogg' })
  if (fourCC(head, 4) === 'ftyp') {
    const brand = fourCC(head, 8).trim()
    if (brand === 'qt') hits.push({ name: 'QuickTime movie (MOV)', detail: 'ftyp brand qt', mime: 'video/quicktime' })
    else if (brand === 'M4A ') hits.push({ name: 'M4A audio', detail: 'ftyp brand M4A', mime: 'audio/mp4' })
    else if (brand === 'avif') hits.push({ name: 'AVIF image', detail: 'ftyp brand avif', mime: 'image/avif' })
    else if (brand === 'heic' || brand === 'heix' || brand === 'hevc') hits.push({ name: 'HEIC image', detail: `ftyp brand ${brand}`, mime: 'image/heic' })
    else hits.push({ name: 'MP4 container', detail: `ftyp brand ${brand || 'unknown'}`, mime: 'video/mp4' })
  }
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
    if (has(head, 'webm')) hits.push({ name: 'WebM video', detail: 'EBML container, DocType webm', mime: 'video/webm' })
    else hits.push({ name: 'Matroska video (MKV)', detail: 'EBML container without a webm DocType in the window', mime: 'video/x-matroska' })
  }
  if (head[0] === 0x00 && head[1] === 0x61 && head[2] === 0x73 && head[3] === 0x6d) hits.push({ name: 'WebAssembly module', mime: 'application/wasm' })
  if (asciiHead.startsWith('SQLite format 3')) hits.push({ name: 'SQLite database', mime: 'application/vnd.sqlite3' })
  if (head[0] === 0x7f && head[1] === 0x45 && head[2] === 0x4c && head[3] === 0x46) hits.push({ name: 'ELF binary (Linux)', mime: 'application/x-elf' })
  if (head[0] === 0x4d && head[1] === 0x5a) {
    // e_lfanew at 0x3c points at the PE header when one exists.
    const view = new DataView(head.buffer, head.byteOffset, head.byteLength)
    if (head.length >= 0x40) {
      const peOff = view.getUint32(0x3c, true)
      if (peOff + 4 <= head.length && fourCC(head, peOff) === 'PE\0\0') hits.push({ name: 'Windows executable (PE)', detail: 'MZ header with a PE header where e_lfanew points', mime: 'application/vnd.microsoft.portable-executable' })
      else hits.push({ name: 'MZ container', detail: 'MZ header without a PE header in the read window', mime: 'application/octet-stream' })
    }
  }
  if (head[0] === 0xca && head[1] === 0xfe && head[2] === 0xba && head[3] === 0xbe) hits.push({ name: 'Java class file', mime: 'application/java-vm' })
  if (asciiHead.startsWith('wOFF')) hits.push({ name: 'WOFF web font', mime: 'font/woff' })
  if (asciiHead.startsWith('wOF2')) hits.push({ name: 'WOFF2 web font', mime: 'font/woff2' })
  if (head[0] === 0x00 && head[1] === 0x01 && head[2] === 0x00 && head[3] === 0x00) hits.push({ name: 'TrueType font', mime: 'font/ttf' })
  if (asciiHead.startsWith('OTTO')) hits.push({ name: 'OpenType font', mime: 'font/otf' })
  if (asciiHead.startsWith('8BPS')) hits.push({ name: 'Photoshop document (PSD)', mime: 'image/vnd.adobe.photoshop' })

  // Text heuristics: no signature, but a readable head is information.
  if (hits.length === 0) {
    const sample = head.subarray(0, Math.min(head.length, 4096))
    let printable = 0
    for (const b of sample) {
      if ((b >= 0x20 && b <= 0x7e) || b === 9 || b === 10 || b === 13) printable++
    }
    const ratio = sample.length ? printable / sample.length : 0
    const trimmed = asciiHead.trimStart()
    if (ratio > 0.9 && trimmed.startsWith('<?xml')) hits.push({ name: 'XML text', detail: 'readable head starting with an XML declaration', mime: 'application/xml' })
    else if (ratio > 0.9 && (/<html[\s>]/i.test(trimmed.slice(0, 512)) || /^<!doctype\s+html/i.test(trimmed))) hits.push({ name: 'HTML document', detail: 'readable head with an HTML doctype or <html> tag', mime: 'text/html' })
    else if (ratio > 0.9 && /^svg[\s>]/i.test(trimmed.replace(/^<\?xml[^>]*\?>/, '').trimStart().slice(0, 8))) hits.push({ name: 'SVG image (plain text)', mime: 'image/svg+xml' })
    else if (ratio > 0.9 && /^SVG[\s>]/.test(trimmed)) hits.push({ name: 'SVG image (plain text)', mime: 'image/svg+xml' })
    else if (ratio > 0.95 && /^[\[{]/.test(trimmed)) {
      try {
        JSON.parse(new TextDecoder().decode(sample))
        hits.push({ name: 'JSON text', detail: 'readable head that parses as JSON within the first 4 KB', mime: 'application/json' })
      } catch {
        hits.push({ name: 'Plain text', detail: 'readable head that is not JSON, XML or HTML', mime: 'text/plain' })
      }
    } else if (ratio > 0.9) hits.push({ name: 'Plain text', detail: 'readable head with no known signature', mime: 'text/plain' })
  }

  return hits
}

function hexDump(head: Uint8Array): string {
  const rows: string[] = []
  for (let i = 0; i < Math.min(HEX_HEAD_BYTES, head.length); i += 16) {
    const slice = head.subarray(i, i + 16)
    const hex = Array.from(slice)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(' ')
      .padEnd(47, ' ')
    rows.push(`${i.toString(16).padStart(8, '0')}  ${hex}  |${ascii(head, i, 16)}|`)
  }
  return rows.join('\n')
}

const SAMPLE_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAF0lEQVR4nGP8z8Dwn4EIwESMolGFI0chAG+vA1HgNS2MAAAAAElFTkSuQmCC'

interface Report {
  fileName: string
  claimedExt: string | null
  size: number
  hits: Hit[]
  head: Uint8Array
  tail: Uint8Array | null
}

export function FileTypeTool() {
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [scanning, setScanning] = useState(false)

  const runOn = (file: File) => {
    setError(null)
    setScanning(true)
    const work = async () => {
      try {
        const headBuf = await file.slice(0, Math.min(READ_HEAD, file.size)).arrayBuffer()
        const tailBuf = file.size > READ_HEAD ? await file.slice(Math.max(0, file.size - READ_TAIL)).arrayBuffer() : null
        const head = bytesOf(headBuf)
        const tail = tailBuf ? bytesOf(tailBuf) : null
        const hits = identify(head, tail, file.size)
        const extMatch = /\.([a-z0-9]{1,12})$/i.exec(file.name)
        setReport({
          fileName: file.name,
          claimedExt: extMatch ? extMatch[1].toLowerCase() : null,
          size: file.size,
          hits,
          head,
          tail,
        })
      } catch {
        setError('The file could not be read. It may have been moved or the browser refused the read.')
        setReport(null)
      } finally {
        setScanning(false)
      }
    }
    void work()
  }

  const loadSample = () => {
    const bin = atob(SAMPLE_PNG)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    runOn(new File([bytes], 'mystery-file-no-extension', { type: 'application/octet-stream' }))
  }

  const copyReport = () => {
    if (!report) return
    const text = [
      `File: ${report.fileName}`,
      `Size: ${formatBytes(report.size)} (${report.size.toLocaleString('en-US')} bytes)`,
      `Identified: ${report.hits.map((h) => h.name).join('; ') || 'no known signature'}`,
      `Extension on the name: ${report.claimedExt ?? 'none'}`,
      '',
      hexDump(report.head),
    ].join('\n')
    copyWithFeedback(text).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  const verdict = (() => {
    if (!report) return null
    const hitNames = report.hits.map((h) => h.name.toLowerCase())
    const joined = hitNames.join(' ')
    const ext = report.claimedExt
    if (!report.hits.length) {
      return ext
        ? `No known signature. The name says .${ext}; the head carried nothing this table recognizes, which happens with text formats, rare formats and formats the table deliberately does not cover.`
        : 'No known signature and no extension to check against. The head carried nothing this table recognizes.'
    }
    const table: Record<string, RegExp> = {
      jpg: /jpeg/, jpeg: /jpeg/, png: /png/, gif: /gif/, webp: /webp/, bmp: /bmp/, ico: /\bico\b/, tiff: /tiff/, tif: /tiff/,
      pdf: /pdf/, zip: /zip archive/, gz: /gzip/, tgz: /gzip/, '7z': /7-zip/, rar: /rar/, tar: /tar/,
      mp3: /mp3/, flac: /flac/, ogg: /ogg/, wav: /wav/, mp4: /mp4 container/, m4a: /m4a/, mov: /quicktime/, webm: /webm/, mkv: /matroska/,
      avi: /avi/, docx: /docx/, xlsx: /xlsx/, pptx: /pptx/, epub: /epub/, jar: /\bjar\b/, apk: /apk/,
      wasm: /webassembly/, sqlite: /sqlite/, db: /sqlite/, elf: /elf/, exe: /executable|mz container/, dll: /executable|mz container/,
      class: /java class/, woff: /woff web font/, woff2: /woff2/, ttf: /truetype/, otf: /opentype/, psd: /photoshop/,
      html: /html document/, htm: /html document/, xml: /xml text/, svg: /svg/, json: /json text/, txt: /plain text/, md: /plain text/, csv: /plain text/,
    }
    if (!ext) {
      return 'No extension on the name, which is exactly the case this tool is for: the bytes above are the only claim about what this is.'
    }
    const pattern = table[ext]
    if (pattern && pattern.test(joined)) return 'The bytes and the name agree.'
    if (pattern && report.hits.length) return `The name says .${ext}, and the bytes do not back it up. Trust the bytes until proven otherwise.`
    return `The bytes identify ${report.hits[0].name.toLowerCase()}; the extension .${ext} is not in this table's cross-check, so judge from the identification above.`
  })()

  return (
    <div className="space-y-6">
      <DropZone
        onFiles={(files) => files[0] && runOn(files[0])}
        multiple={false}
        title="Drop any file"
        hint="The first and last 64 KB are read in this tab — the whole file never loads"
        compact
        promise="I read the head and tail windows, check the signature table, and tell you what the bytes say — including when they disagree with the filename."
      />

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" className="h-11 sm:h-9" onClick={loadSample}>
          Try a sample with no extension
        </Button>
      </div>

      {scanning && <p className="text-[13px] text-muted-foreground" aria-live="polite">Reading the windows…</p>}
      {error && (
        <p role="alert" className="text-[13px] font-medium text-destructive">
          {error}
        </p>
      )}

      {report && (
        <div className="space-y-5">
          <div className="rounded-xl border p-4">
            <p className="text-[13px] text-muted-foreground">
              {report.fileName} · <span className="tabular-nums">{formatBytes(report.size)}</span> ·{' '}
              <span className="tabular-nums">{report.size.toLocaleString('en-US')} bytes</span>
            </p>
            <ul className="mt-3 space-y-2">
              {report.hits.length === 0 && (
                <li className="text-[14px] font-medium">No known signature</li>
              )}
              {report.hits.map((h) => (
                <li key={h.name} className="text-[14px] font-medium">
                  {h.name}
                  {h.detail && <span className="block text-[13px] font-normal text-muted-foreground">{h.detail}</span>}
                </li>
              ))}
            </ul>
            {verdict && (
              <p className={cn('mt-3 rounded-lg border bg-muted/30 px-3 py-2 text-[13px] leading-relaxed')}>
                {verdict}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-medium">First {HEX_HEAD_BYTES} bytes</p>
              <Button type="button" size="sm" variant="outline" className="h-11 sm:h-9" onClick={copyReport}>
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                Copy the report
              </Button>
            </div>
            <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-[12px] leading-relaxed">
              {hexDump(report.head)}
            </pre>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Offsets are hexadecimal. The right column is the same bytes as ASCII, with unprintable positions shown as
              a dot. {report.tail ? 'A tail window was also read for container sub-identification.' : 'The file is small enough that no separate tail window was needed.'}
            </p>
          </div>

          <PrivacyStrip detail="Only the first and last 64 KB are read into this tab, and only to check signatures. Nothing is stored, nothing is sent, and the file itself never fully loads." />
        </div>
      )}
    </div>
  )
}
