import { useState } from 'react'
import { Download, Share2, X } from 'lucide-react'
import { Button } from '../../ui'
import { useSession } from '../../session/store'
import { rowsFor } from './rows'
import { makeFile } from '../../platform/xlsx.web'
import { canShareFile, shareOrDownload } from '../../platform/share.web'
import type { Selection } from '../../contracts/model'
export function ExportButton({ selection }: { selection: Selection }) {
  const { snapshot, catalog } = useSession()
  const [prep, setPrep] = useState<{ key: string; file: File } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = JSON.stringify([snapshot.revision, selection.ids])
  const ready = prep?.key === key ? prep.file : null
  async function run() {
    if (!catalog || busy) return
    setBusy(true)
    setError('')
    try {
      const file = ready || (await makeFile(rowsFor(catalog, snapshot, selection)))
      if (!ready && canShareFile(file)) {
        setPrep({ key, file })
        return
      }
      await shareOrDownload(file)
      setPrep(null)
    } catch {
      setError('Не удалось передать файл. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <Button
        icon={ready ? Share2 : Download}
        label={ready ? 'Поделиться' : 'Скачать Excel'}
        variant="outline"
        busy={busy}
        disabled={!selection.ids.length}
        onPress={run}
      />
      {ready && <Button icon={X} variant="ghost" label="Отменить" onPress={() => setPrep(null)} />}
      {error && <div role="alert">{error}</div>}
    </div>
  )
}
