import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, Building2, Layers3, LockKeyhole, MoveRight, Scissors, ShoppingBag, WalletCards } from 'lucide-react'
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { doors, projectCount } from './content'
import type { DoorId } from './journey'
import { MaskedHeading } from './motion'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const projectIcons = { ayllu: Building2, ayni: Layers3, financer: WalletCards, sabor: ShoppingBag, prune: Scissors }
const lockedDoors = ['06', '07', '08', '09']
const copies = [-1, 0, 1] as const
const doorCount = doors.length + lockedDoors.length
const finePointer = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

function keepDoorInView(track: HTMLDivElement, button: HTMLButtonElement) {
  const viewport = track.getBoundingClientRect()
  const bounds = button.getBoundingClientRect()
  const inset = 12
  const delta = Math.min(0, bounds.left - viewport.left - inset) + Math.max(0, bounds.right - viewport.right + inset)
  track.scrollTo({ left: track.scrollLeft + delta, behavior: 'instant' })
}

interface GalleryProps {
  corridor: RefObject<HTMLElement | null>
  camera: RefObject<HTMLDivElement | null>
  activeDoor?: DoorId
  enter: (door: DoorId) => void
  advance: () => void
}

export function Gallery({ corridor, camera, activeDoor, enter, advance }: GalleryProps) {
  const [pointer, setPointer] = useState<{ door: DoorId; copy: number }>()
  const [focus, setFocus] = useState<DoorId>()
  const [noteSide, setNoteSide] = useState<'left' | 'right'>('right')
  const focused = activeDoor ? undefined : (pointer?.door ?? focus)
  const focusedCopy = pointer?.copy ?? 0
  const trackRef = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLSpanElement>(null)
  const cycleWidth = useRef(0)
  const scrollLimit = useRef(0)
  const scrollEnd = useRef<number | undefined>(undefined)
  const glide = useRef<gsap.core.Tween | undefined>(undefined)
  const roomOffset = useRef<number | undefined>(undefined)
  const drag = useRef<{
    pointerId: number
    startX: number
    startOffset: number
    lastX: number
    lastTime: number
    speed: number
  } | undefined>(undefined)

  const positionNote = (button: HTMLButtonElement) => {
    const track = trackRef.current?.getBoundingClientRect()
    if (!track) return
    const bounds = button.getBoundingClientRect()
    setNoteSide(bounds.left - track.left > track.right - bounds.right ? 'left' : 'right')
  }

  useLayoutEffect(() => {
    if (activeDoor || roomOffset.current === undefined) return
    trackRef.current?.scrollTo({ left: roomOffset.current, behavior: 'instant' })
    roomOffset.current = undefined
  }, [activeDoor])

  useLayoutEffect(() => {
    const track = trackRef.current
    const [first, middle] = track?.querySelectorAll<HTMLElement>('.door-formation') ?? []
    if (!track || !first || !middle) return

    const measure = () => {
      const width = middle.offsetLeft - first.offsetLeft
      scrollLimit.current = track.scrollWidth - track.clientWidth
      if (!width || width === cycleWidth.current) return
      const position = cycleWidth.current ? track.scrollLeft / cycleWidth.current : 1
      cycleWidth.current = width
      track.scrollTo({ left: position * width, behavior: 'instant' })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(first)
    observer.observe(track)
    return () => observer.disconnect()
  }, [])

  const stopGlide = () => {
    glide.current?.kill()
    glide.current = undefined
  }

  useEffect(() => () => {
    window.clearTimeout(scrollEnd.current)
    stopGlide()
  }, [])

  const wrap = (track: HTMLDivElement, atEdge = false) => {
    const width = cycleWidth.current
    if (!width || activeDoor || roomOffset.current !== undefined) return
    const left = track.scrollLeft
    const limit = scrollLimit.current
    const margin = Math.min(180, Math.max(0, (limit - width) / 3))
    const start = atEdge ? margin : width
    const end = atEdge ? limit - margin : width * 2
    const shift = left < start ? width : left >= end ? -width : 0
    if (!shift || left + shift < 0 || left + shift > limit) return
    const doorFocused = track.contains(document.activeElement) && document.activeElement !== track
    if (!atEdge && (drag.current || glide.current || doorFocused)) return
    stopGlide()
    if (doorFocused) track.focus({ preventScroll: true })
    if (drag.current) drag.current.startOffset += shift
    track.scrollTo({ left: left + shift, behavior: 'instant' })
  }

  const settleScroll = (track: HTMLDivElement) => {
    window.clearTimeout(scrollEnd.current)
    scrollEnd.current = undefined
    wrap(track)
  }

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>, coast = true) => {
    const track = event.currentTarget
    const start = drag.current
    if (start?.pointerId !== event.pointerId) return
    drag.current = undefined
    if (!track.hasAttribute('data-dragging')) return
    track.removeAttribute('data-dragging')
    if (!coast || event.timeStamp - start.lastTime > 100 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      wrap(track)
      return
    }
    const momentum = Math.max(-100, Math.min(100, start.speed * 70))
    const destination = Math.max(0, Math.min(scrollLimit.current, track.scrollLeft + momentum))
    glide.current = gsap.to(track, {
      scrollLeft: destination,
      duration: 0.18,
      ease: 'power2.out',
      onComplete: () => {
        glide.current = undefined
        settleScroll(track)
      },
    })
  }

  // As portas emergem do preto em perspectiva, escalonadas em profundidade.
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { id: 'doors-emerge', trigger: corridor.current, start: 'top 82%', end: 'top 8%', scrub: true },
      })
        .fromTo('.door-formation[data-cycle="0"] .door-bay', {
          autoAlpha: 0, yPercent: 26, scale: 0.8, rotationX: 22, transformPerspective: 900, transformOrigin: '50% 100%',
        }, {
          autoAlpha: 1, yPercent: 0, scale: 1, rotationX: 0, stagger: 0.14, duration: 1,
        }, 0)
        .fromTo('.door-formation[aria-hidden="true"]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0)
        .fromTo('.gallery-aside', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.3)
        .fromTo('.gallery-floor', { autoAlpha: 0, scaleX: 0.6 }, { autoAlpha: 1, scaleX: 1, duration: 1 }, 0.2)
    })
    return () => media.revert()
  }, { scope: corridor })

  // Só o brilho da porta sob o ponteiro acompanha o movimento.
  useEffect(() => {
    const track = trackRef.current
    if (!track || !window.matchMedia(finePointer).matches) return
    let frame = 0
    let button: HTMLElement | undefined
    let lit: HTMLElement | undefined
    let sheen: HTMLElement | undefined
    let clientX = 0
    let clientY = 0

    const clear = () => {
      cancelAnimationFrame(frame)
      frame = 0
      sheen?.style.removeProperty('transform')
      lit = undefined
      sheen = undefined
    }
    const paint = () => {
      frame = 0
      if (!button || scrollEnd.current !== undefined || drag.current) {
        clear()
        return
      }
      const { left, top, width, height } = button.getBoundingClientRect()
      if (lit !== button) {
        sheen?.style.removeProperty('transform')
        lit = button
        sheen = button.querySelector<HTMLElement>('.door-sheen') ?? undefined
      }
      const x = Math.max(-1, Math.min(1, (clientX - left - width / 2) / width))
      const y = Math.max(-1, Math.min(1, (clientY - top - height / 2) / height))
      if (sheen) sheen.style.transform = `translate3d(${-50 + x * 70}%, ${-30 + y * 45}%, 0)`
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      button = (event.target as Element).closest<HTMLElement>('.door-button') ?? undefined
      if (!button && !lit) return
      clientX = event.clientX
      clientY = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    track.addEventListener('pointermove', move, { passive: true })
    track.addEventListener('pointerleave', clear)
    return () => {
      clear()
      track.removeEventListener('pointermove', move)
      track.removeEventListener('pointerleave', clear)
    }
  }, [])

  return (
    <section className="gallery" id="doors" ref={corridor} aria-labelledby="gallery-title" tabIndex={-1}>
      <div className="gallery-stage">
        <div className="gallery-scroll-guide">
          <p id="door-slide-hint">Deslize para o lado<span className="sr-only"> ou use as setas esquerda e direita.</span></p>
          <span className="gallery-progress" aria-hidden="true"><span ref={progress} /></span>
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
              const track = event.currentTarget
              wrap(track, true)
              const width = cycleWidth.current
              if (width) progress.current?.style.setProperty('--door-progress', String((track.scrollLeft % width) / width))
              if (scrollEnd.current === undefined) setPointer(undefined)
              window.clearTimeout(scrollEnd.current)
              scrollEnd.current = window.setTimeout(() => settleScroll(track), 90)
            }}
            onScrollEnd={(event) => settleScroll(event.currentTarget)}
            onWheel={stopGlide}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              stopGlide()
              const track = event.currentTarget
              const direction = event.key === 'ArrowRight' ? 1 : -1
              const bay = (event.target as HTMLElement).closest('.door-bay')
              event.preventDefault()
              if (bay) {
                const group = bay.parentElement!
                const index = Array.from(group.children).indexOf(bay)
                const next = (index + direction + doorCount) % doorCount
                const button = group.children[next].querySelector<HTMLButtonElement>('.door-button')!
                if (Math.abs(next - index) > 1) track.scrollBy({ left: -direction * cycleWidth.current, behavior: 'instant' })
                keepDoorInView(track, button)
                button.focus({ preventScroll: true })
              } else {
                const [first, second] = track.querySelectorAll<HTMLElement>('.door-bay')
                track.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft), behavior: 'instant' })
              }
            }}
            onPointerDown={(event) => {
              stopGlide()
              if (event.pointerType !== 'mouse' || event.button !== 0) return
              const track = event.currentTarget
              drag.current = {
                pointerId: event.pointerId, startX: event.clientX, startOffset: track.scrollLeft,
                lastX: event.clientX, lastTime: event.timeStamp, speed: 0,
              }
            }}
            onPointerMove={(event) => {
              const start = drag.current
              const track = event.currentTarget
              if (start?.pointerId !== event.pointerId || event.buttons !== 1) return
              const delta = start.startX - event.clientX
              if (!track.hasPointerCapture(event.pointerId)) {
                if (Math.abs(delta) < 5) return
                track.setPointerCapture(event.pointerId)
                track.setAttribute('data-dragging', '')
                setPointer(undefined)
                setFocus(undefined)
              }
              const elapsed = Math.max(1, event.timeStamp - start.lastTime)
              start.speed = (start.lastX - event.clientX) / elapsed
              start.lastX = event.clientX
              start.lastTime = event.timeStamp
              track.scrollTo({ left: start.startOffset + delta, behavior: 'instant' })
            }}
            onPointerUp={finishDrag}
            onPointerCancel={(event) => finishDrag(event, false)}
            onLostPointerCapture={(event) => finishDrag(event, false)}
            onPointerLeave={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) drag.current = undefined
            }}
          >
            {copies.map((copy) => (
              <div className="door-formation" key={copy} data-cycle={copy} data-isolated={Boolean(focused)} aria-hidden={copy !== 0}>
                {doors.map((door) => {
                  const Icon = projectIcons[door.id]
                  const selected = focused === door.id && focusedCopy === copy
                  const showPreview = (event: ReactPointerEvent<HTMLButtonElement>) => {
                    if (event.pointerType !== 'mouse' || scrollEnd.current !== undefined || drag.current || glide.current ||
                      (pointer?.door === door.id && pointer.copy === copy)) return
                    positionNote(event.currentTarget)
                    setPointer({ door: door.id, copy })
                  }
                  return (
                    <div className="door-bay" data-door-bay={door.id} data-focused={selected} data-selected={copy === 0 && activeDoor === door.id} key={door.id}>
                      <button
                        type="button"
                        className="door-button"
                        data-door={copy === 0 ? door.id : undefined}
                        tabIndex={copy === 0 ? undefined : -1}
                        data-focused={selected}
                        aria-label={`Entrar em ${door.title}`}
                        aria-describedby={selected && copy === 0 ? `hint-${door.id}` : undefined}
                        aria-disabled={Boolean(activeDoor)}
                        onFocus={(event) => {
                          if (event.currentTarget.matches(':focus-visible')) {
                            setPointer(undefined)
                            positionNote(event.currentTarget)
                            setFocus(door.id)
                          }
                        }}
                        onBlur={() => setFocus(undefined)}
                        onPointerEnter={showPreview}
                        onPointerMove={showPreview}
                        onPointerLeave={() => setPointer(undefined)}
                        onMouseDown={copy === 0 ? undefined : (event) => event.preventDefault()}
                        onClick={(event) => {
                          stopGlide()
                          const track = trackRef.current
                          if (track) {
                            const original = track.querySelector<HTMLButtonElement>(`[data-door="${door.id}"]`)
                            if (copy && original) track.scrollTo({ left: track.scrollLeft - copy * cycleWidth.current, behavior: 'instant' })
                            keepDoorInView(track, original ?? event.currentTarget)
                            roomOffset.current = track.scrollLeft
                          }
                          setPointer(undefined)
                          setFocus(undefined)
                          enter(door.id)
                        }}
                      >
                        <DoorFace index={door.index} title={door.title} />
                        <span className="door-enter" aria-hidden="true">Entrar <MoveRight size={13} /></span>
                      </button>
                      {selected && (
                        <div className="door-note" data-side={noteSide} id={copy === 0 ? `hint-${door.id}` : undefined}>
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
                      )}
                    </div>
                  )
                })}
                {lockedDoors.map((index) => <LockedDoor key={index} index={index} copy={copy !== 0} />)}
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

const DoorFace = memo(function DoorFace({ index, title, locked = false }: { index: string; title: string; locked?: boolean }) {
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
})

const LockedDoor = memo(function LockedDoor({ index, copy }: { index: string; copy: boolean }) {
  const animation = useRef<Animation | undefined>(undefined)
  const [attempted, setAttempted] = useState(false)

  return (
    <div className="door-bay" data-locked>
      <button type="button" className="door-button" data-focused="false" aria-label={`Porta ${index} trancada`}
        tabIndex={copy ? -1 : undefined}
        onMouseDown={copy ? (event) => event.preventDefault() : undefined}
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
})
