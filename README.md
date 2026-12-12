# CODOFF: web app builder (MVP 1)

A Lovable-style AI app builder that works online or offline, built from the CODOFF Figma file.
The AI replies are mocked for now; the seam for real models is ready.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # static build in dist/
npm run build:single # one self-contained index.html in dist-single/
```

Everything (fonts included) is bundled locally, so the app runs with no internet once installed.

## Screens (from Figma)

| Route | Screen |
| --- | --- |
| `#home` | Landing page (hero, why, core features, how it works, footer) |
| `#workspace` | "What would you like to build?" prompt screen |
| `#project` | Builder: SDLC sidebar, chat with the agent, Preview / Code / Docs / Tests panel, offline task queue |

Click "Hybrid System · Online" in the builder header to simulate going offline. Cloud-only work
(security scan, deploy, GitHub push) is then queued and syncs when you go back online.

## Plugging in models

```
src/ai/types.ts          the contract: AgentRequest in, a stream of AgentEvents out
src/ai/router.ts         hybrid router: picks local or cloud per request (offline -> local)
src/ai/config.ts         which providers are used (mocks today)
src/ai/mock/             the mock agent and its project templates
src/ai/ollamaProvider.ts local Qwen2.5-Coder via Ollama (streams text; ready to register)
src/ai/cloudProvider.ts  placeholder for Claude / GPT behind a small backend
```

To use Ollama: `ollama pull qwen2.5-coder:1.5b`, start it with `OLLAMA_ORIGINS="*"`, then in
`src/ai/config.ts` set `local: createOllamaProvider()`. The UI does not change. The next step is having
the model return structured output (files, preview, tests) and mapping it to AgentEvents.

## Notes

- Display font: the design uses Aquire Bold, which is not on Google Fonts or npm, so Orbitron stands in.
  Aquire is used automatically if it is installed; to ship it, add its files and a `src: url()` in `src/index.css`.
- Icons are from lucide-react, matched to the Figma icons.
- Projects are saved in the browser's localStorage.
