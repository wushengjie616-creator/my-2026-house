import type { PanelKind } from './interactionContext'

/** 模型使用物件 ID。标签和面板入口可以随内容一起调整。 */
export const houseObjects = {
  wardrobe: { label: 'Wardrobe' },
  tv: { label: 'TV' },
  bookshelf: { label: 'Bookshelf' },
  computer: { label: 'Computer', panel: 'desktop' },
  travel: { label: 'Travel Album', panel: 'travel' },
  phone: { label: '2026 Games', panel: 'games' },
  'study-journal': { label: 'Study Journal', panel: 'academic' },
  'work-badge': { label: '2026 Internship', panel: 'internship' },
} as const satisfies Record<string, { label: string; panel?: PanelKind }>

export type HouseObjectId = keyof typeof houseObjects
