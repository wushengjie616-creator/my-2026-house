import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Color } from 'three'
import type { Group } from 'three'

const colors = {
  horizon: { value: new Color('#364976') },
  middle: { value: new Color('#202e60') },
  zenith: { value: new Color('#091236') },
  haze: { value: new Color('#52628c') },
}

const skyVertex = `
  varying vec3 ray;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    ray = world.xyz - cameraPosition;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const skyFragment = `
  uniform vec3 horizon;
  uniform vec3 middle;
  uniform vec3 zenith;
  uniform vec3 haze;
  varying vec3 ray;
  void main() {
    vec3 direction = normalize(ray);
    // A broad veil runs across the horizon in the same direction as the drifts.
    float wind = dot(direction.xz, vec2(0.96, -0.28));
    float bank = 0.025 * sin(4.3 * wind + direction.z)
               + 0.012 * sin(7.5 * wind + 0.7);
    float altitude = direction.y - bank;
    vec3 sky = mix(horizon, middle, smoothstep(-0.09, 0.18, altitude));
    sky = mix(sky, zenith, smoothstep(0.035, 0.28, altitude));
    float veil = 1.0 - smoothstep(0.0, 0.135, abs(altitude - 0.065));
    sky = mix(sky, haze, 0.10 * veil * smoothstep(-0.8, 0.8, -wind));
    gl_FragColor = vec4(sky, 1.0);
    #include <colorspace_fragment>
  }
`

// World directions stay fixed while the visitor looks around. Even on retina
// displays these distant stars occupy roughly one CSS pixel each.
const starCount = 54
const starPositions = new Float32Array(starCount * 3)
const starColors = new Float32Array(starCount * 3)
const dim = new Color('#586493')
const bright = new Color('#a5b4d1')
const tint = new Color()
for (let i = 0; i < starCount; i++) {
  const angle = 0.61 + i * 2.399963
  const height = 0.065 + 0.47 * (Math.sin(i * 17.13 + 0.3) * 0.5 + 0.5) ** 1.45
  const radius = 87 * Math.sqrt(1 - height * height)
  starPositions.set([radius * Math.sin(angle), height * 87, -radius * Math.cos(angle)], i * 3)
  tint.copy(dim).lerp(bright, 0.5 + 0.45 * Math.cos(i * 7.38)).toArray(starColors, i * 3)
}

export function WinterSky() {
  const group = useRef<Group>(null)
  useFrame(({ camera }) => group.current?.position.copy(camera.position))

  return (
    <group ref={group}>
      <mesh renderOrder={-100}>
        <sphereGeometry args={[88, 32, 20]} />
        <shaderMaterial uniforms={colors} vertexShader={skyVertex} fragmentShader={skyFragment}
          side={BackSide} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Draw as part of the sky before the opaque cottage, even at the furthest zoom. */}
      <points renderOrder={-99}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[starColors, 3]} />
        </bufferGeometry>
        <pointsMaterial vertexColors size={1.12} sizeAttenuation={false}
          depthTest={false} depthWrite={false} fog={false} toneMapped={false} />
      </points>
    </group>
  )
}
