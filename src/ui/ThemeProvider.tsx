import React, { createContext, useContext, useSyncExternalStore } from 'react'
import { useColorScheme } from 'react-native'
import type { Theme } from '../contracts/model'
import { resolveTheme, tokensFor } from './theme'

const ThemeContext = createContext<'light' | 'dark'>('light')

export function ThemeProvider({ theme, children }: { theme?: Theme | null; children: React.ReactNode }) {
  const appearance = resolveTheme(theme, useColorScheme())
  return <ThemeContext.Provider value={appearance}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}

export function useTokens() {
  return tokensFor(useTheme())
}

const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')

function subscribe(notify: () => void) {
  if (!reduced) return () => {}
  reduced.addEventListener('change', notify)
  return () => reduced.removeEventListener('change', notify)
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => Boolean(reduced && reduced.matches),
    () => true,
  )
}
