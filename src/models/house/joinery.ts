import { Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Triple = [number, number, number]
export interface TimberPiece {
  size: Triple
  at: Triple
  color: string
  tilt?: Triple
  radius?: number
}

/** Bake fixed trim into one mesh, preserving the colour and rounded corners of each piece. */
export function joinPieces(pieces: TimberPiece[]) {
  const parts = pieces.map(({ size, at, color, tilt = [0, 0, 0], radius = 0.025 }) => {
    const geometry = new RoundedBoxGeometry(...size, 1, Math.min(radius, Math.min(...size) / 2))
    const matrix = new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...tilt)),
      new Vector3(1, 1, 1),
    )
    geometry.applyMatrix4(matrix)
    const tint = new Color(color)
    const colors = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    return geometry
  })
  const joined = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return joined
}
