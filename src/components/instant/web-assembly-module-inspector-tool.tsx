'use client'

// WASM Module Inspector — parses a WebAssembly binary file in the browser,
// lists its sections, imports, exports, and decompiles function bodies into
// mnemonics. All parsing uses plain browser APIs and typed arrays.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useFilePick, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sigStyle: 'ts' }

interface SectionInfo {
  name: string
  start: number
  end: number
}

interface ImportInfo {
  module: string
  field: string
  kind: string
  detail: string
}

interface ExportInfo {
  name: string
  kind: string
  index: number
}

interface FuncInfo {
  index: number
  signature: string
  instructions: string[]
}

const SECTION_NAMES = ['custom', 'type', 'import', 'function', 'table', 'memory', 'global', 'export', 'start', 'element', 'code', 'data', 'datacount']

function readVarUint(bytes: Uint8Array, pos: number): { value: number; next: number } {
  let result = 0
  let shift = 0
  let i = pos
  while (i < bytes.length) {
    const b = bytes[i]
    result |= (b & 0x7f) << shift
    i++
    if ((b & 0x80) === 0) break
    shift += 7
  }
  return { value: result >>> 0, next: i }
}

function readName(bytes: Uint8Array, pos: number): { value: string; next: number } {
  const len = readVarUint(bytes, pos)
  const end = len.next + len.value
  const value = new TextDecoder().decode(bytes.slice(len.next, end))
  return { value, next: end }
}

const VAL_TYPES: Record<number, string> = { 0x7f: 'i32', 0x7e: 'i64', 0x7d: 'f32', 0x7c: 'f64', 0x7b: 'v128', 0x70: 'funcref', 0x6f: 'externref' }

const OP_NAMES: Record<number, string> = {
  0x00: 'unreachable', 0x01: 'nop', 0x02: 'block', 0x03: 'loop', 0x04: 'if',
  0x05: 'else', 0x0b: 'end', 0x0c: 'br', 0x0d: 'br_if', 0x0e: 'br_table',
  0x0f: 'return', 0x10: 'call', 0x11: 'call_indirect', 0x1a: 'drop', 0x1b: 'select',
  0x20: 'local.get', 0x21: 'local.set', 0x22: 'local.tee', 0x23: 'global.get', 0x24: 'global.set',
  0x28: 'i32.load', 0x29: 'i64.load', 0x2a: 'f32.load', 0x2b: 'f64.load',
  0x41: 'i32.const', 0x42: 'i64.const', 0x43: 'f32.const', 0x44: 'f64.const',
  0x45: 'i32.eqz', 0x46: 'i32.eq', 0x47: 'i32.ne', 0x48: 'i32.lt_s', 0x49: 'i32.lt_u',
  0x4a: 'i32.gt_s', 0x4b: 'i32.gt_u', 0x4c: 'i32.le_s', 0x4d: 'i32.le_u',
  0x4e: 'i32.ge_s', 0x4f: 'i32.ge_u', 0x50: 'i64.eqz', 0x51: 'i64.eq',
  0x52: 'i64.ne', 0x53: 'i64.lt_s', 0x54: 'i64.lt_u', 0x55: 'i64.gt_s',
  0x56: 'i64.gt_u', 0x57: 'i64.le_s', 0x58: 'i64.le_u', 0x59: 'i64.ge_s',
  0x5a: 'i64.ge_u', 0x5b: 'f32.eq', 0x5c: 'f32.ne', 0x5d: 'f32.lt',
  0x5e: 'f32.gt', 0x5f: 'f32.le', 0x60: 'f32.ge', 0x61: 'f64.eq',
  0x62: 'f64.ne', 0x63: 'f64.lt', 0x64: 'f64.gt', 0x65: 'f64.le',
  0x66: 'f64.ge', 0x67: 'i32.clz', 0x68: 'i32.ctz', 0x69: 'i32.popcnt',
  0x6a: 'i32.add', 0x6b: 'i32.sub', 0x6c: 'i32.mul', 0x6d: 'i32.div_s',
  0x6e: 'i32.div_u', 0x6f: 'i32.rem_s', 0x70: 'i32.rem_u', 0x71: 'i32.and',
  0x72: 'i32.or', 0x73: 'i32.xor', 0x74: 'i32.shl', 0x75: 'i32.shr_s',
  0x76: 'i32.shr_u', 0x77: 'i32.rotl', 0x78: 'i32.rotr', 0x79: 'i64.clz',
  0x7a: 'i64.ctz', 0x7b: 'i64.popcnt', 0x7c: 'i64.add', 0x7d: 'i64.sub',
  0x7e: 'i64.mul', 0x7f: 'i64.div_s', 0x80: 'i64.div_u', 0x81: 'i64.rem_s',
  0x82: 'i64.rem_u', 0x83: 'i64.and', 0x84: 'i64.or', 0x85: 'i64.xor',
  0x86: 'i64.shl', 0x87: 'i64.shr_s', 0x88: 'i64.shr_u', 0x89: 'i64.rotl',
  0x8a: 'i64.rotr', 0x8b: 'f32.abs', 0x8c: 'f32.neg', 0x8d: 'f32.ceil',
  0x8e: 'f32.floor', 0x8f: 'f32.trunc', 0x90: 'f32.nearest', 0x91: 'f32.sqrt',
  0x92: 'f32.add', 0x93: 'f32.sub', 0x94: 'f32.mul', 0x95: 'f32.div',
  0x96: 'f32.min', 0x97: 'f32.max', 0x98: 'f32.copysign', 0x99: 'f64.abs',
  0x9a: 'f64.neg', 0x9b: 'f64.ceil', 0x9c: 'f64.floor', 0x9d: 'f64.trunc',
  0x9e: 'f64.nearest', 0x9f: 'f64.sqrt', 0xa0: 'f64.add', 0xa1: 'f64.sub',
  0xa2: 'f64.mul', 0xa3: 'f64.div', 0xa4: 'f64.min', 0xa5: 'f64.max',
  0xa6: 'f64.copysign', 0xa7: 'i32.wrap_i64', 0xa8: 'i32.trunc_f32_s', 0xa9: 'i32.trunc_f32_u',
  0xaa: 'i32.trunc_f64_s', 0xab: 'i32.trunc_f64_u', 0xac: 'i64.extend_i32_s', 0xad: 'i64.extend_i32_u',
  0xae: 'i64.trunc_f32_s', 0xaf: 'i64.trunc_f32_u', 0xb0: 'i64.trunc_f64_s', 0xb1: 'i64.trunc_f64_u',
  0xb2: 'f32.convert_i32_s', 0xb3: 'f32.convert_i32_u', 0xb4: 'f32.convert_i64_s', 0xb5: 'f32.convert_i64_u',
  0xb6: 'f32.demote_f64', 0xb7: 'f64.convert_i32_s', 0xb8: 'f64.convert_i32_u', 0xb9: 'f64.convert_i64_s',
  0xba: 'f64.convert_i64_u', 0xbb: 'f64.promote_f32', 0xbc: 'i32.reinterpret_f32', 0xbd: 'i64.reinterpret_f64',
  0xbe: 'f32.reinterpret_i32', 0xbf: 'f64.reinterpret_i64', 0xc0: 'i32.extend8_s', 0xc1: 'i32.extend16_s',
  0xc2: 'i64.extend8_s', 0xc3: 'i64.extend16_s', 0xc4: 'i64.extend32_s'
}

function decodeValType(b: number): string {
  return VAL_TYPES[b] ?? `0x${b.toString(16)}`
}

function parseTypeSection(bytes: Uint8Array, start: number, end: number): Map<number, { params: string[]; results: string[] }> {
  const map = new Map<number, { params: string[]; results: string[] }>()
  let pos = start
  const count = readVarUint(bytes, pos).value
  pos = readVarUint(bytes, pos).next
  for (let i = 0; i < count && pos < end; i++) {
    const form = bytes[pos]
    pos++
    if (form !== 0x60) { pos++; continue }
    const pCount = readVarUint(bytes, pos).value
    pos = readVarUint(bytes, pos).next
    const params: string[] = []
    for (let j = 0; j < pCount && pos < end; j++) {
      params.push(decodeValType(bytes[pos]))
      pos++
    }
    const rCount = readVarUint(bytes, pos).value
    pos = readVarUint(bytes, pos).next
    const results: string[] = []
    for (let j = 0; j < rCount && pos < end; j++) {
      results.push(decodeValType(bytes[pos]))
      pos++
    }
    map.set(i, { params, results })
  }
  return map
}

function formatSignature(params: string[], results: string[], style: string): string {
  if (style === 'c') {
    const ret = results.length > 0 ? results.join(', ') : 'void'
    return `${ret} (${params.join(', ')})`
  }
  const ret = results.length > 0 ? results.join(', ') : 'void'
  return `(${params.join(', ')}) => ${ret}`
}

function parseFunctionSection(bytes: Uint8Array, start: number, end: number): number[] {
  const out: number[] = []
  let pos = start
  const count = readVarUint(bytes, pos).value
  pos = readVarUint(bytes, pos).next
  for (let i = 0; i < count && pos < end; i++) {
    const typeIdx = readVarUint(bytes, pos).value
    pos = readVarUint(bytes, pos).next
    out.push(typeIdx)
  }
  return out
}

function parseImportSection(bytes: Uint8Array, start: number, end: number): ImportInfo[] {
  const out: ImportInfo[] = []
  let pos = start
  const count = readVarUint(bytes, pos).value
  pos = readVarUint(bytes, pos).next
  for (let i = 0; i < count && pos < end; i++) {
    const moduleName = readName(bytes, pos)
    pos = moduleName.next
    const field = readName(bytes, pos)
    pos = field.next
    const kind = bytes[pos]
    pos++
    let detail = ''
    if (kind === 0x00 || kind === 0x01) {
      const idx = readVarUint(bytes, pos).value
      pos = readVarUint(bytes, pos).next
      detail = `type ${idx}`
    } else if (kind === 0x02 || kind === 0x03) {
      const limits = bytes[pos]
      pos++
      const min = readVarUint(bytes, pos).value
      pos = readVarUint(bytes, pos).next
      detail = `min ${min}`
      if ((limits & 0x01) !== 0) {
        const max = readVarUint(bytes, pos).value
        pos = readVarUint(bytes, pos).next
        detail += `, max ${max}`
      }
    } else if (kind === 0x04) {
      const valType = decodeValType(bytes[pos])
      pos++
      detail = valType
    }
    out.push({ module: moduleName.value, field: field.value, kind: ['function', 'table', 'memory', 'global'][kind] ?? `kind ${kind}`, detail })
  }
  return out
}

function parseExportSection(bytes: Uint8Array, start: number, end: number): ExportInfo[] {
  const out: ExportInfo[] = []
  let pos = start
  const count = readVarUint(bytes, pos).value
  pos = readVarUint(bytes, pos).next
  for (let i = 0; i < count && pos < end; i++) {
    const name = readName(bytes, pos)
    pos = name.next
    const kind = bytes[pos]
    pos++
    const index = readVarUint(bytes, pos).value
    pos = readVarUint(bytes, pos).next
    out.push({ name: name.value, kind: ['function', 'table', 'memory', 'global'][kind] ?? `kind ${kind}`, index })
  }
  return out
}

function parseWasm(bytes: Uint8Array, sigStyle: string) {
  const sections: SectionInfo[] = []
  const imports: ImportInfo[] = []
  const exports: ExportInfo[] = []
  let typeMap = new Map<number, { params: string[]; results: string[] }>()
  let funcTypeIdx: number[] = []
  const funcs: FuncInfo[] = []
  let memoryInfo = ''
  let tableInfo = ''

  let pos = 8 // skip magic + version
  while (pos < bytes.length) {
    const id = bytes[pos]
    pos++
    const size = readVarUint(bytes, pos).value
    pos = readVarUint(bytes, pos).next
    const start = pos
    const end = pos + size
    const name = SECTION_NAMES[id] ?? `section_${id}`
    sections.push({ name, start, end })
    if (id === 1) typeMap = parseTypeSection(bytes, start, end)
    else if (id === 2) imports.push(...parseImportSection(bytes, start, end))
    else if (id === 3) funcTypeIdx = parseFunctionSection(bytes, start, end)
    else if (id === 5) exports.push(...parseExportSection(bytes, start, end))
    else if (id === 6) {
      const bodyStart = start
      let p = start
      const count = readVarUint(bytes, p).value
      p = readVarUint(bytes, p).next
      for (let i = 0; i < count && p < end; i++) {
        const size2 = readVarUint(bytes, p).value
        p = readVarUint(bytes, p).next
        const fnBodyEnd = p + size2
        const localsCount = readVarUint(bytes, p).value
        p = readVarUint(bytes, p).next
        let localDecls = 0
        for (let j = 0; j < localsCount && p < fnBodyEnd; j++) {
          const n = readVarUint(bytes, p).value
          p = readVarUint(bytes, p).next
          p++
          localDecls += n
        }
        const instructions: string[] = []
        instructions.push(`(local x${localDecls})`)
        while (p < fnBodyEnd) {
          const op = bytes[p]
          p++
          if (op === 0x0b) { instructions.push('end'); break }
          const opName = OP_NAMES[op] ?? `op_0x${op.toString(16)}`
          let line = opName
          if (op === 0x41 || op === 0x42) {
            const v = readVarUint(bytes, p)
            p = v.next
            line += ` ${v.value}`
          } else if (op === 0x43 || op === 0x44) {
            const len = op === 0x43 ? 4 : 8
            const dv = new DataView(bytes.buffer, bytes.byteOffset + p, len)
            const v = op === 0x43 ? dv.getFloat32(0, true) : dv.getFloat64(0, true)
            p += len
            line += ` ${v}`
          } else if (op === 0x10 || op === 0x11 || op === 0x20 || op === 0x21 || op === 0x22 || op === 0x23 || op === 0x24) {
            const idx = readVarUint(bytes, p).value
            p = readVarUint(bytes, p).next
            if (op === 0x11) {
              p = readVarUint(bytes, p).next
              p++
            }
            line += ` ${idx}`
          } else if (op === 0x02 || op === 0x03 || op === 0x04) {
            p++
          } else if (op === 0x0c || op === 0x0d) {
            const idx = readVarUint(bytes, p).value
            p = readVarUint(bytes, p).next
            line += ` ${idx}`
          } else if (op === 0x0e) {
            const count2 = readVarUint(bytes, p).value
            p = readVarUint(bytes, p).next
            for (let j = 0; j < count2; j++) p = readVarUint(bytes, p).next
          } else if (op >= 0x28 && op <= 0x3e) {
            const align = readVarUint(bytes, p).value
            p = readVarUint(bytes, p).next
            const offset = readVarUint(bytes, p).value
            p = readVarUint(bytes, p).next
            line += ` align=${align} offset=${offset}`
          }
          instructions.push(line)
        }
        p = fnBodyEnd
        const typeIdx = funcTypeIdx[i] ?? 0
        const sig = typeMap.get(typeIdx)
        const sigText = sig ? formatSignature(sig.params, sig.results, sigStyle) : `type ${typeIdx}`
        funcs.push({ index: i, signature: sigText, instructions })
      }
    }
    else if (id === 4) {
      const count = readVarUint(bytes, start).value
      let p = readVarUint(bytes, start).next
      for (let i = 0; i < count && p < end; i++) {
        const limits = bytes[p]
        p++
        const min = readVarUint(bytes, p).value
        p = readVarUint(bytes, p).next
        let s = `min ${min}`
        if ((limits & 0x01) !== 0) {
          const max = readVarUint(bytes, p).value
          p = readVarUint(bytes, p).next
          s += `, max ${max}`
        }
        tableInfo = s
      }
    }
    else if (id === 5) {
      const count = readVarUint(bytes, start).value
      let p = readVarUint(bytes, start).next
      for (let i = 0; i < count && p < end; i++) {
        const limits = bytes[p]
        p++
        const min = readVarUint(bytes, p).value
        p = readVarUint(bytes, p).next
        let s = `min ${min}`
        if ((limits & 0x01) !== 0) {
          const max = readVarUint(bytes, p).value
          p = readVarUint(bytes, p).next
          s += `, max ${max}`
        }
        memoryInfo = s
      }
    }
    pos = end
  }

  return { sections, imports, exports, funcs, memoryInfo, tableInfo }
}

export function WebAssemblyModuleInspectorTool() {
  const [sections, setSections] = useState<SectionInfo[]>([])
  const [imports, setImports] = useState<ImportInfo[]>([])
  const [exports, setExports] = useState<ExportInfo[]>([])
  const [funcs, setFuncs] = useState<FuncInfo[]>([])
  const [memoryInfo, setMemoryInfo] = useState('')
  const [tableInfo, setTableInfo] = useState('')
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('web-assembly-module-inspector', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    file.arrayBuffer().then((buf) => {
      const bytes = new Uint8Array(buf)
      if (bytes.length < 8 || bytes[0] !== 0x00 || bytes[1] !== 0x61 || bytes[2] !== 0x73 || bytes[3] !== 0x6d) {
        toast.error('That file is not a valid WASM binary.')
        return
      }
      try {
        const result = parseWasm(bytes, settings.sigStyle)
        setSections(result.sections)
        setImports(result.imports)
        setExports(result.exports)
        setFuncs(result.funcs)
        setMemoryInfo(result.memoryInfo)
        setTableInfo(result.tableInfo)
      } catch {
        toast.error('Could not parse this WASM binary.')
      }
    })
  }, [settings.sigStyle])

  const { pick, input } = useFilePick('.wasm', false, false, handleFiles)

  const copySignature = useCallback((sig: string) => {
    copyWithFeedback(sig)
  }, [])

  const handleClear = useCallback(() => {
    setSections([])
    setImports([])
    setExports([])
    setFuncs([])
    setMemoryInfo('')
    setTableInfo('')
    setFileName('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The .wasm file is parsed in this tab with typed arrays. Nothing leaves your device." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label>WASM file</Label>
          <div className="flex gap-2">
            <Button onClick={pick} className="min-h-11 flex-1">Choose .wasm</Button>
            <TwoStepClear question="Clear all WASM data?" onErase={handleClear} />
          </div>
          {fileName && <p className="text-sm text-muted-foreground">{fileName}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="sig-style">Signature style</Label>
          <Select value={settings.sigStyle} onValueChange={(v) => set({ sigStyle: v })}>
            <SelectTrigger id="sig-style" className="min-h-11 w-full sm:w-48">
              <SelectValue placeholder="Style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ts">TypeScript</SelectItem>
              <SelectItem value="c">C-style</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {input}
      {sections.length > 0 && (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-md border p-3">
              <p className="text-sm font-medium">Memory</p>
              <p className="text-sm text-muted-foreground">{memoryInfo || 'none'}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-sm font-medium">Table</p>
              <p className="text-sm text-muted-foreground">{tableInfo || 'none'}</p>
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Sections</h3>
            <ScrollArea className="h-40 rounded-md border">
              <div className="space-y-1 p-3">
                {sections.map((s, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span>{s.name}</span>
                    <span className="text-muted-foreground">0x{s.start.toString(16)} – 0x{s.end.toString(16)}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
          {imports.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium">Imports</h3>
              <ScrollArea className="h-40 rounded-md border">
                <div className="space-y-1 p-3">
                  {imports.map((imp, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge variant="secondary">{imp.kind}</Badge>
                      <span>{imp.module}.{imp.field}</span>
                      <span className="text-muted-foreground">{imp.detail}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
          {exports.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium">Exports</h3>
              <ScrollArea className="h-40 rounded-md border">
                <div className="space-y-1 p-3">
                  {exports.map((exp, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge variant="secondary">{exp.kind}</Badge>
                      <span>{exp.name}</span>
                      <span className="text-muted-foreground">index {exp.index}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
          {funcs.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-medium">Functions</h3>
              <ScrollArea className="h-80 rounded-md border">
                <div className="space-y-4 p-3">
                  {funcs.map((fn) => (
                    <div key={fn.index} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">func {fn.index}</span>
                        <Button variant="outline" size="sm" className="min-h-11" onClick={() => copySignature(fn.signature)}>Copy sig</Button>
                      </div>
                      <p className="text-sm text-muted-foreground">{fn.signature}</p>
                      <div className="rounded bg-muted p-2">
                        {fn.instructions.map((line, i) => (
                          <p key={i} className="font-mono text-xs">{line}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      )}
    </div>
  )
}