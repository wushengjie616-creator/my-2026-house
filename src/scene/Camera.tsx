import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Euler, MathUtils, Mesh, PerspectiveCamera, Raycaster, Vector2 } from 'three'
import { ATTIC } from '../models/house/atticLayout'
import { HOUSE } from '../models/house/houseLayout'
import { advanceTravel, applyPose, atticTravel, enterHouse, exitHouse, exteriorPose, LANDING, overviewPose, positionOverview, snapshot } from './cameraTravel'
import type { Pose, Travel } from './cameraTravel'
import { atticWalkMap, buildWalkMap, type FloorPoint } from './walkMap'

interface CameraRigProps {
  inside: boolean
  overview: boolean
  attic: boolean
  onAtticEnd: (upstairs: boolean) => void
  onOverviewBlend: (amount: number) => void
  blocked: boolean
  onDoorChange: (open: boolean) => void
  onTravelEnd: (inside: boolean) => void
}

const MOVEMENT_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'])
const WALK_SPEED = 2
const INITIAL_VIEW = { yaw: -0.43, elevation: 0.19, zoom: 1 }

export function CameraRig({ inside, overview, attic, onAtticEnd, onOverviewBlend, blocked, onDoorChange, onTravelEnd }: CameraRigProps) {
  const { camera, gl, scene, size } = useThree()
  const outside = useRef({ ...INITIAL_VIEW })
  const outsideDirty = useRef(false)
  const doorOpen = useRef(false)
  const inHouse = useRef(false)
  const upstairs = useRef(false)
  const travel = useRef<{ path: Travel; kind: 'entry' | 'exit' | 'upstairs' | 'downstairs' } | null>(null)
  const walkingPose = useRef<Pose | null>(null)
  const lift = useRef(0)
  const pending = useRef(false)
  const goal = !inside ? 'outside' : attic ? 'attic' : overview ? 'overview' : 'walk'
  const wantAttic = goal === 'attic'
  const lastGoal = useRef<typeof goal>('outside')
  const overhead = useMemo(() => overviewPose(size.width / size.height), [size.width, size.height])
  const map = useRef<ReturnType<typeof buildWalkMap> | null>(null)
  const keys = useRef(new Set<string>())
  const route = useRef<FloorPoint[]>([])
  const trail = useRef<FloorPoint[]>([])
  const look = useRef(new Euler(0, 0, 0, 'YXZ'))

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || travel.current) return
    if (!inHouse.current) applyPose(camera, exteriorPose(size.width / size.height, outside.current))
    else if (walkingPose.current) positionOverview(camera, walkingPose.current, overhead, lift.current)
  }, [camera, size.width, size.height, overhead])

  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || blocked || (inside && overview)) return
    const canvas = gl.domElement
    const previousTouchAction = canvas.style.touchAction
    canvas.style.setProperty('touch-action', 'none')
    const raycaster = new Raycaster()
    let pointer: { id: number; x: number; y: number; startX: number; startY: number; moved: boolean } | null = null

    function controlsReady() {
      return !travel.current && inHouse.current === inside && upstairs.current === wantAttic && lift.current === 0
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || !controlsReady()) return
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false }
    }
    function move(e: PointerEvent) {
      if (!pointer || e.pointerId !== pointer.id || !controlsReady()) return
      const dx = e.clientX - pointer.x
      const dy = e.clientY - pointer.y
      if (Math.hypot(e.clientX - pointer.startX, e.clientY - pointer.startY) < 4 && !pointer.moved) return
      pointer.moved = true
      pointer.x = e.clientX
      pointer.y = e.clientY
      if (inside) {
        look.current.y -= dx * 0.005
        look.current.x = MathUtils.clamp(look.current.x - dy * 0.005, -1.3, 1.18)
        camera.quaternion.setFromEuler(look.current)
      } else {
        outsideDirty.current = true
        outside.current.yaw = MathUtils.clamp(outside.current.yaw - dx * 0.004, -0.78, 0.85)
        outside.current.elevation = MathUtils.clamp(outside.current.elevation + dy * 0.003, 0.04, 0.55)
      }
    }
    function up(e: PointerEvent) {
      if (!pointer || e.pointerId !== pointer.id) return
      const tap = !pointer.moved
      pointer = null
      if (!inside || !tap || !controlsReady() || !map.current || e.type === 'pointercancel') return
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const ndc = new Vector2((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2)
      raycaster.setFromCamera(ndc, camera)
      const first = raycaster.intersectObjects(scene.children, true).find(({ object }) => object instanceof Mesh && object.visible)
      const floorY = upstairs.current ? ATTIC.floorY : 0
      if (!first || first.point.y < floorY - 0.01 || first.point.y > floorY + 0.12) return
      const destination = { x: first.point.x, z: first.point.z }
      const navigation = upstairs.current ? atticWalkMap : map.current
      route.current = navigation.route(camera.position, destination)
    }
    function keydown(e: KeyboardEvent) {
      if (!inside || !controlsReady() || !MOVEMENT_KEYS.has(e.code) || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))) return
      e.preventDefault()
      keys.current.add(e.code)
      route.current = []
    }
    function keyup(e: KeyboardEvent) { keys.current.delete(e.code) }
    function release() { keys.current.clear(); pointer = null }
    function wheel(e: WheelEvent) {
      if (inside || !controlsReady()) return
      e.preventDefault()
      outsideDirty.current = true
      outside.current.zoom = MathUtils.clamp(outside.current.zoom * Math.exp(e.deltaY * 0.001), 0.8, 1.5)
    }
    canvas.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', release)
    return () => {
      release()
      route.current = []
      canvas.style.setProperty('touch-action', previousTouchAction)
      canvas.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', release)
    }
  }, [camera, gl, scene, inside, overview, wantAttic, blocked])

  useFrame((_, dt) => {
    if (!(camera instanceof PerspectiveCamera)) return
    if (lastGoal.current !== goal) {
      lastGoal.current = goal
      pending.current = true
      keys.current.clear()
      route.current = []
    }
    const step = Math.min(dt, 0.1)
    const wantLift = inside && overview
    if (travel.current) {
      const { kind, path } = travel.current
      const done = advanceTravel(camera, path, step)
      if (kind === 'exit' && doorOpen.current && camera.position.z > HOUSE.depth / 2 + 2.3 && path.frames.length <= 1) {
        doorOpen.current = false
        onDoorChange(false)
      }
      if (done) {
        travel.current = null
        look.current.setFromQuaternion(camera.quaternion, 'YXZ')
        if (kind === 'upstairs' || kind === 'downstairs') {
          upstairs.current = kind === 'upstairs'
          pending.current = false
          onAtticEnd(upstairs.current)
        } else {
          inHouse.current = kind === 'entry'
          outsideDirty.current = true
        }
      }
      return
    }
    if (inHouse.current && lift.current !== Number(wantLift)) {
      if (!walkingPose.current) walkingPose.current = snapshot(camera)
      lift.current = MathUtils.clamp(lift.current + (wantLift ? 1 : -1) * step / 1.6, 0, 1)
      onOverviewBlend(MathUtils.smoothstep(lift.current, 0, 1))
      positionOverview(camera, walkingPose.current, overhead, lift.current)
      if (lift.current === 0) {
        look.current.setFromQuaternion(camera.quaternion, 'YXZ')
        walkingPose.current = null
      }
      return
    }
    if (inside !== inHouse.current) {
      if (inside) {
        const furniture = scene.getObjectByName('room-furnishings')
        if (furniture) map.current = buildWalkMap(furniture)
        trail.current = [LANDING]
        doorOpen.current = true
        onDoorChange(true)
        travel.current = { path: enterHouse(camera), kind: 'entry' }
      } else {
        const home = map.current?.route(camera.position, LANDING) ?? []
        // Retrace valid movements if the camera is in a gap narrower than a navigation grid cell.
        const path = home.length ? home : trail.current.slice().reverse()
        travel.current = { path: exitHouse(camera, path, exteriorPose(camera.aspect, outside.current)), kind: 'exit' }
      }
      return
    }
    if (inHouse.current && wantAttic !== upstairs.current) {
      const position = camera.position
      const approach = wantAttic ? map.current?.route(position, ATTIC.foot) ?? [] : atticWalkMap.route(position, ATTIC.arrival)
      if (!approach.length && wantAttic && map.current) {
        // Retrace the known walking path if the visitor is in a gap smaller than a grid cell.
        const fromDoor = map.current.route(LANDING, ATTIC.foot)
        if (fromDoor.length) approach.push(...trail.current.slice().reverse(), ...fromDoor)
      }
      if (!approach.length) {
        pending.current = false
        onAtticEnd(upstairs.current)
        return
      }
      if (wantAttic) trail.current.push({ x: position.x, z: position.z }, ...approach)
      travel.current = { path: atticTravel(camera, approach, wantAttic), kind: wantAttic ? 'upstairs' : 'downstairs' }
      return
    }
    if (pending.current) {
      pending.current = false
      onTravelEnd(inside)
    }
    if (!inside) {
      if (outsideDirty.current) {
        applyPose(camera, exteriorPose(camera.aspect, outside.current))
        outsideDirty.current = false
      }
      return
    }
    if (overview) return
    if (blocked || !map.current) return
    const stride = WALK_SPEED * Math.min(dt, 0.05)
    const held = keys.current
    let dx = 0
    let dz = 0
    if (held.size) {
      const side = Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft'))
      const forward = Number(held.has('KeyW') || held.has('ArrowUp')) - Number(held.has('KeyS') || held.has('ArrowDown'))
      const length = Math.hypot(side, forward) || 1
      const { y: yaw } = look.current
      dx = (Math.cos(yaw) * side - Math.sin(yaw) * forward) * stride / length
      dz = (-Math.sin(yaw) * side - Math.cos(yaw) * forward) * stride / length
    } else if (route.current.length) {
      const next = route.current[0]
      const distance = Math.hypot(next.x - camera.position.x, next.z - camera.position.z)
      const amount = distance > 0 ? Math.min(1, stride / distance) : 0
      dx = (next.x - camera.position.x) * amount
      dz = (next.z - camera.position.z) * amount
      if (distance <= stride) route.current.shift()
    }
    if (!dx && !dz) return
    const position = camera.position
    const destination = { x: position.x + dx, z: position.z + dz }
    const navigation = upstairs.current ? atticWalkMap : map.current
    if (navigation.clearLine(position, destination)) {
      position.set(destination.x, position.y, destination.z)
    } else {
      // Slide along the blocked surface when the user presses diagonally against it.
      if (navigation.clearLine(position, { x: destination.x, z: position.z })) position.setX(destination.x)
      if (navigation.clearLine(position, { x: position.x, z: destination.z })) position.setZ(destination.z)
    }
    if (upstairs.current) return
    const last = trail.current.at(-1)!
    if (Math.hypot(position.x - last.x, position.z - last.z) >= 0.12) {
      const earlier = trail.current.at(-2)
      if (earlier && map.current.clearLine(earlier, position)) trail.current.pop()
      trail.current.push({ x: position.x, z: position.z })
    }
  })
  return null
}
