import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Menu, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { studioNavigation } from './scroll'
import type { Destination } from './scroll'
import './navigation.css'

interface NavigationProps {
  projectOpen: boolean
  transitioning: boolean
  go: (target: Destination) => void
}

export function Navigation({ projectOpen, transitioning, go }: NavigationProps) {
  const header = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [current, setCurrent] = useState<Destination>('home')
  const [menuOpen, setMenuOpen] = useState(false)
  const active = projectOpen ? 'doors' : current

  useGSAP(() => {
    const destinations = studioNavigation.map(([id]) => ({ id, section: document.getElementById(id) }))
    let activeSection: Destination | undefined

    const updateSection = () => {
      const readingLine = (header.current?.offsetHeight ?? 0) + 16
      let next: Destination = 'home'
      for (const { id, section } of destinations) {
        if (section && section.getBoundingClientRect().top <= readingLine) next = id
      }
      const bottom = document.documentElement.scrollHeight - window.innerHeight
      if (bottom > 0 && window.scrollY >= bottom - 2) next = 'contact'
      if (next !== activeSection) {
        activeSection = next
        setCurrent(next)
      }
    }

    // The experience ID stays on its wrapper while ScrollTrigger pins a child.
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: updateSection, onRefresh: updateSection })
    updateSection()
  }, { scope: header })

  function navigate(event: MouseEvent<HTMLAnchorElement>, destination: Destination) {
    if (transitioning) {
      event.preventDefault()
      return
    }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return

    event.preventDefault()
    if (menuOpen) {
      setMenuOpen(false)
      menuButton.current?.focus()
    }
    go(destination)
  }

  return (
    <header className="site-header" ref={header} data-section={active}>
      <nav
        className="site-nav"
        aria-label="Navegação principal"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !menuOpen) return
          event.preventDefault()
          setMenuOpen(false)
          menuButton.current?.focus()
        }}
      >
        <a className="wordmark" href="#home" aria-disabled={transitioning || undefined} onClick={(event) => navigate(event, 'home')} aria-label="Gabriel, início">
          Gabriel<span>.</span>
        </a>
        <button
          ref={menuButton}
          className="studio-menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="studio-menu-links"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          <span>{menuOpen ? 'Fechar' : 'Menu'}</span>
        </button>
        <div className="site-nav-links" id="studio-menu-links" data-open={menuOpen}>
          {studioNavigation.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              aria-disabled={transitioning || undefined}
              onClick={(event) => navigate(event, id)}
            >
              {label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  )
}
