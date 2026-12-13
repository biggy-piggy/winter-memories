import { useEffect, useRef } from 'react'
import { useWindowDimensions } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { useSession, dispatch } from '../../session/store'
import { CharacterCard, ActionBar, useReducedMotion, layoutFor, type Command } from '../../ui'
import { currentEntry, entryFor, titleFor } from '../../domain/selection'
import type { Session } from '../../contracts/model'

export function SwipeCard({
  session,
  choose,
  disabled,
}: {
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
  const offset = useSharedValue(0)
  const reduced = useReducedMotion()
  const lock = useRef(false)
  const blocked = useRef(false)
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }, { rotate: offset.value / 27 + 'deg' }],
  }))
  function send(type: Command) {
    if (lock.current || busy || disabled) return
    lock.current = true
    void dispatch(type === 'undo' ? { type } : { type, id, entry, now: Date.now() }).finally(() => {
      lock.current = false
    })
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
      if (!blocked.current && !reduced) offset.value = e.translationX * 0.84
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
      offset.value = withTiming(0, { duration: reduced ? 0 : 140 })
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
        <Animated.View style={[style, { minWidth: 0 }]}>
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
        </Animated.View>
      </GestureDetector>
      <ActionBar mode={session.mode} onAction={send} canUndo={!!session.undo} busy={busy || disabled} />
    </div>
  )
}
