import { useEffect, useRef } from 'react'
import { useBookStore } from '../store/useBookStore'
import { renderPageThumbnail } from '../utils/thumbnail'

/**
 * Watches the active project and regenerates page thumbnails whenever a
 * page's renderable content, layout, margins, background, or header/footer
 * configuration changes. Debounced and serialized (one render at a time) to
 * avoid hammering the main thread while typing.
 */
export function useLiveThumbnails() {
  const project = useBookStore((s) => s.project)
  const updateThumbnail = useBookStore((s) => s.updateThumbnail)

  const lastSignatures = useRef<Map<string, string>>(new Map())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const renderingRef = useRef(false)
  const queueRef = useRef<Set<string>>(new Set())

  function signatureFor(proj: NonNullable<typeof project>, page: ReturnType<typeof Object>) {
    return JSON.stringify({
      content: (page as any).content,
      margins: (page as any).margins,
      layoutType: (page as any).layoutType,
      columnGap: (page as any).columnGap,
      background: (page as any).background,
      headerFooter: (page as any).headerFooter,
      globalHF: proj.globalHeaderFooter,
      pageSize: proj.pageSetup,
      meta: proj.meta,
    })
  }

  function processQueue() {
    if (renderingRef.current) return
    const proj = useBookStore.getState().project
    if (!proj) return
    const next = queueRef.current.values().next()
    if (next.done) return
    const pageId = next.value
    queueRef.current.delete(pageId)
    const page = proj.pages[pageId]
    if (!page) {
      processQueue()
      return
    }

    renderingRef.current = true
    renderPageThumbnail(proj, page)
      .then((dataUrl) => {
        lastSignatures.current.set(pageId, signatureFor(proj, page))
        updateThumbnail(pageId, dataUrl)
      })
      .catch(() => {
        /* ignore thumbnail render errors */
      })
      .finally(() => {
        renderingRef.current = false
        if (queueRef.current.size > 0) {
          setTimeout(processQueue, 50)
        }
      })
  }

  useEffect(() => {
    if (!project) return

    for (const pageId of project.pageOrder) {
      const page = project.pages[pageId]
      if (!page) continue
      const sig = signatureFor(project, page)
      if (lastSignatures.current.get(pageId) !== sig) {
        queueRef.current.add(pageId)
      }
    }

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      processQueue()
    }, 700)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project])
}
