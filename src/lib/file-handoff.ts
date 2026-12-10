// File → tool handoff. When a file arrives from outside the app (OS share
// target, PWA file launch, or a received session file the recipient wants
// to work on), this module answers one question: which installed tool can
// actually open it?
//
// The answer comes from the registry: every tool that can take a file
// input declares `accepts` — lowercase extensions it genuinely opens. The
// map is derived, not hand-maintained, so a tool added with `accepts`
// starts receiving hand-offs with no change here. First registry entry
// wins an extension; the PDF family and image family resolve to their
// earliest member on purpose.

import { APPS } from '@/lib/registry'
import type { AppDef } from '@/lib/registry'

// Cache the derived map — APPS is a static module constant, so the map
// never changes after the first call.
let cachedExtMap: Record<string, string> | null = null

/**
 * Lowercase extension (no dot) → tool id. First tool in the registry that
 * claims the extension wins.
 */
export function extensionMap(): Record<string, string> {
  if (!cachedExtMap) {
    const map: Record<string, string> = {}
    for (const app of APPS) {
      if (!app.accepts?.length) continue
      for (const raw of app.accepts) {
        const ext = raw.trim().toLowerCase().replace(/^\./, '')
        if (!ext) continue
        if (!(ext in map)) map[ext] = app.id
      }
    }
    cachedExtMap = map
  }
  return cachedExtMap
}

/**
 * Extension → MIME type, for the MIME fallback below. Only extensions the
 * registry's `accepts` claims actually cover today — a nameless blob with
 * an exotic type simply finds no tool, honestly.
 */
const EXT_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
  md: 'text/markdown',
  txt: 'text/plain',
  csv: 'text/csv',
  tsv: 'text/tab-separated-values',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
}

function candidatesFor(app: AppDef): string[] {
  if (!app.accepts?.length) return []
  const mimes: string[] = []
  for (const raw of app.accepts) {
    const ext = raw.trim().toLowerCase().replace(/^\./, '')
    const mime = EXT_MIME[ext]
    if (mime && !mimes.includes(mime)) mimes.push(mime)
  }
  return mimes
}

function findAppByMime(
  type: string,
  match: (fileType: string, candidate: string) => boolean,
): AppDef | null {
  for (const app of APPS) {
    for (const mime of candidatesFor(app)) {
      if (match(type, mime)) return app
    }
  }
  return null
}

/**
 * The tool that can open this file, or null. Extension match first (the
 * name is the honest signal); for nameless blobs (clipboard payloads,
 * share-target bodies that lost their name) the file's MIME type is
 * matched — exact MIME across the registry first, then the broad type
 * ('image/…', 'text/…') as the last resort.
 */
export function appForFile(
  nameOrFile: string | { name: string; type?: string },
): AppDef | null {
  const name = typeof nameOrFile === 'string' ? nameOrFile : (nameOrFile?.name ?? '')
  const type = typeof nameOrFile === 'string' ? '' : (nameOrFile?.type ?? '')

  const dot = name.lastIndexOf('.')
  const ext = dot > -1 ? name.slice(dot + 1).trim().toLowerCase() : ''
  if (ext) {
    const toolId = extensionMap()[ext]
    if (toolId) {
      const app = APPS.find((a) => a.id === toolId)
      if (app) return app
    }
  }

  if (!type || !type.includes('/')) return null
  const exact = findAppByMime(type, (fileType, candidate) => fileType === candidate)
  if (exact) return exact
  return findAppByMime(type, (fileType, candidate) => {
    const category = candidate.split('/')[0]
    return category !== '' && fileType.startsWith(category + '/')
  })
}
