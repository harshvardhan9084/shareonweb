// The ShareOnWeb blog — short, honest essays about how the product works and
// why. Claims mirror actual behavior (the same rule that governs seo.ts).
// Dates follow the owner's daily-calendar rule (R30): one post per day since
// launch day 2026-11-22, no gaps — new posts fill empty days rather than old
// posts being moved again. Rendered at /blog/<slug> with Article JSON-LD.
//
// Inline links: any paragraph, list item or intro may carry Markdown-style
// [label](/path) links — site-relative paths (tools, /themes/<id>, /blog/<slug>,
// /search/<q>, /privacy, …) resolve through parsePath in the SPA, and full
// https:// links (repeatrank.com, the GitHub profile) open in a new tab.

import { POSTS_Q7 } from '@/lib/blog-q7'
import { POSTS_R30 } from '@/lib/blog-r30'

export interface BlogSection {
  heading?: string
  paragraphs?: string[]
  list?: string[]
  /** R30: 'mono' keeps the fixed-width rendering the shortcut lists use;
   * 'plain' renders prose bullets with inline links. Default 'mono'. */
  listStyle?: 'mono' | 'plain'
  /** R30: code samples, one rendered <pre> block per entry. */
  code?: string[]
}

export interface BlogPost {
  slug: string
  title: string
  description: string
  /** ISO date, the day the post occupies on the one-post-per-day calendar
   * (launch 2026-11-22 → today). */
  date: string
  readingMinutes: number
  intro: string
  sections: BlogSection[]
}

const POST_DATA: BlogPost[] = [
  {
    slug: 'why-every-tool-runs-on-your-device',
    title: 'Why every tool on ShareOnWeb runs on your device',
    description:
      'No uploads, no accounts — and no server round-trips for the instant tools that run on your device. The architectural reason ShareOnWeb computes locally — and what that buys you beyond privacy.',
    date: '2026-11-22',
    readingMinutes: 4,
    intro:
      'Almost every "free online tool" is a thin client over somebody else\u2019s server. You pick a file, the file uploads, their machine does the work, the result downloads. It works — but it means waiting on your connection, trusting someone else\u2019s storage, and handing a copy of your data to a stranger just to crop a photo. [ShareOnWeb](/) takes the other road: the work happens in your browser, on your device.',
    sections: [
      {
        heading: 'Local first is a speed decision, not just a privacy one',
        paragraphs: [
          'Compressing an image, hashing a file, formatting JSON, generating a password — none of these jobs need a server. When the work runs on your device, the round-trip disappears. A 10 MB photo compresses in the time your upload would have taken just to leave your Wi-Fi. On a train with bad signal, [the Image Toolkit](/image) still works, because the tool never needed the network in the first place.',
          'It also removes the ceiling. There is no upload limit to engineer around, because nothing goes anywhere. The 200 MB video you want frames from is opened straight off your disk by the [Frame Grabber](/frame-grab), at your disk\u2019s speed.',
        ],
      },
      {
        heading: 'The privacy story falls out of the architecture',
        paragraphs: [
          'When a file never leaves your device, there is no copy to leak, no retention policy to read, no deletion request to file. The privacy promise on this site is short because it can be: on-device instant tools physically cannot send your data to us — and the exceptions (the [AI gateway tools](/themes/ai) that send your text once, the [link previewer](/og-preview)\u2019s one server-side fetch, the background remover\u2019s one-time model download, the [speed test](/speed-test)\u2019s Cloudflare probes) are marked in the interface, in plain sentences.',
          'The [AI background remover](/bg-remove) fetches a one-time model (~80 MB) from the vendor CDN — your image still never uploads, but the model does download, and the tool says so before you run it. The [speed test](/speed-test) talks to Cloudflare\u2019s public measurement endpoints, because measuring throughput without moving bytes is not a thing.',
        ],
      },
      {
        heading: 'Where two devices are genuinely needed, peer-to-peer',
        paragraphs: [
          'Sending a file from your phone to your laptop, sharing a screen, making a call — those need a second device, and that is what the [live rooms](/themes/live) are for: [Share](/share) moves the files, [Screen Share](/screen) shows the screen, [Call](/call) carries the conversation. They run peer-to-peer where the network allows, with a relay only for signaling and as a fallback pipe. The relay holds room state so two strangers can find each other, and it expires everything after 24 hours. Your content rides between the devices, not into a database.'
        ],
      },
      {
        heading: 'What this costs, honestly',
        paragraphs: [
          'Local-first means the heavy lifting depends on your hardware, and browser capabilities differ. A five-year-old phone will feel the [upscaler](/upscaler). Some jobs — real video encoding — run inside WebAssembly and take the time they take. That trade is deliberate: a tool that is slower on old hardware but cannot leak your files beats a fast one that uploads everything. Every page in [the catalog](/themes) states what runs where, so you can decide with the facts.'
        ],
      },
    ],
  },
  {
    slug: 'use-shareonweb-without-a-mouse',
    title: 'Use ShareOnWeb without a mouse',
    description:
      'Every navigation on ShareOnWeb is reachable from the keyboard: single keys, two-letter jumps, the command palette, and a shortcuts sheet you can open with ?. The full map, with the reasoning.',
    date: '2026-11-30',
    readingMinutes: 3,
    intro:
      'A tool site gets used in the middle of other work — hands already on the keyboard, mid-thought. Reaching for the mouse to launch a converter is friction you feel a hundred times a day. So the whole chrome of ShareOnWeb now answers to standard keys, no custom hardware, no browser extension.',
    sections: [
      {
        heading: 'The core keys',
        list: [
          '/ or s — focus the search box on the home page ("what do you want to do?").',
          't — jump to the tool catalog.',
          'm — open the menu (the hamburger in the header).',
          '? — open the keyboard shortcuts sheet.',
          'g then h — Discover (home). g then s — My Sessions. g then c — Help Center.',
          'Ctrl K or ⌘K — the command palette: start [any tool](/themes), join a session by code, or jump to any page.',
        ],
        paragraphs: [
          'Single keys and the g-sequences only fire when you are not typing in an input, so they never fight with the tools themselves. Escape closes whatever you opened — menu, palette, dialog — in the order you opened it.',
        ],
      },
      {
        heading: 'Standard semantics everywhere else',
        paragraphs: [
          'The rest is deliberately boring: Tab and Shift+Tab walk through every control, and the focus ring is always visible — never suppressed. Enter and Space activate. The hamburger menu is a real panel: it traps focus while open, returns it to the button when closed, and locks page scroll so arrow keys page through the menu, not the page behind it.',
          'The first Tab on any page lands on a skip link — "Skip to content" — so keyboard and screen-reader users do not wade through the header on every view change.',
        ],
      },
      {
        heading: 'Why not more single keys?',
        paragraphs: [
          'Because a tool site is full of inputs: session codes, [JSON](/json), [cron expressions](/cron), [text to diff](/diff). Every extra single-key shortcut is a chance to swallow a character you meant to type. The palette (Ctrl K) covers the long tail — it can do everything the single keys can, and it is the one shortcut worth building into muscle memory.',
        ],
      },
    ],
  },
  {
    slug: 'how-a-tool-ships',
    title: 'How a tool ships on ShareOnWeb',
    description:
      'From a real intention to a shipped page: the eight-step checklist that governs the catalog — component, catalog, long-form article, SEO copy, FAQs, structured data, OG card, offline coverage. No staging drawers.',
    date: '2026-11-23',
    readingMinutes: 4,
    intro:
      'The catalog went from a dozen tools toward a hundred in its first four days, and the only way that stays coherent is if every tool ships through the same door. This is the door. It is written down so anyone can audit it — including you.',
    sections: [
      {
        heading: 'It starts with an intention, not an idea',
        paragraphs: [
          'Tools enter the registry as intents — the phrases a person would actually type when stuck: "compress images for a form", "convert kb to mb", "make a qr for my wifi". If a candidate tool has no honest intent, it does not ship, no matter how easy it would be to build. [The search box on the home page](/) matches these intents, which is why typing a want gets you a tool instead of a keyword match.',
        ],
      },
      {
        heading: 'The eight steps, in order',
        list: [
          'A registry entry: name, intents, category, icon, tagline — the catalog card.',
          'The component itself, built to do the whole job (not a demo of the job).',
          'A slot in the instant surface so the tool actually runs at /<tool>.',
          'A long-form article for the tool page — what it does, what it will not do, and why. Every live tool in [the catalog](/themes) carries one now; the claim is checkable on any page, for example [QR Studio](/qr) or [PDF Toolkit](/pdf).',
          'SEO copy: a hand-tuned search title and description for that tool\u2019s terms.',
          'FAQs written from the tool\u2019s real behavior, mirrored into FAQPage structured data.',
          'A per-tool OG card so shares on social look like the product, not a gray box.',
          'A place in the service worker\u2019s offline plan: it precaches the app shell and the ten most-used tool pages, and every other tool page caches itself the first time you open it — so it opens offline from then on.',
        ],
      },
      {
        heading: 'Why the long-form article matters more than it sounds',
        paragraphs: [
          'The article forces honesty. Writing "what this tool will not do" exposes scope lies before users do — the [encrypt page](/encrypt) says plainly that its container opens only here and not with GPG; the [speed test](/speed-test) says exactly which endpoints it measures against and how much data the test moves. Search engines and answer engines reward that specificity, but the real reason is that it makes the catalog trustworthy.',
        ],
      },
      {
        heading: 'Nothing ships half-done',
        paragraphs: [
          'A tool is either behind the gates or it is not in the catalog. The first hundred passed all eight on ship day; the newer batches pass the other seven at launch — entry, component, instant slot, SEO copy, FAQs, OG card, offline coverage — and the long-form article, the eighth, ships after the page does. The gate is late, not skipped: there is no staging drawer, no "beta" tab, no hidden list. The registry counts exactly what is live, and [the sitemap](/sitemap) lists exactly those pages. When a batch ships, every QA phase runs against the real page in a real browser, not a snapshot of intent.',
        ],
      },
    ],
  },
]

export function getPost(slug: string): BlogPost | undefined {
  return POST_DATA.concat(POSTS_Q7, POSTS_R30).find((p) => p.slug === slug)
}

// Newest first, computed once: every consumer derives order from this array
// (blog index, ItemList JSON-LD, llms.txt, post-view's next-post chain, and
// both feeds) — the array literals above are in discovery order, not date
// order; Q7 and R30 posts join the same pipeline from their own files.
export const POSTS: BlogPost[] = [...POST_DATA, ...POSTS_Q7, ...POSTS_R30].sort(
  (a, b) => Date.parse(b.date) - Date.parse(a.date),
)
