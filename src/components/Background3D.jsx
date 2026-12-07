import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import CarModel, { VEHICLES } from './CarModel.jsx'
import Scenery from './Scenery.jsx'
import { Instances, rng, smooth, clamp01 } from './sceneUtils.jsx'

// Length of the road the camera travels along while the page scrolls
const ROAD = 600
// Left-hand lane centre (Sri Lanka drives on the left)
const LANE_X = -2.1

/** Live device info, so rotating a phone or resizing the window updates the scene */
function useDevice() {
  const read = () => {
    const w = window.innerWidth
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const weak = (navigator.hardwareConcurrency || 8) <= 4
    return { small: w < 768, coarse, low: w < 768 || weak }
  }
  const [device, setDevice] = useState(read)
  useEffect(() => {
    const update = () => setDevice((d) => {
      const n = read()
      return n.small === d.small && n.coarse === d.coarse && n.low === d.low ? d : n
    })
    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', update)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
    }
  }, [])
  return device
}

// Look of each page section (matched to section ids in App.jsx):
// sky/fog colours, which scenery zone surrounds the road, and which vehicle is driving
const PALETTES = [
  { id: 'top', zone: 'beach', vehicle: 'sedan', sky: '#1f0f06', accent: '#f97316', hill: '#3a2414', ground: '#17120f', sun: '#f97316', fog: [25, 170] }, // beach sunset with stilt fishermen
  { id: 'fleet', zone: 'coast', vehicle: 'suv', sky: '#060e22', accent: '#3b82f6', hill: '#13213d', ground: '#2a2418', sun: '#dbeafe', fog: [30, 190] }, // moonlit coast
  { id: 'requirements', zone: 'tea', vehicle: 'van', sky: '#03171a', accent: '#14b8a6', hill: '#0d2b29', ground: '#0c2418', sun: '#fde68a', fog: [22, 160] }, // tea-country dawn
  { id: 'faq', zone: 'peaks', vehicle: 'tuktuk', sky: '#10071f', accent: '#a855f7', hill: '#231638', ground: '#120d1f', sun: '#e9d5ff', fog: [12, 135] }, // misty mountains
  { id: 'contact', zone: 'city', vehicle: 'sedan', sky: '#1f0f06', accent: '#f97316', hill: '#3a2414', ground: '#17120f', sun: '#f97316', fog: [25, 170] }, // back to the city
].map((p) => ({
  ...p,
  sky: new THREE.Color(p.sky), accent: new THREE.Color(p.accent), hill: new THREE.Color(p.hill),
  ground: new THREE.Color(p.ground), sun: new THREE.Color(p.sun), vehicleIndex: VEHICLES.indexOf(p.vehicle),
}))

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

function Scene({ device }) {
  const { small, coarse } = device
  const scroll = useScrollState()
  const { scene, camera } = useThree()
  const sun = useRef()
  const hemi = useRef()
  const key = useRef()
  const mouse = useRef({ x: 0, y: 0 })
  const cur = useRef({ p: 0 })
  const car = useRef()
  const spin = useRef(0)
  const lastZ = useRef(12)
  // shared with the scenery and vehicle each frame (no React re-renders)
  const world = useRef({ carZ: 12, w: { beach: 1, city: 0, coast: 0, tea: 0, peaks: 0 } })
  const activeVehicle = useRef(0)

  // Shared materials: colours are updated every frame to follow the scroll palette
  const mats = useMemo(() => ({
    accent: new THREE.MeshBasicMaterial({ color: '#f97316', toneMapped: false }),
    hill: new THREE.MeshStandardMaterial({ color: '#3a2414', flatShading: true, roughness: 1 }),
    road: new THREE.MeshStandardMaterial({ color: '#0b0d12', roughness: 0.85 }),
    dash: new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.55 }),
    pole: new THREE.MeshStandardMaterial({ color: '#1e2330', roughness: 0.6 }),
    ground: new THREE.MeshStandardMaterial({ color: '#17120f', roughness: 1 }),
    sun: new THREE.MeshBasicMaterial({ color: '#f97316', fog: false, toneMapped: false, transparent: true, opacity: 0.8 }),
    dots: new THREE.PointsMaterial({ color: '#f97316', size: 0.18, transparent: true, opacity: 0.85, depthWrite: false }),
  }), [])

  const geo = useMemo(() => ({
    dash: new THREE.BoxGeometry(0.18, 0.02, 2.6),
    edge: new THREE.BoxGeometry(0.12, 0.03, ROAD),
    pole: new THREE.CylinderGeometry(0.08, 0.1, 5, 6),
    bulb: new THREE.SphereGeometry(0.14, 8, 8),
    hill: new THREE.IcosahedronGeometry(1, 0),
  }), [])

  const counts = { dash: Math.floor(ROAD / 8), lights: Math.floor(ROAD / 24) * 2, hills: small ? 50 : 90, dots: small ? 700 : 1600 }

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
      let s = 8 + r() * 26
      let x = side * (38 + r() * 80)
      const z = 40 - r() * (ROAD + 80)
      // keep the start of the road (the hero view) clear of big hills so the
      // sunset, Colombo skyline and Lotus Tower show behind the car
      if (z > -160) { x = side * (170 + Math.abs(x)); s *= 0.6 }
      m.position.set(x, -s * 0.35, z)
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
    // touch screens fire pointer moves while scrolling, which would make the camera jump
    if (coarse) { mouse.current.x = 0; mouse.current.y = 0; return }
    const onMove = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [coarse])

  const tmp = useMemo(() => ({ sky: new THREE.Color(), accent: new THREE.Color(), hill: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color() }), [])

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
    const aspect = w / Math.max(1, hh)
    // two-column hero (lg breakpoint): car sits beside the text, otherwise below it
    const wide = w >= 1024
    // fit the car to the screen shape: narrow/portrait screens pull the camera back
    // so the whole car stays in frame on phones and tablets alike
    const heroDist = wide ? 7.2 : THREE.MathUtils.clamp(7.2 * (1.5 / aspect), 8.5, 14.5)
    const chaseDist = 15 + Math.max(0, 1 - aspect) * 6
    const dist = lerp(heroDist, chaseDist, h)
    // touch devices have no cursor, so give them a slow idle sway instead
    const swayX = coarse ? Math.sin(t * 0.25) * 0.35 : mouse.current.x * 0.6
    const swayY = coarse ? Math.sin(t * 0.18) * 0.1 : mouse.current.y * 0.3
    // on portrait screens follow the left lane more closely so the vehicle stays near the middle
    const chaseX = aspect < 1 ? LANE_X * 0.65 : 0
    camera.position.set(
      lerp(1.7, chaseX, h) + Math.sin(p * Math.PI * 3) * 1.2 * h + swayX,
      lerp(1.9, 3.4, h) - swayY,
      carZ + dist,
    )
    camera.lookAt(lerp(LANE_X, chaseX, h), lerp(0.75, 2, h) + Math.sin(t * 0.3) * 0.05, carZ - lerp(0, 28, h))

    // lens shift: move the car (and the road's vanishing point with it) into the empty part of the hero
    // short landscape screens (phones on their side) have little room below the text, so shift less
    const downShift = wide ? 0.04 : aspect > 1.3 ? -0.12 : -0.24
    const sideShift = wide ? -0.23 : -0.07 // centre the car under the stacked text on phones/tablets
    camera.setViewOffset(w, hh, sideShift * w * (1 - h), downShift * hh * (1 - h), w, hh)

    // blend palette between the two sections around the current scroll point
    let i = 0
    while (i < stops.length - 2 && p > stops[i + 1].p) i++
    const a = stops[i], b = stops[i + 1]
    // hold each section's look for most of the way, then change over as the next section arrives
    const k = smooth(clamp01(((p - a.p) / Math.max(0.0001, b.p - a.p) - 0.55) / 0.45))
    tmp.sky.lerpColors(a.pal.sky, b.pal.sky, k)
    tmp.accent.lerpColors(a.pal.accent, b.pal.accent, k)
    tmp.hill.lerpColors(a.pal.hill, b.pal.hill, k)
    tmp.ground.lerpColors(a.pal.ground, b.pal.ground, k)
    tmp.sun.lerpColors(a.pal.sun, b.pal.sun, k)
    scene.fog.near = lerp(a.pal.fog[0], b.pal.fog[0], k)
    scene.fog.far = lerp(a.pal.fog[1], b.pal.fog[1], k)

    // scenery zone weights and which vehicle is on the road
    const wz = world.current.w
    wz.beach = wz.city = wz.coast = wz.tea = wz.peaks = 0
    wz[a.pal.zone] += 1 - k
    wz[b.pal.zone] += k
    world.current.carZ = carZ
    activeVehicle.current = (k < 0.5 ? a : b).pal.vehicleIndex

    scene.background.copy(tmp.sky)
    scene.fog.color.copy(tmp.sky)
    mats.accent.color.copy(tmp.accent)
    mats.dots.color.copy(tmp.accent)
    mats.sun.color.copy(tmp.sun)
    mats.ground.color.copy(tmp.ground)
    key.current.color.copy(tmp.sun)
    mats.hill.color.copy(tmp.hill)
    hemi.current.color.copy(tmp.accent)

    // sun stays on the horizon ahead and pulses softly
    sun.current.position.set(0, 26, carZ - 230)
    // keep the sun inside the frame on narrow screens
    sun.current.scale.setScalar(THREE.MathUtils.clamp(aspect, 0.45, 1) * (1 + Math.sin(t * 0.8) * 0.03))
    mats.sun.opacity = small ? 0.5 : 0.8
  })

  return (
    <>
      <color attach="background" args={['#1f0f06']} />
      <fog attach="fog" args={['#1f0f06', 25, 170]} />
      <hemisphereLight ref={hemi} args={['#f97316', '#05060a', 0.9]} />
      <directionalLight ref={key} position={[-10, 20, -30]} intensity={1.1} />

      {/* ground under everything; its colour follows the scenery zone */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 40 - ROAD / 2]} material={mats.ground}>
        <planeGeometry args={[500, ROAD + 300]} />
      </mesh>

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

      {/* city, coast, tea country and mountains, growing in as you scroll */}
      <Scenery world={world} road={ROAD} small={small} />

      {/* the vehicle on the road: changes to match each section */}
      <CarModel ref={car} spin={spin} active={activeVehicle} />

      {/* glowing sun on the horizon */}
      <mesh ref={sun} material={mats.sun}>
        <circleGeometry args={[22, 48]} />
      </mesh>
    </>
  )
}

export default function Background3D() {
  const device = useDevice()
  return (
    // h-lvh: sized to the largest mobile viewport so the canvas doesn't resize/jump
    // when the browser's address bar shows or hides while scrolling
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh">
      <Canvas dpr={[1, device.low ? 1.25 : 1.75]} camera={{ fov: 60, near: 0.1, far: 400, position: [0, 3, 20] }} gl={{ antialias: !device.small, powerPreference: 'high-performance' }}>
        <Scene device={device} />
      </Canvas>
      {/* dark veil keeps text readable on top of the scene */}
      <div className="absolute inset-0 bg-linear-to-b from-ink/20 via-ink/35 to-ink/60" />
    </div>
  )
}
