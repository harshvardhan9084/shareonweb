// The hero constellation, prebundled for the browser.
//
// WHY THIS FILE EXISTS: `three` is a ~660 KB source dependency, and compiling
// it inside the Next dev graph pushed the 4 GB sandbox's dev server past the
// OOM line repeatedly (dmesg-confirmed kills, same fragility R10 documented).
// The fix keeps the real three.js — same package, same scene code — but
// bundles it ONCE into a static IIFE at `public/hero-net.iife.js`, which the
// dev compiler never touches and the browser caches. The component loads it
// with a plain script tag.
//
// REBUILD after changing this file (from the repo root):
//   bun build src/standalone/hero-net.ts \
//     --outfile public/hero-net.iife.js --format iife \
//     --global-name HeroNetLib --minify
//
// The scene: a slowly turning share-network constellation — points on a
// jittered Fibonacci sphere, each joined to a few nearest neighbours,
// Pool Cyan satellites and Signal Green edges from the permanent palette
// (brighter steps on dark paper, exactly like the BrandMark), pointer
// parallax, paused when off-screen or when the tab hides. Reduced-motion
// visitors get nothing at all: the component never loads this file.

import * as THREE from 'three'

export interface HeroNetOptions {
  dark: boolean
}

export function mountHeroNet(canvas: HTMLCanvasElement, options: HeroNetOptions) {
  const parent = canvas.parentElement
  if (!parent) return () => {}

  const NODE = options.dark ? '#2ab3d6' : '#079fc2'
  const EDGE = options.dark ? '#1cab8d' : '#00866d'

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.z = 13.5

  const isSmall = window.innerWidth < 640
  const count = isSmall ? 56 : 96
  const radius = 4.6

  // Nodes: a Fibonacci sphere with a little jitter — even, organic spread.
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const nodeColor = new THREE.Color(NODE)
  const edgeColor = new THREE.Color(EDGE)
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    const jitter = 0.82 + Math.random() * 0.36
    positions[i * 3] = Math.cos(theta) * r * radius * jitter
    positions[i * 3 + 1] = y * radius * jitter
    positions[i * 3 + 2] = Math.sin(theta) * r * radius * jitter
    // Roughly 2 of 3 nodes cyan, the rest green — echoes the mark.
    const c = Math.random() < 0.68 ? nodeColor : edgeColor
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }

  const pointsGeo = new THREE.BufferGeometry()
  pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  pointsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const points = new THREE.Points(
    pointsGeo,
    new THREE.PointsMaterial({
      size: isSmall ? 0.16 : 0.13,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      depthWrite: false,
    }),
  )
  scene.add(points)

  // Edges: connect each node to its few nearest neighbours — the share
  // network reading, but as a constellation instead of a diagram.
  const linePositions: number[] = []
  const maxDist = 2.35
  const perNode = new Map<number, number>()
  for (let i = 0; i < count; i++) {
    let linked = 0
    for (let j = i + 1; j < count && linked < 3; j++) {
      if ((perNode.get(j) ?? 0) >= 3) continue
      const dx = positions[i * 3] - positions[j * 3]
      const dy = positions[i * 3 + 1] - positions[j * 3 + 1]
      const dz = positions[i * 3 + 2] - positions[j * 3 + 2]
      if (dx * dx + dy * dy + dz * dz < maxDist * maxDist) {
        linePositions.push(
          positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
          positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2],
        )
        perNode.set(j, (perNode.get(j) ?? 0) + 1)
        linked++
      }
    }
  }
  const linesGeo = new THREE.BufferGeometry()
  linesGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(linePositions, 3),
  )
  const lines = new THREE.LineSegments(
    linesGeo,
    new THREE.LineBasicMaterial({
      color: new THREE.Color(EDGE),
      transparent: true,
      opacity: options.dark ? 0.34 : 0.22,
      depthWrite: false,
    }),
  )
  scene.add(lines)

  // Mouse parallax: the constellation leans toward the pointer, lerped by
  // the rotation targets below.
  const mouse = { x: 0, y: 0 }
  const onMouse = (e: MouseEvent) => {
    const rect = canvas.getBoundingClientRect()
    mouse.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    mouse.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
  }
  window.addEventListener('mousemove', onMouse, { passive: true })

  const resize = () => {
    const w = parent.clientWidth
    const h = parent.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(parent)

  // Run only while visible: pause on scroll-away and on hidden tabs.
  let running = true
  const io = new IntersectionObserver((entries) => {
    running = entries.some((en) => en.isIntersecting)
  })
  io.observe(parent)
  const onVis = () => {
    running = !document.hidden
  }
  document.addEventListener('visibilitychange', onVis)

  let raf = 0
  const clock = new THREE.Clock()
  const loop = () => {
    raf = requestAnimationFrame(loop)
    if (!running) return
    const t = clock.getElapsedTime()
    points.rotation.y = t * 0.06 + mouse.x * 0.18
    points.rotation.x = Math.sin(t * 0.11) * 0.08 + mouse.y * 0.12
    lines.rotation.copy(points.rotation)
    renderer.render(scene, camera)
  }
  loop()

  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    ro.disconnect()
    window.removeEventListener('mousemove', onMouse)
    document.removeEventListener('visibilitychange', onVis)
    pointsGeo.dispose()
    linesGeo.dispose()
    points.material.dispose()
    lines.material.dispose()
    renderer.dispose()
  }
}

// Attach the public API onto globalThis as a side effect: Bun's IIFE output
// executes the entry but does not reliably emit the --global-name assignment,
// so the loader script checks for this property instead.
Object.assign(globalThis, {
  HeroNetLib: { mountHeroNet } as { mountHeroNet: typeof mountHeroNet },
})
