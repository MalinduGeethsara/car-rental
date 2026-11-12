import { forwardRef, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { paint } from '../lib/paint.js'

const WHEEL_R = 0.36

// Side profile of the lower body (length along X, front at +X). Wheel arches are cut with arcs.
function bodyShape() {
  const s = new THREE.Shape()
  s.moveTo(-2.18, 0.3)
  s.quadraticCurveTo(-2.32, 0.5, -2.27, 0.78) // rear bumper
  s.quadraticCurveTo(-2.22, 0.99, -1.95, 1.01) // trunk lip
  s.lineTo(-1.3, 1.04) // trunk deck
  s.lineTo(1.1, 1.06) // beltline
  s.quadraticCurveTo(1.7, 1.02, 2.1, 0.88) // hood
  s.quadraticCurveTo(2.31, 0.8, 2.29, 0.52) // nose
  s.quadraticCurveTo(2.27, 0.3, 2.08, 0.28) // front bumper
  s.lineTo(1.84, 0.28)
  s.absarc(1.35, 0.33, 0.49, 0, Math.PI, false) // front wheel arch
  s.lineTo(-0.86, 0.28)
  s.absarc(-1.35, 0.33, 0.49, 0, Math.PI, false) // rear wheel arch
  s.lineTo(-2.18, 0.28)
  s.closePath()
  return s
}

// Glass "greenhouse" on top of the body
function cabinShape() {
  const s = new THREE.Shape()
  s.moveTo(-1.32, 1.0)
  s.quadraticCurveTo(-0.98, 1.34, -0.62, 1.45) // rear window
  s.lineTo(0.4, 1.47) // roof line
  s.quadraticCurveTo(0.78, 1.38, 1.16, 1.02) // windshield
  s.closePath()
  return s
}

// Painted roof panel sitting on the glass
function roofShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.66, 1.43)
  s.lineTo(0.42, 1.45)
  s.lineTo(0.36, 1.5)
  s.lineTo(-0.6, 1.49)
  s.closePath()
  return s
}

// Extrude a side profile to a given width, centre it, and turn it so the car's nose points to -Z
function extrude(shape, width, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8,
    bevelSegments: 5, curveSegments: 24,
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

function Wheel({ position, setRef }) {
  const spokes = [0, 1, 2, 3, 4]
  return (
    <group position={position}>
      <group ref={setRef}>
        <mesh rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[WHEEL_R, WHEEL_R, 0.26, 32]} />
          <meshStandardMaterial color="#0d0d0f" roughness={0.9} />
        </mesh>
        <mesh rotation-z={Math.PI / 2} position-x={position[0] > 0 ? 0.11 : -0.11}>
          <cylinderGeometry args={[0.24, 0.24, 0.05, 28]} />
          <meshStandardMaterial color="#9aa0aa" metalness={0.9} roughness={0.3} />
        </mesh>
        {spokes.map((i) => (
          <mesh key={i} position-x={position[0] > 0 ? 0.14 : -0.14} rotation-x={(i / spokes.length) * Math.PI * 2}>
            <boxGeometry args={[0.03, 0.42, 0.06]} />
            <meshStandardMaterial color="#d4d8de" metalness={1} roughness={0.2} />
          </mesh>
        ))}
        <mesh rotation-z={Math.PI / 2} position-x={position[0] > 0 ? 0.15 : -0.15}>
          <cylinderGeometry args={[0.05, 0.05, 0.03, 16]} />
          <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * Procedural sedan. `spin` is a ref holding the wheel rotation (radians), driven by scrolling.
 * Nose faces -Z, so the camera behind it sees the tail lights.
 */
const CarModel = forwardRef(function CarModel({ spin, ...props }, ref) {
  const gl = useThree((s) => s.gl)
  const wheels = useRef([])
  const target = useMemo(() => new THREE.Color(), [])

  const parts = useMemo(() => {
    const m = {
      paint: new THREE.MeshPhysicalMaterial({ color: paint.color, metalness: 0.5, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#0a1220', metalness: 0.3, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.4 }),
      black: new THREE.MeshStandardMaterial({ color: '#08090c', roughness: 0.5 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 1, roughness: 0.15 }),
      head: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 5, toneMapped: false }),
      tail: new THREE.MeshStandardMaterial({ color: '#ff1a1a', emissive: '#ff1a1a', emissiveIntensity: 4, toneMapped: false }),
      plate: new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.6 }),
      shadow: new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    }
    const g = {
      body: extrude(bodyShape(), 1.82, 0.1),
      cabin: extrude(cabinShape(), 1.56, 0.07),
      roof: extrude(roofShape(), 1.5, 0.05),
    }
    return { m, g }
  }, [])

  // Studio reflections on the car only (gives the paint and glass a realistic shine)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    Object.values(parts.m).forEach((mat) => {
      if (mat.isMeshStandardMaterial) { mat.envMap = env; mat.needsUpdate = true }
    })
    return () => { env.dispose(); pmrem.dispose() }
  }, [gl, parts])

  // Headlight beam that lights the road ahead
  const beam = useMemo(() => {
    const light = new THREE.SpotLight('#fff4e0', 60, 40, 0.45, 0.6, 1.2)
    light.position.set(0, 0.75, -2.45)
    light.target.position.set(0, 0, -14)
    return light
  }, [])

  useFrame((_, dt) => {
    parts.m.paint.color.lerp(target.set(paint.color), Math.min(1, dt * 6))
    wheels.current.forEach((w) => { if (w) w.rotation.x = spin.current })
  })

  const { m, g } = parts
  return (
    <group ref={ref} {...props}>
      <mesh geometry={g.body} material={m.paint} />
      <mesh geometry={g.cabin} material={m.glass} />
      <mesh geometry={g.roof} material={m.paint} />

      {/* soft contact shadow */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.015} material={m.shadow}>
        <planeGeometry args={[2.8, 5.6]} />
      </mesh>

      {/* front: headlights, grille, badge */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={'h' + x} position={[x, 0.78, -2.31]} rotation-x={-0.35} material={m.head}>
          <boxGeometry args={[0.42, 0.07, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, 0.56, -2.39]} material={m.black}><boxGeometry args={[0.95, 0.2, 0.04]} /></mesh>
      <mesh position={[0, 0.56, -2.415]} material={m.chrome}><boxGeometry args={[0.97, 0.025, 0.02]} /></mesh>

      {/* rear: light bar, tail lights, plate, bumper trim */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={'t' + x} position={[x, 0.86, 2.355]} material={m.tail}>
          <boxGeometry args={[0.46, 0.1, 0.05]} />
        </mesh>
      ))}
      <mesh position={[0, 0.88, 2.35]} material={m.tail}><boxGeometry args={[0.8, 0.025, 0.04]} /></mesh>
      <mesh position={[0, 0.58, 2.405]} material={m.plate}><boxGeometry args={[0.52, 0.13, 0.02]} /></mesh>
      <mesh position={[0, 0.4, 2.395]} material={m.black}><boxGeometry args={[1.4, 0.06, 0.04]} /></mesh>

      {/* side mirrors and chrome window trim */}
      {[-1.0, 1.0].map((x) => (
        <group key={'m' + x} position={[x, 1.08, -0.8]}>
          <mesh material={m.paint}><boxGeometry args={[0.14, 0.11, 0.2]} /></mesh>
          <mesh position-x={x > 0 ? -0.08 : 0.08} material={m.black}><boxGeometry args={[0.06, 0.05, 0.08]} /></mesh>
        </group>
      ))}
      {[-0.79, 0.79].map((x) => (
        <mesh key={'c' + x} position={[x, 1.03, -0.08]} material={m.chrome}><boxGeometry args={[0.02, 0.02, 2.4]} /></mesh>
      ))}

      {/* wheels: front at -Z */}
      {[[-0.86, WHEEL_R, -1.35], [0.86, WHEEL_R, -1.35], [-0.86, WHEEL_R, 1.35], [0.86, WHEEL_R, 1.35]].map((p, i) => (
        <Wheel key={i} position={p} setRef={(el) => (wheels.current[i] = el)} />
      ))}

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
