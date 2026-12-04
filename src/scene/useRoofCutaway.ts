import { useCallback, useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { Material, MathUtils, Mesh, Plane, Vector3 } from 'three'
import { HOUSE } from '../models/house/houseLayout'

const ABOVE_ROOF = HOUSE.ridgeHeight + 2
const OVERVIEW_WALL_HEIGHT = 1.05

/** Apply the same world-space cut to the shell's colour, shadow and pointer passes. */
export function useRoofCutaway() {
  const get = useThree(state => state.get)
  const plane = useMemo(() => new Plane(new Vector3(0, -1, 0), ABOVE_ROOF), [])

  useLayoutEffect(() => {
    const { gl, scene, events, setEvents } = get()
    const shell = scene.getObjectByName('Cabin shell')
    if (!shell) return

    const originals = new Map<Mesh, Material | Material[]>()
    const copies = new Map<Material, Material>()
    function cutMaterial(source: Material) {
      let copy = copies.get(source)
      if (!copy) {
        copy = source.clone()
        copy.clippingPlanes = [...(source.clippingPlanes ?? []), plane]
        copy.clipShadows = true
        copies.set(source, copy)
      }
      return copy
    }
    shell.traverse(object => {
      if (!(object instanceof Mesh)) return
      originals.set(object, object.material)
      object.material = Array.isArray(object.material) ? object.material.map(cutMaterial) : cutMaterial(object.material)
    })

    const oldFilter = events.filter
    const oldClipping = gl.localClippingEnabled
    gl.localClippingEnabled = true
    setEvents({ filter: (hits, state) => {
      const visible = plane.constant === ABOVE_ROOF ? hits : hits.filter(hit =>
        !(hit.object instanceof Mesh && originals.has(hit.object)) || plane.distanceToPoint(hit.point) >= 0,
      )
      return oldFilter ? oldFilter(visible, state) : visible
    } })
    return () => {
      setEvents({ filter: oldFilter })
      gl.localClippingEnabled = oldClipping
      for (const [mesh, original] of originals) mesh.material = original
      for (const material of copies.values()) material.dispose()
    }
  }, [get, plane])

  return useCallback((amount: number) => {
    // Clear the ceiling during the initial part of the lift, before the camera passes through it.
    const height = MathUtils.lerp(ABOVE_ROOF, OVERVIEW_WALL_HEIGHT, MathUtils.smoothstep(amount, 0, 0.18))
    plane.setComponents(0, -1, 0, height)
  }, [plane])
}
