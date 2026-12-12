import { go, type Route } from '../App'
import css from './Navbar.module.css'

const LINKS: { label: string; route: Route }[] = [
  { label: 'Home', route: 'home' },
  { label: 'Features', route: 'features' },
  { label: 'How it Works', route: 'how-it-works' },
  { label: 'Workspace', route: 'workspace' },
]

export default function Navbar({ active }: { active: Route }) {
  return (
    <header className={css.wrap}>
      <nav className={css.bar} aria-label="Main">
        <a href="#home" className={`display ${css.logo}`} onClick={() => window.scrollTo({ top: 0 })}>
          Codoff
        </a>
        <div className={css.links}>
          {LINKS.map((l) => (
            <a key={l.route} href={`#${l.route}`} className={l.route === active ? css.active : undefined}>
              {l.label}
            </a>
          ))}
        </div>
        <button className="btn btn-solid" onClick={() => go('workspace')}>
          Get Started
        </button>
      </nav>
    </header>
  )
}
