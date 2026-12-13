import '../src/features/fonts.css'
import '../src/features/shell.css'
import { useEffect, useState, type CSSProperties } from 'react'
import { useWindowDimensions } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Slot, Link, usePathname } from 'expo-router'
import { ChartNoAxesColumn, Heart, Moon, PanelsTopLeft, Sun } from 'lucide-react'
import { ThemeProvider, useTokens, useTheme, Button, layoutFor } from '../src/ui'
import { CatalogLink } from '../src/features/CatalogLink'
import { useSession, dispatch } from '../src/session/store'
import { registerWorker } from '../src/platform/cache.web'

const routes = [
  ['/', 'Подбор', PanelsTopLeft],
  ['/harem', 'Гарем', Heart],
  ['/stats', 'Статистика', ChartNoAxesColumn],
] as const
function Root() {
  const t = useTokens(),
    theme = useTheme(),
    path = usePathname()
  const desktop = layoutFor(useWindowDimensions().width) === 'desktop'
  const { catalog, error, retry, boot, busy } = useSession()
  const [applyUpdate, setApplyUpdate] = useState<(() => void) | null>(null)
  const [catalogVisit, setCatalogVisit] = useState(0)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    async function start() {
      try {
        const res = await fetch('/catalog/index.json', { signal: controller.signal })
        if (!res.ok) throw Error()
        const data = await res.json()
        if (
          !data.version ||
          !Array.isArray(data.heroes) ||
          !data.editions?.length ||
          !data.works?.length ||
          !Array.isArray(data.appearances)
        )
          throw Error()
        if (!controller.signal.aborted) await boot(data)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    void start()
    return () => controller.abort()
  }, [attempt, boot])
  useEffect(() => {
    if (!catalog) return
    const controller = new AbortController()
    void registerWorker((apply) => setApplyUpdate(() => apply), controller.signal).catch(() => {
      console.warn('Автономный режим недоступен')
    })
    return () => controller.abort()
  }, [catalog])
  useEffect(() => {
    document.documentElement.lang = 'ru'
    document.documentElement.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.paper)
  }, [theme, t])
  const css = Object.fromEntries(Object.entries(t).map(([k, v]) => ['--' + k, v])) as CSSProperties
  const switchTheme = () => dispatch({ type: 'theme', theme: theme === 'light' ? 'dark' : 'light' })
  return (
    <div className="wm" style={css}>
      <header className="wm-top">
        {desktop && (
          <div style={{ width: 245 }}>
            <CatalogLink onOpen={() => setCatalogVisit((visit) => visit + 1)} />
          </div>
        )}
        <nav aria-label="Разделы">
          {routes.map(([href, label, Icon]) => (
            <Link key={href} href={href} asChild>
              <a aria-current={path === href ? 'page' : undefined}>
                <Icon aria-hidden size={22} strokeWidth={2} />
                {label}
              </a>
            </Link>
          ))}
        </nav>
        {desktop && (
          <div className="row" style={{ width: 245, justifyContent: 'flex-end' }}>
            <Button
              variant="ghost"
              label={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
              onPress={switchTheme}
              iconOnly
              icon={theme === 'light' ? Moon : Sun}
            />
          </div>
        )}
      </header>
      <main className="wm-main" key={path + catalogVisit}>
        {catalog ? (
          <Slot />
        ) : failed ? (
          <div className="page">
            Не удалось загрузить каталог.{' '}
            <Button
              label="Повторить"
              onPress={() => {
                setFailed(false)
                setAttempt((i) => i + 1)
              }}
            />
          </div>
        ) : (
          <div role="status" className="page">
            {error ? 'Хранилище недоступно' : 'Открываем коллекцию…'}
          </div>
        )}
      </main>
      {applyUpdate && !error && (
        <aside role="status" className="notice" style={{ flexWrap: 'wrap' }}>
          <span style={{ flexGrow: 1 }}>Доступна новая версия</span>
          <Button label="Обновить" disabled={busy} onPress={applyUpdate} />
          <Button label="Позже" variant="ghost" onPress={() => setApplyUpdate(null)} />
        </aside>
      )}
      {error && (
        <aside role="alert" className="notice">
          {error}
          <Button label={error.includes('обновлены') ? 'Понятно' : 'Повторить'} onPress={retry} />
        </aside>
      )}
    </div>
  )
}
export default function Layout() {
  const theme = useSession((s) => s.snapshot.theme)
  return (
    <GestureHandlerRootView style={{ flex: 1, minHeight: 0 }}>
      <ThemeProvider theme={theme}>
        <Root />
      </ThemeProvider>
    </GestureHandlerRootView>
  )
}
