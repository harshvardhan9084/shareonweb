import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch P — study-planner, mini-crm, quotation,
// appointment-scheduler, expense-tracker. Depth pattern: what it is, how it
// works in this tab, step-by-step, choosing settings, when it beats the
// alternatives, honest limits, where your content goes, details worth
// knowing. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_P: Record<string, AppArticle> = {
  // ------------------------------------------------------------ study-planner
  'study-planner': {
    lede: [
      'Study Planner turns a syllabus and an exam date into a day-by-day checklist. You name the topics, say how heavy each one is (a weight from 1 to 5) and how ready you already feel (a confidence percentage), set the hours you can honestly give per day, and pick the exam date — the planner lays out every day between today and then. Weak-and-heavy topics come first and get the longest blocks; every topic gets a second, lighter pass a few days later; when the window allows it, the last day is a buffer for light revision and early sleep. Tick sessions off as you finish them and the progress bar, the percentage and one small ring per subject keep the score.',
      'None of that is stored on a server: the scheduling is arithmetic that runs in this tab the moment you press Build the plan, and the plan, its topics and every tick persist in this browser under the storage key sow-study-planner-v1. The scheduler is deterministic — the same topics, date and hours always produce the same plan — which is why your ticks still line up with the day list on the next visit. When the syllabus moves, a topic is added or the exam is postponed, regenerate and the same arithmetic lays the remaining days out again. There is nothing to sign up for, nothing to install and nothing to sync; the tool and your data live in the same place.',
    ],
    sections: [
      {
        heading: 'What Study Planner is for',
        paragraphs: [
          'The job this page takes on is the one that eats exam season: deciding what to study today. A syllabus is a list of topics of unequal size and unequal personal dread, and the honest plan puts the big, dreaded ones early and revisits everything later. This tool encodes that directly: a topic is a name, a weight (how much material it carries) and a confidence (how ready you already feel), and the planner turns those two numbers into an ordering without asking you to think about it again.',
          'That fits one exam with a fixed date, topics you can name in a word or three — Thermodynamics, Optics, Modern physics — and an hours-per-day figure you will actually keep to. It is the shape of most board, entrance and semester exams. What it is not: a calendar (it sends no notifications and owns no timetable), a course manager (a topic has no subtopics or materials attached), or a flashcard app (those schedule card reviews; this schedules study sessions). If the need is reminders on a phone, that is your calendar\u2019s job after you copy the day list across.',
        ],
      },
      {
        heading: 'How it works: the plan is computed, not stored',
        paragraphs: [
          'Everything happens in the tab. Press Build the plan and the scheduler first counts the days between today — read from your device\u2019s clock — and the exam date; fewer than one day and it refuses to build, five or more and it reserves the final day as a buffer. Each topic gets a priority score of weight × (100 − confidence), so Thermodynamics at weight 5 and 30% confidence outscores Modern physics at weight 2 and 75%. First-pass blocks are sized in proportion to those scores and laid across the first 70% of the study window; revision passes, 40% the size of their first pass, land at least three days later and never past the last study day.',
          'Days fill to your hours with a quarter\u2019s tolerance — a day may run to hours × 1.25 before a session spills forward to the next day rather than vanishing — and within a day the revise passes sit after the first passes. The whole function is deterministic: the same inputs always produce the same plan, which is why your ticks (stored as session positions) still line up with the day list when you come back. Nothing about the schedule is fetched, generated or stored anywhere but this browser.',
        ],
      },
      {
        heading: 'Step by step: topics to a day list',
        paragraphs: [
          'Type a topic into \u201CTopic / subject\u201D, set \u201CWeight (1-5)\u201D and \u201CConfidence %\u201D, and press Add — Enter works too. Each topic appears as a chip with a progress ring, its weight and confidence (w3 · 40%), and a remove button. Below, set \u201CExam date\u201D — past dates are refused with \u201CThe exam date has passed — pick a new one.\u201D — and \u201CHours per day\u201D, then press Build the plan. After the first build the button reads Regenerate plan, with a Clear beside it that returns everything to the planning state.',
          'The plan renders as one card per day: the date, the sessions with their hours (3.5h), a small revise badge on second passes, and the countdown (N days left) beside the buttons. An empty, non-buffer day says \u201CRest day — or pull something forward.\u201D; the buffer day is dashed and labelled \u201Cbuffer day: light revision, early sleep\u201D; the final card closes with \u201CExam day — you have done what you could. Sleep well.\u201D Click a session to tick it and the bar, the percentage and the per-subject rings all move; click again to untick. Above the plan, one overall line reads X of Y sessions done.',
        ],
      },
      {
        heading: 'Choosing the settings that shape the plan',
        paragraphs: [
          'Weight and confidence are the two levers, and the score multiplies them: weight × (100 − confidence). A big topic you barely know (5 × 70 = 350) dominates the early days; a small topic you know cold (1 × 10 = 10) gets a short block and one light revision. Values are clamped — weight into 1–5, confidence into 0–100 — so an out-of-range entry cannot tilt the math.',
          'Hours per day sizes every block: the planner fits the schedule to what you typed (invalid or zero input falls back to 2 hours; the sample plan uses 3). Be honest here — the plan is only as followable as the number underneath it. The exam date drives everything: the grid is always derived from the device clock to that date, so a plan built a week ago still counts the days that remain. If the date box is empty when you build, the plan falls back to a date two weeks out.',
          'One rule worth knowing before you improvise: adding or removing a topic clears the current plan and all its ticks, because ticks point at sessions the old plan created. Make the syllabus changes, then press Regenerate plan — the blank progress bar is the cost of a plan that matches the new topic list.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A spreadsheet can hold a timetable, but the scoring, sizing, spacing and spilling are formulas you would have to invent and maintain; here they are built in, and the plan re-derives from today\u2019s date every time you open the page, so it never goes stale the way a hand-made grid does. A calendar app schedules appointments, not workload — it cannot decide that Thermodynamics deserves 4.5 hours on Tuesday and a 1.8-hour revise pass nine days later. Flashcard tools schedule reviews of cards; this schedules sessions of topics, which is the layer above them.',
          'The jobs this page is shaped for:',
        ],
        list: [
          'Plan a revision timetable for one exam with a fixed date',
          'Front-load the topics you dread without doing the arithmetic by hand',
          'Keep a checklist that survives closing the tab, on a machine where nothing can be installed',
          'Re-plan in one click when the exam moves or a topic gets dropped',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The tool needs at least one full day before the exam: an empty date shows \u201CPick an exam date to start the countdown.\u201D, a past date shows \u201CThe exam date has passed — pick a new one.\u201D, and with either showing, Build the plan stays disabled. Very short windows are served honestly: under five days there is no buffer day, and a two-day plan is simply two packed days.',
          'Regenerate clears every tick — that is structural, not a bug: ticks are positions in the plan, and a new plan has new positions. Editing hours per day changes nothing until you press the button; the day list does not live-update from the inputs. If a day looks over-full, it can legally run to 125% of your hours before sessions spill forward — lower the hours or regenerate if that bothers you.',
          'Storage is the other failure mode: if the browser blocks or fills localStorage, the tab still works — the plan builds and ticks — but nothing survives a reload, and private windows often behave this way. Topic names are capped at 60 characters, so a whole chapter title will not fit; keep it to the name you actually call the topic.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The plan, its topics and every tick live in this browser\u2019s localStorage — no account, no server. Concretely, the key sow-study-planner-v1 holds the topic list (names, weights, confidences), the exam date, hours per day, the flat list of planned sessions and the indices of the ones you ticked. The scheduler itself is arithmetic in the page: nothing about your syllabus, your exam date or your confidence in Thermodynamics is ever transmitted.',
          'Open the tool in two tabs and they stay in step through the browser\u2019s storage events — tick a session in one and the other catches up. Clearing site data erases the plan completely, and this page has no export or print button: if you want a paper copy, screenshot the day list or copy it out by hand. What the page knows, this device knows.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The planning math, precisely: priority = weight × (100 − confidence); first passes fill the first 70% of study days; revisions are 40% of their first pass, at least three days behind, clamped to the last study day; a buffer day exists on plans of five days or more; blocks bottom out at half an hour and are rounded to a tenth of an hour; a day may hold up to 125% of your hours before spilling. Dates are handled in your device\u2019s own timezone with calendar-day arithmetic, so the day boundaries are the ones your clock shows, not UTC\u2019s.',
          'First visit shows a sample plan — Thermodynamics, Optics, Electrostatics and Modern physics, three hours a day, exam date 21 days out — so the shape is visible before you type anything. Overwrite it freely; it exists to be deleted. The per-subject rings only count sessions the current plan assigns, so they sit empty until the first build. And the plan is honest about the end: the last card\u2019s line is the page wishing you sleep, not scheduling one more session.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- mini-crm
  'mini-crm': {
    lede: [
      'Mini CRM is a freelancer-sized sales pipeline on one page: deals as cards across five stages — Lead, Contacted, Proposal, Won and Lost — each with a client, a contact, a value and a note saying what actually happened. The board answers the two questions that matter up top: open pipeline, the value of everything not yet won or lost, and Won, the value of everything that paid or signed — both recomputed live from the deal values as the cards move. A search box finds a deal by name, company, contact or note the moment the list stops fitting on one screen, and per-stage counts sit over every column.',
      'There is no account behind it and no server in front of it: the pipeline lives in this browser\u2019s localStorage under sow-mini-crm-v1, capped at the freshest 500 deals, and a CSV export is both the backup and the exit. A deal needs only a name to exist; the rest of the fields earn their place as the work happens. Cards move stages by drag or by a dropdown, deletions carry a six-second Undo, and when the list outgrows one person\u2019s browser — or one person\u2019s memory — the CSV opens in any spreadsheet with every field intact.',
    ],
    sections: [
      {
        heading: 'What Mini CRM is for',
        paragraphs: [
          'The stage between clients living in your head and clients living in a CRM subscription. Ten or fifty open conversations do not need automation, email tracking or per-seat pricing; they need somewhere to sit with a stage, a number and a sentence of context. The five stages carry plain definitions in their headers: Lead — came in, not yet talked; Contacted — first conversation happened; Proposal — quote or proposal is out; Won — paid or signed; Lost — closed without a deal. Reading the board across is reading the state of the month.',
          'It fits one person tracking their own deals: a freelance designer, a tutor filling batches, a studio taking commissions. Client names, phone numbers and deal values are exactly the data that should not be pasted into an account-gated web form, and here they never leave the device. What it is not: a team tool (no shared view, no assignments), an email tracker, or a source of reminders — the note field is your memory, not a task manager.',
        ],
      },
      {
        heading: 'How it works: the browser is the database',
        paragraphs: [
          'A deal is a small record — name, company, contact, value, stage, note, created and updated timestamps — stored in this browser and rewritten on every change; a second tab of the same page follows along through the browser\u2019s storage events, so a deal added in another window appears without a refresh. The totals recompute on every write: open pipeline sums the values of everything not in Won or Lost, Won sums the Won column.',
          'Values are parsed leniently: commas are stripped before the math (45,000 reads as 45000), and a value that does not parse as a positive number simply contributes zero to the totals. On load, storage is validated row by row — a record missing a usable name or carrying a stage outside the five is dropped outright, so nothing can render into no column or poison the sums. Within a column, and in search results, the newest-touched deals sort first, on the updated timestamp every move stamps.',
        ],
      },
      {
        heading: 'Step by step: add, move, export',
        paragraphs: [
          'Press Add deal and the editor opens: \u201CDeal name *\u201D (required — the button stays disabled without it), \u201CClient / company\u201D, \u201CContact\u201D (email or phone), \u201CDeal value\u201D, a Stage select and \u201CNote\u201D (\u201CWhat happened, what is next\u201D). Add to pipeline puts the card at the top of its stage; clicking any card reopens the same editor as Edit deal, with Save changes.',
          'Moving work forward is one action: drag a card onto another stage column (desktop mouse or trackpad) or use the stage dropdown on the card itself — the keyboard- and touch-friendly path. Both do the same write; totals, counts and the CSV agree either way. The search box filters live across names, companies, contacts and notes. The bin on a card deletes it, with a six-second Undo toast before the removal is final. Clear all asks \u201CErase every deal?\u201D and waits for Erase or Keep. The CSV button downloads mini-crm.csv immediately — no dialog, no upload.',
        ],
      },
      {
        heading: 'Choosing the settings — there are barely any',
        paragraphs: [
          'There is no preference panel to tune; the choices are the fields themselves. Type the value as a plain number (45000) — the board displays it grouped (45,000) and sums it correctly. Pick the stage that matches the definitions, not your optimism: the pipeline total is only honest if lost deals actually go to Lost. The note is the tool\u2019s working memory — \u201CSent quote on Monday; she wants it before the trade show.\u201D beats a paragraph of prose you will never re-read.',
          'Contact is free text — an email, a phone number, a WhatsApp handle; nothing here validates it or messages it. A name alone is a legitimate deal. The sample board ships with three example deals — a website redesign for Sharma Textiles, a logo job for Cafe Araku, a retainer for FitFirst Gym — precisely so the shape is visible with nothing typed, and the page invites you to delete or overwrite them.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A spreadsheet stores the same six columns, but not the board: no drag between stages, no live per-stage counts, no pipeline and won totals recomputed on every change, no undo toast on a delete. Notion or Airtable win when you want attachments, several pipelines, relations between tables or collaborators — if the pipeline is a team object, use them. Full CRMs (HubSpot, Zoho and their kind) add email logging, client portals and automation, and ask for accounts, onboarding and per-seat fees; that is a later stage of business, not a better version of this one.',
          'The jobs this page is shaped for:',
        ],
        list: [
          'One person, dozens of deals, zero accounts',
          'Client contacts and values that must stay on the device',
          'A pipeline you can edit offline, on a phone or a locked-down work laptop',
          'A clean CSV exit the day a spreadsheet or a bigger tool takes over',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Two caps and one cliff, stated plainly. The cap: writes keep the freshest 500 deals — new deals are prepended, so when a 501st is added the oldest falls off the stored list. The cliff: clearing site data clears the board; the browser is the database, and the CSV is the backup, which is why the page repeats that line under the board itself.',
          'A value that is not a number does not contribute to the totals, and the card hides a value that parses to zero — the name and note still carry the deal. A stored record that arrives damaged is skipped on load, not crashed on. Deleted deals come back only within the six-second Undo window. Dragging works with a mouse or trackpad on desktop; on touch or keyboard, the per-card dropdown is the way to move stages — the page says so rather than leaving drag as the only path. If two tabs edit the same deal at once, the last save wins; there is no merge.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every deal, note and value stays in this browser\u2019s localStorage on this device — nothing is uploaded, synced or backed up anywhere. The export is generated locally too: mini-crm.csv is assembled in the tab as one CSV with the header Deal, Company, Contact, Value, Stage, Note, Updated, every field quoted (so a value like 45,000 cannot shift the columns), updated times as ISO timestamps, and a UTF-8 BOM at the front so Excel renders non-ASCII names without mojibake.',
          'The three sample deals exist only in a fresh browser\u2019s first load and are yours to delete. Clear the site\u2019s storage and the board is empty again — export first if the list matters. Nothing about your clients is transmitted at any point, which is the quiet reason this shape of tool exists at all.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The CSV\u2019s Updated column is the deal\u2019s last-write time in ISO form, which makes a month\u2019s activity sortable after export. Values keep whatever precision you type; totals display with Indian-style grouping and no currency symbol, because the tool does not assume rupees, dollars or anything else — the number means whatever your market means. Stage names are fixed and validated: anything outside the five is dropped on load.',
          'The board\u2019s column headers carry the stage definitions as tooltips (Lead — came in, not yet talked, and so on), so the definitions stay one hover away. The undo toast is the only safety net on a single delete; the two-step confirm on Clear all is the only guard on the erase; the CSV is the only backup of anything. And the sample deals double as documentation: their short, concrete notes are the register of deal-keeping this page is built around.',
        ],
      },
    ],
  },

  // --------------------------------------------------------------- quotation
  quotation: {
    lede: [
      'Quotation Generator builds the first document a freelancer sends: line items with quantities and prices, a discount applied before tax (the order every accountant expects), GST or VAT at your rate — 0 removes it — and the grand total spelled out in words, Indian numbering for rupees and international for every other currency. The sheet beside the editor is the actual document: it re-renders as you type, shows the math step by step in a panel titled The math, shown, and is print-ready without margin wrestling. Quote number, dates, currency and tax label sit in one block; line items stack underneath.',
      'Printing calls your browser\u2019s own dialog, where Save as PDF sits alongside the printers; a plain-text download exists for pasting into chat or email. Quotes save to a list in this browser — under sow-quotes-v1, the freshest 30 kept — with client, number and total visible, and any saved quote reloads the entire editor with one click, ready to become the next client\u2019s quote. Every calculation happens in this tab: nothing about your pricing, your client or your terms ever reaches a server, which you can verify in the browser\u2019s network tab while you work.',
    ],
    sections: [
      {
        heading: 'What Quotation Generator is for',
        paragraphs: [
          'The quote that goes out before the invoice: here is the work, here is the price, confirm and it starts. The tool exists to make that document correct and quick — correct because the math is computed rather than hand-typed (the classic quote errors are a discount applied after tax, or a total in words that disagrees with the total in digits), and quick because the defaults are a working template: quote number QT-001, today\u2019s date, validity fifteen days out, a polite note and a 50%-advance terms line, all editable.',
          'It fits itemized quotations and estimates for freelance and small-business work, in rupees or any of six other currencies. It is not an invoice with payment tracking, not a recurring-billing system and not an accountant\u2019s ledger — those jobs belong to the site\u2019s Invoice tool or to real accounting software. One document, one client, printable, done.',
        ],
      },
      {
        heading: 'How it works: the math runs on every keystroke',
        paragraphs: [
          'The math runs in the tab as you type. Subtotal is the sum of quantity × price per row, with blank or non-numeric fields counting as zero rather than breaking the sum. The discount comes off first — a percentage capped at 100, or a flat amount capped at the subtotal — and tax applies to the discounted base. The panel titled \u201CThe math, shown\u201D prints every step (Subtotal, Discount, Taxable base, tax, Grand total) so the sheet and the arithmetic cannot quietly disagree; if a percent above 100 had to be capped, the sheet prints a line saying so.',
          'The words under the total are generated locally from a number-words table: the Indian system (thousand, lakh, crore, arab, kharab) for rupees, the international one (million through quadrillion) otherwise. A total beyond the table returns words unavailable above the ceiling, with the numeric figure declared authoritative — a quote must never understate its own total in words, so out of range is announced, not faked. Saving a quote serializes the entire editor state into localStorage, which is why loading one restores everything.',
        ],
      },
      {
        heading: 'Step by step: from fields to a printable sheet',
        paragraphs: [
          'Fill \u201CFrom (your business)\u201D and \u201CQuote for (client)\u201D — multiline text blocks; the client block\u2019s first line becomes the saved quote\u2019s client name. In Quote details, set Quote number, Date, Valid until, Currency (₹ Rupee, $ Dollar, € Euro, £ Pound, ¥ Yen, A$, C$) and the Tax label (GST, VAT, Tax or your own word). Under Line items, Add item gives each row a description, Qty and Price; the remove button stays disabled while a single row remains.',
          'Discount takes a number and a % or flat toggle; the tax field reads \u201CGST % (0 to remove)\u201D, using whatever label you set. Note to client and Terms carry editable defaults. The sheet on the right is the proof: items, totals, the amount in words, your note and your terms. Save quote keeps it in the collapsible Saved quotes (N) list; Print quote opens the browser dialog, Save as PDF included; Download .txt writes a plain-text copy named after the quote number and client.',
        ],
      },
      {
        heading: 'Choosing the settings that change the document',
        paragraphs: [
          'Currency does more than swap the symbol: rupees switch the amount-in-words to the Indian system and spell the remainder as paise; other currencies spell decimals digit-wise, zero-padded — $12.05 reads \u201Cpoint zero five\u201D, never \u201Cpoint five\u201D, which would read as a tenfold misstatement. Tax is one rate for the whole quote: 18 for GST, 0 to remove the row entirely, and the label is your own text, so a VAT quote prints VAT at 20% without any code change.',
          'Discount: percent for the usual round numbers, flat for ₹5,000 off — the sheet labels which was used. Valid until is a plain date field defaulting fifteen days ahead; quotes with real expiry discipline set it deliberately. The note and terms templates — \u201CThank you for the opportunity. Looking forward to working together.\u201D and \u201C50% advance on confirmation, balance on delivery.\u201D — are starting points; the terms line is where advance percentage and validity expectations belong.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Word or Docs templates make you hand-compute the totals, which is where wrong quotes come from; here the sheet is the computation, and the total in words can never drift from the total in digits. Upload-based quote makers ask you to send your client\u2019s name, your pricing and your terms to a stranger\u2019s server before you can download a file; this page composes, calculates and prints in the tab. Invoicing suites add payment links, recurring billing and client portals — valuable, and not needed for a document whose job is to be read and accepted.',
          'The jobs this page is shaped for:',
        ],
        list: [
          'A same-afternoon quote for freelance or studio work',
          'GST or VAT quotes at the rate and label you actually register under',
          'A reusable format: save one quote, load it, swap the client and the items',
          'A plain-text version to paste into WhatsApp or email before the PDF exists',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'One tax rate per quote: there are no per-item tax classes, no HSN column, no CGST/SGST split — if your registration needs line-level tax, this sheet cannot represent it honestly. Percentages are capped: a discount above 100% and a tax above 100% both compute at 100, and the sheet prints \u201CPercent values above 100 were capped at 100% in the totals above.\u201D rather than silently showing a label that disagrees with the math.',
          'The words table has ceilings — ₹9,99,99,99,99,999 on the Indian side, 9,007,199,254,740,991 on the international one — and past them the sheet says words unavailable while the numeric total stays authoritative. Blank quantity or price fields count as zero, so a forgotten price shows as 0.00 rather than breaking the sheet. Saved quotes keep the freshest 30; a corrupt saved entry is skipped on load instead of crashing the editor. Printing outputs the sheet only — the print stylesheet hides the editor, the math panel and everything else on the page.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The quote is composed, calculated and printed entirely in this tab; the saved-quotes list lives in this browser\u2019s localStorage under sow-quotes-v1. Per saved quote that is the number, the client name, the total, the save date and the full serialized editor — business block, client block, items, rates, discount, tax, terms. Nothing is uploaded anywhere; the client never sees a server.',
          'Print and Save as PDF are your browser\u2019s own machinery, and the .txt download is assembled locally as a file named after the quote number and client. Clearing site data erases the saved list — the .txt files and the printed PDFs are the durable copies. As with every tool on this site, the network tab will show nothing but the page itself while you work: quote content stays put.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The arithmetic order is fixed and deliberate: discount, then tax on the discounted base. The words engine rounds honestly — 12.999 carries into a whole unit so \u201Chundred paise\u201D can never print, a total below one unit prints cleanly, and every line ends with \u201Conly\u201D. Rupee decimals print as \u201Cand X paise\u201D; other currencies print as digit-wise strings, zero-padded, so the spoken amount matches the figure.',
          'The sheet is forgiving about empty fields: a missing number, date or name prints an em dash rather than a gap, so a half-finished draft still reads as a document while you work. The print stylesheet sets a 14 mm page margin and stretches the sheet to full width. And the saved-quote list is deliberately shallow — thirty entries, freshest kept — because its job is format reuse (load QT-004, swap the client), not archival; the archive is your PDFs and your .txt files.',
        ],
      },
    ],
  },

  // --------------------------------------------------- appointment-scheduler
  'appointment-scheduler': {
    lede: [
      'Appointment Scheduler is the booking flow without a booking server: name your services with durations — a 30-minute consultation call, a 60-minute client meeting — set the hours you work, and any date becomes a grid of free slots with the taken ones greyed out and struck through. Book a slot with an optional client name and place, and the tool produces what the client actually needs: a Google Calendar link, an .ics file their calendar app imports, and a copy-ready confirmation text for WhatsApp or email. A buffer setting keeps breathing room between bookings, and the agenda lists every booking in order.',
      'All of it — services, working hours, buffer, timezone choice, bookings — lives in this browser under sow-appt-v1, capped at the 300 most recent bookings; the links and calendar files are generated locally. Times are wall-clock times read in one timezone: your device\u2019s zone by default, or an explicitly picked zone with the daylight-saving arithmetic done per booking date. There is nothing to log into, no booking page for clients to find, and nothing about your clients transmitted anywhere — the invite you send is the data that travels, and you are the one sending it.',
    ],
    sections: [
      {
        heading: 'What Appointment Scheduler is for',
        paragraphs: [
          'The freelancer who books clients in conversation: \u201CThursday 3pm works?\u201D Instead of holding the week in your head, open the date, see the free slots for the service the client wants, and send the invite that puts the event on both calendars. The tool does the arithmetic — which slots exist, which are taken, how long things run — and the paperwork — the calendar link, the .ics, the confirmation sentence — so the exchange stays a two-line chat.',
          'It fits consultations, client meetings, studio sessions, tutor slots: any practice where you name your services, work predictable hours and book by talking to people. What it is not: a Calendly-style booking page (clients cannot help themselves here — you book on their behalf), a calendar (it does not display or read your existing events), or a reminder service (the client\u2019s calendar does the reminding once the invite is accepted).',
        ],
      },
      {
        heading: 'How it works: the slot grid is arithmetic',
        paragraphs: [
          'Three stored inputs make the grid: working hours (Work from and Work until, 10:00 and 18:00 by default), the selected service\u2019s minutes, and the buffer in minutes. Slots step service-plus-buffer minutes apart, and a slot only exists if the whole service fits before closing time — nothing overruns your day. A booking blocks more than its own slot: the padded range from start minus buffer to start plus duration plus buffer is untouchable, which is also what stops a 60-minute meeting from silently double-booking the 30-minute slot it overlaps.',
          'Bookings store plain wall times — a date, an HH:MM start, the service\u2019s minutes — in this browser, capped at the 300 most recent. Free and taken are computed from those bookings alone; no external calendar is queried, so a meeting you scheduled elsewhere will not block a slot here. Everything recomputes when the inputs change: change the buffer and the grid re-spaces; change the timezone and every existing booking is reinterpreted in it.',
        ],
      },
      {
        heading: 'Step by step: services, slots, invites',
        paragraphs: [
          'Set up once: \u201CYour services\u201D lists chips like Consultation call · 30m; add one with \u201CNew service\u201D, \u201CMinutes\u201D and Add (minutes clamp to 5–600). Then \u201CWork from\u201D, \u201CWork until\u201D, \u201CBuffer (min)\u201D and the Timezone select — \u201CAuto (your device: Asia/Kolkata)\u201D or an explicit zone from UTC through Asia/Singapore.',
          'To book: pick a Date (past dates are locked out of the input), optionally type \u201CClient name (optional)\u201D and \u201CPlace / link (optional)\u201D, click a free slot — it highlights — and press Book 14:00, the button naming the slot you chose. A line under the grid reports how many slots are already booked that date. The booking lands in Agenda (N), sorted chronologically, each row carrying four actions: Google Cal (opens Google\u2019s own event page, prefilled), .ics (downloads a calendar file), Invite text (copies the confirmation, flipping to Copied), and the bin, with a six-second Undo. All as .ics exports the whole agenda as one calendar file.',
        ],
      },
      {
        heading: 'Choosing the settings that shape the grid',
        paragraphs: [
          'Service durations shape the grid: a 30-minute call slots every 30 minutes, a 60-minute meeting every 60 — add both and switch per client. The buffer is breathing room kept free between bookings: at 15 minutes, 30-minute slots sit 45 minutes apart, and every booking reserves the gaps around itself, so back-to-back becomes possible only when you set the buffer to zero.',
          'Working hours bound the day, and the last slot must finish by Work until. The Timezone select is the subtle one: Auto reads every wall time in your device\u2019s zone and exports floating-time .ics files — the importing device\u2019s zone decides, which is what you want when you and your clients share a zone. An explicit zone labels slots with its short name (IST), converts each .ics event to UTC using that zone\u2019s offset on the event\u2019s own date (so a booking that spans a daylight-saving switch is still placed correctly), adds ctz to Google Calendar links so Google reads the times in that zone, and names the zone in the invite text. Bookings keep wall times, so switching zones reinterprets them all.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Calendly and its kin give clients a self-serve page, availability synced from your real calendar, automatic reminders and payment-gated bookings; they also need an account and, for the useful parts, a subscription. If clients must book you while you sleep, that is the better tool and this page is not it — here the booking happens because you press Book. What this page does is the arithmetic and paperwork around a booking made in conversation, with zero setup and zero data leaving the device.',
          'The jobs this page is shaped for:',
        ],
        list: [
          'Booking clients over chat without a booking page or an account',
          'Sending invites Google Calendar, Outlook or any phone calendar accepts',
          'Keeping an agenda of bookings on one device, offline and private',
          'Spacing a day\u2019s sessions out with a buffer between them',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'No self-serve booking: clients cannot see your slots or claim one; you book for them and send the invite. No two-way calendar sync: the tool knows only bookings made here, so events from your Google or Outlook calendar will not block slots — keep one source of truth or check both. No reminders from the tool itself: the confirmation text says so, and the accepted invite is what reminds the client.',
          'Small failures have explicit messages: a date where no slot fits says \u201CNo slots fit in those hours — check the open/close times and the service length.\u201D; a failed copy offers a toast suggesting you select and copy manually. Deleting a service leaves its existing bookings in the agenda (they keep their recorded minutes); both service and booking deletes carry the six-second Undo. The stored booking log caps at 300 entries, newest kept. And because bookings store wall times, changing the timezone reinterprets every existing booking — that is the documented behaviour, not a bug.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Services, working hours, buffer, the timezone choice and every booking live in this browser\u2019s localStorage under sow-appt-v1; slots, agenda and exports are computed in the tab. The .ics files and Google Calendar links are assembled locally, with no booking server in between and no client data sent anywhere.',
          'The one outbound hop is the client\u2019s own: Google Cal opens calendar.google.com with the event details in the URL — that is Google, on your client\u2019s side, receiving what you were about to send them anyway. Invite text stays on your clipboard until you paste it. Clearing site data erases services and bookings alike; the .ics exports — one per booking, or All as .ics — are the durable copies worth keeping in a folder.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The .ics files are VCALENDAR 2.0 with a stable per-booking UID, and the description line reads Booked with {client} via ShareOnWeb. In Auto mode the timestamps are floating local times — no zone suffix — so a client\u2019s phone in the same zone imports the event exactly as spoken; with an explicit zone they are UTC stamps converted per event date. The invite text confirms service, date, time range and zone — \u201CConfirming our consultation call on Thu 12 Jun 2025, 14:00–14:30 (Asia/Kolkata time)\u201D — and ends with \u201CA calendar invite is attached — accept it and your calendar will do the reminding.\u201D',
          'Defaults are real: two services (30 and 60 minutes), 10:00–18:00, zero buffer. The buffer caps at 120 minutes and service durations at 600; changing the date clears a half-made slot choice. The agenda\u2019s sort is plain chronological by date and start time, and the paragraph at the bottom of the page spells out exactly what the timezone select changes — the fine print is on the page, where it should be.',
        ],
      },
    ],
  },

  // --------------------------------------------------------- expense-tracker
  'expense-tracker': {
    lede: [
      'Expense Tracker treats your browser as the ledger. Logging a spend takes seconds: amount, category, date, an optional note — and the month builds itself, with the total, a colored bar per category, the top spend called out, and a monthly budget drawn as a progress line that turns red the moment you cross it. Months sit behind arrow buttons, so last month\u2019s answer to where did it all go is two clicks away, and a panel named Where it went splits the month by its twelve fixed categories with a colored bar for each.',
      'The ledger, the budget and a settle-up panel for shared costs live in this browser\u2019s localStorage under sow-expense-tracker-v1 — no account, no sync, no server. CSV export moves everything into any spreadsheet when you want heavier analysis or a real backup. The settle-up handles the flat-share arithmetic: add up to twelve members, tag who paid on the expenses they fronted, and the tool shows each person\u2019s net balance plus a short list of transfers that zeroes the books — equal split only, stated plainly where the panel lives.',
    ],
    sections: [
      {
        heading: 'What Expense Tracker is for',
        paragraphs: [
          'The daily ledger: lunch, the auto fare, broadband, movie night — logged as they happen rather than reconstructed at month-end from a bank statement that never knows about cash. Twelve fixed categories carry their own colors: Food, Transport, Bills, Shopping, Health, Education, Fun, Home, Gifts, Travel, Fees & charges and Other. The optional note answers the question the category cannot (\u201CLunch + chai\u201D; \u201CAuto to the office\u201D), and the month view answers the one the rows cannot: where the money actually went.',
          'A second panel handles the shared-cost problem — flatmates, trip groups, couples keeping it simple: add the people, tag who paid on the expenses they fronted, and the tool says who owes whom. It is not bank-synced (nothing connects to an account), not multi-currency (amounts are plain numbers in whatever unit you type) and not a rules-based budgeting system — one number per month, defended by a progress line.',
        ],
      },
      {
        heading: 'How it works: the ledger is localStorage',
        paragraphs: [
          'Each expense is a small record — date, amount, category, note and an optional payer — written to localStorage on every add or delete; totals, category percentages and the budget line recompute from the visible month on every change. Months filter by the date\u2019s own prefix (yyyy-mm) and sort newest first. Loading validates the stored rows: anything without a real date or a positive amount is dropped rather than allowed to poison a total, and amounts keep two decimals.',
          'A second tab of the same page follows every write through the browser\u2019s storage events, so the ledger open in another window stays current. The settle-up runs over the whole ledger, not the visible month, and only over expenses that carry a payer tag — everything else is personal and stays outside the shared math. Nothing is computed anywhere but this device; the phrase the page uses is \u201Clocal only — nothing syncs\u201D.',
        ],
      },
      {
        heading: 'Step by step: log, review, settle',
        paragraphs: [
          'The add form sits at the top: Amount, Category, Date (defaulting to today) and Add — Enter in the amount or note field logs it too, and nothing is added until the amount is a positive number. The note field is optional and capped at 120 characters. Below, arrows step between months beside \u201CSpent this month: 2,187\u201D; Set budget opens a small panel that takes a plain number — a draft like 2,000 with a comma is refused with an inline hint — with Save and Remove.',
          'Where it went lists each category\u2019s sum and share with a colored bar, and names the top spend under the bars. The ledger rows show the note (or the category when there is none), the category and day, the amount, and a bin with a six-second Undo toast. CSV downloads expenses.csv — the whole ledger, every month, sorted by date. Clear all asks \u201CErase every expense in the ledger?\u201D before acting, and leaves the budget and members untouched.',
        ],
      },
      {
        heading: 'Choosing the settings: categories, budget, members',
        paragraphs: [
          'Categories are fixed — twelve, chosen at add time — and a wrong one is fixed by deleting and re-adding, which the Undo toast makes quick rather than punitive. The budget is one monthly number: the progress line reads the visible month\u2019s total against it, prints \u201C4,200 of 8,000 — 3,800 left\u201D (or over by 900), and turns red past 100% with \u201COver budget for June.\u201D spelled out. Remove clears it without touching the expenses.',
          'Settle-up members are the other setting: names trimmed to 24 characters, twelve maximum, deduplicated case-insensitively. Once a member exists, every ledger row gains a \u201CPaid by\u201D select — No payer (the default) keeps an expense personal; a name tags it shared. The split is equal across all members by design, and the page says so where the panel lives: unequal shares are not supported yet. Removing a member clears their payer tags, so the math cannot silently rot.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A spreadsheet can hold the same rows, but capture is slower (no Enter-to-log form, no category picker, no month arithmetic) and the month view is yours to build. Bank-linked budgeting apps import transactions automatically and categorize them — and ask for your bank credentials, a server account and trust in their storage; this page asks only for the number you type and keeps it on the device. Splitwise is the right tool for serious flat-shares: groups across phones, unequal shares, recurring expenses and exportable history — the settle-up here is deliberately smaller, equal-split only, one shared pot, one device.',
          'The jobs this page is shaped for:',
        ],
        list: [
          'A spend log you actually keep, because logging takes seconds',
          'A monthly budget with a line that warns before the crossing, not after',
          'Shared costs among up to twelve people, settled with minimal transfers',
          'A CSV exit to spreadsheets the moment the analysis gets serious',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The settle-up\u2019s rules are strict on purpose: every payer-tagged expense splits equally across all members (unequal shares: not supported), the numbers cover every month regardless of the tab you are viewing, and a member\u2019s removal clears their payer tags rather than leaving orphans. Zero or negative amounts are refused at add time, and the budget field rejects commas and other non-numeric drafts with an inline message instead of saving a zero.',
          'Deletes are final after the six-second Undo; the two-step \u201CErase every expense in the ledger?\u201D wipes expenses only — budget and members survive — but nothing comes back from it. If the browser blocks or fills localStorage, the tab works and nothing persists, which private windows often do. And the categories do not bend: twelve, fixed, with Other absorbing whatever does not fit. There is no import — a prior ledger from another app is re-entered or left behind.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The ledger, the budget and the member list live in this browser\u2019s localStorage under sow-expense-tracker-v1 — no account, no sync, no server. The CSV is generated locally too: expenses.csv opens with the header Date, Category, Amount, Note, one quoted row per expense for the whole ledger sorted by date ascending, and a UTF-8 BOM at the front so Excel renders non-ASCII notes cleanly.',
          'A fresh browser shows four sample expenses and an 8,000 budget so the month view has shape on first look — delete or overwrite them freely. Clearing site data erases the ledger; the CSV is the backup and the migration path, which is exactly how the page\u2019s privacy line puts it. No spend, note or payer name is ever transmitted.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The settle-up math, precisely: each member\u2019s net balance is what they paid minus an equal share of the payer-tagged total; the transfer suggestions come from greedy netting — the largest debt is matched against the largest credit, repeatedly — which always finishes in at most members − 1 transfers. Amounts keep two decimals (shares divide, so whole-number display would hide real cents), and sub-paisa float residue counts as settled rather than minting a ghost transfer.',
          'Display uses Indian-style grouping (1,499) with no currency symbol — amounts are plain numbers, so the tool means whatever currency you mean. The CSV sorts by date ascending so it appends cleanly in a spreadsheet; the in-app list sorts newest first so the thing you just logged is at the top. Notes cap at 120 characters, member names at 24, members at twelve. And the month arithmetic uses the date\u2019s own yyyy-mm prefix, so an expense dated in another month appears under that month\u2019s tab — the ledger never rewrites history.',
        ],
      },
    ],
  },
}
