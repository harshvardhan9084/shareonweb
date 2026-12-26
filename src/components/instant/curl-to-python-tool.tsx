'use client'

// cURL to Python — converts cURL commands into Python requests code.
// Parses URL, method, headers, cookies, and body payloads directly in the browser.

import { useCallback, useState } from 'react'
import { Copy, Download, FileCode } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function CurlToPythonTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, setSettings] = useToolSettings('curl-to-python', { includeSession: true })

  const parseCurl = useCallback((curl: string): string => {
    if (!curl.trim()) {
      toast.error('Paste a cURL command first.')
      return ''
    }

    const tokens = curl.trim().match(/(?:[^\s"]|"[^"]*")+/g) || []
    if (tokens.length === 0 || !tokens[0].includes('curl')) {
      toast.error('That does not look like a cURL command.')
      return ''
    }

    let method = 'GET'
    let url = ''
    const headers: string[] = []
    const cookies: string[] = []
    let body = ''
    let bodyType = 'data'
    let auth = ''

    const stripQuotes = (s: string) => s.replace(/^"|"$/g, '')

    for (let i = 1; i < tokens.length; i++) {
      const t = stripQuotes(tokens[i])
      if (t === '-X' || t === '--request') {
        method = stripQuotes(tokens[++i]).toUpperCase()
      } else if (t === '-H' || t === '--header') {
        const h = stripQuotes(tokens[++i])
        const idx = h.indexOf(':')
        if (idx > 0) {
          const key = h.slice(0, idx).trim()
          const val = h.slice(idx + 1).trim()
          if (key.toLowerCase() === 'cookie') {
            cookies.push(val)
          } else {
            headers.push(`    "${key}": "${val}",`)
          }
        }
      } else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') {
        body = stripQuotes(tokens[++i])
        bodyType = 'data'
        if (method === 'GET') method = 'POST'
      } else if (t === '--data-urlencode') {
        body = stripQuotes(tokens[++i])
        bodyType = 'data'
        if (method === 'GET') method = 'POST'
      } else if (t === '-u' || t === '--user') {
        auth = stripQuotes(tokens[++i])
      } else if (t === '-b' || t === '--cookie') {
        cookies.push(stripQuotes(tokens[++i]))
      } else if (t === '-F' || t === '--form') {
        body = stripQuotes(tokens[++i])
        bodyType = 'files'
        if (method === 'GET') method = 'POST'
      } else if (t === '-c' || t === '--cookie-jar') {
        // ignore cookie jar output file
        tokens[++i]
      } else if (t.startsWith('-') && t.length > 1 && !t.startsWith('--')) {
        // skip other flags with their values when needed
        const flag = t.slice(1)
        if ('ILsS'.includes(flag) === false) {
          i++
        }
      } else if (!url && !t.startsWith('-')) {
        url = t
      }
    }

    if (!url) {
      toast.error('No URL found in the cURL command.')
      return ''
    }

    const lines: string[] = []
    lines.push('import requests')
    lines.push('')
    lines.push(`url = "${url}"`)
    if (auth) {
      const [u, p] = auth.split(':')
      lines.push(`auth = ("${u}", "${p || ''}")`)
    }
    if (headers.length > 0) {
      lines.push('headers = {')
      lines.push(...headers)
      lines.push('}')
    }
    if (cookies.length > 0 && settings.includeSession) {
      const cookieStr = cookies.join('; ')
      lines.push(`cookies = {c.strip().split("=", 1)[0]: c.strip().split("=", 1)[1] for c in "${cookieStr}".split("; ")}`)
    }
    if (body && bodyType === 'data') {
      const trimmed = body.trim()
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        lines.push('json_data = ' + trimmed)
        lines.push('')
        lines.push(`response = requests.${method.toLowerCase()}(url, headers=headers, json=json_data${auth ? ', auth=auth' : ''}${cookies.length && settings.includeSession ? ', cookies=cookies' : ''})`)
      } else {
        lines.push(`data = "${body.replace(/"/g, '\\"')}"`)
        lines.push('')
        lines.push(`response = requests.${method.toLowerCase()}(url, headers=headers, data=data${auth ? ', auth=auth' : ''}${cookies.length && settings.includeSession ? ', cookies=cookies' : ''})`)
      }
    } else if (body && bodyType === 'files') {
      lines.push('files = {')
      lines.push(`    "file": ("${body}", open("${body}", "rb"))`)
      lines.push('}')
      lines.push('')
      lines.push(`response = requests.${method.toLowerCase()}(url, headers=headers, files=files${auth ? ', auth=auth' : ''}${cookies.length && settings.includeSession ? ', cookies=cookies' : ''})`)
    } else {
      lines.push('')
      lines.push(`response = requests.${method.toLowerCase()}(url, headers=headers${auth ? ', auth=auth' : ''}${cookies.length && settings.includeSession ? ', cookies=cookies' : ''})`)
    }
    lines.push('')
    lines.push('print(response.status_code)')
    lines.push('print(response.text)')

    return lines.join('\n')
  }, [settings.includeSession])

  const run = useCallback(() => {
    const result = parseCurl(input)
    if (result) setOutput(result)
  }, [input, parseCurl])

  const download = useCallback(() => {
    if (!output) return
    downloadBlob(new Blob([output], { type: 'text/plain' }), safeFilename('curl-to-python.py'))
  }, [output])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your cURL command never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="curl-input">cURL command</Label>
        <Textarea
          id="curl-input"
          placeholder={'curl -X POST https://api.example.com/data -H \'Content-Type: application/json\' -d \'{"key":"value"}\''}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <FileCode className="mr-2 h-4 w-4" />
        Convert to Python
      </Button>
      {output && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Python code</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <pre className="rounded-md border bg-muted p-4 text-sm overflow-x-auto">
            <code>{output}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
