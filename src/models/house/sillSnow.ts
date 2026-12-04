import { BufferGeometry, Float32BufferAttribute } from 'three'
import { HOUSE } from './houseLayout'

/** A shallow drift caught on the back of each ledge. Feather its margins into the timber. */
export function makeSillSnow(width: number, height: number, seed: number) {
  const positions: number[] = [], colors: number[] = [], faces: number[] = []
  const cols = 42, rows = 8
  for (const top of [false, true]) {
    const offset = positions.length / 3
    const phase = seed + (top ? 1.8 : 0)
    const half = (width + 0.22) * (top ? 0.39 : 0.48)
    const shift = (top ? -0.11 : 0.015) * width
    const level = top ? height / 2 + 0.175 : -height / 2 + 0.025
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      for (let i = 0; i <= cols; i++) {
        const u = 2 * i / cols - 1
        const x = u * half + shift
        const taper = Math.max(0, 1 - u ** 6)
        const pocket = 0.5 + 0.32 * Math.sin(3.3 * x + phase) + 0.15 * Math.cos(6.7 * x - phase)
        const back = HOUSE.wallThickness + 0.006 + 0.014 * (1 - pocket)
        const spread = (top ? 0.13 : 0.19) * (0.72 + 0.25 * pocket) * (0.28 + 0.72 * taper)
        const mound = Math.sin(Math.PI * v) ** 0.86 * (1.25 - 0.55 * v)
        const depth = (top ? 0.045 : 0.072) * (0.5 + 0.75 * pocket) * taper * mound
        positions.push(x, level - 0.004 + depth, back + v * spread)
        const shade = 0.87 + 0.08 * mound + 0.03 * pocket
        colors.push(shade * 0.97, shade, Math.min(shade * 1.035, 1))
        if (i && j) {
          const d = offset + j * (cols + 1) + i
          faces.push(d - cols - 2, d - 1, d - cols - 1, d - cols - 1, d - 1, d)
        }
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}
