import { HOUSE } from './houseLayout'

// World coordinates. From the plan view the staircase turns in the front-right corner.
export const ATTIC = {
  floorY: HOUSE.eaveHeight,
  opening: { left: 1.95, right: 5.96, back: 1.05, front: 3.96 },
  foot: { x: 5.38, z: -0.15 },
  turn: { x: 5.38, z: 3.36 },
  top: { x: 1.65, z: 3.36 },
  arrival: { x: 1.15, z: 2.5 },
  walkBounds: { left: -2.5, right: 1.6, back: -2.6, front: 3.42 },
} as const

// Foot positions at the starts and ends of the two flights and both landings.
export const STAIR_ROUTE = [
  { ...ATTIC.foot, y: 0 },
  { x: 5.38, y: 0, z: 0.14 },
  { x: 5.38, y: ATTIC.floorY / 2, z: 2.87 },
  { ...ATTIC.turn, y: ATTIC.floorY / 2 },
  { x: 4.88, y: ATTIC.floorY / 2, z: 3.36 },
  { x: ATTIC.opening.left, y: ATTIC.floorY, z: 3.36 },
  { ...ATTIC.top, y: ATTIC.floorY },
  { ...ATTIC.arrival, y: ATTIC.floorY },
]

export const STAIR_FOOTPRINTS = [
  { left: 4.88, right: 5.87, back: 0.14, front: 3.85 },
  { left: ATTIC.opening.left, right: 4.88, back: 2.87, front: 3.85 },
]
