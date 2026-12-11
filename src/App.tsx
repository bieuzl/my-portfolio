import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Gallery } from './studio/Gallery'
import { Hero } from './studio/Hero'
import { Navigation } from './studio/Navigation'
import { Room } from './studio/Room'
import { Contact, Education, Experience, Stack } from './studio/Sections'
import { initialJourney, journeyReducer } from './studio/journey'
import type { DoorId } from './studio/journey'
import { getStudioDestination, useStudioScroll } from './studio/scroll'
import type { Destination } from './studio/scroll'
import { useReducedMotion } from './studio/useReducedMotion'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export default function App() {
  const reduced = useReducedMotion()
  const [initialDestination] = useState(() => getStudioDestination(window.location.hash))
  const [journey, dispatch] = useReducer(journeyReducer, reduced || initialDestination ? { phase: 'hero' } : initialJourney)
  const { phase } = journey
  const selectedDoor = 'door' in journey ? journey.door : undefined
  const page = useRef<HTMLDivElement>(null)
  const corridor = useRef<HTMLElement>(null)
  const camera = useRef<HTMLDivElement>(null)
  const room = useRef<HTMLDivElement>(null)
  const energy = useRef(0)
  const afterExit = useRef<Destination | undefined>(undefined)
  const fromRoom = useRef<DoorId | undefined>(undefined)
  const inRoom = phase === 'room'
  const transitioning = phase === 'entering' || phase === 'leaving'
  const locked = phase === 'intro' || inRoom || transitioning
  const scroll = useStudioScroll(reduced, locked)

  const scrollTo = useCallback((id: Destination, immediate = false) => {
    const target = document.getElementById(id)
    if (target) scroll(target, immediate)
  }, [scroll])

  const reveal = useCallback(() => dispatch({ type: 'reveal' }), [])
  const go = useCallback((target: Destination) => {
    if (transitioning || phase === 'intro') return
    if (window.location.hash !== `#${target}`) {
      window.history.replaceState(window.history.state, '', `#${target}`)
    }
    if (inRoom) {
      afterExit.current = target === 'doors' ? undefined : target
      dispatch({ type: 'leave' })
    } else {
      scrollTo(target)
    }
  }, [inRoom, phase, transitioning, scrollTo])

  const openDoors = useCallback(() => go('doors'), [go])
  const advance = useCallback(() => go('experience'), [go])
  const back = useCallback(() => dispatch({ type: 'leave' }), [])
  const enter = useCallback((door: DoorId) => {
    if (locked) return
    const button = corridor.current?.querySelector(`[data-door="${door}"]`)
    const bounds = button?.getBoundingClientRect()
    if (!bounds || bounds.top < 0 || bounds.bottom > window.innerHeight) scrollTo('doors', true)
    dispatch({ type: 'enter', door })
  }, [locked, scrollTo])

  useLayoutEffect(() => {
    document.body.toggleAttribute('data-studio-locked', locked)
    return () => document.body.removeAttribute('data-studio-locked')
  }, [locked])

  useEffect(() => {
    if (!inRoom) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) back()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [back, inRoom])

  useLayoutEffect(() => {
    if (phase === 'room') ScrollTrigger.refresh()
    if (phase !== 'corridor' || !fromRoom.current) return
    ScrollTrigger.refresh()
    const target = afterExit.current
    if (target) {
      scrollTo(target)
      document.getElementById(target)?.focus({ preventScroll: true })
    } else {
      corridor.current?.querySelector<HTMLElement>(`[data-door="${fromRoom.current}"]`)?.focus({ preventScroll: true })
    }
    afterExit.current = undefined
    fromRoom.current = undefined
  }, [phase, scrollTo])

  useEffect(() => {
    if (!initialDestination) return
    // Wait for the desktop pin spacer to participate in the initial layout.
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh()
      scrollTo(initialDestination, true)
    })
    return () => cancelAnimationFrame(frame)
  }, [initialDestination, scrollTo])

  useGSAP(() => {
    const hero = document.getElementById('home')
    const gallery = corridor.current
    if (!hero || !gallery) return
    ScrollTrigger.create({
      trigger: gallery, start: 'top 55%',
      onEnter: () => dispatch({ type: 'show-corridor' }),
      onLeaveBack: () => dispatch({ type: 'show-hero' }),
    })
    ScrollTrigger.create({
      trigger: hero, start: 'top top', end: 'bottom top',
      onUpdate: ({ progress }) => {
        energy.current = Math.min(progress * 1.6, 1)
      },
    })
  }, { scope: page })

  useGSAP(() => {
    const lens = camera.current
    const interior = room.current
    if (!selectedDoor || !lens || !interior || !transitioning) return
    const button = lens.querySelector<HTMLElement>(`[data-door="${selectedDoor}"]`)
    const aperture = button?.querySelector<HTMLElement>('.door-reveal')
    const leaf = button?.querySelector<HTMLElement>('.door-leaf')
    const lever = button?.querySelector<HTMLElement>('.door-lever')
    const galleryControls = corridor.current?.querySelectorAll('.gallery-contact')
    if (!aperture || !leaf || !lever) return

    const finish = () => {
      if (phase === 'entering') dispatch({ type: 'entered' })
      if (phase === 'leaving') {
        fromRoom.current = selectedDoor
        dispatch({ type: 'left' })
      }
    }

    if (reduced) {
      finish()
      return
    }

    const opening = aperture.getBoundingClientRect()
    const frame = lens.getBoundingClientRect()
    const centerX = opening.left + opening.width * 0.53
    const centerY = opening.top + opening.height * 0.59
    const scale = 1.24 * Math.max(window.innerWidth / opening.width, window.innerHeight / (opening.height * 0.63))
    gsap.set(lens, { transformOrigin: `${centerX - frame.left}px ${centerY - frame.top}px` })
    const timeline = gsap.timeline({ paused: true })
      .fromTo(lever, { rotation: 0 }, { rotation: 18, duration: 0.14, ease: 'power2.out' }, 0)
      .to(lever, { rotation: 0, duration: 0.24, ease: 'power2.out' }, 0.19)
      .fromTo(leaf, { rotationY: 0 }, { rotationY: 79, duration: 0.62, ease: 'power2.inOut' }, 0.11)
      .fromTo(lens, { x: 0, y: 0, scale: 1 }, {
        x: window.innerWidth / 2 - centerX,
        y: window.innerHeight / 2 - centerY,
        scale, duration: 0.76, ease: 'power3.inOut',
      }, 0.52)
      .fromTo(interior, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.29, ease: 'power1.inOut' }, 1.08)

    if (galleryControls?.length) timeline.fromTo(galleryControls, { opacity: 1 }, { opacity: 0, duration: 0.29 }, 0.74)

    if (phase === 'entering') timeline.eventCallback('onComplete', finish).play()
    else timeline.progress(1).eventCallback('onReverseComplete', finish).reverse()
  }, { scope: page, dependencies: [phase, selectedDoor, transitioning, reduced], revertOnUpdate: true })

  return (
    <div ref={page} className="portfolio" data-journal-phase={phase}>
      {phase !== 'intro' && <Navigation projectOpen={Boolean(selectedDoor)} transitioning={transitioning} go={go} />}
      <div className="public-stage" inert={Boolean(selectedDoor)} aria-hidden={Boolean(selectedDoor)}>
        <main>
          <Hero ready={phase !== 'intro'} reduced={reduced} energy={energy} reveal={reveal} openDoors={openDoors} />
          <div inert={phase === 'intro'}>
            <Gallery
              corridor={corridor} camera={camera}
              activeDoor={selectedDoor} enter={enter} advance={advance}
            />
            <Experience />
            <Education />
            <Stack />
            <Contact />
          </div>
        </main>
      </div>
      {selectedDoor && (
        <Room
          key={selectedDoor} door={selectedDoor} accessible={inRoom} room={room} reduced={reduced}
          back={back}
        />
      )}
    </div>
  )
}
