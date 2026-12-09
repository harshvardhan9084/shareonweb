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
// R14 — THE OWNER'S VERDICT ON THE PAGE-WIDE SCENE: "remove this concept i
// forced many times, let it around white like it was the last run!" The
// scroll-morphed, page-wide background (constellation → torus → grid →
// helix → starfield) and the ambient wash are GONE. What the owner kept is
// the thing they called the logo: "the 'logo' is really what i asked". So
// the scene is now ONE object — the share network itself, the mark they
// drew across v6→v10, living in the hero only:
//
//   CENTERED — one formation, centered in the hero canvas, camera locked to
//   its middle. No scroll reads at all, so it can never drift with the page.
//   FIT     — the camera distance is derived from the network's real extent
//   (jitter + wobble + pulse margin), so the sphere fills a fixed fraction
//   of the canvas's smaller side and NEVER clips or spills; the canvas is
//   clipped to the hero section, so "fit" is structural, not hopeful.
//   BIGGER  — that fraction is ~86% of the smaller side with a soft rim
//   fade, far prouder than the masked whisper this scene began as.
//
// Around it: the paper. White in light mode, ink in dark — the object is
// the only color, which is exactly what "let it around white" asks for.

import * as THREE from 'three'

export interface HeroNetOptions {
  dark: boolean
  /** False = render one still frame, no raf loop, no listeners. */
  motion: boolean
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

  const isSmall = window.innerWidth < 640
  const count = isSmall ? 72 : 120

  // ------------------------------------------------------------------
  // The ONE formation — the mark. Nodes scattered on a jittered sphere,
  // each joined to its nearest neighbours: the share network the owner
  // drew, standing in 3D. Cyan nodes, green edges, the brand's two hues.
  // ------------------------------------------------------------------
  const golden = Math.PI * (3 - Math.sqrt(5))
  const sphereRadius = 4.6
  const sphere = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    const jitter = 0.82 + Math.random() * 0.36
    sphere[i * 3] = Math.cos(theta) * r * sphereRadius * jitter
    sphere[i * 3 + 1] = y * sphereRadius * jitter
    sphere[i * 3 + 2] = Math.sin(theta) * r * sphereRadius * jitter
  }

  // Current positions and the per-node wobble phase.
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
    size: isSmall ? 0.24 : 0.2,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    sizeAttenuation: true,
    depthWrite: false,
  })
  const points = new THREE.Points(pointsGeo, pointsMat)
  scene.add(points)

  // The glow halo: same geometry, bigger + fainter points — a soft halo
  // behind every node that makes the network read as LIGHT rather than as
  // scattered pixels.
  const glowMat = new THREE.PointsMaterial({
    size: isSmall ? 0.66 : 0.56,
    vertexColors: true,
    transparent: true,
    opacity: options.dark ? 0.3 : 0.24,
    sizeAttenuation: true,
    depthWrite: false,
  })
  const glow = new THREE.Points(pointsGeo, glowMat)
  scene.add(glow)

  // Edges: connect each node to its few nearest neighbours on the sphere.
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
    opacity: options.dark ? 0.5 : 0.42,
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
    // Rough unproject: map screen point onto the z≈0 plane the sphere sits in.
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

  // ------------------------------------------------------------------
  // FIT, not hope: the camera distance is derived from the network's real
  // extent so the sphere fills a FIXED fraction of the canvas's SMALLER
  // side, dead-center, at every size and aspect. A sphere projects to a
  // circle whose pixel radius is (W / (z·tan(fov/2))) × h/2, so fitting the
  // smaller side needs z ∝ h/minSide — the sphere is ~86% of the width on a
  // phone and ~86% of the hero height on a desktop, never clipped, never
  // spilling. The canvas is clipped to the hero section, so nothing can
  // ever spill past it.
  // ------------------------------------------------------------------
  const MAX_R = 5.7
  const FIT = 0.86
  const resize = () => {
    const w = parent.clientWidth
    const h = parent.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z =
      (MAX_R * h) / (FIT * Math.min(w, h) * Math.tan((camera.fov * Math.PI) / 360))
    camera.updateProjectionMatrix()
    camera.lookAt(0, 0, 0)
    // A still frame must survive resizes too: re-render once at the new size
    // (the loop keeps painting in motion mode, so only the static path cares).
    if (!options.motion) renderer.render(scene, camera)
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(parent)

  // Run while mounted, the tab is visible, AND the hero is on screen — the
  // canvas lives inside the hero now, so a scrolled-away hero must cost
  // nothing (the old page-wide layer needed none of this; it was always
  // "on", which is one more reason it wore out its welcome).
  let running = !document.hidden
  const onVis = () => {
    running = !document.hidden
  }
  document.addEventListener('visibilitychange', onVis)
  const io = new IntersectionObserver((entries) => {
    running = !document.hidden && entries.some((en) => en.isIntersecting)
  })
  io.observe(parent)

  const clock = new THREE.Clock()
  let raf = 0

  // Reduced-motion (motion: false): draw the network ONCE, exactly as it
  // would look mid-wobble, then stop. No loop, no listeners, no battery.
  if (!options.motion) {
    writeLines()
    renderer.render(scene, camera)
    return () => {
      ro.disconnect()
      io.disconnect()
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

    // Gentle breathing: each node drifts on its own phase. No scroll reads
    // anywhere — the scene has no story but itself.
    for (let i = 0; i < count; i++) {
      const o = i * 3
      const wob = Math.sin(t * 0.9 + phases[i]) * 0.12
      positions[o] = sphere[o]
      positions[o + 1] = sphere[o + 1] + wob
      positions[o + 2] = sphere[o + 2]
    }
    // The pulse: a decaying radial kick from the click point, springing home.
    const dt = t - pulse.t
    const pulseLife = Math.max(0, 1 - dt / 1.6)
    const pulseR = dt * 5.2
    if (pulseLife > 0) {
      for (let i = 0; i < count; i++) {
        const o = i * 3
        const dx = positions[o] - pulse.x
        const dy = positions[o + 1] - pulse.y
        const dz = positions[o + 2] - pulse.z
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001
        if (Math.abs(d - pulseR) < 1.1) {
          const kick = pulseLife * 0.5 * (1.1 - Math.abs(d - pulseR))
          positions[o] += (dx / d) * kick
          positions[o + 1] += (dy / d) * kick
          positions[o + 2] += (dz / d) * kick
        }
      }
    }
    ;(pointsGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
    writeLines()

    // The whole network turns slowly; the camera leans with the pointer.
    // The glow halo rides the same rotation — shared geometry means shared
    // transforms.
    const group = points.rotation
    group.y = t * 0.06 + mouse.x * 0.16
    group.x = Math.sin(t * 0.11) * 0.07 + mouse.y * 0.1
    lines.rotation.copy(group)
    glow.rotation.copy(group)

    renderer.render(scene, camera)
  }
  loop()

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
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
