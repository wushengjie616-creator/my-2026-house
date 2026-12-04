import { useCallback, useState } from 'react'
import { InteractionProvider } from '../interactions/InteractionManager'
import { useInteraction } from '../interactions/interactionContext'
import { SceneCanvas } from './SceneCanvas'
import { LoadingScreen } from '../ui/LoadingScreen'
import { HUD, type Visit } from '../ui/HUD'
import { InfoCard } from '../ui/InfoCard'
import { TravelAlbumPanel } from '../features/travel/TravelAlbumPanel'
import { StudyJournalPanel } from '../features/academic/StudyJournalPanel'
import { GamesPhonePanel } from '../features/games/GamesPhonePanel'
import { InternshipPanel } from '../features/internships/InternshipPanel'
import { EngineeringToolkitPanel } from '../features/engineering/EngineeringToolkitPanel'
import { DesktopPanel } from '../features/desktop/DesktopPanel'
import { ProjectsPanel } from '../features/projects/ProjectsPanel'

export default function App() {
  const [visit, setVisit] = useState<Visit>('outside')
  const startTravel = useCallback(() => setVisit(current => {
    if (current === 'outside') return 'entering'
    if (current === 'overview' || current === 'walking') return 'leaving'
    return current
  }), [])
  const changeView = useCallback(() => setVisit(current => {
    if (current === 'overview') return 'descending'
    if (current === 'walking') return 'rising'
    return current
  }), [])
  const takeStairs = useCallback(() => setVisit(current => {
    if (current === 'walking' || current === 'overview') return 'goingUpstairs'
    if (current === 'attic') return 'goingDownstairs'
    return current
  }), [])
  const finishStairs = useCallback((upstairs: boolean) => setVisit(current => {
    if (current === 'goingUpstairs' || current === 'goingDownstairs') return upstairs ? 'attic' : 'walking'
    return current
  }), [])
  const finishTravel = useCallback((inside: boolean) => {
    setVisit(current => {
      if (!inside && current === 'leaving') return 'outside'
      if (inside && (current === 'entering' || current === 'rising')) return 'overview'
      if (inside && current === 'descending') return 'walking'
      return current
    })
  }, [])

  return (
    <InteractionProvider canExplore={visit === 'overview' || visit === 'walking'}>
      <CabinExperience visit={visit} onTravel={startTravel} onChangeView={changeView} onTravelEnd={finishTravel} onStairs={takeStairs} onAtticEnd={finishStairs} />
    </InteractionProvider>
  )
}

interface ExperienceProps {
  visit: Visit
  onStairs: () => void
  onAtticEnd: (upstairs: boolean) => void
  onTravel: () => void
  onChangeView: () => void
  onTravelEnd: (inside: boolean) => void
}

function CabinExperience({ visit, onTravel, onChangeView, onTravelEnd, onStairs, onAtticEnd }: ExperienceProps) {
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const { selected, activePanel } = useInteraction()
  const blocked = Boolean(selected || activePanel)
  const firstFloor = visit === 'overview' || visit === 'walking'

  return (
    <>
      <SceneCanvas
        attic={visit === 'goingUpstairs' || visit === 'attic'}
        onAtticEnd={onAtticEnd}
        onStairClick={!blocked && (firstFloor || visit === 'attic') ? onStairs : undefined}
        inside={visit !== 'outside' && visit !== 'leaving'}
        overview={visit === 'entering' || visit === 'rising' || visit === 'overview'}
        blocked={blocked}
        onDoorClick={() => { if (!blocked && (visit === 'outside' || firstFloor)) onTravel() }}
        onTravelEnd={onTravelEnd}
        onReady={onReady}
      />
      {!ready && <LoadingScreen />}
      {ready && !blocked && <HUD onStairs={onStairs} visit={visit} onTravel={onTravel} onChangeView={onChangeView} />}
      <InfoCard />
      <TravelAlbumPanel />
      <StudyJournalPanel />
      <GamesPhonePanel />
      <InternshipPanel />
      <DesktopPanel />
      <EngineeringToolkitPanel />
      <ProjectsPanel />
    </>
  )
}
