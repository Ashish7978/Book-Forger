/**
 * BookForge Pagination Engine
 * ----------------------------
 * Provides utilities to detect content overflow on a page and reflow
 * block-level nodes between consecutive pages of the same chapter, so that
 * editing feels like a continuous document while storage remains one HTML
 * string per page (required by the rest of the app: thumbnails, PDF export,
 * per-page headers/footers, etc).
 *
 * Algorithm summary:
 *  - measureOverflow() renders a page's HTML into an off-screen clone of the
 *    actual content area (same width, margins, column layout) and walks its
 *    direct child nodes to find the split point where content exceeds the
 *    available height.
 *  - splitContentAtOverflow() returns { fitting, overflow } HTML strings.
 *  - pullContentIfRoom() checks whether a page has spare vertical space and,
 *    if so, how many leading blocks from the *next* page's content would fit,
 *    returning them so they can be appended to the current page.
 *
 * Explicit page breaks (div.page-break) always force a split at that point
 * regardless of remaining space.
 */

export interface PageMetrics {
  contentWidthPx: number
  contentHeightPx: number
  layoutType: 'single' | 'two-column'
  columnGapPx: number
}

const MEASURE_CONTAINER_ID = 'bookforge-measure-root'

function getMeasureRoot(): HTMLDivElement {
  let root = document.getElementById(MEASURE_CONTAINER_ID) as HTMLDivElement | null
  if (!root) {
    root = document.createElement('div')
    root.id = MEASURE_CONTAINER_ID
    root.style.position = 'fixed'
    root.style.left = '-99999px'
    root.style.top = '0'
    root.style.visibility = 'hidden'
    root.style.pointerEvents = 'none'
    document.body.appendChild(root)
  }
  return root
}

/**
 * Builds an off-screen element matching the page's content-area styling so
 * that scrollHeight measurements correspond to real on-screen rendering.
 */
function buildMeasureFrame(metrics: PageMetrics): HTMLDivElement {
  const frame = document.createElement('div')
  frame.className = 'ProseMirror'
  frame.style.width = `${metrics.contentWidthPx}px`
  frame.style.fontFamily = "'Inter', 'Noto Sans', sans-serif"
  frame.style.fontSize = '14px'
  frame.style.lineHeight = '1.7'
  frame.style.boxSizing = 'border-box'
  if (metrics.layoutType === 'two-column') {
    frame.style.columnCount = '2'
    frame.style.columnGap = `${metrics.columnGapPx}px`
    frame.style.columnFill = 'auto'
    // height must be constrained for column-fill to behave like pages
    frame.style.height = `${metrics.contentHeightPx}px`
  }
  return frame
}

/**
 * Returns the list of top-level child nodes of an HTML fragment as an array
 * of outerHTML strings, preserving order. Text nodes at the root are wrapped
 * in <p> to keep them as addressable blocks (Tiptap output is always
 * block-wrapped in practice, but we guard regardless).
 */
function getTopLevelBlocks(html: string): string[] {
  const container = document.createElement('div')
  container.innerHTML = html
  const blocks: string[] = []
  container.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      blocks.push((node as HTMLElement).outerHTML)
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      blocks.push(`<p>${node.textContent}</p>`)
    }
  })
  return blocks
}

function isExplicitPageBreak(blockHtml: string): boolean {
  const container = document.createElement('div')
  container.innerHTML = blockHtml
  const el = container.firstElementChild
  return !!el && el.classList.contains('page-break')
}

export interface SplitResult {
  fitting: string
  overflow: string
  didSplit: boolean
}

/**
 * Given a page's full content HTML and its content-area metrics, determines
 * how much content fits and returns the remainder as `overflow`.
 *
 * For single-column layouts this measures cumulative height of top-level
 * blocks. For two-column layouts it relies on CSS column-fill: auto inside a
 * height-constrained measuring frame, then maps overflowing blocks by
 * comparing the measured frame's scrollHeight against its visible height.
 */
export function splitContentAtOverflow(html: string, metrics: PageMetrics): SplitResult {
  const blocks = getTopLevelBlocks(html)
  if (blocks.length === 0) {
    return { fitting: html, overflow: '', didSplit: false }
  }

  const root = getMeasureRoot()
  const frame = buildMeasureFrame(metrics)
  root.appendChild(frame)

  try {
    // Explicit page break: split immediately at that block, regardless of space.
    for (let i = 0; i < blocks.length; i++) {
      if (isExplicitPageBreak(blocks[i])) {
        const fitting = blocks.slice(0, i).join('')
        const overflow = blocks.slice(i + 1).join('') // drop the break marker itself
        return { fitting: fitting || '<p></p>', overflow, didSplit: true }
      }
    }

    if (metrics.layoutType === 'two-column') {
      return splitTwoColumn(blocks, frame, metrics)
    }

    return splitSingleColumn(blocks, frame, metrics)
  } finally {
    root.removeChild(frame)
  }
}

function splitSingleColumn(blocks: string[], frame: HTMLDivElement, metrics: PageMetrics): SplitResult {
  frame.innerHTML = ''
  let lastFittingCount = blocks.length

  for (let i = 1; i <= blocks.length; i++) {
    frame.innerHTML = blocks.slice(0, i).join('')
    if (frame.scrollHeight > metrics.contentHeightPx + 0.5) {
      lastFittingCount = i - 1
      break
    }
  }

  if (lastFittingCount >= blocks.length) {
    return { fitting: blocks.join(''), overflow: '', didSplit: false }
  }

  if (lastFittingCount === 0) {
    // Even the first block alone overflows (e.g. a huge image/table).
    // Keep it on this page anyway to avoid an infinite empty-page loop;
    // it will simply overflow visually for that one block.
    lastFittingCount = 1
  }

  const fitting = blocks.slice(0, lastFittingCount).join('') || '<p></p>'
  const overflow = blocks.slice(lastFittingCount).join('')
  return { fitting, overflow, didSplit: overflow.length > 0 }
}

function splitTwoColumn(blocks: string[], frame: HTMLDivElement, metrics: PageMetrics): SplitResult {
  // Two-column pages hold roughly 2x the single-column capacity (two
  // columns of the configured height). We measure against a frame whose
  // height is fixed and columnCount=2, using scrollWidth as the overflow
  // signal (CSS columns overflow horizontally, creating extra columns).
  const singleColumnHeight = metrics.contentHeightPx
  const probeFrame = buildMeasureFrame({ ...metrics, layoutType: 'single' })
  frame.parentElement!.appendChild(probeFrame)

  try {
    let lastFittingCount = blocks.length

    for (let i = 1; i <= blocks.length; i++) {
      probeFrame.innerHTML = blocks.slice(0, i).join('')
      // total height if rendered as one column; two columns means capacity
      // is 2x the page's content height
      if (probeFrame.scrollHeight > singleColumnHeight * 2 + 0.5) {
        lastFittingCount = i - 1
        break
      }
    }

    if (lastFittingCount >= blocks.length) {
      return { fitting: blocks.join(''), overflow: '', didSplit: false }
    }
    if (lastFittingCount === 0) {
      lastFittingCount = 1
    }

    const fitting = blocks.slice(0, lastFittingCount).join('') || '<p></p>'
    const overflow = blocks.slice(lastFittingCount).join('')
    return { fitting, overflow, didSplit: overflow.length > 0 }
  } finally {
    probeFrame.parentElement?.removeChild(probeFrame)
  }
}

/**
 * Determines whether `currentHtml` has spare room and, if so, returns an
 * updated { current, pulled, remainder } describing how many leading blocks
 * from `nextHtml` can be appended to currentHtml.
 *
 * Returns null if nothing can be pulled (current page is full or next page
 * is empty).
 */
export function pullContentIfRoom(
  currentHtml: string,
  nextHtml: string,
  metrics: PageMetrics
): { current: string; pulled: string; remainder: string } | null {
  const nextBlocks = getTopLevelBlocks(nextHtml)
  if (nextBlocks.length === 0) return null

  // If the next page starts with an explicit page break, never pull across it.
  if (isExplicitPageBreak(nextBlocks[0])) return null

  const root = getMeasureRoot()
  const frame = buildMeasureFrame(metrics.layoutType === 'two-column' ? { ...metrics, layoutType: 'single' } : metrics)
  root.appendChild(frame)
  const capacity = metrics.layoutType === 'two-column' ? metrics.contentHeightPx * 2 : metrics.contentHeightPx

  try {
    const currentBlocks = getTopLevelBlocks(currentHtml)

    // baseline: does current content even have room for one more block?
    frame.innerHTML = currentBlocks.join('')
    const baseHeight = frame.scrollHeight
    if (baseHeight >= capacity - 0.5) return null

    let pulledCount = 0
    for (let i = 1; i <= nextBlocks.length; i++) {
      if (isExplicitPageBreak(nextBlocks[i - 1])) break
      frame.innerHTML = currentBlocks.concat(nextBlocks.slice(0, i)).join('')
      if (frame.scrollHeight > capacity + 0.5) break
      pulledCount = i
    }

    if (pulledCount === 0) return null

    const pulled = nextBlocks.slice(0, pulledCount).join('')
    const remainder = nextBlocks.slice(pulledCount).join('')
    const current = currentBlocks.concat(nextBlocks.slice(0, pulledCount)).join('')

    return { current, pulled, remainder }
  } finally {
    root.removeChild(frame)
  }
}

/** True if the HTML, when measured, is empty or effectively whitespace-only. */
export function isContentEmpty(html: string): boolean {
  const container = document.createElement('div')
  container.innerHTML = html
  return (container.textContent || '').trim().length === 0 && !container.querySelector('img, table, hr')
}
