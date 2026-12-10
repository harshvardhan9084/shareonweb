'use client'

// useToolSettings — the Q1 settings-memory hook.
//
// The owner's rule, made structural: no output ever needs its inputs retyped.
// Whether the user reopens the tool tomorrow or just wants another output
// right now, every control panel restores exactly where it was left.
//
// This wraps useDraft (the shared autosave hook) with two tool-panel needs:
//  1. A versioned key per tool (`sow-<toolId>-settings-v1`) so the privacy
//     page's key list and each tool's PrivacyStrip can name the exact key.
//  2. Partial restore: stored settings are merged over the tool's defaults,
//     so adding a control later never breaks an older stored draft — missing
//     fields simply fall back to the default.
//
// Callers MUST pass a module-scope constant as defaults (never an inline
// object literal) — the constant's identity is part of the memo deps.
//
// What belongs in here: control settings — format choices, quality sliders,
// positions, toggles, presets. What never belongs: the file or text payload
// itself (useDraft's own doctrine covers that; secrets keep zero persistence).

import { useCallback, useMemo } from 'react'
import { useDraft } from './use-draft'

export interface ToolSettingsControls {
  /** True once stored settings (or the defaults) have been applied. */
  hydrated: boolean
  /** Wipe stored settings and restore the defaults. */
  reset: () => void
}

export function useToolSettings<T extends object>(
  toolId: string,
  defaults: T,
  options?: { delay?: number },
): [T, (patch: Partial<T>) => void, ToolSettingsControls] {
  const key = `sow-${toolId}-settings-v1`
  const [stored, setStored, controls] = useDraft<T>(key, defaults, options)

  // Partial restore: stored draft merged over defaults, so a field added in
  // a later release falls back instead of arriving undefined.
  const settings = useMemo(() => {
    if (stored == null || typeof stored !== 'object') return defaults
    return { ...defaults, ...stored }
  }, [defaults, stored])

  const set = useCallback(
    (patch: Partial<T>) => {
      setStored((prev) => ({ ...(prev ?? defaults), ...patch }))
    },
    [setStored, defaults],
  )

  return [settings, set, controls]
}

/** The storage key a tool's settings live under — used by PrivacyStrip lines
 *  and the privacy page's key list so both name the same truth. */
export function toolSettingsKey(toolId: string): string {
  return `sow-${toolId}-settings-v1`
}
