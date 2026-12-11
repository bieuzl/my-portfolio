import { ArrowDown, Building2, Layers3, MoveRight, ShoppingBag, WalletCards } from 'lucide-react'
import { useState } from 'react'
import type { RefObject } from 'react'
import { doors } from './content'
import type { DoorId } from './journey'
import './projects.css'

const projectIcons = { ayllu: Building2, ayni: Layers3, financer: WalletCards, sabor: ShoppingBag }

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

  return (
    <section className="gallery" id="doors" ref={corridor} aria-labelledby="gallery-title" tabIndex={-1}>
      <div className="gallery-stage">
        <div className="door-camera" ref={camera}>
          <div className="gallery-floor" aria-hidden="true" />
          <div className="gallery-heading">
            <h2 id="gallery-title">Magic happens<br className="gallery-heading-break" /> behind the doors</h2>
          </div>
          <div className="door-formation" data-isolated={Boolean(focused)}>
            {doors.map((door, index) => {
              const Icon = projectIcons[door.id]
              const selected = focused === door.id
              return (
                <div className="door-bay" data-palette={door.id} data-focused={selected} data-selected={activeDoor === door.id} key={door.id}>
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
                            <span className="door-plaque">{door.title}</span>
                            <span className="door-hardware">
                              <span className="door-lever" />
                              <span className="door-keyhole" />
                            </span>
                          </span>
                        </span>
                      </span>
                    </span>
                    <span className="door-enter" aria-hidden="true">Click to enter <MoveRight size={13} /></span>
                  </button>
                  <div className="door-note" data-side={index < 2 ? 'right' : 'left'} aria-hidden={!selected} id={`hint-${door.id}`}>
                    <Icon className="door-note-icon" size={28} strokeWidth={1.45} aria-hidden="true" />
                    <h3>{door.title}</h3>
                    <p>{door.subtitle}</p>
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
          Trajetória profissional <ArrowDown size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
