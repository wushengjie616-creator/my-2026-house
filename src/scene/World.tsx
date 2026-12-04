import { useState } from 'react'
import { Exterior } from '../models/exterior/Exterior'
import { Lighting } from './Lighting'
import { CameraRig } from './Camera'
import { House } from '../models/house/House'
import { useRoofCutaway } from './useRoofCutaway'

export interface WorldProps {
  attic: boolean
  onAtticEnd: (upstairs: boolean) => void
  onStairClick?: () => void
  inside: boolean
  overview: boolean
  blocked: boolean
  onDoorClick: () => void
  onTravelEnd: (inside: boolean) => void
}

export function World({ inside, overview, blocked, onDoorClick, onTravelEnd, attic, onAtticEnd, onStairClick }: WorldProps) {
  const [doorOpen, setDoorOpen] = useState(false)
  const updateCutaway = useRoofCutaway()

  return (
    <>
      <Exterior />
      <Lighting />
      <House doorOpen={doorOpen} onDoorClick={onDoorClick} atticLit={inside && !overview} onStairClick={onStairClick} />
      <CameraRig attic={attic} onAtticEnd={onAtticEnd} inside={inside} overview={overview} blocked={blocked} onOverviewBlend={updateCutaway}
        onDoorChange={setDoorOpen} onTravelEnd={onTravelEnd} />
    </>
  )
}
