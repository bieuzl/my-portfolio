import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, Building2, Layers3, MoveRight, ShoppingBag, WalletCards } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import { doors } from './content'
import type { DoorId } from './journey'
import { MaskedHeading } from './motion'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const projectIcons = { ayllu: Building2, ayni: Layers3, financer: WalletCards, sabor: ShoppingBag }
const finePointer = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

interface GalleryProps {
  corridor: RefObject<HTMLElement | null>
  camera: RefObject<HTMLDivElement | null>
  activeDoor?: DoorId
  enter: (door: DoorId) => void
  advance: () => void
}

export function Gallery({ corridor, camera, activeDoor, enter, advance }: GalleryProps) {
  const [pointer, setPointer] = useState<DoorId>()
  const [focus, setFocus] = useState<DoorId>()
  const focused = activeDoor ? undefined : (pointer ?? focus)

  // As portas emergem do preto em perspectiva, escalonadas em profundidade.
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { id: 'doors-emerge', trigger: corridor.current, start: 'top 82%', end: 'top 8%', scrub: true },
      })
        .fromTo('.door-bay', {
          autoAlpha: 0, yPercent: 26, scale: 0.8, rotationX: 22, transformPerspective: 900, transformOrigin: '50% 100%',
        }, {
          autoAlpha: 1, yPercent: 0, scale: 1, rotationX: 0, stagger: 0.14, duration: 1,
        }, 0)
        .fromTo('.gallery-aside', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.3)
        .fromTo('.gallery-floor', { autoAlpha: 0, scaleX: 0.6 }, { autoAlpha: 1, scaleX: 1, duration: 1 }, 0.2)
    })
    return () => media.revert()
  }, { scope: corridor })

  // Brilho especular prateado: cada porta recebe a posição do ponteiro
  // relativa a si mesma, aplicada por transform num gradiente pré-difundido.
  useEffect(() => {
    const stage = corridor.current
    if (!stage || !window.matchMedia(finePointer).matches) return
    const bays = Array.from(stage.querySelectorAll<HTMLElement>('.door-bay'))
    let frame = 0
    let clientX = 0
    let clientY = 0

    const paint = () => {
      frame = 0
      const bounds = bays.map((bay) => bay.getBoundingClientRect())
      bays.forEach((bay, index) => {
        const { left, top, width, height } = bounds[index]
        const x = Math.max(-1, Math.min(1, (clientX - left - width / 2) / width))
        const y = Math.max(-1, Math.min(1, (clientY - top - height / 2) / height))
        bay.style.setProperty('--lx', x.toFixed(3))
        bay.style.setProperty('--ly', y.toFixed(3))
      })
    }
    const move = (event: PointerEvent) => {
      clientX = event.clientX
      clientY = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    stage.addEventListener('pointermove', move)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      stage.removeEventListener('pointermove', move)
    }
  }, [corridor])

  return (
    <section className="gallery" id="doors" ref={corridor} aria-labelledby="gallery-title" tabIndex={-1}>
      <div className="gallery-stage">
        <div className="door-camera" ref={camera}>
          <div className="gallery-floor" aria-hidden="true" />
          <div className="gallery-heading">
            <MaskedHeading id="gallery-title" className="gallery-title" scrub start="top 96%" end="top 42%">
              Por trás de cada porta, um sistema real.
            </MaskedHeading>
            <div className="gallery-aside">
              <p className="eyebrow"><b>04</b> Projetos em construção real</p>
              <p className="gallery-hint">Passe o ponteiro para ver o resumo. Clique para entrar.</p>
            </div>
          </div>
          <div className="door-formation" data-isolated={Boolean(focused)}>
            {doors.map((door, index) => {
              const Icon = projectIcons[door.id]
              const selected = focused === door.id
              return (
                <div className="door-bay" data-door-bay={door.id} data-focused={selected} data-selected={activeDoor === door.id} key={door.id}>
                  <button
                    type="button"
                    className="door-button"
                    data-door={door.id}
                    data-focused={selected}
                    aria-label={`Entrar em ${door.title}`}
                    aria-describedby={selected ? `hint-${door.id}` : undefined}
                    aria-disabled={Boolean(activeDoor)}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(':focus-visible')) {
                        setPointer(undefined)
                        setFocus(door.id)
                      }
                    }}
                    onBlur={() => setFocus(undefined)}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse') setPointer(door.id)
                    }}
                    onPointerLeave={() => setPointer(undefined)}
                    onClick={() => {
                      setPointer(undefined)
                      setFocus(undefined)
                      enter(door.id)
                    }}
                  >
                    <span className="door-shadow" aria-hidden="true" />
                    <span className="door-frame" aria-hidden="true">
                      <span className="door-reveal" />
                      <span className="door-hinge-stage">
                        <span className="door-leaf">
                          <span className="door-face">
                            <span className="door-sheen" />
                            <span className="door-index">{door.index}</span>
                            <span className="door-plaque">{door.title}</span>
                            <span className="door-hardware">
                              <span className="door-lever" />
                              <span className="door-keyhole" />
                            </span>
                          </span>
                        </span>
                      </span>
                    </span>
                    <span className="door-enter" aria-hidden="true">Entrar <MoveRight size={13} /></span>
                  </button>
                  <div className="door-note" data-side={index < 2 ? 'right' : 'left'} aria-hidden={!selected} id={`hint-${door.id}`}>
                    <Icon className="door-note-icon" size={24} strokeWidth={1.45} aria-hidden="true" />
                    <p className="door-note-index">{door.index} / 04</p>
                    <h3>{door.title}</h3>
                    <p className="door-note-subtitle">{door.subtitle}</p>
                    <ul>
                      {door.highlights.map((highlight) => (
                        <li key={highlight}><MoveRight size={14} aria-hidden="true" />{highlight}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <button className="gallery-contact" type="button" onClick={advance}>
          Experiência <ArrowDown size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
