import { useEffect, useRef } from 'react'

const finePointer = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

/**
 * Luz direcional que segue o ponteiro. Só escreve variáveis CSS uma vez por
 * quadro; o brilho é um gradiente pré-difundido movido por `transform`.
 */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const host = ref.current
    if (!host || !window.matchMedia(finePointer).matches) return
    let frame = 0
    let x = 0
    let y = 0

    const paint = () => {
      frame = 0
      host.style.setProperty('--sx', String(x))
      host.style.setProperty('--sy', String(y))
    }
    const move = (event: PointerEvent) => {
      const bounds = host.getBoundingClientRect()
      x = Math.round(event.clientX - bounds.left)
      y = Math.round(event.clientY - bounds.top)
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const enter = () => host.style.setProperty('--spotlight-on', '1')
    const leave = () => host.style.setProperty('--spotlight-on', '0')

    host.addEventListener('pointermove', move)
    host.addEventListener('pointerenter', enter)
    host.addEventListener('pointerleave', leave)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerenter', enter)
      host.removeEventListener('pointerleave', leave)
    }
  }, [])

  return ref
}
