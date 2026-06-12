import { useEffect, useRef } from 'react'
import { useBookStore } from '../../store/useBookStore'
import { computePageNumbers, getPageDimensionsMm, mmToPx } from '../../utils/project'
import { renderHeaderFooterText } from '../../utils/headerFooter'
import EditorToolbar from '../toolbar/EditorToolbar'
import { usePageEditor, PageEditorContent } from '../editor/PageEditor'
import type { HeaderFooterSlot } from '../../types'

const PX_PER_MM = 3.7795275591 // ~96dpi reference for on-screen rendering at 100% zoom

export default function PageCanvas({ onEditorReady }: { onEditorReady?: (editor: any) => void }) {
  const project = useBookStore((s) => s.project)
  const activePageId = useBookStore((s) => s.activePageId)
  const updatePageContent = useBookStore((s) => s.updatePageContent)
  const setSelection = useBookStore((s) => s.setSelection)
  const isPreviewMode = useBookStore((s) => s.isPreviewMode)

  const page = project && activePageId ? project.pages[activePageId] : null
  const chapter = project && page ? project.chapters.find((c) => c.id === page.chapterId) : null

  const editor = usePageEditor({
    content: page?.content || '<p></p>',
    editable: !isPreviewMode,
    onUpdate: (html) => {
      if (activePageId) updatePageContent(activePageId, html)
    },
    onEditorReady,
    onSelectionUpdate: (ed) => {
      if (ed.isActive('image')) {
        setSelection({ type: 'image' })
      } else if (!ed.state.selection.empty || ed.isFocused) {
        setSelection({ type: 'text' })
      }
    },
  })

  // when active page changes OR its content is updated externally (e.g. by
  // the pagination engine reflowing content), push the new content into the
  // editor while trying to preserve the cursor position.
  useEffect(() => {
    if (editor && page) {
      const current = editor.getHTML()
      if (current !== page.content) {
        const { from, to } = editor.state.selection
        editor.commands.setContent(page.content, false)
        const docSize = editor.state.doc.content.size
        const safeFrom = Math.min(from, docSize)
        const safeTo = Math.min(to, docSize)
        try {
          editor.commands.setTextSelection({ from: safeFrom, to: safeTo })
        } catch {
          /* selection out of range after reflow; ignore */
        }
      }
      editor.setEditable(!isPreviewMode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePageId, isPreviewMode, page?.content])

  if (!project || !page) {
    return (
      <div className="flex flex-1 items-center justify-center text-gray-400">
        No page selected
      </div>
    )
  }

  const dims = getPageDimensionsMm(project)
  const widthPx = dims.widthMm * PX_PER_MM
  const heightPx = dims.heightMm * PX_PER_MM

  const pageNumbers = computePageNumbers(project)
  const pageNumberLabel = pageNumbers[page.id] || ''

  const marginTopPx = page.margins.top * PX_PER_MM
  const marginRightPx = page.margins.right * PX_PER_MM
  const marginBottomPx = page.margins.bottom * PX_PER_MM
  const marginLeftPx = page.margins.left * PX_PER_MM

  const useHeader = page.headerFooter.header.some((s) => s.enabled) ? page.headerFooter.header : project.globalHeaderFooter.header
  const useFooter = page.headerFooter.footer.some((s) => s.enabled) ? page.headerFooter.footer : project.globalHeaderFooter.footer

  const showHeader = page.type !== 'cover' && useHeader.some((s) => s.enabled)
  const showFooter = page.type !== 'cover' && useFooter.some((s) => s.enabled)

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {!isPreviewMode && <EditorToolbar editor={editor} />}

      <div className="flex-1 overflow-auto px-8 py-10">
        <div className="mx-auto flex flex-col items-center gap-6">
          {/* Page label */}
          {!isPreviewMode && (
            <div className="text-xs font-medium text-gray-400">
              {chapter ? `${chapter.title} — ` : ''}
              {page.type === 'cover' ? 'Cover Page' : `Page ${pageNumberLabel || ''}`}
            </div>
          )}

          {/* Paper sheet */}
          <div
            className="page-sheet rounded-sm"
            style={{
              width: `${widthPx}px`,
              height: `${heightPx}px`,
              background: page.background.color,
            }}
          >
            {/* Header */}
            {showHeader && (
              <HeaderFooterRow
                slots={useHeader}
                style={{
                  position: 'absolute',
                  top: `${mmToPx(8) * (PX_PER_MM / 3.7795275591)}px`,
                  left: `${marginLeftPx}px`,
                  right: `${marginRightPx}px`,
                }}
                project={project}
                page={page}
                chapterTitle={chapter?.title || ''}
                pageNumberLabel={pageNumberLabel}
              />
            )}

            {/* Content area */}
            <div
              className={`page-content-area ${page.layoutType === 'two-column' ? 'two-column' : ''}`}
              style={{
                top: `${marginTopPx}px`,
                left: `${marginLeftPx}px`,
                right: `${marginRightPx}px`,
                bottom: `${marginBottomPx}px`,
                ['--column-gap' as any]: `${page.columnGap}mm`,
              }}
              onClick={() => setSelection({ type: 'text' })}
            >
              <PageEditorContent editor={editor} />
            </div>

            {/* Footer */}
            {showFooter && (
              <HeaderFooterRow
                slots={useFooter}
                style={{
                  position: 'absolute',
                  bottom: `${mmToPx(8) * (PX_PER_MM / 3.7795275591)}px`,
                  left: `${marginLeftPx}px`,
                  right: `${marginRightPx}px`,
                }}
                project={project}
                page={page}
                chapterTitle={chapter?.title || ''}
                pageNumberLabel={pageNumberLabel}
              />
            )}

            {/* Margin guides */}
            {!isPreviewMode && (
              <div
                className="pointer-events-none absolute border border-dashed border-accent-200/70"
                style={{
                  top: `${marginTopPx}px`,
                  left: `${marginLeftPx}px`,
                  right: `${marginRightPx}px`,
                  bottom: `${marginBottomPx}px`,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function HeaderFooterRow({
  slots,
  style,
  project,
  page,
  chapterTitle,
  pageNumberLabel,
}: {
  slots: HeaderFooterSlot[]
  style: React.CSSProperties
  project: ReturnType<typeof useBookStore.getState>['project']
  page: any
  chapterTitle: string
  pageNumberLabel: string
}) {
  const left = slots.find((s) => s.position === 'left' && s.enabled)
  const center = slots.find((s) => s.position === 'center' && s.enabled)
  const right = slots.find((s) => s.position === 'right' && s.enabled)

  return (
    <div className="flex items-center justify-between text-[10px] text-gray-400" style={style}>
      <div className="flex-1 text-left">{renderSlot(left, project!, page, chapterTitle, pageNumberLabel)}</div>
      <div className="flex-1 text-center">{renderSlot(center, project!, page, chapterTitle, pageNumberLabel)}</div>
      <div className="flex-1 text-right">{renderSlot(right, project!, page, chapterTitle, pageNumberLabel)}</div>
    </div>
  )
}

function renderSlot(
  slot: HeaderFooterSlot | undefined,
  project: NonNullable<ReturnType<typeof useBookStore.getState>['project']>,
  page: any,
  chapterTitle: string,
  pageNumberLabel: string
) {
  if (!slot) return null
  if (slot.contentType === 'logo' && slot.logoDataUrl) {
    return <img src={slot.logoDataUrl} alt="logo" className="inline-block h-5" />
  }
  return <span>{renderHeaderFooterText(slot, project, page, chapterTitle, pageNumberLabel)}</span>
}
