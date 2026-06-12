import { create } from 'zustand'
import type {
  BookPage,
  Chapter,
  HeaderFooterSlot,
  Margins,
  PageHeaderFooter,
  Project,
  SelectionType,
} from '../types'
import {
  createBlankPage,
  createChapter,
  newId,
  getPageContentMetrics,
} from '../utils/project'
import { splitContentAtOverflow, pullContentIfRoom, isContentEmpty } from '../utils/pagination'
import { saveProject as dbSaveProject } from '../db/database'

export type SaveStatus = 'idle' | 'saving' | 'saved'

interface SelectionState {
  type: SelectionType
  pageId: string | null
  imageElementId: string | null
}

interface BookForgeState {
  project: Project | null
  activePageId: string | null
  selection: SelectionState
  saveStatus: SaveStatus
  isPreviewMode: boolean
  expandedChapters: Record<string, boolean>

  // project lifecycle
  setProject: (project: Project) => void
  closeProject: () => void

  // navigation / selection
  setActivePage: (pageId: string) => void
  setSelection: (selection: Partial<SelectionState>) => void
  clearSelection: () => void
  togglePreview: () => void
  toggleChapterExpanded: (chapterId: string) => void

  // chapters
  addChapter: (title?: string) => void
  renameChapter: (chapterId: string, title: string) => void
  setChapterSubtitle: (chapterId: string, subtitle: string) => void
  deleteChapter: (chapterId: string) => void
  reorderChapters: (sourceIndex: number, destIndex: number) => void

  // pages
  addPage: (chapterId: string, afterPageId?: string) => void
  deletePage: (pageId: string) => void
  duplicatePage: (pageId: string) => void
  reorderPages: (chapterId: string, sourceIndex: number, destIndex: number) => void
  movePageToChapter: (pageId: string, fromChapterId: string, toChapterId: string, destIndex: number) => void
  updatePageContent: (pageId: string, content: string) => void
  reflowFromPage: (pageId: string) => void
  updatePageTitle: (pageId: string, title: string) => void
  updatePageMargins: (pageId: string, margins: Margins) => void
  updatePageLayout: (pageId: string, layoutType: 'single' | 'two-column') => void
  updatePageColumnGap: (pageId: string, gap: number) => void
  updatePageBackground: (pageId: string, color: string) => void
  updatePageHeaderFooter: (pageId: string, hf: PageHeaderFooter) => void
  updateThumbnail: (pageId: string, dataUrl: string) => void

  // global settings
  updateGlobalHeaderFooter: (hf: PageHeaderFooter) => void
  updateNumbering: (numbering: Project['numbering']) => void
  updateMeta: (meta: Project['meta']) => void

  // persistence
  persist: () => Promise<void>
  scheduleSave: () => void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null
let reflowTimer: ReturnType<typeof setTimeout> | null = null

function scheduleReflow(pageId: string, get: () => BookForgeState) {
  if (reflowTimer) clearTimeout(reflowTimer)
  reflowTimer = setTimeout(() => {
    get().reflowFromPage(pageId)
  }, 500)
}

function prependBlocks(overflowHtml: string, existingHtml: string): string {
  if (!overflowHtml) return existingHtml
  const existingTrimmed = isContentEmpty(existingHtml) ? '' : existingHtml
  return overflowHtml + existingTrimmed
}

function touch(project: Project): Project {
  return { ...project, updatedAt: Date.now() }
}

export const useBookStore = create<BookForgeState>((set, get) => ({
  project: null,
  activePageId: null,
  selection: { type: 'none', pageId: null, imageElementId: null },
  saveStatus: 'idle',
  isPreviewMode: false,
  expandedChapters: {},

  setProject: (project) => {
    const expanded: Record<string, boolean> = {}
    project.chapters.forEach((c) => (expanded[c.id] = true))
    set({
      project,
      activePageId: project.pageOrder[0] ?? null,
      selection: { type: 'page', pageId: project.pageOrder[0] ?? null, imageElementId: null },
      expandedChapters: expanded,
      saveStatus: 'idle',
      isPreviewMode: false,
    })
  },

  closeProject: () => {
    set({ project: null, activePageId: null, selection: { type: 'none', pageId: null, imageElementId: null } })
  },

  setActivePage: (pageId) => {
    set({ activePageId: pageId, selection: { type: 'page', pageId, imageElementId: null } })
  },

  setSelection: (selection) => {
    set((state) => ({ selection: { ...state.selection, ...selection } }))
  },

  clearSelection: () => {
    set((state) => ({
      selection: { type: 'page', pageId: state.activePageId, imageElementId: null },
    }))
  },

  togglePreview: () => set((state) => ({ isPreviewMode: !state.isPreviewMode })),

  toggleChapterExpanded: (chapterId) =>
    set((state) => ({
      expandedChapters: { ...state.expandedChapters, [chapterId]: !state.expandedChapters[chapterId] },
    })),

  addChapter: (title) => {
    const state = get()
    if (!state.project) return
    const chapterNumber = state.project.chapters.length + 1
    const { chapter, page } = createChapter(title || `Chapter ${chapterNumber}`, state.project.pageSetup.layoutType)
    const project = touch({
      ...state.project,
      chapters: [...state.project.chapters, chapter],
      pages: { ...state.project.pages, [page.id]: page },
      pageOrder: [...state.project.pageOrder, page.id],
    })
    set({
      project,
      expandedChapters: { ...state.expandedChapters, [chapter.id]: true },
      activePageId: page.id,
      selection: { type: 'page', pageId: page.id, imageElementId: null },
    })
    get().scheduleSave()
  },

  renameChapter: (chapterId, title) => {
    const state = get()
    if (!state.project) return
    const chapters = state.project.chapters.map((c) => (c.id === chapterId ? { ...c, title } : c))
    set({ project: touch({ ...state.project, chapters }) })
    get().scheduleSave()
  },

  setChapterSubtitle: (chapterId, subtitle) => {
    const state = get()
    if (!state.project) return
    const chapters = state.project.chapters.map((c) => (c.id === chapterId ? { ...c, subtitle } : c))
    set({ project: touch({ ...state.project, chapters }) })
    get().scheduleSave()
  },

  deleteChapter: (chapterId) => {
    const state = get()
    if (!state.project) return
    if (state.project.chapters.length <= 1) return // keep at least one chapter

    const chapter = state.project.chapters.find((c) => c.id === chapterId)
    if (!chapter) return

    const remainingChapters = state.project.chapters.filter((c) => c.id !== chapterId)
    const pages = { ...state.project.pages }
    chapter.pageIds.forEach((pid) => delete pages[pid])
    const pageOrder = state.project.pageOrder.filter((pid) => !chapter.pageIds.includes(pid))

    let activePageId = state.activePageId
    if (activePageId && chapter.pageIds.includes(activePageId)) {
      activePageId = pageOrder[0] ?? null
    }

    const project = touch({
      ...state.project,
      chapters: remainingChapters,
      pages,
      pageOrder,
    })
    set({
      project,
      activePageId,
      selection: { type: 'page', pageId: activePageId, imageElementId: null },
    })
    get().scheduleSave()
  },

  reorderChapters: (sourceIndex, destIndex) => {
    const state = get()
    if (!state.project) return
    const chapters = [...state.project.chapters]
    const [moved] = chapters.splice(sourceIndex, 1)
    chapters.splice(destIndex, 0, moved)

    // rebuild pageOrder: cover stays first, then pages follow chapter order
    const pageOrder = [
      state.project.coverPageId,
      ...chapters.flatMap((c) => c.pageIds),
    ]

    set({ project: touch({ ...state.project, chapters, pageOrder }) })
    get().scheduleSave()
  },

  addPage: (chapterId, afterPageId) => {
    const state = get()
    if (!state.project) return
    const chapter = state.project.chapters.find((c) => c.id === chapterId)
    if (!chapter) return
    const newPage = createBlankPage(chapterId, state.project.pageSetup.layoutType)

    let insertIndex = chapter.pageIds.length
    if (afterPageId) {
      const idx = chapter.pageIds.indexOf(afterPageId)
      if (idx >= 0) insertIndex = idx + 1
    }

    const newChapterPageIds = [...chapter.pageIds]
    newChapterPageIds.splice(insertIndex, 0, newPage.id)

    const chapters = state.project.chapters.map((c) =>
      c.id === chapterId ? { ...c, pageIds: newChapterPageIds } : c
    )

    // rebuild global page order
    const pageOrder = [
      state.project.coverPageId,
      ...chapters.flatMap((c) => c.pageIds),
    ]

    const project = touch({
      ...state.project,
      chapters,
      pages: { ...state.project.pages, [newPage.id]: newPage },
      pageOrder,
    })

    set({
      project,
      activePageId: newPage.id,
      selection: { type: 'page', pageId: newPage.id, imageElementId: null },
    })
    get().scheduleSave()
  },

  deletePage: (pageId) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page || page.type === 'cover') return

    const chapter = state.project.chapters.find((c) => c.pageIds.includes(pageId))
    if (!chapter) return
    if (chapter.pageIds.length <= 1) return // keep at least one page per chapter

    const newPageIds = chapter.pageIds.filter((id) => id !== pageId)
    const chapters = state.project.chapters.map((c) =>
      c.id === chapter.id ? { ...c, pageIds: newPageIds } : c
    )

    const pages = { ...state.project.pages }
    delete pages[pageId]

    const pageOrder = state.project.pageOrder.filter((id) => id !== pageId)

    let activePageId = state.activePageId
    if (activePageId === pageId) {
      const idx = state.project.pageOrder.indexOf(pageId)
      activePageId = pageOrder[Math.max(0, idx - 1)] ?? pageOrder[0] ?? null
    }

    const project = touch({ ...state.project, chapters, pages, pageOrder })
    set({
      project,
      activePageId,
      selection: { type: 'page', pageId: activePageId, imageElementId: null },
    })
    get().scheduleSave()
  },

  duplicatePage: (pageId) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page || page.type === 'cover') return

    const chapter = state.project.chapters.find((c) => c.pageIds.includes(pageId))
    if (!chapter) return

    const newPage: BookPage = {
      ...page,
      id: newId(),
      title: page.title + ' (Copy)',
    }

    const idx = chapter.pageIds.indexOf(pageId)
    const newPageIds = [...chapter.pageIds]
    newPageIds.splice(idx + 1, 0, newPage.id)

    const chapters = state.project.chapters.map((c) =>
      c.id === chapter.id ? { ...c, pageIds: newPageIds } : c
    )

    const pageOrder = [
      state.project.coverPageId,
      ...chapters.flatMap((c) => c.pageIds),
    ]

    const project = touch({
      ...state.project,
      chapters,
      pages: { ...state.project.pages, [newPage.id]: newPage },
      pageOrder,
    })

    set({
      project,
      activePageId: newPage.id,
      selection: { type: 'page', pageId: newPage.id, imageElementId: null },
    })
    get().scheduleSave()
  },

  reorderPages: (chapterId, sourceIndex, destIndex) => {
    const state = get()
    if (!state.project) return
    const chapters = state.project.chapters.map((c) => {
      if (c.id !== chapterId) return c
      const pageIds = [...c.pageIds]
      const [moved] = pageIds.splice(sourceIndex, 1)
      pageIds.splice(destIndex, 0, moved)
      return { ...c, pageIds }
    })

    const pageOrder = [
      state.project.coverPageId,
      ...chapters.flatMap((c) => c.pageIds),
    ]

    set({ project: touch({ ...state.project, chapters, pageOrder }) })
    get().scheduleSave()
  },

  movePageToChapter: (pageId, fromChapterId, toChapterId, destIndex) => {
    const state = get()
    if (!state.project) return
    if (fromChapterId === toChapterId) return

    const chapters = state.project.chapters.map((c) => {
      if (c.id === fromChapterId) {
        return { ...c, pageIds: c.pageIds.filter((id) => id !== pageId) }
      }
      if (c.id === toChapterId) {
        const pageIds = [...c.pageIds]
        pageIds.splice(destIndex, 0, pageId)
        return { ...c, pageIds }
      }
      return c
    })

    // ensure source chapter retains at least one page
    const fromChapter = chapters.find((c) => c.id === fromChapterId)
    if (fromChapter && fromChapter.pageIds.length === 0) return

    const pages = {
      ...state.project.pages,
      [pageId]: { ...state.project.pages[pageId], chapterId: toChapterId },
    }

    const pageOrder = [
      state.project.coverPageId,
      ...chapters.flatMap((c) => c.pageIds),
    ]

    set({ project: touch({ ...state.project, chapters, pages, pageOrder }) })
    get().scheduleSave()
  },

  updatePageContent: (pageId, content) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, content } }
    set({ project: touch({ ...state.project, pages }) })
    scheduleReflow(pageId, get)
    get().scheduleSave()
  },

  /**
   * Reflows content starting at `pageId` forward through the rest of its
   * chapter: pushes overflowing trailing blocks to the next page (creating
   * new pages as needed), or pulls leading blocks back from the next page
   * if the current page has spare room. Cascades until stable or the
   * chapter end is reached. Trailing empty pages created by pulling are
   * removed (except the chapter's last remaining page).
   */
  reflowFromPage: (pageId) => {
    const state = get()
    if (!state.project) return
    let project = state.project

    const chapter = project.chapters.find((c) => c.pageIds.includes(pageId))
    if (!chapter) return

    let pages = { ...project.pages }
    let chapters = project.chapters.map((c) => ({ ...c, pageIds: [...c.pageIds] }))
    let chapterRef = chapters.find((c) => c.id === chapter.id)!

    let currentId: string = pageId
    let guard = 0
    const MAX_ITER = 200

    while (guard++ < MAX_ITER) {
      const current = pages[currentId]
      if (!current) break
      const metrics = getPageContentMetrics(project, current)

      // 1. Check for overflow -> push to next page
      const split = splitContentAtOverflow(current.content, metrics)
      if (split.didSplit) {
        pages[currentId] = { ...current, content: split.fitting }

        let idx = chapterRef.pageIds.indexOf(currentId)
        let nextId = chapterRef.pageIds[idx + 1]

        if (!nextId) {
          // create a new page to receive overflow
          const newPage = createBlankPage(chapterRef.id, project.pageSetup.layoutType)
          newPage.content = split.overflow
          pages[newPage.id] = newPage
          chapterRef.pageIds.splice(idx + 1, 0, newPage.id)
          nextId = newPage.id
        } else {
          const nextPage = pages[nextId]
          pages[nextId] = { ...nextPage, content: prependBlocks(split.overflow, nextPage.content) }
        }

        currentId = nextId
        continue
      }

      // 2. Check if there's room to pull from the next page
      let idx = chapterRef.pageIds.indexOf(currentId)
      const nextId = chapterRef.pageIds[idx + 1]
      if (nextId) {
        const nextPage = pages[nextId]
        const pull = pullContentIfRoom(current.content, nextPage.content, metrics)
        if (pull) {
          pages[currentId] = { ...current, content: pull.current }
          pages[nextId] = { ...nextPage, content: pull.remainder }
          // stay on currentId to re-check after pulling more, but also
          // give the next page a chance to reflow from its new (shrunk) state
          continue
        }
      }

      // 3. If next page is now empty and not the only page in the chapter, remove it
      if (nextId) {
        const nextPage = pages[nextId]
        const nextIdx = chapterRef.pageIds.indexOf(nextId)
        const isLastPage = nextIdx === chapterRef.pageIds.length - 1
        if (isContentEmpty(nextPage.content) && chapterRef.pageIds.length > 1) {
          // don't remove if it's the active page (avoid yanking the page the
          // user is currently viewing) — but it's fine if it's not active
          const activeId = get().activePageId
          if (nextId !== activeId || !isLastPage) {
            if (nextId !== activeId) {
              chapterRef.pageIds.splice(nextIdx, 1)
              delete pages[nextId]
              continue
            }
          }
        }
      }

      // stable for this page; advance to next page to continue cascading
      if (nextId) {
        currentId = nextId
        continue
      }

      break
    }

    chapters = chapters.map((c) => (c.id === chapterRef.id ? chapterRef : c))
    const pageOrder = [project.coverPageId, ...chapters.flatMap((c) => c.pageIds)]

    project = { ...project, pages, chapters, pageOrder, updatedAt: Date.now() }

    let activePageId = get().activePageId
    if (activePageId && !pages[activePageId]) {
      activePageId = chapterRef.pageIds[0] ?? project.pageOrder[0] ?? null
    }

    set({ project, activePageId })
  },

  updatePageTitle: (pageId, title) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, title } }
    set({ project: touch({ ...state.project, pages }) })
    get().scheduleSave()
  },

  updatePageMargins: (pageId, margins) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, margins } }
    set({ project: touch({ ...state.project, pages }) })
    scheduleReflow(pageId, get)
    get().scheduleSave()
  },

  updatePageLayout: (pageId, layoutType) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, layoutType } }
    set({ project: touch({ ...state.project, pages }) })
    scheduleReflow(pageId, get)
    get().scheduleSave()
  },

  updatePageColumnGap: (pageId, gap) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, columnGap: gap } }
    set({ project: touch({ ...state.project, pages }) })
    scheduleReflow(pageId, get)
    get().scheduleSave()
  },

  updatePageBackground: (pageId, color) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, background: { color } } }
    set({ project: touch({ ...state.project, pages }) })
    get().scheduleSave()
  },

  updatePageHeaderFooter: (pageId, hf) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, headerFooter: hf } }
    set({ project: touch({ ...state.project, pages }) })
    get().scheduleSave()
  },

  updateThumbnail: (pageId, dataUrl) => {
    const state = get()
    if (!state.project) return
    const page = state.project.pages[pageId]
    if (!page) return
    const pages = { ...state.project.pages, [pageId]: { ...page, thumbnail: dataUrl } }
    set({ project: { ...state.project, pages } })
  },

  updateGlobalHeaderFooter: (hf) => {
    const state = get()
    if (!state.project) return
    set({ project: touch({ ...state.project, globalHeaderFooter: hf }) })
    get().scheduleSave()
  },

  updateNumbering: (numbering) => {
    const state = get()
    if (!state.project) return
    set({ project: touch({ ...state.project, numbering }) })
    get().scheduleSave()
  },

  updateMeta: (meta) => {
    const state = get()
    if (!state.project) return
    set({ project: touch({ ...state.project, meta }) })
    get().scheduleSave()
  },

  persist: async () => {
    const state = get()
    if (!state.project) return
    set({ saveStatus: 'saving' })
    await dbSaveProject(state.project)
    set({ saveStatus: 'saved' })
  },

  scheduleSave: () => {
    if (saveTimer) clearTimeout(saveTimer)
    set({ saveStatus: 'saving' })
    saveTimer = setTimeout(() => {
      get().persist()
    }, 1200)
  },
}))

export function emptySlot(position: 'left' | 'center' | 'right'): HeaderFooterSlot {
  return { enabled: false, contentType: 'none', customText: '', position }
}
