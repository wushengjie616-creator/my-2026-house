import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute } from 'three'

type Vertex = [number, number, number]

interface BranchMesh {
  positions: number[]
  indices: number[]
  colors: number[]
}

// A tapered, drooping spray with an elliptical section. Snow uses the same
// branch direction, so its cap rests on the needles even around the back.
function addSpray(
  mesh: BranchMesh, root: Vertex, angle: number, length: number,
  width: number, thickness: number, drop: number, color: Color,
) {
  const rings = 8
  const sides = 10
  const first = mesh.positions.length / 3
  const dx = Math.cos(angle)
  const dz = Math.sin(angle)
  for (let row = 0; row <= rings; row++) {
    const t = row / rings
    const taper = Math.max(0.015, Math.sin(Math.PI * t) ** 0.68)
    const y = root[1] - drop * t + 0.065 * Math.sin(t * Math.PI * 2)
    for (let col = 0; col < sides; col++) {
      const arc = col / sides * Math.PI * 2
      const side = width * taper * Math.cos(arc)
      mesh.positions.push(
        root[0] + dx * length * t - dz * side,
        y + thickness * taper * Math.sin(arc),
        root[2] + dz * length * t + dx * side,
      )
      mesh.colors.push(color.r, color.g, color.b)
      if (row === rings) continue
      const here = first + row * sides + col
      const next = first + row * sides + (col + 1) % sides
      mesh.indices.push(here, here + sides, next + sides, here, next + sides, next)
    }
  }
}

function makeFir() {
  const branches: BranchMesh = { positions: [], indices: [], colors: [] }
  const lamps: number[] = []
  const needleColors = ['#183f38', '#245343', '#315742', '#294c3a'].map((hex) => new Color(hex))
  const powderColors = ['#f8f7ff', '#e5eafa', '#eef0f8'].map((hex) => new Color(hex))
  for (let tier = 0; tier < 7; tier++) {
    const height = 1.13 + tier * 0.43
    const count = 11 - tier
    const size = 1.36 - tier * 0.172
    for (let j = 0; j < count; j++) {
      const angle = j / count * Math.PI * 2 + tier * 0.78
      const length = size * (1 + 0.095 * Math.cos(j * 2.39 + tier))
      const drop = 0.23 + length * 0.2
      const root: Vertex = [0, height + 0.045 * Math.sin(j * 4.13), 0]
      const green = needleColors[(j + tier) % needleColors.length]
      const snow = powderColors[(j + 2 * tier) % powderColors.length]
      addSpray(branches, root, angle, length, size * 0.24, size * 0.13, drop, green)
      for (const sign of [-1, 1]) {
        const fork: Vertex = [Math.cos(angle) * length * 0.38, root[1] - drop * 0.48, Math.sin(angle) * length * 0.38]
        addSpray(branches, fork, angle + sign * 0.31, length * 0.58, size * 0.13, size * 0.085, drop * 0.52, green)
      }
      addSpray(branches, [0, root[1] + size * 0.095, 0], angle, length * 0.93,
        size * 0.218, size * 0.13, drop * 0.89, snow)
      if ((j + tier) % 3 === 0) {
        lamps.push(Math.cos(angle) * length * 0.92, root[1] - drop * 0.96, Math.sin(angle) * length * 0.92)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(branches.positions, 3))
  geometry.setIndex(branches.indices)
  geometry.computeVertexNormals()
  return {
    positions: geometry.getAttribute('position').array,
    normals: geometry.getAttribute('normal').array,
    indices: geometry.index!.array,
    colors: new Float32Array(branches.colors),
    lamps: new Float32Array(lamps),
  }
}

const bulbVertex = `
  uniform float pixelHeight;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * eye;
    gl_PointSize = clamp(pixelHeight * projectionMatrix[1][1] * 0.12 / -eye.z, 2.0, 52.0);
  }
`
const bulbFragment = `
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float glow = exp(-4.5 * r) * (1.0 - r);
    float core = 1.0 - smoothstep(0.08, 0.27, r);
    gl_FragColor = vec4(mix(vec3(1.0, 0.43, 0.1), vec3(1.0, 0.91, 0.61), core), glow + core);
    #include <colorspace_fragment>
  }
`

export function SnowFir() {
  const fir = useMemo(() => makeFir(), [])
  const height = useThree((state) => state.size.height)
  const dpr = useThree((state) => state.viewport.dpr)
  const uniforms = useMemo(() => ({ pixelHeight: { value: height * dpr } }), [height, dpr])

  return (
    <group position={[-7.45, -0.32, 2.75]} scale={0.94} name="Snow-covered fir">
      <mesh position={[0, 1.63, 0]} castShadow>
        <cylinderGeometry args={[0.053, 0.17, 3.26, 12]} />
        <meshStandardMaterial color="#644735" roughness={0.96} />
      </mesh>
      <mesh castShadow receiveShadow>
        <bufferGeometry>
          <bufferAttribute attach="index" args={[fir.indices, 1]} />
          <bufferAttribute attach="attributes-position" args={[fir.positions, 3]} />
          <bufferAttribute attach="attributes-normal" args={[fir.normals, 3]} />
          <bufferAttribute attach="attributes-color" args={[fir.colors, 3]} />
        </bufferGeometry>
        <meshStandardMaterial vertexColors roughness={0.97} />
      </mesh>
      <mesh position={[0, 3.74, 0]} scale={[0.14, 0.32, 0.14]} castShadow>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#f2f3fc" roughness={1} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[fir.lamps, 3]} />
        </bufferGeometry>
        <shaderMaterial uniforms={uniforms} vertexShader={bulbVertex} fragmentShader={bulbFragment}
          transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </points>
    </group>
  )
}
