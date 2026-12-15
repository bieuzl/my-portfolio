import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { ArrowRight } from 'lucide-react'
import { PortraitParticles } from './PortraitParticles'
import { portraitExitProgress } from './portrait-engine'
import './hero.css'

gsap.registerPlugin(useGSAP, Flip)

interface HeroProps {
  ready: boolean
  reduced: boolean
  reveal: () => void
  openDoors: () => void
}

const name = Array.from('GABRIEL')
const title = Array.from('PORTFOLIO')
const stemIndex = name.indexOf('I')
const ghostOffsets = [0.026, 0.053, 0.081]

interface Point {
  x: number
  y: number
}

function measureCap(font: CSSStyleDeclaration, lineHeight: number) {
  const fontSize = parseFloat(font.fontSize)
  const canvas = document.createElement('canvas').getContext('2d')
  if (!canvas) return { top: fontSize * 0.1, height: fontSize * 0.72 }

  canvas.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`
  const metrics = canvas.measureText('I')
  const baseline = (lineHeight + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
  return { top: baseline - metrics.actualBoundingBoxAscent, height: metrics.actualBoundingBoxAscent }
}

function launchLetter(
  timeline: gsap.core.Timeline,
  glyph: HTMLElement,
  tip: Point,
  landing: Point,
  slot: Point,
  { at, duration, arc, spin }: { at: number; duration: number; arc: number; spin: number },
) {
  const flight = { progress: 0 }
  const tilt = spin > 0 ? 10 : -10
  const paint = gsap.quickSetter(glyph, 'css')
  timeline.set(glyph, {
    autoAlpha: 1,
    x: tip.x - slot.x,
    y: tip.y - slot.y,
    scale: 0.16,
    rotation: tilt,
  }, at)
  timeline.to(flight, {
    progress: 1,
    duration,
    ease: 'none',
    onUpdate: () => {
      const t = flight.progress
      paint({
        x: tip.x + (landing.x - tip.x) * t - slot.x,
        y: (landing.y - tip.y) * t + tip.y - slot.y - arc * 4 * t * (1 - t),
        scale: 0.16 + 0.84 * (1 - (1 - t) ** 2),
        rotation: tilt * (1 - t) + spin * Math.sin(Math.PI * t),
      })
    },
  }, at)
  timeline.to(glyph, { y: 0, duration: 0.27, ease: 'elastic.out(1, 0.32)' }, at + duration)
}

export function Hero({ ready, reduced, reveal, openDoors }: HeroProps) {
  const hero = useRef<HTMLElement>(null)

  useGSAP((_, contextSafe) => {
    if (ready || !contextSafe) return
    if (reduced) {
      reveal()
      return
    }

    const section = hero.current
    const copy = section?.querySelector<HTMLElement>('.hero-copy')
    const word = section?.querySelector<HTMLElement>('.hero-portfolio')
    const dot = section?.querySelector<HTMLElement>('.hero-drop')
    if (!section || !copy || !word || !dot) return

    const slots = Array.from(word.querySelectorAll<HTMLElement>('.hero-slot'))
    const glyphs = slots.map(slot => slot.firstElementChild as HTMLElement)
    const nameGlyphs = glyphs.slice(0, name.length)
    const stem = glyphs[stemIndex]
    const ghosts = gsap.utils.toArray<HTMLElement>('.hero-ghost', section)
    const width = window.innerWidth
    let disposed = false

    const play = contextSafe(() => {
      if (disposed) return

      const bounds = word.getBoundingClientRect()
      const font = getComputedStyle(word)
      const fontSize = parseFloat(font.fontSize)
      const cap = measureCap(font, bounds.height)
      const capCenter = cap.top + cap.height / 2
      const tracking = parseFloat(getComputedStyle(slots[0]).marginRight)
      const slotBounds = slots.map(slot => slot.getBoundingClientRect())
      const titleWidths = slotBounds.map(rect => rect.width)
      const centers = slotBounds.map(({ left, width, top }) => ({ x: left + width / 2, y: top + capCenter }))
      const pivotBounds = dot.getBoundingClientRect()
      const pivot = { x: pivotBounds.left + pivotBounds.width / 2, y: pivotBounds.top + pivotBounds.height / 2 }
      const armLength = pivot.y - (bounds.top + cap.top)

      gsap.set(slots, { width: index => titleWidths[index] })
      nameGlyphs.forEach((glyph, index) => { glyph.textContent = name[index] })
      const nameWidths = nameGlyphs.map(glyph => glyph.getBoundingClientRect().width)
      const nameWidth = nameWidths.reduce((width, advance) => width + advance, 0) + tracking * (name.length - 1)
      let left = pivot.x - nameWidth / 2
      const landings = nameWidths.map((advance, index) => {
        const point = { x: left + advance / 2, y: centers[index].y }
        left += advance + tracking
        return point
      })
      const stemShift = pivot.x - centers[stemIndex].x
      gsap.set(glyphs, { autoAlpha: 0, transformOrigin: `center ${capCenter}px` })
      gsap.set(word, { opacity: 1 })
      gsap.set(stem, { x: stemShift, scaleY: 0.05, transformOrigin: `center ${pivot.y - bounds.top}px` })

      const fallDistance = pivot.y - section.getBoundingClientRect().top + pivotBounds.height
      gsap.set([dot, ...ghosts], { y: -fallDistance })

      const timeline = gsap.timeline({ defaults: { ease: 'power2.out' } })
      const fall = 0.52
      const leftSwing = { at: 1.22, duration: 0.32, from: -47, to: -4, ease: 'power2.out' }
      const rightSwing = { at: 1.54, duration: 0.31, from: -4, to: 45, ease: 'power2.inOut' }

      timeline
        .to(dot, { autoAlpha: 1, duration: 0.14 }, 0)
        .to(dot, { y: 0, scaleX: 0.84, scaleY: 1.22, duration: fall, ease: 'power2.in' }, 0)
        .to(dot, { scaleX: 1.45, scaleY: 0.65, duration: 0.07 }, fall)
        .fromTo('.hero-spot', { scale: 0.48 }, { opacity: 1, scale: 0.88, duration: 0.13 }, fall)
        .to('.hero-spot', { opacity: 0.19, scale: 1.42, duration: 0.68 }, fall + 0.13)
        .to(dot, { y: -fontSize * 0.09, scaleX: 0.96, scaleY: 1.04, duration: 0.12 }, fall + 0.07)
        .to(dot, { y: 0, scale: 1, duration: 0.15, ease: 'power2.in' }, fall + 0.19)
        .to(stem, { autoAlpha: 1, scaleY: 1, duration: 0.27, ease: 'back.out(1.35)' }, 0.85)
        .to(stem, { rotation: leftSwing.from, duration: 0.24, ease: 'power2.inOut' }, leftSwing.at - 0.24)
        .to(stem, { rotation: leftSwing.to, duration: leftSwing.duration, ease: leftSwing.ease }, leftSwing.at)
        .to(stem, { rotation: rightSwing.to, duration: rightSwing.duration, ease: rightSwing.ease }, rightSwing.at)
        .to(dot, { autoAlpha: 0, scale: 0.45, duration: 0.18 }, 1.92)
        .to('.hero-spot', { opacity: 0, duration: 0.48 }, 1.78)
        .to(stem, {
          x: landings[stemIndex].x - centers[stemIndex].x,
          rotation: 0, duration: 0.39, ease: 'back.out(1.55)',
        }, 1.91)
        .set(stem, { transformOrigin: `center ${capCenter}px` }, 2.31)

      ghosts.forEach((ghost, index) => {
        const lag = ghostOffsets[index]
        timeline
          .to(ghost, { autoAlpha: 0.26 - index * 0.06, duration: 0.16 }, lag)
          .to(ghost, { y: 0, scaleY: 1.5, duration: fall, ease: 'power2.in' }, lag)
          .to(ghost, { autoAlpha: 0, duration: 0.13 }, fall - 0.03)
      })

      const releases = [
        { index: 0, swing: leftSwing, delay: 0.008, duration: 0.49, arc: 0.48, spin: -39 },
        { index: 1, swing: leftSwing, delay: 0.051, duration: 0.44, arc: 0.38, spin: 30 },
        { index: 2, swing: leftSwing, delay: 0.105, duration: 0.41, arc: 0.31, spin: -23 },
        { index: 3, swing: leftSwing, delay: 0.167, duration: 0.36, arc: 0.24, spin: 21 },
        { index: 5, swing: rightSwing, delay: 0.21, duration: 0.43, arc: 0.36, spin: 31 },
        { index: 6, swing: rightSwing, delay: 0.273, duration: 0.48, arc: 0.43, spin: -38 },
      ]

      for (const { index, swing, delay, duration, arc, spin } of releases) {
        const angle = gsap.utils.interpolate(swing.from, swing.to, gsap.parseEase(swing.ease)(delay / swing.duration)) * Math.PI / 180
        const tip = { x: pivot.x + armLength * Math.sin(angle), y: pivot.y - armLength * Math.cos(angle) }
        const landing = { ...landings[index], y: landings[index].y + fontSize * 0.045 }
        launchLetter(timeline, glyphs[index], tip, landing, centers[index], {
          at: swing.at + delay, duration, arc: arc * fontSize, spin,
        })
      }

      const morph = 2.78
      nameGlyphs.forEach((glyph, index) => {
        if (name[index] === title[index]) return
        const start = morph + index * 0.079
        timeline
          .to(glyph, { scaleY: 0.34, duration: 0.08, ease: 'power2.in' }, start)
          .call(() => { glyph.textContent = title[index] }, undefined, start + 0.08)
          .set(glyph, { scaleX: nameWidths[index] / titleWidths[index] }, start + 0.08)
          .to(glyph, { scaleY: 1, duration: 0.14, ease: 'power3.out' }, start + 0.08)
      })

      const expand = 3.43
      timeline
        .to(nameGlyphs, { x: 0, scaleX: 1, duration: 0.4, ease: 'power3.inOut' }, expand)
        .fromTo(glyphs[7], { scaleX: 0.15, transformOrigin: 'left center' }, {
          autoAlpha: 1, scaleX: 1, duration: 0.22,
        }, expand + 0.16)
        .fromTo(glyphs[8], { scaleX: 0.15, transformOrigin: 'left center' }, {
          autoAlpha: 1, scaleX: 1, duration: 0.24,
        }, expand + 0.24)
        .call(contextSafe(() => {
          const centered = Flip.getState(copy)
          copy.dataset.shifted = 'true'
          Flip.from(centered, { duration: 0.49, ease: 'power3.inOut', onComplete: reveal })
        }))
    })

    const handleResize = () => {
      if (window.innerWidth !== width) reveal()
    }
    window.addEventListener('resize', handleResize)
    void document.fonts.ready.then(play)

    return () => {
      disposed = true
      window.removeEventListener('resize', handleResize)
      glyphs.forEach((glyph, index) => { glyph.textContent = title[index] })
      delete copy.dataset.shifted
    }
  }, { scope: hero, dependencies: [ready, reduced, reveal], revertOnUpdate: true })

  const settled = ready || reduced

  // Recuo em profundidade ligado à rolagem: o Hero se afasta enquanto as portas chegam.
  useGSAP(() => {
    if (!settled || reduced) return
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { id: 'hero-recede', trigger: hero.current, start: 'top top', end: 'bottom top', scrub: true },
    })
      .to('.hero-type', { scale: 0.84, yPercent: -16, opacity: 0, transformOrigin: '50% 0%', duration: 1 }, 0)
      .to('.portrait-canvas', {
        opacity: 0, z: 0, force3D: true, duration: portraitExitProgress, ease: 'power1.in',
      }, 0)
      .to('.hero-scroll', { opacity: 0, duration: 0.25 }, 0)
  }, { scope: hero, dependencies: [settled, reduced], revertOnUpdate: true })

  return (
    <section id="home" ref={hero} className="portfolio-hero" data-ready={settled} aria-labelledby="hero-title" tabIndex={-1}>
      <PortraitParticles visible={settled} reduced={reduced} />

      {!settled && (
        <div className="hero-impact" aria-hidden="true">
          <div className="hero-spot" />
          {ghostOffsets.map(offset => <span className="hero-ghost" key={offset} />)}
          <span className="hero-drop" />
        </div>
      )}

      <div className="hero-type">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-portfolio" aria-label="Portfólio">
            {title.map((letter, index) => (
              <span className="hero-slot" key={index} aria-hidden="true"><span className="hero-glyph">{letter}</span></span>
            ))}
          </h1>
          {settled && <p className="hero-role">Inteligência Artificial · Engenharia de Agentes · Software</p>}
        </div>
      </div>

      {settled ? (
        <button className="hero-scroll" type="button" onClick={openDoors} aria-label="Role para explorar os projetos">
          <span className="hero-scroll-label">Role para explorar</span>
          <span className="hero-scroll-line" aria-hidden="true"><i /></span>
        </button>
      ) : (
        <button className="hero-skip" type="button" onClick={reveal}>
          <span>Pular introdução</span>
          <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
        </button>
      )}
    </section>
  )
}
