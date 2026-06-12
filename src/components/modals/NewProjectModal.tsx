import { useState } from 'react'
import type { LayoutType, PageSize } from '../../types'
import { LANGUAGES } from '../../types'
import { createNewProject } from '../../utils/project'
import { saveProject } from '../../db/database'
import { useBookStore } from '../../store/useBookStore'

interface NewProjectModalProps {
  onClose: () => void
  onCreated: () => void
}

const STEPS = ['Book Information', 'Page Setup', 'Layout Type']

export default function NewProjectModal({ onClose, onCreated }: NewProjectModalProps) {
  const [step, setStep] = useState(0)
  const setProject = useBookStore((s) => s.setProject)

  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [publisher, setPublisher] = useState('')
  const [language, setLanguage] = useState('English')

  const [pageSize, setPageSize] = useState<PageSize>('A4')
  const [customWidth, setCustomWidth] = useState(210)
  const [customHeight, setCustomHeight] = useState(297)

  const [layoutType, setLayoutType] = useState<LayoutType>('single')

  const canProceedStep0 = title.trim().length > 0
  const canProceedStep1 = pageSize !== 'Custom' || (customWidth > 0 && customHeight > 0)

  async function handleCreate() {
    const project = createNewProject(
      { title: title.trim(), author: author.trim(), publisher: publisher.trim(), language },
      {
        pageSize,
        customWidthMm: customWidth,
        customHeightMm: customHeight,
        layoutType,
      }
    )
    await saveProject(project)
    setProject(project)
    onCreated()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-page overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">Create New Project</h2>
            <p className="text-sm text-gray-500">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex gap-2 px-6 pt-4">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-accent-500' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>

        {/* Body */}
        <div className="px-6 py-6 min-h-[280px]">
          {step === 0 && (
            <div className="space-y-4">
              <Field label="Book Title" required>
                <input
                  autoFocus
                  className="input"
                  placeholder="e.g. The Silent Horizon"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Field>
              <Field label="Author Name">
                <input
                  className="input"
                  placeholder="e.g. Jane Doe"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                />
              </Field>
              <Field label="Publisher">
                <input
                  className="input"
                  placeholder="e.g. Horizon Press"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                />
              </Field>
              <Field label="Language">
                <select className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <Field label="Page Size">
                <div className="grid grid-cols-4 gap-3">
                  {(['A4', 'A5', 'Letter', 'Custom'] as PageSize[]).map((size) => (
                    <button
                      key={size}
                      onClick={() => setPageSize(size)}
                      className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${
                        pageSize === size
                          ? 'border-accent-500 bg-accent-50 text-accent-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </Field>

              {pageSize === 'Custom' && (
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Custom Width (mm)">
                    <input
                      type="number"
                      className="input"
                      min={50}
                      max={1000}
                      value={customWidth}
                      onChange={(e) => setCustomWidth(Number(e.target.value))}
                    />
                  </Field>
                  <Field label="Custom Height (mm)">
                    <input
                      type="number"
                      className="input"
                      min={50}
                      max={1000}
                      value={customHeight}
                      onChange={(e) => setCustomHeight(Number(e.target.value))}
                    />
                  </Field>
                </div>
              )}

              <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                {pageSize === 'A4' && 'A4 — 210 × 297 mm. The most common size for books, reports, and documents.'}
                {pageSize === 'A5' && 'A5 — 148 × 210 mm. A compact size popular for novels and journals.'}
                {pageSize === 'Letter' && 'Letter — 215.9 × 279.4 mm. Standard US paper size.'}
                {pageSize === 'Custom' && 'Define your own page dimensions in millimeters.'}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <Field label="Layout Type">
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setLayoutType('single')}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      layoutType === 'single'
                        ? 'border-accent-500 bg-accent-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="mb-3 flex h-20 w-full items-center justify-center rounded-lg bg-white shadow-sm">
                      <div className="h-14 w-12 rounded-sm border border-gray-300 bg-gray-50 p-1.5">
                        <div className="space-y-1">
                          <div className="h-1 w-full rounded bg-gray-300" />
                          <div className="h-1 w-full rounded bg-gray-300" />
                          <div className="h-1 w-3/4 rounded bg-gray-300" />
                        </div>
                      </div>
                    </div>
                    <div className="font-semibold text-ink">Single Column</div>
                    <div className="text-xs text-gray-500">Traditional book layout, ideal for novels.</div>
                  </button>

                  <button
                    onClick={() => setLayoutType('two-column')}
                    className={`rounded-xl border-2 p-4 text-left transition ${
                      layoutType === 'two-column'
                        ? 'border-accent-500 bg-accent-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="mb-3 flex h-20 w-full items-center justify-center rounded-lg bg-white shadow-sm">
                      <div className="flex h-14 w-12 gap-1 rounded-sm border border-gray-300 bg-gray-50 p-1.5">
                        <div className="flex-1 space-y-1">
                          <div className="h-1 w-full rounded bg-gray-300" />
                          <div className="h-1 w-full rounded bg-gray-300" />
                          <div className="h-1 w-3/4 rounded bg-gray-300" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="h-1 w-full rounded bg-gray-300" />
                          <div className="h-1 w-full rounded bg-gray-300" />
                          <div className="h-1 w-3/4 rounded bg-gray-300" />
                        </div>
                      </div>
                    </div>
                    <div className="font-semibold text-ink">Two Column</div>
                    <div className="text-xs text-gray-500">Magazine-style layout for newsletters and journals.</div>
                  </button>
                </div>
              </Field>

              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm">
                <div className="font-semibold text-ink mb-1">Summary</div>
                <ul className="space-y-0.5 text-gray-600">
                  <li>Title: <span className="font-medium text-ink">{title || '—'}</span></li>
                  <li>Author: <span className="font-medium text-ink">{author || '—'}</span></li>
                  <li>Page size: <span className="font-medium text-ink">{pageSize === 'Custom' ? `${customWidth}×${customHeight} mm` : pageSize}</span></li>
                  <li>Layout: <span className="font-medium text-ink">{layoutType === 'single' ? 'Single Column' : 'Two Column'}</span></li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 px-6 py-4">
          <button
            onClick={() => (step === 0 ? onClose() : setStep(step - 1))}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 transition"
          >
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {step < STEPS.length - 1 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={step === 0 ? !canProceedStep0 : !canProceedStep1}
              className="rounded-lg bg-accent-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue
            </button>
          ) : (
            <button
              onClick={handleCreate}
              className="rounded-lg bg-accent-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600"
            >
              Create Project
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">
        {label} {required && <span className="text-accent-500">*</span>}
      </span>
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
