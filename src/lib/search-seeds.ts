// The search-SEO layer (R17): static, crawlable query pages at /search/<q>.
//
// The owner's idea, made legit: porn-style sites win long-tail searches by
// letting every searched keyword become an indexable page. The honest version
// of that pattern is a real page per query — server-rendered, real matching
// tools with their real descriptions, related-query mesh, canonical URLs —
// not empty doorway pages. Google searches "shareonweb share" then surface
// shareonweb.vercel.app/search/share with genuine content behind it.
//
// The seed list drives three things: generateStaticParams (the pages Google
// can always find), the landing's "Popular" strip, and the sitemap. Unseeded
// queries still render dynamically; zero-match pages noindex themselves so
// the site never publishes thin content.

import { getLiveApps, type AppDef } from '@/lib/registry'
import { rankApps } from '@/lib/search-engine'

/** Hand-curated high-demand queries (the words people actually type). */
const CURATED: string[] = [
  'share', 'share files', 'send files', 'send photos', 'transfer files',
  'zip', 'unzip', 'compress pdf', 'merge pdf', 'split pdf', 'pdf to image',
  'image to pdf', 'compress image', 'resize image', 'remove background',
  'qr code', 'qr scanner', 'barcode', 'password generator', 'hash',
  'calculator', 'percentage', 'loan emi', 'bmi', 'age calculator',
  'unit converter', 'currency', 'number to words', 'date difference',
  'timer', 'todo list', 'notes', 'text to speech', 'speech to text',
  'transcribe', 'voice recorder', 'audio cutter', 'video compressor',
  'trim video', 'gif maker', 'screenshot', 'watermark', 'signature',
  'resume', 'cv maker', 'invoice', 'quotation', 'spreadsheet', 'csv',
  'word count', 'case converter', 'lorem ipsum', 'emoji', 'morse code',
  'json formatter', 'json to typescript', 'regex tester', 'jwt decoder',
  'uuid generator', 'cron expression', 'sql', 'sql formatter', 'css tools',
  'color picker', 'contrast checker', 'meta tags', 'open graph',
  'favicon generator', 'barcode generator', 'file converter', 'encrypt',
  'decrypt', 'uuid', 'base64', 'url encode', 'xml', 'yaml', 'markdown',
  'diff checker', 'beautify', 'minify', 'typing test', 'speed test',
  'screen share', 'video call', 'webinar', 'live captions',
  'flashcards', 'citation generator', 'ocr', 'duplicate file finder',
  'api tester', 'sql playground', 'email writer', 'summarize pdf',
  'chat with pdf', 'gst calculator', 'salary calculator', 'grade calculator',
  'fraction calculator', 'word frequency', 'vcard', 'calendar link',
  'timezone converter', 'fake data', 'memes', 'charts', 'archive',
  'meeting notes', 'meeting minutes', 'translator', 'translate',
  'paraphrasing', 'grammar checker', 'flashcard maker', 'study cards',
  'crm', 'pipeline tracker', 'quotation generator', 'price quote',
  'appointment scheduler', 'booking slots', 'ics file', 'mind map',
  'expense tracker', 'budget tracker', 'inventory manager', 'stock register',
  'payment reminder', 'invoice reminder', 'proposal template', 'proposal builder',
  'profit and loss', 'p and l statement', 'net profit calculator',
  'quiz generator', 'mcq generator', 'practice test', 'math solver',
  'step by step math', 'study planner', 'revision timetable', 'flowchart maker',
  'flowchart', 'diagram maker', 'decision tree', 'process flow',
  'white screen', 'screen light', 'fake update screen', 'hacker typer',
  'prank screen', 'snake game', 'flappy bird', 'luhn check',
  'credit card validator', 'test credit card numbers',
  'contrast ratio', 'tip calculator', 'split bill', 'bill split',
  'cgpa to percentage', 'cgpa calculator', 'sgpa to percentage',
  'sip calculator', 'compound interest', 'investment growth',
  'url parser', 'query string parser', 'split url',
  'gst', 'inclusive gst', 'cgst', 'remove gst',
  'srt to vtt', 'shift subtitles', 'subtitle delay',
  'transcribe audio', 'audio to text',
  'utm builder', 'campaign url builder',
  'sunrise time', 'golden hour',
  'teleprompter', 'teleprompter online', 'script reader',
  'heart rate zones', 'target heart rate', 'karvonen',
  'cash denomination', 'denomination calculator', 'cash counting',
  'chmod calculator', 'chmod 755', 'file permissions',
  'moon phase', 'moon phase today', 'full moon date',
  'curl to fetch', 'curl converter', 'curl to javascript',
  'depreciation', 'straight line depreciation', 'declining balance',
  'box breathing', '4-7-8 breathing', 'breathing exercise',
  'white noise', 'pink noise', 'brown noise',
  'shoe size conversion', 'us to uk shoe size', 'shoe size chart',
  'nato phonetic alphabet', 'phonetic alphabet', 'alfa bravo charlie',
  'user agent parser', 'user agent lookup', 'what is my user agent',
  'chargeable weight', 'volumetric weight', 'courier weight calculator',
  'paint calculator', 'paint coverage', 'how much paint do i need',
  'tire size calculator', 'tyre size comparison', 'speedometer error',
  'laundry symbols', 'care label symbols', 'washing symbols meaning',
  'dog age calculator', 'cat age in human years', 'dog years to human years',
  'http status codes', '401 vs 403', '502 bad gateway meaning',
  'coffee ratio calculator', 'coffee to water ratio', 'how much coffee per cup',
  'paper size chart', 'a4 size in pixels', 'a4 vs letter',
  'volumetric weight courier', 'dimensional weight',
  'link in bio page', 'bio page builder', 'linktree alternative free',
  'gantt chart maker', 'project planner online free', 'project timeline maker',
  'photo collage maker', 'collage maker free online', 'combine photos into one',
  'event planner online free', 'party planning checklist', 'rsvp tracker',
  'form builder free', 'create html form', 'make a form without server',
  'currency converter', 'usd to inr', 'inr to usd', 'exchange rate today', 'eur to usd', 'aed to inr',
  'income tax calculator', 'new regime vs old regime', 'tax slab fy 2025-26', 'hra exemption calculator',
  'calorie calculator', 'tdee calculator', 'bmr calculator', 'macro calculator', 'maintenance calories',
  'passport photo maker', 'passport size photo', 'us visa photo 51x51', '35x45 photo crop',
  'word to pdf', 'docx to pdf', 'convert word to pdf free',
]

export function slugifyQuery(q: string): string {
  return q
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

export function unslugifyQuery(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/-/g, ' ')
    .trim()
    .slice(0, 60)
}

/** The full seed list: curated first, then every live tool's own name and
 *  slug words — deduped, capped. */
export function searchSeeds(): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  const push = (q: string) => {
    const s = slugifyQuery(q)
    if (s && s.length >= 2 && !seen.has(s)) {
      seen.add(s)
      out.push(s)
    }
  }
  for (const q of CURATED) push(q)
  for (const app of getLiveApps()) {
    push(app.id)
    push(app.name)
    const nameWords = app.name.toLowerCase().split(/\s+/)
    if (nameWords.length > 1) push(nameWords.join(' '))
  }
  return out.slice(0, 260)
}

/** The landing strip and related-search mesh read from this. */
export function popularSeeds(): string[] {
  return ['share', 'compress pdf', 'qr code', 'resume', 'invoice', 'calculator', 'ocr', 'sql playground', 'password generator', 'citation generator']
}

/** Pure server-side matcher for the static pages. R29: the hand-rolled
 *  substring scorer is gone — matching delegates to the same TF-IDF cosine
 *  engine (rankApps) the client results page uses, so the static /search/<q>
 *  pages and the in-app results can never disagree about what matches. */
export function matchTools(query: string): AppDef[] {
  return rankApps(query, 24)
    .filter((h) => h.score > 0)
    .map((h) => h.app)
}

/** Related queries: other seeds sharing at least one word with this one. */
export function relatedSeeds(query: string, limit = 8): string[] {
  const words = new Set(query.toLowerCase().split(/\s+/).filter((w) => w.length > 2))
  const q = query.trim().toLowerCase()
  const out: string[] = []
  for (const seed of searchSeeds()) {
    if (seed === q) continue
    const seedWords = seed.split('-')
    if (seedWords.some((w) => words.has(w)) || q.includes(seed) || seed.includes(q)) {
      out.push(seed)
      if (out.length >= limit) break
    }
  }
  return out
}
