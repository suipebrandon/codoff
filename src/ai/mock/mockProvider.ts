import type { AgentEvent, AgentRequest, AIProvider } from '../types'
import { blueprintFor, filesFor, TEST_NAMES } from './templates'

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })

/** Streams a sentence word by word so the UI behaves like a real model. */
async function* stream(text: string, signal: AbortSignal): AsyncGenerator<AgentEvent> {
  const words = text.split(/(\s+)/)
  for (const w of words) {
    yield { type: 'text', delta: w }
    if (w.trim()) await sleep(18, signal)
  }
}

/**
 * A stand-in for the real models. It returns believable, deterministic output
 * so the whole builder can be designed and demoed before any model is wired in.
 */
export function createMockProvider(target: 'local' | 'cloud'): AIProvider {
  return {
    id: `mock-${target}`,
    model: target === 'local' ? 'Qwen2.5-Coder 1.5B (mock)' : 'Cloud model (mock)',
    target,
    available: async (online) => target === 'local' || online,
    run: (req, signal) => runMock(req, signal),
  }
}

async function* runMock(req: AgentRequest, signal: AbortSignal): AsyncGenerator<AgentEvent> {
  const firstPrompt = req.project.history.find((m) => m.role === 'user')?.text ?? req.prompt
  const bp = blueprintFor(firstPrompt, req.project.name)
  const files = filesFor(bp, firstPrompt)
  const pagePath = files[2].path

  if (req.task === 'build') {
    yield { type: 'rename', name: bp.name }
    yield { type: 'phase', phase: 'requirements', status: 'active' }
    await sleep(700, signal)
    yield { type: 'file', file: files[0] }
    yield { type: 'phase', phase: 'requirements', status: 'done' }
    yield { type: 'phase', phase: 'design', status: 'active' }
    await sleep(700, signal)
    yield { type: 'file', file: files[1] }
    yield { type: 'phase', phase: 'design', status: 'done' }
    yield { type: 'phase', phase: 'code', status: 'active' }
    await sleep(700, signal)
    yield { type: 'file', file: files[2] }
    yield {
      type: 'preview',
      preview: {
        route: bp.route,
        title: `${bp.name} ${bp.screen}`,
        subtitle: `Local ${bp.store} store · ${bp.items.length} ${bp.entities}`,
        items: bp.items,
      },
    }
    await sleep(400, signal)
    yield { type: 'file', file: files[3] }
    yield* stream(
      `I updated \`${pagePath}\` using your approved SRS and local ${bp.store} schema. ${cap(bp.entity)} records write to the local store with idempotent UUIDs and are marked for background sync.`,
      signal,
    )
    yield { type: 'bullets', items: [...bp.features, `Vitest unit tests: ${TEST_NAMES(bp).length}/${TEST_NAMES(bp).length} passing locally`] }
    await sleep(300, signal)
    yield {
      type: 'checkpoint',
      checkpoint: {
        title: `Phase 3 Checkpoint: ${bp.screen} UI Ready`,
        detail: 'Gitleaks & Trivy local scan passed · 0 vulnerabilities',
        actions: [
          { action: 'run-tests', label: 'Approve & Run CI Tests', primary: true },
          { action: 'request-revision', label: 'Request UI Revision' },
        ],
      },
    }
    return
  }

  if (req.task === 'revise') {
    yield { type: 'phase', phase: 'code', status: 'active' }
    await sleep(900, signal)
    const page = req.project.files.find((f) => f.kind === 'code') ?? files[2]
    yield {
      type: 'file',
      file: { ...page, content: `// Revision: ${req.prompt.replace(/\n/g, ' ')}\n${page.content.replace(/^\/\/ Revision:.*\n/, '')}` },
    }
    yield* stream(`Done. I revised \`${page.path}\` to match your request and kept the offline write path unchanged.`, signal)
    yield { type: 'bullets', items: [`Change: ${req.prompt.trim()}`, 'Preview refreshed', 'Local tests still passing'] }
    yield {
      type: 'checkpoint',
      checkpoint: {
        title: 'Revision ready',
        detail: 'Review the preview, then approve to run the test suite.',
        actions: [
          { action: 'run-tests', label: 'Approve & Run CI Tests', primary: true },
          { action: 'request-revision', label: 'Request UI Revision' },
        ],
      },
    }
    return
  }

  if (req.task === 'run-tests') {
    yield { type: 'phase', phase: 'code', status: 'done' }
    yield { type: 'phase', phase: 'tests', status: 'active' }
    await sleep(1200, signal)
    const names = TEST_NAMES(bp)
    yield { type: 'tests', results: names.map((name, i) => ({ name, status: 'pass', ms: 4 + ((i * 37) % 60) })) }
    yield { type: 'phase', phase: 'tests', status: 'done' }
    if (req.online) {
      yield* stream(`All ${names.length} tests passed locally and the cloud security scan found 0 issues.`, signal)
    } else {
      yield* stream(`All ${names.length} tests passed locally. You are offline, so I queued the cloud security scan to run when the connection returns.`, signal)
      yield { type: 'queue', item: { label: 'Cloud security scan', kind: 'security-scan' } }
    }
    yield {
      type: 'checkpoint',
      checkpoint: {
        title: `Phase 4 Checkpoint: ${names.length}/${names.length} Tests Passing`,
        detail: req.online ? 'Unit, integration and security checks green' : 'Local checks green · cloud scan queued',
        actions: [
          { action: 'deploy', label: 'Deploy & Build Pitch Deck', primary: true },
          { action: 'request-revision', label: 'Request Changes' },
        ],
      },
    }
    return
  }

  if (req.task === 'deploy') {
    yield { type: 'phase', phase: 'deploy', status: 'active' }
    await sleep(1000, signal)
    yield {
      type: 'file',
      file: {
        path: 'docs/pitch_deck.md',
        kind: 'doc',
        language: 'markdown',
        content: `# ${bp.name}\n\n## Problem\nConnectivity drops; work should not.\n\n## Solution\n${bp.name} ${bp.screen} keeps working offline and syncs later.\n\n## How it works\nLocal ${bp.store} store, idempotent writes, background sync.\n\n## Status\n${TEST_NAMES(bp).length} tests passing, Docker image ready.\n`,
      },
    }
    if (req.online) {
      yield { type: 'phase', phase: 'deploy', status: 'done' }
      yield* stream(`Built the Docker image and wrote \`docs/pitch_deck.md\`. The app is ready to deploy.`, signal)
    } else {
      yield* stream(`Built the Docker image locally and wrote \`docs/pitch_deck.md\`. Publishing needs the internet, so I queued the deploy.`, signal)
      yield { type: 'queue', item: { label: 'Deploy to cloud', kind: 'deploy' } }
    }
  }
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
