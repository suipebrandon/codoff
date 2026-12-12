import type { AIProvider } from './types'

/**
 * Placeholder for the cloud model (Claude or GPT) used when online.
 * Call it through a small backend so the API key never ships to the browser,
 * then map the model's structured output to AgentEvents like the mock does.
 */
export function createCloudProvider(): AIProvider {
  return {
    id: 'cloud',
    model: 'Cloud model',
    target: 'cloud',
    available: async () => false,
    // eslint-disable-next-line require-yield
    async *run() {
      throw new Error('Cloud provider is not configured yet')
    },
  }
}
