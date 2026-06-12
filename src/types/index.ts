export type PageSize = 'A4' | 'A5' | 'Letter' | 'Custom'

export type LayoutType = 'single' | 'two-column'

export type NumberFormat = 'numeric' | 'roman'

export type HeaderFooterContentType = 'none' | 'bookTitle' | 'chapterTitle' | 'custom' | 'logo' | 'pageNumber' | 'symbol'

export type Alignment = 'left' | 'center' | 'right' | 'justify'

export interface PageDimensions {
  widthMm: number
  heightMm: number
}

export const PAGE_PRESETS: Record<Exclude<PageSize, 'Custom'>, PageDimensions> = {
  A4: { widthMm: 210, heightMm: 297 },
  A5: { widthMm: 148, heightMm: 210 },
  Letter: { widthMm: 215.9, heightMm: 279.4 },
}

export interface Margins {
  top: number
  right: number
  bottom: number
  left: number
}

export interface HeaderFooterSlot {
  enabled: boolean
  contentType: HeaderFooterContentType
  customText: string
  logoDataUrl?: string
  position: 'left' | 'center' | 'right'
}

export interface PageHeaderFooter {
  header: HeaderFooterSlot[]
  footer: HeaderFooterSlot[]
}

export interface PageBackground {
  color: string
}

export interface BookPage {
  id: string
  chapterId: string | null // null for cover page
  type: 'cover' | 'content'
  title: string
  content: string // HTML from Tiptap
  pageNumber: number // computed display value
  layoutType: LayoutType
  columnGap: number // mm
  margins: Margins
  background: PageBackground
  headerFooter: PageHeaderFooter
  thumbnail?: string
}

export interface Chapter {
  id: string
  title: string
  subtitle: string
  pageIds: string[]
}

export interface PageNumberingConfig {
  enabled: boolean
  startNumber: number
  format: NumberFormat
  startAtPageId: string | null
}

export interface BookMeta {
  title: string
  author: string
  publisher: string
  language: string
}

export interface PageSetup {
  pageSize: PageSize
  customWidthMm: number
  customHeightMm: number
  layoutType: LayoutType
}

export interface Project {
  id: string
  meta: BookMeta
  pageSetup: PageSetup
  chapters: Chapter[]
  pages: Record<string, BookPage>
  coverPageId: string
  pageOrder: string[] // global order including cover, used for numbering
  numbering: PageNumberingConfig
  globalHeaderFooter: PageHeaderFooter
  createdAt: number
  updatedAt: number
}

export type SelectionType = 'none' | 'page' | 'text' | 'image'

export interface ImageAttributes {
  width: number
  height: number
  rotation: number
  border: boolean
  shadow: boolean
  caption: string
  align: 'left' | 'center' | 'right'
}

export const FONT_FAMILIES = [
  'Inter',
  'Lora',
  'Noto Sans',
  'Noto Serif',
  'Noto Sans Devanagari',
  'Noto Sans Oriya',
  'Noto Sans Bengali',
  'Noto Sans Tamil',
  'Noto Sans Telugu',
  'Noto Sans Malayalam',
  'Noto Sans Kannada',
  'Noto Nastaliq Urdu',
  'Georgia',
  'Times New Roman',
  'Arial',
  'Courier New',
]

export const LANGUAGES = [
  'English',
  'Hindi',
  'Odia',
  'Bengali',
  'Telugu',
  'Tamil',
  'Malayalam',
  'Kannada',
  'Urdu',
  'Other',
]
