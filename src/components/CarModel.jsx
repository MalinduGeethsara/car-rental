import { forwardRef, useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { paint } from '../lib/paint.js'

// The wheel radius the scroll-driven `spin` value is calculated for
const BASE_R = 0.36

/** Vehicles shown on the road, in the order the page sections use them */
export const VEHICLES = ['sedan', 'suv', 'van', 'tuktuk']

// Build a closed side profile from a list of commands (front of the vehicle at +X)
function profile(draw) {
  const s = new THREE.Shape()
  draw(s)
  s.closePath()
  return s
}

// Extrude a side profile to a given width, centre it, and turn it so the nose points to -Z
function extrude(shape, width, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8,
    bevelSegments: 4, curveSegments: 20,
  })
  g.translate(0, 0, -(width - bevel * 2) / 2)
  g.rotateY(Math.PI / 2)
  g.computeVertexNormals()
  return g
}

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,0.85)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

// ---------- geometry for each vehicle (built once) ----------

function buildGeometry() {
  const sedan = {
    body: extrude(profile((s) => {
      s.moveTo(-2.18, 0.3)
      s.quadraticCurveTo(-2.32, 0.5, -2.27, 0.78)
      s.quadraticCurveTo(-2.22, 0.99, -1.95, 1.01)
      s.lineTo(-1.3, 1.04)
      s.lineTo(1.1, 1.06)
      s.quadraticCurveTo(1.7, 1.02, 2.1, 0.88)
      s.quadraticCurveTo(2.31, 0.8, 2.29, 0.52)
      s.quadraticCurveTo(2.27, 0.3, 2.08, 0.28)
      s.lineTo(1.84, 0.28)
      s.absarc(1.35, 0.33, 0.49, 0, Math.PI, false)
      s.lineTo(-0.86, 0.28)
      s.absarc(-1.35, 0.33, 0.49, 0, Math.PI, false)
      s.lineTo(-2.18, 0.28)
    }), 1.82, 0.1),
    cabin: extrude(profile((s) => {
      s.moveTo(-1.32, 1.0)
      s.quadraticCurveTo(-0.98, 1.34, -0.62, 1.45)
      s.lineTo(0.4, 1.47)
      s.quadraticCurveTo(0.78, 1.38, 1.16, 1.02)
    }), 1.56, 0.07),
    roof: extrude(profile((s) => {
      s.moveTo(-0.66, 1.43); s.lineTo(0.42, 1.45); s.lineTo(0.36, 1.5); s.lineTo(-0.6, 1.49)
    }), 1.5, 0.05),
  }

  // Rugged 4x4 in the style of a Land Cruiser Prado
  const suv = {
    body: extrude(profile((s) => {
      s.moveTo(-2.35, 0.38)
      s.lineTo(-2.4, 1.2)
      s.quadraticCurveTo(-2.4, 1.3, -2.3, 1.3)
      s.lineTo(1.4, 1.32)
      s.quadraticCurveTo(2.1, 1.28, 2.32, 1.12)
      s.quadraticCurveTo(2.44, 1.0, 2.42, 0.62)
      s.quadraticCurveTo(2.4, 0.38, 2.2, 0.36)
      s.lineTo(2.01, 0.36)
      s.absarc(1.45, 0.42, 0.56, 0, Math.PI, false)
      s.lineTo(-0.89, 0.36)
      s.absarc(-1.45, 0.42, 0.56, 0, Math.PI, false)
      s.lineTo(-2.35, 0.38)
    }), 1.92, 0.1),
    cabin: extrude(profile((s) => {
      s.moveTo(-2.3, 1.26); s.lineTo(-2.25, 1.98); s.lineTo(0.75, 2.0)
      s.quadraticCurveTo(1.0, 1.94, 1.5, 1.28)
    }), 1.74, 0.06),
    roof: extrude(profile((s) => {
      s.moveTo(-2.28, 1.95); s.lineTo(0.8, 1.97); s.lineTo(0.74, 2.06); s.lineTo(-2.25, 2.05)
    }), 1.7, 0.05),
  }

  // High-roof passenger van, like the KDH vans used for tours
  const van = {
    body: extrude(profile((s) => {
      s.moveTo(-2.42, 0.32)
      s.lineTo(-2.45, 2.0)
      s.quadraticCurveTo(-2.45, 2.15, -2.3, 2.15)
      s.lineTo(1.2, 2.15)
      s.quadraticCurveTo(1.5, 2.13, 1.75, 1.5)
      s.lineTo(2.25, 1.1)
      s.quadraticCurveTo(2.45, 1.0, 2.45, 0.7)
      s.lineTo(2.42, 0.38)
      s.lineTo(2.17, 0.34)
      s.absarc(1.7, 0.4, 0.47, 0, Math.PI, false)
      s.lineTo(-0.93, 0.34)
      s.absarc(-1.4, 0.4, 0.47, 0, Math.PI, false)
      s.lineTo(-2.42, 0.32)
    }), 1.86, 0.1),
    windshield: extrude(profile((s) => {
      s.moveTo(1.0, 1.42); s.lineTo(1.0, 2.06); s.lineTo(1.22, 2.1)
      s.quadraticCurveTo(1.5, 2.08, 1.77, 1.5); s.lineTo(1.72, 1.42)
    }), 1.9, 0.02),
    windows: extrude(profile((s) => {
      s.moveTo(-2.47, 1.45); s.lineTo(-2.47, 1.98); s.lineTo(0.9, 1.98); s.lineTo(0.9, 1.45)
    }), 1.9, 0.02),
  }

  // Three-wheeler (tuk-tuk)
  const tuktuk = {
    tub: extrude(profile((s) => {
      s.moveTo(-1.3, 0.36)
      s.lineTo(-1.34, 1.0)
      s.lineTo(0.65, 1.0)
      s.lineTo(0.65, 0.36)
      s.lineTo(-0.42, 0.36)
      s.absarc(-0.75, 0.38, 0.33, 0, Math.PI, false)
      s.lineTo(-1.3, 0.36)
    }), 1.2, 0.06),
    nose: extrude(profile((s) => {
      s.moveTo(0.55, 0.5); s.lineTo(0.55, 1.05); s.lineTo(0.95, 1.05)
      s.quadraticCurveTo(1.3, 1.1, 1.36, 0.8); s.lineTo(1.3, 0.5)
    }), 0.8, 0.06),
  }

  return { sedan, suv, van, tuktuk }
}

// ---------- parts ----------

function Wheel({ position, r = BASE_R, w = 0.26, setRef, m }) {
  const side = position[0] >= 0 ? 1 : -1
  return (
    <group position={position}>
      <group ref={setRef} userData={{ ratio: BASE_R / r }}>
        <mesh rotation-z={Math.PI / 2} material={m.tyre}>
          <cylinderGeometry args={[r, r, w, 28]} />
        </mesh>
        <mesh rotation-z={Math.PI / 2} position-x={side * w * 0.42} material={m.rim}>
          <cylinderGeometry args={[r * 0.66, r * 0.66, 0.05, 24]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position-x={side * (w * 0.54)} rotation-x={(i / 5) * Math.PI * 2} material={m.chrome}>
            <boxGeometry args={[0.03, r * 1.15, 0.06]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Shadow({ w, l, m }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.015} material={m.shadow}>
      <planeGeometry args={[w, l]} />
    </mesh>
  )
}

function Sedan({ g, m, wheel }) {
  return (
    <>
      <mesh geometry={g.body} material={m.paint} />
      <mesh geometry={g.cabin} material={m.glass} />
      <mesh geometry={g.roof} material={m.paint} />
      <Shadow w={2.8} l={5.6} m={m} />
      {[-0.62, 0.62].map((x) => (
        <mesh key={'h' + x} position={[x, 0.78, -2.31]} rotation-x={-0.35} material={m.head}><boxGeometry args={[0.42, 0.07, 0.06]} /></mesh>
      ))}
      <mesh position={[0, 0.56, -2.39]} material={m.black}><boxGeometry args={[0.95, 0.2, 0.04]} /></mesh>
      <mesh position={[0, 0.56, -2.415]} material={m.chrome}><boxGeometry args={[0.97, 0.025, 0.02]} /></mesh>
      {[-0.62, 0.62].map((x) => (
        <mesh key={'t' + x} position={[x, 0.86, 2.355]} material={m.tail}><boxGeometry args={[0.46, 0.1, 0.05]} /></mesh>
      ))}
      <mesh position={[0, 0.88, 2.35]} material={m.tail}><boxGeometry args={[0.8, 0.025, 0.04]} /></mesh>
      <mesh position={[0, 0.58, 2.405]} material={m.plate}><boxGeometry args={[0.52, 0.13, 0.02]} /></mesh>
      <mesh position={[0, 0.4, 2.395]} material={m.black}><boxGeometry args={[1.4, 0.06, 0.04]} /></mesh>
      {[-1.0, 1.0].map((x) => (
        <mesh key={'m' + x} position={[x, 1.08, -0.8]} material={m.paint}><boxGeometry args={[0.14, 0.11, 0.2]} /></mesh>
      ))}
      {[-0.79, 0.79].map((x) => (
        <mesh key={'c' + x} position={[x, 1.03, -0.08]} material={m.chrome}><boxGeometry args={[0.02, 0.02, 2.4]} /></mesh>
      ))}
      {[[-0.86, -1.35], [0.86, -1.35], [-0.86, 1.35], [0.86, 1.35]].map(([x, z], i) => (
        <Wheel key={i} m={m} position={[x, BASE_R, z]} setRef={wheel} />
      ))}
    </>
  )
}

function Suv({ g, m, wheel }) {
  const R = 0.44
  return (
    <>
      <mesh geometry={g.body} material={m.paint} />
      <mesh geometry={g.cabin} material={m.glass} />
      <mesh geometry={g.roof} material={m.paint} />
      <Shadow w={3.0} l={6.0} m={m} />
      {/* window pillars */}
      {[-0.55, 0.9].map((z) => (
        <mesh key={'p' + z} position={[0, 1.64, z]} material={m.paint}><boxGeometry args={[1.76, 0.7, 0.12]} /></mesh>
      ))}
      {/* black wheel-arch cladding and side steps */}
      {[-0.98, 0.98].map((x) => (
        <mesh key={'s' + x} position={[x, 0.36, 0]} material={m.black}><boxGeometry args={[0.12, 0.08, 1.7]} /></mesh>
      ))}
      {/* roof rails */}
      {[-0.7, 0.7].map((x) => (
        <mesh key={'r' + x} position={[x, 2.12, 0.6]} material={m.chrome}><boxGeometry args={[0.05, 0.05, 2.6]} /></mesh>
      ))}
      {/* front grille and headlights */}
      <mesh position={[0, 0.85, -2.5]} material={m.black}><boxGeometry args={[1.1, 0.3, 0.04]} /></mesh>
      {[-0.4, -0.2, 0, 0.2, 0.4].map((x) => (
        <mesh key={'g' + x} position={[x, 0.85, -2.53]} material={m.chrome}><boxGeometry args={[0.03, 0.28, 0.02]} /></mesh>
      ))}
      {[-0.72, 0.72].map((x) => (
        <mesh key={'h' + x} position={[x, 0.98, -2.5]} material={m.head}><boxGeometry args={[0.36, 0.12, 0.06]} /></mesh>
      ))}
      {/* rear: tail lights, plate, spare wheel on the tailgate */}
      {[-0.82, 0.82].map((x) => (
        <mesh key={'t' + x} position={[x, 1.05, 2.5]} material={m.tail}><boxGeometry args={[0.14, 0.42, 0.05]} /></mesh>
      ))}
      <mesh position={[0, 0.62, 2.51]} material={m.plate}><boxGeometry args={[0.52, 0.13, 0.02]} /></mesh>
      <mesh position={[0, 0.42, 2.5]} material={m.black}><boxGeometry args={[1.7, 0.1, 0.08]} /></mesh>
      <group position={[0, 1.05, 2.63]}>
        <mesh rotation-x={Math.PI / 2} material={m.tyre}><cylinderGeometry args={[0.4, 0.4, 0.24, 24]} /></mesh>
        <mesh rotation-x={Math.PI / 2} position-z={0.12} material={m.paint}><cylinderGeometry args={[0.3, 0.3, 0.04, 24]} /></mesh>
      </group>
      {[-1.06, 1.06].map((x) => (
        <mesh key={'m' + x} position={[x, 1.38, -0.9]} material={m.black}><boxGeometry args={[0.16, 0.16, 0.22]} /></mesh>
      ))}
      {[[-0.9, -1.45], [0.9, -1.45], [-0.9, 1.45], [0.9, 1.45]].map(([x, z], i) => (
        <Wheel key={i} m={m} r={R} w={0.32} position={[x, R, z]} setRef={wheel} />
      ))}
    </>
  )
}

function Van({ g, m, wheel }) {
  const R = 0.38
  return (
    <>
      <mesh geometry={g.body} material={m.paint} />
      <mesh geometry={g.windshield} material={m.glass} />
      <mesh geometry={g.windows} material={m.glass} />
      <Shadow w={2.9} l={6.0} m={m} />
      {/* window pillars along the side */}
      {[-1.6, -0.6, 0.35].map((z) => (
        <mesh key={'p' + z} position={[0, 1.72, z]} material={m.paint}><boxGeometry args={[1.92, 0.54, 0.1]} /></mesh>
      ))}
      {/* sliding-door line */}
      {[-0.94, 0.94].map((x) => (
        <mesh key={'d' + x} position={[x, 0.9, -0.2]} material={m.black}><boxGeometry args={[0.02, 0.9, 0.02]} /></mesh>
      ))}
      {/* front */}
      {[-0.68, 0.68].map((x) => (
        <mesh key={'h' + x} position={[x, 0.98, -2.52]} rotation-x={-0.4} material={m.head}><boxGeometry args={[0.38, 0.1, 0.06]} /></mesh>
      ))}
      <mesh position={[0, 0.72, -2.55]} material={m.black}><boxGeometry args={[1.0, 0.22, 0.04]} /></mesh>
      {/* rear: tall tail lights, plate, bumper */}
      {[-0.84, 0.84].map((x) => (
        <mesh key={'t' + x} position={[x, 1.05, 2.55]} material={m.tail}><boxGeometry args={[0.12, 0.55, 0.05]} /></mesh>
      ))}
      <mesh position={[0, 1.35, 2.55]} material={m.glass}><boxGeometry args={[1.4, 0.5, 0.02]} /></mesh>
      <mesh position={[0, 0.62, 2.56]} material={m.plate}><boxGeometry args={[0.52, 0.13, 0.02]} /></mesh>
      <mesh position={[0, 0.4, 2.55]} material={m.black}><boxGeometry args={[1.8, 0.1, 0.08]} /></mesh>
      {[-1.0, 1.0].map((x) => (
        <mesh key={'m' + x} position={[x, 1.5, -1.6]} material={m.black}><boxGeometry args={[0.14, 0.24, 0.12]} /></mesh>
      ))}
      {[[-0.86, -1.7], [0.86, -1.7], [-0.86, 1.4], [0.86, 1.4]].map(([x, z], i) => (
        <Wheel key={i} m={m} r={R} w={0.26} position={[x, R, z]} setRef={wheel} />
      ))}
    </>
  )
}

function TukTuk({ g, m, wheel }) {
  const R = 0.26
  return (
    <>
      <mesh geometry={g.tub} material={m.paint} />
      <mesh geometry={g.nose} material={m.paint} />
      <Shadow w={2.0} l={3.4} m={m} />
      {/* windscreen */}
      <mesh position={[0, 1.5, -1.0]} rotation-x={0.22} material={m.glass}><boxGeometry args={[1.1, 0.8, 0.03]} /></mesh>
      {/* soft-top canopy, posts and back panel */}
      <mesh position={[0, 2.0, 0.1]} material={m.canvas}><boxGeometry args={[1.32, 0.1, 2.35]} /></mesh>
      {[[-0.6, -0.88], [0.6, -0.88], [-0.6, 1.25], [0.6, 1.25]].map(([x, z]) => (
        <mesh key={x + ':' + z} position={[x, 1.5, z]} material={m.black}><boxGeometry args={[0.05, 1.0, 0.05]} /></mesh>
      ))}
      <mesh position={[0, 1.5, 1.3]} material={m.canvas}><boxGeometry args={[1.25, 0.95, 0.04]} /></mesh>
      <mesh position={[0, 1.55, 1.33]} material={m.glass}><boxGeometry args={[0.6, 0.3, 0.02]} /></mesh>
      {/* bench seat */}
      <mesh position={[0, 1.08, 0.75]} material={m.black}><boxGeometry args={[1.1, 0.16, 0.6]} /></mesh>
      {/* chrome bar on the back and a decorative stripe */}
      <mesh position={[0, 0.7, 1.37]} material={m.chrome}><boxGeometry args={[1.1, 0.04, 0.04]} /></mesh>
      {[-0.61, 0.61].map((x) => (
        <mesh key={'s' + x} position={[x, 0.8, 0.3]} material={m.tail}><boxGeometry args={[0.02, 0.03, 1.6]} /></mesh>
      ))}
      {/* single round headlight and small tail lights */}
      <mesh position={[0, 0.92, -1.37]} rotation-x={Math.PI / 2} material={m.head}><cylinderGeometry args={[0.11, 0.11, 0.05, 20]} /></mesh>
      {[-0.5, 0.5].map((x) => (
        <mesh key={'t' + x} position={[x, 0.85, 1.36]} material={m.tail}><boxGeometry args={[0.16, 0.1, 0.04]} /></mesh>
      ))}
      {/* front fork and mudguard */}
      <mesh position={[0, 0.45, -1.05]} material={m.black}><boxGeometry args={[0.08, 0.4, 0.08]} /></mesh>
      <mesh position={[0, 0.58, -1.05]} material={m.paint}><boxGeometry args={[0.26, 0.05, 0.5]} /></mesh>
      <Wheel m={m} r={R} w={0.16} position={[0, R, -1.05]} setRef={wheel} />
      {[-0.52, 0.52].map((x) => (
        <Wheel key={x} m={m} r={R} w={0.16} position={[x, R, 0.75]} setRef={wheel} />
      ))}
    </>
  )
}

const BODIES = { sedan: Sedan, suv: Suv, van: Van, tuktuk: TukTuk }

/**
 * All the vehicles, stacked on the same spot. The one named by `active.current`
 * springs into view; the others shrink away.
 * `spin` is a ref with the wheel rotation (radians, for a wheel of BASE_R), driven by scrolling.
 * Noses face -Z, so the camera behind sees the tail lights.
 */
const CarModel = forwardRef(function CarModel({ spin, active, ...props }, ref) {
  const gl = useThree((s) => s.gl)
  const wheels = useRef(new Set())
  const wheel = useCallback((el) => { if (el) wheels.current.add(el) }, [])
  const groups = useRef([])
  const springs = useRef(VEHICLES.map((_, i) => ({ s: i === 0 ? 1 : 0, v: 0 })))
  const ring = useRef()
  const ringT = useRef(9)
  const shown = useRef(0)
  const target = useMemo(() => new THREE.Color(), [])

  const m = useMemo(() => ({
    paint: new THREE.MeshPhysicalMaterial({ color: paint.color, metalness: 0.5, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#0a1220', metalness: 0.3, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.4 }),
    black: new THREE.MeshStandardMaterial({ color: '#08090c', roughness: 0.5 }),
    canvas: new THREE.MeshStandardMaterial({ color: '#111216', roughness: 0.95 }),
    tyre: new THREE.MeshStandardMaterial({ color: '#0d0d0f', roughness: 0.9 }),
    rim: new THREE.MeshStandardMaterial({ color: '#9aa0aa', metalness: 0.9, roughness: 0.3 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 1, roughness: 0.15 }),
    head: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 5, toneMapped: false }),
    tail: new THREE.MeshStandardMaterial({ color: '#ff1a1a', emissive: '#ff1a1a', emissiveIntensity: 4, toneMapped: false }),
    plate: new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.6 }),
    shadow: new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    ring: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
  }), [])
  const geo = useMemo(buildGeometry, [])

  // Studio reflections on the vehicles only (gives the paint and glass a realistic shine)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    Object.values(m).forEach((mat) => {
      if (mat.isMeshStandardMaterial) { mat.envMap = env; mat.needsUpdate = true }
    })
    return () => { env.dispose(); pmrem.dispose() }
  }, [gl, m])

  // Headlight beam that lights the road ahead
  const beam = useMemo(() => {
    const light = new THREE.SpotLight('#fff4e0', 60, 40, 0.45, 0.6, 1.2)
    light.position.set(0, 0.75, -2.45)
    light.target.position.set(0, 0, -14)
    return light
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30)
    m.paint.color.lerp(target.set(paint.color), Math.min(1, dt * 6))
    wheels.current.forEach((w) => { if (w) w.rotation.x = spin.current * w.userData.ratio })

    const now = active?.current ?? 0
    if (now !== shown.current) { shown.current = now; ringT.current = 0 }

    // springy pop-in / shrink-out for each vehicle
    springs.current.forEach((sp, i) => {
      const goal = i === now ? 1 : 0
      const stiffness = goal ? 140 : 260
      sp.v += ((goal - sp.s) * stiffness - sp.v * (goal ? 11 : 26)) * dt
      sp.s += sp.v * dt
      const grp = groups.current[i]
      if (!grp) return
      const s = Math.max(0.0001, sp.s)
      grp.visible = sp.s > 0.01
      grp.scale.setScalar(s)
      grp.position.y = goal ? Math.max(0, (1 - Math.min(1, sp.s)) * 0.9) : 0 // little hop as it lands
    })

    // glowing ring that bursts outward on each swap
    ringT.current += dt
    const r = ringT.current
    ring.current.visible = r < 0.8
    ring.current.scale.setScalar(1 + r * 9)
    m.ring.opacity = Math.max(0, 0.9 - r * 1.15)
    m.ring.color.copy(m.paint.color).lerp(target.set('#ffffff'), 0.4)
  })

  return (
    <group ref={ref} {...props}>
      {VEHICLES.map((name, i) => {
        const Body = BODIES[name]
        return (
          <group key={name} ref={(el) => (groups.current[i] = el)} visible={i === 0}>
            <Body g={geo[name]} m={m} wheel={wheel} />
          </group>
        )
      })}

      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.05} material={m.ring} visible={false}>
        <ringGeometry args={[0.55, 0.62, 48]} />
      </mesh>

      <primitive object={beam} />
      <primitive object={beam.target} />

      {/* studio-style key and rim lights so the paint shines at night */}
      <pointLight position={[3.2, 3.2, 1.5]} intensity={28} distance={14} color="#ffffff" />
      <pointLight position={[-2.5, 2.2, 3.5]} intensity={10} distance={10} color="#fde7c7" />
      <pointLight position={[0, 4, -3]} intensity={8} distance={10} color="#c7d7fe" />
    </group>
  )
})

export default CarModel
