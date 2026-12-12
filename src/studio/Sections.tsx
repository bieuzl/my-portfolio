import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUpRight, Check, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import portrait from '../assets/gabriel.jpg'
import { ContactGlobe } from './ContactGlobe'
import { Magnetic, MaskedHeading } from './motion'
import { experience, profile, stack } from './profile'
import './sections.css'

const motionAllowed = '(prefers-reduced-motion: no-preference)'
const manifesto = 'NÃO CONSTRUO APENAS INTERFACES. PROJETO AGENTES, ORQUESTRAÇÃO E SISTEMAS REAIS COM IA.'

export function Experience() {
  const steps = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(0)
  const entry = experience[active]
  const count = String(active + 1).padStart(2, '0')
  const total = String(experience.length).padStart(2, '0')

  useGSAP(() => {
    const list = steps.current
    if (!list) return
    let thresholds: number[] = []
    let current = -1

    function update(trigger: ScrollTrigger) {
      const y = trigger.scroll()
      const upcoming = thresholds.findIndex((threshold) => y < threshold)
      const next = upcoming === -1 ? thresholds.length - 1 : Math.max(0, upcoming - 1)
      if (next < 0 || next === current) return
      current = next
      setActive(next)
    }

    ScrollTrigger.create({
      id: 'experience-focus',
      trigger: list,
      start: 'top 85%',
      end: 'bottom 25%',
      onRefresh(trigger) {
        const readingLine = trigger.scroll() - window.innerHeight * 0.55
        thresholds = Array.from(list.children, (step) => step.getBoundingClientRect().top + readingLine)
        update(trigger)
      },
      onUpdate: update,
    })
  }, { scope: steps })

  return (
    <section id="experience" className="studio-section editorial-section" aria-labelledby="experience-title" tabIndex={-1}>
      <div className="section-width experience-layout">
        <header className="experience-header">
          <div className="experience-heading">
            <p className="section-index">• Trajetória</p>
            <h2 id="experience-title" className="section-title">Linha do tempo.</h2>
          </div>
          <div className="experience-reading" aria-hidden="true">
            <p className="experience-year" key={entry.year}>{entry.year}</p>
            <div className="experience-state">
              <p className="experience-period">{entry.period}</p>
              <div className="experience-count">
                <svg className="experience-ring" viewBox="0 0 40 40" fill="none">
                  <circle cx="20" cy="20" r="18" />
                  <circle className="experience-ring-progress" cx="20" cy="20" r="18" pathLength="100"
                    strokeDasharray="100" strokeDashoffset={100 - (active + 1) * 100 / experience.length} />
                </svg>
                <span>{count} / {total}</span>
              </div>
            </div>
          </div>
        </header>
        <ol ref={steps} className="experience-steps" role="list">
          {experience.map(({ id, period, company, role, description }, index) => (
            <li key={id} className="experience-step" data-experience={id} aria-current={index === active ? 'step' : undefined}>
              <p className="experience-period">{period}</p>
              <h3>{company}</h3>
              <p className="experience-role">{role}</p>
              <p className="experience-description">{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function About() {
  const section = useRef<HTMLElement>(null)

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionAllowed, () => {
      gsap.from('.manifesto-word', {
        opacity: 0.28,
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: {
          id: 'about-manifesto',
          trigger: '.about-manifesto',
          start: 'top 85%',
          end: 'bottom 53%',
          scrub: true,
        },
      })
    }, section)
    return () => media.revert()
  }, { scope: section })

  return (
    <section id="about" ref={section} className="studio-section editorial-section" aria-labelledby="about-title" tabIndex={-1}>
      <div className="section-width">
        <p className="about-manifesto">
          <span className="sr-only">{manifesto}</span>
          {manifesto.split(' ').map((word, index) => <span key={index} className="manifesto-word" aria-hidden="true">{word}{' '}</span>)}
        </p>
        <div className="about-layout">
          <img className="about-portrait" src={portrait} width="1179" height="1864" loading="lazy" decoding="async" alt="Retrato de Gabriel de França Castro" />
          <div className="about-copy">
            <h2 id="about-title">MEU TRABALHO VIVE NA INTERSEÇÃO ENTRE INTELIGÊNCIA ARTIFICIAL, ARQUITETURA E EXECUÇÃO PRÁTICA.</h2>
            <p>Sou Gabriel de França Castro, de São Paulo, estudante de Análise e Desenvolvimento de Sistemas na Faculdade Impacta. Foco na construção de soluções com IA Generativa, engenharia de agentes, sistemas multiagentes e automação aplicada.</p>
            <p>Sou criador e mantenedor do Ayllu, orquestrador visual open source de agentes de IA, e fundador responsável pela área de IA no Ayni CRM. Meu método une desenvolvimento assistido por IA, documentação técnica, experimentação prática e validação contínua.</p>
            <footer className="about-details">SÃO PAULO, SP · PORTUGUÊS NATIVO · INGLÊS INICIANTE</footer>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Stack() {
  const section = useRef<HTMLElement>(null)

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionAllowed, () => {
      gsap.utils.toArray<HTMLElement>('.stack-connector', section.current).forEach((connector) => {
        gsap.from(connector.firstElementChild, {
          scaleY: 0,
          ease: 'none',
          scrollTrigger: { trigger: connector, start: 'top 77%', end: 'bottom 55%', scrub: true },
        })
      })
    })
    return () => media.revert()
  }, { scope: section })

  return (
    <section id="stack" ref={section} className="studio-section editorial-section stack-section" aria-labelledby="stack-title" tabIndex={-1}>
      <div className="section-width">
        <header>
          <p className="section-index">Arquitetura e Stack</p>
          <h2 id="stack-title" className="section-title">CAMADAS DO ECOSSISTEMA</h2>
        </header>
        <ol className="stack-layers" role="list">
          {stack.map(({ id, title, tools }, index) => (
            <li key={id} data-pillar={id}>
              {index > 0 && <div className="stack-connector" aria-hidden="true"><span /></div>}
              <article className="stack-layer" aria-labelledby={`pillar-${id}`}>
                <h3 id={`pillar-${id}`}><span>{String(index + 1).padStart(2, '0')} ·</span> {title}</h3>
                <ul className="stack-tools" role="list">
                  {tools.map((tool) => <li key={tool}>{tool}</li>)}
                </ul>
              </article>
            </li>
          ))}
        </ol>
        <p className="stack-method">Construção de software baseada em desenvolvimento assistido por IA, apoiada em fundamentos de lógica de programação, Java, HTML e bancos relacionais.</p>
      </div>
    </section>
  )
}

export function Contact() {
  const footer = useRef<HTMLElement>(null)
  const [feedback, setFeedback] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timeout = useRef<number>(undefined)
  const copyAttempt = useRef(0)
  useEffect(() => () => {
    copyAttempt.current++
    window.clearTimeout(timeout.current)
  }, [])

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add(motionAllowed, () => {
      gsap.fromTo('.contact-intro > :not(h2)', { opacity: 0.72, y: 16 }, {
        opacity: 1, y: 0, duration: 0.48, stagger: 0.075, ease: 'power2.out',
        scrollTrigger: { trigger: '.contact-intro', start: 'top 84%', toggleActions: 'play none none reverse' },
      })
    })
    return () => media.revert()
  }, { scope: footer })

  async function copyEmail() {
    const attempt = ++copyAttempt.current
    let result: 'copied' | 'failed'

    try {
      await navigator.clipboard.writeText(profile.email)
      result = 'copied'
    } catch {
      result = 'failed'
    }

    if (attempt !== copyAttempt.current) return
    window.clearTimeout(timeout.current)
    setFeedback(result)
    timeout.current = window.setTimeout(() => setFeedback('idle'), 2500)
  }

  return (
    <footer ref={footer} className="studio-section studio-footer" id="contact" aria-labelledby="contact-title" tabIndex={-1}>
      <ContactGlobe section={footer} />
      <div className="section-width contact-layout">
        <div className="contact-intro">
          <p className="section-index">Contato</p>
          <MaskedHeading id="contact-title">{profile.name}</MaskedHeading>
          <p className="contact-positioning">{profile.positioning}</p>
          <p className="section-description">{profile.contactSubtitle}</p>
          <div className="studio-contact-actions">
            <ul className="studio-socials">
              <li>
                <Magnetic strength={0.16}>
                  <button className="contact-email" type="button" onClick={copyEmail} data-copied={feedback === 'copied'}>
                    <span className="contact-email-width" aria-hidden="true">{profile.email}</span>
                    <span key={feedback === 'copied' ? 'copied' : 'email'} className="contact-email-label">
                      {feedback === 'copied' ? <>E-mail copiado <Check size={16} aria-hidden="true" /></> : profile.email}
                    </span>
                  </button>
                </Magnetic>
              </li>
              <li><Magnetic strength={0.16}><a href={profile.whatsapp} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={16} aria-hidden="true" /></a></Magnetic></li>
              <li><Magnetic strength={0.16}><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={16} aria-hidden="true" /></a></Magnetic></li>
              <li><Magnetic strength={0.16}><a href={profile.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} aria-hidden="true" /></a></Magnetic></li>
            </ul>
            <span className={feedback === 'failed' ? 'copy-error' : 'sr-only'} role="status">
              {feedback === 'copied' && 'E-mail copiado'}
              {feedback === 'failed' && 'Não foi possível copiar o e-mail. Tente novamente.'}
            </span>
          </div>
        </div>
        <div className="studio-footer-credit">
          <p>{profile.name}</p>
          <p><MapPin size={14} aria-hidden="true" />{profile.location}</p>
        </div>
      </div>
    </footer>
  )
}
