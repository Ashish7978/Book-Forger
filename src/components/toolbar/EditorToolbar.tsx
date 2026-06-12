import type { Editor } from '@tiptap/react'
import { useState, useRef } from 'react'
import { FONT_FAMILIES } from '../../types'

interface ToolbarProps {
  editor: Editor | null
}

export default function EditorToolbar({ editor }: ToolbarProps) {
  const [colorOpen, setColorOpen] = useState(false)
  const [highlightOpen, setHighlightOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!editor) return null

  function insertImage(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      editor!.chain().focus().setImage({ src: reader.result as string } as any).run()
    }
    reader.readAsDataURL(file)
  }

  function insertTable() {
    editor!.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
  }

  const colors = ['#1f2430', '#e03131', '#2f9e44', '#1971c2', '#f08c00', '#9c36b5', '#495057', '#ffffff']
  const highlights = ['#fff3bf', '#d3f9d8', '#d0ebff', '#ffe3e3', '#e5dbff', '#ffec99']

  const fontSizes = ['10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '36', '48']

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-gray-100 bg-white px-3 py-2">
      {/* Undo/Redo */}
      <ToolGroup>
        <ToolButton title="Undo" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
          <UndoIcon />
        </ToolButton>
        <ToolButton title="Redo" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
          <RedoIcon />
        </ToolButton>
      </ToolGroup>

      <Divider />

      {/* Headings */}
      <ToolGroup>
        <select
          className="select-tool"
          value={
            editor.isActive('heading', { level: 1 }) ? 'h1' :
            editor.isActive('heading', { level: 2 }) ? 'h2' :
            editor.isActive('heading', { level: 3 }) ? 'h3' :
            editor.isActive('heading', { level: 4 }) ? 'h4' : 'p'
          }
          onChange={(e) => {
            const v = e.target.value
            if (v === 'p') editor.chain().focus().setParagraph().run()
            else editor.chain().focus().toggleHeading({ level: Number(v[1]) as 1 | 2 | 3 | 4 }).run()
          }}
        >
          <option value="p">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
        </select>
      </ToolGroup>

      <Divider />

      {/* Font family */}
      <ToolGroup>
        <select
          className="select-tool w-32"
          value={editor.getAttributes('textStyle').fontFamily || ''}
          onChange={(e) => {
            if (e.target.value) editor.chain().focus().setFontFamily(e.target.value).run()
            else editor.chain().focus().unsetFontFamily().run()
          }}
        >
          <option value="">Font</option>
          {FONT_FAMILIES.map((f) => (
            <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
          ))}
        </select>

        {/* Font size via inline style on textStyle mark */}
        <select
          className="select-tool w-16"
          value={(editor.getAttributes('textStyle').fontSize || '').replace('px', '')}
          onChange={(e) => {
            const val = e.target.value
            if (val) {
              editor.chain().focus().setMark('textStyle', { fontSize: `${val}px` }).run()
            }
          }}
        >
          <option value="">Size</option>
          {fontSizes.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </ToolGroup>

      <Divider />

      {/* Text formatting */}
      <ToolGroup>
        <ToolButton title="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <BoldIcon />
        </ToolButton>
        <ToolButton title="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <ItalicIcon />
        </ToolButton>
        <ToolButton title="Underline" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <UnderlineIcon />
        </ToolButton>
        <ToolButton title="Strikethrough" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <StrikeIcon />
        </ToolButton>
        <ToolButton title="Superscript" active={editor.isActive('superscript')} onClick={() => editor.chain().focus().toggleSuperscript().run()}>
          <SupIcon />
        </ToolButton>
        <ToolButton title="Subscript" active={editor.isActive('subscript')} onClick={() => editor.chain().focus().toggleSubscript().run()}>
          <SubIcon />
        </ToolButton>
      </ToolGroup>

      <Divider />

      {/* Color & highlight */}
      <ToolGroup>
        <div className="relative">
          <ToolButton title="Text color" onClick={() => { setColorOpen((v) => !v); setHighlightOpen(false) }}>
            <TextColorIcon color={editor.getAttributes('textStyle').color || '#1f2430'} />
          </ToolButton>
          {colorOpen && (
            <ColorPopover
              colors={colors}
              onPick={(c) => { editor.chain().focus().setColor(c).run(); setColorOpen(false) }}
              onClear={() => { editor.chain().focus().unsetColor().run(); setColorOpen(false) }}
            />
          )}
        </div>
        <div className="relative">
          <ToolButton title="Highlight color" onClick={() => { setHighlightOpen((v) => !v); setColorOpen(false) }}>
            <HighlightIcon />
          </ToolButton>
          {highlightOpen && (
            <ColorPopover
              colors={highlights}
              onPick={(c) => { editor.chain().focus().toggleHighlight({ color: c }).run(); setHighlightOpen(false) }}
              onClear={() => { editor.chain().focus().unsetHighlight().run(); setHighlightOpen(false) }}
            />
          )}
        </div>
      </ToolGroup>

      <Divider />

      {/* Alignment */}
      <ToolGroup>
        <ToolButton title="Align left" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
          <AlignLeftIcon />
        </ToolButton>
        <ToolButton title="Align center" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
          <AlignCenterIcon />
        </ToolButton>
        <ToolButton title="Align right" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
          <AlignRightIcon />
        </ToolButton>
        <ToolButton title="Justify" active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()}>
          <AlignJustifyIcon />
        </ToolButton>
      </ToolGroup>

      <Divider />

      {/* Lists */}
      <ToolGroup>
        <ToolButton title="Bullet list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <ListBulletIcon />
        </ToolButton>
        <ToolButton title="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListNumberedIcon />
        </ToolButton>
        <ToolButton title="Indent" onClick={() => editor.chain().focus().sinkListItem('listItem').run()}>
          <IndentIcon />
        </ToolButton>
        <ToolButton title="Outdent" onClick={() => editor.chain().focus().liftListItem('listItem').run()}>
          <OutdentIcon />
        </ToolButton>
      </ToolGroup>

      <Divider />

      {/* Insert */}
      <ToolGroup>
        <ToolButton title="Insert image" onClick={() => fileInputRef.current?.click()}>
          <ImageIcon />
        </ToolButton>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) insertImage(file)
            e.target.value = ''
          }}
        />
        <ToolButton title="Insert table" onClick={insertTable}>
          <TableIcon />
        </ToolButton>
        <ToolButton title="Horizontal line" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          <HrIcon />
        </ToolButton>
        <ToolButton title="Page break" onClick={() => editor.chain().focus().setPageBreak().run()}>
          <PageBreakIcon />
        </ToolButton>
      </ToolGroup>
    </div>
  )
}

function ToolGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-0.5">{children}</div>
}

function Divider() {
  return <div className="mx-1 h-5 w-px bg-gray-200" />
}

function ToolButton({
  children,
  onClick,
  active,
  disabled,
  title,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  disabled?: boolean
  title: string
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-8 w-8 items-center justify-center rounded-md transition ${
        active ? 'bg-accent-100 text-accent-700' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
      } disabled:cursor-not-allowed disabled:opacity-30`}
    >
      {children}
    </button>
  )
}

function ColorPopover({ colors, onPick, onClear }: { colors: string[]; onPick: (c: string) => void; onClear: () => void }) {
  return (
    <div className="absolute left-0 top-9 z-20 grid w-44 grid-cols-4 gap-1.5 rounded-xl border border-gray-100 bg-white p-2.5 shadow-page">
      {colors.map((c) => (
        <button
          key={c}
          onClick={() => onPick(c)}
          className="h-7 w-7 rounded-md border border-gray-200 transition hover:scale-110"
          style={{ backgroundColor: c }}
          title={c}
        />
      ))}
      <button onClick={onClear} className="col-span-4 mt-1 rounded-md border border-gray-200 py-1 text-xs font-medium text-gray-500 hover:bg-gray-50">
        Clear
      </button>
    </div>
  )
}

/* ---- Icons ---- */
function UndoIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-15-6.7L3 13" /></svg> }
function RedoIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 15-6.7L21 13" /></svg> }
function BoldIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h8a4 4 0 0 1 0 8H6z" /><path d="M6 12h9a4 4 0 0 1 0 8H6z" /></svg> }
function ItalicIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="4" x2="10" y2="4" /><line x1="14" y1="20" x2="5" y2="20" /><line x1="15" y1="4" x2="9" y2="20" /></svg> }
function UnderlineIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3v7a6 6 0 0 0 12 0V3" /><line x1="4" y1="21" x2="20" y2="21" /></svg> }
function StrikeIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4H9a3 3 0 0 0-2.83 4" /><path d="M14 12a4 4 0 0 1 0 8H6" /><line x1="4" y1="12" x2="20" y2="12" /></svg> }
function SupIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19l6-10M10 19L4 9" /><path d="M15 6h5M15 6l2.5-2.5M20 6l-2.5 2.5" /></svg> }
function SubIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5l6 10M10 5L4 15" /><path d="M15 18h5M15 18l2.5-2.5M20 18l-2.5 2.5" /></svg> }
function TextColorIcon({ color }: { color: string }) {
  return (
    <span className="flex flex-col items-center">
      <svg width="16" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 18l5-12 5 12M6.5 14h7" /></svg>
      <span className="mt-0.5 h-1 w-4 rounded-sm" style={{ backgroundColor: color }} />
    </span>
  )
}
function HighlightIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l6-6 4 4-6 6H9z" /><path d="M3 21l3-3 3 3z" /><path d="M5 19l4-4" /></svg> }
function AlignLeftIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="14" y2="12" /><line x1="4" y1="18" x2="18" y2="18" /></svg> }
function AlignCenterIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="5" y1="18" x2="19" y2="18" /></svg> }
function AlignRightIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><line x1="10" y1="12" x2="20" y2="12" /><line x1="6" y1="18" x2="20" y2="18" /></svg> }
function AlignJustifyIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /></svg> }
function ListBulletIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="9" y1="6" x2="20" y2="6" /><line x1="9" y1="12" x2="20" y2="12" /><line x1="9" y1="18" x2="20" y2="18" /><circle cx="4.5" cy="6" r="1" fill="currentColor" /><circle cx="4.5" cy="12" r="1" fill="currentColor" /><circle cx="4.5" cy="18" r="1" fill="currentColor" /></svg> }
function ListNumberedIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="10" y1="6" x2="20" y2="6" /><line x1="10" y1="12" x2="20" y2="12" /><line x1="10" y1="18" x2="20" y2="18" /><text x="2" y="9" fontSize="7" fill="currentColor" stroke="none">1</text><text x="2" y="15" fontSize="7" fill="currentColor" stroke="none">2</text><text x="2" y="21" fontSize="7" fill="currentColor" stroke="none">3</text></svg> }
function IndentIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="11" y1="6" x2="20" y2="6" /><line x1="11" y1="12" x2="20" y2="12" /><line x1="11" y1="18" x2="20" y2="18" /><path d="M4 8l4 4-4 4" /></svg> }
function OutdentIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="11" y1="6" x2="20" y2="6" /><line x1="11" y1="12" x2="20" y2="12" /><line x1="11" y1="18" x2="20" y2="18" /><path d="M8 8l-4 4 4 4" /></svg> }
function ImageIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg> }
function TableIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="3" y1="15" x2="21" y2="15" /><line x1="12" y1="3" x2="12" y2="21" /></svg> }
function HrIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="12" x2="20" y2="12" /></svg> }
function PageBreakIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="8" rx="1" /><rect x="4" y="13" width="16" height="8" rx="1" /><line x1="4" y1="12" x2="2" y2="12" strokeDasharray="2" /><line x1="22" y1="12" x2="20" y2="12" strokeDasharray="2" /></svg> }
