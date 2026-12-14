import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowLeft, ArrowUpRight, LockKeyhole } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { doors, projectCount } from './content'
import type { Chapter, Door } from './content'
import type { DoorId } from './journey'
import { Spotlight } from './motion'
import { RoomVisual } from './RoomVisuals'
import { useSpotlight } from './useSpotlight'
import './room.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

interface RoomProps {
  door?: DoorId
  room: RefObject<HTMLDivElement | null>
  accessible: boolean
  leaving: boolean
  reduced: boolean
  back: () => void
}

export function Room({ door, room, accessible, leaving, reduced, back }: RoomProps) {
  const content = doors.find((item) => item.id === door)
  const viewport = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = 0
  }, [door])

  useLayoutEffect(() => {
    if (!accessible || !viewport.current) return
    viewport.current.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [accessible])

  return (
    <div ref={room} className="room" data-room={door} inert={!accessible} aria-hidden={!accessible} role="region"
      aria-labelledby={content ? 'room-title' : undefined}
    >
      {content && (
        <div className="room-bar">
          <div className="room-bar-inner">
            <button className="room-back" type="button" onClick={back}>
              <ArrowLeft size={16} aria-hidden="true" /> Voltar às portas
            </button>
            <p className="room-count" aria-label={`Projeto ${Number(content.index)} de ${doors.length}`}>
              <b>{content.index}</b> / {projectCount}
            </p>
            {content.link ? (
              <a className="room-link" href={content.link.href} target="_blank" rel="noreferrer">
                {content.link.label} <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            ) : (
              <span className="room-private"><LockKeyhole size={13} aria-hidden="true" /> Repositório privado · Demonstração técnica</span>
            )}
          </div>
        </div>
      )}
      {/* O ScrollTrigger mantém um cache do scroller. A mesma instância atende a todas as salas. */}
      <div className="room-viewport" ref={viewport} data-lenis-prevent>
        {content && (
          <div className="room-content" key={content.id}>
            <header className="room-hero room-width">
              <p className="eyebrow">Estudo de caso</p>
              <h1 ref={title} id="room-title" className="room-title" tabIndex={-1}>{content.title}</h1>
              <p className="room-positioning">{content.subtitle}</p>
              <div className="room-hero-grid">
                <p className="room-summary">{content.summary}</p>
                <dl className="room-meta">
                  <div><dt>Papel</dt><dd>{content.role}</dd></div>
                  <div><dt>Período</dt><dd>{content.period}</dd></div>
                  <div><dt>Equipe</dt><dd>{content.team}</dd></div>
                  <div><dt>Status</dt><dd>{content.stage}</dd></div>
                  <div className="room-meta-stack"><dt>Tecnologias principais</dt><dd>{content.mainStack.join(' · ')}</dd></div>
                </dl>
              </div>
            </header>
            <ChapterStack door={content} viewport={viewport} animate={(accessible || leaving) && !reduced} />
            <footer className="room-end room-width">
              <button className="room-back room-back-large" type="button" onClick={back}>
                <ArrowLeft size={18} aria-hidden="true" /> Voltar às portas
              </button>
            </footer>
          </div>
        )}
      </div>
    </div>
  )
}

function ChapterStack({ door, viewport, animate }: { door: Door; viewport: RefObject<HTMLDivElement | null>; animate: boolean }) {
  const stack = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const scroller = viewport.current
    const track = stack.current
    if (!scroller || !track || !animate) return

    const cards = [...track.querySelectorAll<HTMLElement>('.case-chapter')]
    const surfaces = [...track.querySelectorAll<HTMLElement>('.case-surface')]
    const markers = [...track.querySelectorAll<HTMLElement>('.case-marker')]
    const updateSizes = () => {
      track.style.setProperty('--case-viewport-height', `${scroller.clientHeight}px`)
      cards.forEach((card, index) => {
        card.style.setProperty('--case-height', `${surfaces[index].offsetHeight}px`)
      })
    }

    updateSizes()
    // Os marcadores mantêm as posições naturais das cartas durante o refresh.
    const tweens = surfaces.slice(0, -1).map((surface, index) => gsap.to(surface, {
      keyframes: [
        { scale: 0.96, y: -4, opacity: 0.90, duration: 0.4 },
        { scale: 0.92, y: -10, opacity: 0.72, duration: 0.6 },
      ],
      ease: 'none',
      scrollTrigger: {
        id: `case-${door.id}-${index + 1}`,
        trigger: markers[index + 1],
        scroller,
        start: 'top 88%',
        end: 'top 18%',
        scrub: 0.28,
      },
    }))

    const observer = new ResizeObserver(() => {
      updateSizes()
      for (const tween of tweens) tween.scrollTrigger?.refresh()
    })
    observer.observe(scroller)
    for (const surface of surfaces) observer.observe(surface)
    return () => observer.disconnect()
  }, { scope: stack, dependencies: [animate, door.id, viewport], revertOnUpdate: true })

  return (
    <div ref={stack} className="case-chapters room-width" data-case-motion={animate}>
      {door.chapters.map((chapter, index) => (
        <ChapterCard key={chapter.id} chapter={chapter} door={door} index={index} />
      ))}
    </div>
  )
}

function ChapterCard({ chapter, door, index }: { chapter: Chapter; door: Door; index: number }) {
  const spotlight = useSpotlight<HTMLDivElement>()
  const id = `chapter-${chapter.id}`
  return (
    <>
      <span className="case-marker" aria-hidden="true" />
      <section className="case-chapter" style={{ '--case-order': index } as CSSProperties} aria-labelledby={id}>
        <div ref={spotlight} className="case-surface spotlight-host">
          <Spotlight />
          <div className="case-copy">
            <p className="case-kicker"><span>{String(index + 1).padStart(2, '0')} / 04</span>{chapter.label}</p>
            <h2 id={id}>{chapter.title}</h2>
            <p className="case-lead">{chapter.lead}</p>
            <div className="case-notes">
              <ul className="case-items">
                {chapter.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
              {chapter.source && (
                <a className="case-source" href={chapter.source.href} target="_blank" rel="noreferrer">
                  <span>{chapter.source.label}</span><ArrowUpRight size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
          <div className="case-visual"><RoomVisual door={door} visual={chapter.visual} /></div>
        </div>
      </section>
    </>
  )
}
