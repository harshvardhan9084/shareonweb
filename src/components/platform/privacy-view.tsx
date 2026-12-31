'use client'

// /privacy — long-form privacy policy in numbered legal sections, with an
// in-page table of contents (plain same-page anchors, keyboard reachable).
// Every factual claim mirrors code that was read before it was written: the
// instant tools compute locally; live sessions keep room state (session
// metadata, shared content, completed files within the cap) on the relay for
// at most 24 hours, unencrypted at rest; the localStorage keys enumerated in
// section 6 are the real ones found in src/; the third-party touchpoints are
// the ones the tools actually use. Nothing here is asserted that the source
// code cannot back up.

import type { ReactNode } from 'react'
import { ContentShell, ProseH2, ProseH3, ProseP, ProseUL, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { usePlatform } from '@/lib/store'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { GITHUB_REPO_URL } from '@/lib/site'
import { useLanguage, useT } from '@/lib/i18n/store'
import type { PrivacySectionKey } from '@/lib/i18n/types'

const LINK = 'font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground'

// Storage keys render as inline code, not body text: a tokenizer over the
// exact same strings — no copy changes, only the wrapping. One capture
// group, so every odd split part below is a matched key.
const KEY_RE =
  /(\b(?:sow|relay|kontivo)[-a-z0-9<>.]*[a-z0-9>-]|\.sowroom\.json)/gi
const KEY_CODE = 'rounded bg-muted/40 px-1 py-0.5 font-mono text-[14px]'

function keyed(text: string): ReactNode {
  // The bare "theme" key reads as prose unless pinned out by hand.
  if (text.startsWith('theme:')) {
    return (
      <>
        <code className={KEY_CODE}>theme</code>
        {keyed(text.slice('theme:'.length))}
      </>
    )
  }
  return text
    .split(KEY_RE)
    .map((part, i) =>
      i % 2 === 1 ? (
        <code key={i} className={KEY_CODE}>
          {part}
        </code>
      ) : (
        part
      ),
    )
}

// The 15 numbered sections, in order. Only the ids and the dictionary keys
// live here — the labels come from the i18n dictionary (privacy.sections),
// so the TOC and the headings always render in the interface language while
// the anchor ids and the numbering never move.
const SECTIONS: { id: string; key: PrivacySectionKey }[] = [
  { id: 'p-1', key: 'p1' },
  { id: 'p-2', key: 'p2' },
  { id: 'p-3', key: 'p3' },
  { id: 'p-4', key: 'p4' },
  { id: 'p-5', key: 'p5' },
  { id: 'p-6', key: 'p6' },
  { id: 'p-7', key: 'p7' },
  { id: 'p-8', key: 'p8' },
  { id: 'p-9', key: 'p9' },
  { id: 'p-10', key: 'p10' },
  { id: 'p-11', key: 'p11' },
  { id: 'p-12', key: 'p12' },
  { id: 'p-13', key: 'p13' },
  { id: 'p-14', key: 'p14' },
  { id: 'p-15', key: 'p15' },
]

export function PrivacyView() {
  const navigate = usePlatform((s) => s.navigate)
  // Q4 i18n: the shell, the intro, the short version and the 15 section
  // headings come from the dictionary; boot state is 'en' so the first render
  // matches the server HTML (see i18n/store.ts). The deep sections (3–15) stay
  // English until the Hindi translation is human-reviewed — while lang is
  // 'hi', an honest note after section 2 says exactly that.
  const t = useT()
  const lang = useLanguage((s) => s.lang)
  // The numbered heading text, shared by the TOC and the ProseH2s so the two
  // can never drift apart.
  const sectionHeading = (n: number, key: PrivacySectionKey): string =>
    `${n}. ${t.privacy.sections[key]}`

  return (
    <ContentShell
      related={SITE_RELATED["privacy"]}
      eyebrow={t.privacy.eyebrow}
      title={t.privacy.title}
      description={t.privacy.description}
    >
      <nav id="toc" aria-label="On this page" className="rounded-xl border bg-card p-4">
        <p className="text-sm font-semibold text-foreground">{t.privacy.tocTitle}</p>
        {/* TOC rows are 44px tap targets at body size — fifteen 18px links
            was too fine a target for a page this long. */}
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {SECTIONS.map((s, i) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className={`inline-flex min-h-[44px] items-center text-base tabular-nums ${LINK}`}
              >
                {i + 1}. {t.privacy.sections[s.key]}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-4">
        <ProseH2 id="p-1">{sectionHeading(1, 'p1')}</ProseH2>
        <ProseP className="max-w-[70ch]">{t.privacy.introP1}</ProseP>
        <ProseP className="max-w-[70ch]">
          {t.privacy.introP2Before}
          <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
            github.com/harshvardhan9084/shareonweb
          </a>
          {t.privacy.introP2Mid}
          <a
            {...spaAnchorProps('/terms', () => navigate({ name: 'terms' }))}
            className={LINK}
          >
            {t.privacy.termsLink}
          </a>
          {t.privacy.introP2After}
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-2">{sectionHeading(2, 'p2')}</ProseH2>
        <ProseP className="max-w-[70ch]">{t.privacy.s2p1}</ProseP>
        <ProseP className="max-w-[70ch]">{t.privacy.s2p2}</ProseP>
        <ProseP className="max-w-[70ch]">{t.privacy.s2p3}</ProseP>
        {/* Q4 honest disclosure, rendered only while the interface is Hindi:
            the sections below have not been human-reviewed, and the English
            text stays authoritative. In English nothing renders and nothing
            changes visually. */}
        {lang === 'hi' && (
          <p className="rounded-lg border border-dashed bg-muted/40 p-3 text-sm leading-relaxed text-muted-foreground">
            {t.privacy.noteWhileReviewing}
          </p>
        )}
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-3">{sectionHeading(3, 'p3')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          The absence list is the most important part of this policy, so it comes
          early and plainly:
        </ProseP>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'No accounts, so no names, email addresses, phone numbers or passwords are ever asked for anywhere in the product.',
            'No analytics, no telemetry and no error-tracking service: the site never reports a visit, a tool run or a crash to anyone.',
            'No ads, no ad networks and no affiliate scripts.',
            'No fingerprinting, no tracking pixels, no cross-site tracking of any kind.',
            'No cookies: the app sets none, which is why there is no consent banner and nothing to consent to.',
            'No sale or sharing of data with data brokers, because for the instant tools the site never receives any data to sell.',
          ]}
        />
        </div>
        <ProseP className="max-w-[70ch]">
          If one of these ever changes, this section changes with it, and the date at
          the top of the page moves.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-4">{sectionHeading(4, 'p4')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          Most instant tools compute locally. Zipping a folder, compressing or
          converting an image, hashing a file to verify a download, formatting JSON,
          generating QR codes and barcodes, converting units, every calculator, the
          password generator, merging and splitting PDFs, building a resume,
          scrubbing metadata from photos, checking a checklist: all of it runs in your
          tab. Your files and text are processed in the browser and stay in the
          browser. Close the tab and there is nothing left to clean up.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          A tool that genuinely needs the network says so on its own page, before
          you run anything. The full list of instant tools with a network step, so
          this section stays checkable: the nine AI gateway tools read your file or text
          locally first and send only the extracted text to the AI provider once to
          build the answer, nothing stored, a live meter showing the free daily
          quota; the Open Graph previewer has the page’s meta tags fetched once by
          the ShareOnWeb server, because a browser cannot read another origin’s
          page directly. The URL is logged nowhere and stored nowhere; background
          removal fetches its AI model once from the vendor CDN (your image still
          never uploads; the model travels to you, not the reverse); and the speed
          test moves real bytes to measure throughput: it prints how much it
          moved, stores no result on any server, and keeps its run history on this
          device (the key is listed in section 6). Every other instant tool has no
          network step at all, and the tool-page sidebar states it in the same
          words.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-5">{sectionHeading(5, 'p5')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          Two strangers’ browsers cannot find each other without help, so a live
          session starts with a registry call: the server allocates a six-character
          code and stores a small session row containing the code, which tool the
          session is for, an optional title you set, the creation time, the expiry
          time (24 hours) and a closed flag.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          Joining connects your browser to the relay over an encrypted connection.
          The relay handles signaling: which participants are in the room (your
          display name and device type), and the technical hand-off that lets browsers
          set up their own direct connections.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          In file, text and collaboration sessions, the relay also holds the room
          state so late joiners and reconnects stay in sync: shared text items, chat
          messages, whiteboard strokes, polls, the shared note, and files that
          finished transferring within the persistence cap (20 MB per file by default;
          larger transfers and in-flight ones live only in memory while the session
          runs). A file moving through the session is buffered on the relay while it
          transfers. To be plain about it: this room state is held as ordinary,
          unencrypted data at rest, though the connections to and from the relay are
          encrypted in transit.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          Screen sharing and calls are different: the browsers connect directly to
          each other over WebRTC, and the media is encrypted by the browser itself,
          because every WebRTC peer connection uses DTLS encryption as the standard
          requires. The relay only forwards the connection setup. Google’s public STUN
          servers help the browsers discover a network path, which means those servers
          see your IP address during a call or screen share.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          Everything expires with the session. The code stops working 24 hours after
          creation and its data is deleted; a room with nobody in it is swept sooner,
          after 2 hours empty. The practical rule for you: do not put anything into a
          session that you would not be comfortable with under this architecture.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-6">{sectionHeading(6, 'p6')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          The site keeps preferences and drafts in your browser’s localStorage. These
          stay on your device until you clear them, and no server copy exists to
          delete. Here is the complete list of keys the code actually writes, with
          what each one keeps:
        </ProseP>
        <ProseH3>Session keys</ProseH3>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'sow.recent.v1: your recent session codes (code, tool, timestamps, optional label), capped at 20, shown on the My Sessions page.',
            'sow.profile.name: the display name you type for sessions.',
            'sow.loc.v1: your settings for the live location panel in sessions.',
            'sow.audio.profile: your audio processing choices for calls.',
            'sow.share.mode.v1: the last Share tab you chose (Text, Files or Folder), so the next session opens there; kept on this device only.',
            'sow.notes.<code> (plus sow.notes.tmp while you wait in the lobby before joining) and sow.present.notes.<code>: notes you write in a call or a presentation, keyed by session code, kept on your device and never transmitted.',
          ].map(keyed)}
        />
        </div>

        <ProseH3>Draft keys</ProseH3>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'kontivo-resume-draft: your Resume Builder draft, autosaved as you type. The name is kept from an earlier version of the codebase on purpose, so saved drafts survive.',
            'kontivo-checklist-v1: your Checklist tool items, saved the same way.',
            'The business and instant tools autosave their drafts locally as sow-<tool>-v1: mini-crm (sow-mini-crm-v1), quotation (sow-quotes-v1), appointment scheduler (sow-appt-v1), expense tracker, inventory manager, payment reminder, proposal builder, profit & loss (sow-pl-v1), study planner, mind map, flowchart, invoice, time card, vCard, calendar link, chart maker, citation list, SQL playground, HTML CSS JS Playground (sow-playground-v1), Markdown editor (sow-markdown-v1), the text kit (sow-text-kit-v1), regex studio (sow-regex-v1), code formatter (sow-beautify-v1), Morse (sow-morse-v1), binary converter (sow-binary-v1), font changer (sow-font-changer-v1) and API tester (sow-api-tester-v1). Each draft lives in this browser only and never uploads. The Q5 text tools draft the same way: readability (sow-readability-draft-v1), accent remover (sow-accent-remover-draft-v1), char counter (sow-char-counter-draft-v1), hashtag remover (sow-hashtag-remover-draft-v1) and voice notes (sow-voice-notes-draft-v1, your dictated transcript). The Q6 batch drafts these inputs: url encode (sow-url-encode-draft-v1), HTML entities (sow-html-entities-draft-v1), epoch (sow-epoch-draft-v1), recipe converter (sow-recipe-units-draft-v1), case converter (sow-case-convert-draft-v1), coordinates (sow-coords-draft-v1), GTIN check (sow-gtin-check-draft-v1), DataMatrix (sow-datamatrix-draft-v1), Aztec (sow-aztec-draft-v1), the log viewer\u2019s pasted text (sow-log-view-text-v1) and the SVG viewer\u2019s pasted markup (sow-svg-view-markup-v1), each in this browser only and never uploaded.',
            'Eight of the AI tools autosave your input and the last answer the same way (sow-<tool>-v1: translator, document summarizer, email assistant, grammar studio, math solver, quiz generator, flashcards, meeting notes) so an accidental reload does not lose work. Chat with PDF keeps nothing between visits, and neither does Alt Text Generator: no image, no answer, and its consent checkbox is never remembered. The text itself still travels to the AI gateway per run; the draft never leaves the device.',
            'The January batch (the 1,243-tool landing) follows the same two patterns: its panels remember control choices under sow-<tool>-settings-v1 (the aquarium and fridge and exam tools, the freelance trackers, and the rest of the batch), and the tools that keep a real book, the ones you add rows to and expect to find them again next visit, hold that book under one kontivo-<tool>-v1 key each. The book keys are: kontivo-cleaning-supplies-inventory-v1, kontivo-decision-log-v1, kontivo-expiry-date-tracker-v1, kontivo-flashcard-review-queue-v1, kontivo-garden-journal-daily-log-v1, kontivo-garden-task-checklist-generator-v1, kontivo-home-maintenance-v1, kontivo-max-rep-estimator-v1, kontivo-pet-log-v1, kontivo-plant-watering-v1, kontivo-prayer-request-log-v1, kontivo-rsvp-tracker-v1, kontivo-shared-pantry-expiry-radar-v1, kontivo-standup-notes-v1, kontivo-stream-multi-output-dashboard-v1, kontivo-stream-uptime-tracker-v1, kontivo-teacher-timesheet-v1, kontivo-toddler-milestone-bingo-v1 and kontivo-watchlist-tracker-v1, plus the measurement logs kontivo-board-game-teardown-timer-v1, kontivo-caffeine-half-life-v1 and kontivo-classic-car-starter-current-draw-v1. Each holds exactly what you typed into that one tool, validated when it is read back, capped to the tool\u2019s own limits, and readable only in this browser. A few of these tools previously wrote the same data under plain keys (plant-watering-plants, prayer-request-log-items, max-rep-history and the like); those old keys are read once as a bridge so nothing you saved is stranded, and after the first save the kontivo key carries the book alone.',
          ].map(keyed)}
        />
        </div>

        <ProseH3>Settings keys</ProseH3>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'Every instant tool keeps its control panel under sow-<tool>-settings-v1 (image, watermark, meme, favicon, signature, palette, bgremove, upscale, svgconvert, color, barcode, qr, ocr, pdf, compresspdf, pdftoimage, pdftext, imagestopdf, pdfview, officeview, epubview, audio, soundtools, recorder, tts, videostudio, gif, framegrab, sleep, csv, diff, encode, hash, zip, archive, metascrub, filetools, dupfinder, hashbatch, spreadsheet, todo, json, jsontots, csstools, pxrem, jwt, uuid, cron, metatags, ogpreview, emoji, lorem, picker, n2w, fakedata, wordfreq, stats, typingtest, calculator, convertunits, datecalc, duedate, timezone, quadratic, percentage, fraction, loan, bmi, orm, pace, salary, fuelcost, grade, timer, screenlight, videotoaudio, videomute, videospeed, videorotate, videocrop, videosizeresize, videofps, videojoin, videoreverse, videoloop, videosubtitles, framestovideo, videometadata, videowatermark, gifloop, xmlformat, yamlformat, tomlformat, jsontocsv, csvtojson, delimiterswap, jsonschema, jsondiff, sqlformat, capturegroups, markdowntable, relationaldata, duotone, posterize, vignette, filmgrain, autocrop, blurregion, imageblend, stickersheet, alttext, documentscanner, businesscard, whiteboardcapture), the choices you last made: format, quality, units, toggles, sort orders. Files, audio, video and document contents are never in these keys, and the tools whose input is itself a secret keep nothing at all (password, encrypt, cipher, password strength, card validator; hash, encode, JWT, barcode and QR keep options only, never the payload). The Q5 tools join with their ids spelled the way their keys spell them: sow-ringtone-trimmer-settings-v1, sow-audio-normalizer-settings-v1, sow-audio-fade-settings-v1, sow-voice-changer-settings-v1, sow-spectrogram-settings-v1, sow-audio-visualizer-settings-v1, sow-voice-notes-settings-v1, sow-tts-export-settings-v1, sow-readability-settings-v1, sow-overlap-check-settings-v1, sow-accent-remover-settings-v1, sow-char-counter-settings-v1, sow-hashtag-generator-settings-v1, sow-hashtag-remover-settings-v1, sow-emoji-translator-settings-v1, sow-unicode-inspector-settings-v1, sow-review-check-settings-v1, sow-batch-resize-settings-v1, sow-batch-convert-settings-v1 and sow-exif-studio-settings-v1, again control choices only; the audio, batch and EXIF tools never place a file, a waveform or a transcript in these keys. The Q6 tools continue the list: sow-barcode-reader-settings-v1, sow-gtin-check-settings-v1, sow-datamatrix-settings-v1, sow-aztec-settings-v1, sow-url-encode-settings-v1, sow-html-entities-settings-v1, sow-epoch-settings-v1, sow-recipe-units-settings-v1, sow-case-convert-settings-v1, sow-coords-settings-v1, sow-totp-settings-v1, sow-hmac-signer-settings-v1, sow-shamir-settings-v1, sow-hex-view-settings-v1, sow-font-view-settings-v1, sow-log-view-settings-v1, sow-svg-view-settings-v1, sow-eml-view-settings-v1 and sow-midi-view-settings-v1, control choices only, and the crypto ones (2FA generator, HMAC signer, secret split) keep just the numeric defaults like digits and share counts, never a secret, a key or a share; steganography keeps nothing at all. The Q7 batch adds exactly one key (sow-pdf-page-numbers-settings-v1, the stamp panel’s remembered choices) and its other five tools (PDF Metadata, Roman Numerals, Transfer Time, Screen Info, Color Blind Simulator) keep no key at all: the two PDF tools never place a file or a dictionary value in storage, Screen Info reads and shows and forgets, and the Roman and transfer math is transient by design. The Q8 batch adds five keys, none of them a payload: the three label-code studios (Code 39, ITF-14 Carton Code, UPC-A Studio) remember only their panel choices under sow-code39-settings-v1, sow-itf14-settings-v1 and sow-upc-settings-v1, the label or digits being encoded are never written to storage, and the two paperwork generators autosave their document drafts under sow-receipt-v1 and sow-po-v1, the same draft pattern as the invoice; the Break-even Calculator keeps no key at all and its fields reset on reload. The Q10 batch kept the pattern by keeping nothing: Base Converter, HTML to Markdown and the File Type Identifier place no key in this browser at all. The Q11 batch adds exactly one key, sow-pdf-watermark-settings-v1, the watermark stamp panel\u2019s remembered choices; the PDF and the logo are never written there, and the ICS Calendar Viewer keeps no key at all, the calendar file living in the tab alone.',
          ].map(keyed)}
        />
        </div>

        <ProseH3>Preferences and history keys</ProseH3>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'theme: your light or dark choice, written by the theme library.',
            'sow.pwa.dismissedUntil: when you dismissed the install prompt, so it stops asking.',
            'sow.rating.v1: the rating you leave on the Rate page; it lives in this browser only.',
            'sow-speed-units-v1: your Mbps / MB/s display choice for the speed test, a preference, not content.',
            'sow-speed-history-v1: your last five completed speed-test runs (the download and upload numbers and when they ran), so the history list survives a reload. Measured numbers only, and no server copy.',
            'sow-arcade-snake-best and sow-arcade-flappy-best: your best scores in the Mini Arcade games (Snake and Flappy), kept on this device. sow-arcade-settings-v1: your picker preferences (last game and speed) used only when a game link has no deep link of its own.',
            'sow-api-tester-history-v1: the last 10 requests you sent from the API tester (method, URL, headers, body and the status each got), so the history list survives a reload. The request itself goes straight from your browser to the API you are testing; only this history copy stays on the device.',
            'sow.tools.recent.v1 and sow.tools.pinned.v1: the tools you have opened and the ones you starred, capped at 12 each, shown as Recently used and Pinned tools on Discover. A list of tool names, nothing else.',
            'sow.language.v1: your interface-language choice (English or the machine-drafted Hindi), so the site opens in it again. A single word. Nothing you type on any page is in this key, and the translation status is disclosed wherever the language is shown.',
            'sow-ai-usage-v1: the on-device tally of your AI runs that draws the free daily quota meter. It is a local count, not a server record.',
          ].map(keyed)}
        />
        </div>
        <ProseP className="max-w-[70ch]">
          {keyed(`A few legacy keys (relay.recent.v1, relay.profile.name, sow.pwa.dismissed)
          are read once to migrate older data and are removed when found. The
          renamed AI quota key, kontivo-ai-usage, works the same way with one
          difference: it is read as a fallback so a count saved under it continues
          under sow-ai-usage-v1, and the old key is left in place until you clear
          your browser data. Three sessionStorage keys, all temporary:
          sow.client.id holds a random per-tab identifier so items inside a
          session can be labeled “mine”, sow.report.tool.v1 carries the tool
          name once (from a tool page’s report link into the request form)
          and is removed the moment it is read, and sow-pw-handoff passes a
          freshly generated password once (from the strength checker to the
          password generator) and is removed as soon as it is read. All
          three vanish when the tab closes. Clearing your
          browser’s site data removes every item above in one step.`)}
        </ProseP>
        <ProseP className="max-w-[70ch]">
          {keyed(`Two Q3 additions hold no localStorage at all. The OS share target
          (an installed app on Android or Chromium desktop) and the PWA file
          launch place files in a short-lived service-worker cache slot
          (sow-share-inbox-v1) until the Share tab or the matching tool claims
          them. The slot is deleted the moment it is read, and nothing in it
          ever reaches a server. “Continue on your phone” on a tool page works
          in two layers: the QR by itself carries the tool address only, so a
          plain scan crosses no server at all; if you also choose to send the
          current file, it travels the same ephemeral room memory Drop uses:
          the relay holds the chunks in RAM until the transfer lands or the
          room expires (24 h at the most), writes nothing to disk, and the
          tool page states the 50 MB cap in the same breath. The room-state
          export (“export room state” in a canvas, notes or code session) is
          the opposite of an upload: the session’s strokes, notes or code are
          handed to you as one .sowroom.json file on your device, and opening
          it later replays them through the normal protocol. The relay only
          ever sees what a live session already saw.`)}
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-7">{sectionHeading(7, 'p7')}</ProseH2>
        {/* keep in sync with VERSION in public/sw.js */}
        <ProseP className="max-w-[70ch]">
          In production builds the site registers a service worker (the shell
          cache is versioned: v26 as of this writing; the current value is
          always at the top of public/sw.js) to make the product work
          offline. It precaches the
          app shell, the ten most-used instant tool pages and the immutable build assets
          those pages reference; every other page caches itself the first
          time you open it. A repeat visit still opens instantly on a weak network and an
          installed app opens with no connection at all.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          Live traffic is never touched: session links, the relay socket and every API
          call pass straight through. A session link opened offline shows an honest
          offline page, never a fake room. When a new worker version activates, it
          deletes every older cache, and clearing your browser’s storage clears the
          cache too. The cache holds the app’s own files, not data about you.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-8">{sectionHeading(8, 'p8')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          The honest list of every place a third party can be involved, beyond the
          hosting itself:
        </ProseP>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'Background removal: the AI model, about 80 MB fetched once, comes from the vendor’s CDN and is then cached by your browser. Your image is segmented in your tab and never uploads.',
            'Speed test: talks to Cloudflare’s public measurement endpoints at speed.cloudflare.com, because throughput cannot be measured without moving bytes. No ShareOnWeb server is involved and no result is stored.',
            'Calls and screen sharing: your browser contacts Google’s public STUN servers to discover a network path, so your IP address is visible to that service during setup. The media itself is DTLS-encrypted by the browser.',
            'Live caption translation in a session: caption text, in capped batches, is sent to the ShareOnWeb server and forwarded to an AI translation model, then returned to the session. Nothing is stored by that route.',
            'The AI tools (summarizer, chat-with-pdf, email assistant, meeting notes, translator, grammar studio, flashcards, quiz and math): the text you provide, or the text extracted locally from your file, is sent once to the AI provider behind the gateway to build the answer. The providers under the hood are Inception Labs and Google’s Gemini API; the answer and the input are not stored, and the free quota is counted by a per-IP counter, not a profile.',
            'Open Graph Preview: the URL you paste is fetched once by the ShareOnWeb server (browsers cannot read cross-origin pages), so the target site sees a request from the server, not from you. Only the response’s meta tags are read; nothing is logged or stored.',
            'Hosting: the website runs on Vercel and the relay on its own hosted infrastructure. As with any hosted website, those providers may keep standard request logs. The site sends nothing to any analytics service, so such logs are the only record that a visit happened.',
            'Search consoles: the page head carries Google and Bing site-verification meta tags. They prove to those consoles that the site owner controls the domain; they are plain meta tags, not cookies and not tracking.',
          ]}
        />
        </div>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-9">{sectionHeading(9, 'p9')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          Session registry rows and room state live at most 24 hours from session
          creation, then are deleted at expiry. A room nobody is in is swept after 2
          hours empty, and closing a session ends it immediately. The hosted stores
          behind the relay use matching expiry times, so nothing lingers past the
          session contract.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          The localStorage keys in section 6 stay on your device until you clear
          them; nothing expires behind your back and nothing is uploaded from them.
          The service worker cache holds the app’s own files until a new version
          replaces it or you clear your browser storage.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-10">{sectionHeading(10, 'p10')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          There is no account to delete and no profile to export or correct, because
          no identity data exists. The choices that matter are all in your hands:
        </ProseP>
        <div className="max-w-[70ch]">
        <ProseUL
          items={[
            'Clear your browser’s site data to remove every localStorage key listed in section 6 at once; the My Sessions page also has its own control for clearing your recent list.',
            'Close a session to end it immediately, or simply let it expire within 24 hours.',
            'Clear the display name from the session view if you no longer want it stored.',
            'Use the tools knowing almost every instant one sends nothing, and read a tool’s own page when it discloses a network touchpoint. The AI tools and the link previewer are the ones that do.',
          ]}
        />
        </div>
        <ProseP className="max-w-[70ch]">
          If you have a question that this page does not answer, the{' '}
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className={LINK}
          >
            contact page
          </a>{' '}
          reaches me directly.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-11">{sectionHeading(11, 'p11')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          The service does not knowingly collect personal data from children, because
          it does not knowingly collect personal data from anyone. There is no age
          gate, because there is nothing to gate; no birthdate, name or contact
          detail is ever requested.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          Live sessions are the one place a young person can meet people they do not
          know, so parental guidance is genuinely good practice here. A parent or
          guardian can review the same tools and clear the browser storage in one
          step; nothing on the server identifies a child or anyone else.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-12">{sectionHeading(12, 'p12')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          What is in place: transport encryption for the site and the relay, WebRTC
          media encrypted by the browser itself, six-character session codes that
          expire, and a data floor that keeps nothing at rest beyond the 24 hour
          session window. Since most of the product never touches a server and the
          rest deletes itself, there is no large database to breach.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          The honest limits: this is a solo project. There is no SOC 2 report, no ISO
          certification and no security team, and the relay holds session room content
          unencrypted at rest, as section 5 states plainly. The strongest control is
          the architecture, and the strongest verification is the public source code,
          which lets anyone compare these claims with the actual behavior line by
          line.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          If you find a security problem, report it through the{' '}
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className={LINK}
          >
            contact page
          </a>
          . It reaches me directly, and it will be taken seriously.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-13">{sectionHeading(13, 'p13')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          The website and the relay run on commercial hosting platforms that operate
          in several regions, so the session registry rows and room state described in
          section 5 may be processed in a country different from yours. Where they
          run is a deployment fact, and the code does not pin it down.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          The main safeguard is minimization: almost every instant tool sends
          nothing at all, and the few server-assisted ones send only what their page
          names, the AI tools’ extracted text and the link previewer’s URL, with
          nothing stored. Live session data is limited to what section 5 lists and
          expires within 24 hours. By design there is very little to transfer.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-14">{sectionHeading(14, 'p14')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          The date at the top of the page moves whenever this policy changes, and
          material changes also get an entry in the{' '}
          <a
            {...spaAnchorProps('/changelog', () => navigate({ name: 'changelog' }))}
            className={LINK}
          >
            changelog
          </a>
          . The date is the version: if the policy you read and the date you see
          disagree with an older copy you saved, this page is the current one.
        </ProseP>
        <ProseP className="max-w-[70ch]">
          If a change makes a tool behave differently with your data, that tool’s own
          page says so too, because the disclosures belong where the behavior lives.
        </ProseP>
      </div>

      <div className="space-y-4">
        <ProseH2 id="p-15">{sectionHeading(15, 'p15')}</ProseH2>
        <ProseP className="max-w-[70ch]">
          Questions about this policy, or a privacy concern with a specific tool? The{' '}
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className={LINK}
          >
            contact page
          </a>{' '}
          routes to GitHub issues, which reach me directly. Privacy questions
          are not a special category here; there is one person to ask and that person
          wrote the code you are asking about.
        </ProseP>
        <ProseMeta>
          See also the{' '}
          <a
            {...spaAnchorProps('/terms', () => navigate({ name: 'terms' }))}
            className={LINK}
          >
            terms of use
          </a>{' '}
          and the{' '}
          <a
            {...spaAnchorProps('/contact', () => navigate({ name: 'contact' }))}
            className={LINK}
          >
            contact page
          </a>
          .
        </ProseMeta>
      </div>

      <a
        href="#toc"
        className="inline-flex min-h-[44px] items-center text-xs text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        ↑ Back to top
      </a>
    </ContentShell>
  )
}
