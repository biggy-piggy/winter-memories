import { useState, useEffect } from 'react'
import { Download, Share2 } from 'lucide-react'
import { Button } from '../../ui'
import { useSession } from '../../session/store'
import { rowsFor } from './rows'
import { makeFile, workbookFile } from '../../platform/xlsx.web'
import { canShareFile, downloadFile, shareOrDownload } from '../../platform/share.web'
import type { Selection, ExportRow } from '../../contracts/model'

export function ExportButton({ selection }: { selection: Selection }) {
  const { snapshot, catalog } = useSession()
  const rows = catalog ? rowsFor(catalog, snapshot, selection) : []
  return <ExportActions key={JSON.stringify(rows)} rows={rows} />
}

function ExportActions({ rows }: { rows: ExportRow[] }) {
  const [contents] = useState(rows)
  // Reserve the button's space from the start so the gallery never jumps on file creation.
  const [canShare] = useState(() => typeof window !== 'undefined' && canShareFile(workbookFile('probe')))
  const [ready, setReady] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Prepare the exact selection before the share tap. Safari needs a direct user gesture.
  useEffect(() => {
    if (!contents.length || !canShare) return
    let stale = false
    const timer = setTimeout(() => {
      void makeFile(contents)
        .then((file) => {
          if (!stale && canShareFile(file)) setReady(file)
        })
        .catch(() => {
          /* Download can retry generation on demand. */
        })
    }, 140)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [contents, canShare])

  async function download() {
    if (!contents.length || busy) return
    setBusy(true)
    setError('')
    try {
      const file = ready || (await makeFile(contents))
      downloadFile(file)
      if (!ready && canShareFile(file)) setReady(file)
    } catch {
      setError('Не удалось скачать таблицу. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }
  async function share() {
    if (!ready || busy) return
    setBusy(true)
    setError('')
    try {
      await shareOrDownload(ready)
    } catch {
      setError('Браузер не открыл меню отправки. Нажмите «Скачать Excel» и отправьте файл из загрузок.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <Button
        icon={Download}
        label="Скачать Excel"
        variant="outline"
        disabled={!contents.length || busy}
        onPress={download}
      />
      {canShare && (
        <Button
          icon={Share2}
          label="Поделиться"
          variant="outline"
          disabled={!ready || busy}
          onPress={share}
        />
      )}
      {error && <div role="alert">{error}</div>}
    </div>
  )
}
