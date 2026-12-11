import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'
const preference = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  ? window.matchMedia(query)
  : undefined

function subscribe(onChange: () => void) {
  preference?.addEventListener('change', onChange)
  return () => preference?.removeEventListener('change', onChange)
}

function getSnapshot() {
  return preference?.matches ?? false
}

function getServerSnapshot() {
  return false
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
