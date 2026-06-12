import { useState } from 'react'
import { useBookStore } from '../../store/useBookStore'
import { LANGUAGES } from '../../types'

export default function BookSettingsModal({ onClose }: { onClose: () => void }) {
  const project = useBookStore((s) => s.project)!
  const updateMeta = useBookStore((s) => s.updateMeta)

  const [title, setTitle] = useState(project.meta.title)
  const [author, setAuthor] = useState(project.meta.author)
  const [publisher, setPublisher] = useState(project.meta.publisher)
  const [language, setLanguage] = useState(project.meta.language)

  function save() {
    updateMeta({ title: title.trim() || 'Untitled Project', author: author.trim(), publisher: publisher.trim(), language })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-page overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-lg font-bold text-ink">Book Information</h2>
          <button onClick={onClose} className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition" aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <Field label="Book Title">
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Author Name">
            <input className="input" value={author} onChange={(e) => setAuthor(e.target.value)} />
          </Field>
          <Field label="Publisher">
            <input className="input" value={publisher} onChange={(e) => setPublisher(e.target.value)} />
          </Field>
          <Field label="Language">
            <select className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </Field>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-6 py-4">
          <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 transition">Cancel</button>
          <button onClick={save} className="rounded-lg bg-accent-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600">Save</button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
      {children}
    </label>
  )
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  )
}
