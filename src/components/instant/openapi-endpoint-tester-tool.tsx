'use client'

// API Endpoint Tester — parses an OpenAPI 3.x spec (JSON or YAML) on-device,
// lists endpoints by tag, builds a request form from the schema, sends it via
// fetch from this tab, and shows status/headers/body plus a copyable curl.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { specText: '', selectedEndpoint: '' }

function parseYaml(text: string): unknown {
  const lines = text.split(/\r?\n/)
  const out: Record<string, unknown> = {}
  const stack: { indent: number; key: string; obj: Record<string, unknown> }[] = []
  let lastKey = ''
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '')
    if (!line.trim() || line.trim().startsWith('#')) continue
    const indent = line.match(/^ */)![0].length
    const content = line.trim()
    while (stack.length && indent <= stack[stack.length - 1].indent) stack.pop()
    const parent = stack.length ? stack[stack.length - 1].obj : out
    if (content.startsWith('- ')) {
      const arr = parent[lastKey]
      if (!Array.isArray(arr)) continue
      const itemStr = content.slice(2).trim()
      if (itemStr.includes(': ')) {
        const idx = itemStr.indexOf(': ')
        arr.push({ [itemStr.slice(0, idx)]: coerceScalar(itemStr.slice(idx + 2)) })
      } else {
        arr.push(coerceScalar(itemStr))
      }
      continue
    }
    const colon = content.indexOf(': ')
    if (colon === -1) {
      if (content.endsWith(':')) {
        const key = content.slice(0, -1)
        const obj: Record<string, unknown> = {}
        parent[key] = obj
        if (!content.includes('{')) stack.push({ indent, key, obj })
        lastKey = key
      } else {
        parent[lastKey] = coerceScalar(content)
      }
      continue
    }
    const key = content.slice(0, colon)
    const val = content.slice(colon + 2)
    lastKey = key
    if (val === '') {
      const obj: Record<string, unknown> = {}
      parent[key] = obj
      stack.push({ indent, key, obj })
    } else if (val.startsWith('[') && val.endsWith(']')) {
      parent[key] = val.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean).map(coerceScalar)
    } else if (val === '{}') {
      parent[key] = {}
    } else {
      parent[key] = coerceScalar(val)
    }
  }
  return out
}

function coerceScalar(v: string): unknown {
  if (v === 'true') return true
  if (v === 'false') return false
  if (v === 'null') return null
  if (/^-?\d+\.?\d*$/.test(v)) return Number(v)
  return v.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n')
}

function parseSpec(text: string): Record<string, unknown> {
  const trimmed = text.trim()
  if (!trimmed) throw new Error('Spec is empty')
  try {
    const parsed = JSON.parse(trimmed)
    if (typeof parsed !== 'object' || parsed === null) throw new Error('Not an object')
    return parsed as Record<string, unknown>
  } catch {
    const parsed = parseYaml(trimmed)
    if (typeof parsed !== 'object' || parsed === null) throw new Error('Invalid spec')
    return parsed as Record<string, unknown>
  }
}

function getJsonSchema(item: Record<string, unknown>): Record<string, unknown> | undefined {
  if (item && typeof item === 'object' && 'schema' in item) {
    const s = (item as Record<string, unknown>).schema
    if (s && typeof s === 'object') return s as Record<string, unknown>
  }
  return undefined
}

function defaultFromSchema(schema: Record<string, unknown>): unknown {
  if (!schema) return undefined
  if ('default' in schema) return schema.default
  if ('example' in schema) return schema.example
  if (schema.type === 'object' || schema.properties) {
    const props = (schema.properties || {}) as Record<string, unknown>
    const obj: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(props)) {
      const sub = (v as Record<string, unknown>) || {}
      obj[k] = defaultFromSchema(sub)
    }
    return obj
  }
  if (schema.type === 'array' || schema.items) {
    const item = (schema.items as Record<string, unknown>) || {}
    return [defaultFromSchema(item)]
  }
  if (schema.type === 'string') return ''
  if (schema.type === 'integer' || schema.type === 'number') return 0
  if (schema.type === 'boolean') return false
  return undefined
}

function resolveRef(ref: string, components: Record<string, unknown>): Record<string, unknown> | undefined {
  const parts = ref.replace(/^#\//, '').split('/')
  let cur: unknown = components
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p]
    } else return undefined
  }
  return cur && typeof cur === 'object' ? (cur as Record<string, unknown>) : undefined
}

interface Endpoint {
  tag: string
  method: string
  path: string
  summary: string
  operation: Record<string, unknown>
  pathParams: { name: string; required: boolean; schema?: Record<string, unknown> }[]
  queryParams: { name: string; required: boolean; schema?: Record<string, unknown> }[]
  bodySchema?: Record<string, unknown>
}

function extractEndpoints(spec: Record<string, unknown>): Endpoint[] {
  const paths = (spec.paths || {}) as Record<string, unknown>
  const components = (spec.components || {}) as Record<string, unknown>
  const result: Endpoint[] = []
  for (const [path, pathItemRaw] of Object.entries(paths)) {
    const pathItem = (pathItemRaw || {}) as Record<string, unknown>
    for (const method of ['get', 'post', 'put', 'patch', 'delete', 'options', 'head']) {
      const op = pathItem[method] as Record<string, unknown> | undefined
      if (!op || typeof op !== 'object') continue
      const tags = (op.tags as string[]) || ['default']
      const tag = tags[0] || 'default'
      const params = ((op.parameters || []) as Record<string, unknown>[]).map((p) => {
        let schema = (p.schema as Record<string, unknown>) || {}
        if (schema.$ref && typeof schema.$ref === 'string') {
          schema = resolveRef(schema.$ref, components) || schema
        }
        return { name: String(p.name || ''), required: Boolean(p.required), schema }
      })
      const pathParams = params.filter((p) => p.name && path.includes(`{${p.name}}`))
      const queryParams = params.filter((p) => p.name && !path.includes(`{${p.name}}`))
      let bodySchema: Record<string, unknown> | undefined
      const reqBody = op.requestBody as Record<string, unknown> | undefined
      if (reqBody && typeof reqBody === 'object') {
        const content = (reqBody.content || {}) as Record<string, unknown>
        const json = (content['application/json'] as Record<string, unknown>) || (content['*/*'] as Record<string, unknown>)
        if (json) {
          let s = getJsonSchema(json)
          if (s && s.$ref && typeof s.$ref === 'string') s = resolveRef(s.$ref, components) || s
          bodySchema = s
        }
      }
      result.push({
        tag,
        method: method.toUpperCase(),
        path,
        summary: String(op.summary || op.description || ''),
        operation: op,
        pathParams,
        queryParams,
        bodySchema,
      })
    }
  }
  return result
}

function buildCurl(method: string, url: string, headers: Record<string, string>, body?: string): string {
  const parts = [`curl -X ${method} ${JSON.stringify(url)}`]
  for (const [k, v] of Object.entries(headers)) {
    parts.push(`-H ${JSON.stringify(`${k}: ${v}`)}`)
  }
  if (body) parts.push(`-d ${JSON.stringify(body)}`)
  return parts.join(' \\\n  ')
}

export function OpenapiEndpointTesterTool() {
  const [settings, set] = useToolSettings('openapi-endpoint-tester', DEFAULTS)
  const [specText, setSpecText] = useState(settings.specText)
  const [selected, setSelected] = useState(settings.selectedEndpoint)
  const [endpoints, setEndpoints] = useState<Endpoint[]>([])
  const [pathVals, setPathVals] = useState<Record<string, string>>({})
  const [queryVals, setQueryVals] = useState<Record<string, string>>({})
  const [bodyText, setBodyText] = useState('')
  const [response, setResponse] = useState<{ status: number; headers: Record<string, string>; body: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [curl, setCurl] = useState('')
  const [corsError, setCorsError] = useState(false)

  const parsedSpec = useMemo(() => {
    if (!specText.trim()) return null
    try {
      return parseSpec(specText)
    } catch {
      return null
    }
  }, [specText])

  const loadSpec = useCallback(() => {
    if (!specText.trim()) {
      toast.error('Paste an OpenAPI spec first.')
      return
    }
    try {
      const spec = parseSpec(specText)
      const eps = extractEndpoints(spec)
      if (!eps.length) {
        toast.error('No endpoints found in this spec.')
        return
      }
      setEndpoints(eps)
      set({ specText })
      toast.success(`Found ${eps.length} endpoints.`)
    } catch {
      toast.error('Could not parse spec. Check JSON/YAML syntax.')
    }
  }, [specText, set])

  const activeEndpoint = useMemo(() => {
    if (!selected) return null
    return endpoints.find((e) => `${e.method} ${e.path}` === selected) || null
  }, [selected, endpoints])

  const selectEndpoint = useCallback((val: string) => {
    setSelected(val)
    set({ selectedEndpoint: val })
    const ep = endpoints.find((e) => `${e.method} ${e.path}` === val)
    if (ep) {
      const pv: Record<string, string> = {}
      for (const p of ep.pathParams) pv[p.name] = ''
      setPathVals(pv)
      const qv: Record<string, string> = {}
      for (const q of ep.queryParams) {
        if (q.schema && 'default' in q.schema) qv[q.name] = String(q.schema.default)
        else qv[q.name] = ''
      }
      setQueryVals(qv)
      if (ep.bodySchema) {
        try {
          setBodyText(JSON.stringify(defaultFromSchema(ep.bodySchema), null, 2))
        } catch {
          setBodyText('')
        }
      } else {
        setBodyText('')
      }
    }
  }, [endpoints, set])

  const sendRequest = useCallback(async () => {
    if (!activeEndpoint) {
      toast.error('Select an endpoint first.')
      return
    }
    let url = activeEndpoint.path
    for (const p of activeEndpoint.pathParams) {
      const v = pathVals[p.name] || ''
      if (!v) {
        toast.error(`Path parameter {${p.name}} is required.`)
        return
      }
      url = url.replace(`{${p.name}}`, encodeURIComponent(v))
    }
    const qs = new URLSearchParams()
    for (const q of activeEndpoint.queryParams) {
      const v = queryVals[q.name]
      if (v !== undefined && v !== '') qs.set(q.name, v)
    }
    const qStr = qs.toString()
    if (qStr) url += `?${qStr}`
    const headers: Record<string, string> = {}
    let body: string | undefined
    const hasBody = bodyText.trim().length > 0
    if (hasBody) {
      try {
        JSON.parse(bodyText)
        headers['Content-Type'] = 'application/json'
        body = bodyText
      } catch {
        toast.error('Body is not valid JSON.')
        return
      }
    }
    setLoading(true)
    setCorsError(false)
    try {
      const res = await fetch(url, { method: activeEndpoint.method, headers, body })
      const text = await res.text()
      const hdrs: Record<string, string> = {}
      res.headers.forEach((v, k) => { hdrs[k] = v })
      setResponse({ status: res.status, headers: hdrs, body: text })
      const curlCmd = buildCurl(activeEndpoint.method, url, headers, body)
      setCurl(curlCmd)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error'
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
        setCorsError(true)
        setResponse(null)
        toast.error('CORS blocked this request. Try again from a server or use the curl command.')
      } else {
        toast.error(`Request failed: ${msg}`)
      }
    } finally {
      setLoading(false)
    }
  }, [activeEndpoint, pathVals, queryVals, bodyText])

  const downloadResponse = useCallback(() => {
    if (!response) return
    const blob = new Blob([response.body], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'response.txt'
    a.click()
    URL.revokeObjectURL(a.href)
  }, [response])

  const grouped = useMemo(() => {
    const map = new Map<string, Endpoint[]>()
    for (const ep of endpoints) {
      if (!map.has(ep.tag)) map.set(ep.tag, [])
      map.get(ep.tag)!.push(ep)
    }
    return map
  }, [endpoints])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The spec and all requests are processed in this tab. Nothing leaves your device." />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Paste OpenAPI spec</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            id="spec-input"
            className="min-h-32 font-mono text-xs"
            placeholder="Paste OpenAPI 3.x JSON or YAML here…"
            value={specText}
            onChange={(e) => setSpecText(e.target.value)}
          />
          <Button onClick={loadSpec} className="min-h-11 w-full sm:w-auto">Parse spec</Button>
          {endpoints.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="endpoint-select">2. Choose endpoint</Label>
              <Select value={selected} onValueChange={selectEndpoint}>
                <SelectTrigger id="endpoint-select" className="min-h-11 w-full">
                  <SelectValue placeholder="Select an endpoint" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from(grouped.entries()).map(([tag, eps]) => (
                    <div key={tag}>
                      <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">{tag}</div>
                      {eps.map((ep) => (
                        <SelectItem key={`${ep.method} ${ep.path}`} value={`${ep.method} ${ep.path}`}>
                          <span className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono text-[10px]">{ep.method}</Badge>
                            <span className="font-mono text-xs">{ep.path}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {activeEndpoint && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">3. Request</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge>{activeEndpoint.method}</Badge>
              <code className="break-all font-mono text-sm">{activeEndpoint.path}</code>
            </div>
            {activeEndpoint.summary && <p className="text-sm text-muted-foreground">{activeEndpoint.summary}</p>}
            {activeEndpoint.pathParams.length > 0 && (
              <div className="space-y-2">
                <Label>Path parameters</Label>
                {activeEndpoint.pathParams.map((p) => (
                  <div key={p.name} className="flex items-center gap-2">
                    <Label htmlFor={`path-${p.name}`} className="w-32 shrink-0 text-xs">{p.name}</Label>
                    <Input
                      id={`path-${p.name}`}
                      className="min-h-11 font-mono"
                      value={pathVals[p.name] || ''}
                      onChange={(e) => setPathVals((prev) => ({ ...prev, [p.name]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            )}
            {activeEndpoint.queryParams.length > 0 && (
              <div className="space-y-2">
                <Label>Query parameters</Label>
                {activeEndpoint.queryParams.map((q) => (
                  <div key={q.name} className="flex items-center gap-2">
                    <Label htmlFor={`query-${q.name}`} className="w-32 shrink-0 text-xs">{q.name}</Label>
                    <Input
                      id={`query-${q.name}`}
                      className="min-h-11 font-mono"
                      value={queryVals[q.name] || ''}
                      onChange={(e) => setQueryVals((prev) => ({ ...prev, [q.name]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            )}
            {activeEndpoint.bodySchema && (
              <div className="space-y-2">
                <Label htmlFor="body-editor">JSON body</Label>
                <Textarea
                  id="body-editor"
                  className="min-h-40 font-mono text-xs"
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                />
              </div>
            )}
            <Button onClick={sendRequest} disabled={loading} className="min-h-11 w-full sm:w-auto">
              {loading ? 'Sending…' : 'Send request'}
            </Button>
          </CardContent>
        </Card>
      )}

      {corsError && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          This request was blocked by CORS. The API server must allow requests from this origin, or you can run the curl command from a terminal.
        </div>
      )}

      {response && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Response</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant={response.status < 400 ? 'default' : 'destructive'}>{response.status}</Badge>
              <span className="text-sm text-muted-foreground">{response.status < 400 ? 'OK' : 'Error'}</span>
            </div>
            <div className="space-y-1">
              <Label>Headers</Label>
              <pre className="max-h-32 overflow-auto rounded-md border bg-background p-3 text-xs">
                {Object.entries(response.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}
              </pre>
            </div>
            <div className="space-y-1">
              <Label>Body</Label>
              <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs whitespace-pre-wrap break-all">
                {response.body}
              </pre>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResponse}>Download body</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(response.body)}>Copy body</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {curl && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">curl command</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <pre className="max-h-40 overflow-auto rounded-md border bg-background p-3 text-xs whitespace-pre-wrap break-all">{curl}</pre>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(curl)}>Copy curl</Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}