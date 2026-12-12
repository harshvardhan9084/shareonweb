import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch T — relational-data, overlap-check, accent-remover,
// hashtag-generator, hashtag-remover. Depth pattern: what it is, how it
// works in this tab, step-by-step, choosing settings, when it beats the
// alternatives, honest limits, where your content goes, details worth
// knowing. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_T: Record<string, AppArticle> = {
  // -------------------------------------------------------- relational-data
  'relational-data': {
    lede: [
      'Relational Data builds the test datasets that one-table generators and spreadsheet fill-down cannot: two ready-made schemas — Shop (customers → orders → line_items) and Org (departments → employees → projects) — of three linked tables each, where every child row points at a parent generated in the same run and every order total matches the line items beneath it. Type any seed text, set two sliders, and export the result as one relational JSON object, SQL with CREATE TABLEs and INSERTs, or one CSV per table in a ZIP. The preview shows the first five rows of every table before you commit, and a status line reports the row counts and the generation time, so the shape is visible before any download.',
      'Everything is generated in this tab from a seeded random process: the seed text is hashed with FNV-1a and feeds a mulberry32 PRNG, so the same seed always yields the exact same customers, orders and line items — on this machine or any other, today or next month. Nothing is fetched and nothing is uploaded. The panel choices are the only thing this page remembers; the generated data it never stores. Customer tables, employee records and payroll-shaped numbers are exactly the datasets people are rightly cautious about pasting into upload forms, and none of them need to leave this tab.',
    ],
    sections: [
      {
        heading: 'What Relational Data is for',
        paragraphs: [
          'Fake data is easy to make and hard to make honest. A random name list produces rows, but nothing for the rows to belong to: orders reference customers that do not exist, line items hang off invented order numbers, totals are whatever a picker felt like. The moment a demo or a test needs a JOIN, that kind of data falls over. This tool generates the whole shape at once — parents, their children and the children\u2019s children — with the foreign keys already correct.',
          'Determinism is the second job. Because the seed text decides every row, a dataset is reproducible: name a seed in a bug report and anyone can regenerate the identical tables with no file transfer at all. Change the seed and every row changes; keep it and nothing drifts.',
          'The typical jobs: seeding a demo database for a tutorial, feeding a development environment rows that actually join, mocking a dashboard, practising SQL JOINs on data whose relationships you already know. Emails are derived names at example.com — plausible in shape, never a real address.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The seed text is hashed with FNV-1a, a small 32-bit hash, and that number seeds mulberry32, a compact deterministic PRNG. Every name, city, date, quantity and price is a draw from that one sequence in a fixed order, which is why the output is identical everywhere. The word lists the draws come from ship with the page: a couple of dozen first and last names, ten cities, ten shop products, ten departments. No server is consulted at any point.',
          'The shop generator walks the hierarchy in order: customers first, then one or more orders per customer, then line items per order. An order is placed no earlier than its customer\u2019s signup date, inside a fixed window that starts on 2024-01-01 and spans 730 days — the code never reads the clock, so dates cannot drift between runs or machines. Each line item carries a product, a quantity and a unit price, and the order\u2019s total is the sum of its items, rounded to cents.',
          'The org generator follows the same discipline: departments, employees hired into them, projects owned by a department and led by one of that department\u2019s own employees. Regeneration is live — move a slider or retype the seed and all three tables rebuild in milliseconds, with the generation time shown beside the row counts.',
        ],
      },
      {
        heading: 'Step by step: seed to download',
        paragraphs: [
          'Pick a shape with the two pills at the top — Shop (customers → orders → line_items) or Org (departments → employees → projects) — then type any seed text into the Seed text field. Try a seed loads the built-in q2-demo-seed. Below sit the two sliders: Root rows, from 5 to 200, and Children per parent, from 1 to 5. The defaults are 20 roots and 2 children per parent.',
          'The tables regenerate as soon as the seed or a slider changes. A status line reports the row counts and the generation time, and each table shows a first-5-rows preview with the full count beside it — enough to see the shape and spot-check the foreign keys before exporting.',
          'Choose the export with the three pills on the right: JSON, SQL or CSV (zip). JSON and SQL render in a scrollable panel with Copy and Download .json or Download .sql. CSV switches the panel to One CSV per table, names the three files, and hands you a ZIP button that packs them as relational-dataset-csv.zip.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The shape follows the job. Shop fits commerce examples: products with prices, orders with pending, shipped, delivered or cancelled statuses, customers who come out active about 85% of the time. Org fits people structures: departments on numbered floors with budgets, employees with titles and salaries, projects with leads and budgets of their own.',
          'Root rows sets the parents — customers or departments — from 5 to 200. Children per parent sets the ceiling on orders per customer, items per order, employees per department and projects per department; actual counts vary per parent up to that ceiling. The guard prices the sheet at the worst case — root × (1 + children + children × children) rows — and past 20,000 it refuses, naming the numbers you picked and the total they would produce.',
          'The export follows the destination. JSON suits code and fixtures. SQL loads into a real database: CREATE TABLE statements that carry REFERENCES clauses, string values escaped by doubling single quotes, multi-row INSERTs chunked at 25 rows. CSV suits spreadsheets, and each file carries a UTF-8 BOM so spreadsheet apps open it cleanly.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A spreadsheet fills columns down; it cannot make a child row point at a real parent, and it cannot make totals agree with their parts. A scripted library can, but it needs an install, a runtime and an hour of glue code. Upload-based generators ask you to send the job to a stranger\u2019s server. The middle ground — honest relational shape, on-device, reproducible — is this page\u2019s home ground:',
        ],
        list: [
          'Seed a demo database for a tutorial or a screenshot, with rows that actually join',
          'Test an application\u2019s queries against data whose relationships you already know',
          'Share a seed instead of a file, and a teammate regenerates the identical dataset',
          'Mock up dashboards and reports with linked tables instead of disconnected lists',
          'Practise SQL JOINs locally, with the answer key built into the data',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'A closing honesty note sits with the list above: the built-in word lists are small and plain, so the data reads as demo data, not as a sample of the real world. Names, cities and products repeat across seeds; only the arrangement is rich. For volume and integrity this page earns its keep; for realism, no fixed-list generator can promise it.',
          'The one hard ceiling is the 20,000-row guard: totals beyond it are refused with a notice to dial the counts down, because the tab generates, stringifies and renders every row locally. The notice names your root and children values and the total they would produce.',
          'If the rows refuse to change, check what decides them: the seed text and the two sliders. The same seed and settings give the same rows — that is the promise, not a bug — while a changed children value reshuffles order and item counts under the new ceiling. Emails always end at example.com by construction, so do not expect deliverable addresses, and dates always sit inside the fixed 2024–2025 window rather than tracking today.',
          'Exports are plain text and follow the standard escaping rules: CSV values that contain quotes, commas or newlines are wrapped in double quotes with internal quotes doubled, so the files round-trip through spreadsheet apps and importers unchanged.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Rows come from a seeded PRNG running in this tab — nothing is fetched and nothing is uploaded. The browser\u2019s network tab will show nothing but the page itself, because there is nothing else to request: the word lists, the generators and the exporters all ship with it.',
          'What persists is small and named: the dataset choice, the two sliders and the export mode live in this browser as sow-relationaldata-settings-v1, so the next visit starts where the last one left off. The seed text and the generated data are tab memory only — the tool never stores them. That is also why nothing is lost when the tab closes: retype the seed and the identical tables come back.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Determinism, in plain language: FNV-1a turns any text into a stable number, and mulberry32 turns that number into the same sequence of draws every time it is asked. Nothing here is random in the everyday sense — it is repeatable randomness, which is exactly what test data wants.',
          'Foreign keys, in plain language: a foreign key is a column that points at another table\u2019s primary key. Here every order\u2019s customer_id points at a customer generated in the same run, every line item\u2019s order_id at its order, every employee\u2019s department_id at a department, every project at a department and a lead. The SQL exports carry REFERENCES clauses, so a real database would enforce the same shape the JSON shows.',
          'Totals are checkable: an order\u2019s total equals the sum of quantity × unit price across its line items, rounded to cents, so joining the tables and summing reproduces the number. Identities are formulaic on purpose — emails read first.last.id@example.com — which makes them easy to spot as fake in a screenshot and impossible to mistake for a real person\u2019s address.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- overlap-check
  'overlap-check': {
    lede: [
      'Overlap Checker puts two texts side by side and shows what they share, live as you type: word-shingle overlap with the window size selectable from 1 to 5 words, Jaccard similarity, containment of each text in the other, unique shingle counts for both sides, and a table of the top 12 shared phrases ranked by the words they cover. Repeated sentences show up whole, not as overlapping fragments. Shared phrases extend while every window stays shared, and each one lands in the table with its count in each text, so a borrowed paragraph reads as a borrowed paragraph rather than a haze of numbers.',
      'The framing is honest from the first line of the page: this is a self-check for reuse, accidental duplication and consistent sourcing — a heuristic, never a plagiarism verdict. The comparison runs entirely in this tab, recomputed on every keystroke, and the two sources stay in tab memory only: nothing is saved to the browser, not even as a draft. Only the two panel choices persist between visits; the texts themselves never do, which keeps material that should not sit in a browser profile out of one.',
    ],
    sections: [
      {
        heading: 'What Overlap Checker is for',
        paragraphs: [
          'The everyday job is checking your own material against itself: two drafts of the same release note, a paraphrase next to its source, this quarter\u2019s proposal against last quarter\u2019s, a submission against reference text you hold. Where a diff shows how lines were edited, this measures which phrases both texts carry, wherever they sit — a sentence moved from the middle of one document to the end of the other still counts.',
          'It is also a reading tool for direction. Containment of A in B and B in A are computed separately, with the unique shingle counts beside them, so the numbers can say which text sits largely inside the other instead of leaving you to eyeball the table.',
          'What it is not, the page says outright: a plagiarism verdict. Nothing is compared against a corpus or a web index — only against the other text you pasted. A clean panel does not prove originality, and a shared phrase does not prove theft; the copied report carries that disclaimer at its bottom, so the numbers cannot travel without their caveat.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Both texts are lowercased and split into words — letters, digits, apostrophes and hyphens count as word characters; punctuation between words does not. From the word stream the tool builds shingle sets: an n-word shingle is a sliding window of n words, and every window lands in a set per side. The shared set is the intersection; the union is A + B − shared. Jaccard is shared ÷ union, containment is shared ÷ that side\u2019s unique shingles, and the page states both formulas under the metric cards.',
          'The phrase table comes from maximal runs: wherever shared n-word windows sit consecutively, they merge into the longest phrase every window of which is shared — \u201cexports now include every comment thread\u201d, not six overlapping 3-grams. Candidates from either side are verified to occur in both texts before they count, because a run on one side alone proves nothing.',
          'Occurrence counts are word-exact: the search pads phrases and text with spaces so cat cannot match inside concatenate, and it steps one position at a time so self-overlaps count — a a a contains a a twice. Sorting is by words covered, which is the phrase\u2019s word count times its total occurrences across both texts, with phrase length and then alphabetical order breaking ties.',
        ],
      },
      {
        heading: 'Step by step: two texts in, report out',
        paragraphs: [
          'Paste the first text into Text A and the second into Text B — each side has a paste button and a live word count, and the six metric cards light up as you type: Jaccard similarity, A in B, B in A, Shared shingles, Unique in A, Unique in B.',
          'Below the cards, the Top shared phrases table lists each phrase with its count in each text and its words covered; the header reports how many of the found phrases are shown, sorted by words covered. Two button rows tune the reading: Shingle size n from 1 to 5, default 3, and Min phrase length from 2 to 5, default 3.',
          'Try a sample loads two drafts of the same release note with one whole sentence repeated verbatim, so the panel has something true to show on first contact. Copy report produces a plain-text summary — settings, numbers, ranked phrases — with the heuristic disclaimer riding along at the bottom; the button stays disabled until both sides have text.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Shingle size decides how strict a match must be. At n = 3, the default, a shared window means three consecutive words agree — sentence-level reuse, with little noise. At n = 1 or 2 the net widens: shared vocabulary and short word pairs count, which suits short texts and loose paraphrase at the cost of a noisier table. At n = 5 only near-verbatim runs survive, which suits a document against its near-copy.',
          'Min phrase length filters the table, not the math: lower it to 2 to see short shared bits, raise it to 4 or 5 to see only sentence-scale phrases. If the table comes back empty, the page\u2019s own advice is on it: try n = 1 or 2, or lower the minimum phrase length — long windows punish short texts.',
          'The two choices persist in this browser, so a follow-up comparison starts where the last one ended. The texts never do.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based similarity services compare your text against a corpus and return a verdict; that pipeline needs your words on someone else\u2019s server, and its numbers answer a question this page does not attempt. A desktop diff shows how two texts differ, line by line, and goes quiet when a shared sentence has moved house. Here the comparison is the two texts you paste, nothing else, in the tab:',
        ],
        list: [
          'Check a paraphrase against its source before publishing both',
          'Compare two revisions of a policy or release note for reused passages',
          'Audit a submission against reference material you control, without uploading either',
          'See whether two writers on the same story duplicated whole sentences',
          'Find the exact shared phrases, ranked by how much text they cover',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest boundary is the same as the honest feature: there is no corpus. The tool can say how much these two texts share; it cannot say whether a phrase matches something published elsewhere. For the first question this is the right shape; for the second, no tool of this kind can answer it.',
          'The cap is 300,000 characters per side. Past it the metrics stop, and the page says so in plain words: one side is over the cap — trim the inputs, because this tab computes as you type and does not stream. The cap is what keeps every keystroke responsive.',
          'Until both sides have text, the percentage cards read as dashes and the table asks for the second text; the copy button unlocks only when both are filled. Punctuation between words is ignored, so a phrase matches with or without its commas, while apostrophes and hyphens stay part of words — don\u2019t matches as one token.',
          'Two reading cautions. Percentages swing hard on short texts: a two-sentence draft can move from zero to half with one edit, so treat small-sample numbers as a direction, not a measurement. And because matching is case-insensitive and punctuation-blind, identical phrasing in different typography still counts — usually what a reuse check wants, but worth knowing before arguing with a number.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Both comparison sources stay in tab memory only. Nothing is saved to this browser — not even as a draft — and nothing is uploaded; closing the tab is the delete key. The two panel choices, shingle size and minimum phrase length, are the only things that persist, under sow-overlap-check-settings-v1.',
          'Copy report puts the summary on your clipboard and nowhere else, and the disclaimer rides along in the text itself. The built-in sample ships with the page — nothing is fetched to show it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The math is set theory wearing a text jacket. Each side becomes a set of n-word shingles; the intersection is what they share and the union is everything either one contains. Jaccard divides the first by the second and reads as a percentage. Containment divides the intersection by one side alone, so it answers a different question: how much of this text lives inside the other one.',
          'That direction is the useful trick. Containment of A in B near one hundred percent with Jaccard far lower means almost all of A\u2019s shingles live inside B while B carries much that A lacks — by the numbers, A is the borrower. The unique shingle counts corroborate the same story.',
          'Shingles, bigrams and trigrams are the same idea at window sizes of 1, 2 and 3 words. The tokenizer keeps contractions whole, since the apostrophe counts as a word character here, which is one more reason repeated phrasing matches even when punctuation drifts. And words covered, the sort order, is about volume on purpose: a phrase that appears three times in each text outranks a longer phrase that appears once, because repetition is the thing a reuse check is for.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- accent-remover
  'accent-remover': {
    lede: [
      'Accent Remover takes text that carries diacritics and typographic punctuation and writes a cleaned copy beside it, live as you type: Latin-script accents stripped through Unicode NFD decomposition with the combining marks removed, smart quotes and dashes mapped to straight ASCII over a documented list, the ellipsis normalized to three full stops, and repeated whitespace collapsed while paragraph breaks survive. The after pane updates on every keystroke, and the cleaned text can be copied or downloaded as a .txt file the moment it reads right. Each pass has its own switch, so the cleaning is exactly as wide as the job needs.',
      'Every pass runs per character in this tab, a pure function of what you pasted, and the transform is made checkable by eye: a changed-character count and a before→after list of the first distinct replacements show exactly what moved. The diacritic rule is deliberately narrow — marks come off Latin letters only; Cyrillic, Greek and CJK pass through untouched, counted. Anything outside the documented map passes through as typed, and the page reports how many such characters it left alone. Nothing beyond the changed characters moves; the words themselves are never rewritten.',
    ],
    sections: [
      {
        heading: 'What Accent Remover is for',
        paragraphs: [
          'Some systems choke on anything outside plain ASCII: legacy forms that reject é, old databases that mangle ñ, CSV pipelines where a curly quote breaks a parser, profile fields that garble naïve on the way through an old encoding. Pasting through this page first turns that class of bug off: accents come off Latin letters, typography comes down to straight ASCII, and the output is a plain, copyable block.',
          'The second job is cleaning text that arrived through copy-paste: a PDF that doubles every space, a word processor that shipped curly quotes and an em dash where a plain hyphen was meant, a chat message with a one-character ellipsis where a search expects three full stops. Each of those has its own switch, so the cleaning can be as narrow as the job.',
          'What it is not is a translator or a rewriter. Distinct letters stay distinct: ß, æ, ø and đ are letters, not accents, and the page keeps them, along with every character from a non-Latin script.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The diacritic pass decomposes each character with NFD — Normalization Form D, canonical decomposition — so é becomes a base e plus a combining acute accent. The combining mark is dropped only when the base it attaches to is a Latin letter, and a precomposed character is folded only when its NFD decomposition starts with one. Everything else passes through untouched; while the pass is on, the page counts the non-Latin characters it left alone rather than staying silent about them.',
          'The punctuation pass is a fixed, documented map: \u201c and \u201d become straight double quotes, \u2018 and \u2019 become straight single quotes, the en dash and the em dash become -. The ellipsis pass turns … into three full stops. Both are shown on the page as a mapping line, and each mapping follows its own switch, so dashes can be stripped while curly quotes survive if the job wants that.',
          'The whitespace pass collapses runs of two or more spaces or tabs into one space and folds three or more newlines into one blank line, so paragraph structure survives. Those changes count toward the changed-character total but stay out of the before→after list, which holds the first 12 distinct single-character replacements in order of appearance — runs are not single characters, and the page says so where the list is.',
        ],
      },
      {
        heading: 'Step by step: paste to copy',
        paragraphs: [
          'Paste into the Before — paste your text pane, or press the paste button next to its label; the After — cleaned pane fills live, with the counter above it reporting how many characters changed. Four switches sit under Transforms, all on by default so the sample shows every pass working on first load: Strip diacritics (Latin accents only), Smart quotes and dashes → straight, Normalize ellipsis (… → ...), Collapse repeated whitespace.',
          'Read the evidence below the panes: the first distinct replacements as before→after chips, and, when the diacritic pass is on and non-Latin text is present, a line saying how many non-Latin characters passed through untouched. That line is the tool keeping its narrow promise visible.',
          'Copy puts the cleaned text on the clipboard; Download .txt saves it as cleaned-text.txt. Try a sample loads a café scene written to trip every pass — accents across a few languages, curly quotes, an em dash, an ellipsis, doubled spaces, and a Cyrillic word that must survive untouched. Clear wipes the input and the saved draft with it.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The switches are independent, so the cleaning can match the job. Keep diacritics but straighten punctuation when the destination only trips on quotes and dashes. Keep typography but collapse whitespace when the complaint is PDF spacing. Turn everything off and the tool is an honest no-op: the counter reads zero and nothing pretends otherwise.',
          'Whitespace collapsing is the one pass that changes layout rather than characters: runs of spaces and tabs fold to a single space, three or more newlines fold to one blank line, and single newlines and normal paragraph breaks are left as typed. For code indentation, aligned tables or verse, that pass is the one to switch off.',
          'The ellipsis switch exists separately because the contexts disagree: … is the typographic norm in prose, while three full stops are what search boxes and strict parsers expect. The same logic keeps the dash map to exactly two characters, en and em; anything outside the documented map — guillemets, prime marks, rarer dashes — passes through as typed.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'An editor can do all of this with find-and-replace and a regex cheat sheet; this page does it in one pass, live, with a receipt. A Unicode normalizer that only re-orders sequences changes no visible character at all — it cannot strip an accent or straighten a quote. Upload-based cleaners ask the text to travel, and cleaning jobs are exactly the text that does not need to:',
        ],
        list: [
          'Feed accented names to a legacy form, importer or API that rejects them',
          'Clean text copied out of PDFs: doubled spaces, curly quotes, em dashes',
          'Straighten quotes and dashes before text goes into code, CSV or JSON',
          'Normalize an ellipsis so search and exact-match tools find it',
          'Check what actually changed before committing, via the count and the list',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest trade is breadth for predictability. Six punctuation characters are mapped, plus the ellipsis under its own switch — not every typographic nicety. Predictability is the point: what the page will and will not touch is written on it, and the change list proves the page kept the deal.',
          'The letters that look accented but are their own selves stay: ß, æ, ø, đ. NFD does not decompose them into a base plus a mark, because they are distinct letters, not accents. If a job needs ss or ae, that replacement is yours to make; the page will not guess it for you.',
          'Non-Latin scripts are never touched while the diacritic pass runs — Cyrillic, Greek, CJK all pass through — but they are counted, and the count appears under the panes. A Cyrillic letter like й carries its meaning in a combining mark; stripping marks there would corrupt words, which is why the rule is Latin-only.',
          'If the counter reads zero and changes were expected, check the switches first — each pass runs only when its switch is on. Line endings arrive normalized: Windows CRLF folds to LF once, on ingestion, so downloads use Unix newlines. And the before→after list caps at 12 distinct pairs for readability; the changed-character total stays complete, so a large job is still counted honestly even when its first dozen chips do not tell the whole story.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every pass runs in this tab as you type; the text never leaves this page. The input autosaves to this browser only — a localStorage draft under sow-accent-remover-draft-v1 — so an accidental reload keeps the work, and the four switch choices persist separately under sow-accent-remover-settings-v1. Clear wipes the draft.',
          'Nothing is transmitted at any step: no paste, no download, no sample. The sample text ships with the page, and the download is built from the output bytes in the tab and saved straight to disk.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The same visible letter can exist in Unicode two ways: one precomposed code point, or a base letter plus a combining mark. NFC composes those into one code point; NFD decomposes them into several. They look identical and compare unequal byte for byte, which is why searches and joins sometimes fail for reasons no one can see. This tool decomposes — and then, for Latin letters, keeps only the base.',
          'Combining marks explain the per-character care. An accented letter can be two or more code points, so the pass checks the base before dropping a mark: drop e\u2019s acute accent, yes; drop the mark that turns и into й, never — in some scripts a combining mark is part of what makes the letter a letter.',
          'Straight versus curly is a data question, not a taste question. Prose prefers curly quotes and real dashes; code, CSV and JSON require straight ones, and a stray curly quote inside a quoted string breaks parsers that the same character delights in prose. The page\u2019s map is short on purpose: every entry is a character a data format actually trips over, and the mapping line states each one where you can read it.',
        ],
      },
    ],
  },

  // ------------------------------------------------------- hashtag-generator
  'hashtag-generator': {
    lede: [
      'Hashtag Generator mines the post, caption or article you paste for candidate tags and ranks them by frequency in your own words: single content words, plus two- and three-word phrases built from words that sit next to each other and repeat. Each suggestion row shows the tag and its count; click rows to toggle them into a selection that renders as a copyable block with a total character count and an X budget check. A CamelCase join keeps multi-word tags legible once the spaces are gone, and every panel — suggestions, counts, budget — updates live as you type.',
      'The honest line sits at the top of the page: suggestions come from your own words, ranked by frequency — no trending data; that would need a network call this page does not make. Extraction runs entirely in this tab, and the text is never saved to the browser, not even as a draft. The built-in sample is written so the ranking has something to rank, the suggestions arrive within the same keystroke, and only the two panel choices — list length and the CamelCase switch — persist between visits.',
    ],
    sections: [
      {
        heading: 'What Hashtag Generator is for',
        paragraphs: [
          'A finished post already contains its own tags, most of the time: the words a caption leans on are its topics, and the ones it repeats are its real subjects. This tool reads the text you already wrote and surfaces those words as tags, ranked by how often they occur — a tag set grounded in the post rather than in somebody else\u2019s trend list.',
          'It doubles as a plain keyword extractor for longer pieces: paste an article draft and the repeated words and phrases are a rough table of contents. Nothing about the job needs a network; the whole analysis is counting.',
          'What it is not, equally plainly: a reach predictor. It holds no trending data, no platform metrics and no opinion on which tags are popular this week. If the question is what is hot, this is the wrong tool; if the question is what this text is about, stated as tags, it is the right one.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The tokenizer walks the text and keeps words that start with a letter and continue with letters or digits — pure numbers and one-letter tokens are out by construction, while covid19 stays one token. A built-in stopword list of about 120 common English filler words is filtered out, including contraction fragments such as don and t, because the tokenizer splits don\u2019t into two tokens and both would otherwise surface.',
          'Single words are counted as they fall. Phrases come from adjacency in the filtered stream: bigrams and trigrams — pairs and triples of words that sit next to each other once the filler words are gone — kept when they appear at least twice, a threshold that keeps one-off word orderings from posing as topics. A two-word phrase that an equally frequent three-word phrase covers folds into the longer one, so the list shows the most specific repeated phrasing rather than both sizes of the same thing.',
          'Ranking is count first, then phrase length, then alphabetical, and the list is cut to the length you picked. Each tag renders from its most frequent original casing in your text; with CamelCase joins on, a multi-word phrase capitalizes each part — #SocialMedia — and with it off the lowercase forms concatenate — #socialmedia. Hashtags cannot carry spaces, so joining is the only way a phrase becomes one tag.',
        ],
      },
      {
        heading: 'Step by step: paste to tag set',
        paragraphs: [
          'Paste the post, caption or article into Your text. Suggestions appear live under Suggestions with a from-N-words note tying the list to the token count; every row shows the tag in mono type with its count and, for phrases, the number of words.',
          'Set Max suggestions to 10, 20 or 40, and flip CamelCase joins (#SocialMedia vs #socialmedia) to taste. Click the rows worth using; each click toggles it into the selection, and the Your selection (N) panel renders the tags as one space-separated block, in the order you clicked them — which is also the order they copy in.',
          'Under the block sit the two honest numbers: the total character count, including # and spaces, and the X budget line — X leaves N characters for the post body, or, past 280, over the X budget by N characters — drop a tag. Copy selection copies the block; Copy all suggestions copies every candidate; Clear empties the selection without touching your text.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'List length follows the text: 10 for a caption where a handful of tags is the habit, 40 for mining a long article where the top of the list is only the beginning. Both choices — the length and the CamelCase switch — are remembered, so a repeat visit starts where the last one ended.',
          'CamelCase is a readability decision, not a reach one: #SocialMedia parses at a glance and #socialmedia does not, and the letters are identical either way. Phrases cost more characters than single words but say more; a selection of long phrases burns the 280-character budget fast, and the budget line shows the cost as it grows rather than after the fact.',
          'Selection is manual on purpose: frequency ranking is evidence, not a decision, and the highest count is not automatically the tag you want on the post. Click-to-toggle rows keep you in the loop while the counting does the skimming.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Trending-tag sites rank by popularity data that has to be fetched from somewhere, which means your query travels and the ranking reflects a platform\u2019s metrics rather than your post. Manual skimming works for a short caption and fails at article length, where repetition is easy to miss. This page sits between: it reads only your words, ranks them transparently, and shows the counts so the ranking can be argued with:',
        ],
        list: [
          'Turn a finished caption into a tag set without leaving the tab',
          'Find the phrases a long article keeps repeating',
          'Keep a post and its tags inside the 280-character X budget together',
          'Extract rough keywords from any text on a machine where nothing can be installed',
          'Check, by count, which candidate tags actually have support in the text',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest boundary is the stopword list: it is English. Text in other languages gets counted but not filtered, so filler words can rank; the ranking is still frequency, but the noise floor differs by language. For English posts the filter does its job; for everything else, read the list before copying it.',
          'An empty suggestions panel has two usual causes. Too little text: phrases need a repeat, and a single short sentence may hold nothing that recurs. All filler: a text made of common English function words filters down to almost nothing. The panel\u2019s empty state says the same in shorter words — type or paste text, and suggestions appear live.',
          'Counting is exact, not clever: there is no stemming, so block and blocks rank separately, and a phrase must repeat in exactly those words. Casing folds for counting — Article and article are one token — but the tag renders with the most frequent original casing, so a text that mostly writes SEO keeps that spelling on the tag.',
          'Numbers-only tokens and one-letter tokens never appear, and the stopword list is fixed — it does not learn a niche, so a domain-filler word will rank and can simply be left unclicked. Selection lives in tab memory: clearing the text leaves the selection standing until you clear it, so a copy survives a re-paste.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Extraction runs entirely in this tab. The text never leaves the page and is never saved to this browser, not even as a draft — close the tab and it is gone. Only the two panel choices persist, under sow-hashtag-generator-settings-v1: the suggestion length and the CamelCase switch.',
          'Copy actions put tags on the clipboard and nowhere else. The sample ships with the page — nothing is fetched to show it — and the network tab shows nothing but the page itself, because the analysis has nothing to request.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Hashtag mechanics, briefly: a tag is the # plus the run of characters attached to it, no spaces allowed, and platforms match tags without regard to casing — #SocialMedia and #socialmedia carry the same letters, so the choice between them is readability. CamelCase exists because it is the only way to keep a multi-word tag legible once the spaces are gone.',
          'Counting, in plain language: no model, no scores, just arithmetic. Tokens are lowercased and counted, adjacency in the cleaned stream builds candidate phrases, and a threshold of two occurrences separates repeated phrasing from coincidence. Same text in, same list out — the tool is deterministic, which makes it a reliable keyword counter even when the tags are not the point.',
          'The 280 in the budget line is X\u2019s documented post length, and the check counts characters including the # marks and the spaces between tags, so the figure is the whole cost of the block. Bigram and trigram are the counting terms for two- and three-word phrases — the page uses plain words, but the idea underneath is the same one phrase search uses.',
        ],
      },
    ],
  },

  // --------------------------------------------------------- hashtag-remover
  'hashtag-remover': {
    lede: [
      'Hashtag Remover strips hashtags out of pasted text, live as you type, three ways: remove them entirely, keep the words and drop only the #, or move every tag to the end as one block after a blank line. A removed count, a list of the tags with their occurrence counts, and an optional URL strip round out the pass. The spacing around a removed tag is repaired rather than left as a hole, the removed count and the per-tag tally update live, and the result can be copied or downloaded as a .txt file.',
      'The hard part of this job is removing the right #-words and nothing else, and the tool\u2019s answer is a boundary rule stated on the page: a # only counts as a hashtag after a space, the start of the text or an opening bracket. That is exactly why example.com/#anchor and example.com/page#section keep their fragments and C# stays whole. An optional toggle strips http(s) and www. URLs as well, everything runs in this tab, and the text autosaves to this browser only, so an accidental reload keeps the work.',
    ],
    sections: [
      {
        heading: 'What Hashtag Remover is for',
        paragraphs: [
          'Captions travel. A post written for a tag-driven platform gets reposted to a newsletter, a blog, a print flyer or a context where tags read as clutter; comment exports get cleaned before analysis; archived posts get republished as plain prose. Every one of those jobs is deletion — but deletion with judgment about what counts as a tag.',
          'The judgment is the product. In example.com/#anchor the # marks a fragment inside a URL; in example.com/page#section it follows a letter; in C# it is part of a language\u2019s name; in ## it is noise. A blanket find-and-replace eats all four. This tool\u2019s rule — a hashtag\u2019s # must sit at a word boundary — spares them, and the rule is written on the page where you can check it against your own text.',
          'The built-in sample makes the point in one glance: two URLs with fragments survive, C# survives, and the real hashtags — some with trailing punctuation — do not.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Detection is one pattern, applied live: the # must follow the start of the text, whitespace, or one of (, [ and { — and the tag body is a run of characters that are not whitespace, not another # and not +. The body rule is why #a#b splits at the second hash and why a # glued inside a word never counts. Trailing sentence punctuation — periods, commas, exclamation and question marks, colons, quotes and closing brackets — is trimmed off the matched tag and left with the sentence, so #great! loses only #great and keeps its exclamation mark.',
          'The optional URL pass runs first, before hashtags, so a tag that only existed inside a removed URL cannot be counted twice. It matches http(s):// and www. addresses up to the next whitespace or quote, and it leaves bare domains such as example.com/page alone — the page says so rather than pretending the pass is wider than it is.',
          'Removal repairs the spacing instead of leaving holes: a tag sandwiched between spaces takes the space before it with it; a tag followed by one space eats that space; a tag preceded by a space and followed by sentence punctuation, a newline or the end of the text drops that space too — \u201cI love #coffee.\u201d becomes \u201cI love.\u201d, and a line never ends in a stray space before the full stop. In keep mode only the # disappears. In end mode the removed tags join after one blank line, in reading order, duplicates included — the tool moves, it does not editorialize.',
        ],
      },
      {
        heading: 'Step by step: paste to clean copy',
        paragraphs: [
          'Paste or type into Your text; the After (live) pane updates as you type. A first visit already shows the built-in sample, so the boundary rule is working in front of you before anything is pasted; Try a sample brings it back at any time.',
          'Pick what happens to the hashtags from the select labeled \u201cWhat happens to the hashtags\u201d: Remove entirely, Keep the word, drop the #, or Move hashtags to the end. Below it sits the optional switch: Also strip URLs (http(s):// or www.).',
          'Read the results line — N hashtags removed, plus M URLs removed when the toggle is on — then the Removed tags summary: X unique of Y occurrences, as chips with a ×count on each repeated tag; past 50 unique tags the rest fold into an and-N-more line. Copy result puts the cleaned text on the clipboard; Download .txt saves it as hashtags-removed.txt.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Remove entirely fits reposting and cleanup, where the tags have done their job. Keep the word, drop the # fits the middle case, where the words carry meaning — #newjob becomes newjob and the sentence still reads; note that the tag\u2019s own spelling survives, so #ThrowbackThursday becomes one long word rather than three. Move hashtags to the end fits formats that want tags gathered at the bottom, and doubles as a way to collect the tags a post used without copying them out by hand.',
          'The URL switch is off by default because it is a bigger hammer: it removes whole addresses, not fragments, and only addresses that announce themselves with http(s):// or www. On a link-heavy post destined for plain prose, on; on a post where the links matter, off.',
          'Duplicates are kept everywhere by design: the removed list counts occurrences, and end mode re-emits every occurrence in order. If a post says #sale four times, the tool reports four removals — the counting is the honest part, and deduplicating it would be the tool quietly editing.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'An editor\u2019s find-and-replace with a naive pattern is the obvious rival, and it fails exactly where this tool is careful: it eats URL fragments, eats the # out of C#, and repairs no spacing afterward. Doing it by hand works for three tags and fails at forty. The tool\u2019s version is live, counted, and changes nothing until you copy the result out:',
        ],
        list: [
          'Repost a caption to a context where tags are not wanted, spacing intact',
          'Clean comment or post exports before counting or analysis',
          'Keep URL fragments and strings like C# whole while stripping real tags',
          'Turn tag-heavy prose back into sentences with keep-word mode',
          'Collect the tags a post used, in order, with end mode',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest trade is narrowness. The boundary rule is deliberately conservative, so unusual tags — a # followed directly by punctuation, a tag made entirely of symbols — may be left alone rather than guessed at. Conservative detection is the same property that protects C# and URL fragments; the two come as a pair.',
          'Three edges are worth knowing before arguing with a result. A # glued to a letter before it — a#b — never counts, because the rule demands a boundary. A + ends a tag: #c++ is read as #c with the plus signs left behind. And the URL pass matches only http(s):// and www. forms; bare domains such as example.com/page are left alone, stated on the page where the toggle is.',
          'The removed-tags chips cap at 50 unique tags for readability, with the remainder folded into a single and-N-more line — the count above the chips stays complete, so nothing is lost from the tally. Punctuation handling follows the sentence, not the tag, which is what lets the cleaned text keep its exclamation marks and question marks where they belong.',
          'Line endings arrive normalized — Windows CRLF folds to LF once on ingestion — and the text autosaves as you type, so a reload resumes rather than resets. If the After pane looks identical to the input, the likeliest causes are the boundary rule protecting something expected to go, or the mode set to Keep the word, drop the #, where only the hash disappears.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Everything runs in this tab — nothing is transmitted or logged anywhere. The text autosaves on this device, a localStorage draft under the key sow-hashtag-remover-draft-v1, so an accidental reload keeps it; the mode and the URL toggle persist separately under sow-hashtag-remover-settings-v1.',
          'Copy and download are local operations: the clipboard gets the cleaned text, the disk gets hashtags-removed.txt, and the network tab shows nothing but the page itself. The built-in sample ships with the page — nothing is fetched to demonstrate the boundary rule.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Hashtag conventions, briefly: on the platforms that use them, a tag runs from the # to the next whitespace, which makes the body rules here generous on purpose — hyphens, underscores and digits can all ride inside a tag, and everything except whitespace, another # or a + belongs to it. Casing is preserved exactly as typed in every mode.',
          'The # character does three different jobs in ordinary text, and the boundary rule is what separates them: page fragments in URLs, language names like C#, and actual hashtags. The tool only claims the third, and only when the # sits where a hashtag\u2019s # would sit — after whitespace, at the start, or after an opening bracket.',
          'Trailing punctuation is a writing convention more than a platform one: people write #great! where the exclamation mark ends the sentence, not the tag. Treating that punctuation as the sentence\u2019s property is what lets keep-word and end modes produce text that still reads correctly — and it is why the removed list shows the tag without the punctuation it borrowed for the match.',
        ],
      },
    ],
  },
}
