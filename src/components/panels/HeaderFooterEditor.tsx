import { useState } from 'react'
import { useBookStore } from '../../store/useBookStore'
import { renderHeaderFooterText } from '../../utils/headerFooter'
import { computePageNumbers } from '../../utils/project'
import type { HeaderFooterSlot, PageHeaderFooter, BookPage } from '../../types'

interface HeaderFooterEditorProps {
  pageId: string
}

/**
 * Full header/footer configuration UI with a live visual preview row that
 * mirrors exactly what will render on the page (and in the exported PDF).
 * Supports switching between editing the global configuration (applies to
 * every page that doesn't define its own override) and a per-page override.
 */
export default function HeaderFooterEditor({ pageId }: HeaderFooterEditorProps) {
  const project = useBookStore((s) => s.project)!
  const page = project.pages[pageId]
  const updatePageHeaderFooter = useBookStore((s) => s.updatePageHeaderFooter)
  const updateGlobalHeaderFooter = useBookStore((s) => s.updateGlobalHeaderFooter)

  const [tab, setTab] = useState<'header' | 'footer'>('header')
  const [scope, setScope] = useState<'global' | 'page'>('global')

  const chapter = project.chapters.find((c) => c.id === page.chapterId)
  const pageNumbers = computePageNumbers(project)
  const pageNumberLabel = pageNumbers[pageId] || '1'

  const usingPageOverride = page.headerFooter[tab].some((s) => s.enabled)
  const activeHf: PageHeaderFooter = scope === 'page' ? page.headerFooter : project.globalHeaderFooter

  // What will actually be rendered on THIS page right now (override wins if set)
  const effectiveSlots = page.headerFooter[tab].some((s) => s.enabled) ? page.headerFooter[tab] : project.globalHeaderFooter[tab]

  function updateSlot(position: 'left' | 'center' | 'right', partial: Partial<HeaderFooterSlot>) {
    const target = scope === 'page' ? page.headerFooter : project.globalHeaderFooter
    const updatedSlots = target[tab].map((s) => (s.position === position ? { ...s, ...partial } : s))
    const updated = { ...target, [tab]: updatedSlots }
    if (scope === 'page') {
      updatePageHeaderFooter(pageId, updated)
    } else {
      updateGlobalHeaderFooter(updated)
    }
  }

  function clearPageOverride() {
    const cleared: PageHeaderFooter = {
      ...page.headerFooter,
      [tab]: page.headerFooter[tab].map((s) => ({ ...s, enabled: false })),
    }
    updatePageHeaderFooter(pageId, cleared)
  }

  return (
    <div className="space-y-3">
      {/* Header / Footer tabs */}
      <div className="grid grid-cols-2 gap-1.5">
        <TabButton active={tab === 'header'} onClick={() => setTab('header')} label="Header" />
        <TabButton active={tab === 'footer'} onClick={() => setTab('footer')} label="Footer" />
      </div>

      {/* Live preview */}
      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Live Preview</div>
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-2">
          <PreviewRow
            slots={effectiveSlots}
            project={project}
            page={page}
            chapterTitle={chapter?.title || ''}
            pageNumberLabel={pageNumberLabel}
          />
        </div>
        <p className="mt-1 text-[11px] text-gray-400">
          {page.headerFooter[tab].some((s) => s.enabled)
            ? 'This page uses its own override.'
            : 'This page uses the global ' + tab + '.'}
        </p>
      </div>

      {/* Scope selector */}
      <div className="grid grid-cols-2 gap-1.5">
        <TabButton active={scope === 'global'} onClick={() => setScope('global')} label="Edit Global" />
        <TabButton active={scope === 'page'} onClick={() => setScope('page')} label="Edit This Page" />
      </div>

      {scope === 'page' && (
        <div className="flex items-center justify-between rounded-md bg-accent-50 px-2.5 py-2 text-[11px] text-accent-700">
          <span>{usingPageOverride ? 'Override active for this page.' : 'No override — enable a slot to create one.'}</span>
          {usingPageOverride && (
            <button onClick={clearPageOverride} className="font-semibold underline">
              Reset to global
            </button>
          )}
        </div>
      )}

      {/* Slot editors */}
      <div className="space-y-2.5">
        {(['left', 'center', 'right'] as const).map((position) => {
          const slot = activeHf[tab].find((s) => s.position === position)!
          return (
            <div key={position} className="rounded-lg border border-gray-100 p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold capitalize text-ink">{position}</span>
                <Toggle checked={slot.enabled} onChange={(v) => updateSlot(position, { enabled: v })} />
              </div>
              {slot.enabled && (
                <div className="space-y-2">
                  <select
                    className="input !py-1.5 text-xs"
                    value={slot.contentType}
                    onChange={(e) => updateSlot(position, { contentType: e.target.value as any })}
                  >
                    <option value="none">None</option>
                    <option value="bookTitle">Book Title</option>
                    <option value="chapterTitle">Chapter Title</option>
                    {tab === 'footer' && <option value="pageNumber">Page Number</option>}
                    <option value="custom">Custom Text</option>
                    {tab === 'footer' && <option value="symbol">Symbol</option>}
                    <option value="logo">Logo Image</option>
                  </select>

                  {(slot.contentType === 'custom' || slot.contentType === 'symbol') && (
                    <input
                      className="input !py-1.5 text-xs"
                      placeholder={slot.contentType === 'symbol' ? 'e.g. •, ◆, —' : 'Enter text…'}
                      value={slot.customText}
                      onChange={(e) => updateSlot(position, { customText: e.target.value })}
                    />
                  )}

                  {slot.contentType === 'logo' && (
                    <div className="space-y-2">
                      {slot.logoDataUrl && (
                        <div className="flex items-center gap-2 rounded-md border border-gray-100 bg-gray-50 p-2">
                          <img src={slot.logoDataUrl} alt="Logo" className="h-6 object-contain" />
                          <button
                            className="ml-auto text-[11px] font-medium text-gray-400 hover:text-red-500"
                            onClick={() => updateSlot(position, { logoDataUrl: undefined })}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="block w-full text-xs"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          const reader = new FileReader()
                          reader.onload = () => updateSlot(position, { logoDataUrl: reader.result as string })
                          reader.readAsDataURL(file)
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PreviewRow({
  slots,
  project,
  page,
  chapterTitle,
  pageNumberLabel,
}: {
  slots: HeaderFooterSlot[]
  project: NonNullable<ReturnType<typeof useBookStore.getState>['project']>
  page: BookPage
  chapterTitle: string
  pageNumberLabel: string
}) {
  const left = slots.find((s) => s.position === 'left' && s.enabled)
  const center = slots.find((s) => s.position === 'center' && s.enabled)
  const right = slots.find((s) => s.position === 'right' && s.enabled)

  const hasAny = !!(left || center || right)

  if (!hasAny) {
    return <div className="py-1 text-center text-[11px] text-gray-400">No header/footer content</div>
  }

  return (
    <div className="flex items-center justify-between text-[11px] text-gray-600">
      <div className="flex-1 text-left">{renderPreviewSlot(left, project, page, chapterTitle, pageNumberLabel)}</div>
      <div className="flex-1 text-center">{renderPreviewSlot(center, project, page, chapterTitle, pageNumberLabel)}</div>
      <div className="flex-1 text-right">{renderPreviewSlot(right, project, page, chapterTitle, pageNumberLabel)}</div>
    </div>
  )
}

function renderPreviewSlot(
  slot: HeaderFooterSlot | undefined,
  project: NonNullable<ReturnType<typeof useBookStore.getState>['project']>,
  page: any,
  chapterTitle: string,
  pageNumberLabel: string
) {
  if (!slot) return <span className="text-gray-300">—</span>
  if (slot.contentType === 'logo') {
    if (slot.logoDataUrl) return <img src={slot.logoDataUrl} alt="logo" className="inline-block h-4" />
    return <span className="text-gray-300">[logo]</span>
  }
  const text = renderHeaderFooterText(slot, project, page, chapterTitle, pageNumberLabel)
  return <span>{text || <span className="text-gray-300">—</span>}</span>
}

function TabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border py-1.5 text-xs font-medium transition ${
        active ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
      }`}
    >
      {label}
    </button>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition ${checked ? 'bg-accent-500' : 'bg-gray-200'}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}
