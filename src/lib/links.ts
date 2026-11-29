// The builder's public URLs — every one crawlable, each with an honest
// description (taken from the projects' own READMEs, not invented). Visible
// chrome (footer/header) carries only the GitHub profile and this repo per
// the owner's call; the complete list lives on /links so search engines and
// answer engines can connect the person and the projects. Mirrored into
// schema.org sameAs in the root layout JSON-LD.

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
      'The builder\u2019s GitHub profile: every public repository, including the full source of ShareOnWeb.',
  },
  {
    url: 'https://github.com/harshvardhan9084/shareonweb',
    label: 'ShareOnWeb on GitHub',
    kind: 'project',
    description:
      'This site\u2019s own repository — the Next.js app, the relay service and the QA scripts, all in the open.',
  },
  {
    url: 'https://github.com/harshvardhan9084/strip',
    label: 'Strip',
    kind: 'project',
    description:
      'An endless strip of tiny browser games: you scroll, a game shows up, you play for half a minute, you scroll again. Nothing to download, nothing to sign up for.',
  },
  {
    url: 'https://github.com/harshvardhan9084/aktu-syllabus',
    label: 'AKTU Syllabus Data API',
    kind: 'project',
    description:
      'A static JSON API listing the institutes affiliated to Dr. A.P.J. Abdul Kalam Technical University (AKTU), Lucknow — 784 institutes, 26 courses, every endpoint a plain JSON file, no server or database.',
  },
  {
    url: 'https://github.com/harshvardhan9084/mausam-personalised',
    label: 'Mausam',
    kind: 'project',
    description:
      'A zero-build, zero-account, mobile-first weather product for India — five pages, English and Hindi, with an assistant that answers with real charts. Personal data stays on the device.',
  },
  {
    url: 'https://github.com/harshvardhan9084/llm-api-playground',
    label: 'LLM API Playground',
    kind: 'project',
    description:
      'A free browser playground for chat-completion APIs: test streaming, tool calling, structured output and latency benchmarks against any OpenAI-compatible endpoint. No sign-up, no analytics.',
  },
  {
    url: 'https://harshvardhan.unaux.com',
    label: 'harshvardhan.unaux.com',
    kind: 'site',
    description: 'The builder\u2019s personal homepage.',
  },
  {
    url: 'https://www.instagram.com/harshvardhan_5025',
    label: 'Instagram — @harshvardhan_5025',
    kind: 'social',
    description: 'The builder\u2019s Instagram profile.',
  },
]
