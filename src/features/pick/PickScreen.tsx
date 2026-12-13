import './pick.css'
import { useEffect, useState, useRef } from 'react'
import { useWindowDimensions } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import {
  Search,
  SlidersHorizontal,
  Sun,
  Moon,
  ArrowLeft,
  ArrowRight,
  X,
  ChevronLeft,
} from 'lucide-react'
import { Button, SectionTitle, Halftone, layoutFor, useTheme } from '../../ui'
import { useSession, dispatch } from '../../session/store'
import type { PickFilter, Mode, Session } from '../../contracts/model'
import { filterForWork, sessionFor, sameFilter } from './config'
import { SwipeCard } from './SwipeCard'
import { RoundSummary } from './RoundSummary'
import { SearchPanel } from './SearchPanel'
import { PickFilters } from './PickFilters'
import { InstallGuide } from '../InstallGuide'

function ThemeSwitch() {
  const dark = useTheme() === 'dark'
  return (
    <Button
      label={dark ? 'Светлая тема' : 'Тёмная тема'}
      icon={dark ? Sun : Moon}
      iconOnly
      variant="ghost"
      onPress={() => dispatch({ type: 'theme', theme: dark ? 'light' : 'dark' })}
    />
  )
}
export default function PickScreen() {
  const { catalog, snapshot, error, retry, busy } = useSession()
  const [leaving, setLeaving] = useState<Session | null>(null)
  const session = leaving ?? snapshot.session
  const swipe = useRef<(side: 'left' | 'right') => void>(null)
  const { view } = useLocalSearchParams()
  const [localSearch, setLocalSearch] = useState(false)
  const searching = localSearch || view === 'catalog'
  function closeSearch() {
    setLocalSearch(false)
    if (view === 'catalog') router.setParams({ view: undefined })
  }
  const [filtering, setFiltering] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const { width, height } = useWindowDimensions()
  const layout = width < 1100 && width > height && height < 525 ? 'phone' : layoutFor(width)
  const wide = layout === 'desktop'
  const sorting = session?.mode === 'sort'
  useEffect(() => {
    if (filtering && !wide) dialog.current?.showModal()
    else dialog.current?.close()
  }, [filtering, wide])
  async function start(filter: PickFilter, mode: Mode = 'pick', query?: string) {
    const state = useSession.getState()
    if (state.busy || leaving || !catalog) return
    const next = sessionFor(catalog, state.snapshot, filter, mode)
    const parts = Object.fromEntries(
      catalog.editions
        .filter((e) => e.workId === filter.workId)
        .map((e) => [e.id, e.parts.map((p) => p.id)]),
    )
    await dispatch({ type: 'start', session: next, parts, query }, () => {
      closeSearch()
      setFiltering(false)
    })
  }
  function choose(id: string | null, query?: string) {
    void start(filterForWork(catalog!, id), 'pick', query)
  }
  function leaveSort() {
    void dispatch({ type: 'closeSession' }, () => router.navigate('/harem'))
  }
  if (!session || searching)
    return (
      <SearchPanel
        choose={choose}
        back={session ? closeSearch : undefined}
        settings={wide ? undefined : <ThemeSwitch />}
      />
    )
  const filters = (
    <PickFilters
      key={JSON.stringify(session.filter)}
      filter={session.filter}
      apply={(f) => {
        if (sameFilter(session.filter, f)) {
          setFiltering(false)
          return
        }
        void start(f, session.mode)
      }}
    />
  )
  const curr = session.ids[session.cursor]
  const find = () => setLocalSearch(true)
  return (
    <div className={'discovery ' + layout + (sorting ? ' sorting' : '')}>
      {!sorting && layout !== 'phone' && <SearchPanel compact choose={choose} brand={!wide} />}
      <div className="stage scroll">
        {layout !== 'desktop' && <Halftone />}
        <div className="stage-content">
          <div className="row between stage-header">
            <SectionTitle>{sorting ? 'Распределить' : 'Подбор'}</SectionTitle>
            {wide && curr && (
              <span className="muted">
                Карточка {session.cursor + 1} из {session.ids.length}
              </span>
            )}
            {sorting ? (
              <Button
                label="Назад в гарем"
                icon={ChevronLeft}
                iconOnly
                variant="ghost"
                onPress={leaveSort}
              />
            ) : (
              !wide && (
                <div className="row" style={{ gap: 0 }}>
                  {layout === 'phone' && (
                    <Button label="Поиск" iconOnly icon={Search} variant="ghost" onPress={find} />
                  )}
                  <Button
                    label="Фильтры"
                    iconOnly
                    icon={SlidersHorizontal}
                    variant="ghost"
                    onPress={() => setFiltering(true)}
                  />
                </div>
              )
            )}
          </div>
          {curr ? (
            <SwipeCard
              key={curr + session.mode}
              session={session}
              choose={choose}
              ref={swipe}
              holdSession={setLeaving}
              disabled={!!leaving || (filtering && !wide)}
            />
          ) : (
            <RoundSummary
              session={session}
              leaveSort={leaveSort}
              again={() => start(session.filter, sorting ? 'sort' : 'review')}
              find={find}
              edit={() =>
                wide
                  ? document
                      .querySelector<HTMLElement>('.filter-stack select,.filter-stack [role=checkbox]')
                      ?.focus()
                  : setFiltering(true)
              }
            />
          )}
        </div>
      </div>
      {wide && !sorting && (
        <aside className="pick-side scroll">
          {filters}
          {curr && (
            <div className="shortcuts">
              <button
                type="button"
                className="shortcut"
                aria-label="Не в моём вкусе, стрелка влево"
                aria-keyshortcuts="ArrowLeft"
                disabled={!!leaving || busy}
                onClick={() => swipe.current?.('left')}
              >
                <ArrowLeft aria-hidden size={17} /> Не в моём вкусе
              </button>
              <button
                type="button"
                className="shortcut accept"
                aria-label="В гарем, стрелка вправо"
                aria-keyshortcuts="ArrowRight"
                disabled={!!leaving || busy}
                onClick={() => swipe.current?.('right')}
              >
                <ArrowRight aria-hidden size={17} /> В гарем
              </button>
            </div>
          )}
        </aside>
      )}
      {!wide && !sorting && (
        <dialog className="sheet" ref={dialog} onClose={() => setFiltering(false)}>
          <div className="row between">
            <ThemeSwitch />
            <Button
              label="Закрыть"
              variant="ghost"
              icon={X}
              iconOnly
              onPress={() => setFiltering(false)}
            />
          </div>
          {filtering && filters}
          {error && (
            <div role="alert">
              {error}
              <Button label={error.includes('обновлены') ? 'Понятно' : 'Повторить'} onPress={retry} />
            </div>
          )}
          <InstallGuide />
        </dialog>
      )}
    </div>
  )
}
