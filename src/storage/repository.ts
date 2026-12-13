import type { Snapshot } from '../contracts/model'
export type Repository = {
  load(): Promise<Snapshot | null>
  commit(previousRevision: number, next: Snapshot): Promise<void>
}
export class RevisionConflict extends Error {
  name = 'RevisionConflict'
  constructor() {
    super('В другой вкладке сохранена новая версия. Данные обновлены.')
  }
}
