import { useDrag, useDrop } from 'react-dnd'
import { useRef, useState } from 'react'
import { useBookStore } from '../../store/useBookStore'
import { computePageNumbers } from '../../utils/project'

const ITEM_TYPE_PAGE = 'PAGE'
const ITEM_TYPE_CHAPTER = 'CHAPTER'

export default function PagesPanel() {
  const project = useBookStore((s) => s.project)
  const activePageId = useBookStore((s) => s.activePageId)
  const setActivePage = useBookStore((s) => s.setActivePage)
  const addChapter = useBookStore((s) => s.addChapter)
  const expandedChapters = useBookStore((s) => s.expandedChapters)
  const toggleChapterExpanded = useBookStore((s) => s.toggleChapterExpanded)
  const reorderChapters = useBookStore((s) => s.reorderChapters)

  if (!project) return null

  const pageNumbers = computePageNumbers(project)
  const coverPage = project.pages[project.coverPageId]

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <h2 className="text-sm font-bold text-ink">Book Structure</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {/* Cover page */}
        {coverPage && (
          <PageThumbnail
            pageId={coverPage.id}
            label="Cover"
            isActive={activePageId === coverPage.id}
            isCover
            onClick={() => setActivePage(coverPage.id)}
          />
        )}

        {/* Chapters */}
        <div className="mt-2 space-y-1">
          {project.chapters.map((chapter, index) => (
            <ChapterBlock
              key={chapter.id}
              chapterIndex={index}
              chapterId={chapter.id}
              expanded={expandedChapters[chapter.id] ?? true}
              onToggle={() => toggleChapterExpanded(chapter.id)}
              activePageId={activePageId}
              onSelectPage={setActivePage}
              pageNumbers={pageNumbers}
              reorderChapters={reorderChapters}
            />
          ))}
        </div>
      </div>

      <div className="border-t border-gray-100 p-3">
        <button
          onClick={() => addChapter()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 py-2 text-sm font-semibold text-gray-500 transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-600"
        >
          <PlusIcon />
          Add Chapter
        </button>
      </div>
    </div>
  )
}

function ChapterBlock({
  chapterIndex,
  chapterId,
  expanded,
  onToggle,
  activePageId,
  onSelectPage,
  pageNumbers,
  reorderChapters,
}: {
  chapterIndex: number
  chapterId: string
  expanded: boolean
  onToggle: () => void
  activePageId: string | null
  onSelectPage: (id: string) => void
  pageNumbers: Record<string, string>
  reorderChapters: (src: number, dest: number) => void
}) {
  const project = useBookStore((s) => s.project)
  const renameChapter = useBookStore((s) => s.renameChapter)
  const deleteChapter = useBookStore((s) => s.deleteChapter)
  const addPage = useBookStore((s) => s.addPage)
  const reorderPages = useBookStore((s) => s.reorderPages)
  const movePageToChapter = useBookStore((s) => s.movePageToChapter)
  const [editing, setEditing] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')

  const ref = useRef<HTMLDivElement>(null)

  const [{ isDragging }, drag] = useDrag({
    type: ITEM_TYPE_CHAPTER,
    item: { index: chapterIndex },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  })

  const [, drop] = useDrop({
    accept: ITEM_TYPE_CHAPTER,
    hover: (item: { index: number }) => {
      if (item.index === chapterIndex) return
      reorderChapters(item.index, chapterIndex)
      item.index = chapterIndex
    },
  })

  drag(drop(ref))

  if (!project) return null
  const chapter = project.chapters.find((c) => c.id === chapterId)
  if (!chapter) return null

  return (
    <div ref={ref} style={{ opacity: isDragging ? 0.4 : 1 }}>
      <div className="group flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-gray-50">
        <button onClick={onToggle} className="flex h-5 w-5 items-center justify-center text-gray-400">
          <ChevronIcon expanded={expanded} />
        </button>
        <FolderIcon />
        {editing ? (
          <input
            autoFocus
            className="flex-1 rounded border border-accent-300 bg-white px-1.5 py-0.5 text-sm"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => {
              if (titleDraft.trim()) renameChapter(chapter.id, titleDraft.trim())
              setEditing(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
              if (e.key === 'Escape') setEditing(false)
            }}
          />
        ) : (
          <span
            className="flex-1 cursor-pointer truncate text-sm font-semibold text-ink"
            onDoubleClick={() => {
              setTitleDraft(chapter.title)
              setEditing(true)
            }}
            title="Double-click to rename"
          >
            {chapter.title}
          </span>
        )}

        <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
          <IconBtn title="Add page" onClick={() => addPage(chapter.id)}>
            <PlusIcon />
          </IconBtn>
          <IconBtn title="Rename" onClick={() => { setTitleDraft(chapter.title); setEditing(true) }}>
            <EditIcon />
          </IconBtn>
          {project.chapters.length > 1 && (
            <IconBtn title="Delete chapter" danger onClick={() => deleteChapter(chapter.id)}>
              <TrashIcon />
            </IconBtn>
          )}
        </div>
      </div>

      {expanded && (
        <div className="ml-5 space-y-1 border-l border-gray-100 pl-2">
          {chapter.pageIds.map((pageId, pageIndex) => (
            <DraggablePage
              key={pageId}
              pageId={pageId}
              pageIndex={pageIndex}
              chapterId={chapter.id}
              isActive={activePageId === pageId}
              label={`Page ${pageNumbers[pageId] || pageIndex + 1}`}
              onSelect={() => onSelectPage(pageId)}
              reorderPages={reorderPages}
              movePageToChapter={movePageToChapter}
            />
          ))}
          {chapter.pageIds.length === 0 && (
            <button
              onClick={() => addPage(chapter.id)}
              className="w-full rounded-md border border-dashed border-gray-200 py-1.5 text-xs text-gray-400 hover:border-accent-300 hover:text-accent-500"
            >
              + Add page
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function DraggablePage({
  pageId,
  pageIndex,
  chapterId,
  isActive,
  label,
  onSelect,
  reorderPages,
  movePageToChapter,
}: {
  pageId: string
  pageIndex: number
  chapterId: string
  isActive: boolean
  label: string
  onSelect: () => void
  reorderPages: (chapterId: string, src: number, dest: number) => void
  movePageToChapter: (pageId: string, from: string, to: string, destIndex: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  const [{ isDragging }, drag] = useDrag({
    type: ITEM_TYPE_PAGE,
    item: { pageId, pageIndex, chapterId },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  })

  const [, drop] = useDrop({
    accept: ITEM_TYPE_PAGE,
    hover: (item: { pageId: string; pageIndex: number; chapterId: string }) => {
      if (item.pageId === pageId) return
      if (item.chapterId === chapterId) {
        if (item.pageIndex === pageIndex) return
        reorderPages(chapterId, item.pageIndex, pageIndex)
        item.pageIndex = pageIndex
      } else {
        movePageToChapter(item.pageId, item.chapterId, chapterId, pageIndex)
        item.chapterId = chapterId
        item.pageIndex = pageIndex
      }
    },
  })

  drag(drop(ref))

  return (
    <div ref={ref} style={{ opacity: isDragging ? 0.4 : 1 }}>
      <PageThumbnail pageId={pageId} label={label} isActive={isActive} onClick={onSelect} />
    </div>
  )
}

function PageThumbnail({
  pageId,
  label,
  isActive,
  isCover,
  onClick,
}: {
  pageId: string
  label: string
  isActive: boolean
  isCover?: boolean
  onClick: () => void
}) {
  const project = useBookStore((s) => s.project)
  const duplicatePage = useBookStore((s) => s.duplicatePage)
  const deletePage = useBookStore((s) => s.deletePage)
  const page = project?.pages[pageId]

  return (
    <div
      onClick={onClick}
      className={`group flex cursor-pointer items-center gap-2.5 rounded-lg border-2 p-1.5 transition ${
        isActive ? 'border-accent-500 bg-accent-50' : 'border-transparent hover:bg-gray-50'
      }`}
    >
      <div
        className={`flex h-12 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-sm border bg-white shadow-sm ${
          isActive ? 'border-accent-300' : 'border-gray-200'
        }`}
      >
        {page?.thumbnail ? (
          <img src={page.thumbnail} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full flex-col gap-0.5 p-1">
            <div className="h-0.5 w-full rounded-full bg-gray-200" />
            <div className="h-0.5 w-full rounded-full bg-gray-200" />
            <div className="h-0.5 w-2/3 rounded-full bg-gray-200" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className={`truncate text-xs font-semibold ${isActive ? 'text-accent-700' : 'text-ink'}`}>{label}</div>
        {page && page.title !== 'Cover' && page.title !== 'New Page' && (
          <div className="truncate text-[10px] text-gray-400">{page.title}</div>
        )}
      </div>
      {!isCover && (
        <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
          <IconBtn title="Duplicate" onClick={(e) => { e.stopPropagation(); duplicatePage(pageId) }}>
            <CopyIcon />
          </IconBtn>
          <IconBtn title="Delete" danger onClick={(e) => { e.stopPropagation(); deletePage(pageId) }}>
            <TrashIcon />
          </IconBtn>
        </div>
      )}
    </div>
  )
}

function IconBtn({ children, onClick, title, danger }: { children: React.ReactNode; onClick: (e: React.MouseEvent) => void; title: string; danger?: boolean }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`rounded p-1 transition ${danger ? 'text-gray-400 hover:bg-red-50 hover:text-red-500' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'}`}
    >
      {children}
    </button>
  )
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform .15s' }}>
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}
function FolderIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 text-accent-400">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </svg>
  )
}
function PlusIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
}
function EditIcon() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>
}
function CopyIcon() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
}
function TrashIcon() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
}
