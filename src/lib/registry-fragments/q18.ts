import type { AppDef } from '@/lib/registry'

// Q18 — the builder five. The brief from the owner changed the shape of this
// round: the last six batches answered "broader thinking" with reference
// pages and single-formula tools, and the verdict came back — the thinking
// was still calculator-shaped. So this round skipped the one-input boxes
// entirely and went for tools that hold WORK: five builders, each a small
// product rather than a field and a button. The discovery pass still ran the
// same discipline — every candidate was checked against the full 264-tool
// registry first, and seven died there, each with the tool that already owns
// the job named: a kanban board with drag columns (Local Checklist owns the
// tickable-item job; columns add chrome, not a job), a habit tracker with
// streak grids (Local Checklist's daily ticks already carry the yes/no — the
// streak is decoration on the same data), a hosted form service that
// collects responses (receiving answers needs a server, and a zero-upload
// catalog cannot honestly run one — Form Builder ships the file and says
// where answers land instead of faking collection), a resume variant (Resume
// Builder owns that document), an invoice-and-quote variant (Invoice Studio
// and Quotation Generator own the billing documents), a budget tracker
// (Expense Tracker owns money rows) and a mind-map variant (Mind Map Maker
// owns node trees). What survived were five jobs nobody owned, all
// builder-class: the link-in-bio page you own as a file, the project plan on
// a timeline that positions itself, the photo collage rendered on a canvas,
// the whole event on one dashboard, and the form that exports as a working
// HTML file with its no-server honesty printed in the artifact itself. Four
// of the five persist under kontivo-* keys — the same localStorage pattern
// the checklist set uses — because builders make work worth keeping, unlike
// the reference tools of Q12–Q17 where reload-reset was the honest default;
// Collage is the exception and says why: image blobs do not belong in
// storage, so nothing is kept and reload clears the tray.

export const Q18_APPS: AppDef[] = [
  {
    id: 'bio-page',
    name: 'Bio Page Builder',
    category: 'design',
    status: 'live',
    kind: 'instant',
    tagline:
      'Build the one page a name needs — avatar, bio and the links — preview it in a phone frame, and export it as one standalone HTML file any static host will serve.',
    description:
      'Bio Page Builder builds the page people mean when they say link in bio, and it ends in a file you own rather than an account you rent: the editor carries a display name, a handle line, a short bio, an avatar (an image picked from this device, capped at 2 MB because it ships inside the file as a data URL) and up to twelve links, each with a label and a URL — typed without a scheme, the https:// is added and the page says it was — and the export is one standalone HTML document: inline styles only, no JavaScript, no external requests, the avatar inlined, every link a real anchor with target=_blank and rel=noopener, the title taken from the display name, and a small Built with ShareOnWeb line at the foot. The preview is a phone frame that renders the exact markup and styles the export carries — the same build functions feed both, so the frame cannot drift from the file — and the theme panel tunes it: six accent swatches (amber the default; blue is left out on purpose, the page is yours), dark or light ground, sharp, rounded or pill corners, and sans, mono or serif type. There is no hosting here, and the page says so plainly: download the file and drop it on GitHub Pages, Netlify, any static host — that is the whole deployment story, which is the point. The build persists in this browser\u2019s localStorage (kontivo-biopage-v1) — no account, no sync; Clear everything deletes the key and the build together.',
    icon: 'id-card',
    intents: [
      'link in bio page',
      'bio page builder',
      'linktree alternative free',
      'create a bio page html',
      'one page website builder free',
      'personal links page',
      'link page for instagram',
    ],
    features: [
      'Profile, avatar and twelve links under one builder — typed URLs get https:// added with the change printed, and the avatar ships inside the file as a data URL (2 MB cap, named)',
      'A phone-frame preview fed by the same build functions as the export, so what the frame shows is what the file is',
      'The export is one standalone HTML document: inline styles, no JavaScript, no external requests, real anchors with rel=noopener, title from the name, a Built with ShareOnWeb footer',
      'Theme panel: six accent swatches (amber default), dark or light, sharp / rounded / pill corners, sans / mono / serif',
      'Download the file or copy the code — and the page states the deployment story: drop it on any static host, there is no hosting here',
      'The build persists under kontivo-biopage-v1 in this browser only — no account, no sync; Clear everything deletes it for good',
    ],
    howItWorks: [
      'Fill the profile, pick an avatar from this device, and add the links — the phone-frame preview updates as you type',
      'Tune the theme until the frame looks right: accent, ground, corners, type',
      'Download bio-page.html and drop it on any static host; the file is the site, and nothing about it depends on this page again',
    ],
    deviceNote:
      'Runs entirely on this device: the editor, the preview and the export are all built in this tab, and the exported file makes no requests at all. The build persists in localStorage under kontivo-biopage-v1 (the avatar inside it as a data URL) — no account, no sync, no server; Clear everything removes the key.',
  },
  {
    id: 'project-planner',
    name: 'Project Planner',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Tasks with dates and progress on a timeline that positions itself — day, week or month cells chosen by the span, a today line, and CSV or JSON in and out.',
    description:
      'Project Planner is the Gantt a small plan actually needs: task rows with a name, a start, an end, a progress percentage and one of five colors, and a timeline that positions every bar by arithmetic — left and width as percentages of the span from the earliest start to the latest end, filled to the progress, the name inside the wide bars and beside the thin ones. The header picks its own cell size and prints the choice: day cells when the whole span runs forty-five days or less, ISO week cells (Mondays, real week numbers) up to two hundred, month cells beyond — because a plan that spans a year does not want two hundred day columns, and the page says which mode it chose rather than leaving you to guess the grid. A dashed today line crosses the grid when today lands in the span, and the stats panel prints the numbers beside it: tasks, done, average progress, span in days, overdue (ended, not finished) and the longest task. The honest refusal sits where it matters: bars are not draggable — a drag handle that silently drops a date is worse than a click, so clicking a bar focuses its editor row, and the reason is printed under the grid. Dates are local-midnight arithmetic, never ISO parsing; end-before-start is refused with the reason named; the cap is forty tasks, named. CSV export quotes by the book (RFC 4180), JSON import validates shape and refuses by name (no tasks array, unreadable dates, unknown colors), and a sample six-task website launch loads relative to today so the today line always has something to cross. The plan persists under kontivo-project-v1 — one browser, no account, no sync.',
    icon: 'gantt-chart',
    intents: [
      'gantt chart maker',
      'project planner online free',
      'simple gantt tool',
      'project timeline maker',
      'task timeline with progress',
      'project schedule csv',
      'gantt chart in browser',
    ],
    features: [
      'Task rows with name, dates, progress and one of five colors — end-before-start refused with the reason, forty-task cap named',
      'A timeline that picks its own cell size and prints the choice: day cells at forty-five days or less, ISO week cells to two hundred, months beyond',
      'Percentage-positioned bars filled to progress, a dashed today line, and click-to-focus editing — the no-drag stance stated with its reason',
      'Stats beside the grid: tasks, done, average progress, span in days, overdue, longest task',
      'CSV out with RFC 4180 quoting, JSON out and in — import validates shape and refuses by name instead of half-reading',
      'The plan persists under kontivo-project-v1 in this browser only — Delete everything clears it; a sample launch plan loads relative to today',
    ],
    howItWorks: [
      'Add the tasks with their dates and drag the progress sliders — the timeline draws itself the moment two dates exist',
      'Read the grid: the header names its cell mode, the today line marks now, and the stats panel carries the arithmetic',
      'Download CSV or JSON for the record; import a saved JSON to pick the plan back up in any browser',
    ],
    deviceNote:
      'Runs entirely on this device: dates are local-midnight Date arithmetic, bars are CSS percentages, nothing networked and nothing uploaded. The plan persists in localStorage under kontivo-project-v1 — no account, no sync; clear the browser data or press Delete everything and it is gone.',
  },
  {
    id: 'collage',
    name: 'Collage Studio',
    category: 'images',
    status: 'live',
    kind: 'instant',
    tagline:
      'Drop a handful of photos, pick the layout, and render a clean collage to PNG or JPG — cover-cropped cells, real rounded corners, nothing uploads.',
    description:
      'Collage Studio puts the photographs into one image the honest way: a canvas, cover-crop math and nothing else. Up to twelve images come in through the drop zone or the file picker (non-images are refused with the reason, the cap is named, and everything stays in this tab as object URLs), and five layouts place them: a grid whose columns come from the square root of the count (four images land two by two, six land three by two with the last row sharing the width), horizontal and vertical filmstrips, a feature layout with the first image large on the left and the rest stacked beside it, and a centerpiece that wants exactly five — one large, four as a ring — and says so when the count drifts. Every layout chip captions its own cell math so the choice is made with the facts. The style controls are real render settings, not filters: gap, outer padding, corner radius applied to the exported pixels through a rounded clip, eight background swatches plus a validated hex input, an output width of 1080, 1440 or 2160 pixels (the height follows the cells), and JPG quality when JPG is the format. Each cell cover-crops its image — scaled to fill, centered, the overflow clipped — so nothing stretches; the render runs at the chosen width with a 16.7-megapixel ceiling named where it binds, and the visible preview is drawn by the same function that draws the export, so the two cannot disagree. Download PNG or JPG at collage-<timestamp>; four generated gradient sample tiles let the whole flow run before any of your files are picked. No storage — photographs do not belong in localStorage, so no key exists and reload clears the tray.',
    icon: 'grid-2x2',
    intents: [
      'photo collage maker',
      'collage maker free online',
      'combine photos into one',
      'photo grid maker',
      'picture collage download',
      'collage png maker',
      'photo layout tool',
    ],
    features: [
      'Twelve images in through drop or picker, each read for its real dimensions in this tab — nothing uploads and non-images are refused with the reason',
      'Five layouts with their cell math captioned on the chip: grid, horizontal and vertical filmstrips, feature, and the exactly-five centerpiece',
      'Cover-crop rendering — every image scaled to fill its cell, centered, overflow clipped — so nothing ever stretches',
      'Real render settings: gap, padding, corner radius clipped into the exported pixels, eight background swatches plus hex, 1080 / 1440 / 2160 output width, JPG quality',
      'One draw function feeds both the preview and the export, so what you see is the file you get; PNG or JPG download at the timestamped name',
      'No storage: photographs do not belong in localStorage, no key exists, reload clears the tray — and sample tiles let you try the flow first',
    ],
    howItWorks: [
      'Drop the photos in (or load the sample tiles first), and the thumbnails line up with their indices',
      'Pick a layout and tune gap, padding, corners, background and output width — the canvas re-renders as you move anything',
      'Download the PNG or JPG; the file never touched a server because there was never a server in the flow',
    ],
    deviceNote:
      'Runs entirely on this device: images are decoded with createImageBitmap (an Image fallback beneath it), drawn on a canvas in this tab, and exported by toBlob. Nothing uploads, nothing networked, and nothing is stored — no localStorage key exists because image blobs do not belong in storage; reload clears the tray, and object URLs are revoked on the way out.',
  },
  {
    id: 'event-planner',
    name: 'Event Planner',
    category: 'everyday',
    status: 'live',
    kind: 'instant',
    tagline:
      'One page for the whole event — countdown, guest RSVPs, the budget with paid and owed, a run-of-show agenda and the checklist, all saved in this browser.',
    description:
      'Event Planner is the four lists that used to live in four chat threads, joined on one page and saved in one place. The header names the event, the date and the venue, and the countdown prints from local-midnight arithmetic — days remaining, the weekday named, today called out, and a past date answered with the days since rather than a negative pretending to be a future. The guest table carries a hundred names (the cap is named) with an optional group and an RSVP status of invited, yes, no or maybe, and the tally above it prints counts and percentages with unanswered counted as invited — the number that actually matters when you are chasing replies. The budget takes plain numbers, no currency symbol imposed, and totals planned, paid and owed; the agenda rows sort themselves by their time field into a run-of-show (thirty rows, capped and named); the checklist ticks like the checklist tool it is related to (sixty rows). Copy the plan as text builds a structured plain-text summary of all four panels for the family group chat, JSON export and import move the whole plan between browsers with shape validation that refuses by name, and a sample birthday-at-home fills every panel so the shape is visible before you type a thing. The whole plan persists under kontivo-event-v1 — one browser, no account, no sync.',
    icon: 'party-popper',
    intents: [
      'event planner online free',
      'party planning checklist',
      'wedding planner tool',
      'event budget tracker',
      'rsvp guest list tracker',
      'event countdown planner',
      'run of show maker',
    ],
    features: [
      'Countdown from local-midnight Date arithmetic with the weekday named — today called out, a past date answered with days since, never a negative pretending to be future',
      'Guests with groups and RSVP status (invited / yes / no / maybe), the tally printing counts and percentages with unanswered counted as invited — a hundred-row cap, named',
      'Budget in plain numbers with no symbol imposed: planned, paid and owed totals over rows you can mark paid',
      'Agenda sorted by time into a run-of-show, and a checklist that ticks — both capped and the caps named',
      'Copy the plan as text for the group chat, JSON export and import with validation that refuses by name',
      'The whole plan persists under kontivo-event-v1 in this browser only — Delete everything clears it; a sample birthday fills all four panels',
    ],
    howItWorks: [
      'Name the event and set the date — the countdown starts, the weekday is named, and the panels wake up beneath it',
      'Fill the guests, the budget, the agenda and the checklist as the answers arrive; the tally and totals keep themselves',
      'Copy the plan as text into the group chat, or download the JSON and carry the whole event to another browser',
    ],
    deviceNote:
      'Runs entirely on this device: dates are local-midnight arithmetic, money is plain numbers, and nothing uploads or syncs. The plan persists in localStorage under kontivo-event-v1 — no account, no server; Clear everything or a wiped browser removes it for good.',
  },
  {
    id: 'form-builder',
    name: 'Form Builder',
    category: 'business',
    status: 'live',
    kind: 'instant',
    tagline:
      'Build a form, get one HTML file — the visitor\u2019s browser saves their answers as JSON or hands them to their mail app, because a form with no server behind it should say so.',
    description:
      'Form Builder builds a real form and exports it as one standalone HTML file, and its honesty is printed in the artifact itself: there is no server here, so the exported submit never sends answers anywhere by itself — the visitor\u2019s browser saves them as a JSON file, or, when you set a reply email and pick the mailto channel, hands them to the visitor\u2019s own mail client addressed to you. The builder carries eight field types — text, long text, email, number, date, single choice, multi-select and radio — each with a label, a required switch, a placeholder where it makes sense, and an options editor for the choice types (a choice with fewer than two options is refused with the reason named); fields reorder, delete, and cap at thirty, named. The preview runs the same validation the exported file runs — required fields flagged under the field with a message, a valid submit showing the answers as the JSON the visitor would get — because a preview that lies about validation is worse than none. The export escapes every user string into the HTML (a form title containing script tags must not break the file), ships inline styles only with no external requests, works opened straight from disk, and its small print names the submit channel it uses and the no-server rule. Schema JSON export and import move the definition between browsers with the same refuse-by-name validation, a sample RSVP form fills every panel, and the definition persists under kontivo-formbuilder-v1 — no account, no sync.',
    icon: 'clipboard-list',
    intents: [
      'form builder free no signup',
      'create html form',
      'make a form without server',
      'rsvp form maker',
      'order form template',
      'feedback form html',
      'static site form',
    ],
    features: [
      'Eight field types with labels, required switches, placeholders and option editors — a choice with fewer than two options refused with the reason, thirty-field cap named',
      'A preview that runs the same validation as the export: required flags under the field, a valid submit showing the JSON the visitor would get',
      'The export is one standalone HTML form: inline styles, no external requests, every user string escaped, works opened from disk',
      'The submit channel is the honest part, printed in the artifact: answers download as JSON in the visitor\u2019s browser, or a mailto hands them to their mail app when you set an address and pick that channel',
      'Schema JSON export and import with shape validation that refuses by name; a sample RSVP form fills the builder',
      'The definition persists under kontivo-formbuilder-v1 in this browser only — Delete everything clears it',
    ],
    howItWorks: [
      'Name the form, add the fields and their options, mark what is required — the preview renders as you build',
      'Submit the preview to see the validation and the answers JSON exactly as a visitor would',
      'Download the .html and drop it on any static host; the file is the form, and its small print tells the visitor where their answers go',
    ],
    deviceNote:
      'Runs entirely on this device: the builder, the preview and the export are all built in this tab, and the exported form makes no requests — its submit saves a JSON file or opens a mailto, both on the visitor\u2019s own machine. The definition persists in localStorage under kontivo-formbuilder-v1 — no account, no sync; Clear everything removes it.',
  },
]

// The Q18 SEO layer, same fragment discipline as Q8 and Q11 through Q17 and
// the same honesty rule: every sentence here mirrors behavior the page
// actually ships.
export const Q18_SEO_TITLES: Record<string, string> = {
  'bio-page': 'Bio Page Builder — a link-in-bio page you own as a file',
  'project-planner': 'Project Planner — a Gantt timeline that draws itself',
  'collage': 'Collage Studio — photo grids rendered on a canvas',
  'event-planner': 'Event Planner — countdown, RSVPs, budget and agenda',
  'form-builder': 'Form Builder — build a form, export one HTML file',
}

export const Q18_SEO_DESCRIPTIONS: Record<string, string> = {
  'bio-page':
    'Avatar, bio and your links exported as one standalone HTML file — phone-frame preview, themes, no account. Drop it on any static host; the file is the site. Built in this tab.',
  'project-planner':
    'Tasks with dates and progress on a self-positioning Gantt timeline — day, week or month cells by span, a today line, CSV and JSON in and out. Built in this tab.',
  'collage':
    'Drop up to twelve photos, pick a layout and render a clean collage to PNG or JPG — cover-cropped cells, real rounded corners, nothing uploads. Built in this tab.',
  'event-planner':
    'Countdown, guest RSVPs, budget with paid and owed, a run-of-show agenda and a checklist — the whole event on one page, saved in this browser. Nothing uploads.',
  'form-builder':
    'Build a form and export one standalone HTML file — answers save as JSON in the visitor\u2019s browser or hand off to their mail app. No server, and it says so.',
}
