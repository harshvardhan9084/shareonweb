import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch Q — inventory-manager, payment-reminder, proposal-builder,
// profit-loss-calculator, card-validator. Depth pattern follows the Q7 batch:
// what it is, how it works in this tab, step by step, choosing settings, when
// it beats the alternatives, honest limits, where your content goes, details
// worth knowing. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_Q: Record<string, AppArticle> = {
  // -------------------------------------------------------- inventory-manager
  'inventory-manager': {
    lede: [
      'The Inventory Manager is a shop-sized stock register that lives in this browser: each item carries a name, SKU, unit, cost per unit, quantity and a reorder level you choose. Stock in and stock out are one tap each, the quantity and the total value of what you hold update the moment you tap, and anything at or below its reorder level climbs to the top of the list — the things that need ordering are the things you see first. A three-card strip above the list sums it up at a glance: Items, Stock value, Low stock.',
      'There is no account, no subscription and no barcode hardware to buy. The register persists in this browser between visits, a search box finds items by name or SKU when the list grows, and one CSV export hands the whole sheet to a spreadsheet or an accountant, columns already labelled. Each row can carry a note — the supplier, the shelf, the ordering rule — so the register remembers the how, not just the how much. It is built for small shops, studios and home stockrooms that need the numbers to stay current, without paying per seat for the privilege.',
    ],
    sections: [
      {
        heading: 'What the Inventory Manager is for',
        paragraphs: [
          'A stock register answers three questions, and the strip across the top answers them at a glance: how many items are tracked (Items), what the holding is worth (Stock value), and how many lines need ordering (Low stock, highlighted amber the moment it is above zero). Every row below carries the detail behind those numbers: name, SKU, unit, cost per unit, quantity and the reorder level, plus an optional note for the supplier, the shelf or the ordering rule.',
          'The reorder level is where the judgment lives. It is not an alert service with opinions of its own — it is a floor you set per item, and the tool holds the register to it: any item whose quantity is at or below its level is marked low, pinned to the top of the list and badged with the level it crossed. A note like \u201Corder 200 when low\u201D sits on the row itself, so the reordering decision is made where the reordering happens.',
          'Plainly: this is not a warehouse system. There are no purchase orders, no supplier ledgers, no multiple locations, no staff accounts. It is the register layer — what you hold, what it cost you, what is running out — kept current enough that the shop can leave it open all day.',
        ],
      },
      {
        heading: 'How the register works inside the tab',
        paragraphs: [
          'The register is a small local store, persisted in this browser\u2019s localStorage. Every add, edit and tap rewrites the register and saves it in the same motion, and the summary strip is recomputed from the rows each time: stock value is the sum of quantity × cost per unit, and an item is low exactly when its quantity is at or below its reorder level. If the browser blocks storage, the tab still works — it just stops remembering between visits.',
          'The list sorts itself by urgency, not alphabet: low-stock rows first, then the most recently touched. The same rule runs through the search filter, so the top of a filtered list is still the urgent end. Editing is a form, not inline typing: tap the item\u2019s name and its details open in the same fields it was created with.',
          'Two pieces of machinery are worth knowing. Open the page in another tab of the same browser and an edit in one appears in the other — the register syncs across tabs through the browser\u2019s storage events. And the loader is defensive: a stored row whose shape has broken (a quantity that stopped being a number, say) is dropped rather than allowed to poison the totals, the low-stock list and the CSV.',
        ],
      },
      {
        heading: 'Step by step: building the register',
        paragraphs: [
          'Start with Add item. The form asks for Item name (the only required field), SKU / code, Unit — which defaults to pcs but takes kg, box or ream just as happily — Cost / unit, Reorder at (qty), which starts at 10, and an optional Note. Add item saves the row and clears the form; Enter does the same from the name field. New items start at quantity 0, which is the honest number until stock is actually counted.',
          'Movement is the daily loop. Above the list, a small control reads Each tap moves 1 units — set the step once and every row\u2019s two buttons obey it: the arrow-leaving button moves stock out, the arrow-arriving button moves stock in. A quantity never goes below zero; stock out on an empty row simply does nothing. Set the step to a carton size for a restocking session and back to 1 for counter sales.',
          'Tap an item\u2019s name to edit it: Save item applies, Delete item removes the row outright, Cancel backs out. The toolbar\u2019s search box matches name or SKU as you type. The CSV button downloads inventory.csv — every item, alphabetically, with columns Item, SKU, Quantity, Unit, Cost per unit, Reorder at, Status (LOW or OK) and Note.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Unit and cost set the meaning of every other number. Count in whatever the shop actually moves — pcs, kg, box, ream — and put the purchase cost per unit in Cost / unit, because the stock value is computed at cost: 120 notebooks at 42 each is what you have tied up in stock, not what they will sell for. A blank or non-numeric cost counts as zero in the value, which makes the figure a floor, never a fiction.',
          'The reorder level deserves arithmetic rather than vibes: roughly the units sold while a replacement order travels — daily use across the supplier\u2019s lead time, padded for the days it slips. The comparison is at-or-below, so a level of 30 flags the item the day it touches 30. The note field is the place for the rule that follows — the supplier\u2019s name, the shelf, the \u201Corder 200 when low\u201D — so the row carries its own instructions.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A spreadsheet holds the same data, but the register earns its keep on the daily loop: stock in and out are single taps instead of cell edits, the low-stock list surfaces itself instead of waiting for a formula, and nothing depends on someone\u2019s copy of the sheet being the current one. Cloud inventory suites are powerful at scale — and they charge per seat, demand accounts, and keep your stock list, costs and margins on someone else\u2019s servers. This page fits the shop that needs the numbers now:',
        ],
        list: [
          'Track stock through a day of sales without opening a spreadsheet',
          'See the low-stock list the moment the page opens, not after a formula quietly breaks',
          'Hand the accountant a clean CSV at month end, columns already labelled',
          'Keep purchase costs and reorder levels off other people\u2019s servers',
          'Run it on a shop tablet or a locked-down work machine, where nothing installs',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Quantities floor at zero: stock out cannot drive a row negative, so a miscounted delivery cannot be recorded as minus three and quietly distort the value. If a count is wrong, correct it with the movement buttons until the row says the truth — there is no direct quantity field, so every change is a stock movement and the row cannot be overtyped.',
          'Cost is free text: leave it blank or type something non-numeric and that item contributes zero to the stock value — the value is only as honest as the costs entered. The movement step is easy to forget at 10 after a restocking session, and every tap then moves ten units; a blank or nonsensical step falls back to 1. Search only filters — nothing is deleted by a search gone wrong.',
          'The register is per-browser and per-device: clearing site data erases it, and the CSV is the record you keep against that day. A first visit opens with sample items so the machinery is visible; delete them as the real register goes in. If storage is full or blocked, the tab works but stops persisting. Erase-everything is two-step, asking Erase every item in the register? before acting.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The register lives in this browser\u2019s localStorage — no account, no server, no upload. Every tap and edit is saved to this device and nowhere else; the cross-tab sync described above is this browser talking to itself. Nothing about your stock, costs or margins leaves the machine.',
          'The CSV export is the one thing that travels, and it travels to your disk: inventory.csv downloads locally, ready for a spreadsheet or an accountant. Restoring onto a fresh browser or device means entering the items again by hand — the export is a record and a hand-off, not a re-import.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Reorder points: the floor that matters is sell-through during replenishment — units sold per day times the supplier\u2019s lead time in days, padded for delays. The tool holds whatever line you give it; the arithmetic that sets the line stays with you, which is why the note field is the place to write it down.',
          'Valuation is at-cost with a single cost per item — the simple model most small shops actually run. Batch-by-batch landed costing, where freight and duties attach per lot, is spreadsheet work rather than register work, and pretending otherwise would make the value figure a lie.',
          'Amounts render with Indian digit grouping, matching the rest of the site\u2019s business tools. The defensive loader keeps a corrupted storage file from breaking the page: broken rows are dropped, the rest survive. And the erase-all is deliberately two-step, because one stray click should not be able to clear a shop\u2019s stock book.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- payment-reminder
  'payment-reminder': {
    lede: [
      'The Payment Reminder Generator keeps a list of unpaid invoices — client, invoice number, amount, due date — and writes the reminder for each one in three tones: a gentle nudge that assumes an oversight, a firm follow-up that names the delay, and a final notice that states what happens next. Days overdue are computed live from the due date, so every message carries the real number, not a remembered one. The list ages in color — grey when due, amber in the first overdue week, red past it — and a last sent chip remembers which tone already went out.',
      'Each reminder comes out two ways: an email with subject and body, or WhatsApp-ready text — copy either in one tap, or open your mail or WhatsApp app through a prefilled mailto / wa.me link with the message already in place. Nothing is sent through a server; your own apps do the sending, and the invoice list itself stays in this browser between visits. The messages are written, not generated by a model: three real templates whose wording you can read in full before anything leaves the tab.',
    ],
    sections: [
      {
        heading: 'What the Payment Reminder Generator is for',
        paragraphs: [
          'Every freelancer and small studio knows the email: the invoice has waited, the client is fine, and the message has to be polite, specific and impossible to misread — all at once. This page exists so that message takes thirty seconds instead of an hour. The escalation ladder is built in: gentle for the first nudge, firm for the follow-up, final notice for the invoice that has waited too long — each with its own subject line and body, each doing a different job.',
          'It is the writing layer, deliberately and only. There is no sending service here, no open tracking, no payment links, no invoice creation: the invoicing happens wherever it already happens, and this page handles the conversation that follows an unpaid one. The register of invoices exists so the reminders write themselves — client, number, amount and due date are typed once, and every tone is assembled from them.',
        ],
      },
      {
        heading: 'How the messages are written inside the tab',
        paragraphs: [
          'A message factory builds each reminder from the invoice\u2019s fields: the greeting uses the client\u2019s name (or a plain \u201CHi there\u201D when it is blank), and the body carries the invoice number, the amount formatted with Indian digit grouping, the due date and — once the date has passed — the exact count of days overdue. The three tones are three real templates with different jobs, not one template with the adjectives swapped. Gentle offers to resend the invoice and says to ignore the note if it is already processed. Firm references the earlier gentle reminder, asks for an expected payment date, and offers to fix a wrong invoice the same day. Final sets a seven-day window, names pausing further work as the next step, and leaves the door open for a dispute to be resolved directly.',
          'Days overdue are computed at local midnight against the device clock, never a server\u2019s, and the count never goes negative. The list is sorted by due date, earliest first, so the most urgent invoice sits at the top. The register persists in this browser and is capped at the most recent 300 invoices, which keeps it a working list rather than an archive.',
        ],
      },
      {
        heading: 'Step by step: from invoice to sent reminder',
        paragraphs: [
          'Add invoice opens a form with six fields: Client, Invoice number, Amount, Due date, Email (for the mailto link) and WhatsApp (with country code). Only the client is required. Each saved invoice becomes a card showing the client, number, amount and a live badge with the due date and the day count — grey while the count is zero, amber within the first week overdue, red beyond it.',
          'Three tone buttons sit under each card: Gentle, Firm, Final. Tap one and the message unfolds with its hint — first nudge — assumes an oversight, second follow-up — names the delay, last notice — states next steps — plus the subject line and the full body. Copy message puts subject and body on the clipboard. Open in mail appears once an email address is saved and builds a mailto: link with everything encoded; WhatsApp appears once a phone number is saved and builds a wa.me link from the digits alone.',
          'Using a link — or pressing Mark Gentle as sent (the same exists for Firm and Final) without sending anything — stamps the card with a last sent chip, so the escalation history survives between visits. Edit details reopens the form; the trash icon removes an invoice; Erase every invoice from this list? is the two-step clear for the whole register.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Pick the tone by age and history, not by mood. Gentle is for the invoice a day or two past due, when an oversight is the likeliest story. Firm is the second touch — its template openly references the earlier gentle reminder and asks for a date. Final is for the invoice where the relationship now needs terms stated. Sending the tones in order is not a rule the tool enforces; it is the ladder the templates are written for.',
          'The fields have exact jobs. The due date drives everything — badges, day counts, the sentence inside every message — so it should be the invoice\u2019s real due date, not the day you typed it in. The WhatsApp number must carry the country code, because wa.me links dial internationally; digits are extracted from whatever is pasted, but a number without a country code will reach the wrong place or nowhere. The email is used for nothing except the mailto: link. An amount that is not a positive number is shown exactly as typed — in the message too.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Invoicing SaaS platforms send reminders automatically, and at real volume that is worth paying for: schedules, payment links, escalation rules, reconciliation. They also mean your client list and receivables live on another company\u2019s servers, behind a subscription, with wording whatever the plan allows. This page is the opposite trade: the messages are written here, the sending is yours, and the data goes nowhere. It fits:',
        ],
        list: [
          'Freelancers with a handful of invoices waiting, not a pipeline',
          'Escalating one awkward invoice through gentle, firm and final in the right voice',
          'WhatsApp-first clients, where the reminder belongs in a chat, not an inbox',
          'Receivables work on a phone or a locked-down work machine, with nothing installed',
          'Keeping the client list and amounts off a dunning service\u2019s servers',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Overdue counts whole days from local midnight, not hours. The badge has no future state: an invoice due next week reads due today just like one due this morning — the day count only starts once the date has passed. A missing or malformed due date is treated the same way, so fill the real date. An amount that is not a positive number renders as typed, so 45k stays 45k instead of silently becoming 45,000.',
          'The WhatsApp button only appears when the saved phone contains at least one digit, and the mail button only when an email is saved; a link that opens nothing usually means the number lacks its country code. Copying can be refused by the browser — permissions, focus, an insecure context — and the page says so with a Copy failed toast rather than a dead click.',
          'The register keeps the most recent 300 invoices on every write; beyond that, the oldest fall off. And nothing sends itself: there is no schedule, no auto-escalation, no background anything. A reminder goes out when you tap a link or paste a message — which is exactly the control some invoices deserve.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The invoice list lives in this browser\u2019s localStorage, and the messages are composed in the tab — no server renders, stores or sends any of it. The register persists between visits; the erase-everything control clears it in two steps.',
          'The moment a message leaves this page is the moment you tap Open in mail or WhatsApp: the prefilled link hands the text to your own mail or WhatsApp app, on your own accounts, and from there it is ordinary email or chat. The page never sees a sent message again — no delivery receipt, no read tracking, no copy kept beyond the last sent chip you chose to stamp.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The message anatomy does the persuasion: the subject carries the invoice number so the thread is searchable on both sides; the body names the amount, the due date and the day count in the first lines, then makes exactly one ask. Gentle asks nothing but offers the invoice again; firm asks for an expected payment date; final gives seven days and names the next step.',
          'The badge colors are a triage system: grey for a count of zero, amber for the first week overdue, red beyond it — the list reads as a queue that ages. Amounts and dates render in Indian formats, matching the sample clients the page opens with on a first visit.',
          'Cadence, as the templates imply: gentle at the due date or just after, firm when a gentle has been ignored, final when the payment is genuinely blocking work — the seven-day window in the final tone is where the templates suggest pausing further work. Stamp Mark as sent after each message; the last sent chip is what keeps a firm tone from going out twice.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- proposal-builder
  'proposal-builder': {
    lede: [
      'The Proposal Builder turns a filled form into the proposal a small client actually expects: overview, scope of work, out of scope, timeline, investment and terms, each field landing in its right place on a live printable sheet — with an acceptance block and both signature lines already at the foot. You type on the left; the proposal assembles itself on the right, section by section, in the order clients read: who is proposing, what the work is, what it excludes, how the weeks run, what it costs, and where to sign.',
      'The layout is the part freelancers usually lose an evening to; here it is already done. Print is the export: the browser\u2019s own print dialog offers Save as PDF, and the client receives a clean document anyone can open. A worked template — a website redesign with a 40/30/30 payment split and 15-day validity — fills the fields on a first visit, so the shape is visible before you overwrite it. The draft auto-saves in this browser as you type, so next month\u2019s proposal starts from this month\u2019s bones.',
    ],
    sections: [
      {
        heading: 'What the Proposal Builder is for',
        paragraphs: [
          'A proposal has a shape clients recognize before they read a word: who is proposing to whom, what the work is, what it does not include, how the weeks run, what it costs, and where to sign. Missing any of those, the client writes the missing part themselves — usually against you. This page lays all six out, in the order clients read them, with the out-of-scope field given equal billing to the scope itself.',
          'Out of scope is the quiet dispute-preventer: the line that says this price does not include content writing, paid ads or maintenance is what stops \u201Cone small change\u201D from becoming an unpaid week. The acceptance block with dated signature lines for both parties turns the document from a quote into something a client can sign — which is the difference between a proposal that gets read and one that gets agreed.',
        ],
      },
      {
        heading: 'How the form becomes a sheet',
        paragraphs: [
          'The page is two panes. The left pane is four grouped cards of fields — Parties, The work, Money & time, Terms. The right pane is the sheet itself, styled like a document and sticky, so it stays in view while the form scrolls. Every keystroke lands in its section immediately and writes the draft to this browser\u2019s localStorage in the same motion; there is no save button because there is nothing to save.',
          'Four fields are line-based: Scope, Out of scope, Timeline and Terms each split on newlines — one bullet per line, blanks dropped. A line-based section left empty does not vanish from the sheet; it prints an italic — not filled in — marker, so the printed document cannot pretend a section was filled. The Valid until date is computed from Quote valid for (days) by walking the actual calendar, so a validity crossing a month end or a daylight-saving boundary still lands on the right day.',
        ],
      },
      {
        heading: 'Step by step: form to finished proposal',
        paragraphs: [
          'Fill the fields top to bottom. Parties: Your name, Client name, Your details (business, address, contacts) and Client details. The work: Project title, Overview — the situation, the goal, the shape of the work — then Scope, one deliverable per line, and Out of scope, one exclusion per line.',
          'Money & time: Timeline, one milestone per line; Investment — the price and what it covers; Payment terms; Quote valid for (days); and Date on the sheet, which starts as today and can be changed to the day the proposal is actually issued. Terms: one clause per line — the template\u2019s three cover revisions, source-file transfer and pausing.',
          'Watch the right pane while you type; it is the proposal, not a preview of one. When it reads right, Print proposal opens the browser dialog — choose the printer or Save as PDF. Reset to template returns every field to the starting draft, behind a confirmation that warns your edits are erased.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The template is a worked example, not a blank form: a website redesign at ₹1,50,000, fixed, with 40% to begin, 30% at design approval, 30% at handover, valid for 15 days. Overwrite every field — the placeholders print as written if left alone.',
          'The judgment calls: keep Scope to deliverables a client could check off — two rounds of revisions per page is the model, countable rather than vibes. Make Out of scope the three things this client is most likely to assume are included. Write Investment as price plus what it covers in one line, so the number and the promise are inseparable. And set a validity window that is real: a quote that never expires is a price your future self has to honor.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Proposal SaaS platforms add e-signatures, view tracking and brand libraries — genuinely useful at volume, priced and account-walled accordingly, with the client usually pushed through the vendor\u2019s portal too. A word processor gives full control and costs an hour of layout per proposal, every proposal. This page takes the middle: the structure and the print styling are done, the words are yours, and nothing about the deal touches a server. It fits:',
        ],
        list: [
          'A freelancer sending one or two proposals a week, not a sales team sending fifty',
          'Clients who expect a PDF in the inbox, not an account on a portal',
          'Proposals that need signing in ink or by the client\u2019s own PDF annotation',
          'Drafts that auto-save, so the next client starts from this month\u2019s bones',
          'Keeping an unsigned deal — pricing, terms, the client\u2019s name — off other people\u2019s servers',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The draft is a single slot: one proposal per browser. To proposal a second client, print or save the first one as PDF first, then Reset to template — the reset erases your edits, and the confirmation says so. There is no proposal archive here; the archive is the PDFs on your disk.',
          'The template\u2019s example numbers — ₹1,50,000, the 40/30/30 split, 15 days — are placeholders meant to be overwritten; a proposal printed without replacing them is a proposal printed wrong. Empty line-based sections print — not filled in — rather than disappearing, which is the page refusing to let a half-finished proposal look finished.',
          'Nothing here signs anything: the signature lines are for ink, or for the client\u2019s PDF annotator after the Save-as-PDF. And if the browser blocks storage, the draft works in the tab but will not survive the tab closing — print early.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The proposal is composed and printed entirely in this tab. The draft lives in this browser\u2019s localStorage — no account, no upload, no server in the path. The PDF, when you make one, is produced by your own browser\u2019s print dialog onto your own disk; the client never sees a server because there is not one in this story.',
          'What persists is the draft and nothing else: no client list, no history of sent proposals, no analytics. When the browser\u2019s site data is cleared, the draft goes with it — one more reason the signed-and-saved PDF, not the live draft, is the real record.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The sheet\u2019s anatomy mirrors what closes deals: a header block with the proposer\u2019s name and details on the left and the date plus Valid until on the right; Prepared for and Project beneath; then Overview, Scope of work, Out of scope, Timeline, Investment with its payment terms, and Terms, in that order, before the two signature blocks.',
          'Print output is tuned: the page\u2019s print CSS hides everything but the sheet and sets 14mm page margins, so the PDF comes out as a document, not a screenshot of a web page. The template\u2019s payment terms — 40/30/30 across begin, design approval and handover — are the classic freelance split, and its terms section carries the revision policy and the source-files-transfer-on-final-payment clause worth keeping.',
          'The validity line is a working detail: leave Quote valid for (days) empty or at zero and the Valid until line disappears from the sheet entirely, rather than printing a nonsense date. Set it to a real number and the sheet states the deadline itself, dated from the day on the sheet.',
        ],
      },
    ],
  },

  // ---------------------------------------------------- profit-loss-calculator
  'profit-loss-calculator': {
    lede: [
      'The Profit & Loss Calculator builds the statement without the accounting software: name your revenue lines, split your costs into cost-of-goods and operating, and the sheet computes itself — gross profit, operating profit, net profit, each margin as a percentage, every figure updating on each keystroke. A period label keeps the run honest: this month, Q3, FY 2024-25. The two margins are kept apart on purpose — gross margin answers the pricing question, operating margin answers the overheads one — and the bottom line prints in plain text, turning red when the period lost money.',
      'Print the statement for the bank meeting — the print dialog also offers Save as PDF — or export the lines as CSV for the accountant, every line plus the three summary rows, ready for a spreadsheet. A sample statement fills the fields on a first visit, so the shape is visible before you rename or erase it. The statement persists in this browser between visits, and nothing is uploaded: the numbers a shopkeeper or freelancer would rather not paste into a web form never leave the tab.',
    ],
    sections: [
      {
        heading: 'What the Profit & Loss Calculator is for',
        paragraphs: [
          'A profit and loss statement answers one question for one period: after everything, did the money made exceed the money spent, and by how much. The figures people actually get asked for — by a bank, a landlord, an investor — are the three profits and the three margins, and those are exactly what the sheet keeps current while you type.',
          'This is the statement, not the ledger. There is no double-entry bookkeeping here, no chart of accounts, no tax filing; the tool takes named lines and amounts and does the arithmetic that accountants agree on. The period label exists because a P&L without its period is a rumor: the label prints at the top of the sheet and lands in the CSV, so a folder of these statements reads itself.',
        ],
      },
      {
        heading: 'How the statement is computed inside the tab',
        paragraphs: [
          'The inputs are three groups of named lines: Revenue; Cost of goods sold — the costs tied to what you sell; and Operating costs — rent, salaries, everything else. Each line is a name and an amount. Amounts are parsed defensively: a blank, a stray character or a zero-or-less value counts as zero, so a typo cannot poison the totals — it just makes that line contribute nothing until it is fixed.',
          'The arithmetic is the standard cascade. Gross profit is revenue minus cost of goods sold. Operating profit is gross profit minus operating costs. Net profit is the same figure as operating profit here — the tool draws no interest or tax rows, and it does not pretend otherwise. Each margin is the profit above it as a share of revenue, rounded to a whole percent and printed beside its profit.',
          'Every keystroke recomputes the sheet and rewrites the statement into this browser\u2019s localStorage through a loader that drops malformed rows on the way back in. Nothing is sent anywhere; the computation is tab-local arithmetic on numbers you typed.',
        ],
      },
      {
        heading: 'Step by step: filling the statement',
        paragraphs: [
          'Start with the period: the field at the top asks for the period this statement covers, with the placeholder e.g. March 2025 · Q3 · FY 2024-25 — free text, up to 40 characters. A first visit stamps the current month automatically, and a first visit also opens with a sample statement (product sales, materials, rent and friends) whose lines are meant to be renamed or erased.',
          'Fill the three boxes: type a line name into the add-a-line input and press Enter or the Add button, then give each row its amount. Lines repeat across Revenue, Cost of goods sold and Operating costs; the trash icon beside each row removes it. The sheet on the right is sticky and live: Total revenue, minus Cost of goods sold, Gross profit with its margin, minus Operating costs, Operating profit with its margin, then the Net profit box with its own.',
          'When the statement reads right: Print gives a clean sheet (the dialog offers Save as PDF), CSV downloads profit-and-loss.csv with every line plus the three summary rows, and the two-step erase — Erase every line of this statement? — clears the lines while keeping the period label you typed.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The one judgment call is the split. Cost of goods sold is the costs that exist only because something sold — materials, purchase, packaging, delivery. Operating costs exist whether or not anything sold this month — rent, salaries, marketing, utilities, internet. The split is what makes the two margins mean different things: gross margin says whether pricing covers the product; operating margin says whether the running costs leave anything of what pricing won.',
          'Everything else is labeling discipline. Name lines the way you will explain them later — Materials & purchase reads better in a bank meeting than misc. The period label is yours: one statement lives per browser at a time, so either export or print a finished period before starting the next, or reuse the structure and change the label.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A spreadsheet can hold the same arithmetic, and drift: a formula fixed in April is missing in May, and nobody notices. Accounting suites do far more — and demand far more: accounts, charts of accounts, bank feeds, subscriptions, and your financials on another company\u2019s servers. This page is the statement itself, computed in the tab, printable in one click:',
        ],
        list: [
          'A month-end profit figure for a shop or freelance practice, without a subscription',
          'The gross and net margins a bank or landlord asks to see, on a printed sheet',
          'A what-if run: change one cost line and watch every margin move',
          'A clean CSV for the accountant, sections and summary rows already structured',
          'Financial figures kept in the browser, off other people\u2019s servers',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Negative amounts do not exist here: a line typed as −500 counts as zero, so a refund or discount is entered by reducing the line it belongs to, never by typing a minus. This keeps the statement additive — every line contributes in one direction.',
          'Net profit equals operating profit in this tool: there are no interest or tax rows, so a business that pays tax reads the operating figure as its pre-tax line, and the sheet says so plainly rather than inventing rows. Margins read 0% while revenue is zero, because a percentage of nothing is nothing. A loss is not hidden: the net box turns red and prints the figure with a minus sign, with the sheet\u2019s own advice — check the biggest lines first.',
          'The statement is one slot per browser: the erase clears every line but keeps the period label. If storage is blocked, the sheet works but will not survive the tab. And the sample lines on a first visit are a demonstration — a statement printed without renaming them is a statement printed wrong.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The statement is computed and printed entirely in this tab; the lines persist in this browser\u2019s localStorage. Nothing is uploaded — revenue lines, costs and margins never leave the device.',
          'The CSV export is the one artifact that travels, and it travels to your disk: profit-and-loss.csv opens in Excel as UTF-8 (the file starts with a byte-order mark so non-ASCII line names read cleanly), with Section, Line, Amount columns and the three Summary rows at the foot.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'What each margin says: gross margin is the pricing question — does what you charge cover what the sale itself costs; operating margin is the overhead question — do running costs leave anything of what pricing won; net is the bottom line. When the period is profitable, the sheet says it in one sentence: every rupee of revenue keeps about N paise after all costs.',
          'The cascade is worth knowing by hand: revenue minus cost of goods sold is gross profit; gross minus operating is operating profit; net is the same figure here. Margins are each profit as a share of revenue, rounded to whole percents. Amounts render with Indian digit grouping, matching the sample statement.',
          'The CSV is structured for a spreadsheet, not a dump: Revenue, Cost of goods and Operating cost rows carry their section names, and Gross profit, Operating profit and Net profit arrive as Summary rows — so a pivot or a sum needs no cleanup. Period labels like Q3 or FY 2024-25 are conventions, not formats: the field takes whatever you type, up to 40 characters.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- card-validator
  'card-validator': {
    lede: [
      'The Card Validator is the developer card bench, and it runs entirely in this tab: type or paste a card number and get a real Luhn verdict with the digit-by-digit working shown, the issuer named from its public IIN prefix, the expiry checked for month, year and not-yet-past, and the CVC length matched to the brand. Grouping reformats as you type — 4-6-5 for American Express, 4-6-4 for Diners Club, fours for everyone else — and the caret stays where your fingers left it. Below the field, the working table shows what every digit contributed to the checksum.',
      'A second tab generates sandbox test numbers for QA forms, completed from the industry\u2019s public test prefixes with a computed check digit and clearly labeled as never-real. What the tool does not do is stated as plainly: it validates structure, not whether a card will charge — Luhn says a number is well-formed, not that an account exists, and only a payment network and a bank can authorize anything. The number you type never leaves this page — no network calls, nothing stored between visits, and the browser\u2019s network log stays empty.',
    ],
    sections: [
      {
        heading: 'What the Card Validator is for',
        paragraphs: [
          'Three everyday jobs. Testing a checkout form: real QA needs numbers that pass Luhn, carry the right brand grouping and trip nothing — without charging anything, which is what the sandbox tab is for. Debugging a rejected entry: when a form says invalid card, the working table shows exactly which digit broke the checksum, so a transposed pair is visible instead of mysterious. And checking a number before re-entering it somewhere: a failed Luhn verdict means a typo, calmly.',
          'It is a structure tool, deliberately narrow. It does not look up the issuing bank — that needs a BIN database behind a server, and this page has none. It does not check balances or validity with any network, and it cannot tell whether an account exists. What it can tell — checksum, network from the prefix, expiry sanity, CVC length — it tells completely, with the working shown.',
        ],
      },
      {
        heading: 'How the checks run inside the tab',
        paragraphs: [
          'Everything happens as you type. Digits are stripped from the input, pasted formatting included, and capped at 19, then regrouped for the brand the prefix suggests — with the caret kept on the digit boundary it sat on, so fixing a transposed pair mid-string does not throw the cursor to the end. The Luhn check counts from the right: every second digit doubles, a product over 9 drops the tens (14 counts as 5), and the number passes when the total divides by 10. Below 12 digits the verdict is withheld — short strings can hit a multiple of 10 by accident, and the tool refuses to read Valid into that.',
          'Issuer detection matches the first digits against public IIN ranges — the numbers the card brands publish — comparing numerically, so Mastercard\u2019s 2221–2720 band is a numeric range, not a string sort. The longest matching prefix wins, and while the number is still short the line names brands still reachable: keep typing, the prefix could still become Discover or RuPay. Expiry and CVC are judged against brand rules — month 01–12, a date that has passed, a CVC length of 4 for Amex and 3 for most others.',
          'One clock detail keeps the expiry honest: the device clock is probed after the page mounts and re-probed whenever the tab becomes visible again, so a tab left open across a month boundary judges against the current date, not the day it was opened.',
        ],
      },
      {
        heading: 'Step by step: a verdict, then the working',
        paragraphs: [
          'On the Check a number tab, type or paste into Card number. The verdict badge reads Valid — passes the Luhn check or Invalid — fails the Luhn check once the number is long enough to judge; under 12 digits it reads Too short to judge — finish the number first, with a fragment badge noting real numbers run 12–19 digits. A digit count badge sits beside them, and when the brand\u2019s published length disagrees with what you typed, an amber badge names the brand and its usual length — advisory, never a verdict.',
          'Beneath the field, the issuer line explains itself: Visa — matches the public 4 range; or the prefix sits in both public lists, when two brands share one; or Not in the local issuer table. Below that, the working table lays out every digit — Digit, From right, Doubled, Counts as — with a footer row stating the sum and whether it is divisible by 10 or leaves a remainder.',
          'Expiry (MM/YY) auto-formats after the second digit and judges the month, past dates and the 20-year issue window; Security code (CVC) checks length against the brand, with the placeholder itself switching to 1234 for Amex. On the Sandbox numbers tab, an amber note states these are public QA numbers that cannot be charged; pick a brand — Visa, Mastercard, American Express, Discover, JCB or Diners Club — and the completed number appears with its brand, digit count, a computed Passes the Luhn check badge and a Copy button.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'There are no settings, by design: two tabs, three fields, and the tool makes the format decisions itself. Grouping follows the prefix as it lands; the CVC field learns its expected length from the same prefix; expiry is MM/YY with the slash inserted. Nothing to configure is a feature here — a validator whose knobs can disagree with the math is worse than none.',
          'What you choose is what to check. A QA pass on a payment form wants all four: a Luhn-valid number from the sandbox tab, the brand\u2019s grouping rendering correctly, an expiry in the future, and a CVC of the right length. Debugging a customer\u2019s number wants the working table — find the digit whose Counts as value looks wrong, and the transposition is usually one swap away.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Server-side BIN lookup sites answer with the issuing bank and country — richer data, bought by sending the number to a server. Card brand documentation lists the classic test numbers but shows no working. Hand-rolled regex validation misses Luhn entirely, which is the one check that catches typos. This page keeps all of it local:',
        ],
        list: [
          'Check a number\u2019s structure without sending the number anywhere',
          'Debug a Luhn failure digit by digit, not by trial and error',
          'Generate sandbox numbers for QA forms that pass the same checks they must survive',
          'Confirm expiry and CVC rules per brand while building or testing a form',
          'Run the whole bench offline, on a machine where nothing installs and nothing phones home',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The page carries its own limits box, and it is the honest summary: Luhn says the number is well-formed, not that an account exists; the issuer comes from public prefix ranges only, with no BIN bank database behind it; and never type a real card into a page you do not trust — a rule this page satisfies by never keeping one.',
          'Unknown prefixes read Not in the local issuer table — real networks exist beyond the eight brands listed, and the table claims nothing more. Shared prefixes are named as shared: 65 sits in both Discover\u2019s and RuPay\u2019s public lists, and the length hint is suppressed in that case rather than guessed. A length mismatch earns Unusual length, never invalid, because issuers vary and the length table is advisory. Expiry more than 20 years out is flagged as beyond the window cards are issued for.',
          'A passing Luhn with a wrong-looking issuer line usually means the prefix was mistyped but the check digit compensates. Regenerate sandbox numbers rather than hand-editing them: the generator re-checks its own output through the same Luhn engine, so the badge under a generated number is computed, not assumed.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The number you type never leaves this tab. The Luhn sum, the prefix match and the expiry check all run in the page; there are no network calls, nothing stored between visits, and the network log stays empty. Closing the tab forgets everything — the tool keeps no localStorage, no history, no list of numbers checked.',
          'The same is true of the sandbox tab: the generated numbers are assembled from random digits at click time and copied at your command, never transmitted. The tool never contacts a payment network — only your bank can authorize anything — and the page\u2019s advice stays calm: validate structure here, and type real card numbers only into pages you trust.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The Luhn arithmetic, stated once: counting from the right, every second digit doubles, and a doubled digit over 4 contributes its two-digit sum — 7 doubles to 14, which counts as 5. The whole number passes when the sum divides by 10. The check digit a generator must append is the digit that closes that gap: the amount that brings the remainder up to the next multiple of 10. Single-digit typos change the sum, which is why the working table can point at the broken digit.',
          'The issuer table is the page\u2019s whole world knowledge, printed in full: Visa 4; Mastercard 51–55 and 2221–2720; American Express 34 and 37; Discover 6011, 644–649 and 65; JCB 3528–3589; Diners Club 300–305, 36 and 38; UnionPay 62; RuPay 60, 65, 81, 82 and 508. Published lengths sit beside it: 15 for Amex, 14 for Diners Club, 16 for Mastercard and RuPay, 13 or 16–19 for Visa, 16–19 for Discover and JCB, 14–19 for UnionPay.',
          'The sandbox prefixes are the classic public QA BINs — 411111 for Visa, 555555 for Mastercard, 378282 for American Express, 601111 for Discover, 356600 for JCB, 305693 for Diners Club — filled with random digits and closed with a computed check digit. They cannot be charged: no account sits behind them, and nothing here touches a network that could try.',
        ],
      },
    ],
  },
}
