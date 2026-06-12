import Dashboard from './components/dashboard/Dashboard'
import Workspace from './components/layout/Workspace'
import { useBookStore } from './store/useBookStore'

export default function App() {
  const project = useBookStore((s) => s.project)

  return project ? <Workspace /> : <Dashboard />
}
