import { useState, useRef } from 'react'
import { CatalogLink } from '../CatalogLink'
import { ArrowRight, ChevronLeft, Clock3, History, Search, Shuffle, X } from 'lucide-react'
import { useSession, dispatch } from '../../session/store'
import { search } from '../../domain/search'
import { progress } from '../../domain/progress'
import { Button, Portrait, SectionTitle, Halftone } from '../../ui'
import { formatNames } from './config'
import { InstallGuide } from '../InstallGuide'
import { device } from '../../platform/install.web'
import type { Work, Edition } from '../../contracts/model'

function WorkButton({ work, compact, choose }: { work: Work; compact: boolean; choose: () => void }) {
  const { snapshot, catalog } = useSession()
  const editions = catalog!.editions.filter((e) => e.workId === work.id)
  const first = editions[0]
  if (!first) return null
  const formats = Array.from(new Set(editions.map((e: Edition) => e.format)))
  const statuses = formats.map((format) => {
    const { resolved, total, complete } = progress(catalog!, snapshot, work.id, format)
    const updated = editions.some(
      (e) =>
        e.format === format &&
        snapshot.seenParts[e.id] &&
        e.parts.some((p) => !snapshot.seenParts[e.id].includes(p.id)),
    )
    const label = complete
      ? 'Отсмотрен полностью'
      : resolved || snapshot.recent.includes(work.id) || updated
        ? 'Частично отсмотрен'
        : ''
    return { format, resolved, total, updated, label }
  })
  const name = work.ru || work.en
  return (
    <button aria-label={name} onClick={choose} className={compact ? 'work-compact' : 'work'}>
      <div className="work-cover">
        <Portrait name={name} uri={first.cover} />
        {!compact && <span className="year">{first.year}</span>}
      </div>
      <div className="work-info">
        <strong>{name}</strong>
        <span>
          {formats.map((f) => formatNames[f]).join(' · ')}
          {compact ? ' · ' + first.year : ''}
        </span>
        {statuses.map(
          ({ format, resolved, total, updated, label }) =>
            label && (
              <div key={format}>
                <span className="progress-caption">
                  {formats.length > 1 ? formatNames[format] + ' · ' : ''}
                  {label}
                  {updated
                    ? format === 'anime'
                      ? ' · Вышел новый сезон'
                      : ' · Вышел новый том'
                    : ''} · {resolved} из {total}
                </span>
                <div className="progress-track">
                  <div style={{ width: (total ? (100 * resolved) / total : 0) + '%' }} />
                </div>
              </div>
            ),
        )}
      </div>
    </button>
  )
}
export function SearchPanel({
  compact = false,
  settings,
  choose,
  back,
  brand = false,
}: {
  compact?: boolean
  settings?: React.ReactNode
  choose: (id: string | null, query?: string) => void
  back?: () => void
  brand?: boolean
}) {
  const { catalog, snapshot, busy } = useSession()
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const mobileGuide = !compact && device() !== 'desktop'
  const [history, setHistory] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const queries = new Map<string, { text: string; count: number }>()
  if (history)
    for (const text of snapshot.history) {
      const key = text.trim().toLowerCase()
      const prior = queries.get(key)
      if (prior) prior.count++
      else queries.set(key, { text, count: 1 })
    }
  const matches = search(catalog!, query)
  const results = matches.map((id) => catalog!.works.find((w) => w.id === id)!)
  function chooseWork(id: string | null) {
    if (!busy) choose(id, id && !submitted ? query : undefined)
  }
  return (
    <div className={compact ? 'search-panel slim scroll' : 'search-panel page'}>
      {!compact && (
        <>
          <Halftone />
          <div className="row between search-heading">
            <div className="row">
              {back && (
                <Button
                  iconOnly
                  label="Вернуться к карточке"
                  variant="ghost"
                  icon={ChevronLeft}
                  onPress={back}
                />
              )}
              <SectionTitle>Подбор</SectionTitle>
            </div>
            {settings}
          </div>
        </>
      )}
      {brand && <CatalogLink />}
      <div className="search-tools">
        <form
          className="search-box"
          role="search"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!query.trim() || busy) return
            await dispatch({ type: 'search', query }, () => {
              setSubmitted(true)
              setHistory(false)
            })
          }}
        >
          <Search size={20} aria-hidden />
          <input
            ref={field}
            type="search"
            aria-label="Найти тайтл"
            placeholder="Найти тайтл"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setHistory(false)
              setSubmitted(false)
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="Очистить поиск"
              onClick={() => {
                setQuery('')
                setSubmitted(false)
                field.current?.focus()
              }}
            >
              <X size={18} />
            </button>
          )}
          <button
            type="button"
            aria-label="История поиска"
            aria-expanded={history}
            onClick={() => setHistory(!history)}
          >
            <History size={21} />
          </button>
        </form>
        <Button
          variant={compact ? 'ghost' : 'primary'}
          icon={Shuffle}
          label="Глобальный подбор"
          disabled={busy}
          onPress={() => chooseWork(null)}
        />
      </div>
      {history && (
        <div className="search-history">
          <div className="row between">
            <h3>История поиска</h3>
            <Button
              label="Закрыть историю"
              variant="ghost"
              iconOnly
              icon={X}
              onPress={() => setHistory(false)}
            />
          </div>
          {snapshot.history.length === 0 && <p className="muted">Здесь появятся отправленные запросы</p>}
          <div className="history-items">
            {Array.from(queries.values()).map(({ text: q, count }) => (
              <button
                aria-label={q}
                key={q}
                onClick={() => {
                  setQuery(q)
                  setHistory(false)
                  setSubmitted(false)
                }}
              >
                <Clock3 size={15} aria-hidden />
                <span>{q}</span>
                {count > 1 && <small>×{count}</small>}
                <ArrowRight size={16} aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}
      {mobileGuide && !query && !history && <InstallGuide />}
      {!query && snapshot.recent.length > 0 && (
        <section>
          <h2>Недавние тайтлы</h2>
          <div className="recent">
            {snapshot.recent
              .slice(0, 3)
              .map((id) => catalog!.works.find((w) => w.id === id))
              .map(
                (w) => w && <WorkButton work={w} key={w.id} compact choose={() => chooseWork(w.id)} />,
              )}
          </div>
        </section>
      )}
      <section>
        <div className="row between">
          <h2>{query ? 'Результаты' : 'Все тайтлы'}</h2>
          <span className="muted">{results.length}</span>
        </div>
        <div className={compact ? 'list' : 'cover-grid'}>
          {results.map((w) => (
            <WorkButton work={w} key={w.id} compact={compact} choose={() => chooseWork(w.id)} />
          ))}
        </div>
        {results.length === 0 && (
          <p className="muted">Такого тайтла пока нет. Попробуйте другое название.</p>
        )}
      </section>
      {!compact && !mobileGuide && <InstallGuide />}
    </div>
  )
}
