import { useEffect, useState } from 'react'
import {
  deleteProject,
  duplicateProject,
  listProjects,
  loadProject,
  renameProject,
  type ProjectRecord,
} from '../../db/database'
import { useBookStore } from '../../store/useBookStore'
import NewProjectModal from '../modals/NewProjectModal'

export default function Dashboard() {
  const [projects, setProjects] = useState<ProjectRecord[]>([])
  const [showNewProject, setShowNewProject] = useState(false)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [loading, setLoading] = useState(true)
  const setProject = useBookStore((s) => s.setProject)

  async function refresh() {
    setLoading(true)
    const list = await listProjects()
    setProjects(list)
    setLoading(false)
  }

  useEffect(() => {
    refresh()
  }, [])

  async function handleOpen(id: string) {
    const project = await loadProject(id)
    if (project) setProject(project)
  }

  async function handleDuplicate(id: string) {
    await duplicateProject(id)
    refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this project? This cannot be undone.')) return
    await deleteProject(id)
    refresh()
  }

  function startRename(p: ProjectRecord) {
    setRenamingId(p.id)
    setRenameValue(p.name)
  }

  async function commitRename(id: string) {
    if (renameValue.trim()) {
      await renameProject(id, renameValue.trim())
    }
    setRenamingId(null)
    refresh()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-canvas via-canvas to-accent-50/40">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-gray-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500 text-white shadow-sm">
              <BookIcon />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-ink">BookForge</h1>
              <p className="-mt-0.5 text-xs text-gray-400">Create books, magazines, newsletters &amp; publications with ease</p>
            </div>
          </div>
          <button
            onClick={() => setShowNewProject(true)}
            className="flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600"
          >
            <PlusIcon />
            New Project
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {loading ? (
          <div className="py-24 text-center text-gray-400">Loading projects…</div>
        ) : projects.length === 0 ? (
          <EmptyState onCreate={() => setShowNewProject(true)} />
        ) : (
          <>
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-gray-400">Your Projects</h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-panel transition hover:-translate-y-0.5 hover:shadow-page"
                >
                  <button
                    onClick={() => handleOpen(p.id)}
                    className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-3 border-b border-gray-100 bg-gradient-to-br from-accent-50 to-white p-6 text-center"
                  >
                    <div className="flex h-16 w-12 items-center justify-center rounded shadow-sm bg-white border border-gray-100">
                      <BookIcon className="text-accent-400" />
                    </div>
                    <div className="line-clamp-2 text-sm font-bold text-ink">{p.data.meta.title || 'Untitled Project'}</div>
                    <div className="text-xs text-gray-400">{p.data.meta.author || 'Unknown Author'}</div>
                  </button>

                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    {renamingId === p.id ? (
                      <input
                        autoFocus
                        className="input !py-1 text-xs"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => commitRename(p.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(p.id)
                          if (e.key === 'Escape') setRenamingId(null)
                        }}
                      />
                    ) : (
                      <div className="text-xs text-gray-400">
                        Updated {new Date(p.updatedAt).toLocaleDateString()}
                      </div>
                    )}
                    <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                      <IconButton title="Rename" onClick={() => startRename(p)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton title="Duplicate" onClick={() => handleDuplicate(p.id)}>
                        <CopyIcon />
                      </IconButton>
                      <IconButton title="Delete" onClick={() => handleDelete(p.id)} danger>
                        <TrashIcon />
                      </IconButton>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {showNewProject && (
        <NewProjectModal onClose={() => setShowNewProject(false)} onCreated={() => setShowNewProject(false)} />
      )}
    </div>
  )
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-gray-300 bg-white/60 py-24 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-50 text-accent-500">
        <BookIcon size={28} />
      </div>
      <h3 className="text-lg font-bold text-ink">No projects yet</h3>
      <p className="mt-1 max-w-sm text-sm text-gray-500">
        Start crafting your first book, magazine, journal, or newsletter. Everything is saved locally in your browser.
      </p>
      <button
        onClick={onCreate}
        className="mt-6 flex items-center gap-2 rounded-lg bg-accent-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600"
      >
        <PlusIcon />
        Create your first project
      </button>
    </div>
  )
}

function IconButton({ children, onClick, title, danger }: { children: React.ReactNode; onClick: () => void; title: string; danger?: boolean }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`rounded-md p-1.5 transition ${
        danger ? 'text-gray-400 hover:bg-red-50 hover:text-red-500' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
      }`}
    >
      {children}
    </button>
  )
}

function BookIcon({ className = '', size = 18 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  )
}
