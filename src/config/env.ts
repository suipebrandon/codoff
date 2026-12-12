type AIProviderMode = 'mock' | 'ollama' | 'hybrid'

interface AppConfig {
  aiProvider: AIProviderMode
  ollamaUrl: string
  ollamaModel: string
  cloudProxyUrl: string
  routerForceOffline: boolean
  appName: string
}

function readText(value: string | undefined, key: string, fallback: string): string {
  const text = value?.trim() || fallback
  if ([...text].some((character) => {
    const code = character.charCodeAt(0)
    return code < 32 || code === 127
  })) {
    throw new Error(`Invalid ${key}: control characters are not allowed.`)
  }
  return text
}

function readUrl(value: string | undefined, key: string, fallback: string): string {
  const text = readText(value, key, fallback)
  let url: URL
  try {
    url = new URL(text)
  } catch {
    throw new Error(`Invalid ${key} "${text}": expected an absolute HTTP(S) URL.`)
  }
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(`Invalid ${key} "${text}": expected an HTTP(S) URL without credentials, query, or fragment.`)
  }
  return url.toString().replace(/\/+$/, '')
}

function readAIProvider(value: string | undefined): AIProviderMode {
  const provider = value?.trim() || 'mock'
  if (provider === 'mock' || provider === 'ollama' || provider === 'hybrid') return provider
  throw new Error(`Invalid VITE_AI_PROVIDER "${provider}": expected "mock", "ollama", or "hybrid".`)
}

function readBoolean(value: string | undefined, key: string, fallback: boolean): boolean {
  const boolean = value?.trim().toLowerCase()
  if (!boolean) return fallback
  if (boolean === 'true') return true
  if (boolean === 'false') return false
  throw new Error(`Invalid ${key} "${value}": expected "true" or "false".`)
}

export const appConfig: AppConfig = {
  aiProvider: readAIProvider(import.meta.env.VITE_AI_PROVIDER),
  ollamaUrl: readUrl(import.meta.env.VITE_OLLAMA_URL, 'VITE_OLLAMA_URL', 'http://localhost:11434'),
  ollamaModel: readText(import.meta.env.VITE_OLLAMA_MODEL, 'VITE_OLLAMA_MODEL', 'qwen2.5-coder:1.5b'),
  cloudProxyUrl: readUrl(import.meta.env.VITE_CLOUD_PROXY_URL, 'VITE_CLOUD_PROXY_URL', 'http://localhost:8787'),
  routerForceOffline: readBoolean(import.meta.env.VITE_ROUTER_FORCE_OFFLINE, 'VITE_ROUTER_FORCE_OFFLINE', false),
  appName: readText(import.meta.env.VITE_APP_NAME, 'VITE_APP_NAME', 'CODOFF'),
}
