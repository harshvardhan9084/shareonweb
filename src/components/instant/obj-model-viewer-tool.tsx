'use client'

// OBJ Viewer Studio — loads Wavefront OBJ meshes with optional MTL materials,
// renders them on a WebGL canvas with orbit controls, reports geometry stats,
// and saves PNG snapshots. All processing happens on this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { renderMode: 'shaded' as 'shaded' | 'wireframe' }

interface ObjStats {
  vertices: number
  edges: number
  faces: number
  materials: string[]
  groups: string[]
}

export function ObjModelViewerTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [objText, setObjText] = useState('')
  const [mtlText, setMtlText] = useState('')
  const [stats, setStats] = useState<ObjStats | null>(null)
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('obj-model-viewer', DEFAULTS)
  const glRef = useRef<WebGLRenderingContext | null>(null)
  const rotationRef = useRef({ x: -0.6, y: 0.8 })
  const isDraggingRef = useRef(false)
  const lastMouseRef = useRef({ x: 0, y: 0 })

  const parseObj = useCallback((text: string): { positions: number[], indices: number[], groups: string[], materials: string[] } => {
    const positions: number[] = []
    const indices: number[] = []
    const groups: string[] = []
    const materials: string[] = []
    let currentGroup = 'default'
    const lineRegex = /^\s*([a-zA-Z]+)\s+(.+)$/
    for (const line of text.split('\n')) {
      const m = line.match(lineRegex)
      if (!m) continue
      const [_, cmd, rest] = m
      if (cmd === 'v') {
        const parts = rest.trim().split(/\s+/)
        if (parts.length >= 3) {
          positions.push(parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2]))
        }
      } else if (cmd === 'f') {
        const parts = rest.trim().split(/\s+/)
        const faceIndices = parts.map((p) => {
          const idx = parseInt(p.split('/')[0], 10)
          return idx > 0 ? idx - 1 : positions.length / 3 + idx
        })
        if (faceIndices.length >= 3) {
          for (let i = 1; i < faceIndices.length - 1; i++) {
            indices.push(faceIndices[0], faceIndices[i], faceIndices[i + 1])
          }
        }
      } else if (cmd === 'g') {
        currentGroup = rest.trim().split(/\s+/)[0] || 'default'
        if (!groups.includes(currentGroup)) groups.push(currentGroup)
      } else if (cmd === 'usemtl') {
        const mat = rest.trim()
        if (mat && !materials.includes(mat)) materials.push(mat)
      }
    }
    return { positions, indices, groups, materials }
  }, [])

  const parseMtl = useCallback((text: string): string[] => {
    const materials: string[] = []
    for (const line of text.split('\n')) {
      if (/^\s*newmtl\s+/.test(line)) {
        const name = line.trim().split(/\s+/)[1]
        if (name && !materials.includes(name)) materials.push(name)
      }
    }
    return materials
  }, [])

  const setupGL = useCallback((positions: number[], indices: number[]) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl') as WebGLRenderingContext | null
    if (!gl) {
      toast.error('WebGL is not supported in this browser.')
      return
    }
    glRef.current = gl

    const vsSrc = `
      attribute vec3 aPosition;
      uniform mat4 uModel;
      uniform mat4 uView;
      uniform mat4 uProj;
      void main() {
        gl_Position = uProj * uView * uModel * vec4(aPosition, 1.0);
      }
    `
    const fsSrc = `
      precision mediump float;
      uniform float uWireframe;
      void main() {
        vec3 color = mix(vec3(0.7, 0.8, 0.9), vec3(0.2, 0.3, 0.4), uWireframe);
        gl_FragColor = vec4(color, 1.0);
      }
    `

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(shader)
        gl.deleteShader(shader)
        throw new Error(info || 'Shader compile error')
      }
      return shader
    }

    try {
      const vs = compile(gl.VERTEX_SHADER, vsSrc)
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc)
      const program = gl.createProgram()!
      gl.attachShader(program, vs)
      gl.attachShader(program, fs)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error('Program link error')
      }
      gl.useProgram(program)

      const buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW)

      const indexBuffer = gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)

      const aPos = gl.getAttribLocation(program, 'aPosition')
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0)

      const uModel = gl.getUniformLocation(program, 'uModel')
      const uView = gl.getUniformLocation(program, 'uView')
      const uProj = gl.getUniformLocation(program, 'uProj')
      const uWire = gl.getUniformLocation(program, 'uWireframe')

      // Compute bounding box for centering
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity
      for (let i = 0; i < positions.length; i += 3) {
        minX = Math.min(minX, positions[i])
        maxX = Math.max(maxX, positions[i])
        minY = Math.min(minY, positions[i + 1])
        maxY = Math.max(maxY, positions[i + 1])
        minZ = Math.min(minZ, positions[i + 2])
        maxZ = Math.max(maxZ, positions[i + 2])
      }
      const cx = (minX + maxX) / 2
      const cy = (minY + maxY) / 2
      const cz = (minZ + maxZ) / 2
      const size = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.001)
      const scale = 2 / size

      const render = () => {
        const canvasW = canvas.clientWidth
        const canvasH = canvas.clientHeight
        if (canvas.width !== canvasW) canvas.width = canvasW
        if (canvas.height !== canvasH) canvas.height = canvasH
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0.92, 0.94, 0.96, 1)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.enable(gl.DEPTH_TEST)

        const r = rotationRef.current
        const model = new Float32Array([
          Math.cos(r.y), 0, Math.sin(r.y), 0,
          0, 1, 0, 0,
          -Math.sin(r.y), 0, Math.cos(r.y), 0,
          0, 0, 0, 1
        ])
        const rotX = new Float32Array([
          1, 0, 0, 0,
          0, Math.cos(r.x), -Math.sin(r.x), 0,
          0, Math.sin(r.x), Math.cos(r.x), 0,
          0, 0, 0, 1
        ])
        const modelFinal = new Float32Array(16)
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) {
            let sum = 0
            for (let k = 0; k < 4; k++) {
              sum += model[i * 4 + k] * rotX[k * 4 + j]
            }
            modelFinal[i * 4 + j] = sum
          }
        }
        const translate = new Float32Array([
          scale, 0, 0, 0,
          0, scale, 0, 0,
          0, 0, scale, 0,
          -cx * scale, -cy * scale, -cz * scale, 1
        ])
        const modelFull = new Float32Array(16)
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) {
            let sum = 0
            for (let k = 0; k < 4; k++) {
              sum += translate[i * 4 + k] * modelFinal[k * 4 + j]
            }
            modelFull[i * 4 + j] = sum
          }
        }

        const view = new Float32Array([
          1, 0, 0, 0,
          0, 1, 0, 0,
          0, 0, 1, 0,
          0, 0, -3, 1
        ])
        const aspect = canvas.width / Math.max(canvas.height, 1)
        const fov = 60 * Math.PI / 180
        const near = 0.1
        const far = 100
        const f = 1 / Math.tan(fov / 2)
        const proj = new Float32Array([
          f / aspect, 0, 0, 0,
          0, f, 0, 0,
          0, 0, (far + near) / (near - far), -1,
          0, 0, (2 * far * near) / (near - far), 0
        ])

        gl.uniformMatrix4fv(uModel, false, modelFull)
        gl.uniformMatrix4fv(uView, false, view)
        gl.uniformMatrix4fv(uProj, false, proj)
        gl.uniform1f(uWire, settings.renderMode === 'wireframe' ? 1 : 0)

        if (settings.renderMode === 'wireframe') {
          gl.drawElements(gl.LINES, indices.length, gl.UNSIGNED_SHORT, 0)
        } else {
          gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)
        }
        requestAnimationFrame(render)
      }
      render()
    } catch (e) {
      toast.error('Failed to initialize WebGL rendering.')
    }
  }, [settings.renderMode])

  const loadObj = useCallback((text: string, mtl: string) => {
    const parsed = parseObj(text)
    const mtlMats = mtl ? parseMtl(mtl) : []
    const allMats = Array.from(new Set([...parsed.materials, ...mtlMats]))
    if (parsed.positions.length === 0 || parsed.indices.length === 0) {
      toast.error('No valid mesh data found in this OBJ file.')
      return
    }
    const edgeSet = new Set<string>()
    for (let i = 0; i < parsed.indices.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = parsed.indices[i + j]
        const b = parsed.indices[i + ((j + 1) % 3)]
        const key = a < b ? `${a}-${b}` : `${b}-${a}`
        edgeSet.add(key)
      }
    }
    setStats({
      vertices: parsed.positions.length / 3,
      edges: edgeSet.size,
      faces: parsed.indices.length / 3,
      materials: allMats,
      groups: parsed.groups.length > 0 ? parsed.groups : ['default'],
    })
    setObjText(text)
    setMtlText(mtl)
    setupGL(parsed.positions, parsed.indices)
  }, [parseObj, parseMtl, setupGL])

  const handleFiles = useCallback((files: File[]) => {
    if (files.length === 0) return
    const objFile = files.find((f) => f.name.toLowerCase().endsWith('.obj'))
    const mtlFile = files.find((f) => f.name.toLowerCase().endsWith('.mtl'))
    if (!objFile) {
      toast.error('Please choose a .obj file.')
      return
    }
    setFileName(objFile.name)
    const readText = (file: File) => new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
      reader.readAsText(file)
    })
    Promise.all([readText(objFile), mtlFile ? readText(mtlFile) : Promise.resolve('')]).then(([obj, mtl]) => {
      loadObj(obj, mtl)
    })
  }, [loadObj])

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    isDraggingRef.current = true
    lastMouseRef.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDraggingRef.current) return
    const dx = e.clientX - lastMouseRef.current.x
    const dy = e.clientY - lastMouseRef.current.y
    lastMouseRef.current = { x: e.clientX, y: e.clientY }
    rotationRef.current.y += dx * 0.01
    rotationRef.current.x += dy * 0.01
    rotationRef.current.x = Math.max(-1.5, Math.min(1.5, rotationRef.current.x))
  }, [])

  const handleCanvasMouseUp = useCallback(() => {
    isDraggingRef.current = false
  }, [])

  const handleSnapshot = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Load a model first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the snapshot.')
        return
      }
      const base = fileName.replace(/\.obj$/i, '') || 'model'
      downloadBlob(blob, `${base}-view.png`)
      toast.success('Snapshot saved.')
    }, 'image/png')
  }, [fileName])

  useEffect(() => {
    return () => {
      if (glRef.current) {
        const gl = glRef.current
        const ext = gl.getExtension('WEBGL_lose_context')
        ext?.loseContext()
      }
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The OBJ file is parsed and rendered entirely in this tab — nothing leaves your device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an OBJ file here"
        hint="You can also include a matching .mtl file"
        accept=".obj,.mtl"
        multiple={true}
      />
      <div className="space-y-2">
        <Label htmlFor="mode-select">Render mode</Label>
        <Select value={settings.renderMode} onValueChange={(v) => set({ renderMode: v as 'shaded' | 'wireframe' })}>
          <SelectTrigger id="mode-select" className="min-h-11">
            <SelectValue placeholder="Render mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="shaded">Shaded</SelectItem>
            <SelectItem value="wireframe">Wireframe</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="relative overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          className="h-72 w-full cursor-grab active:cursor-grabbing sm:h-96"
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
          aria-label="3D model viewport"
        />
      </div>
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-border bg-background p-3">
            <div className="text-xs text-muted-foreground">Vertices</div>
            <div className="text-lg font-semibold">{stats.vertices.toLocaleString()}</div>
          </div>
          <div className="rounded-md border border-border bg-background p-3">
            <div className="text-xs text-muted-foreground">Edges</div>
            <div className="text-lg font-semibold">{stats.edges.toLocaleString()}</div>
          </div>
          <div className="rounded-md border border-border bg-background p-3">
            <div className="text-xs text-muted-foreground">Faces</div>
            <div className="text-lg font-semibold">{stats.faces.toLocaleString()}</div>
          </div>
          <div className="rounded-md border border-border bg-background p-3">
            <div className="text-xs text-muted-foreground">Materials</div>
            <div className="text-lg font-semibold">{stats.materials.length}</div>
          </div>
        </div>
      )}
      {stats && stats.groups.length > 0 && (
        <div className="space-y-1">
          <Label>Groups</Label>
          <div className="flex flex-wrap gap-2">
            {stats.groups.map((g) => (
              <span key={g} className="rounded-full border border-border px-3 py-1 text-xs">{g}</span>
            ))}
          </div>
        </div>
      )}
      {stats && stats.materials.length > 0 && (
        <div className="space-y-1">
          <Label>Materials</Label>
          <div className="flex flex-wrap gap-2">
            {stats.materials.map((m) => (
              <span key={m} className="rounded-full border border-border px-3 py-1 text-xs">{m}</span>
            ))}
          </div>
        </div>
      )}
      <Button onClick={handleSnapshot} className="min-h-11 w-full sm:w-auto" disabled={!stats}>
        Save PNG snapshot
      </Button>
    </div>
  )
}
