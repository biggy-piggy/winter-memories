// Keep the gesture target in the deck, but lift the visible card out of the
// scrolling column while dragging. No duplicate images or interactive controls.
function lift(face: HTMLDivElement) {
  const slot = face.parentElement!
  const rect = slot.getBoundingClientRect()
  if (!face.style.position) {
    slot.style.height = rect.height + 'px'
    Object.assign(face.style, {
      position: 'fixed',
      zIndex: '10',
      left: rect.left + 'px',
      top: rect.top + 'px',
      width: rect.width + 'px',
      willChange: 'transform',
    })
  }
  return rect
}

function transform(x: number) {
  const turn = Math.max(-17, Math.min(17, x / 31))
  return 'translate3d(' + x + 'px, ' + -Math.abs(x) * 0.04 + 'px, 0) rotate(' + turn + 'deg)'
}

export function followPointer(face: HTMLDivElement, dx: number) {
  if (!face.style.position) lift(face)
  face.getAnimations().forEach((a) => a.cancel())
  face.style.transform = transform(dx)
}

export function settle(face: HTMLDivElement) {
  face.getAnimations().forEach((a) => a.cancel())
  face.removeAttribute('style')
  face.parentElement?.style.removeProperty('height')
}

export function springBack(face: HTMLDivElement) {
  if (!face.style.position) return
  const motion = face.animate([{ transform: face.style.transform }, { transform: transform(0) }], {
    duration: 205,
    easing: 'cubic-bezier(.2,.8,.25,1)',
    fill: 'forwards',
  })
  motion.onfinish = () => settle(face)
}

export async function leave(face: HTMLDivElement, side: 'left' | 'right') {
  const rect = lift(face)
  const from = getComputedStyle(face).transform
  face.getAnimations().forEach((a) => a.cancel())
  const overshoot = rect.height * 0.17 + 28
  const end = side === 'right' ? window.innerWidth - rect.left + overshoot : -rect.right - overshoot
  const motion = face.animate(
    [{ transform: from === 'none' ? transform(0) : from }, { transform: transform(end) }],
    {
      duration: 420,
      easing: 'cubic-bezier(.32,.08,.54,.93)',
      fill: 'forwards',
    },
  )
  await motion.finished.catch(() => {})
}
