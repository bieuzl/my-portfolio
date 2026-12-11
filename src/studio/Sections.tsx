import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUpRight, Check, Copy, MapPin, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { education, experience, profile, stack } from './profile'
import { useReducedMotion } from './useReducedMotion'
import './sections.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const stepNumber = (index: number) => String(index + 1).padStart(2, '0')
const desktopRail = '(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)'
const desktopStack = '(min-width: 768px)'

export function Experience() {
  const section = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const pinned = panel.current
    const frame = viewport.current
    const track = rail.current
    const fill = progress.current
    if (!pinned || !frame || !track || !fill) return

    const media = gsap.matchMedia()
    media.add(desktopRail, () => {
      pinned.dataset.pinned = 'true'
      const slides = Array.from(track.querySelectorAll<HTMLElement>('.experience-slide'))
      const cards = Array.from(track.querySelectorAll('.experience-card'))
      const distance = (index: number) => slides[index].offsetLeft - slides[0].offsetLeft
      const hold = 0.32
      const move = 1
      gsap.set(cards, { scale: 0.975, opacity: 0.82 })
      const timeline = gsap.timeline({
        scrollTrigger: {
          id: 'experience-pin',
          trigger: pinned,
          start: 'top top',
          end: () => '+=' + Math.round(distance(slides.length - 1) * 1.06),
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      })

      cards.forEach((card, index) => {
        const start = hold + index * (move + hold)
        timeline.to(track, { x: () => -distance(index + 1), duration: move, ease: 'sine.inOut' }, start)
        timeline.to(card, { scale: 1, opacity: 1, duration: move, ease: 'sine.inOut' }, start)
        if (index > 0) timeline.to(cards[index - 1], { scale: 0.975, opacity: 0.82, duration: move }, start)
      })
      timeline.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: cards.length * (move + hold) + hold, ease: 'none' }, 0)

      return () => { delete pinned.dataset.pinned }
    })
    return () => media.revert()
  }, { scope: section })

  return (
    <section id="experience" className="studio-section experience-section" ref={section} aria-labelledby="experience-title" tabIndex={-1}>
      <div className="experience-panel" ref={panel}>
        <div className="section-width experience-layout">
          <div className="experience-viewport" ref={viewport}>
            <div className="experience-rail" ref={rail}>
              <header className="experience-slide experience-heading">
                <p className="section-index">01 · Trajetória</p>
                <h2 id="experience-title" className="section-title">Trajetória profissional</h2>
                <p className="section-description">Da operação ao atendimento e às vendas.</p>
              </header>
              {experience.map((entry, index) => (
                <figure className="experience-slide experience-case" key={entry.id}>
                  <article className="experience-card" data-experience={entry.id} aria-labelledby={'role-' + entry.id}>
                    <div className="experience-card-meta"><p>{entry.period}</p></div>
                    <h3 id={'role-' + entry.id}>{entry.company}</h3>
                    <p className="experience-role">{entry.role}</p>
                    {'note' in entry && <p className="experience-note">{entry.note}</p>}
                    <ul className="experience-deliveries">
                      {entry.deliveries.map((delivery) => <li key={delivery}>{delivery}</li>)}
                    </ul>
                    <ul className="experience-highlights" aria-label="Destaques">
                      {entry.highlights.map(({ value, label }) => (
                        <li key={value}><strong>{value}</strong><span>{label}</span></li>
                      ))}
                    </ul>
                  </article>
                  <figcaption className="experience-caption"><span>{stepNumber(index)}</span>{entry.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div className="experience-progress" aria-hidden="true">
            <div className="experience-progress-fill" ref={progress} />
          </div>
        </div>
      </div>
    </section>
  )
}

export function Education() {
  const section = useRef<HTMLElement>(null)

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const entries = gsap.utils.toArray<HTMLElement>('.education-entry', section.current)
      entries.forEach((entry) => {
        gsap.timeline({
          scrollTrigger: { trigger: entry, start: 'top 92%', end: 'top 52%', scrub: 0.45 },
        })
          .fromTo(entry, { x: 10, opacity: 0.72 }, { x: 0, opacity: 1, ease: 'none' }, 0)
          .fromTo(entry.querySelector('.education-label'), { color: '#9aa9c0' }, {
            color: () => getComputedStyle(entry).getPropertyValue('--education-accent').trim(), ease: 'none',
          }, 0)
      })
    })
    return () => media.revert()
  }, { scope: section })

  return (
    <section ref={section} id="education" className="studio-section education-section" aria-labelledby="education-title" tabIndex={-1}>
      <div className="section-width">
        <p className="section-index">02 · Formação</p>
        <h2 id="education-title" className="section-title">Formação acadêmica</h2>
        <div className="education-layout">
          <div className="education-profile">
            <h3>Análise e Desenvolvimento de Sistemas</h3>
            <p className="education-current">Faculdade Impacta</p>
            <p className="section-description">{profile.objective}</p>
            <dl className="education-details">
              <div><dt>Disponibilidade</dt><dd>{profile.availability}</dd></div>
              <div><dt>Idiomas</dt><dd>{profile.languages}</dd></div>
            </dl>
          </div>
          <div className="education-list">
            {education.map((entry) => (
              <article className="education-entry" key={entry.title}>
                <p className="education-label">{entry.label}</p>
                <div>
                  <h3>{entry.title}</h3>
                  {'period' in entry && <p className="education-period">{entry.period}</p>}
                  <p className="section-description">{entry.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function Stack() {
  const section = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const active = stack[activeIndex]

  useGSAP(() => {
    if (reduced) return
    const tags = section.current?.querySelectorAll('[data-expanded="true"] .stack-tags li')
    if (!tags?.length) return
    gsap.fromTo(tags, { opacity: 0, x: 7 }, {
      opacity: 1, x: 0, delay: 0.13, duration: 0.22, stagger: { amount: 0.17 }, ease: 'power2.out',
    })
  }, { scope: section, dependencies: [activeIndex, reduced], revertOnUpdate: true })

  return (
    <section ref={section} id="stack" className="studio-section stack-section" aria-labelledby="stack-title" tabIndex={-1}>
      <div className="section-width">
        <p className="section-index">03 · Competências</p>
        <header className="stack-heading">
          <h2 id="stack-title" className="section-title">Stack e competências técnicas</h2>
          <p id="stack-instruction" className="section-description">Passe o mouse ou toque para expandir cada pilar.</p>
        </header>
        <div className="stack-stage">
          <div className="stack-editorial">
            <div className="stack-active" aria-hidden="true">
              <span className="stack-active-index">{stepNumber(activeIndex)}</span>
              <p className="stack-active-title">{active.title}</p>
              <p className="section-description">{active.description}</p>
            </div>
            <p className="stack-method">Desenvolvimento assistido por IA com fundamentos de lógica de programação, Java, HTML e bancos relacionais.</p>
          </div>
          <div className="stack-blades" aria-describedby="stack-instruction">
            {stack.map(({ id, title, description, tools }, index) => {
              const expanded = activeIndex === index
              return (
                <article className="stack-blade" data-stack={id} data-expanded={expanded} key={id}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse' && window.matchMedia(desktopStack).matches) setActiveIndex(index)
                  }}
                >
                  <h3 className="stack-blade-heading">
                    <button
                      id={'blade-' + id}
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={'pillar-' + id}
                      onFocus={(event) => {
                        if (event.currentTarget.matches(':focus-visible') && window.matchMedia(desktopStack).matches) setActiveIndex(index)
                      }}
                      onClick={() => setActiveIndex(index)}
                    >
                      <span className="stack-blade-number" aria-hidden="true">{stepNumber(index)}</span>
                      <span className="stack-blade-title">{title}</span>
                      <Plus className="stack-blade-icon" size={17} aria-hidden="true" />
                    </button>
                  </h3>
                  <div className="stack-blade-panel" id={'pillar-' + id} aria-labelledby={'blade-' + id} role="region" hidden={!expanded}>
                    <p className="section-description stack-blade-summary">{description}</p>
                    <ul className="stack-tags">
                      {tools.map((tool) => <li key={tool}>{tool}</li>)}
                    </ul>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export function Contact() {
  const footer = useRef<HTMLElement>(null)
  const [feedback, setFeedback] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timeout = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timeout.current), [])

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.timeline({
        defaults: { duration: 1, ease: 'sine.out' },
        scrollTrigger: { id: 'contact-aurora', trigger: footer.current, start: 'top 92%', end: 'bottom bottom', scrub: 0.9 },
      })
        .fromTo('.contact-aurora-main', { opacity: 0.16, yPercent: 31, scale: 0.94 }, { opacity: 1, yPercent: 0, scale: 1 }, 0)
        .fromTo('.contact-aurora-accent', { opacity: 0.05, xPercent: -4, yPercent: 46 }, { opacity: 1, xPercent: 0, yPercent: 0 }, 0.12)

      gsap.fromTo('.contact-intro > *', { opacity: 0.72, y: 16 }, {
        opacity: 1, y: 0, duration: 0.48, stagger: 0.075, ease: 'power2.out',
        scrollTrigger: { trigger: '.contact-intro', start: 'top 84%', toggleActions: 'play none none reverse' },
      })
    })
    return () => media.revert()
  }, { scope: footer })

  async function copyEmail() {
    window.clearTimeout(timeout.current)
    try {
      await navigator.clipboard.writeText(profile.email)
      setFeedback('copied')
    } catch {
      setFeedback('failed')
    }
    timeout.current = window.setTimeout(() => setFeedback('idle'), 2800)
  }

  return (
    <footer ref={footer} className="studio-section studio-footer" id="contact" aria-labelledby="contact-title" tabIndex={-1}>
      <div className="contact-aurora" aria-hidden="true"><div className="contact-aurora-main" /><div className="contact-aurora-accent" /></div>
      <div className="section-width">
        <div className="contact-intro">
          <p className="section-index">04 · Contato</p>
          <h2 id="contact-title">{profile.name}</h2>
          <p className="contact-positioning">{profile.positioning}</p>
          <p className="section-description">{profile.availability}</p>
          <div className="studio-contact-actions">
            <div className="studio-contact-email">
              <a className="contact-address" href={'mailto:' + profile.email}>{profile.email}</a>
              <button className="copy-email" type="button" onClick={copyEmail} aria-label="Copiar e-mail" data-copied={feedback === 'copied'}>
                {feedback === 'copied' ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                <span>{feedback === 'copied' ? 'Copiado!' : 'Copiar e-mail'}</span>
              </button>
              <span className={feedback === 'failed' ? 'copy-error' : 'sr-only'} role="status">
                {feedback === 'copied' && 'Copiado!'}
                {feedback === 'failed' && 'A cópia falhou. Você pode selecionar o endereço acima.'}
              </span>
            </div>
            <ul className="studio-socials">
              <li><a href={profile.phoneUrl}>{profile.phone}</a></li>
              <li><a href={profile.whatsapp} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={16} aria-hidden="true" /></a></li>
              <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={16} aria-hidden="true" /></a></li>
              <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} aria-hidden="true" /></a></li>
            </ul>
          </div>
        </div>
        <div className="studio-footer-credit">
          <a href={profile.portfolio}>{profile.name}</a>
          <p><MapPin size={14} aria-hidden="true" />{profile.location}</p>
        </div>
      </div>
    </footer>
  )
}
