import { useMemo } from 'react'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, PlaneGeometry } from 'three'
import { makeSillSnow } from './sillSnow'
import { HOUSE } from './houseLayout'
import { joinPieces, type TimberPiece } from './joinery'

export interface WindowOpening {
  x: number
  y: number
  width: number
  height: number
}

function windowTrim(width: number, height: number) {
  const w = width / 2, h = height / 2
  const outer = HOUSE.wallThickness
  const trim: TimberPiece[] = []
  for (const sign of [-1, 1]) {
    trim.push({ size: [0.14, height + 0.2, 0.15], at: [sign * (w + 0.025), 0, outer + 0.055], color: '#a56e44' })
    trim.push({ size: [0.08, height, 0.15], at: [sign * w, 0, -0.025], color: '#a67a55' })
    trim.push({ size: [width + 0.15, 0.09, 0.12], at: [0, sign * h, -0.04], color: '#cba377' })
  }
  trim.push(
    { size: [width + 0.38, 0.19, 0.26], at: [0, h + 0.08, outer + 0.06], color: '#a46d47', radius: 0.055 },
    { size: [width + 0.36, 0.16, 0.34], at: [0, -h - 0.055, outer + 0.10], color: '#94613e', radius: 0.04 },
    { size: [0.065, height, 0.095], at: [0, 0, outer * 0.56], color: '#bc8d55' },
    { size: [width, 0.065, 0.095], at: [0, height * 0.03, outer * 0.56], color: '#cb9a64' },
  )
  return joinPieces(trim)
}

function curtainGeometry(width: number, height: number) {
  const positions: number[] = [], faces: number[] = []
  const cols = 14, rows = 15
  for (const sign of [-1, 1]) {
    const offset = positions.length / 3
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const gathered = t < 0.64 ? 1 - t / 0.64 : (t - 0.64) / 0.36
      const span = width * (0.07 + 0.24 * gathered * (t < 0.64 ? 1 : 0.6))
      for (let i = 0; i <= cols; i++) {
        const s = i / cols
        const pleat = Math.sin(6 * Math.PI * s)
        positions.push(sign * (width / 2 - s * span), height * (0.5 - t) + 0.032 * t * pleat,
          0.055 + (0.018 + gathered * 0.035) * pleat)
        if (!i || !j) continue
        const d = offset + j * (cols + 1) + i
        faces.push(d - cols - 2, d - cols - 1, d, d - cols - 2, d, d - 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

function windowLight(width: number, height: number) {
  const pane = new PlaneGeometry(width, height, 14, 12)
  const uv = pane.attributes.uv
  const colors = new Float32Array(uv.count * 3)
  const amber = new Color('#eba45d'), cream = new Color('#fff3c5'), tint = new Color()
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i) - 0.5, y = uv.getY(i) - 0.37
    const glow = Math.exp(-4.6 * x * x - 2.8 * y * y)
    tint.copy(amber).lerp(cream, glow).toArray(colors, i * 3)
  }
  pane.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return pane
}

/** Local +Z faces out of the cabin; the glass sits inside a real wall opening. */
export function CabinWindow({ x, y, width, height }: WindowOpening) {
  const trim = useMemo(() => windowTrim(width, height), [width, height])
  const curtains = useMemo(() => curtainGeometry(width, height), [width, height])
  const glow = useMemo(() => windowLight(width, height), [width, height])
  const sillSnow = useMemo(() => makeSillSnow(width, height, 2.7 * x + y), [width, height, x, y])
  return (
    <group position={[x, y, 0]}>
      <mesh geometry={trim} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.82} />
      </mesh>
      <mesh name="Window ledge powder" geometry={sillSnow} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.93} />
      </mesh>
      <mesh geometry={curtains}>
        <meshStandardMaterial color="#f3d5a1" emissive="#eba251" emissiveIntensity={0.55} side={DoubleSide} roughness={1} />
      </mesh>
      <mesh geometry={glow} position={[0, 0, 0.008]}>
        <meshBasicMaterial vertexColors transparent opacity={0.82} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.14]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color="#9aaac8" emissive="#7183aa" emissiveIntensity={0.15} transparent opacity={0.13} depthWrite={false} roughness={0.18} />
      </mesh>
    </group>
  )
}
