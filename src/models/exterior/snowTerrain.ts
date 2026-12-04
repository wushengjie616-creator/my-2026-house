import { BufferAttribute, BufferGeometry, Color, MathUtils } from 'three'
import { HOUSE } from '../house/houseLayout'

export const FRONT_Z = HOUSE.depth / 2 + HOUSE.wallThickness
export const WINDOW_X = 3.55
export const DETAIL_TILE_SIZE = 3.4
export const SNOWMAN_POSITION = { x: 5.65, z: 6.15 } as const

// Crest center, direction along crest, length, windward width, lee width and height.
// Shorter lee slopes catch a blue shadow. Several intersect at the cabin corners.
const banks = [
  [-3.65, 4.67, -0.08, 2.45, 1.10, 0.54, 0.86],
  [4.38, 4.62, 0.10, 2.32, 1.05, 0.52, 0.84],
  [-6.58, 2.72, 1.29, 2.71, 1.14, 0.63, 0.75],
  [6.63, -0.18, 1.53, 3.25, 1.14, 0.56, 0.77],
  [-7.96, 3.61, -0.46, 1.72, 1.28, 0.64, 0.65],
  [-4.93, 7.82, -0.29, 2.05, 1.38, 0.63, 0.66],
  [7.63, 7.72, 0.36, 2.30, 1.50, 0.76, 0.85],
  [-9.80, 9.70, 0.29, 2.93, 1.60, 0.94, 0.85],
  [1.89, 12.48, -0.21, 3.28, 1.86, 0.77, 0.63],
].map(([x, z, angle, length, windward, lee, height]) => ({
  x, z, alongX: Math.cos(angle), alongZ: Math.sin(angle), length, windward, lee, height,
}))

// Broad drifts behind the cottage share the foreground's wind axis. They rise
// at the flanks and settle into a saddle behind the roof.
function distantSnowRelief(x: number, z: number) {
  if (z >= -12 || z < -85) return 0
  const farCrest = -43 - x * 0.14 + 2.5 * Math.sin(x * 0.083)
  const farDz = (z - farCrest) / (z > farCrest ? 7.8 : 13)
  const farHeight = 5.3 * Math.exp(-(((x + 26) / 17) ** 2))
    + 4.8 * Math.exp(-(((x - 28) / 19) ** 2))
  const nearCrest = -24 - x * 0.17 + 1.9 * Math.sin(x * 0.115 + 0.9)
  const nearDz = (z - nearCrest) / (z > nearCrest ? 4.4 : 8)
  const nearHeight = 2.7 * Math.exp(-(((x + 16) / 11) ** 2))
    + 2.4 * Math.exp(-(((x - 23) / 13) ** 2))
  const depth = farHeight * Math.exp(-farDz * farDz) + nearHeight * Math.exp(-nearDz * nearDz)
  return depth * MathUtils.smoothstep(-z, 12, 17)
}

function terrainHeight(x: number, z: number) {
  const beyondWall = Math.max(Math.abs(x) - HOUSE.width / 2 - HOUSE.wallThickness, Math.abs(z) - FRONT_Z)
  if (beyondWall < -0.2) return -0.34

  const radius = Math.hypot(x, z)
  const swells = Math.sin(x * 0.22 + z * 0.13) * Math.cos(z * 0.21)
    + 0.33 * Math.sin(x * 0.49 - z * 0.34)
  let depth = swells * (0.12 + 0.62 * MathUtils.smoothstep(radius, 13, 44))
  if (radius < 26) {
    for (const bank of banks) {
      const dx = x - bank.x
      const dz = z - bank.z
      const along = dx * bank.alongX + dz * bank.alongZ
      const across = dz * bank.alongX - dx * bank.alongZ - 0.14 * Math.sin(along * 1.28)
      const u = along / bank.length
      const v = across / (across > 0 ? bank.lee : bank.windward)
      depth += bank.height * Math.exp(-(u * u + v * v))
    }
  }

  // Snow banks flank a swept path. The top and bottom treads stay fully clear.
  if (z > FRONT_Z - 0.4) {
    const pathOffset = 0.22 * MathUtils.smoothstep(z, 5.7, 9)
    const clearAcross = 1 - MathUtils.smoothstep(Math.abs(x - pathOffset), 1.23, 2.05)
    const clearAlong = 1 - MathUtils.smoothstep(z, 6.9, 9.5)
    depth *= 1 - clearAcross * clearAlong
  }
  let y = -0.34 + depth * MathUtils.smoothstep(beyondWall, -0.20, 0.08)

  // A gently packed patch supports the snowman, with a soft rim around its feet.
  const snowmanDistance = Math.hypot(x - SNOWMAN_POSITION.x, z - SNOWMAN_POSITION.z)
  y = MathUtils.lerp(-0.21, y, MathUtils.smoothstep(snowmanDistance, 0.65, 1.46))
  return y + distantSnowRelief(x, z)
}

// Quarter-unit samples resolve narrow banks. The same mesh grows progressively
// coarser into the horizon, so turning the camera never exposes a tile seam.
const positiveAxis = [0]
for (const [end, step] of [[12, 0.25], [24, 0.75], [48, 2], [72, 4], [180, 9]]) {
  for (let p = positiveAxis[positiveAxis.length - 1] + step; p <= end; p += step) positiveAxis.push(p)
}
const axis = [...positiveAxis.slice(1).reverse().map((v) => -v), ...positiveAxis]
const samples = axis.length
const heights = new Float32Array(samples * samples)
for (let row = 0; row < samples; row++) {
  for (let col = 0; col < samples; col++) heights[row * samples + col] = terrainHeight(axis[col], axis[row])
}

function cellAt(value: number) {
  let min = 0
  let max = samples - 1
  while (max - min > 1) {
    const middle = (min + max) >> 1
    if (axis[middle] <= value) min = middle
    else max = middle
  }
  return min
}

/** World Y on the rendered snow triangles (including their interpolation). */
export function snowHeightAt(x: number, z: number) {
  const col = cellAt(x)
  const row = cellAt(z)
  const u = MathUtils.clamp((x - axis[col]) / (axis[col + 1] - axis[col]), 0, 1)
  const v = MathUtils.clamp((z - axis[row]) / (axis[row + 1] - axis[row]), 0, 1)
  const i = row * samples + col
  const a = heights[i], b = heights[i + 1], c = heights[i + samples], d = heights[i + samples + 1]
  return u + v <= 1
    ? a + u * (b - a) + v * (c - a)
    : d + (1 - u) * (c - d) + (1 - v) * (b - d)
}

export function makeSnowGeometry() {
  const positions = new Float32Array(heights.length * 3)
  const colors = new Float32Array(positions.length)
  const uvs = new Float32Array(heights.length * 2)
  const indices = new Uint16Array((samples - 1) ** 2 * 6)
  const frozen = new Color('#dee5f5')
  const powder = new Color('#fafaff')
  const reflected = new Color('#ffe2c0')
  const tint = new Color()
  let triangle = 0
  for (let row = 0; row < samples; row++) {
    for (let col = 0; col < samples; col++) {
      const x = axis[col], z = axis[row], i = row * samples + col
      const h = heights[i]
      positions.set([x, h, z], i * 3)
      uvs.set([x / DETAIL_TILE_SIZE, -z / DETAIL_TILE_SIZE], i * 2)
      const warm = Math.exp(-((Math.abs(x) - WINDOW_X) ** 2 / 3.8 + (z - FRONT_Z - 0.75) ** 2 / 2.85))
      tint.copy(frozen).lerp(powder, 0.33 + 0.63 * MathUtils.smoothstep(h, -0.55, 0.58))
      tint.lerp(reflected, warm * 0.87).toArray(colors, i * 3)
      if (row < samples - 1 && col < samples - 1) {
        indices.set([i, i + samples, i + 1, i + 1, i + samples, i + samples + 1], triangle)
        triangle += 6
      }
    }
  }
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new BufferAttribute(positions, 3))
  mesh.setAttribute('color', new BufferAttribute(colors, 3))
  mesh.setAttribute('uv', new BufferAttribute(uvs, 2))
  mesh.setIndex(new BufferAttribute(indices, 1))
  mesh.computeVertexNormals()
  return mesh
}
