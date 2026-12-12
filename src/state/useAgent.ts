import { useCallback, useRef, useState } from 'react'
import { runAgent, type AgentTask } from '../ai'
import { uid, useStore } from './store'

/** Sends a task to the AI layer and applies every streamed event to the current project. */
export function useAgent() {
  const { current, dispatch, online } = useStore()
  const [busy, setBusy] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const send = useCallback(
    async (task: AgentTask, prompt: string, userText?: string) => {
      if (!current || busy) return
      const history = current.messages.map((m) => ({ role: m.role, text: m.text }))
      if (userText !== '') {
        dispatch({ type: 'addMessage', message: { id: uid(), role: 'user', text: userText ?? prompt, at: Date.now() } })
      }
      const id = uid()
      dispatch({ type: 'addMessage', message: { id, role: 'assistant', text: '', at: Date.now(), streaming: true } })
      setBusy(true)
      const ac = new AbortController()
      abortRef.current = ac
      try {
        const events = runAgent(
          {
            task,
            prompt,
            intent: current.intent,
            online,
            project: {
              name: current.name,
              files: current.files,
              preview: current.preview,
              phases: current.phases,
              history: [...history, { role: 'user', text: prompt }],
            },
          },
          ac.signal,
        )
        for await (const ev of events) {
          switch (ev.type) {
            case 'route':
              dispatch({ type: 'patchMessage', id, patch: { route: ev.route } })
              break
            case 'text':
              dispatch({ type: 'patchMessage', id, patch: (m) => ({ text: m.text + ev.delta }) })
              break
            case 'bullets':
              dispatch({ type: 'patchMessage', id, patch: { bullets: ev.items } })
              break
            case 'checkpoint':
              dispatch({ type: 'patchMessage', id, patch: { checkpoint: ev.checkpoint } })
              break
            case 'phase':
              dispatch({ type: 'patchProject', patch: (p) => ({ phases: { ...p.phases, [ev.phase]: ev.status } }) })
              break
            case 'file':
              dispatch({
                type: 'patchProject',
                patch: (p) => ({
                  files: p.files.some((f) => f.path === ev.file.path)
                    ? p.files.map((f) => (f.path === ev.file.path ? ev.file : f))
                    : [...p.files, ev.file],
                }),
              })
              break
            case 'preview':
              dispatch({ type: 'patchProject', patch: { preview: ev.preview } })
              break
            case 'tests':
              dispatch({ type: 'patchProject', patch: { tests: ev.results } })
              break
            case 'queue':
              dispatch({
                type: 'patchProject',
                patch: (p) => ({ queue: [...p.queue, { ...ev.item, id: uid(), createdAt: Date.now() }] }),
              })
              break
            case 'rename':
              dispatch({ type: 'patchProject', patch: { name: ev.name } })
              break
            case 'error':
              dispatch({ type: 'patchMessage', id, patch: { error: ev.message } })
              break
          }
        }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') {
          dispatch({ type: 'patchMessage', id, patch: { error: (e as Error).message } })
        }
      } finally {
        dispatch({ type: 'patchMessage', id, patch: { streaming: false } })
        setBusy(false)
      }
    },
    [current, busy, dispatch, online],
  )

  const stop = useCallback(() => abortRef.current?.abort(), [])

  return { send, stop, busy }
}
