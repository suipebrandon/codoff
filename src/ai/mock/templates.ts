import type { PreviewItem, ProjectFile } from '../types'

/** Canned project blueprints the mock agent fills in from the prompt. */
export interface Blueprint {
  name: string
  screen: string
  route: string
  entity: string
  entities: string
  store: string
  items: PreviewItem[]
  features: string[]
  requirements: string[]
}

interface Domain {
  match: RegExp
  name: string
  screens: { match?: RegExp; screen: string; route: string; entity: string; entities: string; items: PreviewItem[] }[]
  features: string[]
  requirements: string[]
}

const DOMAINS: Domain[] = [
  {
    match: /clinic|patient|health|medical|hospital|appointment|doctor|nurse/i,
    name: 'ClinicSync',
    screens: [
      {
        match: /appointment|booking|schedul/i,
        screen: 'Appointments',
        route: 'appointments',
        entity: 'appointment',
        entities: 'appointments today',
        items: [
          { title: 'Ndi, P. · General consult', meta: 'Saved locally · 08:30', status: 'done' },
          { title: 'Ewane, J. · Antenatal visit', meta: 'Queued for sync · 09:45', status: 'pending' },
          { title: 'Tabi, R. · Lab follow-up', meta: 'Queued for sync · 11:00', status: 'pending' },
        ],
      },
      {
        screen: 'Patient Queue',
        route: 'queue',
        entity: 'patient',
        entities: 'patients waiting',
        items: [
          { title: 'Ambe, N. · Triage High', meta: 'Saved locally · 09:14', status: 'done' },
          { title: 'Fonkeng, M. · Routine', meta: 'Queued for sync · 09:22', status: 'pending' },
          { title: 'Nkeng, L. · Routine', meta: 'Queued for sync · 09:31', status: 'pending' },
        ],
      },
    ],
    features: ['Offline intake form with priority triage tag', 'Local SQLite persistence + conflict-free revision check'],
    requirements: [
      'Nurses can register arrivals with no internet connection.',
      'Records are stored in a local SQLite database with idempotent UUIDs.',
      'Pending records sync automatically when the connection returns.',
      'Each record shows whether it is saved locally or queued for sync.',
    ],
  },
  {
    match: /shop|store|e-?commerce|market|sell|product|inventory|order/i,
    name: 'MarketHub',
    screens: [
      {
        screen: 'Orders',
        route: 'orders',
        entity: 'order',
        entities: 'open orders',
        items: [
          { title: '#1042 · 3 × Plantain chips', meta: 'Saved locally · 10:02', status: 'done' },
          { title: '#1043 · 1 × Palm oil 5L', meta: 'Queued for sync · 10:17', status: 'pending' },
          { title: '#1044 · 2 × Garri 2kg', meta: 'Queued for sync · 10:40', status: 'pending' },
        ],
      },
    ],
    features: ['Offline order capture with stock check', 'Mobile money receipt stored locally until sync'],
    requirements: [
      'Sellers can record orders with no internet connection.',
      'Stock levels update locally and reconcile on sync.',
      'Receipts can be shared once the device is online.',
    ],
  },
  {
    match: /school|student|course|class|learn|teacher|exam|grade/i,
    name: 'CampusLink',
    screens: [
      {
        screen: 'Attendance',
        route: 'attendance',
        entity: 'student',
        entities: 'students present',
        items: [
          { title: 'Mbah, C. · Level 400', meta: 'Saved locally · 07:55', status: 'done' },
          { title: 'Etta, G. · Level 400', meta: 'Queued for sync · 08:02', status: 'pending' },
          { title: 'Fru, A. · Level 300', meta: 'Queued for sync · 08:05', status: 'pending' },
        ],
      },
    ],
    features: ['Offline roll call with QR check-in', 'Local grade book with sync history'],
    requirements: [
      'Lecturers can take attendance with no internet connection.',
      'Attendance is stored locally and synced to the faculty server.',
      'Students can see their own attendance record.',
    ],
  },
]

const FALLBACK: Domain = {
  match: /.*/,
  name: 'TaskFlow',
  screens: [
    {
      screen: 'Tasks',
      route: 'tasks',
      entity: 'task',
      entities: 'tasks open',
      items: [
        { title: 'Draft project brief', meta: 'Saved locally · 09:00', status: 'done' },
        { title: 'Review wireframes', meta: 'Queued for sync · 10:30', status: 'pending' },
        { title: 'Plan sprint 2', meta: 'Queued for sync · 14:00', status: 'pending' },
      ],
    },
  ],
  features: ['Offline task list with priorities', 'Local persistence with background sync'],
  requirements: [
    'Users can create and complete tasks with no internet connection.',
    'Tasks are stored locally and synced when online.',
  ],
}

/** Picks a product name: a CamelCase word in the prompt (e.g. "ClinicSync") wins. */
function nameFrom(prompt: string, fallback: string): string {
  const camel = prompt.match(/\b([A-Z][a-z]+[A-Z][A-Za-z]+)\b/)
  return camel ? camel[1] : fallback
}

export function blueprintFor(prompt: string, currentName?: string): Blueprint {
  const domain = DOMAINS.find((d) => d.match.test(prompt)) ?? FALLBACK
  const screen = domain.screens.find((s) => s.match?.test(prompt)) ?? domain.screens[domain.screens.length - 1]
  return {
    name: currentName && currentName !== 'Untitled project' ? currentName : nameFrom(prompt, domain.name),
    screen: screen.screen,
    route: screen.route,
    entity: screen.entity,
    entities: screen.entities,
    store: 'SQLite',
    items: screen.items,
    features: domain.features,
    requirements: domain.requirements,
  }
}

const pascal = (s: string) => s.replace(/(^|\s)(\w)/g, (_, __, c: string) => c.toUpperCase()).replace(/\s/g, '')

export function filesFor(bp: Blueprint, prompt: string): ProjectFile[] {
  const component = pascal(bp.screen)
  return [
    {
      path: 'docs/SRS_v1.md',
      kind: 'doc',
      language: 'markdown',
      content: `# ${bp.name}: Software Requirements Specification (v1)

## 1. Purpose
${prompt.trim()}

## 2. Functional requirements
${bp.requirements.map((r, i) => `FR-${i + 1}. ${r}`).join('\n')}

## 3. Non-functional requirements
NFR-1. Works fully offline; network is optional.
NFR-2. Runs on a laptop with 8 GB RAM and no GPU.
NFR-3. Every write is idempotent so a retry never duplicates data.

## 4. Primary screen
/${bp.route}: ${bp.name} ${bp.screen}
`,
    },
    {
      path: 'docs/architecture.mmd',
      kind: 'diagram',
      language: 'mermaid',
      content: `flowchart LR
  UI[${bp.screen} screen] --> Store[(Local ${bp.store})]
  Store --> Sync{Online?}
  Sync -- yes --> API[Cloud API]
  Sync -- no --> Queue[Offline queue]
  Queue -- reconnect --> API
`,
    },
    {
      path: `src/app/${bp.route}/page.tsx`,
      kind: 'code',
      language: 'tsx',
      content: `import { useLiveQuery } from '@/lib/db'
import { enqueueSync } from '@/lib/sync'
import { randomUUID } from '@/lib/id'

export default function ${component}Page() {
  const ${bp.entity}s = useLiveQuery('SELECT * FROM ${bp.entity}s ORDER BY created_at')

  async function add(${bp.entity}: { name: string; tag: string }) {
    const id = randomUUID() // idempotent: retries reuse the same id
    await db.run('INSERT OR IGNORE INTO ${bp.entity}s (id, name, tag, synced) VALUES (?, ?, ?, 0)',
      [id, ${bp.entity}.name, ${bp.entity}.tag])
    enqueueSync('${bp.entity}s', id)
  }

  return (
    <main>
      <h1>${bp.name} ${bp.screen}</h1>
      <p>Local ${bp.store} store · {${bp.entity}s.length} ${bp.entities}</p>
      <ul>
        {${bp.entity}s.map((row) => (
          <li key={row.id}>
            {row.name} · {row.tag}
            <span>{row.synced ? 'Done' : 'Pending'}</span>
          </li>
        ))}
      </ul>
    </main>
  )
}
`,
    },
    {
      path: 'Dockerfile',
      kind: 'config',
      language: 'dockerfile',
      content: `FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
`,
    },
  ]
}

export const TEST_NAMES = (bp: Blueprint) => [
  `${bp.screen} renders ${bp.entities}`,
  `adds a ${bp.entity} while offline`,
  `writes ${bp.entity}s to local ${bp.store}`,
  'reuses the same UUID on retry',
  'marks new records as pending sync',
  'syncs pending records on reconnect',
  'resolves revision conflicts',
  'shows Done badge after sync',
  'shows Pending badge before sync',
  'keeps data after reload',
  'rejects empty names',
  'no secrets in source (Gitleaks)',
]
