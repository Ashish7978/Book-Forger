import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import type { Project, HeaderFooterSlot } from '../types'
import { getPageDimensionsMm, computePageNumbers } from './project'
import { renderHeaderFooterText } from './headerFooter'

export type ExportScope = 'current' | 'selected' | 'all'

interface ExportOptions {
  project: Project
  scope: ExportScope
  currentPageId?: string
  selectedPageIds?: string[]
  onProgress?: (current: number, total: number) => void
}

/**
 * Renders a single page to an off-screen container matching the on-screen
 * .page-sheet markup, then rasterizes it with html2canvas for insertion into
 * the PDF. This guarantees the export visually matches the editor (including
 * Unicode text, fonts, images, headers and footers).
 */
async function renderPageToCanvas(
  project: Project,
  pageId: string,
  pageNumberLabel: string,
  widthPx: number,
  heightPx: number
): Promise<HTMLCanvasElement> {
  const page = project.pages[pageId]
  const chapter = project.chapters.find((c) => c.id === page.chapterId)

  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-99999px'
  container.style.top = '0'
  container.style.width = `${widthPx}px`
  container.style.height = `${heightPx}px`
  container.style.background = page.background.color || '#ffffff'
  container.style.overflow = 'hidden'
  container.style.boxSizing = 'border-box'
  container.style.fontFamily = "'Inter', 'Noto Sans', sans-serif"

  const mmToPxLocal = (mm: number) => (mm / getPageDimensionsMm(project).widthMm) * widthPx

  const marginTop = mmToPxLocal(page.margins.top)
  const marginRight = mmToPxLocal(page.margins.right)
  const marginBottom = mmToPxLocal(page.margins.bottom)
  const marginLeft = mmToPxLocal(page.margins.left)

  const contentWrap = document.createElement('div')
  contentWrap.className = 'ProseMirror'
  contentWrap.style.position = 'absolute'
  contentWrap.style.top = `${marginTop}px`
  contentWrap.style.left = `${marginLeft}px`
  contentWrap.style.right = `${marginRight}px`
  contentWrap.style.bottom = `${marginBottom}px`
  contentWrap.style.overflow = 'hidden'
  contentWrap.style.fontSize = '14px'
  contentWrap.style.lineHeight = '1.6'
  contentWrap.style.color = '#1f2430'

  if (page.layoutType === 'two-column') {
    contentWrap.style.columnCount = '2'
    contentWrap.style.columnGap = `${mmToPxLocal(page.columnGap)}px`
  }

  contentWrap.innerHTML = page.content || ''
  // ensure non-floated images don't overflow; floated/captioned images keep their set size
  contentWrap.querySelectorAll('img').forEach((imgEl) => {
    const img = imgEl as HTMLElement
    const isFloating = img.classList.contains('img-float-left') || img.classList.contains('img-float-right')
    if (!isFloating && !img.style.width) {
      img.style.maxWidth = '100%'
      img.style.height = 'auto'
    }
  })

  container.appendChild(contentWrap)

  // header / footer
  const hf = page.headerFooter
  const useHeader = hf.header.some((s) => s.enabled) ? hf.header : project.globalHeaderFooter.header
  const useFooter = hf.footer.some((s) => s.enabled) ? hf.footer : project.globalHeaderFooter.footer

  if (page.type !== 'cover') {
    const headerEl = buildHeaderFooterRow(
      useHeader,
      project,
      page,
      chapter?.title || '',
      pageNumberLabel
    )
    if (headerEl) {
      headerEl.style.position = 'absolute'
      headerEl.style.top = `${mmToPxLocal(8)}px`
      headerEl.style.left = `${marginLeft}px`
      headerEl.style.right = `${marginRight}px`
      container.appendChild(headerEl)
    }

    const footerEl = buildHeaderFooterRow(
      useFooter,
      project,
      page,
      chapter?.title || '',
      pageNumberLabel
    )
    if (footerEl) {
      footerEl.style.position = 'absolute'
      footerEl.style.bottom = `${mmToPxLocal(8)}px`
      footerEl.style.left = `${marginLeft}px`
      footerEl.style.right = `${marginRight}px`
      container.appendChild(footerEl)
    }
  }

  document.body.appendChild(container)

  try {
    const canvas = await html2canvas(container, {
      width: widthPx,
      height: heightPx,
      scale: 2,
      useCORS: true,
      backgroundColor: page.background.color || '#ffffff',
    })
    return canvas
  } finally {
    document.body.removeChild(container)
  }
}

function buildHeaderFooterRow(
  slots: HeaderFooterSlot[],
  project: Project,
  page: Project['pages'][string],
  chapterTitle: string,
  pageNumberLabel: string
): HTMLElement | null {
  const enabledSlots = slots.filter((s) => s.enabled)
  if (enabledSlots.length === 0) return null

  const row = document.createElement('div')
  row.style.display = 'flex'
  row.style.justifyContent = 'space-between'
  row.style.alignItems = 'center'
  row.style.fontSize = '10px'
  row.style.color = '#888'
  row.style.height = '24px'

  const left = document.createElement('div')
  left.style.flex = '1'
  left.style.textAlign = 'left'
  const center = document.createElement('div')
  center.style.flex = '1'
  center.style.textAlign = 'center'
  const right = document.createElement('div')
  right.style.flex = '1'
  right.style.textAlign = 'right'

  for (const slot of enabledSlots) {
    const text = renderHeaderFooterText(slot, project, page, chapterTitle, pageNumberLabel)
    const target = slot.position === 'left' ? left : slot.position === 'right' ? right : center
    if (slot.contentType === 'logo' && slot.logoDataUrl) {
      const img = document.createElement('img')
      img.src = slot.logoDataUrl
      img.style.height = '20px'
      target.appendChild(img)
    } else {
      target.textContent = text
    }
  }

  row.appendChild(left)
  row.appendChild(center)
  row.appendChild(right)
  return row
}

export async function exportToPDF(options: ExportOptions): Promise<void> {
  const { project, scope, currentPageId, selectedPageIds, onProgress } = options

  let pageIds: string[] = []
  if (scope === 'current' && currentPageId) {
    pageIds = [currentPageId]
  } else if (scope === 'selected' && selectedPageIds) {
    pageIds = project.pageOrder.filter((id) => selectedPageIds.includes(id))
  } else {
    pageIds = project.pageOrder
  }

  if (pageIds.length === 0) return

  const dims = getPageDimensionsMm(project)
  const orientation = dims.widthMm > dims.heightMm ? 'landscape' : 'portrait'

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: [dims.widthMm, dims.heightMm],
    compress: true,
  })

  const pageNumbers = computePageNumbers(project)

  // Render at a fixed reference width for crispness
  const refWidthPx = 800
  const refHeightPx = Math.round((dims.heightMm / dims.widthMm) * refWidthPx)

  for (let i = 0; i < pageIds.length; i++) {
    const pageId = pageIds[i]
    onProgress?.(i + 1, pageIds.length)

    const canvas = await renderPageToCanvas(
      project,
      pageId,
      pageNumbers[pageId] || '',
      refWidthPx,
      refHeightPx
    )
    const imgData = canvas.toDataURL('image/jpeg', 0.95)

    if (i > 0) {
      pdf.addPage([dims.widthMm, dims.heightMm], orientation)
    }
    pdf.addImage(imgData, 'JPEG', 0, 0, dims.widthMm, dims.heightMm, undefined, 'FAST')
  }

  const filename = `${(project.meta.title || 'BookForge-Export').replace(/[^a-z0-9\-_]+/gi, '_')}.pdf`
  pdf.save(filename)
}
