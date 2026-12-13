import { create } from 'zustand'
import { collectionDefaults, type CollectionFilter } from '../contracts/model'
export const useCollection = create<{
  filter: CollectionFilter
  setFilter: (filter: CollectionFilter) => void
}>((set) => ({
  filter: collectionDefaults(),
  setFilter: (filter) => set({ filter }),
}))
