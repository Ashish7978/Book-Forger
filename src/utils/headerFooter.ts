import type { BookPage, HeaderFooterSlot, Project } from '../types'

export function renderHeaderFooterText(
  slot: HeaderFooterSlot,
  project: Project,
  page: BookPage,
  chapterTitle: string,
  pageNumberLabel: string
): string {
  switch (slot.contentType) {
    case 'bookTitle':
      return project.meta.title
    case 'chapterTitle':
      return chapterTitle
    case 'custom':
      return slot.customText
    case 'pageNumber':
      return pageNumberLabel
    case 'symbol':
      return slot.customText || '•'
    case 'logo':
      return ''
    default:
      return ''
  }
}
