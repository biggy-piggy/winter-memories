import type { Catalog, Snapshot, Selection, ExportRow } from '../../contracts/model'
import { currentEntry } from '../../domain/selection'
import { genderLabels, roomLabels } from '../../domain/statistics'
export function rowsFor(catalog: Catalog, state: Snapshot, selection: Selection): ExportRow[] {
  const rows: ExportRow[] = []
  for (const id of selection.ids) {
    const decision = state.decisions[id]
    if (decision?.status !== 'kept') continue
    const { hero, editions } = currentEntry(catalog, decision.entry)
    rows.push([
      editions.map((e) => e.ru || e.en).join('\n'),
      genderLabels[hero.gender],
      hero.ru || hero.en,
      roomLabels[decision.room],
      decision.tags.join('\n'),
    ])
  }
  return rows
}
