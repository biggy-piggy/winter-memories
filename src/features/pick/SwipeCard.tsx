import { useEffect, useRef, useImperativeHandle, type Ref } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { followPointer, leave, settle, springBack } from './cardMotion'
import { useSession, dispatch } from '../../session/store'
import { CharacterCard, ActionBar, useReducedMotion, layoutFor, type Command } from '../../ui'
import { currentEntry, entryFor, titleFor } from '../../domain/selection'
import type { Session } from '../../contracts/model'

export function SwipeCard({
  ref,
  holdSession,
  session,
  choose,
  disabled,
}: {
  ref: Ref<(side: 'left' | 'right') => void>
  holdSession: (session: Session | null) => void
  session: Session
  choose: (id: string) => void
  disabled: boolean
}) {
  const { snapshot, catalog, busy } = useSession()
  const id = session.ids[session.cursor]
  const kept = snapshot.decisions[id]
  const entry = kept?.status === 'kept' ? currentEntry(catalog!, kept.entry) : entryFor(catalog!, id)
  const edition = entry.editions.find((e) => e.workId === session.filter.workId) || entry.editions[0]
  const { hero } = entry
  const { width, height } = useWindowDimensions()
  const landscape = height < 525 && width > height && width < 1100
  const sorting = session.mode === 'sort'
  const face = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const lock = useRef(false)
  const blocked = useRef(false)
  useImperativeHandle(ref, () => send)
  async function send(type: Command) {
    if (lock.current || busy || disabled) return
    const node = face.current
    const direction = (type === 'left' || type === 'right') && !reduced && node ? type : null
    lock.current = true
    try {
      // Save immediately, even when the tab closes during the exit animation.
      // Keep the outgoing session on screen until both the write and motion finish.
      if (direction) holdSession(session)
      const save = dispatch(type === 'undo' ? { type } : { type, id, entry, now: Date.now() })
      if (direction && node) {
        await Promise.all([save, leave(node, direction)])
        if (useSession.getState().error) settle(node)
      } else await save
    } finally {
      if (direction) holdSession(null)
      lock.current = false
    }
  }
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        disabled ||
        document.querySelector('dialog[open]')
      )
        return
      if ((event.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]'))
        return
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        send(event.key === 'ArrowLeft' ? 'left' : 'right')
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  const pan = Gesture.Pan()
    .enabled(!busy && !disabled)
    .runOnJS(true)
    .activeOffsetX([-14, 14])
    .failOffsetY([-14, 14])
    .maxPointers(1)
    .onBegin((e) => {
      blocked.current = e.absoluteX < 26 || e.absoluteX > width - 26
    })
    .onUpdate((e) => {
      if (!blocked.current && !lock.current && !reduced && face.current)
        followPointer(face.current, e.translationX * 0.93)
    })
    .onEnd((e, success) => {
      if (
        !success ||
        blocked.current ||
        Math.abs(e.translationY) >= Math.abs(e.translationX) ||
        Math.abs(e.translationX) < Math.min(85, width * 0.22)
      )
        return
      send(e.translationX > 0 ? 'right' : 'left')
    })
    .onFinalize(() => {
      if (!lock.current && face.current) springBack(face.current)
    })
  const available = height - (layoutFor(width) === 'desktop' ? 371 : 362) - (sorting ? 60 : 0)
  const photo = landscape ? Math.max(120, height - 215) : Math.max(184, Math.min(available, 572))
  return (
    <div
      className={'deck' + (landscape ? ' landscape' : '')}
      data-testid="current-hero"
      data-id={id}
      aria-live="polite"
    >
      <GestureDetector gesture={pan} touchAction="pan-y" userSelect="none">
        <View style={{ minWidth: 0, zIndex: 2 }}>
          <div ref={face} className="swipe-face">
            <div className="card-entry">
              <CharacterCard
                name={hero.ru || hero.en}
                title={edition ? titleFor(catalog!, edition) : 'Гарем'}
                height={photo}
                portrait={hero.portrait}
                onTitlePress={
                  session.filter.workId === null && !sorting && edition
                    ? () => choose(edition.workId)
                    : undefined
                }
              />
            </div>
          </div>
        </View>
      </GestureDetector>
      <ActionBar mode={session.mode} onAction={send} canUndo={!!session.undo} busy={busy || disabled} />
    </div>
  )
}
