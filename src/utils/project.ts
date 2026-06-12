import { v4 as uuid } from 'uuid'
import type {
  BookPage,
  Chapter,
  HeaderFooterSlot,
  Margins,
  PageHeaderFooter,
  PageSetup,
  Project,
} from '../types'
import { PAGE_PRESETS } from '../types'

export function newId(): string {
  return uuid()
}

export function defaultMargins(): Margins {
  return { top: 20, right: 18, bottom: 20, left: 18 }
}

export function emptyHeaderFooterSlots(): HeaderFooterSlot[] {
  return [
    { enabled: false, contentType: 'none', customText: '', position: 'left' },
    { enabled: false, contentType: 'none', customText: '', position: 'center' },
    { enabled: false, contentType: 'none', customText: '', position: 'right' },
  ]
}

export function defaultGlobalHeaderFooter(): PageHeaderFooter {
  return {
    header: emptyHeaderFooterSlots(),
    footer: [
      { enabled: true, contentType: 'pageNumber', customText: '', position: 'center' },
      { enabled: false, contentType: 'none', customText: '', position: 'left' },
      { enabled: false, contentType: 'none', customText: '', position: 'right' },
    ],
  }
}

export function emptyPageHeaderFooter(): PageHeaderFooter {
  return {
    header: emptyHeaderFooterSlots(),
    footer: emptyHeaderFooterSlots(),
  }
}

export function createCoverPage(bookTitle: string, author: string): BookPage {
  return {
    id: newId(),
    chapterId: null,
    type: 'cover',
    title: 'Cover',
    content: `<h1 style="text-align:center; margin-top: 35%;">${escapeHtml(bookTitle || 'Untitled Book')}</h1><p style="text-align:center; font-size: 1.2em; color:#666;">${escapeHtml(author || '')}</p>`,
    pageNumber: 0,
    layoutType: 'single',
    columnGap: 8,
    margins: defaultMargins(),
    background: { color: '#ffffff' },
    headerFooter: emptyPageHeaderFooter(),
  }
}

export function createBlankPage(chapterId: string, layoutType: 'single' | 'two-column'): BookPage {
  return {
    id: newId(),
    chapterId,
    type: 'content',
    title: 'New Page',
    content: '<p></p>',
    pageNumber: 0,
    layoutType,
    columnGap: 8,
    margins: defaultMargins(),
    background: { color: '#ffffff' },
    headerFooter: emptyPageHeaderFooter(),
  }
}

export function createChapter(title: string, layoutType: 'single' | 'two-column'): { chapter: Chapter; page: BookPage } {
  const chapter: Chapter = {
    id: newId(),
    title,
    subtitle: '',
    pageIds: [],
  }
  const page = createBlankPage(chapter.id, layoutType)
  chapter.pageIds.push(page.id)
  return { chapter, page }
}

export function createNewProject(
  meta: { title: string; author: string; publisher: string; language: string },
  pageSetup: PageSetup
): Project {
  const cover = createCoverPage(meta.title, meta.author)
  const { chapter, page } = createChapter('Chapter 1', pageSetup.layoutType)

  const pages: Record<string, BookPage> = {
    [cover.id]: cover,
    [page.id]: page,
  }

  const project: Project = {
    id: newId(),
    meta,
    pageSetup,
    chapters: [chapter],
    pages,
    coverPageId: cover.id,
    pageOrder: [cover.id, page.id],
    numbering: {
      enabled: true,
      startNumber: 1,
      format: 'numeric',
      startAtPageId: page.id,
    },
    globalHeaderFooter: defaultGlobalHeaderFooter(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }

  return project
}

export function getPageDimensionsMm(project: Project): { widthMm: number; heightMm: number } {
  const { pageSize, customWidthMm, customHeightMm } = project.pageSetup
  if (pageSize === 'Custom') {
    return { widthMm: customWidthMm, heightMm: customHeightMm }
  }
  return PAGE_PRESETS[pageSize]
}

export function mmToPx(mm: number, dpi = 96): number {
  return (mm / 25.4) * dpi
}

const PX_PER_MM = 96 / 25.4

/**
 * Computes the content-area dimensions (in on-screen CSS px at the editor's
 * reference scale) for a given page, for use by the pagination engine.
 */
export function getPageContentMetrics(project: Project, page: BookPage): { contentWidthPx: number; contentHeightPx: number; layoutType: 'single' | 'two-column'; columnGapPx: number } {
  const dims = getPageDimensionsMm(project)
  const widthPx = dims.widthMm * PX_PER_MM
  const heightPx = dims.heightMm * PX_PER_MM

  const marginLeftPx = page.margins.left * PX_PER_MM
  const marginRightPx = page.margins.right * PX_PER_MM
  const marginTopPx = page.margins.top * PX_PER_MM
  const marginBottomPx = page.margins.bottom * PX_PER_MM

  // Reserve space for header/footer rows if enabled (approx. 24px each, plus 8mm offset)
  const hfReserve = 0 // header/footer are positioned within margins via absolute offset; margins already account for typical use

  return {
    contentWidthPx: widthPx - marginLeftPx - marginRightPx,
    contentHeightPx: heightPx - marginTopPx - marginBottomPx - hfReserve,
    layoutType: page.layoutType,
    columnGapPx: page.columnGap * PX_PER_MM,
  }
}


export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function toRoman(num: number): string {
  if (num <= 0) return ''
  const romanMap: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ]
  let result = ''
  let n = num
  for (const [value, symbol] of romanMap) {
    while (n >= value) {
      result += symbol
      n -= value
    }
  }
  return result
}

export function formatPageNumber(num: number, format: 'numeric' | 'roman'): string {
  if (num <= 0) return ''
  return format === 'roman' ? toRoman(num).toLowerCase() : String(num)
}

/**
 * Compute display page numbers for every page in pageOrder, based on the
 * numbering configuration. The cover page never receives a number. Numbering
 * starts at the configured startAtPageId (or the first content page) using
 * startNumber, and increments for every subsequent content page.
 */
export function computePageNumbers(project: Project): Record<string, string> {
  const result: Record<string, string> = {}
  if (!project.numbering.enabled) {
    project.pageOrder.forEach((id) => (result[id] = ''))
    return result
  }

  const startId = project.numbering.startAtPageId
  let started = startId === null
  let counter = project.numbering.startNumber

  for (const id of project.pageOrder) {
    const page = project.pages[id]
    if (!page) continue
    if (page.type === 'cover') {
      result[id] = ''
      continue
    }
    if (!started) {
      if (id === startId) {
        started = true
      } else {
        result[id] = ''
        continue
      }
    }
    result[id] = formatPageNumber(counter, project.numbering.format)
    counter += 1
  }

  return result
}
