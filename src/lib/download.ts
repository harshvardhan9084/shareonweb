// The one "save a Blob to the user's downloads" helper, shared by the instant
// tools and the live session panels. Moved out of instant-kit so session
// components don't import the whole instant toolbox for seven lines of
// plumbing; instant-kit re-exports both functions so every existing tool
// import keeps working unchanged.

/** Sanitize arbitrary (often user-typed) text into a safe download filename:
 *  path separators, OS-reserved characters and control chars become spaces,
 *  whitespace collapses, leading dots disappear (hidden files / traversal),
 *  and the result is capped at 120 characters (code points, so a cut never
 *  splits a surrogate pair) with a fallback so it is never empty. Callers
 *  feed raw user text here — tool names, archive names, OCR output names —
 *  and get something every OS can write. */
export function safeFilename(name: string, fallback = 'download'): string {
  const cleaned = name
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .replace(/[. ]+$/, '') // trailing dots/spaces are invalid on Windows
  // Cut by code points, not UTF-16 units: a plain .slice(0, 120) can split a
  // surrogate pair, leaving a lone trailing surrogate that renders as U+FFFD
  // in the download attribute (a 120-emoji filename did exactly that).
  const capped = [...cleaned].slice(0, 120).join('')
  return capped.trim() || fallback
}

/** Trigger a browser download for a Blob. The filename is sanitized HERE so
 *  every caller gets the guard at once — raw user text never reaches the
 *  download attribute. revokeAfterMs lets big transfers (recordings, ZIPs)
 *  keep their longer revocation window; the default matches the instant
 *  tools' five-second norm. */
export function downloadBlob(blob: Blob, filename: string, revokeAfterMs = 5000) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = safeFilename(filename)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), revokeAfterMs)
}
