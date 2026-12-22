// The builder's public URLs — every one crawlable, each described in HIS
// voice. Owner directive (R11): "I/builder is the 1st person and users are
// second — meri kahani, meri apni jubaani." So the descriptions on /links
// are written as Harsh Vardhan speaking about his own work ("I built..."),
// never as a narrator pointing at "the builder". The structured-data mirror
// (schema.org sameAs in the root layout JSON-LD) consumes this same list.
// Visible chrome (header/footer) carries only the GitHub profile and this
// repo per the owner's call; everything else lives here and on /links.
//
// Project descriptions are grounded in the projects' own pages (READMEs and
// the landing pages on harshvardhan.unaux.com), not invented.

export interface OwnerLink {
  url: string
  label: string
  kind: 'profile' | 'project' | 'site' | 'social'
  description: string
}

export const OWNER_LINKS: OwnerLink[] = [
  {
    url: 'https://github.com/harshvardhan9084',
    label: 'GitHub profile — harshvardhan9084',
    kind: 'profile',
    description:
      'My GitHub home. Every public repository I have shipped lives there, including the complete source of ShareOnWeb itself.',
  },
  {
    url: 'https://github.com/harshvardhan9084/shareonweb',
    label: 'ShareOnWeb on GitHub',
    kind: 'project',
    description:
      'The repo behind the site you are on: the Next.js app, the relay service and the browser-driven QA scripts, all in the open. I commit every batch with a changelog you can read like a diary.',
  },
  {
    url: 'https://github.com/harshvardhan9084/strip',
    label: 'Strip',
    kind: 'project',
    description:
      'I made Strip for the five-minute boredom window: an endless strip of tiny browser games — you scroll, a game shows up, you play for half a minute, you scroll again. Nothing to download, nothing to sign up for.',
  },
  {
    url: 'https://harshvardhan9084.github.io/webdrifter',
    label: 'Webdrifter',
    kind: 'project',
    description:
      'A procedural open-world drift game I built that runs entirely in a browser tab — Three.js and TypeScript, mobile-first, installable as a PWA. Pacejka tire physics on a 120 Hz fixed-step simulation, drift scoring, a tuning garage, a photo mode and a physics regression gate that runs before every commit. No download, no account: the tab is the console.',
  },
  {
    url: 'https://github.com/harshvardhan9084/aktu-syllabus',
    label: 'AKTU Syllabus Data API',
    kind: 'project',
    description:
      'A static JSON API I built listing every institute affiliated to Dr. A.P.J. Abdul Kalam Technical University (AKTU), Lucknow — 784 institutes, 26 courses, and every endpoint is a plain JSON file: no server, no database, no downtime.',
  },
  {
    url: 'https://github.com/harshvardhan9084/mausam-personalised',
    label: 'Mausam',
    kind: 'project',
    description:
      'A zero-build, zero-account, mobile-first weather product for India that I designed in English and Hindi, with an assistant that answers with real charts. Personal data stays on the device.',
  },
  {
    url: 'https://github.com/harshvardhan9084/llm-api-playground',
    label: 'LLM API Playground',
    kind: 'project',
    description:
      'A free browser playground I built for chat-completion APIs: test streaming, tool calling, structured output and latency benchmarks against any OpenAI-compatible endpoint. No sign-up, no analytics.',
  },
  {
    url: 'https://repeatrank.app',
    label: 'Repeat Rank',
    kind: 'project',
    description:
      'My newest product, for AKTU students: every previous-year question from 2007 to 2026 parsed question-by-question, matched across papers and ranked by how often it actually reappears — with a personal AI teacher that knows the syllabus. I built it because "important questions" circulated with no proof; Repeat Rank shows the receipts.',
  },
  {
    url: 'https://aktu-pyq.vercel.app',
    label: 'AKTU PYQ',
    kind: 'project',
    description:
      'Past-year questions for AKTU students, ranked by how often each one has repeated across years, with natural-language search and step-by-step filters. I built it because the data existed nowhere usable — so I crowdsourced and ranked it myself.',
  },
  {
    url: 'https://yourlifestats.netlify.app',
    label: 'Your Life Stats',
    kind: 'project',
    description:
      'Enter your birthdate and watch real-time life stats tick: heartbeats, breaths, planetary ages, how far Earth has carried you, moon cycles. A small, honest wonder I made for the fun of the numbers.',
  },
  {
    url: 'https://harshvardhan.unaux.com',
    label: 'harshvardhan.unaux.com — my homepage',
    kind: 'site',
    description:
      'My personal site, where every product I have shipped has its own page: features, demo, download. Android apps like doNote, Family Map, Camera 2, Noti-Saver, Routine Tracker and Track Money live there alongside the web apps.',
  },
  {
    url: 'https://www.instagram.com/harshvardhan_5025',
    label: 'Instagram — @harshvardhan_5025',
    kind: 'social',
    description:
      'My Instagram for this site. Build progress, screenshots and the occasional launch post. I own two handles; this is the one I keep public here.',
  },
  {
    url: 'https://t.me/harshvardhan9084',
    label: 'Telegram — @harshvardhan9084',
    kind: 'social',
    description:
      'The fastest way to reach me directly. I read everything; the feedback that changes the product usually arrives there.',
  },
  {
    url: 'https://t.me/harshchatbotBot',
    label: 'My Telegram AI chatbot',
    kind: 'social',
    description:
      'A Telegram bot I shipped in 2025 — chat with it there.',
  },
]
