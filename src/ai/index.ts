import { route } from './router'
import type { AgentEvent, AgentRequest, ModelRoute } from './types'

export type * from './types'

/** Runs one request through the router and streams its events, starting with the route taken. */
export async function* runAgent(req: AgentRequest, signal: AbortSignal): AsyncGenerator<AgentEvent> {
  const { provider, route: r } = await route(req)
  yield { type: 'route', route: r satisfies ModelRoute }
  yield* provider.run(req, signal)
}
