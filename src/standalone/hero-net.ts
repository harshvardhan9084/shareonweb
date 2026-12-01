// The landing's 3D layer, prebundled for the browser.
//
// WHY THIS FILE EXISTS: `three` is a ~660 KB source dependency, and compiling
// it inside the Next dev graph pushed the 4 GB sandbox's dev server past the
// OOM line repeatedly (dmesg-confirmed kills, documented since R11). The fix
// keeps the real three.js — same package, same scene code — but bundles it
// ONCE into a static IIFE at `public/hero-net.iife.js`, which the dev
// compiler never touches and the browser caches. The component loads it with
// a plain script tag.
//
// REBUILD after changing this file (from the repo root):
//   bun build src/standalone/hero-net.ts \
//     --outfile public/hero-net.iife.js --format iife \
//     --global-name HeroNetLib --minify
//
// R13 UPGRADE TWO — "it should be visible for both dark and light mode" and
// "there is no three.js!". Three changes:
//
//   1. VISIBILITY: bigger points, full-opacity cores, stronger edge lines
//      and a soft additive glow halo behind every node — the network now
//      reads at a glance instead of hiding in the paper.
//   2. MOTION IS OPTIONAL, PRESENCE IS NOT: the mount takes a `motion`
//      flag. Reduced-motion visitors (and anyone on a device whose OS
//      demands calm) get the constellation as a HOLD-STILL frame — the
//      scene renders once and stops. Art, not animation; the 3D layer is
//      on every device either way. (R11–R12 mystery solved: paint order
//      buried the canvas, see globals.css — html carries the background
//      now, body is transparent.)
//   3. The glow halo shares the node geometry, so it costs no extra CPU
//      per frame and morphs in lockstep for free.

import * as THREE from 'three'

export interface HeroNetOptions {
  dark: boolean
  /** False = render one still frame, no raf loop, no listeners. */
  motion: boolean
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
  camera.position.z = 13.5

  const isSmall = window.innerWidth < 640
  const count = isSmall ? 64 : 110

  // ------------------------------------------------------------------
  // Formations — five target layouts for the same set of nodes. Edges keep
  // their original pairs, so lines stretch through every morph (the network
  // literally becomes each shape).
  // ------------------------------------------------------------------
  const golden = Math.PI * (3 - Math.sqrt(5))

  // 1) The constellation: a jittered Fibonacci sphere (the original scene).
  const sphere = new Float32Array(count * 3)
  const sphereRadius = 4.6
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    const jitter = 0.82 + Math.random() * 0.36
    sphere[i * 3] = Math.cos(theta) * r * sphereRadius * jitter
    sphere[i * 3 + 1] = y * sphereRadius * jitter
    sphere[i * 3 + 2] = Math.sin(theta) * r * sphereRadius * jitter
  }

  // 2) The torus: the share circle — one ring with tube thickness.
  const torus = new Float32Array(count * 3)
  const torusR = 4.1
  const torusr = 1.25
  for (let i = 0; i < count; i++) {
    const u = (i / count) * Math.PI * 2
    const v = golden * i
    const cx = Math.cos(u) * torusR
    const cz = Math.sin(u) * torusR
    torus[i * 3] = cx + Math.cos(u) * Math.cos(v) * torusr
    torus[i * 3 + 1] = Math.sin(v) * torusr
    torus[i * 3 + 2] = cz + Math.sin(u) * Math.cos(v) * torusr
  }

  // 3) The grid: a wavy plane — the catalog laid out.
  const grid = new Float32Array(count * 3)
  const cols = isSmall ? 8 : 11
  const spacing = 1.45
  for (let i = 0; i < count; i++) {
    const gx = (i % cols) - (cols - 1) / 2
    const gz = Math.floor(i / cols) - Math.ceil(count / cols - 1) / 2
    grid[i * 3] = gx * spacing
    grid[i * 3 + 1] = Math.sin(gx * 0.7 + gz * 0.9) * 0.55
    grid[i * 3 + 2] = gz * spacing
  }

  // 4) The double helix: two strands climbing — momentum into the CTA.
  const helix = new Float32Array(count * 3)
  const helixR = 3.1
  for (let i = 0; i < count; i++) {
    const strand = i % 2
    const tY = (i / count) * 9 - 4.5
    const ang = tY * 0.85 + strand * Math.PI
    helix[i * 3] = Math.cos(ang) * helixR + (strand === 0 ? 0.35 : -0.35)
    helix[i * 3 + 1] = tY
    helix[i * 3 + 2] = Math.sin(ang) * helixR
  }

  // 5) The starfield: wide, calm spread before the fade.
  const stars = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    const spread = 8 + ((i * 37) % 41) / 41 * 6
    stars[i * 3] = Math.cos(theta) * r * spread
    stars[i * 3 + 1] = y * spread
    stars[i * 3 + 2] = Math.sin(theta) * r * spread * 0.7 - 3
  }

  const FORMATIONS = [sphere, torus, grid, helix, stars]
  // Scroll windows: [start, holdStart, nextStart] — each formation holds
  // itself, then morphs into the next across the second half of its window.
  const STOPS = [0, 0.18, 0.4, 0.62, 0.82, 1.01]

  // Current + target positions and the per-node wobble phase.
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const phases = new Float32Array(count)
  for (let i = 0; i < count; i++) phases[i] = Math.random() * Math.PI * 2

  // Roughly 2 of 3 nodes cyan, the rest green — echoes the mark.
  const nodeColor = new THREE.Color(NODE)
  const edgeColor = new THREE.Color(EDGE)
  for (let i = 0; i < count; i++) {
    const c = Math.random() < 0.68 ? nodeColor : edgeColor
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  positions.set(sphere)

  const pointsGeo = new THREE.BufferGeometry()
  pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  pointsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const pointsMat = new THREE.PointsMaterial({
    size: isSmall ? 0.22 : 0.185,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    sizeAttenuation: true,
    depthWrite: false,
  })
  const points = new THREE.Points(pointsGeo, pointsMat)
  scene.add(points)

  // The glow halo: same geometry, same morph, bigger + fainter points — a
  // soft halo behind every node that makes the network read as LIGHT rather
  // than as scattered pixels (R13 visibility pass).
  const glowMat = new THREE.PointsMaterial({
    size: isSmall ? 0.62 : 0.52,
    vertexColors: true,
    transparent: true,
    opacity: options.dark ? 0.3 : 0.22,
    sizeAttenuation: true,
    depthWrite: false,
  })
  const glow = new THREE.Points(pointsGeo, glowMat)
  scene.add(glow)

  // Edges: connect each node to its few nearest neighbours on the SPHERE —
  // those pairs then stretch through every later formation.
  const linePositions: number[] = []
  const maxDist = 2.35
  const perNode = new Map<number, number>()
  for (let i = 0; i < count; i++) {
    let linked = 0
    for (let j = i + 1; j < count && linked < 3; j++) {
      if ((perNode.get(j) ?? 0) >= 3) continue
      const dx = sphere[i * 3] - sphere[j * 3]
      const dy = sphere[i * 3 + 1] - sphere[j * 3 + 1]
      const dz = sphere[i * 3 + 2] - sphere[j * 3 + 2]
      if (dx * dx + dy * dy + dz * dz < maxDist * maxDist) {
        linePositions.push(i, j)
        perNode.set(j, (perNode.get(j) ?? 0) + 1)
        linked++
      }
    }
  }
  // Store as index pairs; the buffer is rewritten from live positions.
  const linesGeo = new THREE.BufferGeometry()
  const lineBuf = new Float32Array(linePositions.length * 2 * 3)
  linesGeo.setAttribute('position', new THREE.BufferAttribute(lineBuf, 3))
  const lineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(EDGE),
    transparent: true,
    opacity: options.dark ? 0.46 : 0.36,
    depthWrite: false,
  })
  const lines = new THREE.LineSegments(linesGeo, lineMat)
  scene.add(lines)

  const writeLines = () => {
    for (let e = 0; e < linePositions.length; e += 2) {
      const a = linePositions[e] * 3
      const b = linePositions[e + 1] * 3
      const o = (e / 2) * 6
      lineBuf[o] = positions[a]
      lineBuf[o + 1] = positions[a + 1]
      lineBuf[o + 2] = positions[a + 2]
      lineBuf[o + 3] = positions[b]
      lineBuf[o + 4] = positions[b + 1]
      lineBuf[o + 5] = positions[b + 2]
    }
    ;(linesGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
  }

  // Pointer parallax (window-level: the canvas ignores pointer events) and
  // the click pulse that ripples through the nearest nodes — interaction
  // only when motion is on; a still frame has nothing to parallax.
  const mouse = { x: 0, y: 0 }
  const onMouse = (e: MouseEvent) => {
    mouse.x = (e.clientX / window.innerWidth - 0.5) * 2
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2
  }
  if (options.motion) {
    window.addEventListener('mousemove', onMouse, { passive: true })
  }

  // The pulse: center in world space + the time it fired. Nodes inside the
  // radius get a decaying radial kick; the spring term pulls them home.
  const pulse = { x: 0, y: 0, z: 0, t: -10 }
  const onClick = (e: MouseEvent) => {
    // Rough unproject: map screen point onto the z≈0 plane the shapes sit in.
    const ndcX = (e.clientX / window.innerWidth) * 2 - 1
    const ndcY = -(e.clientY / window.innerHeight) * 2 + 1
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z
    const halfW = halfH * camera.aspect
    pulse.x = ndcX * halfW
    pulse.y = ndcY * halfH
    pulse.z = 0
    pulse.t = clock.getElapsedTime()
  }
  if (options.motion) {
    window.addEventListener('pointerdown', onClick, { passive: true })
  }

  const resize = () => {
    const w = parent.clientWidth
    const h = parent.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // A still frame must survive resizes too: re-render once at the new size
    // (the loop keeps painting in motion mode, so only the static path cares).
    if (!options.motion) renderer.render(scene, camera)
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(parent)

  // Run while mounted and the tab is visible (the canvas is fixed, so the
  // old scroll-away pause no longer applies).
  let running = !document.hidden
  const onVis = () => {
    running = !document.hidden
  }
  document.addEventListener('visibilitychange', onVis)

  const clock = new THREE.Clock()
  let raf = 0
  const tmp = new Float32Array(3)

  // Reduced-motion (motion: false): draw the constellation ONCE, exactly as
  // it would look mid-wobble, then stop. No loop, no listeners, no battery.
  if (!options.motion) {
    writeLines()
    camera.lookAt(0, 0, 0)
    renderer.render(scene, camera)
    return () => {
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      pointsGeo.dispose()
      linesGeo.dispose()
      points.material.dispose()
      glowMat.dispose()
      lines.material.dispose()
      renderer.dispose()
    }
  }

  const loop = () => {
    raf = requestAnimationFrame(loop)
    if (!running) return
    const t = clock.getElapsedTime()

    // Scroll progress through the landing (0..1), clamped.
    const doc = document.documentElement
    const max = Math.max(1, doc.scrollHeight - window.innerHeight)
    const p = Math.min(1, Math.max(0, window.scrollY / max))

    // Which formation pair does p sit in? Morph runs across the last 45% of
    // each window so each shape holds itself before folding onward.
    let seg = 0
    for (let s = 0; s < STOPS.length - 1; s++) {
      if (p >= STOPS[s] && p < STOPS[s + 1]) {
        seg = s
        break
      }
      seg = STOPS.length - 2
    }
    const a = FORMATIONS[seg]
    const b = FORMATIONS[Math.min(seg + 1, FORMATIONS.length - 1)]
    const segStart = STOPS[seg]
    const segEnd = STOPS[seg + 1]
    const local = (p - segStart) / (segEnd - segStart)
    const morph = smoothstep(Math.min(1, Math.max(0, (local - 0.55) / 0.45)))

    // Blend node positions + wobble, then apply the click-pulse spring.
    const dt = t - pulse.t
    const pulseLife = Math.max(0, 1 - dt / 1.6)
    const pulseR = dt * 5.2
    for (let i = 0; i < count; i++) {
      const o = i * 3
      const wob = Math.sin(t * 0.9 + phases[i]) * 0.12
      tmp[0] = a[o] + (b[o] - a[o]) * morph
      tmp[1] = a[o + 1] + (b[o + 1] - a[o + 1]) * morph + wob
      tmp[2] = a[o + 2] + (b[o + 2] - a[o + 2]) * morph
      if (pulseLife > 0) {
        const dx = tmp[0] - pulse.x
        const dy = tmp[1] - pulse.y
        const dz = tmp[2] - pulse.z
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001
        if (Math.abs(d - pulseR) < 1.1) {
          const kick = pulseLife * 0.5 * (1.1 - Math.abs(d - pulseR))
          tmp[0] += (dx / d) * kick
          tmp[1] += (dy / d) * kick
          tmp[2] += (dz / d) * kick
        }
      }
      positions[o] = tmp[0]
      positions[o + 1] = tmp[1]
      positions[o + 2] = tmp[2]
    }
    ;(pointsGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
    writeLines()

    // The whole group turns with time; the camera leans with the pointer and
    // drifts slightly back as the story goes on. The glow halo rides the
    // same rotation — shared geometry means shared transforms.
    const group = points.rotation
    group.y = t * 0.055 + mouse.x * 0.16
    group.x = Math.sin(t * 0.11) * 0.07 + mouse.y * 0.1
    lines.rotation.copy(group)
    glow.rotation.copy(group)
    camera.position.z = 13.5 + morph * 1.6 + p * 1.2
    camera.lookAt(0, 0, 0)

    // Fade out over the final stretch so the footer reads cleanly.
    const fade = p > 0.88 ? 1 - smoothstep((p - 0.88) / 0.12) : 1
    ;(points.material as THREE.PointsMaterial).opacity = 1 * fade
    glowMat.opacity = (options.dark ? 0.3 : 0.22) * fade
    lineMat.opacity = (options.dark ? 0.46 : 0.36) * fade

    renderer.render(scene, camera)
  }
  loop()

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    window.removeEventListener('mousemove', onMouse)
    window.removeEventListener('pointerdown', onClick)
    document.removeEventListener('visibilitychange', onVis)
    pointsGeo.dispose()
    linesGeo.dispose()
    points.material.dispose()
    glowMat.dispose()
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
