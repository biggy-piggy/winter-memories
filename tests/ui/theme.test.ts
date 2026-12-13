import { describe, expect, it } from 'vitest'
import { resolveTheme, tokensFor } from '../../src/ui/theme'
import { layoutFor } from '../../src/ui/layout'

describe('Пыльная роза', () => {
  it('uses the approved pair for every semantic role, including inverted text', () => {
    const light = tokensFor('light')
    const dark = tokensFor('dark')
    expect(tokensFor('dark').accent).toBe('#E2A0B2')
    const pairs = Object.entries(light).map(([key, value]) => [
      key,
      [value, dark[key as keyof typeof dark]],
    ])
    expect(Object.fromEntries(pairs)).toEqual({
      paper: ['#FAEFF1', '#21191F'],
      surface: ['#FFF9FA', '#32242B'],
      ink: ['#302027', '#FFF3F6'],
      secondary: ['#72515D', '#DABCC6'],
      outline: ['#D6B2BE', '#6F4E59'],
      edge: ['#B88D9D', '#966F7C'],
      accent: ['#A15169', '#E2A0B2'],
      onAccent: ['#FFFFFF', '#341924'],
      plate: ['#3B242D', '#F0D8DE'],
      plateText: ['#FFF3F5', '#331C25'],
      print: ['#DDA0AE', '#AB5B72'],
      pattern: ['#C9879B', '#A56779'],
    })
  })

  it('follows device appearance until explicitly overridden', () => {
    expect(resolveTheme(undefined, 'dark')).toBe('dark')
    expect(resolveTheme('system', 'dark')).toBe('dark')
    expect(resolveTheme('system', null)).toBe('light')
    expect(resolveTheme('light', 'dark')).toBe('light')
    expect(resolveTheme('dark', 'light')).toBe('dark')
  })
})

it('changes columns at the two inclusive window breakpoints', () => {
  expect([719, 720, 1099, 1100].map(layoutFor)).toEqual(['phone', 'tablet', 'tablet', 'desktop'])
})
