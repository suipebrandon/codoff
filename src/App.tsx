import { useEffect, useState } from 'react'
import Landing from './pages/Landing'
import WorkspaceStart from './pages/WorkspaceStart'
import Builder from './pages/Builder'
import { useStore } from './state/store'

/** Routes on the URL hash: #home, #features, #how-it-works, #workspace, #project. */
export type Route = 'home' | 'features' | 'how-it-works' | 'workspace' | 'project'
const ROUTES: Route[] = ['home', 'features', 'how-it-works', 'workspace', 'project']

const read = (): Route => {
  const h = location.hash.slice(1) as Route
  return ROUTES.includes(h) ? h : 'home'
}

export function go(route: Route) {
  if (location.hash.slice(1) === route) window.dispatchEvent(new HashChangeEvent('hashchange'))
  else location.hash = route
}

export default function App() {
  const [route, setRoute] = useState<Route>(read)
  const { current } = useStore()

  useEffect(() => {
    const on = () => setRoute(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  if (route === 'project' && current) return <Builder />
  if (route === 'workspace' || route === 'project') return <WorkspaceStart />
  return <Landing section={route} />
}
