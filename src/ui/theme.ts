import type { Theme } from '../contracts/model'

type Appearance = Exclude<Theme, 'system'>

const light = {
  paper: '#FAEFF1',
  surface: '#FFF9FA',
  ink: '#302027',
  secondary: '#72515D',
  outline: '#D6B2BE',
  edge: '#B88D9D',
  accent: '#A15169',
  onAccent: '#FFFFFF',
  plate: '#3B242D',
  plateText: '#FFF3F5',
  print: '#DDA0AE',
  pattern: '#C9879B',
}

export type Tokens = Readonly<typeof light>

const dark: Tokens = {
  paper: '#21191F',
  surface: '#32242B',
  ink: '#FFF3F6',
  secondary: '#DABCC6',
  outline: '#6F4E59',
  edge: '#966F7C',
  accent: '#E2A0B2',
  onAccent: '#341924',
  plate: '#F0D8DE',
  plateText: '#331C25',
  print: '#AB5B72',
  pattern: '#A56779',
}

export function tokensFor(theme: Appearance): Tokens {
  return theme === 'dark' ? dark : light
}

export function resolveTheme(
  choice: Theme | null | undefined,
  device: Appearance | null | undefined,
): Appearance {
  if (choice === 'dark' || choice === 'light') return choice
  return device === 'dark' ? 'dark' : 'light'
}

export const fonts = {
  body: '"Manrope Variable", Arial, sans-serif',
  display: '"Unbounded Variable", "Arial Narrow", sans-serif',
}
