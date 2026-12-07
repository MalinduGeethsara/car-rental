import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Instances, rng, smooth, clamp01 } from './sceneUtils.jsx'

/*
 * Roadside scenery for each part of the trip. Every zone is spread along the whole road
 * and grows out of the ground (or fades in) as you scroll into its page section:
 *   beach  – sunset beach, sea with a glittering sun path, palms and stilt fishermen (hero)
 *   city   – Colombo skyline and the Lotus Tower (contact)
 *   coast  – palm trees, the sea and a lighthouse (fleet)
 *   tea    – tea estates and the Nine Arch Bridge (requirements … policies)
 *   peaks  – misty mountains, Adam's Peak with its pilgrim lights, and stars (faq)
 * Landmarks ride along on the horizon ahead of the vehicle so you always see them.
 */

const grow = (w) => smooth(clamp01((w - 0.2) / 0.6))

// Upright box/cone geometry with its base at y = 0, so scaling Y grows it from the ground
const base = (g) => { g.translate(0, 0.5, 0); return g }

function windowTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 64, 128)
  const r = rng(11)
  for (let y = 6; y < 124; y += 9) {
    for (let x = 5; x < 60; x += 11) {
      const v = r()
      if (v < 0.45) continue
      ctx.fillStyle = v > 0.9 ? '#fde68a' : v > 0.7 ? '#fbbf24' : '#7c5a2a'
      ctx.fillRect(x, y, 6, 4)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// star of drooping fronds for a palm tree top
function palmCrown() {
  const leaves = []
  for (let i = 0; i < 7; i++) {
    const g = new THREE.BoxGeometry(2.6, 0.06, 0.5)
    g.translate(1.3, 0, 0)
    g.rotateZ(-0.45 - (i % 2) * 0.2)
    g.rotateY((i / 7) * Math.PI * 2)
    leaves.push(g)
  }
  const g = mergeGeometries(leaves)
  g.computeVertexNormals()
  return g
}

// thin, broken wave crests for the sea surface
function waveTexture(rgb = '147,197,253') {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 128, 128)
  const r = rng(29)
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(${rgb},${0.25 + r() * 0.5})`
    ctx.fillRect(r() * 128, r() * 128, 6 + r() * 18, 1)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(30, 60)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// glittering path of sunlight on the water: bright, dense streaks in the middle, fading to the sides
function glitterTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 64, 256)
  const r = rng(31)
  for (let i = 0; i < 260; i++) {
    const y = r() * 256
    const spread = 6 + (y / 256) * 26 // wider towards the viewer
    const x = 32 + (r() - 0.5) * 2 * spread * Math.sqrt(r())
    const a = 0.35 + r() * 0.65
    ctx.fillStyle = r() > 0.5 ? `rgba(253,224,71,${a})` : `rgba(251,146,60,${a})`
    ctx.fillRect(x - 3, y, 2 + r() * 7, 1 + (y / 256) * 1.5)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// A stilt fisherman silhouette: pole in the water, crossbar seat, figure and fishing rod
function StiltFisherman({ position, rodAngle = -0.9, flip = 1, m }) {
  return (
    <group position={position} scale={[flip * 2.2, 2.2, 2.2]}>
      <mesh position={[0, 1.15, 0]} rotation-z={0.05} material={m}><cylinderGeometry args={[0.045, 0.06, 2.4, 5]} /></mesh>
      <mesh position={[0.02, 1.55, 0]} material={m}><boxGeometry args={[0.6, 0.05, 0.05]} /></mesh>
      <mesh position={[0.02, 1.88, 0]} rotation-z={-0.12} material={m}><cylinderGeometry args={[0.11, 0.16, 0.6, 6]} /></mesh>
      <mesh position={[0.06, 2.3, 0]} material={m}><sphereGeometry args={[0.12, 8, 6]} /></mesh>
      <mesh position={[0.18, 1.45, 0]} rotation-z={0.5} material={m}><boxGeometry args={[0.07, 0.55, 0.07]} /></mesh>
      <mesh position={[0.95, 2.6, 0]} rotation-z={rodAngle} material={m}><cylinderGeometry args={[0.012, 0.02, 2.6, 4]} /></mesh>
    </group>
  )
}

export default function Scenery({ world, road, small }) {
  const zones = { beach: useRef(), city: useRef(), coast: useRef(), tea: useRef(), peaks: useRef() }
  const marks = { beach: useRef(), city: useRef(), coast: useRef(), tea: useRef(), peaks: useRef() }
  const glitter = useRef()
  const stars = useRef()
  const beam = useRef()
  const len = road + 120 // scenery runs a bit past both ends of the road
  const zStart = 40

  const mats = useMemo(() => {
    const win = windowTexture()
    const waves = waveTexture()
    const warmWaves = waveTexture('253,186,116')
    return {
      sand: new THREE.MeshStandardMaterial({ color: '#3d2614', roughness: 1, transparent: true, opacity: 0 }),
      sunsetSea: new THREE.MeshStandardMaterial({ color: '#3b1a0b', emissive: '#ffffff', emissiveMap: warmWaves, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.5, transparent: true, opacity: 0 }),
      glitter: new THREE.MeshBasicMaterial({ map: glitterTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      silhouette: new THREE.MeshBasicMaterial({ color: '#160b05' }),
      building: new THREE.MeshStandardMaterial({ color: '#0f131c', emissive: '#ffffff', emissiveMap: win, emissiveIntensity: 1.1, roughness: 0.85 }),
      tower: new THREE.MeshStandardMaterial({ color: '#1d3b31', roughness: 0.6 }),
      lotus: new THREE.MeshStandardMaterial({ color: '#a21caf', emissive: '#d946ef', emissiveIntensity: 0.9, roughness: 0.4, flatShading: true }),
      glow: new THREE.MeshBasicMaterial({ color: '#fef3c7', toneMapped: false, fog: false }),
      trunk: new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 1 }),
      frond: new THREE.MeshStandardMaterial({ color: '#2f9e55', emissive: '#0b3d20', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }),
      sea: new THREE.MeshStandardMaterial({ color: '#0f2f5c', emissive: '#ffffff', emissiveMap: waves, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.5, transparent: true, opacity: 0 }),
      white: new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.6 }),
      red: new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 }),
      beam: new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
      tea: new THREE.MeshStandardMaterial({ color: '#4caf50', emissive: '#0f3d1a', roughness: 1, flatShading: true }),
      oak: new THREE.MeshStandardMaterial({ color: '#2e6b3f', roughness: 1, flatShading: true }),
      stone: new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 0.95 }),
      mountain: new THREE.MeshStandardMaterial({ color: '#3b2d5e', roughness: 1, flatShading: true }),
      peak: new THREE.MeshStandardMaterial({ color: '#2b1f4a', emissive: '#1a1030', roughness: 1, flatShading: true, fog: false }),
      pilgrims: new THREE.PointsMaterial({ color: '#fde68a', size: 0.7, transparent: true, opacity: 1, fog: false, depthWrite: false }),
      stars: new THREE.PointsMaterial({ color: '#ffffff', size: 0.8, transparent: true, opacity: 0, fog: false, depthWrite: false }),
    }
  }, [])

  const geo = useMemo(() => ({
    box: base(new THREE.BoxGeometry(1, 1, 1)),
    trunk: base(new THREE.CylinderGeometry(0.14, 0.24, 1, 6)),
    crown: palmCrown(),
    bush: new THREE.SphereGeometry(1, 7, 5),
    oak: base(new THREE.ConeGeometry(0.7, 1, 6)),
    mountain: base(new THREE.ConeGeometry(1, 1, 6)),
    lotus: new THREE.LatheGeometry(
      [[0, 0], [2.4, 0.6], [3.3, 2.2], [3.0, 4.2], [1.9, 6], [0.7, 7.4], [0, 8]].map(([x, y]) => new THREE.Vector2(x, y)), 10),
  }), [])

  const n = {
    buildings: small ? 70 : 140,
    palms: small ? 45 : 90,
    beachPalms: small ? 30 : 60,
    bushes: small ? 380 : 760,
    oaks: small ? 30 : 60,
    mountains: small ? 18 : 32,
  }

  // ---------- placement (seeded, so it's identical on every visit) ----------
  const placeBuilding = useMemo(() => {
    const r = rng(3)
    return (m, i) => {
      const side = i % 2 ? 1 : -1
      const z = zStart - r() * len
      // near the start (the hero close-up) keep buildings far back as a distant skyline,
      // so they don't sit behind the headline or block the sunset
      const near = z > -90
      const x = side * ((near ? 45 : 13) + r() * 50)
      const w = 3 + r() * 6
      let h = 3 + r() * (4 + (Math.abs(x) - 13) * 0.4)
      // the hero camera looks across the left side, right behind the headline: keep it low there
      if (near && side < 0) h = Math.min(h, 4)
      m.position.set(x, 0, z)
      m.scale.set(w, h, 3 + r() * 6)
    }
  }, [len])

  // palms: trunk and crown share one random stream, so we pre-compute them together
  const palms = useMemo(() => {
    const r = rng(5)
    return Array.from({ length: n.palms }, () => {
      const left = r() < 0.65
      const x = left ? -(9 + r() * 24) : 9 + r() * 2
      const z = zStart - r() * len
      const h = 5 + r() * 4
      const lean = (r() - 0.5) * 0.45 + (left ? 0 : -0.15)
      return { x, z, h, lean, spin: r() * Math.PI }
    })
  }, [n.palms, len])
  const placeTrunk = useMemo(() => (m, i) => {
    const p = palms[i]
    m.position.set(p.x, 0, p.z)
    m.rotation.set(0, 0, p.lean)
    m.scale.set(1, p.h, 1)
  }, [palms])
  const placeCrown = useMemo(() => (m, i) => {
    const p = palms[i]
    m.position.set(p.x - Math.sin(p.lean) * p.h, Math.cos(p.lean) * p.h - 0.2, p.z)
    m.rotation.set(0, p.spin, p.lean * 0.5)
  }, [palms])

  // beach palms on the sand between the road and the sea, leaning towards the road
  const beachPalms = useMemo(() => {
    const r = rng(37)
    return Array.from({ length: n.beachPalms }, () => {
      const x = 6.8 + r() * 4.5
      return { x, z: zStart - r() * len, h: 6 + r() * 3.5, lean: 0.18 + r() * 0.3, spin: r() * Math.PI }
    })
  }, [n.beachPalms, len])
  const placeBeachTrunk = useMemo(() => (m, i) => {
    const p = beachPalms[i]
    m.position.set(p.x, 0, p.z)
    m.rotation.set(0, 0, p.lean)
    m.scale.set(1, p.h, 1)
  }, [beachPalms])
  const placeBeachCrown = useMemo(() => (m, i) => {
    const p = beachPalms[i]
    m.position.set(p.x - Math.sin(p.lean) * p.h, Math.cos(p.lean) * p.h - 0.2, p.z)
    m.rotation.set(0, p.spin, p.lean * 0.5)
  }, [beachPalms])

  // tea bushes in gently curving rows beside the road
  const placeBush = useMemo(() => {
    const r = rng(9)
    return (m, i) => {
      const side = i % 2 ? 1 : -1
      const row = Math.floor(r() * 12)
      const z = zStart - r() * len
      const wave = Math.sin(z * 0.05 + row) * 0.6
      m.position.set(side * (8 + row * 1.7 + wave), 0.25, z)
      m.scale.set(0.85, 0.5, 0.75 + r() * 0.3)
    }
  }, [len])
  const placeOak = useMemo(() => {
    const r = rng(13)
    return (m, i) => {
      const side = i % 2 ? 1 : -1
      const row = 2 + Math.floor(r() * 10)
      m.position.set(side * (8 + row * 1.7), 0, zStart - r() * len)
      m.scale.set(1, 5 + r() * 4, 1)
    }
  }, [len])

  const placeMountain = useMemo(() => {
    const r = rng(17)
    return (m, i) => {
      const side = i % 2 ? 1 : -1
      const rad = 18 + r() * 28
      m.position.set(side * (34 + r() * 90), -2, zStart - r() * (len + 120))
      m.scale.set(rad, 22 + r() * 40, rad)
      m.rotation.y = r() * Math.PI
    }
  }, [len])

  // pilgrim lights zig-zagging up Adam's Peak, and the starfield
  const pilgrimGeo = useMemo(() => {
    const pts = []
    for (let i = 0; i < 70; i++) {
      const t = i / 69
      const y = t * 47
      const radius = 26 * (1 - t) * 0.98
      const a = -0.6 + Math.sin(t * Math.PI * 7) * 0.35
      pts.push(Math.sin(a) * radius, y + 0.4, Math.cos(a) * radius)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  const starGeo = useMemo(() => {
    const r = rng(23)
    const pts = []
    for (let i = 0; i < (small ? 400 : 900); i++) pts.push((r() - 0.5) * 520, 28 + r() * 140, -(60 + r() * 260))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [small])

  useFrame((state, dt) => {
    const { carZ, w } = world.current
    const t = state.clock.elapsedTime

    for (const key of ['beach', 'city', 'coast', 'tea', 'peaks']) {
      const e = grow(w[key])
      const z = zones[key].current
      z.visible = e > 0.005
      z.scale.y = Math.max(0.001, e)
      const mk = marks[key].current
      mk.visible = e > 0.005
      mk.scale.setScalar(Math.max(0.001, e))
    }

    // landmarks stay on the horizon ahead of the vehicle
    marks.beach.current.position.set(0, 0, carZ)
    marks.city.current.position.set(-22, 0, carZ - 100)
    marks.coast.current.position.set(30, 0, carZ - 95)
    marks.tea.current.position.set(-8, 0, carZ - 95)
    marks.peaks.current.position.set(-30, 0, carZ - 125)

    const beach = grow(w.beach)
    mats.sand.opacity = beach
    mats.sunsetSea.opacity = beach * 0.97
    mats.sunsetSea.emissiveMap.offset.set(t * 0.012, t * 0.025)
    mats.glitter.opacity = beach * (0.85 + Math.sin(t * 2.3) * 0.1)
    mats.glitter.map.offset.y = -t * 0.04
    glitter.current.position.set(0, 0, carZ + 7) // fans out from the hero camera's viewpoint
    mats.sea.opacity = grow(w.coast) * 0.95
    mats.sea.emissiveMap.offset.set(t * 0.01, t * 0.02)
    mats.stars.opacity = Math.min(1, grow(w.peaks) + grow(w.coast) * 0.6)
    stars.current.visible = mats.stars.opacity > 0.01
    stars.current.position.z = state.camera.position.z
    beam.current.rotation.y += dt * 0.9
    mats.pilgrims.size = 0.6 + Math.sin(t * 3) * 0.12
  })

  return (
    <>
      {/* ---------- sunset beach (home page) ---------- */}
      <mesh position={[8.7, 0.006, zStart - len / 2]} rotation-x={-Math.PI / 2} material={mats.sand}>
        <planeGeometry args={[8.6, len + 200]} />
      </mesh>
      {/* the road runs along a sandy spit with the sunset sea on both sides */}
      <mesh position={[-8, 0.006, zStart - len / 2]} rotation-x={-Math.PI / 2} material={mats.sand}>
        <planeGeometry args={[7, len + 200]} />
      </mesh>
      {[163, -161.5].map((x) => (
        <mesh key={x} position={[x, 0.015, zStart - len / 2]} rotation-x={-Math.PI / 2} material={mats.sunsetSea}>
          <planeGeometry args={[300, len + 200]} />
        </mesh>
      ))}
      {/* sunlight glittering on the water in the open space the hero camera looks across */}
      <group ref={glitter} rotation-y={0.85}>
        <mesh position={[0, 0.03, -62]} rotation-x={-Math.PI / 2} material={mats.glitter}>
          <planeGeometry args={[16, 90]} />
        </mesh>
      </group>
      <group ref={zones.beach}>
        <Instances count={n.beachPalms} geometry={geo.trunk} material={mats.trunk} place={placeBeachTrunk} />
        <Instances count={n.beachPalms} geometry={geo.crown} material={mats.frond} place={placeBeachCrown} />
      </group>
      <group ref={marks.beach}>
        {/* stilt fishermen in the shallows, riding along just ahead of the car */}
        {[[-35, -28, -0.9, -1], [-42, -38, -1.05, -1], [-30, -36, -0.8, 1], [-48, -50, -0.95, -1], [-26, -48, -1.0, -1], [-38, -62, -0.85, 1]].map(([x, z, a, f]) => (
          <StiltFisherman key={x + ':' + z} position={[x, 0, z]} rodAngle={a} flip={f} m={mats.silhouette} />
        ))}
      </group>

      {/* ---------- Colombo city ---------- */}
      <group ref={zones.city}>
        <Instances count={n.buildings} geometry={geo.box} material={mats.building} place={placeBuilding} />
      </group>
      <group ref={marks.city}>
        {/* Lotus Tower: slim shaft, glowing lotus bud and spire (scaled to sit under the hero's low camera) */}
        <group scale={0.55}>
        <mesh position-y={17} material={mats.tower}><cylinderGeometry args={[0.7, 1.3, 34, 10]} /></mesh>
        <mesh position-y={33} geometry={geo.lotus} material={mats.lotus} />
        <mesh position-y={45} material={mats.tower}><cylinderGeometry args={[0.12, 0.4, 9, 6]} /></mesh>
        <mesh position-y={49.7} material={mats.glow}><sphereGeometry args={[0.35, 8, 8]} /></mesh>
        <mesh position-y={34} rotation-x={Math.PI / 2} material={mats.glow}><torusGeometry args={[2.6, 0.1, 6, 24]} /></mesh>
        </group>
      </group>

      {/* ---------- coastal road ---------- */}
      <mesh position={[163, 0.01, zStart - len / 2]} rotation-x={-Math.PI / 2} material={mats.sea}>
        <planeGeometry args={[300, len + 200]} />
      </mesh>
      <group ref={zones.coast}>
        <Instances count={n.palms} geometry={geo.trunk} material={mats.trunk} place={placeTrunk} />
        <Instances count={n.palms} geometry={geo.crown} material={mats.frond} place={placeCrown} />
      </group>
      <group ref={marks.coast}>
        {/* lighthouse with red bands and a sweeping beam */}
        <mesh position-y={8} material={mats.white}><cylinderGeometry args={[1.2, 1.8, 16, 12]} /></mesh>
        {[5, 10].map((y) => (
          <mesh key={y} position-y={y} material={mats.red}><cylinderGeometry args={[1.62 - y * 0.03, 1.66 - y * 0.03, 1.4, 12]} /></mesh>
        ))}
        <mesh position-y={16.8} material={mats.glow}><cylinderGeometry args={[0.9, 0.9, 1.6, 10]} /></mesh>
        <mesh position-y={18} material={mats.red}><coneGeometry args={[1.3, 1.4, 10]} /></mesh>
        <group ref={beam} position-y={16.8}>
          <mesh position-x={-20} rotation-z={Math.PI / 2} material={mats.beam}><coneGeometry args={[3.2, 40, 16, 1, true]} /></mesh>
        </group>
      </group>

      {/* ---------- tea country ---------- */}
      <group ref={zones.tea}>
        <Instances count={n.bushes} geometry={geo.bush} material={mats.tea} place={placeBush} />
        <Instances count={n.oaks} geometry={geo.oak} material={mats.oak} place={placeOak} />
      </group>
      <group ref={marks.tea}>
        {/* Nine Arch Bridge spanning the valley ahead */}
        <mesh position-y={13} material={mats.stone}><boxGeometry args={[62, 1.2, 3]} /></mesh>
        {Array.from({ length: 10 }, (_, i) => -30 + i * (60 / 9)).map((x) => (
          <mesh key={'p' + x} position={[x, 6.2, 0]} material={mats.stone}><boxGeometry args={[1.5, 12.4, 2.6]} /></mesh>
        ))}
        {Array.from({ length: 9 }, (_, i) => -30 + (i + 0.5) * (60 / 9)).map((x) => (
          <mesh key={'a' + x} position={[x, 9.6, 0]} material={mats.stone}><torusGeometry args={[2.6, 0.55, 6, 16, Math.PI]} /></mesh>
        ))}
        {[-1.4, 1.4].map((z) => (
          <mesh key={'r' + z} position={[0, 13.9, z]} material={mats.stone}><boxGeometry args={[62, 0.6, 0.2]} /></mesh>
        ))}
      </group>

      {/* ---------- misty mountains ---------- */}
      <group ref={zones.peaks}>
        <Instances count={n.mountains} geometry={geo.mountain} material={mats.mountain} place={placeMountain} />
      </group>
      <group ref={marks.peaks}>
        {/* Adam's Peak (Sri Pada) with the pilgrim trail lit up at night */}
        <mesh scale={[26, 48, 26]} geometry={geo.mountain} material={mats.peak} />
        <points geometry={pilgrimGeo} material={mats.pilgrims} />
        <mesh position-y={48.4} material={mats.glow}><sphereGeometry args={[0.6, 8, 8]} /></mesh>
      </group>

      <points ref={stars} geometry={starGeo} material={mats.stars} renderOrder={-1} />
    </>
  )
}
