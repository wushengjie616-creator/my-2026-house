import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { DETAIL_TILE_SIZE } from './snowTerrain'

const SIZE = 256
const TAU = Math.PI * 2

function randomGrain(x: number, y: number) {
  let bits = Math.imul(x + 37, 0x1f1f1f1f) ^ Math.imul(y + 117, 0x6c8e9cf5)
  bits = Math.imul(bits ^ (bits >>> 15), 0x45d9f3b)
  return ((bits ^ (bits >>> 13)) >>> 0) / 0xffffffff
}

function tiledTexture(rgba: Uint8Array) {
  const tex = new DataTexture(rgba, SIZE, SIZE)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.magFilter = LinearFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/** A small seamless tile supplies wind-combed ripples and finer powder grains.
 * Mip filtering averages out the grains on distant slopes. */
export function makeSnowDetail() {
  const height = new Float32Array(SIZE * SIZE)
  const albedo = new Uint8Array(height.length * 4)
  const normals = new Uint8Array(albedo.length)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x
      const u = x / SIZE * TAU, v = y / SIZE * TAU
      const bend = Math.sin(u - v) * 0.68 + Math.sin(2 * u + v) * 0.36
      const phase = 3 * u + 7 * v + 3.2 * bend + 0.44 * Math.sin(3 * u - 2 * v)
      const crest = (Math.cos(phase) * 0.5 + 0.5) ** 3
      const exposed = Math.max(0, 0.33 + 0.35 * Math.sin(u + v) + 0.28 * Math.sin(2 * u - v)) ** 2
      const grain = randomGrain(x, y)
      height[i] = 0.009 * exposed * crest + 0.0013 * exposed * Math.sin(7 * u + 12 * v + bend)
        + 0.0025 * (grain - 0.5)
      const value = Math.round(240 + 6 * exposed * crest + 8 * grain + (grain > 0.975 ? 4 : 0))
      albedo.set([value, Math.min(255, value + 1), Math.min(255, value + 2), 255], i * 4)
    }
  }

  const inverseDiameter = SIZE / (2 * DETAIL_TILE_SIZE)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const left = height[y * SIZE + (x + SIZE - 1) % SIZE]
      const right = height[y * SIZE + (x + 1) % SIZE]
      const down = height[((y + SIZE - 1) % SIZE) * SIZE + x]
      const up = height[((y + 1) % SIZE) * SIZE + x]
      const nx = (left - right) * inverseDiameter, ny = (down - up) * inverseDiameter
      const length = Math.hypot(nx, ny, 1)
      normals.set([Math.round(127.5 * (nx / length + 1)), Math.round(127.5 * (ny / length + 1)),
        Math.round(127.5 * (1 / length + 1)), 255], (y * SIZE + x) * 4)
    }
  }
  const map = tiledTexture(albedo)
  map.colorSpace = SRGBColorSpace
  return { map, normalMap: tiledTexture(normals) }
}
