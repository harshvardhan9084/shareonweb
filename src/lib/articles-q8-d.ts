import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch D — char-counter, readability, case-convert, epoch,
// url-encode. Depth pattern: what it is, how it works in this tab, step by
// step, reading the results or choosing the settings, when it beats the
// alternatives, honest limits, where your content goes, details worth
// knowing. Every fact traces to the registry entry or the component code.

export const ARTICLES_Q8_D: Record<string, AppArticle> = {
  // ---------------------------------------------------------- char-counter
  'char-counter': {
    lede: [
      'Char Counter puts ten platform limits on one page and counts your text against all of them at once, live as you type: an X/Twitter post at 280, an SMS segment at 160, a Meta title at 60, a Meta description at 155, an Instagram caption at 2,200, a LinkedIn post at 3,000, a YouTube title at 100, a YouTube description at 5,000, a Pinterest description at 500 and a Reddit title at 300. Every row shows used against limit with a gauge bar, the characters still remaining, and an explicit \u201Cover\u201D word the moment a limit is crossed — the state never rides on color alone.',
      'The SMS row does the math most counters fake. It reads the message against GSM 03.38: GSM-7 characters cost one unit each, the extension table costs two, and the moment any character falls outside both — an emoji, a curly quote, an em dash — the whole message switches to UCS-2 at 70 units per segment, or 67 once concatenated. Segments and the room left in the last one are spelled out in a live preview line, and the whole count runs in this tab, with the draft autosaving to this browser only.',
    ],
    sections: [
      {
        heading: 'What Char Counter is for',
        paragraphs: [
          'Every platform that takes text cuts it at a number, and each number is different: a post on X stops at 280 characters, a meta title disappears from search results around 60, a Reddit title stops at 300 while a YouTube description stretches to 5,000. When one announcement has to ship to several of these surfaces, the work is not writing it once — it is fitting it everywhere. This page exists for that fitting: one textarea, ten rows, every limit counted against the same text at the same moment.',
          'The rows follow the jobs people actually do against a limit: drafting posts and captions, sizing titles and descriptions for search results, and pricing an SMS before it is sent — where segments are billed, not characters. The limits are labeled as publicly documented, and the footnote under the table says exactly that: platforms change them, so the rows are a reference, not a contract. What the page guarantees is the counting — every row measures the same characters you pasted, live as you type.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The count itself is deliberately plain: characters are counted as Unicode code points, one each — an emoji, a CJK character and an accented letter each count as themselves, not as a fudge factor. The line above the table states that rule in its own words, and every platform row consumes the same number. Line endings are folded from Windows CRLF to LF at the single point text enters, so a pasted block is not silently longer than the characters it appears to hold.',
          'The SMS row runs different math on the same text, and it is the real GSM 03.38 work. The message is walked character by character: anything in the GSM-7 basic charset costs one unit; anything in the extension table — ^ { } [ ] ~ | \\ and €, plus the form feed — costs two, because each rides behind an escape character; and the moment any character is outside both tables, an emoji or a curly quote, the whole message switches to UCS-2, where the count is UTF-16 code units.',
          'Segmentation falls out of the units: a GSM-7 message packs 160 units into a single segment and 153 into each segment once concatenated; UCS-2 packs 70 and 67. Segments are the units divided by the segment size in force, rounded up, and the encoding, the segment size and the room left in the last segment are all shown rather than implied.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Paste or type the post, title or message — the Paste button reads your clipboard in one click — and every row below updates live as you type; there is no button to press. If you would rather see the mechanics first, Try a sample loads a release announcement written so some rows fit and others run over, with an em dash and a curly apostrophe that push the SMS row to UCS-2, where the segmentation is visible immediately.',
          'Above the table, a quiet status line reports the raw number: N characters (code points). Each row answers with used against limit, a gauge bar filling as it goes, and the characters left. A row past its limit says over by N in words and follows with the practical line: over — trim N characters to fit. The SMS row never turns into an error when it is long; it reports splits into N segments, because a long message is billed, not rejected.',
          'Under the table sits the Rows shown panel: a checkbox per platform, all on by default, remembered in this browser. Hide the rows you never use and the table shrinks to the surfaces you ship to; untick everything and the page asks for at least one platform back instead of showing an empty table. Clear wipes the text and the draft behind it.',
        ],
      },
      {
        heading: 'Reading the results',
        paragraphs: [
          'Each platform row reads the same way: used against limit at the right, a one-line gauge underneath, and the remaining count in plain words. The over state is never communicated by color alone — the word over appears in the row itself, with the exact surplus — which matters on screens where color carries less and to anyone skimming a wall of gauges.',
          'The SMS row reads differently on purpose. Its used against limit line shows units against the single-segment size for the encoding in force — 160 for GSM-7, 70 for UCS-2 — and going over it is not a failure state: the row reports splits into N segments and keeps the same calm color, because a longer message costs more, it does not break. Underneath, a preview line spells the whole picture out: the encoding, the units, the segments and their size, the room left in the last one, and a note whenever extended-table characters are riding along — includes N extended-table characters (each counts as two).',
          'An empty message reads GSM-7 · 0 of 160 units, so the line is informative from the first keystroke rather than after the first segment.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'The composer inside each app has the most authoritative counter for that app — it can apply its own weighting, and where it disagrees with a plain count it wins. A word processor counts words, not platform limits. Many online counters are an upload in disguise, and the drafts people check against limits are frequently the drafts they would not paste into a stranger\u2019s form. This page fits the gap between those options:',
        ],
        list: [
          'Draft one announcement and check every surface it will ship to in a single pass',
          'Size a meta title and meta description against the lengths search results allow',
          'Work out what an SMS will actually cost before it is sent: encoding, segments, room left',
          'Check a Reddit title or a Pinterest description on a locked-down or offline machine',
          'Count text carrying customer names or credentials without sending it anywhere',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The honest caveat is printed under the table, not buried: these are plain character counts — code points — not the weighted schemes some composers apply to links, mentions or non-Latin scripts, and the composer has the final word. Where a platform weighs some characters differently than others, its own box is authoritative. The platform limits themselves are as publicly documented and change without notice, which the footnote says in the same breath as the numbers.',
          'The SMS row\u2019s behavior reads as a bug exactly once: a single character outside GSM-7 — one emoji, one curly apostrophe — switches the entire message to UCS-2, and capacity drops from 160 per segment to 70. That is the specification working, not miscounting: a message that was one cheap segment becomes several billed ones. The preview line shows where the switch landed, which is the point of doing the math properly.',
          'Edge cases are handled quietly: an empty box counts zero everywhere; Windows line endings are folded on entry; a message with an emoji in it flips encoding wholesale and says so in the preview line. Nothing about the state is left to inference between the rows.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every count runs in this tab as you type, and the text never leaves the page — your browser\u2019s network tab will show nothing but the page itself, because there is no upload code to point at. Counts, gauges and the SMS math are computed from the characters in the box, in memory, on this device.',
          'What persists, persists here: the text autosaves to this browser as a localStorage draft (sow-char-counter-draft-v1) so a refresh does not lose a half-checked post, and the row visibility choices live in sow-char-counter-settings-v1. Clear wipes the draft. Close the tab and the working copy is gone from memory; nothing was stored anywhere else, because nothing was sent anywhere else.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The SMS numbers deserve their explanation, because they are the part people quote wrong. GSM 03.38 defines the 7-bit alphabet the first mobile networks agreed on, and a GSM-7 message packs 160 characters into a single segment. Once a message needs several segments, each one carries a small routing header so the receiving phone can stitch them back in order — that header is the difference between 160 and the 153 a concatenated segment holds. The extension-table characters (€, ^, {, }, [, ], ~, |, \\ and the form feed) cost two units each because each is sent preceded by an escape character.',
          'UCS-2 is the fallback for everything the GSM-7 tables do not cover: it carries text as 16-bit units at 70 per segment, or 67 once concatenated, for the same header reason. The switch is all-or-nothing, decided by the single most exotic character in the text — which is why one emoji can multiply a message\u2019s cost several times over. The preview line makes the switch and its consequences visible before the message is sent.',
          'The counting rule itself explains most surprises: characters are counted as code points, so an emoji assembled from several code points counts as several, exactly as the line above the table says. Plain, visible, and the same rule for every row — the alternative is a counter that quietly disagrees with itself.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- readability
  readability: {
    lede: [
      'Readability Panel runs six classic readability formulas on one textarea at once, live as you type: Flesch Reading Ease, Flesch–Kincaid Grade, Gunning Fog, SMOG, Coleman–Liau and the Automated Readability Index. Every formula is printed verbatim under a \u201CShow the formulas\u201D disclosure — what the panel computes is exactly what is printed — and the plain-English Flesch band table, the one where 60–69 reads as plain English, sits right beside them. Six metric cards keep the raw counts honest underneath: words, sentences, paragraphs, characters and the two averages the formulas are built from.',
      'Below the scores sits a \u201CWhat to tighten\u201D panel: the three longest sentences with their word counts, the words ending in -ly, and a rough passive-voice count, so there is something to act on rather than just a number. The syllable engine is a documented vowel-group heuristic and the page says so wherever its numbers land — close enough for trend, not for phonetics. Everything is a pure function of the textarea: same text in, same numbers out, nothing uploaded, and the whole report copies out as plain text with one click.',
    ],
    sections: [
      {
        heading: 'What Readability Panel is for',
        paragraphs: [
          'A readability score is a number for a question writers argue about by feel: how hard is this to read, and for whom. This panel answers it six ways at once — Flesch Reading Ease for a plain-English band, and five grade-style scores that translate the same text into roughly the US school grade or years of education needed to read it. All six compute live as you type, from the text in the box and nothing else, so a draft can be watched getting simpler while it is edited.',
          'The page is a measurement bench, not a rewriting service: it does not fix grammar, suggest synonyms or touch the text. What it adds beyond the scores is the tighten panel — the longest sentences, the -ly adverbs, the rough passives — because a number without something to act on tends to be a number that gets ignored.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The tokenizing is the foundation, and it is stated: words are runs of letters and digits with internal apostrophes and hyphens kept, so \u201Cdon\u2019t\u201D is one word, \u201Cwell-known\u201D is one word, and so is any hyphenated compound. Sentences split on runs of . ! or ? followed by whitespace or the end of the text, and empty fragments are dropped. A text with no terminal punctuation is one long sentence, and the page warns about it rather than pretending otherwise.',
          'Syllables come from a documented heuristic, not a dictionary: count the vowel-group runs in a word (a, e, i, o, u and y together), subtract one for a trailing silent e — unless the word ends in \u201Cle\u201D — and keep the minimum at one. Every score built on this is labeled as an approximation wherever its number lands, because honest scores beat confident ones.',
          'The rest of the inputs are counted directly: paragraphs split on blank lines, characters counted as code points, and the \u201Ccharacters\u201D that Coleman–Liau and ARI consume are letters and digits specifically. Complex words for Gunning Fog and polysyllables for SMOG are the words the heuristic scores at three syllables or more.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Paste or type the text — the Paste button reads the clipboard in one click — and six metric cards fill in live: Words, Sentences, Paragraphs, Characters, Avg words / sentence and Avg syllables / word. The scores appear as soon as the text holds at least one word and one sentence; until then the score area asks for a sentence or two, computed live in this tab.',
          'Each score card carries a badge as well as a number: Flesch gets its plain-English band label, and the five grade-style scores read as roughly grade N, rounded to a whole school grade. Below grade 1, the badge says exactly that instead of a nonsense number.',
          'Show the formulas unfolds the six formulas verbatim, constants included, plus the Flesch band table from 90–100 (very easy) down to 0–29 (very difficult) — what is computed is what is printed. Copy report assembles a plain-text report: the counts, all six scores to one decimal, the tighten list, and the syllable-heuristic disclaimer riding along at the bottom. Try a sample and Clear round out the controls.',
        ],
      },
      {
        heading: 'Reading the results',
        paragraphs: [
          'Flesch Reading Ease runs 0–100, higher is easier, and the badge translates it: 90–100 very easy, 80–89 easy, 70–79 fairly easy, 60–69 plain English, 50–59 fairly difficult, 30–49 difficult, 0–29 very difficult. The 60–69 band is the one most general-audience drafts are aiming at, and the card repeats it so the target does not have to be remembered.',
          'The other five read as school grades. Flesch–Kincaid is the US grade that can read the text; Gunning Fog counts years of education, driven by its 3-syllable-plus complex words; SMOG weighs polysyllables against sentence count — counted over the whole text here, not McLaughlin\u2019s classic three 10-sentence samples, and the card says so; Coleman–Liau works on letters and sentences per 100 words and involves no syllable count at all; ARI mixes characters per word with words per sentence.',
          'The tighten panel is the actionable half. It lists the top three longest sentences with a word-count badge each, long ones truncated for scanning; it counts the words ending in -ly minus a short blocklist of impostors — only, family, apply and their kin; and it runs a rough passive detection: \u201Cwas\u201D or \u201Cwere\u201D followed within two words by something ending in -ed or -en, minus its own blocklist. Both heuristics are labeled as flags for a second read, not parses, and the copied report carries the same honesty.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Word processors bury readability behind add-ins or statistics dialogs; online checkers usually mean uploading the draft, and the drafts people want scored — policy summaries, internal memos, drafts of drafts — are exactly the texts that should not be uploaded. Writing this math yourself in a console is possible; reading it live on every keystroke is not. The panel fits:',
        ],
        list: [
          'Check a policy summary or public notice reads as plain English before it ships',
          'Watch a draft get simpler as you edit — the numbers move on every keystroke',
          'Find the sentence doing the most damage, with its word count attached',
          'Hand a client or an editor a plain-text report instead of a screenshot',
          'Score text with confidential content in it without sending it to a scoring service',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The panel\u2019s honesty is its main feature, and it is printed wherever the numbers land: all six scores run on the same syllable heuristic, not a dictionary, so treat them as approximations — especially on short texts, where one odd word moves a score visibly. Proper nouns, technical terms and non-English words all land wherever their vowel groups put them.',
          'Watch for the one-sentence case: text without any . ! or ? punctuation counts as a single sentence, which distorts every average that depends on sentence count — the page warns about it above the metric cards. Scores also disagree with each other by design; read them as a spread (a band here, a grade there) rather than a verdict, and be more suspicious the shorter the text.',
          'The tighten heuristics have their limits stated in place: the -ly list catches impostors only from its blocklist, so an unusual non-adverb can slip in, and the passive detector is surface-level — it flags shapes, not grammar, so a sentence like \u201Cthe door was opened\u201D is flagged whether or not anyone minds. The counts are a to-read list, not a verdict.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every number on the page is computed in this tab as you type, and the text never leaves it. There is no upload step to trust and no request to inspect; the scores are a pure function of the textarea, and the network tab will show nothing but the page.',
          'What persists, persists in this browser: the text autosaves as a localStorage draft (sow-readability-draft-v1) so a refresh does not lose a draft mid-edit, and the formulas-disclosure choice is remembered in sow-readability-settings-v1. Clear wipes the draft, and closing the tab clears memory. Nothing was transmitted at any point, so nothing can be retained anywhere else.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The formulas themselves are part of the interface — each printed verbatim with its constants under the disclosure, so no score is a black box: Flesch is 206.835 minus 1.015 times words-per-sentence minus 84.6 times syllables-per-word, and the other five carry their constants in plain sight. Comparing two tools\u2019 scores comes down to comparing formulas, and here the formula is on the page.',
          'The SMOG card notes its one deliberate departure: McLaughlin\u2019s classic index samples three 10-sentence groups, while this panel counts polysyllables over the whole text — usable on any length, at the cost of strict comparability with the paper original, and stated in one line on the card.',
          'Coleman–Liau and ARI deserve a note as the two steadiest scores: they consume letters and digits per word rather than syllables, so they do not inherit the heuristic\u2019s wobble — where the vowel-group estimate and a dictionary would disagree, those two move least. And the grade badges round to whole school grades on purpose: 8.4 and 8.6 are the same promise, roughly grade 8.',
        ],
      },
    ],
  },

  // ---------------------------------------------------------- case-convert
  'case-convert': {
    lede: [
      'Case Converter rebuilds your text into eleven useful cases live as you type — camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab-case, dot.case, Title Case, Sentence case, lowercase, UPPERCASE and path/case — each row carrying a copy button, with a twelfth row that reports the word count and previews the token split. The input takes anything — a variable name, a heading, a sentence — because the tokenizer, not you, decides where the words begin and end. One paste answers every convention a language, a team or a platform is about to ask for, and the grid rebuilds on every keystroke with no button to press.',
      'The real work is the tokenizer, and the tool shows its work: the split appears as chips above the grid, labeled the ground truth every row is built from, so each transform can be checked by eye before it is copied, and the chips keep pace with every edit. The acronym rules are real tokenizer work — XMLHttpRequest parses as XML, Http, Request and parseiOS as parse, iOS; digit seams stay whole, so route66mapper becomes route_66_mapper; and the one honest limit, a glued acronym like HELLOworld, is documented rather than silently mis-split.',
    ],
    sections: [
      {
        heading: 'What Case Converter is for',
        paragraphs: [
          'The same idea needs a different name in every place it lands: a JavaScript field is camelCase, its database column is snake_case, the CSS class is kebab-case, the environment variable is CONSTANT_CASE, the documentation heading is Title Case. Teams keep conventions like these in style guides and memory; this page keeps them in one grid. Paste a name, a label, a heading or a sentence and every case rebuilds live, each row copyable.',
          'The rows are the everyday set: camelCase and PascalCase for code identifiers, snake_case and CONSTANT_CASE for config and environments, kebab-case and dot.case for URLs and namespaces, path/case for slugs, Title Case and Sentence case for prose, lowercase and UPPERCASE for raw transformation. Because every row is built from the same token split, the grid is also a way to see how a compound name actually parses — the word-count row prints the tokens right under the count.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'The tokenizer is the real work, and its rules run in a fixed order. Every non-word character ends a token — spaces, dashes (including the en and em dashes), underscores, punctuation. Letter↔digit boundaries split while digit runs stay whole, so route66mapper becomes route, 66, mapper — and route_66_mapper in snake_case.',
          'The acronym rules handle the hard part. A lower→upper boundary is a hump and splits, which is how parseiOSDeviceID comes out as parse, iOS, Device, ID. Inside a run of capitals, the last capital starts a new word when two or more lowercase letters follow it — the rule that splits XMLHttpRequest into XML, Http, Request — while a single trailing lowercase stays with the run, because URLs is far more often a pluralized acronym than a word. And a bare \u201Ci\u201D before two or more capitals rides with them, which is how parseiOS parses as parse plus iOS.',
          'Two rows are deliberately different: lowercase and UPPERCASE transform the raw input rather than the tokens, because they keep the original spacing — trimming them is a setting, not an assumption. Letters are recognized by their Unicode category, so accented letters and other scripts tokenize as letters rather than being chopped apart.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Paste into the input — its label invites names, labels, headings, anything — and the grid rebuilds on every keystroke. Above the rows sit the token chips, labeled as the ground truth every row is built from; check the split there before trusting any row. Try a sample loads a line written to trip every rule at once — two acronyms, a digit seam, the iOS exception, an acronym followed by CamelCase.',
          'Each row shows its case, its result and a copy button; an empty result renders a dash and its copy button disables, so nothing empty is ever copied. The word count row doubles as a split preview — N words, then the tokens laid out — which is the fastest way to read the tokenizer\u2019s opinion of your input. Clear empties the box and the chips with it.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Two toggles sit in the Tokenizer panel, both on by default and both remembered in this browser. Trim the raw lowercase / UPPERCASE rows decides whether those two rows lose their leading and trailing whitespace; the token-built rows are unaffected either way, since they are assembled from tokens and carry no original spacing.',
          'Acronym handling switches the rules that split XMLHttpRequest and parseiOS. Switch it off and consecutive capitals stay inside one word — the right choice when a run of capitals is the name itself rather than an acronym to unpack. The chips make the difference visible in one glance, which is the point of showing the split at all: every transform can be checked by eye before anything is copied.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'An IDE\u2019s rename refactor applies one convention inside one language at a time; a regex written by hand misses humps and acronyms; an editor plugin needs an editor. This grid answers the mixed-bag job — one name, many destinations, one paste:',
        ],
        list: [
          'Turn a database column name into the camelCase field the API layer expects',
          'Build a kebab-case slug or a dot.case namespace from a product name',
          'CONSTANT_CASE an option name for the environment file',
          'See whether a stubborn compound identifier parses the way you assumed',
          'Title Case a heading without retyping it, on a phone or a locked-down machine',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The limits are stated where they bite. With no dictionary on board, there is no way to know where a glued acronym ends: HELLOworld reads HELL, Oworld, and XMLHTTPRequest stays one chunk until its final hump. The token chips make every such split visible, so a wrong parse is caught by looking rather than by a failed build downstream.',
          'When the alternative is fine, it is worth saying: a rename refactor does what this page cannot — it updates every call site, not just the name. The honest division of labor is that the converter produces the name and the refactor applies it everywhere.',
          'Digit handling is fixed by design: runs like 66 never split, whatever the surrounding letters do. Rows with nothing to show refuse to copy rather than handing over an empty string. And the footnote under the grid restates the whole splitter — the same rules the chips demonstrate — so the behavior is documented in the place you would look for it.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every case is computed in this tab as you type, and the text never leaves the page — the tokenizer is hand-written, with no dictionary download and no library to fetch, so there is nothing to send and nowhere to send it. The network tab shows nothing but the page itself.',
          'Persistence is two keys, both in this browser: the text autosaves as a draft (sow-case-convert-draft-v1) so a refresh does not lose the name you were converting, and the two tokenizer toggles are remembered (sow-case-convert-settings-v1). Clear wipes the draft. Nothing about the input or the output is stored, logged or transmitted beyond that.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The conventions themselves are conventions, not standards: camelCase took hold in the languages that brace and semicolon, snake_case in the ones that prefer quiet, kebab-case in URLs because hyphens are safe there in a way underscores are not always. CONSTANT_CASE signals do-not-reassign in most teams, dot.case namespaces, path/case slugs. The grid does not adjudicate — it serves all eleven and lets the style guide win.',
          'Two tokenizer details reward a second look. The URLs rule exists because a single trailing lowercase after a capitals run is more often a pluralized acronym than a word — switching it off is what the acronym toggle does. And the sample line was written to trip every rule at once, so the fastest way to learn the splitter\u2019s opinion of a whole family of names is to paste the family and read the chips.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------------- epoch
  epoch: {
    lede: [
      'Epoch Converter reads a Unix timestamp and states its assumption before it shows you anything: twelve or more digits are milliseconds, eleven or fewer are seconds, and a chip can override either way — the reading in force is spelled out under the input, never guessed in silence. The result card shows the ISO 8601 UTC string, the same instant with the device\u2019s UTC offset and IANA zone name, a local readable string, the weekday, the day of year, the true ISO-8601 week number, the distance from now and a leap-year verdict.',
      'The reverse panel turns a picked date back into seconds and milliseconds under an explicit local/UTC choice, and the batch panel takes a list of up to 200 timestamps with a per-row reason for every invalid line — a run never stops because one row is odd. The honest 2038 note is built in: signed 32-bit time_t ends at 2038-01-19T03:14:07Z, the sample includes that exact second and the one after it, and this tool handles the far wider double-precision Date range. Everything runs in this tab with Date, Intl and plain arithmetic; nothing leaves the device.',
    ],
    sections: [
      {
        heading: 'What Epoch Converter is for',
        paragraphs: [
          'A Unix timestamp is a count of seconds (or milliseconds) since 1970, and it arrives without a label: log lines carry bare numbers, APIs return ten or thirteen digits, database rows store one or the other. This page reads the number, states which unit it is assuming, and answers everything a timestamp usually needs to become useful — the UTC instant, the local instant, the week number, the distance from now.',
          'The direction matters as often as the number does: the reverse panel converts a picked date into seconds and milliseconds, with an explicit choice about which zone reads the wall-clock fields. The batch panel takes a list — up to 200 lines — for the exported-log job, converting row by row while flagging the odd ones with their own reasons instead of halting the table.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Parsing is strict and stated: an optional minus and digits, nothing else — anything else is refused with the reason rather than guessed at. In auto-detect, twelve or more digits read as milliseconds and eleven or fewer as seconds; chips force either unit, and the hint line spells out the reading in force — the digit count and whether it was auto-detected or forced by a chip.',
          'The calendar work is the browser\u2019s own Date and Intl, which is why the zone rows are real: the device\u2019s IANA zone name heads the local row, the local ISO string carries the UTC offset, and the readable string follows the device\u2019s clock. The ISO week number is computed with the proper Thursday-based rule — weeks start Monday, week 1 is the week containing the year\u2019s first Thursday, and the week-year belongs to that Thursday — so January 1 is not always week 1, and the card says so whenever the week-year differs from the calendar year.',
          'Two small readouts round out the card: the distance from now, phrased like a token expiry — in 3 h 12 m, the two biggest units, or just now inside five seconds — refreshed on a timer; and a leap-year verdict for the local year, by the divisible-by-4-except-centuries-except-400 rule. The tool\u2019s range is the full double-precision Date range, ±8.64 × 10¹⁵ milliseconds from 1970, roughly ±275,760 years, so pre-1970 negatives and far-future values convert rather than error.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Timestamp → date: type or paste a number — the box arrives holding the current second — and every readout fills live, with the unit assumption stated right under the input. The Now button refreshes to the current second, Copy ISO UTC copies the ISO string, and Clear empties the box.',
          'Date → timestamp: pick a date and time with the datetime-local picker, choose Device zone or UTC, and the seconds, the milliseconds and the resulting UTC instant fill in live. The panel names the zone reading the fields, because the same wall-clock fields give different epochs per zone — that is stated on the page, not left to be discovered.',
          'Batch: paste one timestamp per line, up to 200, and a table answers row by row with the UTC string, a local string and the relative distance. The status line counts honestly — N lines read, M flagged invalid, K empty lines skipped — and past 200 lines the first 200 are shown with the total named. Try a sample loads real timestamps: the epoch itself, the Moon landing as a negative number, a leap day, the 2038 wall and one second past it, and a 13-digit millisecond value.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Two chip rows are the whole settings surface, both remembered. The unit chips decide the assumption: Auto-detect (12+ digits read as milliseconds), Seconds, Milliseconds. Forcing matters when the digit count lies: a milliseconds value from the early 1970s has eleven digits and would auto-read as seconds, so force milliseconds; a seconds value far enough in the future grows a twelfth digit and would auto-read as milliseconds, so force seconds. The stated assumption under the input tells you which reading is in force, every time.',
          'The zone chips belong to the reverse panel and exist because a wall-clock time is ambiguous until its zone is named: 09:00 in the device zone and 09:00 UTC are different instants, and the seconds they produce differ accordingly. Pick the zone the source meant and the panel names it back to you.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'For one public timestamp, any converter will do — the number itself is rarely the sensitive part. The differences show up in the jobs around the number: assumptions stated instead of guessed, week numbers computed by the actual ISO rule, a batch that keeps going past bad rows, and a reverse conversion that admits zones exist. This page fits:',
        ],
        list: [
          'Decode the bare numbers in a log export, twenty or two hundred at a time',
          'Check what an API expiry actually says in your own zone before setting a reminder',
          'Get a correct ISO week number for a report — not the January-1 guess',
          'Turn a meeting time into seconds without wondering which zone just got encoded',
          'Convert pre-1970 negatives and far-future values without an error page',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Failures come back with reasons, in words. An empty line is skipped and counted, not raised as an error. A line that is not a plain integer is flagged: a timestamp is an optional minus and digits only. A number too large for a 64-bit float is refused as such. A value outside the Date range names the range — ±8.64 × 10¹⁵ ms from 1970. Invalid rows never stop the run; the rest of the table still converts.',
          'The reverse panel has its own guard: it expects the datetime-local shape — yyyy-mm-ddThh:mm — and points at the picker when the text does not match. Values outside the Date range are refused there too. And the relative column waits for the device\u2019s clock: until the page has it, that cell reads a dash, then it fills and keeps itself fresh on a timer rather than drifting.',
          'When the alternative is fine, say so: a console one-liner with Date answers a single value fast if you are comfortable in a console, and a spreadsheet handles dates inside its own epoch and its own quirks. The tool earns its keep when the assumption needs stating, the list is long, or the week number has to be right.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every conversion runs in this tab with Date, Intl and plain arithmetic; nothing is sent anywhere, and there is no request code on the page. Timestamps pasted into the batch panel stay on the device — the network tab will show nothing but the page itself.',
          'Persistence is narrow, and named: the batch list autosaves to this browser (sow-epoch-draft-v1) so a refresh does not lose a pasted log, and the unit and zone chips are remembered (sow-epoch-settings-v1). The single-timestamp and date inputs are quick state, deliberately not saved. Clear wipes the batch draft; closing the tab clears the rest.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The 2038 note is in the tool because the industry will meet that wall again: a signed 32-bit time_t counts seconds and overflows at 2,147,483,647 — 2³¹ minus 1 — which lands at 2038-01-19T03:14:07Z. Embedded systems, old file formats and old protocols still carry that width. The sample includes the exact wall and the first second past it, and this tool converts both, because it works in the double-precision range rather than a 32-bit one.',
          'ISO week math is the other quiet trap: weeks start Monday, week 1 is the week containing the year\u2019s first Thursday, and the week-year belongs to that Thursday — which is why a late-December date can belong to the next year\u2019s week 1, and the card spells the week-year out whenever it differs. Day-of-year and the leap-year verdict follow the local calendar.',
          'One historical convenience is built into the sample: it opens with 0 — the epoch itself, 1970-01-01T00:00:00Z — and with the Moon landing as a negative number, because pre-epoch times are ordinary arithmetic here rather than an error case.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ url-encode
  'url-encode': {
    lede: [
      'URL Encode & Parse is the two-way bench for the work a URL never stops needing: encode text so it survives inside a link, decode an escaped string back into what it says, and take a whole URL apart to see its protocol, host, path and every decoded query pair. Encoding has three modes — Component (encodeURIComponent), Full URI (encodeURI) and Strict RFC 3986, which additionally escapes ! \u2019 ( ) * — all live as you type. The parse panel is built on the browser\u2019s own URL and URLSearchParams.',
      'The decode direction is a hand-written scanner rather than decodeURIComponent: a malformed % escape is reported with its exact character index and the raw text around it, and the decoded bytes are validated as UTF-8 byte by byte, so a truncated multi-byte sequence names its offset instead of surfacing as garbage. One convention clash is stated on the page rather than hidden: in a query string, a + reads as a space to the parser — form-encoding — while the decode panel leaves a plus as a plus, because percent-encoding writes a literal plus as %2B. No fetch, no network.',
    ],
    sections: [
      {
        heading: 'What URL Encode & Parse is for',
        paragraphs: [
          'A URL is a container with strict rules about what may ride inside it: spaces, quotes, unicode and a handful of reserved characters each need to be written as %XX escapes, or the link breaks in ways that only show up downstream. This page is for writing those escapes deliberately and for reading other people\u2019s: a query value with spaces and accents in it, an escaped string copied out of a log, a link whose query parameters you want to see decoded rather than squinted at.',
          'The tool exists because the two failure modes of this work are both quiet. An encode that escapes too little produces a link that works until it meets a character it was not promised; a decode that hits a malformed escape either throws with no position or silently emits replacement garbage. Here the encode modes are explicit, and decode failures name the exact character index with the raw text around the fault.',
        ],
      },
      {
        heading: 'How it works inside your browser',
        paragraphs: [
          'Encoding runs on the browser\u2019s own functions, in three modes with the differences stated: Component is encodeURIComponent, which escapes everything that must be escaped inside a single URL piece; Full URI is encodeURI, which keeps / ? & = : intact so a whole URL can ride through untouched; Strict RFC 3986 is component mode plus the five characters ! \u2019 ( ) * — legal in a URI yet deliberately left alone by encodeURIComponent — escaped by hand as %21 %27 %28 %29 %2A.',
          'Decoding does not call decodeURIComponent, because that throws a bare URIError with no position. A hand-written scanner walks the string instead: every %XX becomes a byte, literal characters contribute their own UTF-8 bytes, and characters beyond the Basic Multilingual Plane are taken two UTF-16 units at a time. The byte stream is then validated as UTF-8 byte by byte, so a truncated multi-byte sequence names its byte offset instead of surfacing as replacement-character garbage.',
          'The parse panel is built on the browser\u2019s URL and URLSearchParams — the same parser a browser tab uses. Fields come back as protocol, host, port (or the word default), path, hash and the raw query, and every query key and value arrives percent-decoded. When the parser rejects an input, the error carries its name — TypeError for anything the URL constructor refuses — and the hint says what a parser needs: a scheme and a host.',
        ],
      },
      {
        heading: 'Step by step',
        paragraphs: [
          'Paste text or an escaped string into the input and pick a direction with the Encode / Decode chips — the swap button between them flips without retyping. The output panel answers live, labeled for the direction in force, with a character count and a Copy button.',
          'In the encode direction, the mode chips sit underneath with their identities on them: Component, Full URI, Strict RFC 3986. In the decode direction the chips give way to one line: decoding is mode-independent — %XX bytes mean the same in all three modes. While encoding, if the input already carries %XX escapes, an auto-decode peek shows what it decodes to without flipping direction — or says no change, nothing to decode — so an already-encoded string is recognized before it is encoded a second time.',
          'Below, the parse panel takes a full URL and answers with the field rows and a query table, one copy button per decoded value. Try a sample fills both panels at once: a café-menu path with the spaces encoded, a 50%25-off double escape, and a tag value that reads €20 deal once the form-encoded plus is honored. Clear empties a panel; Paste reads the clipboard into either input.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The mode question is what the text is inside of. Encoding one query value or one path segment: Component, which escapes everything that could collide with URL syntax. Passing a complete URL through another system: Full URI, which keeps the structural characters so the link survives as a link. Feeding a consumer that rejects the five characters encodeURIComponent leaves behind: Strict RFC 3986. The decode direction has no such choice, and the page says so rather than offering a fake dial.',
          'The auto-decode peek is a setting too, remembered along with the direction and mode. It exists for the most common accident of the job — pasting text that is already encoded. With the peek on, the double-encoding is visible before it ships; with it off, the panel stays quiet.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A browser console answers the simple cases: encodeURIComponent and decodeURIComponent are right there. What the console does not give is a position when decoding fails — the bare URIError names nothing — and it happily double-encodes already-escaped text. Online encoders are the other direction of risk: query strings routinely carry tokens, session ids and internal hosts, and those pages are uploads. This page contains no request code:',
        ],
        list: [
          'Encode a query value with unicode or spaces in it, in the mode the target needs',
          'Decode a broken %XX string and be told exactly which character is wrong',
          'Take a link apart — protocol, host, port, path, hash and decoded query pairs',
          'Spot a double-encoded parameter before it ships, with the auto-decode peek',
          'Work on text that carries credentials, without the paste reaching a server',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Decode failures are the documented surface, and each names its spot. A percent with nothing after it: truncated escape — the % at position N needs two hex digits, but the input ends there. A non-hex follower names the character: not a hex digit (0-9, a-f, A-F). Bytes that do not assemble as UTF-8 are refused with their offset: a continuation byte with nothing to continue, a byte that cannot start a sequence, or a multi-byte sequence missing a valid continuation byte — found that byte, or end of input. The error panel shows a marked window of the raw text around the fault.',
          'Two conventions trip people, and both are stated on the page. A plus sign stays a plus in the decode panel: form-encoding writes spaces as +, but percent-encoding writes a literal plus as %2B, and this decoder follows percent-encoding. The parse panel is the opposite — URLSearchParams reads + as a space in query values, because that is the form-encoding tradition it implements. Same input, two honest answers, each labeled.',
          'Already-encoded input is the everyday edge case: encode it again and you get %2520 where %20 used to be. The auto-decode peek exists to catch that before it ships, and the sample\u2019s 50%25-off is in it for exactly that lesson — %25 decodes to a bare percent, so the string reads 50%-off after one decode. The parse panel has its own hard rule: the URL parser needs a scheme (https:// or similar) and a host, and failures are reported under the parser\u2019s own error name.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Encoding, the percent scanner and URL parsing are string work in this tab; the page contains no fetch code and nothing to send text to. You can verify it in the network tab: requests appear, and none of them carry your text, because none of them exist.',
          'What persists is named in the strip at the bottom: both inputs autosave to this browser as one draft (sow-url-encode-draft-v1), and the direction, mode and auto-decode choices are remembered (sow-url-encode-settings-v1). Clear wipes the draft field. Escaped URLs and query strings — often carrying tokens — never leave the device that has them.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The reserved characters are the grammar of a URL: / ? & = : and their kin separate parts, which is why Full URI leaves them alone and why Component escapes them — inside one piece, a literal ? is data, not syntax. RFC 3986\u2019s unreserved set is letters, digits, hyphen, dot, underscore and tilde; everything unreserved needs no escaping, which is why strict mode\u2019s extra work is exactly five characters: ! \u2019 ( ) * are legal in a URI, yet encodeURIComponent deliberately leaves them, and some consumers reject them anyway.',
          'The plus-for-space convention is older than it looks: it comes from posting HTML forms — application/x-www-form-urlencoded — where spaces were written as + to keep them visible. URLSearchParams follows that tradition, which is why the parse panel reads + as a space while the decode panel does not. Percent-encoding proper has no opinion about plus; it writes the character as %2B like anything else.',
          'One more invariant worth knowing: decoding is mode-independent. %XX bytes mean the same thing whether the string was written by Component, Full URI or a form — which is why the decode direction has no mode chips at all, only a line that says so.',
        ],
      },
    ],
  },
}
