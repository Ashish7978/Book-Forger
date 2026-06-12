import { useState } from 'react'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import TopBar from './TopBar'
import PagesPanel from '../panels/PagesPanel'
import PageCanvas from '../canvas/PageCanvas'
import PropertiesPanel from '../panels/PropertiesPanel'
import ExportModal from '../modals/ExportModal'
import BookSettingsModal from '../modals/BookSettingsModal'
import { useBookStore } from '../../store/useBookStore'
import { useAutosave } from '../../hooks/useAutosave'
import { useLiveThumbnails } from '../../hooks/useLiveThumbnails'

export default function Workspace() {
  useAutosave()
  useLiveThumbnails()
  const closeProject = useBookStore((s) => s.closeProject)
  const persist = useBookStore((s) => s.persist)
  const isPreviewMode = useBookStore((s) => s.isPreviewMode)
  const [editor, setEditor] = useState<any>(null)
  const [showExport, setShowExport] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  async function handleClose() {
    await persist()
    closeProject()
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex h-screen flex-col bg-canvas">
        <TopBar
          onOpenExport={() => setShowExport(true)}
          onOpenBookSettings={() => setShowSettings(true)}
          onCloseProject={handleClose}
        />

        <div className="flex flex-1 overflow-hidden">
          {!isPreviewMode && (
            <aside className="w-64 flex-shrink-0 border-r border-gray-200 bg-white">
              <PagesPanel />
            </aside>
          )}

          <PageCanvas onEditorReady={setEditor} />

          {!isPreviewMode && (
            <aside className="w-72 flex-shrink-0 border-l border-gray-200 bg-white">
              <PropertiesPanel editor={editor} />
            </aside>
          )}
        </div>
      </div>

      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
      {showSettings && <BookSettingsModal onClose={() => setShowSettings(false)} />}
    </DndProvider>
  )
}
