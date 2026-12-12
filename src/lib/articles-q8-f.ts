import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch F — ai-translator, doc-summarizer, chat-with-pdf,
// exif-studio. Depth pattern: what it is, how it works (the local step first,
// then the one gateway request for the AI tools), step-by-step, choosing
// settings, when it beats the alternatives, honest limits, where your content
// goes, details worth knowing. Every fact traces to the registry entry, the
// component code, the gateway route (/api/ai/[task]) or the limiter. The
// three AI tools are gateway tools and say so plainly; EXIF Studio is fully
// on-device and says that instead.

export const ARTICLES_Q8_F: Record<string, AppArticle> = {
  // ----------------------------------------------------------- ai-translator
  'ai-translator': {
    lede: [
      'AI Translator moves text between languages, and it puts the two decisions that actually change the result in front of you: which language the text is going to, and how it should read when it gets there. Twenty-three languages are preset — English, Hindi, Spanish, French, German, Arabic, Chinese (Simplified), Japanese, Tamil, Vietnamese and the rest of the list on the page — and an \u201cOther…\u201d field takes any language you can name, typed into the box that appears. Style is a per-run choice: Natural renders the text as if it had been written in the target language, and Faithful mirrors the original structure sentence by sentence.',
      'The round trip is one pass: paste the text, press Translate, and it travels once to this site\u2019s AI gateway, which answers with the translation and the model that produced it. Formatting survives on purpose — the instruction that rides with your text says to keep line breaks, lists, numbers, URLs and code snippets exactly as they are, and to leave proper nouns alone rather than transliterating them. There is no account to create and nothing to install; a meter at the top counts what is left of the day\u2019s free runs, and a \u201cUse as source\u201d button chains the result into another language without retyping a word.',
    ],
    sections: [
      {
        heading: 'What AI Translator is for',
        paragraphs: [
          'Most real translation jobs are short and one-directional: an announcement paragraph that needs a Hindi version, a reply to a customer who wrote in Spanish, a message you can read well enough but would not trust yourself to write. The input is text you already have; the output is text you will send to someone. A sample paragraph ships preloaded for rehearsal.',
          'The style choice is what separates this from a one-dial translator. Customer-facing copy, a friendly message, a listing — these read better when the output sounds native, which is the Natural setting\u2019s whole instruction. A contract clause, a quoted sentence, a line you intend to edit word by word — these want Faithful, which keeps the original\u2019s structure visible so you can compare the two and see exactly what moved.',
          'The twenty-three presets cover the destinations people actually translate into from this site\u2019s audience — the global languages plus Bengali, Tamil, Telugu, Marathi and Urdu. \u201cOther…\u201d is the honest answer to the long tail: type the language\u2019s name — Kannada, Icelandic, Swahili — and that name is sent as the target. The tool is not a document translator; there is no file input — extract a PDF\u2019s text with the site\u2019s PDF Text Extractor and paste it here.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'There is no model on your device: your browser could translate offline only by shipping a model per language, which is exactly what this tool saves you from downloading. What happens locally is preparation — you type or paste the text, pick the target language and style, and the page assembles one request carrying exactly three things: the text, the target language\u2019s name and the style.',
          'Pressing Translate sends that request once to the site\u2019s AI gateway. The gateway checks the daily quota before any provider sees your text, then wraps it in a fixed instruction: keep the meaning and register, preserve line breaks and lists, keep proper nouns, numbers, code snippets and URLs unchanged, render idioms naturally rather than literally, and output only the translation — no notes, no transliterations the source does not have. Then it goes on to the AI provider behind the gateway.',
          'The answer comes back as plain text and lands in the read-only output box, with a small \u201cVia\u201d caption naming the model and provider that actually produced it. If the provider is slow or unreachable, the gateway retries across its pool while the button shows a live seconds counter; the page gives up at ninety seconds with an honest timeout.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Open the page: the AI tools check their availability first, and an \u201cAI is not wired up yet\u201d card appears if this deployment has no keys — the rest of the site keeps working either way. The meter chip shows how many free runs are left today and when the count resets. Pick the target language from the \u201cTranslate into\u201d list — \u201cOther…\u201d reveals a \u201cLanguage name\u201d field — and the style from the \u201cStyle\u201d list. Both choices persist in this browser.',
          'Paste into \u201cYour text\u201d — the paste button reads the clipboard in one click — or type; the counter underneath reads \u201cN / 24,000 characters\u201d and turns red past the cap. Press Translate, or ⌘/Ctrl+Enter. While the request runs, the output box says Translating…; when it lands, the box is labeled \u201cTranslation · <language>\u201d and the \u201cVia\u201d line names the model.',
          'From there: Copy puts the translation on your clipboard, Download .txt saves it as a file named after the language, and \u201cUse as source\u201d moves the translation into the input box and clears the output — the chain-a-language move. Clear all resets text, language choice and saved translation in one click. Both boxes follow the script they hold, so Arabic or Hebrew renders right-to-left automatically.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Natural is the default and the right default: it reads as if the text had been written in the target language, which is what almost everything shared with people wants. Its trade is distance from the source — an idiom becomes the target language\u2019s natural equivalent, a loose sentence gets smoothed — so it is the wrong choice when the exact wording carries legal or quoted weight.',
          'Faithful keeps the original structure sentence by sentence: the setting for texts you will compare, quote or edit. Read side by side with the original, it also makes machine errors easier to spot — a wrong negation cannot hide as easily when the sentences line up.',
          'The character cap is 24,000, counted live; past it the counter says to trim the text and the run button stays disabled, and two characters is the floor for a run. Language and style are per-run choices: checking a tricky sentence in both styles is a two-run exercise, and each run counts one against the daily meter.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'For a single word or phrase on a phone, a dedicated translation service is the faster tool, and the better one for that job: decades of language-pair tuning, hundreds of languages. Where this page differs is the things a general-purpose translator decides silently: the register, the handling of formatting, what happens to code, URLs and proper nouns. Here those are explicit instructions the output can be held to, plus two facts of architecture worth having: no account is involved, and the text goes to one place once per run. For the everyday jobs it fits:',
        ],
        list: [
          'Draft a reply in a language you can read but would not write',
          'Produce a second-language version of an announcement, listing or caption',
          'Carry lists, URLs and code snippets across without them being \u201ccorrected\u201d',
          'Check a tricky sentence in both Natural and Faithful before committing',
          'Chain two languages with \u201cUse as source\u201d, without retyping anything',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The quota is shared: every AI tool on this site draws from the same per-visitor allowance — twenty-five runs a day under this site\u2019s settings — and the meter chip shows the remaining count and the midnight-UTC reset. A short-window limit of eight runs a minute sits on top, so rapid-fire runs can produce \u201cToo many requests in a short window — try again shortly\u201d. When the day\u2019s allowance is gone, the message says exactly that and names the reset. Checking the meter costs nothing.',
          'The mechanical limits: a run needs two characters of text and a target at minimum; past 24,000 characters the button disables; a slow provider surfaces as \u201cThe AI call took too long — try again.\u201d after ninety seconds, an unreachable one as \u201cCould not reach the AI service. Check your connection.\u201d And on a deployment whose AI keys are not set, the page says so instead of pretending.',
          'The third limit is the one no troubleshooting fixes: a machine translation can be wrong in ways that read fluently. Negations flip, related languages lend each other false friends, names get mangled politely. The Faithful setting makes errors easier to see and the \u201cVia\u201d line names the model to blame, but neither makes the output authoritative. Where being wrong costs money or safety, the draft belongs to a human next.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The AI tools are the one toolbox category on this site that is not fully on-device, and this page states it the same way every time: your text leaves the device once per run, makes one stop at ShareOnWeb\u2019s server on the way to the AI provider, is used to build the answer, and is never stored — no logs, no database, nothing kept. The answer travels back the same way. There is no account to attach it to and nothing to sign.',
          'What stays on your device is the working state: the text, the language and style choices and the last result autosave to this browser\u2019s localStorage (key sow-translator-v1) so a reload does not lose a translation that cost quota. Clear all wipes all of it. The \u201cVia\u201d caption is deliberately not saved, so a stale model name cannot outlive the run it describes.',
          'Traffic, in full: the meter\u2019s read-only status poll — which never consumes a run — and, when you press the button, the single translate request. Outside those, the page makes no other network calls, and there is no ad or tracker on it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Machine translation works by prediction, not understanding: the model produces the most likely rendering of your text in the target language, conditioned on everything it has seen. That is why output can be fluent even when it is wrong — fluency and fidelity are separate properties, and only one is guaranteed by the instruction.',
          'The instruction to keep proper nouns, numbers, code snippets and URLs unchanged exists because those are the tokens where \u201chelpful\u201d translation does real damage: an address transliterated into another script is an address nobody can find, a rewritten coupon code is a dead coupon, a URL is not prose. Formatting preservation is the same principle at larger scale — a list in, a list out — because translated text usually goes straight back into a document or message.',
          'The twenty-three presets were chosen from what this site\u2019s visitors actually translate into, and \u201cOther…\u201d exists because language lists are never finished: the gateway needs no language code, just the target in the words you would use. For a document rather than a paragraph, the site\u2019s PDF Text Extractor pulls the text out on your device first, and this becomes the same tool with a longer input.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- doc-summarizer
  'doc-summarizer': {
    lede: [
      'AI Document Summarizer takes a long document and returns the shape of it: a one-sentence TL;DR, the key points as bullets, and a closing \u201cSo what\u201d line that says what the document amounts to. PDF, DOCX, TXT and Markdown files are accepted — or you can simply paste text — and the output comes in three sizes: Short is a few sentences of prose, Medium is the TL;DR-plus-bullets structure, and Long adds eight to ten bullets and a paragraph per major section. The length is a real control, sent with every run, and the default is Medium.',
      'The reading happens here first. pdf.js and mammoth — two engines that run in your browser — extract the text from a PDF or a DOCX on this device, and only the extracted text travels, once, to the site\u2019s AI gateway for the summary. The file itself is never uploaded or kept; a live meter shows the day\u2019s remaining free runs; and a file that turns out to be a scan — pictures of text, no text layer — is refused with a pointer to the site\u2019s OCR Studio instead of failing silently.',
    ],
    sections: [
      {
        heading: 'What AI Document Summarizer is for',
        paragraphs: [
          'The jobs are the ones where the whole document matters but the whole reading does not: a quarterly report you need the headlines of, meeting notes that should become a summary of decisions, a product spec reduced to bullets for a team that will not read it. The structured output is the point — a wall of summary prose is just a shorter wall — because a TL;DR, discrete bullets and a \u201cSo what\u201d line answer different questions: what is this, what does it say, and why should I care.',
          'It works on pasted text as readily as on files. The \u201cTry:\u201d chips put an intent-phrased prompt into the box — \u201cSummarize this product spec in five bullets\u201d, \u201cGive me the action items from these meeting notes\u201d — and you paste your document underneath; the run works on whatever the box holds.',
          'What it is not: a question-answerer. If the job is \u201cwhat does section 3 mean\u201d or \u201cfind the number on page 12\u201d, the site\u2019s Chat with PDF tool is built for asking; the summarizer\u2019s job is the document as a whole. And it does not read images — a scanned page contributes nothing until OCR runs.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'Extraction is the local step. A PDF is parsed in this tab by pdf.js, page by page — the first twenty-five pages, joining each page\u2019s text. A DOCX is read by mammoth, which pulls the raw text out of the Word document; TXT and Markdown are read as plain text. \u201cReading the document on this device…\u201d shows while this runs; the file itself is never kept.',
          'Then the gate. If extraction produces less than forty characters — the signature of a scan, whose pages are pictures of text with no layer to read — the tool refuses with the fix: run the file through OCR Studio first, then paste the text here. Text past the 24,000-character input cap is clipped at the cap, and the counter under the box shows how much survived.',
          'The summary itself is one request: the text and your chosen length go to the gateway\u2019s summarize task, which checks the daily quota, then instructs the AI provider to summarize faithfully — no invented facts, no commentary, keep the language of the source. Short is a one-sentence TL;DR plus three to four sentences of prose, no bullets; Medium is the TL;DR, three to six bullets and the \u201cSo what\u201d line; Long adds eight to ten bullets and a short paragraph per major section. The answer returns with a \u201cVia\u201d caption naming the model that wrote it.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop a file onto the zone — \u201cDrop a PDF, DOCX, TXT or MD file\u201d — or paste text straight into the box. While a file parses, the page says \u201cReading the document on this device…\u201d; when it lands, a \u201cLoaded:\u201d line names the file and its size, and the extracted text sits editable in the box.',
          'Pick the length: the pills read \u201cSummary length: Short / Medium / Long\u201d, each with its own hint, beside a note that says plainly the choice is included in every request and the AI gateway decides how strictly to follow it. \u201cLoad sample\u201d puts a short demo text in the box; the run still counts against the meter.',
          'Press Summarize — or ⌘/Ctrl+Enter — and the button becomes a live \u201cWorking… Ns\u201d counter while the request runs. The summary renders in a card below with the \u201cVia\u201d line under it. Copy summary puts it on the clipboard; Download .txt saves it as summary.txt. Clear all resets the text and removes the saved summary; both autosave to this browser.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Short is for the busy-reader moment: a TL;DR and a few sentences, no bullets — the right size when the decision is binary. Medium is the default and the shape most documents want: TL;DR, three to six bullets that carry the substance, the \u201cSo what\u201d line. Long is for documents you intend to work from: the deeper bullets and a paragraph per major section turn the document into an outline you can act on.',
          'One honesty note printed next to the pills: the length is included in every summarize request, and the AI gateway decides how strictly to follow it. A Long run of a thin document comes out short anyway, and a dense one under Medium may run long. The pills shape the output; they do not guarantee a length.',
          'The editable box is the quieter setting. Extraction puts the whole document\u2019s text there, and you are free to trim boilerplate or paste two documents together before running — the summary is computed from whatever the box holds when you press the button. Past 24,000 characters the cap clips from the end, which for a long PDF usually means the summary covers the document\u2019s opening; the counter tells you when that has happened.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Desktop PDF readers mostly do not summarize; the ones that do tie it to a subscription. Upload-based summarizer sites take the whole file to a server — every page, including the ones that made you hesitate. Here the file stays on the device and only the extracted text makes the single trip, which is the difference between \u201ca copy of my document sits on someone\u2019s server\u201d and \u201ca summary request happened\u201d. When that distinction matters, this is the tool that fits:',
        ],
        list: [
          'Reduce a report to TL;DR, bullets and a \u201cSo what\u201d line before a meeting',
          'Turn meeting notes into the summary you were going to write anyway',
          'Decide from a Long summary whether a document deserves a full read',
          'Summarize a DOCX on a phone, with nothing installed',
          'Work on confidential text without pasting it into an upload site',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Scans are the common failure, and the tool names it: extraction under forty characters produces the message that the file carries no extractable text — if it is a scan, OCR Studio reads it first, then paste the text here. There is no silent half-summary of a picture-PDF. Files that fail to parse get \u201cThat file could not be read on this device.\u201d Old binary .doc files are not DOCX — resave them first; the accepted list is PDF, DOCX, TXT and MD.',
          'Length limits: a PDF contributes its first twenty-five pages, the input is clipped at 24,000 characters, and a run needs at least forty characters to start. For a long report that means the summary may cover the document\u2019s opening rather than its ending — the \u201cLoaded:\u201d line and the character counter are where you check. Quota behaves as it does on every AI tool here: a shared daily allowance per visitor, a short-window burst limit, a midnight-UTC reset.',
          'And the limit under all of it: a summary can misread. The instruction forbids inventing facts, but emphasis and tone are judgment calls, and a faithful-sounding bullet can still weight the wrong sentence. The \u201cSo what\u201d line is the model\u2019s opinion of the document — read it as an editorial. For anything you will act on, spot-check the bullets against the text still sitting in the box above.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Reading the file happens in your browser, and the uploaded file itself is never kept: only the extracted text travels to the AI provider to produce the summary — the request makes one stop at ShareOnWeb\u2019s server on the way, and nothing is stored there. No logs, no database, nothing kept; there is no account to attach a copy to. This page says so under the tool every time, because the AI tools are the one category on this site that is not fully on-device.',
          'What persists is the working state in this browser: your input text and the last summary autosave to localStorage (key sow-doc-summarizer-v1) so a reload does not lose either. Clear all wipes both. The file you dropped is never part of that state — it exists in memory only while it is being read.',
          'Traffic, in full: the meter\u2019s read-only status poll — checking it never consumes a run — and, when you press the button, one summarize request. Nothing else on the page phones home, and there is no ad or tracker on it.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'What a text layer is: a PDF page stores drawing instructions — place this glyph here, in this font — and most PDF producers also store the characters as extractable text running underneath. pdf.js reads that layer, which is why extraction is fast and why a scan has nothing to give: a scan is a photograph of a page, and photographs contain no characters until OCR produces them.',
          'Why the DOCX path reads raw text: a Word document is a package of markup, and mammoth walks it for the words — tables flatten into lines, images drop out, footnotes land inline. A summary of a heavily tabular document is a summary of the flattened words.',
          'Why summarizers miss nuance: every summary is compression, and compression chooses what to drop. The instruction — no invented facts, keep the language of the source — constrains what may be added, not what may be emphasized; a model can be faithful and still lead with the wrong bullet. That is why the output is structured rather than prose: discrete claims are easier to verify against the original than a smooth paragraph is.',
          'The language of the source is preserved by instruction: a Hindi document gets a Hindi summary. If the summary needs to travel in another language, the site\u2019s AI Translator is the natural next step — it takes the summary, not the whole document.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- chat-with-pdf
  'chat-with-pdf': {
    lede: [
      'Chat with PDF puts a conversation on top of a document: load a PDF and ask in plain words — summarize this, what are the key points, what does section 3 mean, which dates and numbers matter — and the answers come strictly from the document\u2019s own text. The instruction the gateway runs under is explicit about it: answer from the document, quote short spans when they anchor an answer, and if the answer is not in there, say so plainly in one short sentence and stop. No invented facts, no web knowledge filling the gaps.',
      'The document is read on your device: pdf.js extracts the text page by page in this tab, and up to 30,000 characters of it ride along with each question to the site\u2019s AI gateway. Recent turns of the conversation ride along too, so follow-ups — \u201cwhat about the other one?\u201d — work without re-explaining. The header shows exactly how much of the document is in context, the meter shows the day\u2019s remaining free runs, and nothing about the chat is stored anywhere.',
    ],
    sections: [
      {
        heading: 'What Chat with PDF is for',
        paragraphs: [
          'Some documents are not for reading — they are for consulting. A lease, a policy, a manual, a terms page, a paper you need one fact out of: the job is an answer, not an afternoon. Search finds words; this asks meaning. The suggestion chips on the page are the shape of the job, and the question box takes everything past that in ordinary language.',
          'The constraint is the feature. General chatbots answer from everywhere — the document, the model\u2019s memory of similar documents, the web — and the reader cannot tell which is which. Here the instruction pins the answer to the text that was extracted, and when the document does not contain the answer, the one-line refusal is designed behavior, not a failure. That makes the tool usable for documents where a plausible-sounding invention would be worse than no answer: contracts, specifications, statements.',
          'It is not a replacement for reading when the reading is the point, and it is not an archive: close the document and the conversation is gone, by design. What it is, is the fastest honest route from \u201chere is a PDF\u201d to \u201chere is what it says about the thing I care about\u201d.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The local step is extraction. pdf.js runs in this tab, reads the PDF page by page starting at page one, and stops once the collected text passes 30,000 characters or thirty pages, whichever comes first. The result lands in the header — the file\u2019s name, its size and \u201cN characters in context\u201d — so the cap is visible, not hidden. A PDF that yields next to no text is a scan, and the tool says so: run it through OCR Studio first.',
          'Each question is one request to the gateway\u2019s chat-doc task, carrying three things: the document text, your question and the recent conversation — the page sends the last twelve turns, the gateway keeps the six most recent, each trimmed if it runs long. The document text rides along every time, not just the first: the gateway keeps no memory between questions, which is the same fact that lets it promise nothing is stored.',
          'The answer comes back as text and lands in the thread with a \u201cVia\u201d caption naming the model, and a Copy control under it. A request that fails puts your question back in the box — nothing is lost mid-thought — and while the answer builds, the thread shows \u201cThinking about the document…\u201d.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one PDF onto the zone — \u201cDrop a PDF to talk to\u201d, with the note that text is extracted on this device and up to 30,000 characters travel with each question. While it parses: \u201cReading the PDF on this device…\u201d. When it lands, the document card shows the name, the size and the character count in context, with a Close button that ends the session.',
          'Before the first question, four suggestion chips sit above the box — \u201cSummarize this document\u201d, \u201cWhat are the key points?\u201d, \u201cList all important dates and numbers\u201d, \u201cExplain the main sections in simple words\u201d — and clicking one asks it immediately. From then on, type in the box: Enter asks, Shift+Enter makes a new line, the Ask button does the same as Enter. The empty-thread note states the contract: answers come strictly from the extracted text, and if it is not in the document, the answer says so.',
          'Each answer carries a Copy control and the \u201cVia\u201d line. Follow up in the same box — the recent turns carry the context, so \u201cwhat about the other one?\u201d resolves against the conversation. When the session is done, Close clears the document, the extracted text and the whole thread, and the drop zone comes back.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The main knob is the question itself. Specific questions get specific answers: \u201cWhat is the notice period for ending the lease early?\u201d pins the model to the sentence that says it, while \u201ctell me about this document\u201d invites a summary the first chip already does better. The instruction to quote short spans when they anchor an answer gives you a check: the quote is where the answer comes from, and a glance back at the document can verify it.',
          'The context cap is the real setting to understand: 30,000 characters, collected from page one forward. For a document inside that budget, everything is in context. For a longer one, the header\u2019s character count is the honest warning — pages past the cap are not part of the conversation, and a question about them will get the one-line \u201cnot in the document\u201d answer. What the header says is what the model sees.',
          'Follow-ups are the third lever: the last turns ride along, so a chain — \u201cwhich section is that in?\u201d, \u201cand what does it say about renewal?\u201d — builds without restating anything. When the topic changes or a new document arrives, Close and start clean: a stale conversation about a different PDF is how wrong answers get plausible.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'The desktop reader\u2019s Ctrl+F is the honest competitor, and for exact strings it wins — if you know the word, search is faster than asking. But most consulting questions are not exact strings: you know the concept, not the wording, and no search finds \u201cwhat is the notice period\u201d from a paragraph that says termination requires sixty days\u2019 written notice. Asking is the tool for meaning questions; searching is the tool for word questions. The jobs this page fits:',
        ],
        list: [
          'Get the dates, numbers and obligations out of a contract or policy',
          'Ask what a section means in plain words, answered from that section',
          'Summarize a document without pasting it into an upload site or an account',
          'Check a document for something specific before committing to read it',
          'Work through a manual question by question instead of paging through it',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Scans fail first, and loudly: a PDF of photographed pages has no text layer, extraction comes back nearly empty, and the message points to OCR Studio as the front door. Locked PDFs fail with the same honest refusal — \u201cThat PDF could not be read on this device.\u201d — so unlock a copy first. And a PDF longer than the context budget is only partially present: the header shows how many characters made it.',
          'Quota runs per question: each Ask is one request and one run against the shared daily allowance, so a twenty-question session is twenty runs — the meter at the top is where you watch that arithmetic. The burst limit and the busy message behave as they do on every AI tool here, and a question that fails goes back into the box untouched, so an error costs nothing but the retry.',
          'The last limit is quality, and the quote is your defense: an answer anchored to a quoted span can be checked against the document in seconds; an unanchored one deserves skepticism. The instruction keeps the model from reaching outside the document, but an instruction is not physics — a model can still misread the text it was given. For answers you will act on: follow the quote back to the page.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The PDF is read in your browser. The extracted text and your questions travel to the AI provider for each answer and are never stored — the request makes one stop at ShareOnWeb\u2019s server on the way, and the answer comes back the same way. There is no log of the conversation, no database row, no account to attach it to; the AI tools are the one category on this site that is not fully on-device, and this page says so plainly.',
          'The conversation lives in the tab only, and it is never persisted: reload the page and the thread is gone; Close the document and it is gone deliberately. Nothing from the chat writes to this browser\u2019s storage — stricter than the other AI tools, which autosave your draft; this one keeps nothing at all.',
          'Traffic, in full: the meter\u2019s read-only status poll, and one chat-doc request per question. The document\u2019s bytes cross no network at any point; only the extracted text does, once per question, to the one place the answer comes from.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Why the document rides with every question: because the gateway is stateless. Nothing about your session exists between requests — that is the same fact that makes \u201cnever stored\u201d true — so each question must bring its own context: the text, the recent turns, the question. It costs a little more per ask, and it buys the property worth having: there is no server-side thread to store, leak or hand over, because there is no server-side thread.',
          'What a text layer means here: the characters pdf.js pulls out of the page, not the pixels. Extraction is why the tool is fast and why it is blind to scans until OCR runs. It also means layout is flattened — columns read in order, tables become lines — so a question about a table\u2019s shape is really a question about its flattened words. For number-dense tables, reading the page itself can beat asking about it.',
          'The one-line refusal is designed behavior, worth recognizing when it happens: the instruction says that if the answer is not in the document, say so plainly in one short sentence and stop. That is what \u201canswers strictly from the document\u201d costs — questions the document cannot answer get the honest shrug instead of a plausible invention. A refusal is also information: if the header says the whole document fit in context, the fact is not there; if the document was clipped, the fact may sit past the cap.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------- exif-studio
  'exif-studio': {
    lede: [
      'EXIF Studio opens one photo and lays out what travels inside it: camera make and model, the software that saved or edited it, orientation, artist and copyright, the file and capture dates, shutter speed, f-number, ISO, focal length, white balance, flash — and, under a warning tint, the GPS block decoded into plain decimal coordinates, because a photo that records where it was taken is a photo that tells on the place. The reader is hand-written and runs entirely in this tab: no library does the parsing, and nothing is uploaded.',
      'PNGs are handled honestly by their own rules, and formats this page cannot read say so outright. One button re-encodes a clean copy that drops every metadata block on the way out; the original can always be downloaded untouched, and a side-by-side proof shows the two so you can confirm the clean copy looks exactly like the photo you started with.',
    ],
    sections: [
      {
        heading: 'What EXIF Studio is for',
        paragraphs: [
          'The before-sharing check: a photo is about to go to a group chat, a listing or a public post, and the question is what rides inside the file besides the pixels. Camera model, editing software, timestamps and GPS coordinates are all things ordinary photos carry — and GPS is the one with the warning tint, because coordinates are the difference between a photo of a street and a photo taken from your doorway.',
          'The second job is the photographer\u2019s: what settings produced this shot? Shutter, aperture, ISO, focal length, white balance and flash decoded into words are the record of how a photo was made — useful for learning from a good result or diagnosing a bad one.',
          'The third is verification: the proof pair — original against clean re-encode — confirms the export did what it said. Two sample buttons generate practice files in the tab itself, a JPEG with a full pretend EXIF block including GPS and a PNG with text chunks, so the flow can be rehearsed without handing over a real photo.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'The JPEG path reads bytes. The parser walks the file\u2019s segment markers to the APP1 block whose payload starts with \u201cExif\u201d, then decodes the TIFF structure inside: an image-level directory — IFD0, home of make, model, software, orientation, artist, copyright and the file date — and two pointer tags, one into the Exif sub-IFD of capture settings and one into the GPS IFD. GPS coordinates come out as plain decimal degrees.',
          'The PNG path reads chunks. PNG does not carry EXIF the way JPEG does; it carries text records — plain tEXt, compressed zTXt, internationalized iTXt — which the parser walks, inflating the compressed ones with the browser\u2019s own DecompressionStream, plus a rare eXIf chunk decoded as real EXIF when present. The table labels these rows \u201cText chunks\u201d rather than dressing them up as EXIF.',
          'The parser is defensive: malformed metadata does not blank the table — everything recoverable is shown, a note names what failed, and a \u201csome fields could not be read\u201d line marks the result as partial. The table is a fixed, human-labeled set of fields rather than a dump, so a missing row means \u201cnot written\u201d, not \u201chidden\u201d.',
          'The clean copy is a re-encode: the photo is decoded with its orientation flag honored — a phone shot stored sideways comes out upright, pixels rotated into place — drawn onto an offscreen canvas and re-encoded by the browser\u2019s own encoder in the same format the file came in as. Canvas output carries no metadata blocks, because those encoders write none. The clean copy is metadata-free with unchanged dimensions, but recompressed — hence the quality slider and the untouched download beside it.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Drop one photo onto the zone — \u201cDrop one photo to read its metadata\u201d, PNG, JPEG, WebP, GIF or BMP, files over 100 MB refused. The table fills the moment the parse lands; there is no run button. It opens under \u201cWhat travels inside this file\u201d with the base facts: file name, dimensions, size and format.',
          'Read the rows. The metadata section is labeled \u201cImage metadata (IFD0 + EXIF sub-IFD)\u201d for a JPEG or \u201cText chunks\u201d for a PNG. GPS rows sit in their own amber block headed \u201cGPS — where the photo was taken\u201d, with the note under it: if the place is sensitive, share the clean copy — the re-encode drops them. A file with no readable metadata gets the verdict: as far as this page can read, the file is already clean.',
          'Then choose the output. \u201cDownload a clean copy\u201d re-encodes and saves — the name is the original\u2019s with \u201c-clean\u201d added — while \u201cDownload the original untouched\u201d hands back the exact bytes that arrived. The proof pair renders after a clean export, original and clean re-encode side by side with their sizes, under the line that the two should look identical — if they do not, raise the slider and build another. \u201cStart over\u201d clears everything behind a confirmation click.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The one setting is the clean-copy quality slider, 5 to 100, defaulting to 92. It applies to JPEG and WebP re-encodes — the formats that trade file size for compression loss — and the slider decides where that trade lands: lower means smaller files and softer pixels, higher keeps detail and costs bytes. The label states which format it applies to; the proof pair is the check.',
          'PNG is the exception: PNG re-encodes losslessly, so the slider does not change its clean copy. GIF and BMP clean copies come out as PNG, because browsers cannot encode GIF — for an animated GIF that means the first frame, and the page says so where the button is.',
          'The real choice is between the two download buttons. The clean copy is for sharing: metadata gone, pixels recompressed, dimensions unchanged. The untouched original is for keeping: the exact bytes, for the archive or for the site\u2019s Metadata Cleaner, which strips metadata blocks from the original bytes without re-encoding the pixels at all. Between the three outputs — clean re-encode, byte-exact strip, original — the workflow covers share, audit and keep.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'ExifTool is the reference implementation, and for real metadata work it is the better tool: it reads thousands of tags including maker-specific ones, writes metadata as well as reading it, and runs over whole folders. It is also a command-line program to install. This page is for the other shape of job — one photo, right now, on the device in your hand, values decoded into words rather than codes (\u201cFired, auto mode\u201d instead of a raw number). Upload-based viewers are the alternative to avoid on principle: you would be sending the photo to a server to find out whether it should stay private. Where this page fits:',
        ],
        list: [
          'Check what a photo reveals before posting or sending it',
          'Read the capture settings behind a shot you want to learn from',
          'Find out whether GPS is inside a file, and what it says',
          'Export a clean copy for sharing and keep the original for the archive',
          'Rehearse the whole flow on a sample photo generated in the tab',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The 100 MB cap is printed in the drop zone, and the refusal message says why: parsing and re-encoding happen in this tab\u2019s memory. WebP, GIF and BMP get the honest treatment — this format carries no EXIF this page can read — while the clean-copy re-encode still drops whatever else the browser kept. Unknown formats and EXIF-less JPEGs are refused with a note rather than a blank table.',
          'Two parsing limits: the reader follows the sub-IFD structure one level deep, so exotic nested pointer blocks are not chased; and the table is a fixed set of named fields, so a camera\u2019s proprietary tags will not appear. A partial table with the \u201csome fields could not be read\u201d note means the structure is damaged in places. Dates that do not follow the standard EXIF format are shown verbatim rather than reformatted into something wrong.',
          'The clean copy has its own honest costs. For JPEG and WebP it is always a fresh encode, so its bytes differ from the original even at quality 100 — the proof pair exists to confirm the pixels survived. And the clean copy carries no orientation flag, because the pixels were already rotated upright at decode. None of that is a defect — it is the mechanism that removes the metadata.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The photo is parsed in this tab, and nothing is uploaded — there is no upload code on the page to point at, which you can verify in the browser\u2019s network tab: the only request is the page itself. The file never crosses the network in either direction at any step; reading, parsing, re-encoding and downloading all happen on this device.',
          'What persists is one number: the export quality, saved in this browser (key sow-exif-studio-settings-v1). The photo, its metadata table and the clean copy live in the tab and disappear when it closes; \u201cStart over\u201d clears them immediately, behind a confirmation.',
          'The sample photos are generated in the tab too — drawn on a canvas, their EXIF and text chunks written byte by byte with pretend values — so even the rehearsal hands nothing to anyone. This is a fully on-device tool: no account, no meter, no quota, no round trip.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'EXIF — Exchangeable Image File Format — is a metadata block that rides inside the image file. The camera\u2019s firmware writes the capture settings, the timestamp and, when location services are on, the GPS fix; editing software writes its own rows — the software name, new dates. The block is invisible in every normal viewer — the pixels are shown, the passengers are not.',
          'GPS stores each coordinate as degrees, minutes and seconds plus a hemisphere letter; the tool converts that to the decimal form maps use, with south and west negative. The warning tint is not decoration: GPS is the field most likely to be sensitive. And note what \u201cclean\u201d does and does not mean: it removes the hidden record, not the visible one — landmarks, house numbers and people in the frame still say where and who.',
          'PNG\u2019s text chunks are the same idea in a different container: key-value records written by whatever software saved the file — an editor\u2019s name, a caption. The page shows them under their own heading, because a text chunk is not EXIF.',
          'One boundary between the two scrubbing tools on this site: the clean copy here is a re-encode — metadata gone because the file is written fresh, pixels recompressed in the process. Metadata Cleaner strips metadata blocks from the original bytes, leaving the pixels bit-identical. Pixels that must not be recompressed go to the byte-exact strip; the simplest guarantee of \u201cno metadata in the output\u201d is the re-encode.',
        ],
      },
    ],
  },
}
