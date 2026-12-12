import { createContext, useContext, useEffect, useReducer, useState, type ReactNode } from 'react'
import type {
  Checkpoint,
  Intent,
  ModelRoute,
  PhaseStatus,
  PreviewModel,
  ProjectFile,
  QueueItem,
  SdlcPhase,
  TestResult,
} from '../ai'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  at: number
  bullets?: string[]
  checkpoint?: Checkpoint
  checkpointUsed?: boolean
  route?: ModelRoute
  streaming?: boolean
  error?: string
}

export interface Project {
  id: string
  name: string
  createdAt: number
  intent?: Intent
  /** The first prompt, sent once the builder opens. */
  pendingPrompt?: string
  messages: Message[]
  phases: Record<SdlcPhase, PhaseStatus>
  files: ProjectFile[]
  preview?: PreviewModel
  tests?: TestResult[]
  queue: QueueItem[]
}

export interface State {
  projects: Project[]
  currentId?: string
  simulatedOffline: boolean
}

export const PHASES: { id: SdlcPhase; label: string }[] = [
  { id: 'requirements', label: '1. Idea & Requirements (SRS)' },
  { id: 'design', label: '2. System Design' },
  { id: 'code', label: '3. Code Agent' },
  { id: 'tests', label: '4. Automated Tests & Security' },
  { id: 'deploy', label: '5. Deploy & Pitch Deck' },
]

const freshPhases = (): Record<SdlcPhase, PhaseStatus> => ({
  requirements: 'pending',
  design: 'pending',
  code: 'pending',
  tests: 'pending',
  deploy: 'pending',
})

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

type Action =
  | { type: 'create'; project: Project }
  | { type: 'open'; id?: string }
  | { type: 'toggleOffline' }
  | { type: 'addMessage'; message: Message }
  | { type: 'patchMessage'; id: string; patch: Partial<Message> | ((m: Message) => Partial<Message>) }
  | { type: 'patchProject'; patch: Partial<Project> | ((p: Project) => Partial<Project>) }

function patchCurrent(state: State, fn: (p: Project) => Project): State {
  return { ...state, projects: state.projects.map((p) => (p.id === state.currentId ? fn(p) : p)) }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'create':
      return { ...state, projects: [action.project, ...state.projects], currentId: action.project.id }
    case 'open':
      return { ...state, currentId: action.id }
    case 'toggleOffline':
      return { ...state, simulatedOffline: !state.simulatedOffline }
    case 'addMessage':
      return patchCurrent(state, (p) => ({ ...p, messages: [...p.messages, action.message] }))
    case 'patchMessage':
      return patchCurrent(state, (p) => ({
        ...p,
        messages: p.messages.map((m) =>
          m.id === action.id ? { ...m, ...(typeof action.patch === 'function' ? action.patch(m) : action.patch) } : m,
        ),
      }))
    case 'patchProject':
      return patchCurrent(state, (p) => ({ ...p, ...(typeof action.patch === 'function' ? action.patch(p) : action.patch) }))
  }
}

const KEY = 'codoff.state.v1'

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      // A reload stops any reply that was still streaming.
      s.projects.forEach((p) => p.messages.forEach((m) => (m.streaming = false)))
      return s
    }
  } catch {
    /* storage unavailable */
  }
  return { projects: [], simulatedOffline: false }
}

export function newProject(intent?: Intent, pendingPrompt?: string): Project {
  return { id: uid(), name: 'Untitled project', createdAt: Date.now(), intent, pendingPrompt, messages: [], phases: freshPhases(), files: [], queue: [] }
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void; online: boolean } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const on = () => setBrowserOnline(true)
    const off = () => setBrowserOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full or unavailable */
    }
  }, [state])

  return <Ctx.Provider value={{ state, dispatch, online: browserOnline && !state.simulatedOffline }}>{children}</Ctx.Provider>
}

export function useStore() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore outside StoreProvider')
  const current = c.state.projects.find((p) => p.id === c.state.currentId)
  return { ...c, current }
}
