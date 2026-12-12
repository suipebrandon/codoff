/**
 * The contract between the builder UI and any AI model.
 *
 * The UI never talks to a model directly. It sends an AgentRequest to the
 * router (see router.ts), which picks a provider (local or cloud) and the
 * provider streams back AgentEvents. To plug in a real model, implement
 * AIProvider and register it in config.ts. Nothing in the UI has to change.
 */

export type SdlcPhase = 'requirements' | 'design' | 'code' | 'tests' | 'deploy'
export type PhaseStatus = 'pending' | 'active' | 'done'

export type FileKind = 'doc' | 'diagram' | 'code' | 'config'

export interface ProjectFile {
  path: string
  kind: FileKind
  language: string
  content: string
}

export interface PreviewItem {
  title: string
  meta: string
  status: 'done' | 'pending'
}

/** A simple description of the generated app's screen that the Preview tab renders. */
export interface PreviewModel {
  route: string
  title: string
  subtitle: string
  items: PreviewItem[]
}

export interface TestResult {
  name: string
  status: 'pass' | 'fail'
  ms: number
}

export type CheckpointAction = 'run-tests' | 'request-revision' | 'deploy'

export interface Checkpoint {
  title: string
  detail: string
  actions: { action: CheckpointAction; label: string; primary?: boolean }[]
}

/** Which model handled a request, shown on each assistant reply. */
export interface ModelRoute {
  target: 'local' | 'cloud'
  model: string
  reason: string
}

/** Work that needs the internet and waits until the connection returns. */
export interface QueueItem {
  id: string
  label: string
  kind: 'github-push' | 'security-scan' | 'deploy' | 'cloud-prompt'
  createdAt: number
}

export type AgentEvent =
  | { type: 'route'; route: ModelRoute }
  | { type: 'phase'; phase: SdlcPhase; status: PhaseStatus }
  | { type: 'text'; delta: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'file'; file: ProjectFile }
  | { type: 'preview'; preview: PreviewModel }
  | { type: 'tests'; results: TestResult[] }
  | { type: 'checkpoint'; checkpoint: Checkpoint }
  | { type: 'queue'; item: Omit<QueueItem, 'id' | 'createdAt'> }
  | { type: 'rename'; name: string }
  | { type: 'error'; message: string }

export type AgentTask = 'build' | 'revise' | 'run-tests' | 'deploy'

/** The SDLC step the person picked on the start screen, if any. */
export type Intent = 'requirements' | 'design' | 'code' | 'testing' | 'deploy' | 'maintain'

export interface ProjectSnapshot {
  name: string
  files: ProjectFile[]
  preview?: PreviewModel
  phases: Record<SdlcPhase, PhaseStatus>
  history: { role: 'user' | 'assistant'; text: string }[]
}

export interface AgentRequest {
  task: AgentTask
  prompt: string
  intent?: Intent
  online: boolean
  project: ProjectSnapshot
}

export interface AIProvider {
  id: string
  /** Human label, e.g. "Qwen2.5-Coder 1.5B". */
  model: string
  target: 'local' | 'cloud'
  /** Whether this provider can run right now (e.g. Ollama reachable, API key set). */
  available(online: boolean): Promise<boolean>
  run(request: AgentRequest, signal: AbortSignal): AsyncIterable<AgentEvent>
}
