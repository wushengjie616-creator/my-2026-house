import { useMemo } from 'react'
import {
  BufferGeometry, Color, CylinderGeometry, IcosahedronGeometry, Quaternion,
  SphereGeometry, TorusGeometry, Vector3,
} from 'three'

import { SNOWMAN_POSITION } from './snowTerrain'

type Point = [number, number, number]

// Bake these stationary pieces into one vertex-colored mesh. The arms, scarf,
// and carrot keep their own thickness when the house is viewed from the side.
function makeSnowman() {
  const positions: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const tint = new Color()

  function add(geometry: BufferGeometry, color: string) {
    const points = geometry.getAttribute('position')
    const directions = geometry.getAttribute('normal')
    const start = positions.length / 3
    tint.set(color)
    for (let i = 0; i < points.count; i++) {
      positions.push(points.getX(i), points.getY(i), points.getZ(i))
      normals.push(directions.getX(i), directions.getY(i), directions.getZ(i))
      colors.push(tint.r, tint.g, tint.b)
    }
    const index = geometry.getIndex()
    for (let i = 0; i < (index?.count ?? points.count); i++) {
      indices.push(start + (index?.getX(i) ?? i))
    }
    geometry.dispose()
  }

  function snowball(center: Point, radii: Point, seed: number) {
    const geometry = new SphereGeometry(1, 32, 22)
    const points = geometry.getAttribute('position')
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
      const radius = 1 + 0.041 * Math.sin(x * 3 + y * 4 + seed) * Math.cos(z * 5 - seed)
        + 0.014 * Math.sin(x * 9 + z * 4) * Math.sin(y * 8 + seed)
      points.setXYZ(i, x * radius, y * radius, z * radius)
    }
    geometry.computeVertexNormals()
    add(geometry.scale(...radii).translate(...center), '#f2f3f6')
  }

  function stem(from: Point, to: Point, root: number, tip: number, color = '#59483d') {
    const a = new Vector3(...from), b = new Vector3(...to)
    const direction = b.clone().sub(a)
    const shaft = new CylinderGeometry(tip, root, direction.length(), 9)
    const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize())
    const center = a.lerp(b, 0.5)
    add(shaft.applyQuaternion(rotation).translate(center.x, center.y, center.z), color)
  }

  function coal(center: Point, radius: number) {
    const pebble = new IcosahedronGeometry(radius, 0)
    add(pebble.scale(1, 0.89, 0.71).rotateZ(center[0] * 4).translate(...center), '#302d31')
  }

  snowball([0, 0.43, 0], [0.55, 0.52, 0.51], 1.3)
  snowball([0.018, 1.06, 0.025], [0.421, 0.414, 0.38], 3.8)
  snowball([-0.013, 1.578, 0.043], [0.338, 0.326, 0.312], 6.4)

  coal([-0.131, 1.648, 0.326], 0.040)
  coal([0.107, 1.639, 0.331], 0.037)
  stem([-0.008, 1.575, 0.314], [-0.053, 1.589, 0.584], 0.062, 0.005, '#d68646')
  for (let i = -2; i <= 2; i++) {
    coal([i * 0.046 - 0.01, 1.492 + i * i * 0.0075, 0.341 - i * i * 0.003], 0.023)
  }
  coal([0.039, 1.201, 0.389], 0.046)
  coal([0.051, 0.996, 0.409], 0.049)

  stem([-0.29, 1.085, 0.017], [-0.588, 1.224, 0.046], 0.038, 0.026)
  stem([-0.588, 1.224, 0.046], [-0.833, 1.531, 0.098], 0.028, 0.009)
  stem([-0.691, 1.356, 0.068], [-0.931, 1.399, 0.15], 0.018, 0.006)
  stem([0.301, 1.105, -0.005], [0.59, 1.254, 0.044], 0.04, 0.026)
  stem([0.59, 1.254, 0.044], [0.887, 1.356, 0.122], 0.028, 0.009)
  stem([0.7, 1.291, 0.074], [0.756, 1.482, 0.038], 0.02, 0.006)

  const wool = '#985e60'
  const collar = new TorusGeometry(0.279, 0.063, 12, 36)
  add(collar.rotateX(Math.PI / 2).scale(1, 1.27, 0.96).rotateZ(-0.065)
    .translate(0, 1.393, 0.037), wool)

  // A double-faced flattened tube follows the belly. Its darker stripe and
  // loose yarn ends wrap around the fabric instead of floating on the chest.
  const rows: Point[] = [
    [-0.146, 1.412, 0.273], [-0.148, 1.334, 0.311], [-0.191, 1.24, 0.344],
    [-0.225, 1.13, 0.357], [-0.242, 1.067, 0.356], [-0.237, 1.029, 0.359],
    [-0.233, 0.997, 0.357],
  ]
  const sides = 10
  const first = positions.length / 3
  rows.forEach(([x, y, z], row) => {
    tint.set(row === rows.length - 2 ? '#bc9690' : wool)
    for (let i = 0; i < sides; i++) {
      const angle = i * 2 * Math.PI / sides
      const dx = Math.cos(angle), dz = Math.sin(angle)
      const normal = new Vector3(dx / 0.066, 0, dz / 0.027).normalize()
      positions.push(x + dx * 0.066, y, z + dz * 0.027)
      normals.push(normal.x, normal.y, normal.z)
      colors.push(tint.r, tint.g, tint.b)
      if (row + 1 === rows.length) continue
      const here = first + row * sides + i, next = first + row * sides + (i + 1) % sides
      indices.push(here, next, here + sides, next, next + sides, here + sides)
    }
  })
  const hem = first + (rows.length - 1) * sides
  for (let i = 1; i < sides - 1; i++) indices.push(hem, hem + i, hem + i + 1)
  for (let i = -2; i <= 2; i++) {
    const x = -0.233 + i * 0.024
    stem([x, 1.001, 0.358], [x + 0.013, 0.944 + i * i * 0.004, 0.361], 0.007, 0.004, wool)
  }

  return {
    positions: new Float32Array(positions), normals: new Float32Array(normals),
    colors: new Float32Array(colors), indices: new Uint16Array(indices),
  }
}

export function Snowman({ groundY }: { groundY: number }) {
  const mesh = useMemo(() => makeSnowman(), [])
  return (
    <mesh name="Hand-packed snowman" position={[SNOWMAN_POSITION.x, groundY, SNOWMAN_POSITION.z]}
      rotation={[0, -0.19, 0]} castShadow receiveShadow>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[mesh.positions, 3]} />
        <bufferAttribute attach="attributes-normal" args={[mesh.normals, 3]} />
        <bufferAttribute attach="attributes-color" args={[mesh.colors, 3]} />
        <bufferAttribute attach="index" args={[mesh.indices, 1]} />
      </bufferGeometry>
      <meshStandardMaterial vertexColors roughness={0.96} />
    </mesh>
  )
}
