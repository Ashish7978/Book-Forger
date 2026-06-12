import Image from '@tiptap/extension-image'
import { mergeAttributes } from '@tiptap/core'

export interface CustomImageOptions {
  inline: boolean
  allowBase64: boolean
  HTMLAttributes: Record<string, any>
}

/**
 * Extends the default Tiptap Image extension with width/height/rotation,
 * border, shadow, alignment, and caption support, all stored as attributes
 * on the <img> element so they survive serialization to HTML and PDF export.
 */
export const ResizableImage = Image.extend<CustomImageOptions>({
  name: 'image',

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        renderHTML: (attributes) => {
          if (!attributes.width) return {}
          return { style: `width: ${attributes.width}px` }
        },
      },
      height: {
        default: null,
        renderHTML: (attributes) => {
          if (!attributes.height) return {}
          return { style: `height: ${attributes.height}px` }
        },
      },
      rotation: {
        default: 0,
        renderHTML: (attributes) => {
          const rot = attributes.rotation || 0
          const widthStyle = attributes.width ? `width: ${attributes.width}px;` : ''
          const heightStyle = attributes.height ? `height: ${attributes.height}px;` : ''
          return { style: `${widthStyle}${heightStyle}transform: rotate(${rot}deg);` }
        },
      },
      bordered: {
        default: false,
        renderHTML: (attributes) => {
          const classes = [
            attributes.bordered ? 'img-bordered' : '',
            attributes.shadowed ? 'img-shadow' : '',
            attributes.float === 'left' ? 'img-float-left' : attributes.float === 'right' ? 'img-float-right' : `img-align-${attributes.align || 'left'}`,
          ].filter(Boolean).join(' ')
          return { class: classes }
        },
      },
      shadowed: {
        default: false,
        renderHTML: () => ({}),
      },
      align: {
        default: 'left',
        renderHTML: () => ({}),
      },
      float: {
        default: 'none', // 'none' | 'left' | 'right'
        renderHTML: () => ({}),
      },
      caption: {
        default: '',
      },
    }
  },

  renderHTML({ HTMLAttributes }) {
    const { caption, class: cls, ...rest } = HTMLAttributes
    const img: any = ['img', mergeAttributes(this.options.HTMLAttributes, rest, cls ? { class: cls } : {})]
    if (caption) {
      return ['figure', { class: cls ? `image-figure ${cls}` : 'image-figure' }, img, ['figcaption', {}, caption]] as any
    }
    return img
  },
})
