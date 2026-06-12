import { useEffect } from 'react'
import { useBookStore } from '../store/useBookStore'

/**
 * Periodically persists the active project to IndexedDB, in addition to the
 * debounced save triggered by individual edits. This acts as a safety net.
 */
export function useAutosave(intervalMs = 8000) {
  const project = useBookStore((s) => s.project)
  const persist = useBookStore((s) => s.persist)

  useEffect(() => {
    if (!project) return
    const interval = setInterval(() => {
      persist()
    }, intervalMs)
    return () => clearInterval(interval)
  }, [project?.id, intervalMs, persist])
}
