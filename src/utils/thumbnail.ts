import html2canvas from 'html2canvas'
import type { Project, BookPage, HeaderFooterSlot } from '../types'
import { getPageDimensionsMm } from './project'
import { renderHeaderFooterText } from './headerFooter'

const THUMB_REF_WIDTH = 240

/**
 * Renders a page to a small JPEG data URL for use as a sidebar thumbnail.
 * Mirrors the structure used by the PDF exporter (off-screen container with
 * the same proportions, margins, header/footer, and content) but at a much
 * lower resolution for speed.
 */
export async function renderPageThumbnail(project: Project, page: BookPage): Promise<string> {
  const dims = getPageDimensionsMm(project)
  const widthPx = THUMB_REF_WIDTH
  const heightPx = Math.round((dims.heightMm / dims.widthMm) * widthPx)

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

  const mmToPxLocal = (mm: number) => (mm / dims.widthMm) * widthPx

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
  // Scale down the typical 14px font proportionally to the thumbnail width
  const scale = widthPx / (dims.widthMm * 3.7795275591)
  contentWrap.style.fontSize = `${14 * scale}px`
  contentWrap.style.lineHeight = '1.6'
  contentWrap.style.color = '#1f2430'

  if (page.layoutType === 'two-column') {
    contentWrap.style.columnCount = '2'
    contentWrap.style.columnGap = `${mmToPxLocal(page.columnGap)}px`
  }

  contentWrap.innerHTML = page.content || ''
  contentWrap.querySelectorAll('img').forEach((imgEl) => {
    const img = imgEl as HTMLElement
    const isFloating = img.classList.contains('img-float-left') || img.classList.contains('img-float-right')
    if (!isFloating) {
      img.style.maxWidth = '100%'
      img.style.height = 'auto'
    } else {
      // shrink floated images proportionally for the thumbnail
      const w = img.style.width
      if (w && w.endsWith('px')) {
        img.style.width = `${parseFloat(w) * scale}px`
      }
    }
  })

  container.appendChild(contentWrap)

  const hf = page.headerFooter
  const useHeader = hf.header.some((s) => s.enabled) ? hf.header : project.globalHeaderFooter.header
  const useFooter = hf.footer.some((s) => s.enabled) ? hf.footer : project.globalHeaderFooter.footer
  const chapter = project.chapters.find((c) => c.id === page.chapterId)

  if (page.type !== 'cover') {
    const headerEl = buildRow(useHeader, project, page, chapter?.title || '', '', scale)
    if (headerEl) {
      headerEl.style.position = 'absolute'
      headerEl.style.top = `${mmToPxLocal(4)}px`
      headerEl.style.left = `${marginLeft}px`
      headerEl.style.right = `${marginRight}px`
      container.appendChild(headerEl)
    }
    const footerEl = buildRow(useFooter, project, page, chapter?.title || '', '', scale)
    if (footerEl) {
      footerEl.style.position = 'absolute'
      footerEl.style.bottom = `${mmToPxLocal(4)}px`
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
    return canvas.toDataURL('image/jpeg', 0.7)
  } finally {
    document.body.removeChild(container)
  }
}

function buildRow(
  slots: HeaderFooterSlot[],
  project: Project,
  page: BookPage,
  chapterTitle: string,
  pageNumberLabel: string,
  scale: number
): HTMLElement | null {
  const enabled = slots.filter((s) => s.enabled)
  if (enabled.length === 0) return null

  const row = document.createElement('div')
  row.style.display = 'flex'
  row.style.justifyContent = 'space-between'
  row.style.fontSize = `${8 * scale}px`
  row.style.color = '#aab0bd'
  row.style.height = `${10 * scale}px`

  const left = document.createElement('div')
  left.style.flex = '1'
  const center = document.createElement('div')
  center.style.flex = '1'
  center.style.textAlign = 'center'
  const right = document.createElement('div')
  right.style.flex = '1'
  right.style.textAlign = 'right'

  for (const slot of enabled) {
    const target = slot.position === 'left' ? left : slot.position === 'right' ? right : center
    if (slot.contentType === 'logo' && slot.logoDataUrl) {
      const img = document.createElement('img')
      img.src = slot.logoDataUrl
      img.style.height = `${10 * scale}px`
      target.appendChild(img)
    } else {
      target.textContent = renderHeaderFooterText(slot, project, page, chapterTitle, pageNumberLabel)
    }
  }

  row.appendChild(left)
  row.appendChild(center)
  row.appendChild(right)
  return row
}
