import React, { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Trash2 } from 'lucide-react'
import type { Catalog, Decision } from '../../contracts/model'
import { currentEntry, titleFor } from '../../domain/selection'
import { genderLabels } from '../../domain/statistics'
import { dispatch, useSession } from '../../session/store'
import { Button, Portrait, roomIcons, roomLabels } from '../../ui'

type Props = {
  catalog: Catalog
  decision: Extract<Decision, { status: 'kept' }>
  onClose: () => void
}

export function HeroDetail({ catalog, decision, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { busy, error, retry } = useSession()
  const { hero, editions } = currentEntry(catalog, decision.entry)
  const name = hero.ru || hero.en
  const titles = [...new Set(editions.map((e) => titleFor(catalog, e)))]
  const { id } = hero
  const [draft, setDraft] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const tags = decision.tags.join('\n')
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  async function saveTags() {
    if (draft === null) return
    await dispatch({ type: 'tags', id, tags: draft.split('\n') })
    if (!useSession.getState().error) setDraft(null)
  }
  return (
    <dialog className="hero-detail" aria-labelledby="detail-title" ref={dialog} onCancel={onClose}>
      <div className="detail-back">
        <Button label="Назад" icon={ArrowLeft} variant="ghost" onPress={onClose} />
      </div>
      <div className="detail-content">
        <div className="detail-profile">
          <div className="collection-portrait">
            <Portrait name={name} uri={hero.portrait} />
          </div>
          <div>
            <h2 id="detail-title">{name}</h2>
            <p>{titles.join(' · ')}</p>
            <p className="muted">{genderLabels[hero.gender]}</p>
          </div>
        </div>
        <div className="detail-controls">
          <h3>Комната</h3>
          <div className="collection-rooms" role="group" aria-label="Сменить комнату">
            {(['crush', 'favorite', 'dirty'] as const).map((room) => {
              const Icon = roomIcons[room]
              return (
                <button
                  key={room}
                  aria-label={roomLabels[room]}
                  aria-pressed={room === decision.room}
                  disabled={busy}
                  onClick={() => dispatch({ type: 'room', id, room })}
                >
                  <Icon size={19} aria-hidden />
                  {roomLabels[room]}
                </button>
              )
            })}
          </div>
          <label htmlFor="detail-tags">Личные теги</label>
          <textarea
            id="detail-tags"
            className="field"
            rows={3}
            value={draft ?? tags}
            placeholder="По одному тегу на строку"
            aria-describedby="tag-hint"
            onChange={(e) => setDraft(e.target.value)}
            disabled={busy}
          />
          <p id="tag-hint" className="muted">
            Каждый тег на новой строке
          </p>
          <Button
            label="Сохранить теги"
            icon={Check}
            disabled={busy || draft === null || draft === tags}
            onPress={saveTags}
          />
          {confirm ? (
            <>
              <p>Герой вернётся в отложенные. Его теги будут удалены.</p>
              <div className="row between">
                <Button label="Отмена" variant="outline" onPress={() => setConfirm(false)} />
                <Button
                  label="Удалить"
                  disabled={busy}
                  onPress={() => dispatch({ type: 'remove', id })}
                />
              </div>
            </>
          ) : (
            <Button
              label="Удалить из гарема"
              icon={Trash2}
              variant="ghost"
              disabled={busy}
              onPress={() => setConfirm(true)}
            />
          )}
          {error && (
            <div role="alert">
              {error}
              <Button label="Повторить" onPress={retry} />
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
