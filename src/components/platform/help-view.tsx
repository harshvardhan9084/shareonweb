'use client'

import { useState } from 'react'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { SITE_URL } from '@/lib/site'

const TROUBLESHOOTING = [
  {
    title: 'I cannot join a session',
    steps: [
      'Double-check the 6-character code — it starts with a number and looks like 7K2-T29. Codes use letters and numbers but never I, L, O, 0 or 1.',
      'If you followed a link, open it again in a fresh tab.',
      'Both devices need internet access; corporate networks sometimes block live connections.',
    ],
  },
  {
    title: 'The Paste button does nothing in Share',
    steps: [
      'Browsers require permission to read the clipboard. When the permission prompt appears, choose Allow.',
      'If no prompt appears, copy your text again and paste it into the text box manually; sending still works the same way.',
    ],
  },
  {
    title: 'A file is not arriving in Share (Files mode)',
    steps: [
      'Keep the tab open on both devices until the transfer finishes. The transfer only runs while both are connected.',
      'Files are limited to 50 MB each, and a session holds up to 80 MB of files in total.',
      'If the connection dropped mid-transfer, remove the stuck file and send it again.',
    ],
  },
  {
    title: 'A folder is not arriving in Share (Folder mode)',
    steps: [
      'Keep the tab open on both devices; a folder only arrives while every device stays connected.',
      'A session holds up to 80 MB in total and 50 MB per file. Bigger folders need a second session.',
      'If one file is stuck, remove it and drop the folder again. Files already delivered keep their state.',
    ],
  },
  {
    title: 'My camera or microphone is not working in a call',
    steps: [
      'Allow the permission when the browser asks. The address-bar icon shows what is blocked; unblock it and press Start again.',
      'Close other apps that may be holding the camera (Zoom, Meet, Teams all lock the device while in use).',
      'Calls need a second device in the session to connect, so share the code, and the video flows directly browser-to-browser.',
      'On phones, the first lens is the selfie camera; use the switch-camera button to flip to the back one.',
    ],
  },
  {
    title: 'The Baby & Pet Monitor alert did not stop',
    steps: [
      'The loud alert means the camera device dropped, so pick it up and check the screen; a consent tick is required again after a reload.',
      'The alert stops automatically the moment the feed returns.',
      'If the camera device left permanently, end the session. Monitors always expire, never run in the background.',
    ],
  },
  {
    title: 'Live Location shows “permission blocked”',
    steps: [
      'Location is strictly opt-in: allow it in the browser’s address-bar icon, then press Share again.',
      'Sharing always has a visible countdown and stops on its own, or stop it instantly from your status card.',
      'Indoor GPS is weak; the accuracy number tells you how precise the current fix is.',
    ],
  },
  {
    title: 'The OS share sheet did not offer ShareOnWeb',
    steps: [
      'Sharing into the app needs the installed app: install ShareOnWeb first, then the Android share sheet (or the Windows / macOS share menu) offers it for files and text.',
      'On iPhone and iPad, iOS Safari does not support web share targets — ShareOnWeb will not appear in the iOS share sheet, even installed. Sharing into the app works on installed Chromium browsers (Chrome on Android, Chrome/Edge on desktop).',
      'Shared files wait in a short-lived cache slot until the Share tab claims them; nothing in that slot is uploaded anywhere.',
    ],
  },
  {
    title: '“Open with ShareOnWeb” is missing in my file manager',
    steps: [
      'Opening a file straight into the matching tool is Chromium-only: Chrome and Edge support file handling; Firefox and iOS Safari do not — there, add the file from inside the app.',
      'The file lands in the tool the registry says owns that extension (photos to the Image Toolkit, PDFs to PDF Toolkit, markdown to the Markdown editor, CSV to the CSV tool).',
      'If nothing happened, make sure the app is installed — the file handler is part of the installed app, not the plain tab.',
    ],
  },
  {
    title: 'A relay banner says the relay is degraded',
    steps: [
      'The relay itself reported what is degraded — the banner names it: snapshots cannot be saved, memory pressure, or throttled traffic.',
      'Sessions in progress continue; new joins may fail until the banner clears. Nothing about your files or notes changes hands — the relay never stores them on disk.',
      'If a room you rely on shows the banner for long, end the session and start fresh once it clears.',
    ],
  },
  {
    title: 'I cannot get into a classroom (waiting room)',
    steps: [
      'The host turned the waiting room on: new joiners wait for an approval before they see anything in the room.',
      'Wait on the honest waiting screen — you join automatically the moment the host admits you, with the full room state.',
      'If the host closes the waiting room while you wait, you are told plainly instead of being dropped silently.',
    ],
  },
  {
    title: 'Live Captions does not hear me',
    steps: [
      'Automatic captions need Chrome, Edge or Safari; other browsers can still type caption lines manually.',
      'Chrome restarts its listener every minute or so; ShareOnWeb restarts it for you, just keep the tab in the foreground.',
      'Translation runs per viewer. Turn on “Also translate for me” and pick your language; the original stays on the feed.',
    ],
  },
  {
    title: 'I lost my session',
    steps: [
      'Check My Sessions, which lists recent sessions on this device with their codes and titles.',
      'Give sessions a title (from the session toolbar) so they are easy to recognize here.',
      'If someone else created the session, ask them for the code again from their Share panel.',
      'Sessions end 24 hours after they start, or sooner if a participant ends them.',
    ],
  },
]

const FAQ = [
  {
    q: 'Do I need an account?',
    a: 'No. You never sign up or log in. A session is created on demand and identified only by its code. Your name in a session is optional: it stays in this browser between visits, is visible to the room while the session lives, and is discarded when the session ends.',
  },
  {
    q: 'How long does a session live?',
    a: 'Sessions expire 24 hours after they are created. Any participant can end a session earlier, and everyone is notified and everything inside is discarded.',
  },
  {
    q: 'Who can join my session?',
    a: 'Whoever has the code, the QR code or the link. That is the entire access control: share the code only with people who should be in the room, and end the session when you are done.',
  },
  {
    q: 'Where do my files and text go?',
    a: 'Through the live session, from one of your devices to the others. The relay holds the room state only for the session’s life — at most 24 hours — and then deletes it; nothing is kept after that. Temporary by construction, not by policy.',
  },
  {
    q: 'Is it encrypted?',
    a: 'Traffic runs over HTTPS/WSS, so it is encrypted in transit, and calls and screen sharing are encrypted a second time by the WebRTC layer itself, browser to browser. ShareOnWeb never stores your content after a session ends. The one gap we state plainly: file (and text) transfers pass through the relay over HTTPS/WSS — encrypted in transit, not end-to-end yet.',
  },
  {
    q: 'Why did the connection drop?',
    a: 'Backgrounded tabs and network switches (like leaving Wi-Fi for mobile data) can interrupt the connection. ShareOnWeb reconnects automatically and puts you back into the session with its full history.',
  },
  {
    q: 'Does it work on mobile?',
    a: 'Yes, every tool is mobile-first. Features that use your camera, microphone or clipboard always ask permission first and show what they need before starting.',
  },
  {
    q: 'How do I name a session?',
    a: 'In a live session, tap “Add a title” next to the tool name and type a short label. It helps everyone recognize the session when joining, and it shows in My Sessions on this device.',
  },
  {
    q: 'Is there a faster way to start things?',
    a: 'Press ⌘K (or Ctrl+K) anywhere on ShareOnWeb: the command palette can start any tool, join a session by code, or jump to any page without touching the mouse.',
  },
  {
    q: 'Can I get around with just the keyboard?',
    a: 'Yes — most navigation works with standard buttons: / focuses the search on Discover, t scrolls to the catalog on Discover, m opens the menu, g then h/s/c switches between Discover, My Sessions and Help Center, and ? opens the full shortcuts sheet. Single keys never fire while you are typing in a field.',
  },
  {
    q: 'Can I install ShareOnWeb like an app?',
    a: 'Yes. In Chrome or Edge, use the Install app button in the header (or the install card on Discover, or your browser menu → Install app). On iPhone or iPad, open ShareOnWeb in Safari, tap Share, then “Add to Home Screen”.',
  },
  {
    q: 'Does ShareOnWeb work offline?',
    a: 'The app itself does: once you have visited, the landing pages open instantly and still open without a connection, so an installed app never shows a blank screen. Sessions do not — they run live between browsers, so joining and sharing need a network. If you open a session link while offline you get an honest offline page instead of a broken room.',
  },
  {
    q: 'How does Share (Folder mode) rebuild my folder?',
    a: 'Files keep their relative paths inside the session. When everything is delivered, “Download all” bundles them into a ZIP with the same structure; unzip it and the folder is back. You can also save files one by one.',
  },
  {
    q: 'Is a call here private?',
    a: 'Yes. Video and audio travel directly between the devices in the session (peer-to-peer). There is no server recording, no cloud, and when the call ends nothing is left anywhere. Only people with the code can ever join.',
  },
  {
    q: 'What can my phone do here?',
    a: 'Quite a lot: it can be a wireless webcam or microphone for your computer, a presentation remote for the slides on your screen, a second glance at your monitor, a walkie-talkie, or a live camera. Open the tool, scan the code with the phone, and it takes the right role automatically.',
  },
  {
    q: 'Can I hand a session’s work to the next person?',
    a: 'Yes. In a canvas, shared-notes or code session, “export room state” in the session options writes one .sowroom.json file to your device — strokes, notes or code as they stand. Anyone can open that file in the same tool (the “open a handoff file” button on the tool’s start screen) and the state replays through the normal protocol. The file is yours; the relay never stores it.',
  },
  {
    q: 'How do I start something on my phone and finish it on my laptop?',
    a: 'Every tool page has a “Continue on your phone” action. Its QR carries the tool address only — scan it and the same tool opens on the other device, nothing else crossing the relay. If the tool is holding a file, the same panel can open a Drop room and send the file along; the QR then becomes the join link, and the receiving device gets the file with an “open in” handoff. The relay only ever holds what an explicit send puts in it.',
  },
  {
    q: 'Who is the “presenter” or “teacher” in a room?',
    a: 'Whoever started the session. In Webinar Room and Classroom, everyone else joins muted-by-design: they can chat, react and raise their hand, and the host spotlights people. That is why the presenter chip appears only for the session starter.',
  },
]

// The snippet mirrors what the Copy embed button on a tool page puts on the
// clipboard and what GET /api/oembed?url=… returns in its html field — one
// shape across the embed line. zip is the worked example; the slug swaps.
const EMBED_SNIPPET = `<iframe src="${SITE_URL}/embed/zip" width="800" height="600" title="Zip & Unzip — ShareOnWeb" loading="lazy" style="border:0;border-radius:12px" allowfullscreen></iframe>`

export function HelpView() {
  const navigate = usePlatform((s) => s.navigate)
  const [openItems, setOpenItems] = useState<string[]>(['faq-0'])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">Help Center</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Human answers, no jargon. If something does not work the way this page says, that is a
        bug: the page should always win.
      </p>

      <h2 className="mt-10 text-lg font-semibold tracking-tight">Fix a problem</h2>
      <ul className="mt-4 divide-y border-y">
        {TROUBLESHOOTING.map((item) => (
          <li key={item.title} className="py-5">
            <h3 className="font-semibold leading-tight">{item.title}</h3>
            <ul className="mt-2.5 space-y-1.5">
              {item.steps.map((step) => (
                <li key={step} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-muted-foreground/40" aria-hidden="true" />
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-semibold tracking-tight">Frequently asked</h2>
      <Accordion
        type="multiple"
        value={openItems}
        onValueChange={setOpenItems}
        className="mt-4 border-t"
      >
        {FAQ.map((item, i) => (
          <AccordionItem key={item.q} value={`faq-${i}`}>
            <AccordionTrigger className="text-left text-sm font-medium hover:no-underline">
              {item.q}
            </AccordionTrigger>
            <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
              {item.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <h2 className="mt-10 text-lg font-semibold tracking-tight">Embed any tool on your site</h2>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          Any embeddable tool — the on-device ones — runs inside an iframe on someone
          else&apos;s page exactly as it runs here: on the visitor&apos;s device, with nothing
          uploaded. Paste this snippet into any page or CMS, swapping zip for the slug of the
          tool you want:
        </p>
        <code className="block overflow-x-auto rounded-lg border bg-muted/30 px-3 py-2 font-mono text-xs text-foreground/80">
          {EMBED_SNIPPET}
        </code>
        <p>
          Link previews:{' '}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
            GET /api/oembed?url=&lt;tool link&gt;
          </code>{' '}
          returns standard oEmbed JSON — paste a ShareOnWeb tool link into editors and chat apps
          that speak oEmbed. Every embeddable tool page carries a Copy embed button that copies
          the exact snippet.
        </p>
        <p>
          Embedding needs the host page to allow iframes, and the embed keeps the
          tool&apos;s privacy promise: files never leave the visitor&apos;s device.
        </p>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
        <p className="max-w-md text-sm text-muted-foreground">
          Sessions are protected by their code and by time. They end on their own. End a
          session yourself any time from its toolbar.
        </p>
        <div className="flex items-center gap-4 text-sm">
          <a
            {...spaAnchorProps('/sessions', () => navigate({ name: 'sessions' }))}
            className="font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            My Sessions
          </a>
          <a
            {...spaAnchorProps('/', () => navigate({ name: 'home' }))}
            className="font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Discover
          </a>
        </div>
      </div>

      <p className="mt-8 text-xs text-muted-foreground">
        Still stuck? Try rejoining from My Sessions. A fresh join restores the full session state.
      </p>
    </div>
  )
}
