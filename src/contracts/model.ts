export type Id = string
export type Gender = 'male' | 'female' | 'nonbinary' | 'unknown'
export type Format = 'anime' | 'manga' | 'manhwa' | 'manhua'
export type Room = 'crush' | 'favorite' | 'dirty'
export type Theme = 'system' | 'light' | 'dark'
export interface Work {
  id: Id
  ru: string
  en: string
  aliases: string[]
}
export interface Edition {
  id: Id
  workId: Id
  format: Format
  year: number
  ru: string
  en: string
  aliases: string[]
  cover: string | null
  genres: string[]
  parts: { id: Id; name: string }[]
}
export interface Hero {
  id: Id
  ru: string
  en: string
  aliases?: string[]
  gender: Gender
  portrait: string | null
}
export interface Appearance {
  heroId: Id
  editionId: Id
  partId: Id
  role: 'main' | 'supporting' | 'unknown'
  fillerOnly: boolean | null
}
export interface Catalog {
  version: string
  works: Work[]
  editions: Edition[]
  heroes: Hero[]
  appearances: Appearance[]
}
export type Entry = { hero: Hero; editions: Edition[] }
export type Decision =
  | { status: 'skipped' | 'rejected' }
  | { status: 'kept'; room: Room; addedAt: number; tags: string[]; entry: Entry }
export interface PickFilter {
  workId: Id | null
  editionIds: Id[]
  partIds: Id[]
  genders: Gender[]
  includeFillers: boolean
}
export type Mode = 'pick' | 'review' | 'sort'
export interface Undo {
  id: Id
  previous: Decision | null
  cursor: number
  added: number
}
export interface Session {
  version: string
  mode: Mode
  filter: PickFilter
  ids: Id[]
  cursor: number
  added: number
  undo: Undo | null
}
export interface Snapshot {
  revision: number
  decisions: Record<Id, Decision>
  session: Session | null
  suspendedPick?: Session
  history: string[]
  recent: Id[]
  theme: Theme
  collectionView?: 'grid' | 'list'
  seenParts: Record<Id, Id[]>
}
export type Action =
  | { type: 'start'; session: Session; query?: string; parts?: Record<Id, Id[]> }
  | { type: 'search'; query: string }
  | { type: 'theme'; theme: Theme }
  | { type: 'collectionView'; view: 'grid' | 'list' }
  | { type: 'right' | 'left' | 'skip'; id: Id; entry: Entry; now: number }
  | { type: 'undo' }
  | { type: 'tags'; id: Id; tags: string[] }
  | { type: 'room'; id: Id; room: Room }
  | { type: 'remove'; id: Id }
  | { type: 'closeSession' }
  | { type: 'seen'; editionId: Id; partIds: Id[] }
export interface CollectionFilter {
  scope: Room | null
  workIds: Id[]
  rooms: Room[]
  genders: Gender[]
  formats: Format[]
  name: string
  order: 'newest' | 'name' | 'title'
}
export type Selection = { ids: Id[]; total: number }
export type ExportRow = [string, string, string, string, string]
export type Distribution = { label: string; count: number; share: number }
export const initialSnapshot = (): Snapshot => ({
  revision: 0,
  decisions: {},
  session: null,
  history: [],
  recent: [],
  theme: 'system',
  seenParts: {},
})
export const pickDefaults = (): PickFilter => ({
  workId: null,
  editionIds: [],
  partIds: [],
  genders: [],
  includeFillers: true,
})
export const collectionDefaults = (): CollectionFilter => ({
  scope: null,
  workIds: [],
  rooms: [],
  genders: [],
  formats: [],
  name: '',
  order: 'newest',
})
