import { profile } from '../content/profile'

export type Visit = 'outside' | 'entering' | 'overview' | 'descending' | 'walking' | 'rising' | 'leaving'
  | 'goingUpstairs' | 'attic' | 'goingDownstairs'

interface HUDProps {
  visit: Visit
  onTravel: () => void
  onChangeView: () => void
  onStairs: () => void
}

const travelLabel: Record<Visit, string> = {
  outside: '走进小屋',
  entering: '正在进屋…',
  overview: '回到雪地',
  walking: '回到雪地',
  descending: '正在进入漫游…',
  rising: '正在升至俯视…',
  leaving: '正在出屋…',
  goingUpstairs: '正在前往阁楼…',
  attic: '沿楼梯回一楼',
  goingDownstairs: '正在下楼…',
}

export function HUD({ visit, onTravel, onChangeView, onStairs }: HUDProps) {
  const firstFloor = visit === 'overview' || visit === 'walking'
  const upstairs = visit === 'attic'
  const traveling = !firstFloor && !upstairs && visit !== 'outside'
  return (
    <div className="cabin-hud">
      <h1 className="cabin-hud__title">{profile.siteTitle}</h1>
      <div className="cabin-hud__actions">
        {visit === 'overview' && <p className="cabin-hud__hint">一楼俯视 · 点物件探索，点右下角楼梯上阁楼</p>}
        {visit === 'walking' && <p className="cabin-hud__hint">拖动环顾 · 点地板或用方向键行走 · 点物件探索</p>}
        {upstairs && <p className="cabin-hud__hint">阁楼 · 拖动环顾，点地板或用方向键行走</p>}
        <div className="cabin-hud__buttons">
          {firstFloor && <>
            <button type="button" className="cabin-hud__button" onClick={onChangeView}>
              {visit === 'overview' ? '室内漫游' : '俯视全屋'}
            </button>
            <button type="button" className="cabin-hud__button" onClick={onStairs}>上阁楼</button>
          </>}
          <button type="button" className="cabin-hud__button" onClick={upstairs ? onStairs : onTravel} disabled={traveling}>
            {travelLabel[visit]}
          </button>
        </div>
      </div>
    </div>
  )
}
