import { useEffect, useRef, useState } from 'react'
import { useBookStore } from '../../store/useBookStore'
import type { SaveStatus } from '../../store/useBookStore'

interface TopBarProps {
  onOpenExport: () => void
  onOpenBookSettings: () => void
  onCloseProject: () => void
}

export default function TopBar({ onOpenExport, onOpenBookSettings, onCloseProject }: TopBarProps) {
  const project = useBookStore((s) => s.project)
  const saveStatus = useBookStore((s) => s.saveStatus)
  const isPreviewMode = useBookStore((s) => s.isPreviewMode)
  const togglePreview = useBookStore((s) => s.togglePreview)
  const activePageId = useBookStore((s) => s.activePageId)
  const addChapter = useBookStore((s) => s.addChapter)
  const addPage = useBookStore((s) => s.addPage)
  const persist = useBookStore((s) => s.persist)

  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  if (!project) return null

  const currentChapter = project.chapters.find((c) =>
    c.pageIds.includes(activePageId || '')
  ) || project.chapters[0]

  function toggle(menu: string) {
    setOpenMenu((m) => (m === menu ? null : menu))
  }

  return (
    <div ref={containerRef} className="flex items-center justify-between border-b border-gray-200 bg-white px-3 py-1.5">
      {/* Left: brand + menus */}
      <div className="flex items-center gap-1">
        <div className="mr-2 flex items-center gap-2 pr-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-500 text-white">
            <BookIcon size={14} />
          </div>
          <span className="text-sm font-extrabold text-ink">BookForge</span>
        </div>

        <MenuButton label="File" open={openMenu === 'file'} onClick={() => toggle('file')}>
          <MenuItem onClick={() => { onCloseProject(); setOpenMenu(null) }}>Back to Dashboard</MenuItem>
          <MenuItem onClick={() => { persist(); setOpenMenu(null) }}>Save Project</MenuItem>
          <MenuItem onClick={() => { onOpenBookSettings(); setOpenMenu(null) }}>Book Information…</MenuItem>
          <Divider />
          <MenuItem onClick={() => { onOpenExport(); setOpenMenu(null) }}>Export PDF…</MenuItem>
        </MenuButton>

        <MenuButton label="Edit" open={openMenu === 'edit'} onClick={() => toggle('edit')}>
          <MenuItem onClick={() => { document.execCommand('undo'); setOpenMenu(null) }}>Undo</MenuItem>
          <MenuItem onClick={() => { document.execCommand('redo'); setOpenMenu(null) }}>Redo</MenuItem>
        </MenuButton>

        <MenuButton label="View" open={openMenu === 'view'} onClick={() => toggle('view')}>
          <MenuItem onClick={() => { togglePreview(); setOpenMenu(null) }}>
            {isPreviewMode ? '✓ Preview Mode' : 'Enter Preview Mode'}
          </MenuItem>
        </MenuButton>

        <MenuButton label="Insert" open={openMenu === 'insert'} onClick={() => toggle('insert')}>
          <MenuItem onClick={() => { addChapter(); setOpenMenu(null) }}>New Chapter</MenuItem>
          <MenuItem onClick={() => { if (currentChapter) addPage(currentChapter.id, activePageId || undefined); setOpenMenu(null) }}>New Page</MenuItem>
        </MenuButton>

        <MenuButton label="Format" open={openMenu === 'format'} onClick={() => toggle('format')}>
          <MenuItem onClick={() => { onOpenBookSettings(); setOpenMenu(null) }}>Book Information…</MenuItem>
        </MenuButton>

        <MenuButton label="Export" open={openMenu === 'export'} onClick={() => toggle('export')}>
          <MenuItem onClick={() => { onOpenExport(); setOpenMenu(null) }}>Export as PDF…</MenuItem>
        </MenuButton>
      </div>

      {/* Right: quick actions + save status */}
      <div className="flex items-center gap-2">
        <SaveIndicator status={saveStatus} />
        <div className="mx-1 h-5 w-px bg-gray-200" />
        <QuickButton title="New Page" onClick={() => currentChapter && addPage(currentChapter.id, activePageId || undefined)}>
          <PlusIcon />
        </QuickButton>
        <QuickButton title="Save" onClick={() => persist()}>
          <SaveIcon />
        </QuickButton>
        <QuickButton title={isPreviewMode ? 'Exit Preview' : 'Preview'} onClick={togglePreview} active={isPreviewMode}>
          <EyeIcon />
        </QuickButton>
        <button
          onClick={onOpenExport}
          className="ml-1 flex items-center gap-1.5 rounded-lg bg-accent-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-accent-600"
        >
          <ExportIcon />
          Export PDF
        </button>
      </div>
    </div>
  )
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === 'idle') return null
  return (
    <div className="flex items-center gap-1.5 text-xs text-gray-400">
      {status === 'saving' ? (
        <>
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
          Saving…
        </>
      ) : (
        <>
          <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
          Saved
        </>
      )}
    </div>
  )
}

function MenuButton({ label, open, onClick, children }: { label: string; open: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <div className="relative">
      <button
        onClick={onClick}
        className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition ${open ? 'bg-gray-100 text-ink' : 'text-gray-600 hover:bg-gray-50'}`}
      >
        {label}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 w-56 rounded-lg border border-gray-100 bg-white py-1 shadow-page">
          {children}
        </div>
      )}
    </div>
  )
}

function MenuItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="block w-full px-3 py-1.5 text-left text-sm text-gray-600 transition hover:bg-gray-50 hover:text-ink">
      {children}
    </button>
  )
}

function Divider() {
  return <div className="my-1 h-px bg-gray-100" />
}

function QuickButton({ children, onClick, title, active }: { children: React.ReactNode; onClick: () => void; title: string; active?: boolean }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-md transition ${active ? 'bg-accent-100 text-accent-700' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'}`}
    >
      {children}
    </button>
  )
}

function BookIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}
function PlusIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg> }
function SaveIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></svg> }
function EyeIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg> }
function ExportIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg> }
