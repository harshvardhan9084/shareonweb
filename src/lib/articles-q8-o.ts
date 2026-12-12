import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch O — ocr-studio, citation-generator, grammar-studio,
// flashcards, quiz-generator, math-solver. Depth pattern: what it is, how it
// works in this tab, step-by-step, choosing settings, when it beats the
// alternatives, honest limits, where your content goes, details worth
// knowing. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_O: Record<string, AppArticle> = {
  // ------------------------------------------------------------ ocr-studio
  'ocr-studio': {
    lede: [
      'OCR Studio turns pictures of words back into words, and it does the reading on this device: photos of book pages, screenshots, whiteboard snapshots and scanned PDFs all come back as selectable, copyable text. The reader is Tesseract, a trained OCR engine compiled to WebAssembly, running inside this tab — with twelve languages to pick from, combinable for mixed-language pages, and a preprocessing panel that can steady a faint scan before the engine reads it.',
      'The engine and its language files download once from a CDN and are cached by the browser; after that one-time fetch, nothing about your documents travels anywhere. Images are decoded here, PDF pages are rendered here, and recognition runs here, with progress percentages reported by the engine itself. Results are labelled file by file and page by page, counted in words and characters, and everything exports as plain text — copy per file, copy everything, or download the whole extraction as a .txt.',
    ],
    sections: [
      {
        heading: 'What OCR Studio is for',
        paragraphs: [
          'The everyday jobs are all retrievals: pull the quote you photographed from a library book, lift a serial number or an error message out of a screenshot, digitise a printed letter someone handed you, or turn the first pages of a scanned PDF into text you can search and edit. Retyping is slow and error-prone; OCR is the shortcut, and the output here is plain text ready to paste wherever the words need to go.',
          'Language is where OCR usually breaks, so the language shelf is the first control on the page: English, Spanish, French, German, Italian, Portuguese, Dutch, Russian, Arabic, Hindi, Japanese and Simplified Chinese. Languages combine — English plus Hindi for a page that mixes both — and each language model downloads once, about 10–15 MB, and stays cached afterwards.',
          'Scanned PDFs are handled as documents, not as one flat image: the first eight pages are rendered and read one by one, and every page of text is labelled and counted separately.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The first run loads tesseract.js, which arrives in its own chunk and fetches the OCR engine core and the language models you picked from a CDN. The page is honest about the wait: the status line walks through loading the engine, starting it and loading language data, and a note under the drop zone says the download happens once — afterwards the browser cache serves it.',
          'Images then take the shortest path: the file is decoded with the browser\u2019s own image decoder, camera orientation respected, drawn onto a canvas with the longest edge capped at 2,600 pixels so a 50-megapixel photo cannot exhaust the tab\u2019s memory, and handed to the engine. PDFs take the paper route: pdf.js renders each page at double scale onto a white background — scans may carry transparency the engine cannot read — and the engine recognises the rendered canvas directly. Rendered pages declare 300 DPI so the engine does not have to guess.',
          'One worker runs per scan and files are processed one at a time, so memory stays flat even with a pile of documents queued. The progress bar during recognition is the engine\u2019s own percentage, not an animation: when it says 40%, 40% of the page has been read.',
        ],
      },
      {
        heading: 'Step by step: drop to download',
        paragraphs: [
          'Pick the languages first, then drop files onto the zone — or use the file picker. It takes PNG, JPG, WebP, BMP, TIFF and PDF, several at once, and reads them one by one; a new drop starts a fresh run. While the scan is on, the working area names the exact file and page in flight — file 2 of 5, page 3 of 8 — with the engine\u2019s percentage underneath, and a Cancel button stops the run; the files scanned before the stop stay on screen.',
          'Results stack up as cards: one per file, labelled Image or PDF with its page count, size, word and character counts. PDF results are sectioned page by page. Copy grabs one file\u2019s text, Copy all joins everything, and Download .txt writes the whole extraction — per-file and per-page markers included — to a file named after the first document.',
          'If you change languages or toggles afterwards, the page notices: a line appears saying the settings changed and pointing at the Re-run with current settings button, which rescans the queued files without a re-drop.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Languages are a trade the page states plainly: more of them mean slower scans and bigger first-run downloads. A combined set earns its keep on genuinely mixed pages; a single language reads a single-language page faster and with fewer misreadings. Leaving every chip unselected does not fail the run — English steps in, and a small notice says so for as long as that run\u2019s results are on screen.',
          'The preprocessing panel — grayscale, contrast boost, binarize at threshold 140 — is off by default, with the page\u2019s own guidance on the label: it helps faint or low-contrast scans and can hurt clean ones. Grayscale strips colour noise, the contrast boost pushes midtones apart, and binarize snaps every pixel to pure black or white for the starkest photocopies. When any toggle is on, a small preview shows the most recent image with the filters applied.',
          'Toggling never rescans by itself. The preview caption and the settings-changed notice both point to the same button: Re-run with current settings.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Upload-based OCR sites read your documents on someone else\u2019s server; phone apps want installs, permissions and subscriptions; desktop suites are heavy and licensed per machine. This page fits the jobs where the document is personal and the machine is not yours to install on:',
        ],
        list: [
          'Pull a quote or a reference out of a photographed book page',
          'Lift text from a screenshot into notes or a bug report',
          'Read the first pages of a scanned PDF before deciding how to file it',
          'Recognise a Hindi, Japanese or Arabic page on a school or work computer where nothing can be installed',
          'Run one preprocessing pass over a faint scan and compare the readings',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Tesseract reads print, not handwriting: cursive notes come back as noise, while typeset and cleanly printed text is its home ground. The scan\u2019s quality decides the rest — skewed, faint or low-contrast pages read poorly, and the page says so in its own device note: straighten and brighten the scan for better text. When a page\u2019s recognition confidence lands below 60%, the card says so, with the number, and repeats the advice.',
          'Empty results get an honest line instead of silence: no text found — the page may be blank, or the scan too faint, skewed, or low-contrast for the selected languages. Files the browser cannot decode are named and refused: PNG, JPG and WebP always work, TIFF and some BMP files do not, and the error tells you to convert and retry. Encrypted or corrupted PDFs are refused the same way, with the reason.',
          'PDFs stop at eight pages — the result card says it scanned the first 8 of N and to split the PDF and run the rest. And the first run depends on the network for exactly one thing: the engine download. If it drops, the error says so, notes that nothing was uploaded, and asks you to try again once the connection is back.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'There is no upload code on the page: images and PDFs are decoded, rendered and read entirely in this tab, and the browser\u2019s network log will show nothing but the one-time engine and language download. The documents, their text and the results live in the tab and disappear when you close it.',
          'What persists is the panel, not the payload: your languages and preprocessing toggles autosave in this browser so the next scan starts where the last left off. The files and their extracted text never do.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Skipped files are counted, not smuggled: if a drop mixes readable files with things the browser cannot open, the result header says exactly how many of how many were skipped. Clipboard access, when the browser blocks it, produces its own instruction: select the text below and copy it manually.',
          'The downloaded .txt keeps the structure: each file gets a marker line, PDF pages get page numbers, and blank lines separate them — so a multi-file run reads like a transcript rather than one undifferentiated blob. The word and character counts on every card are computed from the actual extracted text.',
          'Two numbers explain the engine\u2019s behaviour more than any setting: the 2,600-pixel edge cap, which protects the tab\u2019s memory on huge photos while still reading like paper to the engine, and the 60% confidence line, which is the page\u2019s way of telling you when a sharper scan is worth another try.',
        ],
      },
    ],
  },

  // ---------------------------------------------------- citation-generator
  'citation-generator': {
    lede: [
      'Citation Generator formats references the way the style guide actually asks: APA 7th, MLA 9th, Chicago 17th (author–date) and IEEE, across websites, books, journal articles, news pieces and videos. Each style\u2019s real rules are implemented — initials versus full names, et al. thresholds, what gets italicised, when access dates appear, how DOIs and URLs are handled — and the in-text form sits next to every full citation.',
      'The whole formatter is local code: the citation rebuilds itself on every keystroke, italics in place, and nothing you type is sent anywhere. Build a bibliography as you go — IEEE numbers itself by list position, APA, MLA and Chicago sort alphabetically — then copy one entry, copy the whole list, or download it as a .txt. The draft autosaves in this browser, so a reload does not lose the list.',
    ],
    sections: [
      {
        heading: 'What the Citation Generator is for',
        paragraphs: [
          'References have a grammar of their own, and every course imposes a different dialect: APA abbreviates given names to initials and wants the year up front, MLA inverts only the first author and quotes article titles, Chicago (author–date) asks where a book was published, IEEE numbers everything. Getting these details right by hand is slow and easy to fumble; this page does the arithmetic.',
          'Five source types cover the usual canon: a website page, a whole book, a journal article, a news story and a YouTube video. The form shows only the fields the type needs — a website asks for the site name and your access date, a journal asks for volume, issue and pages, a video asks for a timestamp — and a note under the picker explains what each type is.',
          'The in-text form matters as much as the list entry, so it is printed alongside the full reference: the parenthetical for APA, MLA and Chicago, the bracketed number for IEEE, computed from the same fields you just filled.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'Underneath, the tool is one pure function: a style, a source type and your fields go in, a formatted citation comes out. There is no network code on the page — no lookup, no autofill, no database of papers. The citation rebuilds itself live as you type, which means what you see is always exactly what your fields produce, and every quirk on screen traces to a rule you can check against the style guide.',
          'The rules are the real ones. Author lists invert, abbreviate and join per style: APA keeps the first nineteen of a twenty-one-author paper and ellipses the middle, MLA switches to et al. at three authors, Chicago at eleven, IEEE beyond six. APA and Chicago spell months out; MLA and IEEE abbreviate them, September to Sept. included. Journal names and book titles italicise on the page; MLA quotes article titles instead.',
          'Copies and downloads are plain text, so the italics you see on screen are the map for what to re-apply in your document — the styling tools in a word processor own the final look.',
        ],
      },
      {
        heading: 'Step by step: fields to bibliography',
        paragraphs: [
          'Pick the style tab — APA 7th, MLA 9th, Chicago 17 or IEEE — then the source type. The form reshapes itself: a website shows page title, site name, publisher, date, URL and an access date that defaults to today; a journal shows volume, issue and pages; a video shows platform and timestamp, and fills the YouTube container for you when you have not typed one. Authors go in as first and last name rows — Add author for each extra one, typed as given, because each style inverts them its own way.',
          'The citation builds itself in the panel below as the fields fill, italics included, with the in-text form on its own line underneath. Small hints appear while the entry is thin — no year yet, no URL, missing container — phrased as advice, not blockers.',
          'When the entry looks right, press Add to list. The bibliography section counts the entries, orders them, and offers Copy all, a .txt download and Clear. Load sample, at the top, restores two formatted APA entries to show the shape of a finished list.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The style choice is usually made for you by the course; the page\u2019s job is the details inside it. APA prefers a DOI for journal articles when one exists — type it into the DOI field and it becomes an https://doi.org/ link, taking precedence over the URL. MLA prints no period after a DOI or URL and adds an access date to websites, news and videos. Chicago wants the publication city for books and prints an access date mainly when the source itself carries no date. IEEE replaces author\u2013year in text with bracket numbers — [1] — and the list below assigns the real numbers by position.',
          'Missing fields degrade gracefully rather than breaking: an APA entry with no year prints (n.d.) in the reference and the in-text form, a no-author entry moves the title to the front, and page ranges get p. or pp. with an en dash between the numbers. An edition typed as 2nd comes out as 2nd ed.',
          'The video type treats the channel as the author — the label changes to Channel or author — and a timestamp in the video fields appears in the in-text citation, the way timestamped references are meant to work.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Auto-citing sites promise magic: paste a URL and a reference appears. What appears is often plausible and wrong — a wrong year, the wrong author order, a container invented from the page title. This page takes the opposite deal: the facts stay yours to enter and verify, and the tool does what machines do reliably — the style arithmetic. That fits:',
        ],
        list: [
          'A single reference in the exact style a form or journal asks for',
          'A bibliography built a source at a time while you read, not reconstructed the night before',
          'Switching styles without retyping — change the tab and the same fields re-format',
          'Getting the in-text form right while drafting, not just the list entry',
          'Working on a university machine or a phone, where nothing is installed and nothing is logged in',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The tool formats; it does not verify. No field is checked against the real world — a mistyped year prints faithfully, and no lookup exists to catch it. The hints are the safety net: up to three gentle lines at a time, noting a missing title, a missing container, a journal without a volume, an APA entry with no year that will print (n.d.), or a website with no URL — each phrased as what will happen rather than as an error.',
          'Two behaviours worth knowing before they surprise you. The list keeps citation order only while every entry in it is IEEE; once another style joins, the list sorts alphabetically, which is the correct behaviour for the other three. And entries cannot be edited after they join the list — fix the fields, add the entry again, and use Clear when the list needs pruning.',
          'A reload brings everything back: the style, the source type, the fields and the whole list autosave in this browser. Clear all, the two-step button, wipes it all on purpose; Load sample restores the demo entries if you want the shape back.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Nothing is sent anywhere: the formatter is pure local code, and the page has no upload path at all. The source details, the working form and the bibliography list autosave to this browser\u2019s local storage (key sow-citation-v1) so a reload keeps your work — they stay on this device, and Clear all erases them.',
          'The .txt download is generated in this tab too, from the same list on screen. No account, no server-side history, no record of what you cited anywhere but this browser.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'A handful of the implemented rules, for the curious: page ranges print with an en dash and take pp. when they span, p. when they do not; APA italicises the journal volume along with the journal name; MLA 9 orders journal elements volume, issue, year, then pages; Chicago sets the issue number in parentheses after the volume; IEEE closes a journal entry with doi: or, failing that, [Online]. Available: and the URL.',
          'Twenty-one or more authors trigger APA\u2019s ellipsis rule; a name typed into the last-name field alone stands in for organisations and channels; and an empty author plus an empty title is the only state the formatter refuses outright — every style needs at least one of them, as the first hint says.',
        ],
      },
    ],
  },

  // -------------------------------------------------------- grammar-studio
  'grammar-studio': {
    lede: [
      'Grammar & Paraphrasing Studio offers five edits with contracts you can hold it to: Fix grammar corrects grammar, spelling and punctuation and deliberately moves nothing else; Standard, Formal, Simple and Concise rewrite the text in the register you pick while keeping every fact and claim exactly as you made them. Word counts on both panes, and a shorter-by percentage for Concise, show what the edit actually did.',
      'The text goes to the AI gateway once per run, capped and metered, and is never stored; the free daily quota sits on a live meter with its midnight-UTC reset. You paste, run, and compare two panes side by side, then copy or download what you keep. The input cap — 24,000 characters — is printed on the page next to the counter, and each mode\u2019s promise is printed next to the mode.',
    ],
    sections: [
      {
        heading: 'What Grammar Studio is for',
        paragraphs: [
          'Two different jobs share this page. The first is correction: a draft that says what you mean but stumbles on the way comes back with the grammar, spelling and punctuation fixed and nothing else touched. Your voice, your structure and your word choices stay; only the errors move.',
          'The second is register: the same paragraph made Formal for an application, Simple for a non-expert reader, Concise when it runs long, or Standard when it is merely muddy. The paraphrase modes are bound to a no-new-facts contract — the model is instructed to keep every fact and claim exactly, without adding new ones — so the edit cannot quietly invent.',
          'Typical stops: an email before it is sent, a paragraph of a report, an application letter, an explanation that has to survive a non-expert audience. The input box names its own expectations: paste the draft — an email, an application, a paragraph of a report.',
        ],
      },
      {
        heading: 'How a run works',
        paragraphs: [
          'A run is one request to /api/ai/grammar carrying your text and the chosen mode. The instruction sent with it is explicit about the contract: fix mode corrects grammar, spelling and punctuation only, keeping meaning, voice, formatting and vocabulary exactly unless a word is outright wrong; the paraphrase modes rewrite in the requested style with the same meaning and no new claims; and the output is only the resulting text — no preamble, no commentary, no quotation marks around it. The reply is expected to match your input language.',
          'Before any provider is involved, the gateway caps the input at 24,000 characters, so a run costs a bounded amount no matter what is pasted. Refusals are honest and specific: the daily quota used up names the midnight-UTC reset, a burst of runs says to try again shortly, and a busy moment says exactly that. Each run gets ninety seconds before the client stops waiting.',
          'The result lands in the right pane with a Via line naming the model and provider that produced it — provenance you can read, not guess. While a run is in flight, the result pane says Editing…, so the wait has a shape instead of a frozen field.',
        ],
      },
      {
        heading: 'Step by step: paste to copy',
        paragraphs: [
          'Pick a mode chip; the blurb underneath states exactly what it will and will not do. Paste the draft into Your text — the paste button beside the label saves a trip to the clipboard menu — and watch the counter: characters out of 24,000, word count alongside, and a red nudge to trim when you are over.',
          'Press Fix the text or Paraphrase — the button relabels itself to match the mode — or press Ctrl+Enter, Cmd on a Mac. Eight characters of text is the minimum for the button to wake up, and the counter makes that visible as you paste. The result pane fills with the edited text, its own word count and, for Concise, the percentage shorter.',
          'Compare the panes, then Copy the result or Download .txt as edited-text.txt. Clear all resets the text, the mode and the saved result in one press.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The mode is the only setting, and the blurbs are the honest spec: Fix grammar corrects grammar, spelling and punctuation — nothing else moves; Standard wants clearer sentences at the same register and length; Formal produces the professional register for emails, applications and reports; Simple puts things in plain words a non-expert understands; Concise cuts filler and redundancy, aiming at roughly half the length.',
          'Match the mode to the damage. A text that is merely wrong stays in Fix; a text that is correct but heavy goes to Concise; a text a reviewer called unfriendly goes to Formal. The chips behave as a radio group — one mode at a time — and the blurb underneath follows the selection. Switching chips never re-runs anything: the next run uses the new mode on whatever sits in the input pane.',
          'The shorter-by figure for Concise is computed from the actual word counts of the two panes, so it reports what happened rather than promising what will. If Concise comes back nearly the same length, the text was already tight; the number says so.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'The big checker suites sell subscriptions and underline; this page states its contract, meters its quota and forgets the text. What it does not do matters too: no red-pen markup, no suggestion cards to click through — the whole edited text comes back at once, ready to compare and paste. That shape fits:',
        ],
        list: [
          'An email or application that must read clean, not annotated',
          'A paragraph that needs a register change without new facts creeping in',
          'A long draft cut down to the point, with the percentage to prove it',
          'A quick fix on a machine where nothing can be installed',
          'Jargon-heavy notes turned into plain words for a mixed audience',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The cap is 24,000 characters, printed beside the live counter; over it, the counter turns red and asks you to trim. Below eight characters the run button stays disabled. The free quota is 25 runs a day per IP, shared across every AI tool on the site, with a burst limit of 8 per minute; the meter tracks the daily count and the reset lands at midnight UTC.',
          'When a run fails, the error line says why and nothing is lost: the draft and the last result autosave in this browser, so a reload brings the panes back and the failed run can simply be retried. A quota refusal names the reset; a burst refusal suggests a short wait; a stalled provider ends at the ninety-second timeout rather than an endless spinner. Retrying is just pressing the button again: the error itself never lodges in the draft.',
          'One behavioural limit to expect: Fix mode is conservative by instruction. If the draft needs restructuring — reordered paragraphs, merged sentences — that is paraphrase work; pick Standard or Concise rather than expecting the grammar pass to rebuild the text.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The text travels to the AI provider once per run to be edited; the answers make one stop at ShareOnWeb\u2019s server on the way, and nothing is stored there — no database, no logs with content. The provider is used to build the answer and that is all.',
          'In this browser, the input, the chosen mode and the last result autosave (key sow-grammar-v1) so a reload does not lose them; Clear all wipes all three. The Via caption is session-only by design, so a reloaded result never carries a stale model name.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The page loads with a short broken sample — a report with mismatched verbs and a missing figure — so the difference between the panes is visible before you paste anything. A setup card above the meter explains the gateway once at the top of the tool, and the Result label records which mode produced what is shown, even after you have switched chips.',
          'Both panes carry live word counts, so the cost of Formal or the saving of Concise is visible without counting. The output is plain text, deliberately free of preamble and markdown fences, ready to paste into an email, a form or a document. What the meter shows comes from the rate-limit headers the gateway sends with every run.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- flashcards
  flashcards: {
    lede: [
      'AI Flashcard Generator turns study material into cards that test recall: questions are specific and unambiguous, answers are brief and self-contained, and the deck is asked to cover the whole material rather than mining the first paragraph. Cards flip in place, shuffle for revision order, and a known/again pass re-queues the cards you missed until every one is retired.',
      'Notes land on this device first — TXT, MD, DOCX and PDF are read in the browser — and only the extracted text travels, once, to the AI gateway to become cards; nothing is stored. The deck exports as CSV with a Question,Answer header that Anki imports directly, and the whole draft autosaves in this browser so a reload hands the deck back. Choose 6 to 24 cards per run before you press the button.',
    ],
    sections: [
      {
        heading: 'What the Flashcard Generator is for',
        paragraphs: [
          'Re-reading feels like studying and rarely is; recall is what sticks. This page exists to convert the material you already have — lecture notes, a chapter, definitions, a formula sheet — into the question-and-answer form that forces recall, without an evening of card-making by hand.',
          'The deck stays on the page to be used, not just delivered: cards flip in place for a first pass, the known/again sort runs a proper drill — Again sends a card to the end of the deck for another pass, Known retires it — and a round-complete notice lands when every card is retired. When you want the deck in Anki or any other spaced-repetition app, the CSV export carries it over intact.',
          'The study marks live in the tab; the deck itself is the durable thing.',
        ],
      },
      {
        heading: 'How notes become cards',
        paragraphs: [
          'Drop a file and the reading happens here: TXT and MD are read directly, DOCX goes through a document reader in the browser, and PDF pages are stripped of their text layer page by page with pdf.js, first 25 pages. The extracted text lands in the study-material box, capped at 24,000 characters — longer documents keep their first 24,000. A file that yields too little text gets a straight answer: too little to study from, and if it is a scan, run it through OCR Studio first.',
          'One request to /api/ai/flashcards then carries the text and your card count. The instruction set is specific: questions that test real recall, specific and unambiguous; answers brief and self-contained, never pointing at the card above; the whole material covered evenly, concepts preferred over trivia; and the output a strict JSON array — no fences, no commentary.',
          'The parse on this side is defensive: fences stripped, the JSON array located, pairs kept only when both sides are non-empty strings. What survives is the deck.',
        ],
      },
      {
        heading: 'Step by step: notes to deck',
        paragraphs: [
          'Drop your notes — the zone says TXT, MD, DOCX, PDF, one file at a time — or paste the material straight into the box, at least 80 characters of it, while the page reports Reading the file on this device… Choose the deck size from the Cards menu: 6, 8, 12, 16, 20 or 24. The material box names what belongs in it: a chapter, lecture notes, definitions, a formula sheet — anything you need to memorize.',
          'Press Make flashcards — Ctrl+Enter works too. The old deck clears as the new one generates; when it lands, the header counts the cards and says tap a card to flip. Each card carries its number on both faces — Question · card 4 on one side, Answer · card 4 on the other — so even a shuffled drill has an order to argue with. Flip through a first pass, then press Shuffle for a fresh order: the display re-orders, the deck itself stays canonical so exports match what was generated.',
          'Switch on Known/again sort to drill: Known and Again buttons appear under each card, a counter line tracks Known, Again and Left, and Reset sorting restores the deck when a round ends. Flip all back returns every card to its question side in one press. Copy list hands over the deck as numbered text; CSV (Anki-ready) downloads flashcards.csv; Clear all wipes material and deck.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Deck size is the one knob before the run, and it maps to coverage: the model is instructed to cover the whole material evenly, so more cards spread the same notes thinner and reach the details, while fewer cards stay on the concepts. A definition sheet earns a bigger deck; a single lecture\u2019s core ideas earn a small one.',
          'After the run, two study styles are on offer. Plain flipping is a read-through: tap, think, flip, self-judge. Known/again sort is a drill with stakes — again-cards re-queue to the end until they stick, and the round is done only when everything is Known.',
          'Shuffle serves the second style: revision order without reordering the source of truth. Both the shuffle and the marks are session state — a reload restores the deck as generated, which is the honest baseline to export from.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Making cards by hand takes an evening per subject; chatbots answer but leave you copying results into a spreadsheet; big flashcard sites want accounts before export. Here the deck and the drill live in one tab, and the export is one click. It fits:',
        ],
        list: [
          'Exam revision from notes you already trust',
          'A quick deck from a chapter before a seminar',
          'An Anki-ready CSV without retyping a single card',
          'A drill session on a shared or locked-down computer',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The text cap is 24,000 characters; PDFs give up their text layer for the first 25 pages, so longer documents need splitting or a second run with the later pages pasted in. Scanned PDFs and photographed notes carry no text layer at all — the too-little-text error points them at OCR Studio, which reads the images on this device before the text comes here.',
          'The model is asked for strict JSON, and most runs comply. When one does not, the page refuses to improvise: the raw output is shown in a box saying the model did not return clean cards this time, that nothing was lost, and to press the button again for another take. No fake cards are ever rendered from a broken reply.',
          'The run shares the site-wide AI quota — 25 a day per IP across all AI tools, burst-limited, resetting at midnight UTC — and gets ninety seconds before the client stops waiting. A failed run costs the attempt, not the material: the text box keeps your notes.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The file you drop is read entirely in this browser; only the study text travels, once, to the AI gateway to generate the cards, and it is never stored on any server. The cards come back as text, are parsed here, and live in the tab.',
          'What persists is the draft in this browser\u2019s local storage (key sow-flashcards-v1): the material, the chosen count and the generated deck survive a reload and stay on this device. Clear all wipes them, and it writes the empty draft into storage too, so a reload cannot resurrect the sample — a true blank slate. Shuffle orders and known/again marks are deliberately never saved; export the CSV to keep the deck anywhere else.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The flip itself is a three-dimensional turn — the answer face rotates in from behind the question — which reads as a card, not a toggle. The CSV is shaped for the job: a Question,Answer header, every field quoted with embedded quotes doubled, and a byte-order mark at the front so spreadsheet applications open it cleanly. The registry\u2019s promise holds — the file imports straight into Anki.',
          'Copy list hands you the deck as numbered text — the question, the answer indented beneath — for pasting into notes or a document. Load sample restores a photosynthesis deck generated from a short passage, the fastest way to see what a good card looks like before trusting your own material.',
          'A new generation resets the flip state, the shuffle and the study marks, so the tab never mixes one run\u2019s marks with another run\u2019s deck. The Via line under the deck names the model and provider of the run that produced it.',
        ],
      },
    ],
  },

  // --------------------------------------------------------- quiz-generator
  'quiz-generator': {
    lede: [
      'Quiz Generator turns your own notes into a multiple-choice quiz you take on the spot: paste a chapter, lecture notes or definitions, choose how many questions and how hard, and the quiz comes back — four options each, with distractors drawn from the material\u2019s own near-misses rather than joke answers. Submit and the score arrives with an explanation for every question.',
      'The material is read on this device first — TXT, MD, DOCX and PDF — and only the extracted text travels, once, to the AI gateway to become questions; nothing is stored, and the quiz itself lives in your tab. Take it in the page, print a clean answer key for the person marking, or export the whole quiz as CSV for any quiz app. The draft autosaves in this browser, picks and score included.',
    ],
    sections: [
      {
        heading: 'What the Quiz Generator is for',
        paragraphs: [
          'A quiz is the honest form of revision: it either retrieves the answer or it does not, and the misses show exactly where to re-study. This page makes quizzes from material you already possess — which makes it the tool for a student who wants testing rather than another summary, and for a teacher or tutor who wants a quick class test keyed to the notes the class actually received. The questions are instructed to come from the notes and only the notes; no outside material is invited in.',
          'The output is deliberately conventional: multiple choice, four options, one correct, one line of reasoning per question. That shape travels well — the CSV carries the quiz into learning platforms and quiz apps — and it prints as a paper with a separate answer key. The score itself is computed in the page, the moment you submit: your picks checked against the answer index, nothing sent anywhere to be marked.',
        ],
      },
      {
        heading: 'How the quiz is built',
        paragraphs: [
          'A dropped file is read here first: TXT and MD directly, DOCX through the in-browser document reader, PDF page by page with pdf.js for the first 25 pages. The extracted text fills the study-material box, capped at 24,000 characters; a file with too little text is told so, with the scan pointed at OCR Studio.',
          'One request to /api/ai/quiz carries the text, the question count and the difficulty. The instruction set is specific about what a good question is: stems specific and self-contained, exactly four options, exactly one correct, distractors that are plausible near-misses from the material rather than jokes, the material\u2019s own language and terminology kept, and a one-sentence explanation of why the answer is right. The reply must be a strict JSON array or nothing at all.',
          'The client parses defensively: a question counts only with a stem, exactly four non-empty options and a valid answer index. If a run comes back untidy, the raw text is shown and you regenerate — fake questions are never rendered from a broken reply.',
        ],
      },
      {
        heading: 'Step by step: notes to score',
        paragraphs: [
          'Drop your notes or paste them — at least 80 characters — while the page reports Reading the file on this device… Set Questions to 5, 8, 10, 15 or 20, and Difficulty to Easy, Medium or Hard. Press Generate quiz. The material box states what belongs in it: a chapter, lecture notes, definitions — the material the quiz should come from.',
          'The quiz renders as a list: each question with options lettered A to D, picked by clicking. The Submit answers button counts your picks — (7/10) — and stays disabled until at least one is chosen. Submitting locks the options and marks them: the correct option highlighted, a wrong pick marked red, an unanswered question prefaced Not answered.',
          'The score banner leads with the number and a verdict — clean sweep on a full score, solid with a nudge to read the explanations from sixty per cent up, and re-study the weak parts below that. Every question carries its explanation underneath, win or lose. After submitting, CSV (for any quiz app) and Print answer key appear; Clear all resets everything, saved quiz included.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Count and difficulty are the two dials, and both sit beside the material box, so the shape of the paper is decided without scrolling away from the source. The level travels into the prompt as an instruction: create N multiple-choice questions at easy, medium or hard difficulty. Medium is the default and the sensible first run; easy suits a first pass over new material; hard is for the week before the exam, when near-miss distractors earn their keep.',
          'More questions spread coverage thinner across the material; fewer go deeper per topic. The material box itself is capped at 24,000 characters — a whole chapter usually fits; a whole textbook does not.',
          'The pickers open with their defaults loaded — ten questions at medium — so a first run can go out untouched. The take-the-quiz loop needs no settings: change a pick as often as you like before submitting, and the counter keeps up. After submission the quiz is frozen by design — generate a fresh one rather than retaking the same questions. A new generation clears the old paper first: questions, picks and submitted state reset before the request goes out, so two quizzes never blend.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Worksheet builders want uploads and accounts; chatbots write quizzes you then grade by hand; printed banks never match your syllabus. Here the notes set the scope, the scoring is instant, and the key prints itself. It fits:',
        ],
        list: [
          'Self-testing before an exam, with explanations for every miss',
          'A tutor building a check-for-understanding from the class notes',
          'A printable quiz with a separate key for a study group',
          'A CSV import for a learning platform, without retyping',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 24,000-character cap is the material ceiling, and the counter turns red over it. Dropping a document while an older quiz is on screen replaces it cleanly — reading the file resets the questions, picks and score of the run before it. Scanned pages carry no text layer, which surfaces as the too-little-text error — the fix is OCR Studio, which reads the images locally before the text comes here. PDFs beyond 25 pages give up only their first 25; paste the rest.',
          'Untidy model output never becomes fake questions: the raw text lands in a box saying the model did not return a clean quiz this time, that nothing was lost, and to press the button again for another take. The run shares the site-wide AI quota — 25 a day per IP across all AI tools, with a per-minute burst, resetting at midnight UTC — and gets ninety seconds before the client stops waiting.',
          'Because the whole quiz state autosaves — picks and score included — a reload returns you to the exact moment you left: mid-quiz or submitted, whatever it was. Clear all is the deliberate reset.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Files are read on this device first; only the extracted text travels to the AI provider, once, to become questions — the answers make one stop at ShareOnWeb\u2019s server on the way, and nothing is stored there. The quiz, your picks and the score live in this tab.',
          'The draft persists in this browser\u2019s local storage (key sow-quiz-generator-v1) so a reload keeps the material and the quiz state; Clear all wipes both, picks and score included. The CSV and the printed key are how the quiz leaves the device — both are generated here.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The printed answer key is a separate sheet, not a screenshot of the page: question numbers, stems, the correct option marked, and the one-line why — headed for the person marking the quiz, not the one taking it, with saving as PDF handled by the browser\u2019s print dialog. On screen the key sheet stays hidden.',
          'The CSV carries seven columns: Question, Option A through D, Correct (the full text of the right option) and Explanation. When the model omits a why, the parse fills in a neutral default — the correct option is highlighted — so no question exports blank.',
          'The Via line under the quiz names the model and provider that wrote it; after an untidy run, the raw-output box carries the same caption, so the provenance of even a failure is on the record.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ math-solver
  'math-solver': {
    lede: [
      'Math Solver answers the problem you paste with the working shown: an equation, a percentage calculation, a ratio, or a word problem in plain words comes back solved step by step, each step with a short reason, ending in a final answer on its own line and a quick verification where one is cheap. Quick mode skips the steps when you only need the result.',
      'One request goes to the AI gateway — the problem text, the answer style, an optional level — and nothing is stored. Photographed or scanned homework has an honest chain: OCR Studio turns the image into text right here in the browser, then the text travels once. The solver runs on the same free daily quota as every AI tool on this site, with the meter on the page keeping the count.',
    ],
    sections: [
      {
        heading: 'What the Math Solver is for',
        paragraphs: [
          'Homework help at the point of being stuck: the equation that will not resolve, the discount problem that keeps coming out negative, the shopkeeper profit-and-loss word problem with a twist in the last line. The range is the everyday one — algebra, arithmetic, percentages, ratios and word problems, typed or pasted, symbols or sentences. The solver\u2019s value is the working, not just the number — each step arrives with a short reason, so the answer can be checked, learned from, and defended in a teacher\u2019s words rather than copied blind.',
          'Input accepts anything you can type: symbols — Solve for x: 3x + 7 = 22 — or plain sentences, like a shirt that costs ₹800 after a 20% discount. Word problems in your own language stay in it: the instruction is to keep the user\u2019s language throughout the solution.',
          'The optional level field tunes the wording to the reader, not the mathematics: class 8, high school, first-year engineering. It is optional on purpose — the math does not change with the reader, only the way it is explained.',
        ],
      },
      {
        heading: 'How the solver works',
        paragraphs: [
          'A run is one request to /api/ai/math with the problem text and your choices. The instruction set is strict, and it is worth reading because it explains the shape of every answer: solve exactly, never invent numbers, never skip a step silently; work symbolically where possible; show every step in order, each with a short reason; state the final answer on its own line prefixed Answer:; verify by substitution where cheap and say so; and if the problem is ambiguous or under-specified, say exactly what is unclear instead of guessing.',
          'Steps mode asks for that full form — every step, the reason, the final answer, the verification. Quick mode asks for the final answer with at most two lines of working — for the moment the working is already done and only the number needs confirming. Either way the reply must be plain text with no markdown fences, which is why the answer card reads cleanly and pastes cleanly into homework or notes.',
          'The gateway caps the input before any provider traffic, the reply carries the Via line naming the model and provider, and the client stops waiting after ninety seconds with an honest timeout instead of a spinner that never ends.',
        ],
      },
      {
        heading: 'Step by step: paste to solution',
        paragraphs: [
          'Type or paste the problem into the box labelled The problem — symbols or plain words both work; the paste button beside the label handles long problems copied from a PDF or a chat message. Add a level if the wording should match a student: optional, free-form, up to 120 characters. Five characters is the minimum for the button to wake; the counter beside the box shows the size as it fills, so the ceiling is visible long before it matters. Choose the answer style: Steps — full working, or Quick — just the answer.',
          'Press Solve — Ctrl+Enter works. The solution arrives as plain text in a card, final answer on its own Answer: line, Via caption underneath. Copy solution grabs the whole working. Load sample, beside the character counter, drops in the shopkeeper problem — 45 pens bought, 30 sold at a profit, the rest damaged and unsellable — to show the format; Clear all resets problem, level and saved solution.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Steps is the learning mode, and the default: the picker opens on it, so a run without touching the settings gives the full working — every step in order with a short reason, the verification attempted where it is cheap. Use it when the point is to understand, or when the working must be shown in homework.',
          'Quick is the checking mode: the final answer plus at most two lines of working, for the moment you only need to know whether your own result agrees. It is faster to read; the quota counts runs rather than words, so the saving is reading time.',
          'The level field changes tone, not mathematics: it is passed along as context — the student is at class 8 level — so the explanation uses the vocabulary of that stage. Leave it empty and the solution addresses a general reader.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Calculator apps return numbers without reasons; photo-solver apps want an install and a subscription before they show the working. Here the working is the product, the chain for scanned homework is disclosed, and the tool runs where nothing installs. And when the working is wrong, it is wrong in the open — steps you can check against, not a bare number to trust blind. It fits:',
        ],
        list: [
          'Checking your own working on algebra and percentage problems',
          'Word problems, typed or pasted, in the language they were set in',
          'A step-by-step explanation pitched at a named level',
          'Scanned homework: read locally with OCR Studio, solved here',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The cap is 6,000 characters — smaller than the other AI tools, because problems are short and a long paste is usually a whole worksheet by mistake; over the cap the counter turns red and asks you to trim. Below five characters the Solve button stays disabled.',
          'The solver shares the site-wide AI quota: 25 runs a day per IP across every AI tool, with a per-minute burst, resetting at midnight UTC. The meter above the box keeps the running count, so the day\u2019s remaining runs are visible before you commit one. A refusal names its reason — the daily quota used up with the reset time, too many requests in a short window, or a busy moment — and a stalled provider ends at the ninety-second timeout, the problem still sitting in the box.',
          'Ambiguity is handled by instruction: an under-specified problem comes back with what is unclear said plainly, rather than an invented reading. That is the right failure mode for homework — a clarified re-paste beats a confidently wrong solution. And the solver is a language model, not a symbolic calculator: for heavy symbolic manipulation, verify the working with a computer algebra system before relying on it. A failed run leaves the problem in the box untouched — a retry costs another run of the quota, not the problem itself.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Only the problem text travels, once per run, to the AI provider; the answers make one stop at ShareOnWeb\u2019s server on the way, and nothing is stored there. The solution lives in this tab.',
          'The problem, the level, the mode and the last solution autosave in this browser (key sow-math-solver-v1) so a reload does not lose the working — the answer style comes back exactly as you left it; Clear all wipes all four. Copy the solution out if you want to keep it beyond the tab.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The Answer: line is a fixed convention, so the final result is findable at a glance in a long solution — and findable in a copy, too. The page opens with the sample problem already in the box, so the shape of a run is visible before you type your own. The plain-text reply means the working pastes into homework, notes or a chat without cleanup.',
          'The OCR Studio link under the answer area spells out the disclosed chain for photographed worksheets: the image is read on this device, the text appears in the box here, and only the text continues from there. The level field caps at 120 characters, and the Via line names the model behind each solution, so a strange answer can be attributed before it is trusted.',
        ],
      },
    ],
  },
}
