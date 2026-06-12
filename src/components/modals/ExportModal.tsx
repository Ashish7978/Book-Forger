import { useState } from 'react'
import { useBookStore } from '../../store/useBookStore'
import { exportToPDF, type ExportScope } from '../../utils/pdfExport'
import { computePageNumbers } from '../../utils/project'

export default function ExportModal({ onClose }: { onClose: () => void }) {
  const project = useBookStore((s) => s.project)!
  const activePageId = useBookStore((s) => s.activePageId)
  const [scope, setScope] = useState<ExportScope>('all')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(activePageId ? [activePageId] : []))
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })

  const pageNumbers = computePageNumbers(project)

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleExport() {
    setExporting(true)
    try {
      await exportToPDF({
        project,
        scope,
        currentPageId: activePageId || undefined,
        selectedPageIds: Array.from(selectedIds),
        onProgress: (current, total) => setProgress({ current, total }),
      })
      onClose()
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-page overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">Export to PDF</h2>
            <p className="text-sm text-gray-500">{project.meta.title || 'Untitled Project'}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition" aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <ScopeButton label="Current Page" active={scope === 'current'} onClick={() => setScope('current')} />
            <ScopeButton label="Selected Pages" active={scope === 'selected'} onClick={() => setScope('selected')} />
            <ScopeButton label="Entire Book" active={scope === 'all'} onClick={() => setScope('all')} />
          </div>

          {scope === 'selected' && (
            <div className="max-h-64 overflow-y-auto rounded-xl border border-gray-100 p-2">
              {project.pageOrder.map((id) => {
                const page = project.pages[id]
                const chapter = project.chapters.find((c) => c.id === page.chapterId)
                const label = page.type === 'cover' ? 'Cover' : `Page ${pageNumbers[id] || ''} — ${chapter?.title || ''}`
                return (
                  <label key={id} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(id)}
                      onChange={() => toggleSelected(id)}
                      className="h-4 w-4 rounded border-gray-300 text-accent-500 focus:ring-accent-300"
                    />
                    <span className="text-sm text-ink truncate">{label}</span>
                  </label>
                )
              })}
            </div>
          )}

          <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            The export preserves layout, images, fonts, headers, footers and page numbers exactly as shown in the editor — including full Unicode text for Indic and other scripts.
          </div>

          {exporting && (
            <div>
              <div className="mb-1 flex justify-between text-xs text-gray-500">
                <span>Rendering pages…</span>
                <span>{progress.current} / {progress.total}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full bg-accent-500 transition-all"
                  style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-6 py-4">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 transition" disabled={exporting}>
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={exporting || (scope === 'selected' && selectedIds.size === 0)}
            className="rounded-lg bg-accent-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {exporting ? 'Exporting…' : 'Export PDF'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ScopeButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${
        active ? 'border-accent-500 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
      }`}
    >
      {label}
    </button>
  )
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  )
}
