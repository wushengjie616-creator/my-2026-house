import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import type { PerspectiveCamera } from 'three'
import { ATTIC, STAIR_ROUTE } from '../models/house/atticLayout'
import { HOUSE } from '../models/house/houseLayout'
import type { FloorPoint } from './walkMap'

const UP = new Vector3(0, 1, 0)
export const EYE_HEIGHT = 1.6
export const LANDING: FloorPoint = { x: 0, z: HOUSE.depth / 2 - 1.15 }
const PORCH = new Vector3(0, EYE_HEIGHT, HOUSE.depth / 2 + 3.15)
const INDOOR_FOV = 68

export type Pose = { position: Vector3; orientation: Quaternion; fov: number }
type Keyframe = { pose: Pose; seconds: number }
export type Travel = { start: Pose; frames: Keyframe[]; elapsed: number; steadyPace?: boolean }
export type OutsideView = { yaw: number; elevation: number; zoom: number }

function lookingAt(position: Vector3, target: Vector3, fov: number): Pose {
  return { position, orientation: new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, target, UP)), fov }
}

export function exteriorPose(aspect: number, view: OutsideView): Pose {
  const fov = 40
  const halfFov = Math.tan(MathUtils.degToRad(fov / 2))
  const distance = (Math.max(7.5, 10.2 / Math.max(0.12, aspect)) / halfFov + 4.3) * view.zoom
  const target = new Vector3(-0.55, HOUSE.ridgeHeight * 0.46, 0.5)
  const horizontal = distance * Math.cos(view.elevation)
  const position = new Vector3(
    target.x + Math.sin(view.yaw) * horizontal,
    target.y + Math.sin(view.elevation) * distance,
    target.z + Math.cos(view.yaw) * horizontal,
  )
  return lookingAt(position, target, fov)
}

/** +X points right and the front (+Z) points down. A narrow lens keeps the plan legible. */
export function overviewPose(aspect: number): Pose {
  const halfWidth = HOUSE.width / 2 + HOUSE.wallThickness
  const halfDepth = HOUSE.depth / 2 + HOUSE.wallThickness
  const safeAspect = Math.max(0.08, aspect)
  const halfHeight = Math.max(halfDepth / 0.91, halfWidth / (0.94 * safeAspect))
  // Broaden the lens on very tall displays before reaching the camera's far clipping plane.
  const tangent = Math.max(Math.tan(MathUtils.degToRad(9)), halfHeight / 95)
  const fov = MathUtils.radToDeg(2 * Math.atan(tangent))
  const distance = halfHeight / tangent + 1.8
  const tilt = MathUtils.degToRad(3.5)
  const target = new Vector3(0, 0.7, 0)
  const position = new Vector3(0, target.y + distance * Math.cos(tilt), distance * Math.sin(tilt))
  return lookingAt(position, target, fov)
}

export function snapshot(camera: PerspectiveCamera): Pose {
  return { position: camera.position.clone(), orientation: camera.quaternion.clone(), fov: camera.fov }
}

export function applyPose(camera: PerspectiveCamera, pose: Pose) {
  camera.position.copy(pose.position)
  camera.quaternion.copy(pose.orientation)
  setFov(camera, pose.fov)
}

/** Hold eye level until the attic has been cut away; run the same path in reverse to descend. */
export function positionOverview(camera: PerspectiveCamera, floor: Pose, top: Pose, progress: number) {
  const t = MathUtils.smoothstep(progress, 0.28, 1)
  camera.position.lerpVectors(floor.position, top.position, t)
  camera.quaternion.slerpQuaternions(floor.orientation, top.orientation, t)
  setFov(camera, MathUtils.lerp(floor.fov, top.fov, t))
}

function setFov(camera: PerspectiveCamera, fov: number) {
  if (Math.abs(camera.fov - fov) > 0.001) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
}

export function enterHouse(camera: PerspectiveCamera): Travel {
  const landing = new Vector3(LANDING.x, EYE_HEIGHT, LANDING.z)
  const sight = new Vector3(0, 1.03, 0)
  return {
    start: snapshot(camera), elapsed: 0,
    frames: [
      { pose: lookingAt(PORCH, new Vector3(0, 1.26, LANDING.z), 54), seconds: 1.8 },
      { pose: lookingAt(landing, sight, INDOOR_FOV), seconds: 1.35 },
    ],
  }
}

export function exitHouse(camera: PerspectiveCamera, path: FloorPoint[], outside: Pose): Travel {
  const frames: Keyframe[] = []
  let previous = camera.position
  // Keep the view facing the doorway as we back onto the porch, ready to see the house again.
  for (const point of path) {
    const position = new Vector3(point.x, EYE_HEIGHT, point.z)
    const distance = position.distanceTo(previous)
    if (distance < 0.04) continue
    const direction = new Vector3(point.x - previous.x, 0, point.z - previous.z)
    const yaw = Math.atan2(-direction.x, -direction.z)
    const orientation = new Quaternion().setFromEuler(new Euler(-0.08, yaw, 0, 'YXZ'))
    frames.push({ pose: { position, orientation, fov: INDOOR_FOV }, seconds: Math.max(0.22, distance / 2.8) })
    previous = position
  }
  frames.push(
    { pose: lookingAt(PORCH, new Vector3(0, 1.26, LANDING.z), 54), seconds: 1.65 },
    { pose: outside, seconds: 1.8 },
  )
  return { start: snapshot(camera), frames, elapsed: 0 }
}

/** Follow the centres of both flights and the turning platform at eye height. */
export function atticTravel(camera: PerspectiveCamera, approach: FloorPoint[], upstairs: boolean): Travel {
  const approachY = upstairs ? 0 : ATTIC.floorY
  const positions = [camera.position.clone()]
  const stops = upstairs ? STAIR_ROUTE : [...STAIR_ROUTE].reverse()
  for (const point of [...approach.map(p => ({ ...p, y: approachY })), ...stops]) {
    const eye = new Vector3(point.x, point.y + EYE_HEIGHT, point.z)
    if (eye.distanceToSquared(positions.at(-1)!) > 0.000001) positions.push(eye)
  }

  const frames: Keyframe[] = []
  for (let i = 1; i < positions.length; i++) {
    const position = positions[i]
    const incoming = position.clone().sub(positions[i - 1])
    const distance = incoming.length()
    const next = positions[i + 1]
    // Look into each turn before reaching the new flight; movement stays on its centreline.
    const direction = next
      ? incoming.normalize().add(next.clone().sub(position).normalize())
      : new Vector3(-0.6, -0.12, -1)
    direction.y = MathUtils.clamp(direction.y, -0.48, 0.22)
    frames.push({
      pose: lookingAt(position, position.clone().add(direction), INDOOR_FOV),
      seconds: distance / 1.85,
    })
  }
  return { start: snapshot(camera), elapsed: 0, frames, steadyPace: true }
}

/** Every leg starts at the previous pose and finishes there exactly, including after a dropped frame. */
export function advanceTravel(camera: PerspectiveCamera, travel: Travel, dt: number) {
  travel.elapsed += dt
  while (travel.elapsed >= travel.frames[0].seconds) {
    const completed = travel.frames.shift()!
    applyPose(camera, completed.pose)
    travel.elapsed -= completed.seconds
    travel.start = completed.pose
    if (!travel.frames.length) return true
  }
  const next = travel.frames[0]
  const t = MathUtils.smoothstep(travel.elapsed / next.seconds, 0, 1)
  camera.position.lerpVectors(travel.start.position, next.pose.position, travel.steadyPace ? travel.elapsed / next.seconds : t)
  camera.quaternion.slerpQuaternions(travel.start.orientation, next.pose.orientation, t)
  setFov(camera, MathUtils.lerp(travel.start.fov, next.pose.fov, t))
  return false
}
