import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

const motionAllowed = '(prefers-reduced-motion: no-preference)'
const finePointer = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

interface MaskedHeadingProps {
  id?: string
  className?: string
  children: ReactNode
  /** Liga o reveal diretamente à rolagem em vez de tocar uma vez. */
  scrub?: boolean
  start?: string
  end?: string
}

/**
 * Manchete com linhas emergindo de uma máscara `overflow: hidden`.
 * O SplitText refaz a divisão quando a fonte carrega ou a largura muda,
 * e o contexto do useGSAP desfaz tudo ao desmontar.
 */
export function MaskedHeading({
  id, className, children, scrub = false, start = 'top 86%', end = 'top 40%',
}: MaskedHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null)

  useGSAP(() => {
    const element = ref.current
    if (!element) return
    const media = gsap.matchMedia()
    media.add(motionAllowed, () => {
      const split = SplitText.create(element, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'mask-line',
        autoSplit: true,
        onSplit(self) {
          const trigger = {
            trigger: element,
            start,
            ...(scrub ? { end, scrub: true } : { toggleActions: 'play none none reverse' }),
          }
          return gsap.from(self.lines, {
            yPercent: 112,
            duration: 1.05,
            ease: 'power4.out',
            stagger: 0.09,
            scrollTrigger: trigger,
          })
        },
      })
      return () => split.revert()
    })
    return () => media.revert()
  }, { scope: ref, dependencies: [scrub, start, end], revertOnUpdate: true })

  return <h2 ref={ref} id={id} className={className}>{children}</h2>
}

/** Atração suave ao ponteiro; desligada em toque e com movimento reduzido. */
function useMagnetic<T extends HTMLElement>(strength = 0.32) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const element = ref.current
    if (!element || !window.matchMedia(finePointer).matches) return
    const toX = gsap.quickTo(element, 'x', { duration: 0.6, ease: 'power3.out' })
    const toY = gsap.quickTo(element, 'y', { duration: 0.6, ease: 'power3.out' })

    const move = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect()
      toX((event.clientX - bounds.left - bounds.width / 2) * strength)
      toY((event.clientY - bounds.top - bounds.height / 2) * strength)
    }
    const leave = () => {
      toX(0)
      toY(0)
    }

    element.addEventListener('pointermove', move)
    element.addEventListener('pointerleave', leave)
    return () => {
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', leave)
      gsap.killTweensOf(element)
      gsap.set(element, { clearProps: 'transform' })
    }
  }, [strength])

  return ref
}

export function Magnetic({ children, strength }: { children: ReactNode; strength?: number }) {
  const ref = useMagnetic<HTMLSpanElement>(strength)
  return <span ref={ref} className="magnetic">{children}</span>
}

export function Spotlight() {
  return <span className="spotlight" aria-hidden="true" />
}
