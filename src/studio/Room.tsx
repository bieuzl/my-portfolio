import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, CircuitBoard, Database, Layers3, LockKeyhole, MessageSquare, Server, ShoppingBag, Smartphone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { doors } from './content'
import type { CaseCard } from './content'
import type { DoorId } from './journey'

const icons = {
  agent: CircuitBoard, message: MessageSquare, crm: Layers3, server: Server,
  database: Database, mobile: Smartphone, city: Building2, cart: ShoppingBag,
}

gsap.registerPlugin(useGSAP, ScrollTrigger)

function Preview({ card }: { card: CaseCard }) {
  const [device, label] = [card.preview.device, card.preview.label]
  const [failed, setFailed] = useState(false)
  const image = failed ? undefined : card.preview.image
  const Icon = icons[card.icon]
  return (
    <figure className="case-visual" data-device={device} data-image={Boolean(image)}>
      <div className="device">
        {image ? (
          <img
            className="device-image"
            src={`${import.meta.env.BASE_URL}previews/${image.src}`}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
            alt={image.alt}
            onError={() => setFailed(true)}
          />
        ) : (
          <>
            <div className="device-bar" aria-hidden="true"><i /><i /><i /></div>
            <div className="device-screen">
              <div className="device-title"><Icon size={19} strokeWidth={1.5} aria-hidden="true" /><span>{label}</span></div>
              <ol>
                {card.preview.steps.map((step) => (
                  <li key={step}><span>{step}</span><ArrowRight size={13} aria-hidden="true" /></li>
                ))}
              </ol>
            </div>
          </>
        )}
      </div>
      <figcaption className="preview-caption">{image?.caption ?? 'Diagrama do fluxo documentado'}</figcaption>
    </figure>
  )
}

interface RoomProps {
  door: DoorId
  room: RefObject<HTMLDivElement | null>
  accessible: boolean
  reduced: boolean
  back: () => void
}

export function Room({ door, room, accessible, reduced, back }: RoomProps) {
  const content = doors.find((item) => item.id === door)!
  const viewport = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const wrapper = viewport.current
    if (!wrapper || reduced || !accessible) return
    const lenis = new Lenis({ wrapper, content: wrapper.firstElementChild as HTMLElement, eventsTarget: wrapper })
    const update = lenis.on('scroll', ScrollTrigger.update)
    const tick = (seconds: number) => lenis.raf(seconds * 1000)
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      update()
      lenis.destroy()
    }
  }, [accessible, reduced])

  useEffect(() => {
    if (accessible) title.current?.focus({ preventScroll: true })
  }, [accessible])

  useGSAP(() => {
    const scroller = viewport.current
    if (!scroller || reduced) return
    const deck = scroller.querySelector<HTMLElement>('.case-deck')
    if (!deck) return

    const media = gsap.matchMedia()
    media.add('(min-height: 620px) and (min-width: 701px), (min-height: 760px) and (min-width: 361px)', () => {
      const markers = Array.from(deck.querySelectorAll('[data-card-start]'))
      const cards = Array.from(deck.querySelectorAll<HTMLElement>('[data-case-card]'))
      let previousLayout = ''
      let previousFit = ''
      let animation: gsap.Context | undefined

      const updateStack = () => {
        const height = scroller.clientHeight
        const sizes = cards.map((card) => card.offsetHeight)
        const layout = [scroller.clientWidth, height, ...sizes].join(',')
        if (layout === previousLayout) return

        const styles = getComputedStyle(deck)
        const nav = Number.parseFloat(styles.getPropertyValue('--nav-height'))
        const start = Number.parseFloat(styles.getPropertyValue('--case-top'))
        const step = Number.parseFloat(styles.getPropertyValue('--case-offset'))
        const dock = Number.parseFloat(styles.getPropertyValue('--room-dock'))
        const fits = sizes.map((size, index) => size + nav + start + index * step + dock <= height)
        const fit = fits.join(',')

        if (fit !== previousFit) {
          animation?.revert()
          deck.dataset.stacked = String(fits.some(Boolean))
          cards.forEach((card, index) => { card.dataset.stackable = String(fits[index]) })
          animation = gsap.context(() => {
            cards.slice(0, -1).forEach((card, index) => {
              if (!fits[index]) return
              gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: {
                  scroller, trigger: markers[index + 1], start: 'top 86%', end: 'top 19%',
                  scrub: true,
                },
              })
                .to(card.querySelector('.case-surface'), { scale: 0.94 }, 0)
                .to(card.querySelector('.case-dim'), { opacity: 0.34 }, 0)
            })
          }, deck)
          previousFit = fit
        }

        if (previousLayout) ScrollTrigger.refresh(true)
        previousLayout = layout
      }

      updateStack()
      const observer = new ResizeObserver(updateStack)
      observer.observe(scroller)
      cards.forEach((card) => observer.observe(card))

      return () => {
        observer.disconnect()
        animation?.revert()
        delete deck.dataset.stacked
        cards.forEach((card) => { delete card.dataset.stackable })
      }
    })
    return () => media.revert()
  }, { scope: viewport, dependencies: [door, reduced], revertOnUpdate: true })

  return (
    <div ref={room} className="room" data-room={door} data-palette={door} inert={!accessible} aria-hidden={!accessible} role="region" aria-labelledby="room-title">
      <div className="room-viewport" ref={viewport} data-lenis-prevent>
        <div className="room-content">
          <header className="room-intro">
            <h1 id="room-title" ref={title} tabIndex={-1}>{content.title}</h1>
            <p className="room-subtitle">{content.subtitle}</p>
            <ul className="room-meta" aria-label="Atuação e período">
              <li>{content.role}</li>
              <li>{content.collaboration}</li>
              <li>{content.period}</li>
            </ul>
            <p>{content.description}</p>
            {content.links && (
              <ul className="room-links" aria-label="Links do projeto">
                {content.links.map(({ label, href }) => (
                  <li key={href}>
                    <a href={href} target="_blank" rel="noreferrer">
                      {label} <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {content.privateRepo && (
              <span className="room-private">
                <LockKeyhole size={14} aria-hidden="true" /> Repositório privado · disponível para demonstração técnica
              </span>
            )}
          </header>
          <div className="case-deck">
            {content.cards.map((card, index) => (
              <div className="case-slot" key={card.id} style={{ '--card-index': index } as CSSProperties}>
                <div className="case-start" data-card-start aria-hidden="true" />
                <article className="case-card" data-case-card={card.id}>
                  <div className="case-surface" data-reverse={index % 2 === 1}>
                    <div className="case-copy">
                      <h2>{card.title}</h2>
                      <p className="case-subtitle">{card.subtitle}</p>
                      <p className="case-description">{card.description}</p>
                      <dl className="case-details">
                        {card.details.map(({ title, description }) => (
                          <div key={title}>
                            <dt>{title}</dt>
                            <dd>{description}</dd>
                          </div>
                        ))}
                      </dl>
                      <ul className="case-stack" aria-label="Tecnologias">
                        {card.stack.map((technology) => <li key={technology}>{technology}</li>)}
                      </ul>
                    </div>
                    <Preview card={card} />
                    <div className="case-dim" aria-hidden="true" />
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
      <button className="back-button" type="button" onClick={back}><ArrowLeft size={17} aria-hidden="true" /> Back to the doors</button>
    </div>
  )
}
