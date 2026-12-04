import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Fog } from 'three'
import { WinterSky } from './WinterSky'
import { Snowfield } from './Snowfield'
import { SNOWMAN_POSITION, snowHeightAt } from './snowTerrain'
import { SnowFir } from './SnowFir'
import { Snowman } from './Snowman'

export function Exterior() {
  const fog = useRef<Fog>(null)
  useFrame(({ camera }) => {
    if (fog.current) {
      const distanceToHouse = camera.position.length()
      fog.current.near = Math.max(36, distanceToHouse + 10)
      fog.current.far = fog.current.near + 53
    }
  })

  return (
    <>
      <color attach="background" args={['#141e48']} />
      <fog ref={fog} attach="fog" args={['#364976', 36, 89]} />
      <WinterSky />
      <Snowfield />
      <SnowFir />
      <Snowman groundY={snowHeightAt(SNOWMAN_POSITION.x, SNOWMAN_POSITION.z)} />
    </>
  )
}
