import { Box3, Mesh } from 'three'
import type { Object3D } from 'three'
import { HOUSE, PARTITIONS } from '../models/house/houseLayout'
import { ATTIC, STAIR_FOOTPRINTS } from '../models/house/atticLayout'

export type FloorPoint = { x: number; z: number }
type Bounds = { left: number; right: number; back: number; front: number }

const CLEARANCE = 0.14
const CELL = 0.2
const columns = Math.round(HOUSE.width / CELL)
const rows = Math.round(HOUSE.depth / CELL)
const roomBounds: Bounds = {
  left: -HOUSE.width / 2 + CLEARANCE,
  right: HOUSE.width / 2 - CLEARANCE,
  back: -HOUSE.depth / 2 + CLEARANCE,
  front: HOUSE.depth / 2 - CLEARANCE,
}

function insideBounds({ x, z }: FloorPoint, b: Bounds) {
  return x >= b.left && x <= b.right && z >= b.back && z <= b.front
}

function expand(left: number, right: number, back: number, front: number): Bounds {
  return { left: left - CLEARANCE, right: right + CLEARANCE, back: back - CLEARANCE, front: front + CLEARANCE }
}

function cellCenter(index: number): FloorPoint {
  return {
    x: (index % columns + 0.5) * CELL - HOUSE.width / 2,
    z: (Math.floor(index / columns) + 0.5) * CELL - HOUSE.depth / 2,
  }
}

/** Model-space footprints are read after the room's placement and rotation have been applied. */
export function buildWalkMap(furnishings: Object3D) {
  const obstacles = PARTITIONS.map(({ x, z, width, depth }) =>
    expand(x - width / 2, x + width / 2, z - depth / 2, z + depth / 2),
  )
  for (const flight of STAIR_FOOTPRINTS) {
    obstacles.push(expand(flight.left, flight.right, flight.back, flight.front))
  }
  furnishings.updateWorldMatrix(true, true)
  const box = new Box3()
  furnishings.traverseVisible((part) => {
    if (!(part instanceof Mesh)) return
    box.setFromObject(part)
    // A rug is walkable; a high lampshade or wall picture is above the walker.
    if (box.isEmpty() || box.max.y <= 0.12 || box.min.y > 1.78) return
    obstacles.push(expand(box.min.x, box.max.x, box.min.z, box.max.z))
  })
  const canStand = (point: FloorPoint) =>
    insideBounds(point, roomBounds) && !obstacles.some((obstacle) => insideBounds(point, obstacle))

  function clearLine(a: FloorPoint, b: FloorPoint) {
    if (!insideBounds(a, roomBounds) || !insideBounds(b, roomBounds)) return false
    // Clip the segment's parameter interval [0,1] against each expanded rectangle.
    const dx = b.x - a.x
    const dz = b.z - a.z
    for (const box of obstacles) {
      let enter = 0
      let leave = 1
      if (dx === 0) {
        if (a.x < box.left || a.x > box.right) continue
      } else {
        const tx1 = (box.left - a.x) / dx, tx2 = (box.right - a.x) / dx
        enter = Math.max(enter, Math.min(tx1, tx2))
        leave = Math.min(leave, Math.max(tx1, tx2))
      }
      if (dz === 0) {
        if (a.z < box.back || a.z > box.front) continue
      } else {
        const tz1 = (box.back - a.z) / dz, tz2 = (box.front - a.z) / dz
        enter = Math.max(enter, Math.min(tz1, tz2))
        leave = Math.min(leave, Math.max(tz1, tz2))
      }
      if (enter <= leave) return false
    }
    return true
  }

  const cells = Array.from({ length: columns * rows }, (_, i) => cellCenter(i))
  const walkable = cells.map(canStand)

  function nearestCell(point: FloorPoint) {
    let best = -1
    let distance = CELL * 2.5
    for (let i = 0; i < cells.length; i++) {
      if (!walkable[i]) continue
      const cell = cells[i]
      const candidate = Math.hypot(cell.x - point.x, cell.z - point.z)
      if (candidate < distance && clearLine(point, cell)) {
        best = i
        distance = candidate
      }
    }
    return best
  }

  /** Flood-fill the connected floor, then remove intermediate nodes along clear sight lines. */
  function route(start: FloorPoint, end: FloorPoint): FloorPoint[] {
    if (clearLine(start, end)) return [end]
    const first = nearestCell(start)
    const last = nearestCell(end)
    if (first === -1 || last === -1) return []
    const previous = new Int32Array(cells.length).fill(-1)
    const queue = [first]
    previous[first] = first
    for (let i = 0; i < queue.length && previous[last] === -1; i++) {
      const from = queue[i]
      const candidates = [from - columns, from + columns]
      if (from % columns > 0) candidates.push(from - 1)
      if (from % columns < columns - 1) candidates.push(from + 1)
      for (const next of candidates) {
        if (!walkable[next] || previous[next] !== -1 || !clearLine(cells[from], cells[next])) continue
        previous[next] = from
        queue.push(next)
      }
    }
    if (previous[last] === -1) return []
    const path = [end]
    for (let current = last; current !== first; current = previous[current]) path.push(cells[current])
    path.push(cells[first])
    path.reverse()
    const result: FloorPoint[] = []
    let anchor = start
    for (let i = 0; i < path.length; i++) {
      while (i + 1 < path.length && clearLine(anchor, path[i + 1])) i++
      result.push(path[i])
      anchor = path[i]
    }
    return result
  }

  return { canStand, route, clearLine }
}

// The clear aisle beneath the ridge is convex. Its edges leave walking clearance
// at the pitched rafters, the furnishings under the eaves and the stairwell rail.
export const atticWalkMap = {
  clearLine(start: FloorPoint, end: FloorPoint) {
    return insideBounds(start, ATTIC.walkBounds) && insideBounds(end, ATTIC.walkBounds)
  },
  route(start: FloorPoint, end: FloorPoint): FloorPoint[] {
    return this.clearLine(start, end) ? [end] : []
  },
}
