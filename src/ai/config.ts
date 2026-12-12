import { appConfig } from '../config/env'
import { createCloudProvider } from './cloudProvider'
import { createMockProvider } from './mock/mockProvider'
import { createOllamaProvider } from './ollamaProvider'
import type { AIProvider } from './types'

/**
 * Choose providers through .env.local. The cloud adapter is still a placeholder.
 */
const useMockProviders = appConfig.aiProvider === 'mock'

export const providers: { local: AIProvider; cloud: AIProvider } = {
  local: useMockProviders ? createMockProvider('local') : createOllamaProvider(),
  cloud: useMockProviders ? createMockProvider('cloud') : createCloudProvider(),
}
