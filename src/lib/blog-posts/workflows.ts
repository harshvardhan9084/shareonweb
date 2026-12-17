// Workflows: four posts that follow a job end to end. How a tool ships,
// exam week, an editing pass, and a month of one-person-business paperwork.
// Each post keeps its original slug, title and date.

import type { BlogPost } from '../blog-types'

export const workflowsPosts: BlogPost[] = [
  {
    slug: 'how-a-tool-ships',
    title: 'How a tool ships on ShareOnWeb',
    description:
      'Every tool on this site passes the same eight gates before you can open it, from naming the intent to proving it works offline, and the checklist is public so you can audit any page against it.',
    date: '2026-11-23',
    readingMinutes: 6,
    intro:
      'Most software checklists are theater: written to be waved at, never to be read. I hate that, so mine is public. Every tool on this site goes live through the same eight-step door, and the door is written down where anyone can audit it, including you. What follows is the audit itself: the intent a candidate must serve before it earns a line of code, the eight gates it passes in order, what each gate catches when it fails, and why nothing sits half-done in a drawer. A rule you cannot inspect is a rule that does not exist.',
    sections: [
      {
        heading: 'The question before the code',
        paragraphs: [
          'Tools enter the registry as intents, the phrases a person would actually type when stuck: "compress images for a form", "convert kb to mb", "make a qr for my wifi". If a candidate cannot name its intent, it does not ship, no matter how easy it would be to build. [The search box on the home page](/) matches these intents, which is why typing a want gets you a tool instead of a keyword match.',
          'The intent rule kills cheaply, and mostly it kills. A candidate that cannot name the moment you would type it has no way in: nobody would search for it, its card would describe nothing real, and it would survive as clutter that makes the tools worth finding harder to find. Asked before the build, the question costs an hour of thinking; asked after, it costs months of maintenance. An intent is also a promise about behavior, so a candidate that only sort-of answers its own intent goes back too. A tool that half-helps is a tool you will not open twice.',
        ],
      },
      {
        heading: 'The eight steps, in order',
        list: [
          'A registry entry (name, intents, category, icon, tagline): the catalog card.',
          'The component itself, built to do the whole job (not a demo of the job).',
          'A slot in the instant surface so the tool actually runs at /<tool>.',
          'A long-form article for the tool page: what it does, what it will not do, and why. Every live tool in [the catalog](/themes) carries one, and the claim is checkable on any page, for example [QR Studio](/qr) or [PDF Toolkit](/pdf).',
          'SEO copy: a hand-tuned search title and description for that tool\u2019s terms.',
          'FAQs written from the tool\u2019s real behavior, mirrored into FAQPage structured data.',
          'A per-tool OG card so shares on social look like the product, not a gray box.',
          'A place in the service worker\u2019s offline plan: it precaches the app shell and the ten tool pages used the most, and every other tool page caches itself the first time you open it, so it opens offline from then on.',
        ],
      },
      {
        heading: 'What each gate catches when it fails',
        paragraphs: [
          'A gate earns its place by what it catches.',
        ],
        listStyle: 'plain',
        list: [
          'The registry entry catches invented intents. A card built on phrases nobody types makes the tool unfindable and its tagline a guess.',
          'The component catches the half-job: a component that handles the tidy demo input and chokes on the messy real one. The gate is doing the whole job on the worst input.',
          'The instant slot catches the orphan. Without a real URL at /<tool>, the tool is code with no address, unreachable and unsharable.',
          'The article catches the scope lie. When the sentence "what this tool will not do" cannot be written honestly, the tool promises more than it does.',
          'The SEO copy catches the bait. A search title promising one thing over a page delivering another is a broken promise with a ranking, so the copy is hand-tuned from the tool\u2019s actual behavior.',
          'The FAQs catch invented behavior. Every answer must be checkable against the live page in ten seconds, which keeps the mirrored FAQPage structured data honest.',
          'The OG card catches the gray box. For most people the share card is the first sight of a tool, and a missing one makes a real product look like a dead link.',
          'The offline plan catches the tunnel. A page that opens online and dies offline breaks the promise the whole site is built on, and coverage in the service worker is what keeps it true.',
        ],
      },
      {
        heading: 'How the offline plan raises the bar',
        paragraphs: [
          'The eighth gate talks to all the others. The service worker precaches the app shell and the ten tool pages used the most; every other tool page caches itself the first time you open it and opens offline from then on. That raises the bar for everyone else: the article\u2019s "runs entirely on this device" has to survive a tunnel, and the FAQ\u2019s "nothing is uploaded" has to hold on a plane. A tool that cleared seven gates and missed this one waits, because a privacy claim that fails offline fails exactly when it matters. More on living with that in [Install it, keep it offline](/blog/install-it-keep-it-offline); the device-first rule itself is argued in [Why every tool runs on your device](/blog/why-every-tool-runs-on-your-device).',
        ],
      },
      {
        heading: 'The gate written in full sentences',
        paragraphs: [
          'Writing "what this tool will not do" exposes scope lies before users do. The [encrypt page](/encrypt) says plainly that its container opens only here and not with GPG; the [speed test](/speed-test) says exactly which endpoints it measures against and how much data the test moves. Search engines and answer engines reward that specificity, but the real reason for the article is that it makes the catalog trustworthy.',
          'It is also the one gate written in sentences instead of bullets. A feature list can hide a limit inside an adjective; a sentence has to commit. It names the input that breaks the tool or the job it refuses, and it does it on the tool\u2019s own page, where you can hold the sentence against the behavior.',
        ],
      },
      {
        heading: 'Nothing ships half-done',
        paragraphs: [
          'A tool is either behind the gates or it is not in the catalog. Seven of them (entry, component, instant slot, SEO copy, FAQs, OG card, offline coverage) are passed before a page goes live, and the long-form article, the eighth, lands right behind it. The article gate comes last by design and is never skipped: there is no staging drawer, no "beta" tab, no hidden list. The registry counts exactly what is live, and [the sitemap](/sitemap) lists exactly those pages. When a tool ships, every QA phase runs against the real page in a real browser, not a snapshot of intent.',
          '"No staging drawer" comes down to one fact about trust: anything you can open in this catalog has passed all eight gates. No page cleared some gates and waits for the rest, because a drawer of half-checked pages would be a drawer of claims nobody verified. Live and finished have to mean the same thing for the catalog to stay auditable, and trust transfers along it: a page that earned your confidence is evidence about every other page, because they all came through the same door.',
        ],
      },
      {
        heading: 'Watch a candidate fail, then come back',
        quote: 'Easy and wanted are different words.',
        paragraphs: [
          'Take a generic candidate, the utility that sounds obvious for an afternoon. Gate one asks its question before any code exists: what would a stuck person type to find it? If the honest answer is "nothing in particular", the candidate dies there, and that is the cheapest death available in software. The registry exists so those two words never get confused. If the intent survives, the likeliest next death is at the article. The component is finished, the demo input behaves, and the sentence that has to say what the tool will not do refuses to be written. I have sat in exactly that spot, holding a finished component in one hand and a blank article section in the other, and the blank section was the one telling the truth: the honest sentence is "it only works when the input arrives clean", and the tool\u2019s entire job is cleaning up input that does not. That failure is the good kind. The component widens until it handles the input it was invented for, the article gets written truthfully, and the tool goes through all eight gates at once, the whole door or nothing.',
        ],
      },
    ],
  },
  {
    slug: 'built-for-exam-week',
    title: 'Built for exam week: the study shelf',
    description:
      'Flashcards, in-tab quizzes, citations that format, math that shows its working, a planner that spaces the revision, and the second site I built for exactly that kind of week.',
    date: '2026-12-05',
    readingMinutes: 6,
    intro:
      'The exam week I remember best had little to do with the papers. It had one bar of signal in the library basement, every floor of the hostel streaming at midnight, and a data pack that ran out in the wrong week. That week is why the study shelf is shaped the way it is: notes in, recall-testing cards out; a quiz you take in the tab; citations formatted correctly; math solved with the working shown; and a planner that turns subjects and a date into a day-by-day plan. Everything on [the AI shelf](/themes/ai) that touches your notes states exactly where your text travels, and the tools that never need a model at all are local, end to end.',
    sections: [
      {
        heading: 'Getting quizzed by your own notes',
        paragraphs: [
          '[AI Flashcard Generator](/flashcards) turns notes into recall-testing cards. Flip them in the tab, or export CSV for Anki when you want the long loop. [Quiz Generator](/quiz-generator) pastes your notes into a multiple-choice quiz you take right here, because answering with the source closed is the only recall that counts. Both are honest about being one gateway pass for the generation and entirely local study loops after that.',
        ],
      },
      {
        heading: 'The papers and the math',
        quote: 'An answer without the steps does not survive the exam hall.',
        paragraphs: [
          '[Citation Generator](/citation-generator) formats APA, MLA, Chicago and IEEE references correctly, in-text forms included, and it is the fully local formatter: no network code in it at all. [Math Solver](/math-solver) gives step-by-step solutions with the working shown, because an answer without the steps does not survive the exam hall. For the paperwork side of a course, [Grade Calculator](/grade) runs the "what do I need on the final" solver and GPA on the 4.0 scale, formulas printed.',
        ],
      },
      {
        heading: 'The part students skip',
        paragraphs: [
          '[Study Planner](/study-planner) takes subjects in and an exam date in, and returns a day-by-day plan with spaced revision. The schedule is the part students actually skip, which is exactly why it exists as a tool here. For the reading pile, [AI Document Summarizer](/doc-summarizer) takes a TL;DR, key points and the "so what" from PDFs, DOCX or pasted text, and [Chat with PDF](/chat-with-pdf) answers questions strictly from the document. Never from the internet: that is the only way a study answer can be trusted.',
        ],
      },
      {
        heading: 'The week before, day by day',
        paragraphs: [
          'Start at t-7. Put the subjects into [Study Planner](/study-planner) with a weight for how heavy each topic is, a confidence for how well you already know it, the exam date and the hours you can honestly give. What comes back is a day-by-day plan: weak topics first with the longer blocks, every topic scheduled a second, lighter pass days later, and a buffer day before the exam. Tick sessions off as they finish; the progress bar keeps the score, and the plan regenerates whenever the syllabus moves.',
          'From t-6 to t-4, build the recall material while the notes are fresh. [AI Flashcard Generator](/flashcards) works best chapter by chapter rather than in one giant run over the whole syllabus: smaller decks get made, checked and exported to CSV for Anki while one heroic run is still generating. [Quiz Generator](/quiz-generator) takes the same notes as a multiple-choice quiz you answer in the tab, without the source open.',
          't-3 to t-2 is the reading pile. [AI Document Summarizer](/doc-summarizer) takes the TL;DR, key points and the "so what" from PDFs, DOCX or pasted text, and [Chat with PDF](/chat-with-pdf) answers questions strictly from the document, never from the internet, which is the only way a study answer can be trusted. [Math Solver](/math-solver) checks your practice working step by step while there is still time to fix a method.',
          't-1 and t-0 are the buffer day the planner put there and the morning it leads into, spent on the second pass it scheduled. Shuffle the flashcards into spaced-repetition order, retake the quiz on the topics that scored worst, flip cards instead of rereading chapters. The morning of the exam is for recall. New input can wait.',
        ],
      },
      {
        heading: 'The clock and the paper pile',
        paragraphs: [
          '[Timer Studio](/timer) carries a real pomodoro mode: configurable work, short-break and long-break phases with automatic cycling between them, and a completed-round counter. The clock runs on performance.now() timestamps, so a background tab the phone throttles still ends on time; the alarm beeps from the device, a wake-lock keeps the screen awake, and the tab title mirrors the clock so a glance across the library table is enough. A planner block and a pomodoro round are the same shape: the planner says what to study, the timer makes the sitting happen, and the session counter tells you whether the afternoon was four rounds or one.',
          'Past papers come from [the PDF shelf](/themes/pdf): [PDF Toolkit](/pdf) merges years of papers into one file so the pile stops multiplying, [PDF Text Extractor](/pdf-text) pulls the text out so you can search a keyword across every year at once, and [PDF Compressor](/compress-pdf) shrinks a scanned paper to something a phone holds. The whole job stays in the tab; I walked the shelf end to end in [Every PDF job in one tab](/blog/every-pdf-job-in-one-tab).',
        ],
      },
      {
        heading: 'Built for the basement',
        paragraphs: [
          'Exam season concentrates the worst network conditions of the year. Mine were the basement, the midnight hostel corridor and the data pack, and the shelf is built around all three. [Study Planner](/study-planner), [Timer Studio](/timer), [Citation Generator](/citation-generator) and [Grade Calculator](/grade) have no network code in them at all, so airplane mode changes nothing. The tools with a model in the loop need one pass through the gateway, and the honest strategy is to batch it: generate the decks and the quizzes while the wifi is up, then study, flip, answer, check, repeat, with the radio off. Every tool page also caches itself the first time you open it, so the pages themselves open offline from then on; the details are in [Install it, keep it offline](/blog/install-it-keep-it-offline).',
        ],
      },
      {
        heading: 'The second site I built for exam week',
        paragraphs: [
          'If your exam week is an AKTU one, Dr. A.P.J. Abdul Kalam Technical University and its 750+ affiliated colleges, I built a second site for you. [Repeat Rank](https://repeatrank.com) parses years of previous papers question by question, matches the repeats across years, and scores how often each question truly comes back, receipts shown: "Asked 6x since 2019", year by year. It builds a predicted practice paper in AKTU\u2019s format, honestly framed as high-probability practice and never a guarantee, keeps the full PYQ archive browsable, and has a night-before cram mode for the 2 a.m. panic. The AI teacher on it explains in English or Hinglish until it clicks, and every feature is free for students. The full story is in [Repeat Rank: my second site, built for the exam week](/blog/repeat-rank-my-second-site).',
          'That is the second site. This one still carries the week itself: flashcards that export to Anki, quizzes that test recall, citations that format, math that shows its work, a plan that spaces the revision, and every one states plainly where your notes go when you run it. If you are staring at a syllabus and a date, the planner is where both go, and it will do the worrying about the order.',
        ],
      },
    ],
  },
  {
    slug: 'writing-tools-that-read-your-writing',
    title: 'Writing tools that read your writing back to you',
    description:
      'Counters that know the real SMS math, six readability formulas with their limits stated, diffs that export patches, and the invisible characters that follow text home from other apps.',
    date: '2026-12-06',
    readingMinutes: 6,
    intro:
      'A form once rejected a token I had pasted from a chat app, and it looked identical to the one I typed by hand. I spent the better part of an hour finding the zero-width joiner hiding between two characters, a character with no width and more than enough power to ruin an evening. That evening is a big part of why the [text shelf](/themes/text) exists: small tools that read your writing back to you, all local, all instant, built for the draft that grew past its limit, the post copied out of a doc with invisible passengers, and the two versions of a paragraph you cannot tell apart.',
    sections: [
      {
        heading: 'Counting is harder than it looks',
        paragraphs: [
          '[Char Counter](/char-counter) shows ten platform limits with live gauges, and its SMS row really knows GSM-7 from UCS-2, because the segmentation math is the actual spec rather than an approximation. [Word Frequency & Readability](/word-frequency) pairs a keyword density table with Flesch reading ease, so you can see what your writing actually is instead of what it feels like. [Readability Panel](/readability) runs six readability formulas with live counts and a what-to-tighten panel that updates as you type.',
        ],
      },
      {
        heading: 'Before you trust a number',
        paragraphs: [
          'Every tool on the shelf inspects something specific, and the specifics are worth knowing. [Char Counter](/char-counter) counts plain code points, a live count above the table making the rule visible, against ten platform limits with gauge bars and an explicit "over" word on crossed rows. Its SMS row does the real GSM 03.38 work: GSM-7 characters at one unit, extension-table characters at two, and a switch to UCS-2 at 70 per segment the moment any character falls outside the GSM-7 set, with segments and remaining space in a live preview line.',
          '[Word Frequency & Readability](/word-frequency) tokenizes unicode-aware, contractions counting as one word, and reports words, unique words, sentences, average sentence length and reading time. Its density table shows word, count and percent for the top twenty, sorted live, behind a stopword switch that starts off so you see everything before you see the content words. Its readability side is Flesch reading ease with the standard label bins and the Flesch-Kincaid grade level, computed from a documented syllable heuristic on your actual words. [Readability Panel](/readability) runs six formulas (Flesch Reading Ease, Flesch-Kincaid Grade, Gunning Fog, SMOG, Coleman-Liau and the Automated Readability Index), shows every formula verbatim under a disclosure, and pairs the scores with live counts of words, sentences, paragraphs and characters. [Case Converter](/case-convert) inspects case, parsing camelCase, snake_case and kebab with a visible token split that shows how every name came apart, and [Unicode Inspector](/unicode-inspector) inspects the characters themselves, visible and otherwise.',
        ],
      },
      {
        heading: 'The pass I run on a draft that got away from me',
        paragraphs: [
          'Open [Readability Panel](/readability) and read "What to tighten" first: the three longest sentences with their word counts, the -ly adverbs, the rough passive count. Split the worst sentence, cut an adverb, untangle a passive where the actor matters. Everything recomputes live, so each fix shows up as a number moving, and the Flesch band table says whether the piece drifted toward plain English or away from it.',
          'Then [Word Frequency & Readability](/word-frequency): flip the stopword switch on and read the density table. One word usually sits far higher than you meant it to; the table names it, and you vary it or cut it. This is also where padding shows itself, because a paragraph whose top words are intensifiers is a paragraph with no nouns in it.',
          'The draft goes to [Char Counter](/char-counter) if it has a destination with a limit, a meta description, a post, an SMS, and the gauges say what fits without guessing. If the edit was one of those "small changes" that spread, [Text Diff](/diff) compares the before and after line by line and exports a patch that applies, so the rewrite cannot quietly delete a line you meant to keep. And if the paragraph came home from another app wearing smart quotes and a stray joiner, [Accent Remover](/accent-remover) straightens the punctuation live and [Unicode Inspector](/unicode-inspector) names the invisible stowaways before a form rejects the token an hour later.',
        ],
      },
      {
        heading: 'Comparing, cleaning and the invisible hunt',
        paragraphs: [
          '[Text Diff](/diff) is the tool I open when "small edit" turns into a rewrite. It compares two texts line by line, shows exactly which words moved, and exports a patch that applies. [Overlap Checker](/overlap-check) compares two texts for shared phrases and similarity, stated honestly as a heuristic self-check and never a plagiarism verdict. [Accent Remover](/accent-remover) straightens smart quotes and dashes and normalizes ellipsis live, with a change list, and [Case Converter](/case-convert) walks camelCase, snake_case and kebab with the same visible token split.',
          '[Unicode Inspector](/unicode-inspector) earns its own paragraph. It shows every character in a paste and catches the invisible ones that follow text home from other apps: zero-width joiners, direction marks, the homoglyphs that make a pasted token fail validation an hour after it looked identical. It is the tool I wish I had opened that evening, and the tool I wish every developer knew about before their first mysterious whitespace bug.',
        ],
      },
      {
        heading: 'Dressing words up and down',
        paragraphs: [
          '[Markdown Studio](/markdown) writes Markdown with live preview, a table generator and clean HTML export, rendered by a built-in engine that escapes raw HTML by default, which is the safe default. [Font Changer](/font-changer) turns plain text into the Unicode styles bios and usernames use, with the honest limits named. [Emoji Translator](/emoji-translator) adds emoji to everyday words from a small, built-in dictionary, [Hashtag Generator](/hashtag-generator) ranks suggestions from your own words with no trending data and no network call, and [Hashtag Remover](/hashtag-remover) strips them three ways without touching URL fragments.',
        ],
      },
      {
        heading: 'Where a model earns its stop',
        paragraphs: [
          'Two writing tools use the gateway, and both say so: [Grammar & Paraphrasing Studio](/grammar-studio) fixes grammar only or paraphrases in four registers, your meaning staying yours, and [AI Email Assistant](/email-assistant) drafts, improves or replies in six tones. Everything else on the shelf runs before a single character leaves the tab. [Morse Code Translator](/morse) is the shelf\u2019s oldest language and the most fun to paste into.',
        ],
      },
      {
        heading: 'Where the numbers stop',
        quote: 'Clear nonsense can score beautifully.',
        paragraphs: [
          'A counting tool reads surfaces: lengths, counts, frequencies, formula scores. It cannot tell you whether the argument lands, whether the sentence is true, whether the joke works or a transition earns its paragraph break. The formulas have sharper limits than their precision suggests. [Readability Panel](/readability) computes syllables from a documented vowel-group heuristic, and the page says so: the scores are close enough for trend, not for phonetics, and weakest on short texts. Flesch reading ease rewards short words and short sentences, which means clear nonsense can score beautifully; a high score is evidence the prose is easy to move through, and nothing more. [Overlap Checker](/overlap-check) is described on its own page as a heuristic self-check, shared phrases and similarity, never a plagiarism verdict, and keyword density describes what a text repeats without judging whether the repeating was any good. These tools hold the mirror, and the mirror does not write.',
        ],
      },
    ],
  },
  {
    slug: 'paperwork-for-a-one-person-business',
    title: 'The paperwork of a one-person business, in one tab',
    description:
      'Invoices, quotes, purchase orders, receipts, reminders, a small CRM, expenses and stock for a one-person business, computed in your tab with your client figures stored nowhere but your own device.',
    date: '2026-12-07',
    readingMinutes: 6,
    intro:
      'How much software does one person with a handful of clients actually need? Less than the ads say. A freelancer needs the six documents their week is made of, and they need them without an account wall, a subscription, or their client figures sitting in somebody else\u2019s cloud. The [Work & Business shelf](/themes/business) is that office suite: everything on it computes on your own device, and the numbers of your business never leave the tab.',
    sections: [
      {
        heading: 'Getting paid, in the right order',
        paragraphs: [
          'A job\u2019s paperwork is a chain, and the shelf holds every link. [Quotation Generator](/quotation) starts it: line items, GST or VAT, and the total in words, an Indian-words ceiling included, because a quote that spells out "Rupees Forty-Five Thousand Only" reads differently than one that shows a number. The client says yes, and [Invoice Studio](/invoice) turns the same shape into the document that asks for the money: line items with quantity and rate, a discount that can be a percent or a flat amount, tax applied to the post-discount base, shipping, notes and payment terms, every figure recomputing with the math shown, printed or saved as a PDF from the browser dialog with no account and nothing stored. The tax order matters, and cheap calculators get it wrong; so did I on my first invoice, and the correction was embarrassing precisely because the difference was small.',
          'When the buying runs the other way and you are the customer, [Purchase Order Generator](/purchase-order) writes the paper in between: a PO number, issue date, an expected-delivery date the vendor works to, and a deliver-to address kept separate from the buyer block, because the goods usually go where the paperwork does not. Its line items add a unit column, pcs, kg, hrs or your own word. When the money lands, [Receipt Generator](/receipt) prints the document the invoice never prints: proof that it changed hands, with the method named, cash, UPI, bank transfer or card, and a rent-receipt template one click away. Quote, PO, invoice, receipt: one browser dialog prints each to PDF, and nothing uploads on the way.',
          'And when an invoice sits waiting, [Payment Reminder Generator](/payment-reminder) writes the messages, polite, firm or final, for up to 300 invoices in one pass.',
        ],
      },
      {
        heading: 'One month, end to end',
        paragraphs: [
          'Say a site build closes mid-month: a quotation built in [Quotation Generator](/quotation) goes out for 45,000 and the client approves. Month end, the invoice built in [Invoice Studio](/invoice) goes out with two lines, design at 40,000 and setup at 5,000, a flat 2,000 discount, and 18% tax on the post-discount base: subtotal 45,000, discount 2,000, taxable base 43,000, tax 7,740, total 50,740. The client pays by bank transfer, so a receipt goes back the same day with the method and the number on it. A second client\u2019s invoice is still waiting, so [Payment Reminder Generator](/payment-reminder) writes the polite version, with the firm and final registers held for the weeks after.',
          'The ledger side of the month: [Expense Tracker](/expense-tracker) logged the renewals and the software spends, [Profit & Loss Calculator](/profit-loss-calculator) walks revenue minus costs (50,740 in, 9,600 out, 41,140 kept, margins shown step by step), and [Number to Words](/number-to-words) writes the figures as words for the cheque. Nothing about the month sits in a database anywhere: the numbers live in your browser and your own records.',
        ],
      },
      {
        heading: 'Keeping track without a database',
        paragraphs: [
          '[Mini CRM](/mini-crm) is a freelancer-sized pipeline: five stages, deal values, notes, all on this device, with cross-tab sync so it survives a second window. [Expense Tracker](/expense-tracker) logs spends and watches the month\u2019s totals, with a settle-up that never exceeds members-minus-one transfers, the group-trip math done fairly. [Inventory Manager](/inventory-manager) keeps stock by item with low-stock warnings and the value of what you hold, live. [Profit & Loss Calculator](/profit-loss-calculator) walks revenue minus costs step by step: gross profit, margins, the bottom line.',
        ],
      },
      {
        heading: 'Break-even in plain numbers',
        quote: 'Nobody sells two-thirds of a chair.',
        paragraphs: [
          'A profit-and-loss statement scores what already happened. The interesting question is the one it cannot answer: how much has to sell before the losses stop? [Break-even Calculator](/break-even) plans what has not happened yet, and the math is plain enough to run with your fingers. Fixed costs 20,000 a month. Price 800 a unit, variable cost 300. Each sale contributes 500 toward the fixed costs, the contribution margin, so the losses stop at 40 units and 32,000 of revenue. Add expected sales of 55 and it projects 7,500 of profit and a margin of safety of 15 units: sales can fall that far before the profit does.',
          'The honesty sits in the details. The break-even comes in whole units, and the honest answer is always the next unit up, because nobody sells two-thirds of a chair. If the variable cost meets or passes the price, the page says plainly that no break-even exists and every extra unit digs deeper. The assumptions are printed on the page: linear pricing, one product, no capacity limits, a first map rather than a forecast. There is a crossover chart of fixed cost, total cost and revenue meeting at the point, and a 50/100/150 percent table for watching the loss narrow, vanish and flip.',
        ],
      },
      {
        heading: 'A QR where the money lands',
        paragraphs: [
          'Paper carries numbers a payer has to retype; a QR carries them for you. [QR Studio](/qr) builds the payloads paperwork actually wants: a UPI payment intent that opens in GPay, PhonePe, Paytm and bank apps, a vCard contact card, or a plain link to a payment page. The raw payload is always shown beside the code so you can verify it before it goes on paper, a contrast checker warns before you print something unscannable, and the download comes as a PNG or a vector SVG. One honest seam: the invoice form prints what its fields hold, so the QR is generated beside it and travels with the sheet, pasted into the layout or sent alongside. I wrote about the codes worth their ink in [QR codes that earn their ink](/blog/qr-codes-that-earn-their-ink).',
        ],
      },
      {
        heading: 'The calendar, the CV and the spreadsheet',
        paragraphs: [
          '[Appointment Scheduler](/appointment-scheduler) defines services, cuts the day into slots, and sends .ics invites your calendar actually accepts, with floating times versus UTC handled honestly. [Resume Builder](/resume) builds an ATS-friendly resume with a live A4 preview, themes and print-perfect PDF, autosaved only in your browser, never uploaded. When a client asks for the formal version of a promise, [Proposal Builder](/proposal-builder) fills a form into a client proposal you print or save as PDF, stated honestly as a printable local template, not AI.',
          'Every business has the one spreadsheet that runs it. [Spreadsheet Studio](/spreadsheet) opens xlsx or CSV, edits cells, runs formulas, pivots, finds and replaces, and exports: a real spreadsheet that never uploads your file. And when a number needs to cross into a legal document, [Number to Words](/number-to-words) writes figures as words for cheques and contracts, "Rupees and paise", lakh/crore or million/billion, with the cheque line ready to copy.',
        ],
      },
      {
        heading: 'What this shelf is, and what it refuses to be',
        paragraphs: [
          'Client names, margins, unpaid invoices: this is the most sensitive text a small business owns, and it is exactly the data that "free online invoicing" quietly warehouses. The shelf\u2019s rule is the site\u2019s rule. Your business numbers are computed in the tab and stored in your browser or nowhere, and [the calculators shelf](/themes/calculators) beside it runs the same way for the money math.',
          'One boundary, stated as plainly as the tools state theirs: this shelf is templates and arithmetic, printed by your browser. It is not legal or tax advice. The tax field computes the rate you give it; whether that rate is the right one for the invoice, whether the document needs a registration number, what payment terms can actually enforce, those are questions for an accountant in your jurisdiction. What the tools will do is keep every figure of yours inside your own device, which is where a one-person business\u2019s numbers belong.',
        ],
      },
    ],
  },
]
