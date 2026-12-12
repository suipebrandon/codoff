import type { AgentEvent, AgentRequest, AIProvider } from './types'
import { appConfig } from '../config/env'

/**
 * Local model through Ollama (https://ollama.com), e.g. qwen2.5-coder:1.5b.
 * Configure its base URL and model with VITE_OLLAMA_URL and VITE_OLLAMA_MODEL.
 *
 * Ollama must allow the app's origin: start it with OLLAMA_ORIGINS="*" (or the app's URL).
 * Today this streams plain text only. Producing files, previews and tests means asking the
 * model for structured output (JSON or tool calls) and mapping it to AgentEvents here.
 */
export function createOllamaProvider(opts: { baseUrl?: string; model?: string } = {}): AIProvider {
  const baseUrl = opts.baseUrl ?? appConfig.ollamaUrl
  const model = opts.model ?? appConfig.ollamaModel
  return {
    id: 'ollama',
    model,
    target: 'local',
    async available() {
      try {
        const r = await fetch(`${baseUrl}/api/tags`)
        return r.ok
      } catch {
        return false
      }
    },
    run: (req, signal) => runOllama(baseUrl, model, req, signal),
  }
}

async function* runOllama(baseUrl: string, model: string, req: AgentRequest, signal: AbortSignal): AsyncGenerator<AgentEvent> {
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: true,
      messages: [
        { role: 'system', content: 'You are CODOFF, an offline-first software engineering assistant.' },
        ...req.project.history.map((m) => ({ role: m.role, content: m.text })),
        { role: 'user', content: req.prompt },
      ],
    }),
  })
  if (!res.ok || !res.body) {
    yield { type: 'error', message: `Ollama returned ${res.status}` }
    return
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.trim()) continue
      const chunk = JSON.parse(line) as { message?: { content?: string } }
      if (chunk.message?.content) yield { type: 'text', delta: chunk.message.content }
    }
  }
}
