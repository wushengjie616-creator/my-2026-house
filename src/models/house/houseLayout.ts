// 所有尺寸使用同一模型单位。Y 向上，+Z 指向前门，首层地板顶为 Y=0。
export const HOUSE = {
  width: 12,
  depth: 8,
  wallThickness: 0.3,
  eaveHeight: 3.8,
  ridgeHeight: 8,
  atticFloorThickness: 0.18,
  doorWidth: 1.8,
  doorHeight: 2.6,
  dividerHeight: 1.5,
  dividerThickness: 0.15,
} as const

interface RoomLayout {
  center: [number, number, number]
  width: number
  depth: number
}

export const ROOMS = {
  bedroom: { center: [-4, 0, -2], width: 4, depth: 4 },
  study: { center: [0, 0, -2], width: 4, depth: 4 },
  kitchen: { center: [4, 0, 0], width: 4, depth: 8 },
  wardrobe: { center: [-4, 0, 2], width: 4, depth: 4 },
  livingRoom: { center: [0, 0, 2], width: 4, depth: 4 },
} satisfies Record<string, RoomLayout>

export const PASSAGE_WIDTH = 1.15

// center 指墙所在的坐标；openings 是沿墙各门洞的中心，按坐标从小到大排列。
function wallSegments(axis: 'x' | 'z', center: number, start: number, end: number, openings: number[]) {
  const edges = [start, ...openings.flatMap(at => [at - PASSAGE_WIDTH / 2, at + PASSAGE_WIDTH / 2]), end]
  const segments = []
  for (let i = 0; i < edges.length; i += 2) {
    const length = edges[i + 1] - edges[i]
    const mid = (edges[i] + edges[i + 1]) / 2
    segments.push(axis === 'x'
      ? { x: mid, z: center, width: length, depth: HOUSE.dividerThickness }
      : { x: center, z: mid, width: HOUSE.dividerThickness, depth: length })
  }
  return segments
}

// 建筑组件和漫游碰撞共用这些墙段。门洞始终是真实的空间。
export const PARTITIONS = [
  ...wallSegments('z', -2, -HOUSE.depth / 2, HOUSE.depth / 2, [-1, 1.05]),
  ...wallSegments('z',  2, -HOUSE.depth / 2, HOUSE.depth / 2, [-1, 1.05]),
  ...wallSegments('x', 0, -HOUSE.width / 2, -2, [-3.1]),
  ...wallSegments('x', 0, -2, 2, [1.1]),
]
