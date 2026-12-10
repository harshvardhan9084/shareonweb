// ocr-lite — the business-card tool's tesseract.js loader.
//
// OCR Studio keeps its loading logic inside its own component (run-id guard,
// per-file queue, PDF rasterizer), so none of it is exported to reuse. This
// module mirrors that loader's behavior:
//   - one worker per run, terminated in a finally;
//   - the same engine-status strings, the same `user_defined_dpi: '300'`
//     parameter, and the same honest engine-failure message as OCR Studio;
//   - the engine and the language traineddata download from the library's
//     default CDN on first run and are cached by the browser afterwards.
//
// One deliberate difference from OCR Studio: the engine wrapper loads from
// the CDN as a script tag at run time instead of riding a bundled chunk.
// Same trust boundary and the same first-run download the tool already
// discloses — the wrapper is a few hundred KB, the models are the ~10–15 MB
// the page names — and it keeps the OCR engine out of this catalog's
// compile graph, which a small-memory sandbox cannot spare.
// It only wraps a single image (a canvas), which is all a business card needs.

/** Same status mapping OCR Studio shows — the engine's own phases, renamed
 *  for people, with the progress percentage handled by the caller. */
const ENGINE_STATUS: Record<string, string> = {
  'loading tesseract core': 'Loading the OCR engine…',
  'initializing tesseract': 'Starting the engine…',
  'loading language traineddata': 'Loading language data…',
  'initializing api': 'Preparing the reader…',
}

/** The pre-run disclosure, worded exactly like OCR Studio's language picker
 *  plus the engine wrapper this loader fetches at run time. */
export const OCR_MODEL_NOTE =
  'Each language downloads its trained model once (~10–15 MB), and the first run fetches the OCR engine itself (~2 MB) from a CDN — both are cached by the browser afterwards, and recognition runs on this device.'

/** The engine-failure line, worded exactly like OCR Studio's load error. */
export const OCR_ENGINE_ERROR =
  'Could not load the OCR engine — the first run downloads it from a CDN, so a dropped connection stops it here. Nothing was uploaded; try again once the connection is back.'

export interface OcrUpdate {
  /** Human status while the engine prepares; null once text recognition runs. */
  status: string | null
  /** 0..1 while recognition runs; null during preparation. */
  progress: number | null
}

export interface OcrResult {
  text: string
  /** The engine's own confidence, rounded; null when it reports nothing sane. */
  confidence: number | null
}

/** The minimal worker surface this loader uses — typed locally so the OCR
 *  engine stays out of the compile graph entirely. */
interface LiteWorker {
  setParameters(params: Record<string, string>): Promise<unknown>
  recognize(image: HTMLCanvasElement): Promise<{ data: { text: string; confidence: number } }>
  terminate(): Promise<unknown>
}

interface LiteTesseract {
  createWorker(
    lang: string,
    oem?: number,
    options?: { logger?: (m: { status: string; progress: number }) => void },
  ): Promise<LiteWorker>
}

const ENGINE_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@6/dist/tesseract.min.js'

let enginePromise: Promise<LiteTesseract> | null = null

/** Load the engine wrapper once per page (idempotent, fails honestly). */
function loadEngine(): Promise<LiteTesseract> {
  if (enginePromise) return enginePromise
  enginePromise = new Promise<LiteTesseract>((resolve, reject) => {
    const w = window as unknown as { Tesseract?: LiteTesseract }
    if (w.Tesseract?.createWorker) return resolve(w.Tesseract)
    const script = document.createElement('script')
    script.src = ENGINE_SRC
    script.async = true
    script.onload = () => {
      if (w.Tesseract?.createWorker) resolve(w.Tesseract)
      else reject(new Error('the engine script loaded but did not initialize'))
    }
    script.onerror = () => {
      enginePromise = null // a dropped connection must be retryable
      reject(new Error('the engine script could not be fetched'))
    }
    document.head.appendChild(script)
  })
  return enginePromise
}

/** Read one canvas with tesseract.js. The worker is created per call and
 *  always terminated. Throws Error(OCR_ENGINE_ERROR) when the engine or the
 *  language model cannot load. */
export async function ocrCanvas(
  canvas: HTMLCanvasElement,
  lang: string,
  onUpdate?: (u: OcrUpdate) => void,
): Promise<OcrResult> {
  let worker: LiteWorker | null = null
  try {
    const Tesseract = await loadEngine()
    worker = await Tesseract.createWorker(lang, undefined, {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          onUpdate?.({ status: null, progress: m.progress })
        } else {
          onUpdate?.({ status: ENGINE_STATUS[m.status] ?? 'Working…', progress: null })
        }
      },
    })
    // Rendered canvases carry no DPI metadata; stating 300 avoids tesseract
    // guessing (and warning) per run — same as OCR Studio.
    await worker.setParameters({ user_defined_dpi: '300' })
    const { data } = await worker.recognize(canvas)
    return {
      text: data.text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
      confidence: Number.isFinite(data.confidence) ? Math.round(data.confidence) : null,
    }
  } catch (err) {
    // Distinguish a load failure from a recognition failure honestly.
    if (worker === null) throw new Error(OCR_ENGINE_ERROR)
    throw err instanceof Error ? err : new Error('The card could not be read in this browser.')
  } finally {
    if (worker) void worker.terminate().catch(() => {})
  }
}
