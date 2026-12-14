import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, Building2, Layers3, LockKeyhole, MoveRight, Scissors, ShoppingBag, WalletCards } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { originalDoors, projectCount, pruneDoor } from './content'
import type { DoorId } from './journey'
import { MaskedHeading } from './motion'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const projectIcons = { ayllu: Building2, ayni: Layers3, financer: WalletCards, sabor: ShoppingBag, prune: Scissors }
const doorPages = [originalDoors, [pruneDoor]]
const lockedDoors = ['06', '07', '08', '09']
const finePointer = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

function closestPage(track: HTMLDivElement) {
  return Math.round(track.scrollLeft / track.clientWidth)
}

function scrollToPage(track: HTMLDivElement, page: number, behavior: ScrollBehavior = 'auto') {
  track.scrollTo({ left: page * track.clientWidth, behavior })
}

interface GalleryProps {
  corridor: RefObject<HTMLElement | null>
  camera: RefObject<HTMLDivElement | null>
  activeDoor?: DoorId
  enter: (door: DoorId) => void
  advance: () => void
}

export function Gallery({ corridor, camera, activeDoor, enter, advance }: GalleryProps) {
  const [page, setPage] = useState(0)
  const [pointer, setPointer] = useState<DoorId>()
  const [focus, setFocus] = useState<DoorId>()
  const focused = activeDoor ? undefined : (pointer ?? focus)
  const trackRef = useRef<HTMLDivElement>(null)
  const roomPage = useRef<number | undefined>(undefined)
  const horizontalInputUntil = useRef(0)
  const drag = useRef<{ pointerId: number; x: number; start: number } | undefined>(undefined)

  const registerHorizontalInput = () => {
    horizontalInputUntil.current = performance.now() + 1500
  }

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    if (activeDoor) {
      roomPage.current = doorPages.findIndex((doors) => doors.some((door) => door.id === activeDoor))
    } else if (roomPage.current !== undefined) {
      scrollToPage(track, roomPage.current, 'instant')
      roomPage.current = undefined
    }
  }, [activeDoor])

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const track = event.currentTarget
    const start = drag.current
    if (start?.pointerId !== event.pointerId) return
    drag.current = undefined
    if (!track.hasAttribute('data-dragging')) return
    const delta = start.x - event.clientX
    const initialPage = Math.round(start.start / track.clientWidth)
    const nextPage = !cancelled && Math.abs(delta) >= 48 ? initialPage + Math.sign(delta) : initialPage
    track.removeAttribute('data-dragging')
    registerHorizontalInput()
    scrollToPage(track, nextPage)
  }

  // As portas emergem do preto em perspectiva, escalonadas em profundidade.
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { id: 'doors-emerge', trigger: corridor.current, start: 'top 82%', end: 'top 8%', scrub: true },
      })
        .fromTo('.door-formation[data-page="0"] .door-bay', {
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
    const bays = Array.from(stage.querySelectorAll<HTMLElement>('.door-slide:not([inert]) .door-bay'))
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
  }, [corridor, page])

  return (
    <section className="gallery" id="doors" ref={corridor} aria-labelledby="gallery-title" tabIndex={-1}>
      <div className="gallery-stage">
        <div className="gallery-pagination">
          <p id="door-slide-hint">Deslize para o lado<span className="sr-only"> ou use as setas esquerda e direita.</span></p>
          <p role="status"><span className="sr-only">Página de portas </span>{page + 1} / {doorPages.length}</p>
        </div>
        <div className="door-camera" ref={camera}>
          <div className="gallery-floor" aria-hidden="true" />
          <div className="gallery-heading">
            <MaskedHeading id="gallery-title" className="gallery-title" scrub start="top 96%" end="top 42%">
              Por trás de cada porta, um sistema real.
            </MaskedHeading>
            <div className="gallery-aside">
              <p className="eyebrow"><b>{projectCount}</b> Projetos em construção real</p>
              <p className="gallery-hint">Passe o ponteiro para ver o resumo. Clique para entrar.</p>
            </div>
          </div>
          <div className="door-track" ref={trackRef} tabIndex={0} role="group" aria-label="Carrossel de projetos"
            aria-describedby="door-slide-hint" aria-keyshortcuts="ArrowLeft ArrowRight" data-lenis-prevent-horizontal
            onScroll={(event) => {
              if (activeDoor) return
              const track = event.currentTarget
              const next = closestPage(track)
              if (next === page) return
              // O navegador também pode deslocar o carrossel ao trazer uma porta para o foco.
              if (performance.now() > horizontalInputUntil.current) {
                scrollToPage(track, page, 'instant')
                return
              }
              if (track.contains(document.activeElement)) track.focus({ preventScroll: true })
              setPointer(undefined)
              setFocus(undefined)
              setPage(next)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              event.preventDefault()
              registerHorizontalInput()
              scrollToPage(event.currentTarget, page + (event.key === 'ArrowRight' ? 1 : -1))
            }}
            onWheel={(event) => {
              if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) registerHorizontalInput()
            }}
            onTouchMove={registerHorizontalInput}
            onPointerDown={(event) => {
              if (event.pointerType !== 'mouse' || event.button !== 0) return
              drag.current = { pointerId: event.pointerId, x: event.clientX, start: event.currentTarget.scrollLeft }
            }}
            onPointerMove={(event) => {
              const start = drag.current
              const track = event.currentTarget
              if (start?.pointerId !== event.pointerId || event.buttons !== 1) return
              const delta = start.x - event.clientX
              if (!track.hasPointerCapture(event.pointerId)) {
                if (Math.abs(delta) < 8) return
                track.setPointerCapture(event.pointerId)
                track.setAttribute('data-dragging', '')
              }
              registerHorizontalInput()
              track.scrollTo({ left: start.start + delta, behavior: 'instant' })
            }}
            onPointerUp={finishDrag}
            onPointerCancel={(event) => finishDrag(event, true)}
            onPointerLeave={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) drag.current = undefined
            }}
          >
            {doorPages.map((doors, pageIndex) => (
              <div className="door-slide" key={pageIndex} inert={page !== pageIndex} aria-hidden={page !== pageIndex}>
                <div className="door-formation" data-page={pageIndex} data-isolated={Boolean(focused)}>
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
                          onClick={(event) => {
                            horizontalInputUntil.current = 0
                            const track = event.currentTarget.closest<HTMLDivElement>('.door-track')
                            if (track) scrollToPage(track, pageIndex, 'instant')
                            setPointer(undefined)
                            setFocus(undefined)
                            enter(door.id)
                          }}
                        >
                          <DoorFace index={door.index} title={door.title} />
                          <span className="door-enter" aria-hidden="true">Entrar <MoveRight size={13} /></span>
                        </button>
                        <div className="door-note" data-side={index < 2 ? 'right' : 'left'} aria-hidden={!selected} id={`hint-${door.id}`}>
                          <Icon className="door-note-icon" size={24} strokeWidth={1.45} aria-hidden="true" />
                          <p className="door-note-index">{door.index} / {projectCount}</p>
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
                  {pageIndex === 1 && lockedDoors.map((index) => <LockedDoor key={index} index={index} />)}
                </div>
              </div>
            ))}
          </div>
        </div>
        <button className="gallery-contact" type="button" onClick={advance}>
          Experiência <ArrowDown size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}

function DoorFace({ index, title, locked = false }: { index: string; title: string; locked?: boolean }) {
  return (
    <>
      <span className="door-shadow" aria-hidden="true" />
      <span className="door-frame" aria-hidden="true">
        <span className="door-reveal" />
        <span className="door-hinge-stage">
          <span className="door-leaf">
            <span className="door-face">
              <span className="door-sheen" />
              <span className="door-index">{index}</span>
              <span className="door-plaque">
                {locked && <LockKeyhole size={12} />}
                {title}
              </span>
              <span className="door-hardware">
                <span className="door-lever" />
                <span className="door-keyhole" />
              </span>
            </span>
          </span>
        </span>
      </span>
    </>
  )
}

function LockedDoor({ index }: { index: string }) {
  const animation = useRef<Animation | undefined>(undefined)
  const [attempted, setAttempted] = useState(false)

  return (
    <div className="door-bay" data-locked>
      <button type="button" className="door-button" data-focused="false" aria-label={`Porta ${index} trancada`}
        onBlur={() => setAttempted(false)}
        onClick={(event) => {
          setAttempted(true)
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
          animation.current?.cancel()
          animation.current = event.currentTarget.querySelector('.door-lever')?.animate(
            [{ rotate: '0deg' }, { rotate: '22deg' }, { rotate: '6deg' }, { rotate: '16deg' }, { rotate: '0deg' }],
            { duration: 320, easing: 'ease-in-out' },
          )
        }}>
        <DoorFace index={index} title="Em breve" locked />
        <span className="door-enter" data-attempted={attempted} aria-hidden="true">Trancada</span>
      </button>
      <span className="sr-only" role="status">{attempted ? `A porta ${index} está trancada.` : ''}</span>
    </div>
  )
}
