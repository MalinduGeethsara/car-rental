import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import CarModel from './CarModel.jsx'

// Length of the road the camera travels along while the page scrolls
const ROAD = 600
// Left-hand lane centre (Sri Lanka drives on the left)
const LANE_X = -2.1
const isSmall = typeof window !== 'undefined' && window.innerWidth < 768

// Colour theme for each page section (matched to section ids in App.jsx)
const PALETTES = [
  { id: 'top', sky: '#1f0f06', accent: '#f97316', hill: '#3a2414' }, // sunset orange
  { id: 'fleet', sky: '#060e22', accent: '#3b82f6', hill: '#13213d' }, // night blue
  { id: 'requirements', sky: '#03171a', accent: '#14b8a6', hill: '#0d2b29' }, // tea-country teal
  { id: 'faq', sky: '#10071f', accent: '#a855f7', hill: '#231638' }, // purple
  { id: 'contact', sky: '#1f0f06', accent: '#f97316', hill: '#3a2414' }, // back to orange
].map((p) => ({ ...p, sky: new THREE.Color(p.sky), accent: new THREE.Color(p.accent), hill: new THREE.Color(p.hill) }))

const smooth = (t) => t * t * (3 - 2 * t)
const clamp01 = (v) => Math.min(1, Math.max(0, v))

// Small seeded random so the scene looks the same on every visit
function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

/** Tracks scroll progress (0..1) and where each section starts, without re-rendering React */
function useScrollState() {
  const state = useRef({ progress: 0, stops: PALETTES.map((p, i) => ({ p: i / (PALETTES.length - 1), pal: p })) })

  useEffect(() => {
    const measure = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const stops = PALETTES.map((pal, i) => {
        const el = document.getElementById(pal.id)
        const top = el ? el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.4 : 0
        return { p: i === 0 ? 0 : clamp01(top / max), pal }
      })
      // the last section should be fully reached at the bottom of the page
      stops[stops.length - 1].p = Math.min(stops[stops.length - 1].p, 1)
      state.current.stops = stops
      state.current.progress = clamp01(window.scrollY / max)
    }
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      state.current.progress = clamp01(window.scrollY / max)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
    }
  }, [])

  return state
}

function Instances({ count, geometry, material, place }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      place(m, i)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [count, place])
  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />
}

function Scene() {
  const scroll = useScrollState()
  const { scene, camera } = useThree()
  const sun = useRef()
  const hemi = useRef()
  const mouse = useRef({ x: 0, y: 0 })
  const cur = useRef({ p: 0 })
  const car = useRef()
  const spin = useRef(0)
  const lastZ = useRef(12)

  // Shared materials: colours are updated every frame to follow the scroll palette
  const mats = useMemo(() => ({
    accent: new THREE.MeshBasicMaterial({ color: '#f97316', toneMapped: false }),
    hill: new THREE.MeshStandardMaterial({ color: '#3a2414', flatShading: true, roughness: 1 }),
    road: new THREE.MeshStandardMaterial({ color: '#0b0d12', roughness: 0.85 }),
    dash: new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.55 }),
    pole: new THREE.MeshStandardMaterial({ color: '#1e2330', roughness: 0.6 }),
    sun: new THREE.MeshBasicMaterial({ color: '#f97316', fog: false, toneMapped: false, transparent: true, opacity: isSmall ? 0.45 : 0.8 }),
    dots: new THREE.PointsMaterial({ color: '#f97316', size: 0.18, transparent: true, opacity: 0.85, depthWrite: false }),
  }), [])

  const geo = useMemo(() => ({
    dash: new THREE.BoxGeometry(0.18, 0.02, 2.6),
    edge: new THREE.BoxGeometry(0.12, 0.03, ROAD),
    pole: new THREE.CylinderGeometry(0.08, 0.1, 5, 6),
    bulb: new THREE.SphereGeometry(0.14, 8, 8),
    hill: new THREE.IcosahedronGeometry(1, 0),
  }), [])

  const counts = { dash: Math.floor(ROAD / 8), lights: Math.floor(ROAD / 24) * 2, hills: isSmall ? 50 : 90, dots: isSmall ? 700 : 1600 }

  const placeDash = useMemo(() => (m, i) => { m.position.set(0, 0.02, 30 - i * 8) }, [])
  const placePole = useMemo(() => (m, i) => {
    const side = i % 2 ? 1 : -1
    m.position.set(side * 6, 2.5, 30 - Math.floor(i / 2) * 24 - (side > 0 ? 12 : 0))
  }, [])
  const placeBulb = useMemo(() => (m, i) => {
    const side = i % 2 ? 1 : -1
    m.position.set(side * 5.4, 5, 30 - Math.floor(i / 2) * 24 - (side > 0 ? 12 : 0))
  }, [])
  const placeHill = useMemo(() => {
    const r = rng(7)
    return (m, i) => {
      const side = i % 2 ? 1 : -1
      const s = 8 + r() * 26
      m.position.set(side * (18 + r() * 80), -s * 0.35, 40 - r() * (ROAD + 80))
      m.scale.set(s * (1 + r()), s * (0.6 + r() * 0.8), s * (1 + r()))
      m.rotation.set(0, r() * Math.PI, 0)
    }
  }, [])

  const dotsGeo = useMemo(() => {
    const r = rng(42)
    const arr = new Float32Array(counts.dots * 3)
    for (let i = 0; i < counts.dots; i++) {
      arr[i * 3] = (r() - 0.5) * 90
      arr[i * 3 + 1] = 0.5 + r() * 30
      arr[i * 3 + 2] = 40 - r() * (ROAD + 60)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [counts.dots])

  useEffect(() => {
    const onMove = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  const tmp = useMemo(() => ({ sky: new THREE.Color(), accent: new THREE.Color(), hill: new THREE.Color() }), [])

  useFrame((state, dt) => {
    // ease towards the real scroll position for a smooth, cinematic feel
    const target = scroll.current.progress
    cur.current.p += (target - cur.current.p) * Math.min(1, dt * 3)
    const p = cur.current.p

    const t = state.clock.elapsedTime
    const stops = scroll.current.stops
    const lerp = THREE.MathUtils.lerp

    // h: 0 while the hero is on screen (close-up of the car), 1 once you scroll past it (chase view)
    const h = smooth(clamp01(p / Math.max(0.02, stops[1].p)))

    // the car drives down the left lane (Sri Lanka drives on the left) as you scroll
    const carZ = 12 - p * (ROAD - 160)
    spin.current += (carZ - lastZ.current) / 0.36
    lastZ.current = carZ
    car.current.position.set(LANE_X, Math.sin(t * 8) * 0.004, carZ)
    car.current.rotation.y = lerp(-0.32, 0, h) // angled in the hero to show off its side, straight when driving

    // camera: close 3/4 rear view in the hero, then a higher chase view with gentle sway
    const { width: w, height: hh } = state.size
    const wide = w >= 1024
    const dist = lerp(w < 768 ? 14 : 7.2, 15, h)
    camera.position.set(
      lerp(1.7, 0, h) + Math.sin(p * Math.PI * 3) * 1.2 * h + mouse.current.x * 0.6,
      lerp(1.9, 3.4, h) - mouse.current.y * 0.3,
      carZ + dist,
    )
    camera.lookAt(lerp(LANE_X, 0, h), lerp(0.75, 2, h) + Math.sin(t * 0.3) * 0.05, carZ - lerp(0, 28, h))

    // lens shift: move the car (and the road's vanishing point with it) into the empty part of the hero
    camera.setViewOffset(w, hh, wide ? -0.23 * w * (1 - h) : 0, (wide ? 0.04 : -0.24) * hh * (1 - h), w, hh)

    // blend palette between the two sections around the current scroll point
    let i = 0
    while (i < stops.length - 2 && p > stops[i + 1].p) i++
    const a = stops[i], b = stops[i + 1]
    const k = smooth(clamp01((p - a.p) / Math.max(0.0001, b.p - a.p)))
    tmp.sky.lerpColors(a.pal.sky, b.pal.sky, k)
    tmp.accent.lerpColors(a.pal.accent, b.pal.accent, k)
    tmp.hill.lerpColors(a.pal.hill, b.pal.hill, k)

    scene.background.copy(tmp.sky)
    scene.fog.color.copy(tmp.sky)
    mats.accent.color.copy(tmp.accent)
    mats.dots.color.copy(tmp.accent)
    mats.sun.color.copy(tmp.accent)
    mats.hill.color.copy(tmp.hill)
    hemi.current.color.copy(tmp.accent)

    // sun stays on the horizon ahead and pulses softly
    sun.current.position.set(0, 26, carZ - 230)
    sun.current.scale.setScalar((isSmall ? 0.6 : 1) * (1 + Math.sin(t * 0.8) * 0.03))
  })

  return (
    <>
      <color attach="background" args={['#1f0f06']} />
      <fog attach="fog" args={['#1f0f06', 25, 170]} />
      <hemisphereLight ref={hemi} args={['#f97316', '#05060a', 0.9]} />
      <directionalLight position={[10, 20, 10]} intensity={0.5} />

      {/* road with glowing edges and lane dashes */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 40 - ROAD / 2]} material={mats.road}>
        <planeGeometry args={[9, ROAD + 40]} />
      </mesh>
      <mesh geometry={geo.edge} material={mats.accent} position={[-4.4, 0.02, 40 - ROAD / 2]} />
      <mesh geometry={geo.edge} material={mats.accent} position={[4.4, 0.02, 40 - ROAD / 2]} />
      <Instances count={counts.dash} geometry={geo.dash} material={mats.dash} place={placeDash} />

      {/* streetlights */}
      <Instances count={counts.lights} geometry={geo.pole} material={mats.pole} place={placePole} />
      <Instances count={counts.lights} geometry={geo.bulb} material={mats.accent} place={placeBulb} />

      {/* low-poly hills on both sides */}
      <Instances count={counts.hills} geometry={geo.hill} material={mats.hill} place={placeHill} />

      {/* floating light particles */}
      <points geometry={dotsGeo} material={mats.dots} />

      {/* the hero car, driving on the road */}
      <CarModel ref={car} spin={spin} />

      {/* glowing sun on the horizon */}
      <mesh ref={sun} material={mats.sun}>
        <circleGeometry args={[22, 48]} />
      </mesh>
    </>
  )
}

export default function Background3D() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <Canvas dpr={[1, isSmall ? 1.25 : 1.75]} camera={{ fov: 60, near: 0.1, far: 400, position: [0, 3, 20] }} gl={{ antialias: !isSmall, powerPreference: 'high-performance' }}>
        <Scene />
      </Canvas>
      {/* dark veil keeps text readable on top of the scene */}
      <div className="absolute inset-0 bg-linear-to-b from-ink/20 via-ink/35 to-ink/60" />
    </div>
  )
}
