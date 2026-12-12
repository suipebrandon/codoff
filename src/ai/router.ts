import { providers } from './config'
import { appConfig } from '../config/env'
import type { AgentRequest, AIProvider, ModelRoute } from './types'

/**
 * The hybrid router: decides, per request, whether the local or the cloud model answers.
 * This is where the project's routing research plugs in. Today's rule:
 *  - offline: always local
 *  - online: heavy work (a whole new build, deployment) goes to the cloud if it is available
 *  - everything else stays local, which is faster and costs no data
 */
export async function route(req: AgentRequest): Promise<{ provider: AIProvider; route: ModelRoute }> {
  const heavy = req.task === 'build' || req.task === 'deploy'
  const online = req.online && !appConfig.routerForceOffline
  const { local, cloud } = providers
  if (online && appConfig.aiProvider !== 'ollama' && heavy && (await cloud.available(true))) {
    return { provider: cloud, route: { target: 'cloud', model: cloud.model, reason: 'Online, complex task' } }
  }
  const reason = !online
    ? 'Offline'
    : appConfig.aiProvider === 'ollama'
      ? 'Ollama provider selected'
      : heavy
        ? 'Cloud unavailable, using local'
        : 'Routine task'
  return { provider: local, route: { target: 'local', model: local.model, reason } }
}
