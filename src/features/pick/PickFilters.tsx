import { SelectField } from '../../ui/SelectField'
import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import type { Gender, PickFilter, Edition } from '../../contracts/model'
import { genderLabels } from '../../domain/statistics'
import { useSession } from '../../session/store'
import { Button, FilterChip } from '../../ui'
import { filterForWork, partsFor, formatNames } from './config'

export function PickFilters({ filter, apply }: { filter: PickFilter; apply: (f: PickFilter) => void }) {
  const { catalog, busy } = useSession()
  const [draft, set] = useState(filter)
  const toggle = (g: Gender) =>
    set({
      ...draft,
      genders: draft.genders.includes(g) ? draft.genders.filter((v) => v !== g) : [...draft.genders, g],
    })
  const editions = catalog!.editions.filter((e) => e.workId === filter.workId)
  const anime = editions.filter((e) => e.format === 'anime')
  const print = editions.filter((e) => e.format !== 'anime')
  const formats = Array.from(new Set(editions.map((e) => e.format)))
  const visible = editions.filter((e) => draft.editionIds.includes(e.id))
  const primary = visible.some((e) => e.format === 'anime') ? anime : print
  const chosen = primary.flatMap((e) => e.parts).find((p) => draft.partIds.includes(p.id))?.id || ''
  const allParts = primary.flatMap((e) => e.parts)
  const chooseEditions = (list: Edition[]) => {
    const editionIds = list.map((e) => e.id)
    const switched = list.some((e) => e.format === 'anime') !== visible.some((e) => e.format === 'anime')
    set({ ...draft, editionIds, partIds: switched ? [] : partsFor(catalog!, editionIds, chosen) })
  }
  return (
    <div className="filter-stack">
      <div className="row between">
        <h2>Фильтры</h2>
        <SlidersHorizontal size={19} />
      </div>
      {formats.length > 1 && (
        <div className="chip-row">
          {formats.map((format) => {
            const checked = visible.some((e) => e.format === format)
            return (
              <FilterChip
                key={format}
                selected={checked}
                label={formatNames[format]}
                onPress={() => {
                  const next = checked
                    ? visible.filter((e) => e.format !== format)
                    : [...visible, ...editions.filter((e) => e.format === format)]
                  if (next.length) chooseEditions(next)
                }}
                disabled={checked && new Set(visible.map((e) => e.format)).size === 1}
              />
            )
          })}
        </div>
      )}
      {allParts.length > 1 && (
        <label>
          <strong>{primary === anime ? 'Сезон' : 'Том'}</strong>
          <SelectField
            className="field"
            style={{ marginTop: 8 }}
            value={chosen}
            onChange={(e) =>
              set({ ...draft, partIds: partsFor(catalog!, draft.editionIds, e.target.value) })
            }
          >
            <option value="">{primary === anime ? 'Все сезоны' : 'Все тома'}</option>
            {primary.map((e) => (
              <optgroup key={e.id} label={e.ru || e.en}>
                {e.parts.map((part) => (
                  <option key={part.id} value={part.id}>
                    {primary.length > 1 ? (e.ru || e.en) + ' · ' : ''}
                    {part.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
        </label>
      )}
      <section>
        <h3>Пол персонажа</h3>
        <FilterChip
          label="Все"
          variant="checkbox"
          selected={!draft.genders.length}
          onPress={() => set({ ...draft, genders: [] })}
        />
        {(Object.keys(genderLabels) as Gender[]).map((g) => (
          <FilterChip
            key={g}
            label={genderLabels[g]}
            variant="checkbox"
            selected={draft.genders.includes(g)}
            onPress={() => toggle(g)}
          />
        ))}
      </section>
      {(!filter.workId || visible.some((e) => e.format === 'anime')) && (
        <FilterChip
          variant="checkbox"
          label="Включить филлеры"
          selected={draft.includeFillers}
          onPress={() => set({ ...draft, includeFillers: !draft.includeFillers })}
        />
      )}
      <div className="filter-actions">
        <Button label="Применить" disabled={busy} onPress={() => apply(draft)} />
        <Button
          label="Сбросить всё"
          variant="ghost"
          onPress={() => {
            const reset = filterForWork(catalog!, filter.workId)
            set(reset)
            apply(reset)
          }}
        />
      </div>
    </div>
  )
}
