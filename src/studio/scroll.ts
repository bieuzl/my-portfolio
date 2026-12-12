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

export function useStudioScroll(reduced: boolean, locked: boolean) {
  const scroll = useRef<Lenis | null>(null)

  useLayoutEffect(() => {
    if (reduced) return

    const lenis = new Lenis({ autoRaf: false, syncTouch: false })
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

  return useCallback((target: HTMLElement, immediate: boolean) => {
    const lenis = scroll.current
    if (!lenis) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
      return
    }
    lenis.resize()
    lenis.scrollTo(target, { immediate, force: true, duration: 0.9 })
  }, [])
}
