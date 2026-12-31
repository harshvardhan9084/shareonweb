'use client'

// MHTML to Markdown — extracts embedded HTML from .mht/.mhtml archives and
// converts it to Markdown, resolving linked resources from the archive. All
// processing happens on this device with browser APIs (FileReader, TextEncoder).

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { includeImages: true }

interface ResourceEntry {
  contentLocation?: string
  contentType?: string
  data?: Uint8Array
}

interface ArchiveData {
  rootHtml?: string
  resources: Map<string, ResourceEntry>
}

function parseMHTML(raw: Uint8Array): ArchiveData {
  const text = new TextDecoder().decode(raw)
  const boundaryMatch = text.match(/boundary="([^"]+)"/i)
  if (!boundaryMatch) throw new Error('Invalid MHTML: no boundary found.')
  const boundary = '--' + boundaryMatch[1]
  const parts = text.split(boundary)
  const resources = new Map<string, ResourceEntry>()
  let rootHtml: string | undefined

  for (const part of parts) {
    const headerEnd = part.indexOf('\r\n\r\n')
    if (headerEnd === -1) continue
    const headers = part.slice(0, headerEnd).split('\r\n')
    const body = part.slice(headerEnd + 4)
    const getHeader = (name: string) => headers.find(h => h.toLowerCase().startsWith(name.toLowerCase() + ':'))?.split(':').slice(1).join(':').trim()
    const contentLocation = getHeader('Content-Location')
    const contentType = getHeader('Content-Type')
    const contentTransfer = getHeader('Content-Transfer-Encoding')?.toLowerCase()
    if (!contentLocation) continue

    let data: Uint8Array
    if (contentTransfer === 'base64') {
      const binary = atob(body.replace(/\s/g, ''))
      data = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i)
    } else {
      data = new TextEncoder().encode(body)
    }

    if (contentType?.includes('text/html') && !rootHtml) {
      rootHtml = new TextDecoder().decode(data)
    }
    resources.set(contentLocation, { contentLocation, contentType, data })
  }

  if (!rootHtml) throw new Error('No HTML content found in the archive.')
  return { rootHtml, resources }
}

function htmlToMarkdown(html: string, resources: Map<string, ResourceEntry>, includeImages: boolean): string {
  let doc: Document
  try {
    doc = new DOMParser().parseFromString(html, 'text/html')
  } catch {
    throw new Error('Failed to parse HTML content.')
  }

  const resolveUrl = (url: string): string => {
    if (!url) return ''
    const clean = url.replace(/^["']|["']$/g, '')
    const entry = resources.get(clean)
    if (!entry?.data) return clean
    const mime = entry.contentType || 'application/octet-stream'
    const base64 = btoa(String.fromCharCode(...entry.data))
    return `data:${mime};base64,${base64}`
  }

  doc.querySelectorAll('img').forEach(img => {
    const src = img.getAttribute('src')
    if (src && includeImages) img.setAttribute('src', resolveUrl(src))
  })

  doc.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href')
    if (href && !href.startsWith('http') && !href.startsWith('mailto:')) {
      const resolved = resolveUrl(href)
      if (resolved !== href) a.setAttribute('href', resolved)
    }
  })

  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || ''
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    const el = node as HTMLElement
    const tag = el.tagName.toLowerCase()
    const children = Array.from(el.childNodes).map(walk).join('')

    switch (tag) {
      case 'h1': return `\n\n# ${children.trim()}\n\n`
      case 'h2': return `\n\n## ${children.trim()}\n\n`
      case 'h3': return `\n\n### ${children.trim()}\n\n`
      case 'h4': return `\n\n#### ${children.trim()}\n\n`
      case 'p': return `\n\n${children.trim()}\n\n`
      case 'br': return `\n`
      case 'hr': return `\n\n---\n\n`
      case 'strong': case 'b': return `**${children}**`
      case 'em': case 'i': return `*${children}*`
      case 'code': return `\`${children}\``
      case 'pre': return `\n\n\`\`\`\n${children}\n\`\`\`\n\n`
      case 'blockquote': return `\n\n> ${children.trim().replace(/\n/g, '\n> ')}\n\n`
      case 'a': {
        const href = el.getAttribute('href') || ''
        return `[${children}](${href})`
      }
      case 'img': {
        const src = el.getAttribute('src') || ''
        const alt = el.getAttribute('alt') || ''
        return `![${alt}](${src})`
      }
      case 'ul': return `\n\n${children.trim()}\n\n`
      case 'ol': return `\n\n${children.trim()}\n\n`
      case 'li': {
        const parent = el.parentElement?.tagName.toLowerCase()
        const prefix = parent === 'ol' ? '1. ' : '- '
        return `\n${prefix}${children.trim()}`
      }
      case 'table': return `\n\n${children.trim()}\n\n`
      case 'tr': {
        const cells = Array.from(el.children).map(c => (c as HTMLElement).textContent?.trim() || '')
        return `| ${cells.join(' | ')} |\n`
      }
      case 'td': case 'th': return ''
      default: return children
    }
  }

  const body = doc.body
  if (!body) throw new Error('No body element found.')
  let markdown = walk(body).replace(/\n{3,}/g, '\n\n').trim()
  markdown += '\n'
  return markdown
}

export function WebArchiveToMarkdownTool() {
  const [result, setResult] = useState('')
  const [fileName, setFileName] = useState('output.md')
  const [settings] = useToolSettings('web-archive-to-markdown', DEFAULTS)
  const processingRef = useRef(false)

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (processingRef.current) { toast.info('Still processing the previous file.'); return }
    processingRef.current = true

    try {
      const buffer = await file.arrayBuffer()
      const archive = parseMHTML(new Uint8Array(buffer))
      const markdown = htmlToMarkdown(archive.rootHtml!, archive.resources, settings.includeImages)
      setResult(markdown)
      setFileName(file.name.replace(/\.mht?$/i, '') + '.md')
      toast.success('Converted to Markdown.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to convert the file.')
    } finally {
      processingRef.current = false
    }
  }, [settings.includeImages])

  const { pick, input } = useFilePick('.mht,.mhtml', false, false, handleFiles)

  const downloadOutput = useCallback(() => {
    if (!result) { toast.error('Nothing to download yet.'); return }
    const blob = new Blob([result], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }, [result, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your files never leave this device." />
      {input}
      <Button onClick={pick} variant="outline" className="min-h-11 w-full sm:w-auto">
        Choose MHTML file
      </Button>
      {result && (
        <>
          <div className="space-y-2">
            <label htmlFor="output-markdown" className="text-sm font-medium">Markdown output</label>
            <Textarea
              id="output-markdown"
              value={result}
              onChange={(e) => setResult(e.target.value)}
              className="min-h-64 font-mono text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadOutput}>Download</Button>
          </div>
        </>
      )}
    </div>
  )
}
