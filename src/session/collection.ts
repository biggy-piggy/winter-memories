import { create } from 'zustand'
import { collectionDefaults, type CollectionFilter, type Room } from '../contracts/model'
export const useCollection = create<{
  filter: CollectionFilter
  setFilter: (filter: CollectionFilter) => void
}>((set) => ({
  filter: collectionDefaults(),
  setFilter: (filter) => set({ filter }),
}))

// Only the room belongs in a shareable link. Filters stay local to the current visit.
export function openCollection(room: unknown, updateRoom: (room: Room | undefined) => void) {
  const scope = room === 'crush' || room === 'favorite' || room === 'dirty' ? room : null
  useCollection.getState().setFilter({ ...collectionDefaults(), scope })
  return useCollection.subscribe(({ filter }, previous) => {
    if (filter.scope !== previous.filter.scope) updateRoom(filter.scope ?? undefined)
  })
}
