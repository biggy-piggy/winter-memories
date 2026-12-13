export async function registerWorker(notify: (apply: () => void) => void, signal: AbortSignal) {
  if (__DEV__ || !('serviceWorker' in navigator)) return
  const api = navigator.serviceWorker
  const registration = await api.register('/sw.js', { updateViaCache: 'none' })
  if (signal.aborted) return
  const options = { signal }
  let controlled = !!api.controller
  let applying = false
  const reload = () => window.location.reload()
  api.addEventListener(
    'controllerchange',
    () => {
      // Only the tab that requested the update should reload automatically.
      if (applying) reload()
      else if (controlled) notify(reload)
      controlled = true
    },
    options,
  )

  const offer = () => {
    if (!registration.waiting || !registration.active) return
    notify(() => {
      if (!registration.waiting) return reload()
      applying = true
      registration.waiting.postMessage({ type: 'WM_APPLY_UPDATE' })
    })
  }
  const watch = () => {
    const worker = registration.installing
    worker?.addEventListener(
      'statechange',
      () => {
        if (worker.state === 'installed') offer()
      },
      options,
    )
  }
  registration.addEventListener('updatefound', watch, options)
  watch()
  offer()
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'visible' && !registration.installing && !registration.waiting)
        void registration.update().catch(() => {
          /* Offline, keep the current version. */
        })
    },
    options,
  )
}
