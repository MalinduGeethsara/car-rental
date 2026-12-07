import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

export const smooth = (t) => t * t * (3 - 2 * t)
export const clamp01 = (v) => Math.min(1, Math.max(0, v))

// Small seeded random so the scene looks the same on every visit
export function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

/** Many copies of one mesh; `place(object3d, index)` sets each copy's transform */
export function Instances({ count, geometry, material, place }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      m.position.set(0, 0, 0)
      m.rotation.set(0, 0, 0)
      m.scale.set(1, 1, 1)
      place(m, i)
      m.updateMatrix()
      ref.current.setMatrixAt(i, m.matrix)
    }
    ref.current.count = count
    ref.current.instanceMatrix.needsUpdate = true
  }, [count, place])
  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />
}
