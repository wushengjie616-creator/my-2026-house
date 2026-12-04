import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'

const TAU = Math.PI * 2
const KNOTS = [[0.18, 0.45], [0.78, 0.60], [0.54, 0.4], [0.12, 0.66], [0.84, 0.57], [0.38, 0.42], [0.63, 0.69], [0.26, 0.5]]

/** Seamless grain along U. A tile contains eight courses when plank seams are enabled. */
export function makeTimberTexture(withPlankSeams = true) {
  const width = 512, height = 256
  const pixels = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const v = y / height
    const course = Math.floor(v * 8)
    const row = (v * 8) % 1
    const [knotX, knotY] = KNOTS[course]
    const rowVariation = withPlankSeams ? 0.035 * Math.sin(course * 6.82) : 0
    for (let x = 0; x < width; x++) {
      const u = x / width
      const dx = ((u - knotX + 1.5) % 1) - 0.5
      const dy = row - knotY
      const knot = withPlankSeams ? Math.exp(-320 * dx * dx - 26 * dy * dy) : 0
      const warp = 0.045 * Math.sin(TAU * u + v * TAU) + 0.021 * Math.sin(TAU * u * 3 + TAU * v * 2)
      const drift = Math.sin(TAU * (v * 34 + warp + knot * 0.8))
      const fibre = Math.sin(TAU * (v * 97 + 0.13 * drift + warp * 2))
      let shade = 0.97 + rowVariation + 0.036 * drift + 0.022 * fibre
      if (withPlankSeams) {
        if (row < 0.035) shade *= 0.67
        else if (row < 0.085) shade *= 1.055
        shade -= knot * 0.08 + 0.25 * Math.exp(-2800 * dx * dx - 160 * dy * dy)
      }
      const i = (y * width + x) * 4
      pixels[i] = Math.min(255, 242 * shade)
      pixels[i + 1] = Math.min(255, 224 * shade)
      pixels[i + 2] = Math.min(255, 202 * shade)
      pixels[i + 3] = 255
    }
  }
  const texture = new DataTexture(pixels, width, height)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
