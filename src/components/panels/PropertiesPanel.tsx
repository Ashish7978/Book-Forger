import { useBookStore } from '../../store/useBookStore'
import { FONT_FAMILIES } from '../../types'
import HeaderFooterEditor from './HeaderFooterEditor'

export default function PropertiesPanel({ editor }: { editor: any }) {
  const project = useBookStore((s) => s.project)
  const activePageId = useBookStore((s) => s.activePageId)
  const selection = useBookStore((s) => s.selection)

  if (!project || !activePageId) return null
  const page = project.pages[activePageId]
  if (!page) return null

  const showImageProps = selection.type === 'image' && editor?.isActive('image')
  const showTextProps = selection.type === 'text' && !showImageProps

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-gray-100 px-4 py-3">
        <h2 className="text-sm font-bold text-ink">
          {showImageProps ? 'Image Properties' : showTextProps ? 'Text Properties' : 'Page Properties'}
        </h2>
      </div>

      <div className="flex-1 px-4 py-4">
        {showImageProps && <ImageProperties editor={editor} />}
        {showTextProps && <TextProperties editor={editor} />}
        {!showImageProps && !showTextProps && <PageProperties pageId={activePageId} />}
      </div>
    </div>
  )
}

/* ----------------------------- TEXT PROPERTIES ----------------------------- */

function TextProperties({ editor }: { editor: any }) {
  if (!editor) return null

  const attrs = editor.getAttributes('textStyle')
  const lineHeight = editor.getAttributes('paragraph')?.lineHeight || ''

  return (
    <div className="space-y-5">
      <Section title="Typography">
        <FieldRow label="Font Family">
          <select
            className="input"
            value={attrs.fontFamily || ''}
            onChange={(e) => {
              if (e.target.value) editor.chain().focus().setFontFamily(e.target.value).run()
              else editor.chain().focus().unsetFontFamily().run()
            }}
          >
            <option value="">Default</option>
            {FONT_FAMILIES.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </FieldRow>

        <FieldRow label="Font Size">
          <select
            className="input"
            value={(attrs.fontSize || '').replace('px', '')}
            onChange={(e) => {
              if (e.target.value) editor.chain().focus().setFontSize(`${e.target.value}px`).run()
              else editor.chain().focus().unsetFontSize().run()
            }}
          >
            <option value="">Default</option>
            {['10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '36', '48', '64'].map((s) => (
              <option key={s} value={s}>{s}px</option>
            ))}
          </select>
        </FieldRow>

        <FieldRow label="Text Color">
          <input
            type="color"
            className="h-9 w-full cursor-pointer rounded-lg border border-gray-200"
            value={attrs.color || '#1f2430'}
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
          />
        </FieldRow>

        <FieldRow label="Highlight Color">
          <div className="flex items-center gap-2">
            <input
              type="color"
              className="h-9 flex-1 cursor-pointer rounded-lg border border-gray-200"
              defaultValue="#fff3bf"
              onChange={(e) => editor.chain().focus().toggleHighlight({ color: e.target.value }).run()}
            />
            <button
              className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-50"
              onClick={() => editor.chain().focus().unsetHighlight().run()}
            >
              Clear
            </button>
          </div>
        </FieldRow>
      </Section>

      <Section title="Paragraph">
        <FieldRow label="Line Height">
          <select
            className="input"
            value={lineHeight}
            onChange={(e) => {
              const value = e.target.value
              editor.chain().focus().updateAttributes('paragraph', { lineHeight: value || null }).run()
              editor.chain().focus().updateAttributes('heading', { lineHeight: value || null }).run()
            }}
          >
            <option value="">Default</option>
            {['1', '1.15', '1.5', '1.75', '2', '2.5'].map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </FieldRow>

        <FieldRow label="Letter Spacing">
          <select
            className="input"
            value={attrs.letterSpacing || ''}
            onChange={(e) => {
              const value = e.target.value
              if (value) editor.chain().focus().setMark('textStyle', { letterSpacing: value }).run()
              else editor.chain().focus().setMark('textStyle', { letterSpacing: null }).run()
            }}
          >
            <option value="">Default</option>
            {['0.5px', '1px', '1.5px', '2px', '3px', '4px'].map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </FieldRow>

        <FieldRow label="Alignment">
          <div className="grid grid-cols-4 gap-1.5">
            {(['left', 'center', 'right', 'justify'] as const).map((align) => (
              <button
                key={align}
                onClick={() => editor.chain().focus().setTextAlign(align).run()}
                className={`rounded-md border py-1.5 text-xs font-medium capitalize transition ${
                  editor.isActive({ textAlign: align })
                    ? 'border-accent-400 bg-accent-50 text-accent-700'
                    : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
              >
                {align[0].toUpperCase()}
              </button>
            ))}
          </div>
        </FieldRow>

        <FieldRow label="Paragraph Spacing">
          <select
            className="input"
            value={attrs.marginBottom || ''}
            onChange={(e) => {
              const value = e.target.value
              editor.chain().focus().updateAttributes('paragraph', { marginBottom: value || null }).run()
            }}
          >
            <option value="">Default</option>
            {['0', '0.5em', '1em', '1.5em', '2em'].map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </FieldRow>
      </Section>
    </div>
  )
}

/* ----------------------------- IMAGE PROPERTIES ----------------------------- */

function ImageProperties({ editor }: { editor: any }) {
  if (!editor) return null
  const attrs = editor.getAttributes('image')

  function update(partial: Record<string, any>) {
    editor.chain().focus().updateAttributes('image', partial).run()
  }

  return (
    <div className="space-y-5">
      <Section title="Dimensions">
        <FieldRow label="Width (px)">
          <input
            type="number"
            className="input"
            value={attrs.width || ''}
            placeholder="Auto"
            onChange={(e) => update({ width: e.target.value ? Number(e.target.value) : null })}
          />
        </FieldRow>
        <FieldRow label="Height (px)">
          <input
            type="number"
            className="input"
            value={attrs.height || ''}
            placeholder="Auto"
            onChange={(e) => update({ height: e.target.value ? Number(e.target.value) : null })}
          />
        </FieldRow>
        <FieldRow label="Rotation (°)">
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={attrs.rotation || 0}
            className="w-full"
            onChange={(e) => update({ rotation: Number(e.target.value) })}
          />
          <div className="mt-1 text-right text-xs text-gray-400">{attrs.rotation || 0}°</div>
        </FieldRow>
      </Section>

      <Section title="Style">
        <FieldRow label="Border">
          <Toggle checked={!!attrs.bordered} onChange={(v) => update({ bordered: v })} />
        </FieldRow>
        <FieldRow label="Shadow">
          <Toggle checked={!!attrs.shadowed} onChange={(v) => update({ shadowed: v })} />
        </FieldRow>
        <FieldRow label="Alignment">
          <div className="grid grid-cols-3 gap-1.5">
            {(['left', 'center', 'right'] as const).map((align) => (
              <button
                key={align}
                onClick={() => update({ align, float: 'none' })}
                className={`rounded-md border py-1.5 text-xs font-medium capitalize transition ${
                  attrs.align === align && (attrs.float === 'none' || !attrs.float)
                    ? 'border-accent-400 bg-accent-50 text-accent-700'
                    : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
              >
                {align}
              </button>
            ))}
          </div>
        </FieldRow>

        <FieldRow label="Text Wrap">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => update({ float: 'none' })}
              className={`rounded-md border py-1.5 text-xs font-medium transition ${
                (!attrs.float || attrs.float === 'none') ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >
              None
            </button>
            <button
              onClick={() => update({ float: 'left' })}
              className={`rounded-md border py-1.5 text-xs font-medium transition ${
                attrs.float === 'left' ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >
              Wrap Left
            </button>
            <button
              onClick={() => update({ float: 'right' })}
              className={`rounded-md border py-1.5 text-xs font-medium transition ${
                attrs.float === 'right' ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >
              Wrap Right
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-gray-400">
            "Wrap Left/Right" floats the image so text flows around it on the opposite side.
          </p>
        </FieldRow>
      </Section>

      <Section title="Caption">
        <FieldRow label="Caption Text">
          <input
            className="input"
            value={attrs.caption || ''}
            placeholder="Add a caption…"
            onChange={(e) => update({ caption: e.target.value })}
          />
        </FieldRow>
      </Section>
    </div>
  )
}

/* ----------------------------- PAGE PROPERTIES ----------------------------- */

function PageProperties({ pageId }: { pageId: string }) {
  const project = useBookStore((s) => s.project)!
  const page = project.pages[pageId]
  const updatePageMargins = useBookStore((s) => s.updatePageMargins)
  const updatePageLayout = useBookStore((s) => s.updatePageLayout)
  const updatePageColumnGap = useBookStore((s) => s.updatePageColumnGap)
  const updatePageBackground = useBookStore((s) => s.updatePageBackground)
  const updateNumbering = useBookStore((s) => s.updateNumbering)

  return (
    <div className="space-y-5">
      <Section title="Margins (mm)">
        <div className="grid grid-cols-2 gap-3">
          <FieldRow label="Top">
            <input type="number" className="input" value={page.margins.top} onChange={(e) => updatePageMargins(pageId, { ...page.margins, top: Number(e.target.value) })} />
          </FieldRow>
          <FieldRow label="Right">
            <input type="number" className="input" value={page.margins.right} onChange={(e) => updatePageMargins(pageId, { ...page.margins, right: Number(e.target.value) })} />
          </FieldRow>
          <FieldRow label="Bottom">
            <input type="number" className="input" value={page.margins.bottom} onChange={(e) => updatePageMargins(pageId, { ...page.margins, bottom: Number(e.target.value) })} />
          </FieldRow>
          <FieldRow label="Left">
            <input type="number" className="input" value={page.margins.left} onChange={(e) => updatePageMargins(pageId, { ...page.margins, left: Number(e.target.value) })} />
          </FieldRow>
        </div>
      </Section>

      <Section title="Columns">
        <FieldRow label="Layout">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => updatePageLayout(pageId, 'single')}
              className={`rounded-md border py-1.5 text-xs font-medium transition ${page.layoutType === 'single' ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
            >
              Single Column
            </button>
            <button
              onClick={() => updatePageLayout(pageId, 'two-column')}
              className={`rounded-md border py-1.5 text-xs font-medium transition ${page.layoutType === 'two-column' ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
            >
              Two Column
            </button>
          </div>
        </FieldRow>
        {page.layoutType === 'two-column' && (
          <FieldRow label="Column Spacing (mm)">
            <input
              type="number"
              className="input"
              min={2}
              max={30}
              value={page.columnGap}
              onChange={(e) => updatePageColumnGap(pageId, Number(e.target.value))}
            />
          </FieldRow>
        )}
      </Section>

      <Section title="Background">
        <FieldRow label="Page Color">
          <input
            type="color"
            className="h-9 w-full cursor-pointer rounded-lg border border-gray-200"
            value={page.background.color}
            onChange={(e) => updatePageBackground(pageId, e.target.value)}
          />
        </FieldRow>
      </Section>

      <Section title="Page Numbering">
        <FieldRow label="Enable Numbering">
          <Toggle checked={project.numbering.enabled} onChange={(v) => updateNumbering({ ...project.numbering, enabled: v })} />
        </FieldRow>
        <FieldRow label="Format">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => updateNumbering({ ...project.numbering, format: 'numeric' })}
              className={`rounded-md border py-1.5 text-xs font-medium transition ${project.numbering.format === 'numeric' ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
            >
              1, 2, 3…
            </button>
            <button
              onClick={() => updateNumbering({ ...project.numbering, format: 'roman' })}
              className={`rounded-md border py-1.5 text-xs font-medium transition ${project.numbering.format === 'roman' ? 'border-accent-400 bg-accent-50 text-accent-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
            >
              i, ii, iii…
            </button>
          </div>
        </FieldRow>
        <FieldRow label="Start Number">
          <input
            type="number"
            min={1}
            className="input"
            value={project.numbering.startNumber}
            onChange={(e) => updateNumbering({ ...project.numbering, startNumber: Number(e.target.value) || 1 })}
          />
        </FieldRow>
        <FieldRow label="Start From This Page">
          <button
            onClick={() => updateNumbering({ ...project.numbering, startAtPageId: pageId })}
            className="w-full rounded-md border border-gray-200 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
            disabled={project.numbering.startAtPageId === pageId}
          >
            {project.numbering.startAtPageId === pageId ? 'Numbering starts here ✓' : 'Set as start page'}
          </button>
        </FieldRow>
      </Section>

      <Section title="Header & Footer">
        <HeaderFooterEditor pageId={pageId} />
      </Section>
    </div>
  )
}

/* ----------------------------- SHARED UI ----------------------------- */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-gray-400">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-500">{label}</span>
      {children}
    </label>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition ${checked ? 'bg-accent-500' : 'bg-gray-200'}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}
