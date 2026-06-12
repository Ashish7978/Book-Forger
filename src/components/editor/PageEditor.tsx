import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import FontFamily from '@tiptap/extension-font-family'
import Superscript from '@tiptap/extension-superscript'
import Subscript from '@tiptap/extension-subscript'
import Link from '@tiptap/extension-link'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import { useEffect } from 'react'
import { ResizableImage } from './ResizableImage'
import { PageBreak } from './PageBreak'
import { FontSize } from './FontSize'

interface PageEditorProps {
  content: string
  onUpdate: (html: string) => void
  onEditorReady?: (editor: any) => void
  onSelectionUpdate?: (editor: any) => void
  editable?: boolean
}

export function usePageEditor({ content, onUpdate, onEditorReady, onSelectionUpdate, editable = true }: PageEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
      }),
      Underline,
      TextStyle,
      Color,
      FontSize,
      FontFamily,
      Highlight.configure({ multicolor: true }),
      Superscript,
      Subscript,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      ResizableImage.configure({ inline: false, allowBase64: true }),
      PageBreak,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content,
    editable,
    onUpdate: ({ editor }) => {
      onUpdate(editor.getHTML())
    },
    onSelectionUpdate: ({ editor }) => {
      onSelectionUpdate?.(editor)
    },
    editorProps: {
      attributes: {
        class: 'focus:outline-none',
      },
    },
  }, [])

  useEffect(() => {
    if (editor && onEditorReady) onEditorReady(editor)
  }, [editor])

  // sync external content changes (e.g. switching pages)
  useEffect(() => {
    if (!editor) return
    if (editor.getHTML() !== content) {
      editor.commands.setContent(content, false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content === editor?.getHTML() ? null : content])

  return editor
}

export function PageEditorContent({ editor }: { editor: any }) {
  return <EditorContent editor={editor} />
}
