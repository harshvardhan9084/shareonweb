// Shared helpers for reassembling chunked file transfers into Blobs.
//
// WHY NOT `atob(chunks.join(''))`: every full transfer chunk is 256 KB
// (262144 bytes), and 262144 ≡ 1 (mod 3) — so each full chunk's base64 ends
// with '=' padding. Concatenating base64 strings puts padding in the middle,
// which makes `atob` throw InvalidCharacterError for ANY multi-chunk file.
// The fix is to decode each chunk independently and concatenate the raw
// bytes as Blob parts, which reconstructs the file exactly.

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bytes = atob(b64)
  const arr = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i)
  return arr
}

/**
 * Reassemble a chunked file transfer into a Blob.
 * Returns null when any chunk is missing or undecodable.
 */
export function chunksToBlob(
  chunks: (string | null)[],
  type: string,
): Blob | null {
  const parts: Uint8Array<ArrayBuffer>[] = []
  for (const chunk of chunks) {
    if (chunk == null) return null
    try {
      parts.push(base64ToBytes(chunk))
    } catch {
      return null
    }
  }
  if (parts.length === 0) return null
  return new Blob(parts, { type: type || 'application/octet-stream' })
}

/** Complete, decodable chunks present? (cheap check before reassembly) */
export function chunksAreComplete(
  chunks: (string | null)[],
  chunkCount: number,
): boolean {
  return (
    chunks.length === chunkCount &&
    chunks.every((c) => c != null)
  )
}

/**
 * Bytes → a short human string, on the same DECIMAL (SI) tiers as
 * instant-kit's formatBytes: KB = 10³ B, MB = 10⁶ B, GB = 10⁹ B, TB = 10¹² B —
 * the label matches the math, and the same size never renders two different
 * ways across tools. Shapes are unchanged: B integer, KB one decimal, MB and
 * above two decimals. Nothing here is intentionally binary-labeled, so no
 * KiB/MiB tier exists.
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1e3) return `${bytes} B`
  if (bytes < 1e6) return `${(bytes / 1e3).toFixed(1)} KB`
  if (bytes < 1e9) return `${(bytes / 1e6).toFixed(2)} MB`
  if (bytes < 1e12) return `${(bytes / 1e9).toFixed(2)} GB`
  return `${(bytes / 1e12).toFixed(2)} TB`
}
