// The continue store: the file a tool wants to offer when the visitor taps
// "Continue on your phone" (the ToolActions row). One slot, replaced on every
// publish, cleared on publish(null). Memory-only — the File object lives in
// this tab until the handoff room takes it or the page closes.

let current: File | null = null

export function setContinueFile(file: File): void {
  current = file
}

export function getContinueFile(): File | null {
  return current
}

export function clearContinueFile(): void {
  current = null
}
