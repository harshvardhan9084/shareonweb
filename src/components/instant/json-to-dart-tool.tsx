'use client'

// JSON to Dart — generate Dart model classes from a JSON sample.
// Runs fully on-device: parses JSON, infers Dart types, and emits
// class definitions with fromJson/toJson methods. No data leaves the tab.

import { useCallback, useState } from 'react'
import { Copy, Download, FileJson2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface JsonType {
  dartType: string
  isList: boolean
  itemType?: string
}

function dartTypeFor(value: unknown): JsonType {
  if (value === null) return { dartType: 'dynamic', isList: false }
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}(T|\s)/.test(value)) {
      return { dartType: 'DateTime', isList: false }
    }
    return { dartType: 'String', isList: false }
  }
  if (typeof value === 'boolean') return { dartType: 'bool', isList: false }
  if (typeof value === 'number') {
    return { dartType: Number.isInteger(value) ? 'int' : 'double', isList: false }
  }
  if (Array.isArray(value)) {
    const itemTypes = value.map((v) => dartTypeFor(v))
    const nonDynamic = itemTypes.filter((t) => t.dartType !== 'dynamic')
    const mostCommon = nonDynamic.length > 0
      ? nonDynamic.sort((a, b) => itemTypes.filter((t) => t.dartType === b.dartType).length - itemTypes.filter((t) => t.dartType === a.dartType).length)[0]
      : { dartType: 'dynamic', isList: false }
    if (mostCommon.isList) {
      return { dartType: 'List', isList: true, itemType: mostCommon.dartType }
    }
    return { dartType: `List<${mostCommon.dartType}>`, isList: false }
  }
  if (typeof value === 'object') {
    return { dartType: 'Map<String, dynamic>', isList: false }
  }
  return { dartType: 'dynamic', isList: false }
}

function pascalCase(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^\d+/, '')
  const result = clean.split('_').filter(Boolean).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('')
  return result || 'Root'
}

function camelCase(name: string): string {
  const p = pascalCase(name)
  return p.charAt(0).toLowerCase() + p.slice(1)
}

interface ClassDef {
  name: string
  fields: { name: string; type: string; isList: boolean; itemType?: string }[]
}

function generateClasses(obj: Record<string, unknown>, rootName: string): ClassDef[] {
  const classes: ClassDef[] = []
  const seen = new Set<string>()

  const build = (data: Record<string, unknown>, className: string) => {
    const key = `${className}:${JSON.stringify(Object.keys(data).sort())}`
    if (seen.has(key)) return
    seen.add(key)

    const fields: ClassDef['fields'] = []
    for (const [rawKey, value] of Object.entries(data)) {
      const fieldName = camelCase(rawKey)
      const typeInfo = dartTypeFor(value)
      if (typeInfo.isList) {
        fields.push({ name: fieldName, type: 'List', isList: true, itemType: typeInfo.itemType })
      } else {
        fields.push({ name: fieldName, type: typeInfo.dartType, isList: false })
      }

      if (value && typeof value === 'object' && !Array.isArray(value)) {
        build(value as Record<string, unknown>, pascalCase(rawKey))
      }
      if (Array.isArray(value)) {
        const firstObj = value.find((v) => v && typeof v === 'object' && !Array.isArray(v))
        if (firstObj) build(firstObj as Record<string, unknown>, pascalCase(rawKey))
      }
    }
    classes.push({ name: className, fields })
  }

  build(obj, pascalCase(rootName))
  return classes
}

function renderDart(classes: ClassDef[]): string {
  const lines: string[] = []
  for (const cls of classes.reverse()) {
    lines.push(`class ${cls.name} {`)
    for (const f of cls.fields) {
      lines.push(`  final ${f.isList ? `List<${f.itemType ?? 'dynamic'}>` : f.type} ${f.name};`)
    }
    lines.push('')
    lines.push(`  ${cls.name}({`)
    for (const f of cls.fields) {
      lines.push(`    required this.${f.name},`)
    }
    lines.push('  });')
    lines.push('')
    lines.push(`  factory ${cls.name}.fromJson(Map<String, dynamic> json) {`)
    lines.push(`    return ${cls.name}(`)
    for (const f of cls.fields) {
      if (f.isList) {
        const item = f.itemType ?? 'dynamic'
        lines.push(`      ${f.name}: (json['${f.name}'] as List<dynamic>? ?? const []).map((e) => ${item === 'dynamic' ? 'e' : `${item}.fromJson(e as Map<String, dynamic>)`}).toList(),`)
      } else if (f.type === 'DateTime') {
        lines.push(`      ${f.name}: DateTime.parse(json['${f.name}'] as String),`)
      } else if (f.type.startsWith('List')) {
        lines.push(`      ${f.name}: (json['${f.name}'] as List<dynamic>? ?? const []).cast<dynamic>(),`)
      } else if (f.type.includes('.') || f.type === 'Map<String, dynamic>') {
        lines.push(`      ${f.name}: json['${f.name}'] as ${f.type},`)
      } else {
        lines.push(`      ${f.name}: json['${f.name}'] as ${f.type},`)
      }
    }
    lines.push('    );')
    lines.push('  }')
    lines.push('')
    lines.push('  Map<String, dynamic> toJson() {')
    lines.push('    return {')
    for (const f of cls.fields) {
      if (f.isList) {
        const item = f.itemType ?? 'dynamic'
        lines.push(`      '${f.name}': ${f.name}.map((e) => ${item === 'dynamic' ? 'e' : 'e.toJson()'}).toList(),`)
      } else if (f.type === 'DateTime') {
        lines.push(`      '${f.name}': ${f.name}.toIso8601String(),`)
      } else if (f.type === 'Map<String, dynamic>') {
        lines.push(`      '${f.name}': ${f.name},`)
      } else if (f.type.includes('.')) {
        lines.push(`      '${f.name}': ${f.name}.toJson(),`)
      } else {
        lines.push(`      '${f.name}': ${f.name},`)
      }
    }
    lines.push('    };')
    lines.push('  }')
    lines.push('}')
    lines.push('')
  }
  return lines.join('\n')
}

export function JsonToDartTool() {
  const [json, setJson] = useState('')
  const [rootName, setRootName] = useState('MyModel')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('json-to-dart', { rootClass: 'MyModel' })

  const run = useCallback(() => {
    if (!json.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(json)
    } catch {
      toast.error('Invalid JSON — check the syntax.')
      return
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      toast.error('Please provide a JSON object (not an array or scalar).')
      return
    }
    const name = rootName.trim() || settings.rootClass
    const classes = generateClasses(parsed as Record<string, unknown>, name)
    setResult(renderDart(classes))
  }, [json, rootName, settings.rootClass])

  const download = useCallback(() => {
    if (!result) return
    const name = safeFilename(rootName.trim() || 'MyModel')
    downloadBlob(new Blob([result], { type: 'text/plain' }), `${name}.dart`)
  }, [result, rootName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON sample</Label>
        <Textarea
          id="json-input"
          value={json}
          onChange={(e) => setJson(e.target.value)}
          placeholder='{"name": "Ada", "age": 36, "tags": ["math", "code"]}'
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="root-name">Root class name</Label>
        <Input
          id="root-name"
          value={rootName}
          onChange={(e) => setRootName(e.target.value)}
          placeholder="MyModel"
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        <Sparkles className="mr-2 h-4 w-4" />
        Generate Dart
      </Button>
      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <FileJson2 className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Generated classes</span>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-xs leading-relaxed">
            <code>{result}</code>
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download .dart
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
