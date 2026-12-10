// Registry fragment — the AI tools' Q2 additions. The registry itself
// (src/lib/registry.ts) is edited by its own lane; this file carries the new
// 'alt-text' app definition and its SEO strings in the exact shapes the
// registry and seo.ts consume, so the merge lane can splice them in without
// re-authoring copy. The data-flow wording follows the registry's ai:true +
// serverAssisted register exactly (doc-summarizer, chat-with-pdf): the tool
// is NOT on-device, it says so everywhere, and nothing is stored.

import type { AppDef } from '@/lib/registry'

export const AI_TOOLS_APPS: AppDef[] = [
  {
    id: 'alt-text',
    name: 'Alt Text Generator',
    kind: 'instant',
    category: 'ai',
    status: 'live',
    ai: true,
    serverAssisted: true,
    tagline: 'Alt text for screen readers, from any image — three candidates plus a longer description.',
    description:
      'Every image on the web deserves an alt attribute that actually says something. Drop one image, tick the consent box, and the AI gateway returns three concise candidates — each 125 characters or fewer, never "Image of" — plus a 2-4 sentence longer description, all copy-ready for a screen reader to speak. The consent box is required and unskippable because this tool is the honest kind: the picture bytes leave this tab for the one run you approved and nothing is stored — not the image, not the text, nothing. Only the Concise/Detailed mode is remembered in this browser.',
    icon: 'speech',
    intents: [
      'generate alt text for image',
      'accessibility description generator',
      'alt text generator free',
      'image description for screen readers',
      'write alt text with ai',
      'alt text for website images',
      'photo description generator',
      'aria alt text tool',
    ],
    features: [
      'Three concise alt-text candidates, each ≤125 characters, never "Image of" or "Picture of"',
      'A 2-4 sentence longer description for figures, captions and longer contexts',
      'Concise / Detailed mode — the only thing remembered, in sow-alttext-settings-v1',
      'Required consent checkbox: the picture bytes leave the tab for that one run, nothing stored',
      'Live free-daily meter with the midnight-UTC reset stated plainly; a Via line names the model',
      'Preview on a checkerboard before anything is sent; copy buttons on every candidate',
    ],
    howItWorks: [
      'Drop one image — it is previewed and read on this device, nothing sent yet',
      'Tick the consent box: the picture bytes go to the AI gateway for this one run',
      'Copy a candidate into the alt attribute — nothing about the image is stored',
    ],
    deviceNote:
      'Not fully on-device by nature: the image bytes go to the AI gateway for the one run you consent to, and nothing is stored. Consent is asked every visit and never remembered.',
  },
]

export const AI_TOOLS_SEO_TITLES: Record<string, string> = {
  'alt-text': 'Alt Text Generator — accessible image descriptions',
}

export const AI_TOOLS_SEO_DESCRIPTIONS: Record<string, string> = {
  'alt-text':
    'Three alt-text candidates and a longer description, written for screen readers. The picture goes to the AI gateway once, with your consent — nothing stored.',
}
