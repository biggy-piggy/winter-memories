export type Layout = 'phone' | 'tablet' | 'desktop'

export function layoutFor(width: number): Layout {
  if (width >= 1100) return 'desktop'
  if (width >= 720) return 'tablet'
  return 'phone'
}
