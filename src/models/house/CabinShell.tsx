import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import { ExtrudeGeometry, Group, MathUtils, Path, Shape, type Texture } from 'three'
import { Loft } from '../rooms/Attic/Attic'
import { AtticFloor } from './AtticFloor'
import { CabinRoof } from './CabinRoof'
import { CabinWindow, type WindowOpening } from './CabinWindow'
import { HOUSE } from './houseLayout'
import { joinPieces, type TimberPiece, type Triple } from './joinery'
import { makeTimberTexture } from './timber'

interface Wall {
  name: string
  position: Triple
  yaw: number
  width: number
  gable?: boolean
  door?: boolean
  windows: WindowOpening[]
}

const endWidth = HOUSE.width + HOUSE.wallThickness * 2
const walls: Wall[] = [
  {
    name: 'Front', position: [0, 0, HOUSE.depth / 2], yaw: 0, width: endWidth, gable: true, door: true,
    windows: [
      { x: -3.55, y: 1.94, width: 2.35, height: 1.65 },
      { x: 3.55, y: 1.94, width: 2.35, height: 1.65 },
      { x: 0, y: 5.58, width: 1.48, height: 1.34 },
    ],
  },
  {
    name: 'Rear', position: [0, 0, -HOUSE.depth / 2], yaw: Math.PI, width: endWidth, gable: true,
    windows: [-4, 0, 4].map((x) => ({ x, y: 1.95, width: 1.52, height: 1.45 })),
  },
  {
    name: 'Left', position: [-HOUSE.width / 2, 0, 0], yaw: -Math.PI / 2, width: HOUSE.depth,
    windows: [{ x: -2.25, y: 1.94, width: 1.45, height: 1.45 }],
  },
  {
    name: 'Right', position: [HOUSE.width / 2, 0, 0], yaw: Math.PI / 2, width: HOUSE.depth,
    windows: [{ x: -1.75, y: 1.94, width: 1.8, height: 1.45 }],
  },
]

/** The floor-side cap uses the indoor timber finish; openings pass through the full thickness. */
function wallGeometry(wall: Wall) {
  const half = wall.width / 2, door = HOUSE.doorWidth / 2
  const outline = new Shape()
  outline.moveTo(-half, 0)
  if (wall.door) {
    outline.lineTo(-door, 0)
    outline.lineTo(-door, HOUSE.doorHeight)
    outline.lineTo(door, HOUSE.doorHeight)
    outline.lineTo(door, 0)
  }
  outline.lineTo(half, 0)
  outline.lineTo(half, HOUSE.eaveHeight)
  if (wall.gable) outline.lineTo(0, HOUSE.ridgeHeight)
  outline.lineTo(-half, HOUSE.eaveHeight)
  outline.closePath()
  for (const { x, y, width, height } of wall.windows) {
    const hole = new Path()
    hole.moveTo(x - width / 2, y - height / 2)
    hole.lineTo(x - width / 2, y + height / 2)
    hole.lineTo(x + width / 2, y + height / 2)
    hole.lineTo(x + width / 2, y - height / 2)
    hole.closePath()
    outline.holes.push(hole)
  }
  const geometry = new ExtrudeGeometry(outline, { depth: HOUSE.wallThickness, bevelEnabled: false })
  const normals = geometry.attributes.normal
  geometry.clearGroups()
  let run = 0, lastMaterial = -1
  for (let i = 0; i < normals.count; i += 3) {
    const material = normals.getZ(i) < -0.95 ? 1 : 0
    if (material === lastMaterial) continue
    if (i > run) geometry.addGroup(run, i - run, lastMaterial)
    run = i
    lastMaterial = material
  }
  geometry.addGroup(run, normals.count - run, lastMaterial)
  return geometry
}

function TimberWall({ wall, siding }: { wall: Wall; siding: Texture }) {
  const geometry = useMemo(() => wallGeometry(wall), [wall])
  return (
    <group name={wall.name + ' wall'} position={wall.position} rotation={[0, wall.yaw, 0]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" map={siding} color="#bb8059" roughness={0.87} bumpMap={siding} bumpScale={0.05} />
        <meshStandardMaterial attach="material-1" map={siding} color="#f3d6ac" roughness={0.9} bumpMap={siding} bumpScale={0.026} />
      </mesh>
      {wall.windows.map((window) => <CabinWindow key={window.x + ':' + window.y} {...window} />)}
    </group>
  )
}

function cornerAndDoorTrim() {
  const pieces: TimberPiece[] = []
  const xPost = HOUSE.width / 2 + HOUSE.wallThickness / 2
  const zPost = HOUSE.depth / 2 + HOUSE.wallThickness / 2
  for (const x of [-xPost, xPost]) {
    for (const z of [-zPost, zPost]) {
      pieces.push({ size: [0.39, HOUSE.eaveHeight, 0.39], at: [x, HOUSE.eaveHeight / 2, z], color: '#8e6044' })
    }
  }
  const front = HOUSE.depth / 2 + HOUSE.wallThickness
  const halfDoor = HOUSE.doorWidth / 2
  for (const side of [-1, 1]) {
    const jamb = side * (halfDoor + 0.082)
    pieces.push({ size: [0.16, HOUSE.doorHeight, 0.15], at: [jamb, HOUSE.doorHeight / 2, front + 0.05], color: '#a67a53' })
    pieces.push({ size: [0.1, HOUSE.doorHeight, 0.1], at: [side * (halfDoor + 0.05), HOUSE.doorHeight / 2, HOUSE.depth / 2], color: '#a27a56' })
  }
  pieces.push(
    { size: [HOUSE.doorWidth + 0.48, 0.22, 0.29], at: [0, HOUSE.doorHeight + 0.11, front + 0.04], color: '#9c6745', radius: 0.055 },
    { size: [HOUSE.doorWidth + 0.25, 0.13, 0.14], at: [0, HOUSE.doorHeight + 0.07, HOUSE.depth / 2], color: '#a27a56' },
    { size: [endWidth, 0.14, 0.16], at: [0, HOUSE.eaveHeight - 0.03, front], color: '#986442' },
  )
  return joinPieces(pieces)
}

function doorLeaf() {
  const width = HOUSE.doorWidth - 0.035
  const height = HOUSE.doorHeight - 0.025
  const timbers: TimberPiece[] = []
  const colors = ['#93603e', '#9b6947', '#a06d49', '#976443', '#a06b46', '#9a6846', '#90603f']
  for (let i = 0; i < colors.length; i++) {
    const board = width / colors.length
    timbers.push({
      size: [board + 0.001, height, 0.142], at: [(i + 0.5) * board + 0.018, height / 2 + 0.013, -0.067],
      color: colors[i], radius: 0.013,
    })
  }
  for (const y of [0.23, height - 0.23]) {
    timbers.push({ size: [width - 0.12, 0.15, 0.07], at: [width / 2, y, -0.15], color: '#86583d' })
  }
  return joinPieces(timbers)
}

function Door({ open, onClick }: { open: boolean; onClick: () => void }) {
  const hinge = useRef<Group>(null)
  const leaf = useMemo(() => doorLeaf(), [])
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  useFrame((_, dt) => {
    if (hinge.current) {
      hinge.current.rotation.y = MathUtils.damp(hinge.current.rotation.y, open ? -Math.PI * 0.55 : 0, 5.4, dt)
    }
  })
  return (
    <group ref={hinge} name="Hinged front door"
      position={[-HOUSE.doorWidth / 2, 0, HOUSE.depth / 2 + HOUSE.wallThickness]}
      onPointerOver={(event) => { event.stopPropagation(); setHovered(true) }}
      onPointerOut={() => setHovered(false)}
      onClick={(event) => { event.stopPropagation(); if (event.delta <= 4) onClick() }}
    >
      <mesh geometry={leaf} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.79} />
      </mesh>
      {[0.075, -0.215].map((z) => (
        <mesh key={z} position={[HOUSE.doorWidth - 0.24, 1.13, z]} castShadow>
          <sphereGeometry args={[0.073, 12, 10]} />
          <meshStandardMaterial color="#b38955" metalness={0.65} roughness={0.45} />
        </mesh>
      ))}
    </group>
  )
}

export function CabinShell({ doorOpen, onDoorClick, atticLit }: { doorOpen: boolean; onDoorClick: () => void; atticLit: boolean }) {
  const joinery = useMemo(() => cornerAndDoorTrim(), [])
  const siding = useMemo(() => {
    const texture = makeTimberTexture()
    texture.repeat.set(1 / 5.1, 1 / 2.05)
    return texture
  }, [])
  useEffect(() => () => siding.dispose(), [siding])
  return (
    <group name="Cabin shell" onClick={(event) => event.stopPropagation()} onPointerOver={(event) => event.stopPropagation()}>
      {walls.map((wall) => <TimberWall key={wall.name} wall={wall} siding={siding} />)}
      <mesh geometry={joinery} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.82} />
      </mesh>
      <AtticFloor timber={siding} />
      <Loft lit={atticLit} />
      <CabinRoof timber={siding} />
      <Door open={doorOpen} onClick={onDoorClick} />
    </group>
  )
}
