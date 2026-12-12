import {
  Box,
  Check,
  CircleCheck,
  CircleDot,
  Circle,
  Cloud,
  CloudOff,
  Code,
  Copy,
  FileText,
  Menu,
  Network,
  PanelsTopLeft,
  Play,
  Plus,
  RefreshCw,
  SquareTerminal,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { go } from '../App'
import PromptComposer from '../components/PromptComposer'
import type { CheckpointAction, FileKind, ProjectFile } from '../ai'
import { PHASES, uid, useStore, type Message } from '../state/store'
import { useAgent } from '../state/useAgent'
import css from './Builder.module.css'

type Tab = 'preview' | 'code' | 'docs' | 'tests'

const FILE_ICON: Record<FileKind, typeof FileText> = { doc: FileText, diagram: Network, code: Code, config: Box }

export default function Builder() {
  const { current, state, dispatch, online } = useStore()
  const { send, stop, busy } = useAgent()
  const [tab, setTab] = useState<Tab>('preview')
  const [selected, setSelected] = useState<string | undefined>()
  const [seed, setSeed] = useState<{ text: string; n: number }>()
  const [toast, setToast] = useState<string>()
  const [syncing, setSyncing] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [mobileView, setMobileView] = useState<'chat' | 'panel'>('chat')
  const started = useRef<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const project = current!

  // Send the prompt typed on the start screen once.
  useEffect(() => {
    if (project.pendingPrompt && project.messages.length === 0 && started.current !== project.id) {
      started.current = project.id
      const prompt = project.pendingPrompt
      dispatch({ type: 'patchProject', patch: { pendingPrompt: undefined } })
      send('build', prompt)
    }
  }, [project, dispatch, send])

  // Keep the newest message in view.
  const last = project.messages[project.messages.length - 1]
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [project.messages.length, last?.text, last?.checkpoint, last?.bullets])

  // Toasts fade on their own.
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), 3200)
    return () => clearTimeout(t)
  }, [toast])

  // Sync the offline queue automatically when the connection returns.
  const queueLen = project.queue.length
  const wasOnline = useRef(online)
  useEffect(() => {
    if (online && !wasOnline.current && queueLen > 0) syncQueue()
    wasOnline.current = online
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online])

  const hasCode = project.files.some((f) => f.kind === 'code')
  const selectedFile = project.files.find((f) => f.path === selected) ?? project.files.find((f) => f.kind === 'code')

  function submit(text: string) {
    send(hasCode ? 'revise' : 'build', text)
  }

  function onAction(m: Message, action: CheckpointAction) {
    if (action === 'request-revision') {
      setSeed({ text: 'Revise the UI: ', n: Date.now() })
      setTimeout(() => inputRef.current?.focus(), 0)
      return
    }
    dispatch({ type: 'patchMessage', id: m.id, patch: { checkpointUsed: true } })
    if (action === 'run-tests') {
      send('run-tests', 'Approve and run CI tests', 'Approved. Run the CI tests.')
      setTab('tests')
    }
    if (action === 'deploy') send('deploy', 'Deploy and build the pitch deck', 'Deploy and build the pitch deck.')
  }

  function runTests() {
    send('run-tests', 'Run the test suite', 'Run the tests.')
    setTab('tests')
    setMobileView('panel')
  }

  function push() {
    if (!online) {
      dispatch({
        type: 'patchProject',
        patch: (p) => ({ queue: [...p.queue, { id: uid(), label: 'GitHub push', kind: 'github-push', createdAt: Date.now() }] }),
      })
      setToast('You are offline. The GitHub push is queued.')
    } else {
      setToast('GitHub push is mocked in this version. Repo connection comes with the model work.')
    }
  }

  function syncQueue() {
    if (!online) return setToast('Still offline. The queue syncs when the connection returns.')
    if (queueLen === 0) return setToast('Nothing to sync.')
    setSyncing(true)
    setTimeout(() => {
      setSyncing(false)
      dispatch({ type: 'patchProject', patch: { queue: [] } })
      setToast(`Synced ${queueLen} queued ${queueLen === 1 ? 'task' : 'tasks'}.`)
    }, 1400)
  }

  function openFile(f: ProjectFile) {
    setSelected(f.path)
    setTab(f.kind === 'code' || f.kind === 'config' ? 'code' : 'docs')
    setDrawer(false)
    setMobileView('panel')
  }

  return (
    <div className={css.shell}>
      <header className={css.header}>
        <button className={css.menu} aria-label="Open project menu" onClick={() => setDrawer(true)}>
          <Menu size={20} />
        </button>
        <a href="#home" className={`display ${css.logo}`}>
          Codoff
        </a>
        <button
          className={`${css.status} ${online ? '' : css.offline}`}
          onClick={() => dispatch({ type: 'toggleOffline' })}
          title={state.simulatedOffline ? 'Simulated offline. Click to go back online.' : 'Click to simulate going offline'}
        >
          {online ? <Cloud size={14} /> : <CloudOff size={14} />}
          <span className={css.hideSm}>Hybrid System · </span>
          {online ? 'Online' : 'Offline'}
        </button>
        <div className={css.actions}>
          <button className="btn btn-outline" onClick={runTests} disabled={!hasCode || busy}>
            <Play size={14} />
            <span className={css.hideSm}>Run Tests</span>
          </button>
          <button className="btn btn-solid" onClick={push} disabled={!hasCode}>
            <Upload size={18} />
            <span className={css.hideSm}>Push to GitHub</span>
          </button>
        </div>
      </header>

      <div className={css.body}>
        {drawer && <div className={css.scrim} onClick={() => setDrawer(false)} />}
        <aside className={`${css.side} ${drawer ? css.sideOpen : ''}`}>
          <div className={css.sideTop}>
            <div className={css.sideHead}>
              <button className="btn btn-solid" onClick={() => go('workspace')}>
                <Plus size={14} />
                New Project
              </button>
              <button className={css.closeDrawer} aria-label="Close" onClick={() => setDrawer(false)}>
                <X size={18} />
              </button>
            </div>
            <div className={css.group}>
              <h2>SDLC Lifecycle</h2>
              <ul>
                {PHASES.map((ph) => {
                  const st = project.phases[ph.id]
                  return (
                    <li key={ph.id} className={st === 'active' ? css.activePhase : undefined}>
                      {st === 'done' ? (
                        <CircleCheck size={14} color="var(--green)" />
                      ) : st === 'active' ? (
                        <CircleDot size={14} color="#c2410c" className={busy ? css.pulse : undefined} />
                      ) : (
                        <Circle size={14} color="#8a8b89" />
                      )}
                      {ph.label}
                    </li>
                  )
                })}
              </ul>
            </div>
            {project.files.length > 0 && (
              <div className={css.group}>
                <h2>Files</h2>
                <ul>
                  {project.files.map((f) => {
                    const Icon = FILE_ICON[f.kind]
                    return (
                      <li key={f.path}>
                        <button className={f.path === selectedFile?.path ? css.fileOn : undefined} onClick={() => openFile(f)}>
                          <Icon size={14} />
                          {f.path}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
          <div className={css.queue}>
            <div className={css.queueHead}>
              <h2>Offline Task Queue</h2>
              <span className={queueLen ? css.pending : css.done}>{queueLen ? 'Pending' : 'Synced'}</span>
            </div>
            <p>
              {queueLen
                ? `${joinLabels(project.queue.map((q) => q.label))} queued for sync.`
                : 'Nothing waiting. Work that needs the internet waits here while you are offline.'}
            </p>
            <button className="btn btn-outline" onClick={syncQueue} disabled={syncing}>
              <RefreshCw size={14} className={syncing ? css.spin : undefined} />
              {syncing ? 'Syncing…' : 'Sync Queue Now'}
            </button>
          </div>
        </aside>

        <main className={`${css.chat} ${mobileView === 'chat' ? '' : css.hideMobile}`}>
          <div className={css.thread} ref={scroller}>
            <div className={css.threadInner}>
              {project.messages.map((m) =>
                m.role === 'user' ? (
                  <UserBubble key={m.id} m={m} />
                ) : (
                  <AssistantReply key={m.id} m={m} busy={busy} onAction={(a) => onAction(m, a)} />
                ),
              )}
            </div>
          </div>
          <div className={css.composer}>
            <PromptComposer size="md" onSubmit={submit} busy={busy} onStop={stop} seed={seed} inputRef={inputRef} />
          </div>
        </main>

        <section className={`${css.panel} ${mobileView === 'panel' ? '' : css.hideMobile}`}>
          <div className={css.tabs} role="tablist" aria-label="Workspace inspector views">
            {(
              [
                ['preview', 'Preview', PanelsTopLeft],
                ['code', 'Code', Code],
                ['docs', 'Docs', FileText],
                ['tests', 'Tests', SquareTerminal],
              ] as const
            ).map(([id, label, Icon]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? css.tabOn : undefined} onClick={() => setTab(id)}>
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
          <div className={css.tabPanel} role="tabpanel">
            {tab === 'preview' && <PreviewTab />}
            {tab === 'code' && <CodeTab file={selectedFile && selectedFile.kind !== 'doc' && selectedFile.kind !== 'diagram' ? selectedFile : project.files.find((f) => f.kind === 'code')} files={project.files} onPick={setSelected} />}
            {tab === 'docs' && <DocsTab files={project.files} selected={selected} onPick={setSelected} />}
            {tab === 'tests' && <TestsTab running={busy && project.phases.tests === 'active'} onRun={runTests} canRun={hasCode && !busy} />}
          </div>
        </section>
      </div>

      <nav className={css.mobileSwitch} aria-label="View">
        <button className={mobileView === 'chat' ? css.tabOn : undefined} onClick={() => setMobileView('chat')}>
          Chat
        </button>
        <button className={mobileView === 'panel' ? css.tabOn : undefined} onClick={() => setMobileView('panel')}>
          Preview & code
        </button>
      </nav>

      {toast && (
        <div className={css.toast} role="status">
          {toast}
        </div>
      )}
    </div>
  )
}

const joinLabels = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} & ${l[l.length - 1]}`)

function formatTime(t: number) {
  const d = new Date(t)
  return `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
}

function UserBubble({ m }: { m: Message }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className={css.user}>
      <div className={css.bubble}>{m.text}</div>
      <div className={css.meta}>
        {formatTime(m.at)}
        <button
          aria-label="Copy message"
          onClick={() =>
            navigator.clipboard?.writeText(m.text).then(
              () => {
                setCopied(true)
                setTimeout(() => setCopied(false), 1200)
              },
              () => {},
            )
          }
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      </div>
    </div>
  )
}

/** Renders `code` spans as chips. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code key={i} className={css.chip}>
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  )
}

function AssistantReply({ m, busy, onAction }: { m: Message; busy: boolean; onAction: (a: CheckpointAction) => void }) {
  return (
    <div className={css.assistant}>
      <div className={css.who}>
        <span className="display">Codoff</span>
        {m.route && (
          <span className={css.route} title={m.route.reason}>
            {m.route.target === 'local' ? 'Local' : 'Cloud'} · {m.route.model}
          </span>
        )}
        {m.streaming && !m.text && (
          <span className={css.dots} aria-label="Thinking">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      {m.text && <p className={css.reply}>{inline(m.text)}</p>}
      {m.bullets && (
        <ul className={css.bullets}>
          {m.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      )}
      {m.error && <p className={css.error}>Something went wrong: {m.error}</p>}
      {m.checkpoint && (
        <div className={css.checkpoint}>
          <h3>{m.checkpoint.title}</h3>
          <p>{m.checkpoint.detail}</p>
          {!m.checkpointUsed && (
            <div>
              {m.checkpoint.actions.map((a) => (
                <button key={a.action} className={a.primary ? css.cpPrimary : css.cpSecondary} disabled={busy} onClick={() => onAction(a.action)}>
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function PreviewTab() {
  const { current } = useStore()
  const pv = current!.preview
  if (!pv) {
    return (
      <div className={css.empty}>
        <PanelsTopLeft size={28} />
        <p>Your app preview appears here once the code agent writes the first screen.</p>
      </div>
    )
  }
  return (
    <div className={css.preview}>
      <div className={css.url}>localhost:3000/{pv.route}</div>
      <h3>{pv.title}</h3>
      <p className={css.sub}>{pv.subtitle}</p>
      <ul>
        {pv.items.map((it) => (
          <li key={it.title}>
            <div>
              <strong>{it.title}</strong>
              <span>{it.meta}</span>
            </div>
            <span className={it.status === 'done' ? css.doneTag : css.pendingTag}>{it.status === 'done' ? 'Done' : 'Pending'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button
      className={css.copy}
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => {
            setOk(true)
            setTimeout(() => setOk(false), 1200)
          },
          () => {},
        )
      }
    >
      {ok ? <Check size={12} /> : <Copy size={12} />}
      {ok ? 'Copied' : 'Copy'}
    </button>
  )
}

function FilePicker({ files, value, onPick }: { files: ProjectFile[]; value?: string; onPick: (p: string) => void }) {
  return (
    <select className={css.picker} value={value} onChange={(e) => onPick(e.target.value)} aria-label="File">
      {files.map((f) => (
        <option key={f.path} value={f.path}>
          {f.path}
        </option>
      ))}
    </select>
  )
}

function CodeTab({ file, files, onPick }: { file?: ProjectFile; files: ProjectFile[]; onPick: (p: string) => void }) {
  const codeFiles = files.filter((f) => f.kind === 'code' || f.kind === 'config')
  if (!file) {
    return (
      <div className={css.empty}>
        <Code size={28} />
        <p>Generated source files show up here.</p>
      </div>
    )
  }
  const lines = file.content.replace(/\n$/, '').split('\n')
  return (
    <div className={css.codeWrap}>
      <div className={css.fileBar}>
        <FilePicker files={codeFiles} value={file.path} onPick={onPick} />
        <CopyBtn text={file.content} />
      </div>
      <pre className={css.code}>
        {lines.map((l, i) => (
          <div key={i}>
            <span>{i + 1}</span>
            {l || ' '}
          </div>
        ))}
      </pre>
    </div>
  )
}

function DocsTab({ files, selected, onPick }: { files: ProjectFile[]; selected?: string; onPick: (p: string) => void }) {
  const docs = files.filter((f) => f.kind === 'doc' || f.kind === 'diagram')
  const doc = docs.find((d) => d.path === selected) ?? docs[0]
  if (!doc) {
    return (
      <div className={css.empty}>
        <FileText size={28} />
        <p>The SRS, architecture diagram and pitch deck are written here as the agent works.</p>
      </div>
    )
  }
  return (
    <div className={css.codeWrap}>
      <div className={css.fileBar}>
        <FilePicker files={docs} value={doc.path} onPick={onPick} />
        <CopyBtn text={doc.content} />
      </div>
      {doc.kind === 'doc' ? (
        <article className={css.doc}>
          {doc.content.split('\n').map((line, i) => {
            if (line.startsWith('## ')) return <h4 key={i}>{line.slice(3)}</h4>
            if (line.startsWith('# ')) return <h3 key={i}>{line.slice(2)}</h3>
            if (!line.trim()) return null
            return <p key={i}>{line}</p>
          })}
        </article>
      ) : (
        <pre className={css.code}>{doc.content}</pre>
      )}
    </div>
  )
}

function TestsTab({ running, onRun, canRun }: { running: boolean; onRun: () => void; canRun: boolean }) {
  const { current } = useStore()
  const tests = current!.tests
  if (running) {
    return (
      <div className={css.empty}>
        <RefreshCw size={24} className={css.spin} />
        <p>Running tests locally…</p>
      </div>
    )
  }
  if (!tests) {
    return (
      <div className={css.empty}>
        <SquareTerminal size={28} />
        <p>No test run yet.</p>
        <button className="btn btn-outline" onClick={onRun} disabled={!canRun}>
          <Play size={14} />
          Run Tests
        </button>
      </div>
    )
  }
  const passed = tests.filter((t) => t.status === 'pass').length
  const total = tests.reduce((s, t) => s + t.ms, 0)
  return (
    <div className={css.tests}>
      <div className={css.testSum}>
        <strong>
          {passed}/{tests.length} passed
        </strong>
        <span>Vitest · {total} ms · local</span>
      </div>
      <ul>
        {tests.map((t) => (
          <li key={t.name}>
            <CircleCheck size={14} color={t.status === 'pass' ? 'var(--green)' : '#f87171'} />
            <span>{t.name}</span>
            <em>{t.ms} ms</em>
          </li>
        ))}
      </ul>
    </div>
  )
}
