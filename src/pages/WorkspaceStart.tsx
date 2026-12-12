import { Code, FileText, GitFork, Lightbulb, TestTube2, Wrench } from 'lucide-react'
import { useState } from 'react'
import { go } from '../App'
import Navbar from '../components/Navbar'
import PromptComposer from '../components/PromptComposer'
import type { Intent } from '../ai'
import { newProject, useStore } from '../state/store'
import trail from '../assets/glow-trail.png'
import css from './WorkspaceStart.module.css'

const INTENTS: { id: Intent; label: string; icon: typeof FileText }[] = [
  { id: 'requirements', label: 'Requirements', icon: FileText },
  { id: 'design', label: 'UI/UX Design', icon: Lightbulb },
  { id: 'code', label: 'Code', icon: Code },
  { id: 'testing', label: 'Testing', icon: TestTube2 },
  { id: 'deploy', label: 'Deploy', icon: GitFork },
  { id: 'maintain', label: 'Maintain', icon: Wrench },
]

export default function WorkspaceStart() {
  const { state, dispatch } = useStore()
  const [intent, setIntent] = useState<Intent | undefined>()
  const recent = state.projects.filter((p) => p.messages.length > 0).slice(0, 4)

  function start(prompt: string) {
    dispatch({ type: 'create', project: newProject(intent, prompt) })
    go('project')
  }

  return (
    <div className={css.page}>
      <Navbar active="workspace" />
      <main className={css.main}>
        <div className={css.head}>
          <h1 className="display">what would you like to build?</h1>
          <p>From idea to requirements, architecture, code, tests and deployment.</p>
        </div>
        <div className={css.stack}>
          <div className={css.intents} role="group" aria-label="Start from a step">
            {INTENTS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={intent === id}
                className={intent === id ? css.on : undefined}
                onClick={() => setIntent(intent === id ? undefined : id)}
              >
                <Icon size={16} strokeWidth={1.6} />
                {label}
              </button>
            ))}
          </div>
          <PromptComposer onSubmit={start} autoFocus />
          {recent.length > 0 && (
            <div className={css.recent}>
              <span>Recent</span>
              {recent.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    dispatch({ type: 'open', id: p.id })
                    go('project')
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
      <img src={trail} alt="" className={css.trailL} />
      <img src={trail} alt="" className={css.trailR} />
    </div>
  )
}
