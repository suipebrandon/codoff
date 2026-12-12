import {
  CircleUserRound,
  CloudUpload,
  CodeXml,
  Lightbulb,
  ClipboardCheck,
  MonitorSmartphone,
  Network,
} from 'lucide-react'
import { useEffect } from 'react'
import { go, type Route } from '../App'
import Navbar from '../components/Navbar'
import pillar from '../assets/glass-pillar.png'
import trail from '../assets/glow-trail.png'
import footerGlow from '../assets/footer-glow.png'
import css from './Landing.module.css'

const PILLARS = [
  { icon: CloudUpload, title: 'Lightweight local AI models' },
  { icon: MonitorSmartphone, title: 'Offline-first development', highlight: true },
  { icon: CircleUserRound, title: 'personalized AI' },
]
const PILLAR_TEXT =
  'An adaptive AI development environment that helps you plan, build, debug and deploy software using intelligent local and cloud AI.'

const FEATURES = [
  { title: 'requirement gathering', text: 'Turn ideas into structured requirements with SRS documents generation and more.' },
  { title: 'UI/UX DESIGN', text: 'Review software design before code' },
  { title: 'Intelligent Code Generation', text: 'Generate, modify, debug and refactor code with an AI development agent.' },
  { title: 'Testing', text: 'Run tests, inspect errors and prepare applications for deployment.' },
  { title: 'Deployment', text: 'Run tests, inspect errors and prepare applications for deployment.' },
  { title: 'Maintainance', text: 'Transform software ideas into structured requirements, objectives and development' },
]

const STEPS = [
  { icon: Lightbulb, title: 'Describe your idea', text: 'Tell the AI what you want to build using natural-language instructions.' },
  { icon: ClipboardCheck, title: 'Plan your project', text: 'Generate requirements, technical recommendations and implementation tasks.' },
  { icon: CodeXml, title: 'Build with AI', text: 'Generate code, modify files, debug and preview your application.' },
  { icon: Network, title: 'Test and deploy', text: 'Run automated tests, manage versions and prepare your application for deployment.' },
]

export default function Landing({ section }: { section: Route }) {
  useEffect(() => {
    if (section === 'home') window.scrollTo({ top: 0 })
    else document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' })
  }, [section])

  return (
    <div className={css.page}>
      <Navbar active={section} />

      <section className={css.hero}>
        <img src={pillar} alt="" className={css.pillarL} />
        <img src={pillar} alt="" className={css.pillarR} />
        <div className={css.heroText}>
          <h1 className="display">build complete software online or offline.</h1>
          <p>
            An adaptive software engineering workspace that takes you from idea to requirements, architecture, UI preview,
            code, tests, and pitch deck without losing progress when connectivity drops.
          </p>
          <button className="btn btn-solid" onClick={() => go('workspace')}>
            Open Workspace
          </button>
        </div>
      </section>

      <section className={css.why}>
        <div className={css.whyHead}>
          <h2 className="display">
            <span className="accent">Software Development</span> THAT DOES’NT Depend on Your Internet Connection.
          </h2>
          <p>{PILLAR_TEXT}</p>
        </div>
        <div className={css.pillars}>
          {PILLARS.map(({ icon: Icon, title, highlight }) => (
            <article key={title} className={highlight ? css.pillarHi : undefined}>
              <Icon size={28} color="var(--green)" strokeWidth={1.6} />
              <h3 className="display">{title}</h3>
              <p>{PILLAR_TEXT}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="features" className={css.features}>
        <img src={trail} alt="" className={css.trailL} />
        <img src={trail} alt="" className={css.trailR} />
        <div className={css.head}>
          <h2 className="display">
            Core <span className="accent">features</span>
          </h2>
          <p>Everything you need to build software without internet connection at your disposal.</p>
        </div>
        <div className={css.featureGrid}>
          {FEATURES.map((f) => (
            <div key={f.title} className={css.feature}>
              <span className={css.badge}>
                <span>
                  <CloudUpload size={24} strokeWidth={1.8} color="#111310" />
                </span>
              </span>
              <div>
                <h3 className="display">{f.title}</h3>
                <p>{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className={css.how}>
        <div className={css.head}>
          <h2 className="display">
            HOW IT <span className="accent">WORKS</span>
          </h2>
          <p>From Idea to Working Software</p>
        </div>
        <div className={css.steps}>
          <svg className={css.links} viewBox="0 0 809 928" preserveAspectRatio="none" aria-hidden>
            <polyline points="86,86 697,338 86,590 675,842" fill="none" stroke="var(--green)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className={`${css.step} ${i % 2 ? css.flip : ''}`}>
              <span className={css.ring}>
                <Icon size={70} strokeWidth={1} />
              </span>
              <div className={css.stepText}>
                <span className={css.num}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className="display">{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className={css.footer} style={{ backgroundImage: `url(${footerGlow})` }}>
        <svg className={css.footLine} viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden>
          <line x1="0" y1="114" x2="1440" y2="2" stroke="var(--green-active)" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className={css.footInner}>
          <div>
            <a href="#home" className={`display ${css.footLogo}`}>
              codoff
            </a>
            <p>Run automated tests, manage versions and prepare your application for deployment.</p>
          </div>
          <div>
            <h3 className="display">Quick links</h3>
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How it Works</a>
            <a href="#workspace">Workspace</a>
          </div>
          <div>
            <h3 className="display">Contact us</h3>
            <p>
              Via Email:
              <br />
              codoff@gmail.com
            </p>
          </div>
        </div>
        <div className={css.footBar} />
      </footer>
    </div>
  )
}
