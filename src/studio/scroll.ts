import { useCallback, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

gsap.registerPlugin(ScrollTrigger)
// Lenis is driven by the GSAP ticker, so lag smoothing would desync scroll and scrubbed tweens.
gsap.ticker.lagSmoothing(0)

export const studioNavigation = [
  ['home', 'Home'],
  ['doors', 'Projetos'],
  ['experience', 'Trajetória'],
  ['about', 'Sobre'],
  ['stack', 'Stack'],
  ['contact', 'Contato'],
] as const

export type Destination = (typeof studioNavigation)[number][0]

export function getStudioDestination(hash: string): Destination | undefined {
  // Preserva links antigos de formação após a unificação na linha do tempo.
  if (hash === '#education') return 'experience'
  const id = hash.slice(1)
  return studioNavigation.find(([destination]) => destination === id)?.[0]
}

export function getStudioStart() {
  const destination = getStudioDestination(window.location.hash)
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const reload = navigation?.type === 'reload'
  let savedOffset: number | undefined
  if (reload) {
    try {
      const saved = window.sessionStorage.getItem(studioScrollKey())
      if (saved !== null && Number.isFinite(Number(saved)) && Number(saved) >= 0) savedOffset = Number(saved)
    } catch {
      // O navegador mantém a restauração nativa se o armazenamento estiver indisponível.
    }
  }
  return {
    target: savedOffset ?? destination,
    skipIntro: savedOffset === undefined ? Boolean(destination || reload || window.scrollY) : savedOffset > 0 || Boolean(destination),
  }
}

function studioScrollKey() {
  return `portfolio-scroll:${window.location.pathname}${window.location.search}`
}

export function saveStudioPosition() {
  try {
    window.sessionStorage.setItem(studioScrollKey(), String(window.scrollY))
  } catch {
    // A rolagem continua disponível sem armazenamento de sessão.
  }
}

export function useStudioScroll(reduced: boolean, locked: boolean) {
  const scroll = useRef<Lenis | null>(null)

  useLayoutEffect(() => {
    if (reduced) return

    const lenis = new Lenis({ autoRaf: false, syncTouch: false, lerp: 0.18 })
    const unsubscribe = lenis.on('scroll', ScrollTrigger.update)
    const tick = (seconds: number) => lenis.raf(seconds * 1000)

    scroll.current = lenis
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      unsubscribe()
      lenis.destroy()
      scroll.current = null
    }
  }, [reduced])

  useLayoutEffect(() => {
    if (locked) scroll.current?.stop()
    else scroll.current?.start()
  }, [locked, reduced])

  return useCallback((target: HTMLElement | number, immediate: boolean) => {
    const lenis = scroll.current
    if (!lenis) {
      if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'instant' })
      else target.scrollIntoView({ block: 'start', behavior: 'instant' })
      return
    }
    lenis.resize()
    lenis.scrollTo(target, { immediate, force: true, duration: 0.55 })
  }, [])
}
