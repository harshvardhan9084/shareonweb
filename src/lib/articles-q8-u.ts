import type { AppArticle } from '@/lib/article-types'

// Q8 long-form batch U — emoji-translator, unicode-inspector, review-check,
// html-entities, recipe-units, coords. Every fact traces to the registry
// entry or the component code.

export const ARTICLES_Q8_U: Record<string, AppArticle> = {
  // ------------------------------------------------------- emoji-translator
  'emoji-translator': {
    lede: [
      'Emoji Translator adds emoji to everyday words as you type, three ways: the matching character appended right after each word, the character replacing the word outright, or an emoji-only line gathered below the text — one character per matched word, in reading order. The engine behind it is a built-in dictionary of 150 curated entries covering food, animals, weather, objects, places, feelings and a handful of colors, each headword carrying extra keywords that map to the same character — latte lands the same steaming cup as coffee, puppy the same dog face as dog.',
      'The dictionary is the tool\u2019s honest product, and the page treats it that way: the whole list is viewable with every keyword, a live coverage line reports exactly what matched — Matched X of Y words, with the dictionary size stated in the same sentence — and unmatched words pass through untouched. Matching is whole-word and case-insensitive under one documented plural rule, there is no network lookup and no account, and the text you paste stays in this tab only.',
    ],
    sections: [
      {
        heading: 'What Emoji Translator is for',
        paragraphs: [
          'Emoji are usually chosen one at a time in a phone keyboard, which is slow work when the job is a whole sentence: a caption for a food photo, a friendly note to a group, an announcement that should not read like a legal notice. This page does the rewrite in bulk — you type the sentence, every word the dictionary knows picks up its character, and you read the result immediately. It also works as a lookup: type a single word and see what it maps to before you use the character somewhere else.',
          'The honest framing matters. This is not an emoji search engine and not a full emoji set: 150 headwords, built for the words people actually write day to day. What that buys you is predictability — the same sentence always translates the same way, nothing is fetched, and the coverage line keeps the result from overstating itself. If a word is not in the dictionary, the page says so by leaving it alone rather than guessing.',
        ],
      },
      {
        heading: 'How the translation works inside your browser',
        paragraphs: [
          'When the page loads, the 150 entries flatten into one word-to-character map: every headword and every extra keyword points at its character, and on the rare chance a keyword repeats, the first entry wins so the headwords stay authoritative. Translation then walks your text with a letter-run tokenizer built on a Unicode-aware pattern, so whole words are matched and everything else — punctuation, digits, spacing — stays glued exactly where it was.',
          'Lookup is case-insensitive with one plural rule and nothing more: an exact hit first, then a trailing ies → y (cherries to cherry), then es (boxes to box), then s (dogs to dog). Heavier stemming would silently translate words the dictionary never approved, so beyond that rule an inflected form matches only when an entry lists it as a keyword — running lands the runner because the run entry lists it, and a made-up form passes through.',
          'The result recomputes on every keystroke, and a second walk over the text counts the words the dictionary missed, which is where the coverage numbers come from. In the emoji-line mode the characters join with spaces and land after a blank line, with trailing whitespace trimmed so the strip does not ride on stray newlines.',
        ],
      },
      {
        heading: 'Step by step: sentence in, emoji out',
        paragraphs: [
          'Type or paste a sentence into the field labeled Your text — the paste button next to the label fills it from your clipboard — or press Try a sample, which loads a built-in sentence without fetching anything. Matches and characters appear live in the pane labeled Translated (live), with a count of matches beside it.',
          'Under that sits the How the emoji land selector with its three options: Append after each matched word, Replace matched words, and Emoji-only line below the text. Below the output, a coverage line spells the situation out: Matched X of Y words, then the dictionary size and the promise that unmatched words pass through untouched. When at least one word matched, a card appears with the emoji-only line — one character per matched word, in reading order.',
          'Two copy buttons finish the loop: Copy translated for the full output and Copy emoji line for the strip on its own, each flipping to Copied for a moment so the click visibly landed. Further down, View the built-in dictionary expands every entry as a chip — 150 words with the computed keyword total in the same line — where +N counts the extra keywords that map to the same character.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'There is exactly one setting, and it changes what the output is for. Append keeps the sentence readable — the words stay and the characters ride after them — which suits captions and notes people will actually read. Replace turns the matched words into pictograms and leaves the rest as text, which suits playful posts where the picture is the point. Below leaves the sentence completely intact and gathers the characters into a strip underneath, which suits adding color without touching the original.',
          'The mode choice is the only thing this page remembers: it persists in this browser under the key sow-emoji-translator-settings-v1, so the next visit opens where you left off. The text itself is deliberately not remembered — close the tab and it is gone, which is the right trade for a tool that usually carries disposable captions.',
          'The sample sentence is worth one look regardless of mode: it is written so that roughly half its words match, which is the honest typical rate for everyday prose and a fair preview of what the coverage line will tell you about your own text.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'A keyboard\u2019s emoji search finds one character at a time and leaves the rewriting to you; this page rewrites the whole sentence and shows every mapping at once, which is the difference it earns when the job is a caption rather than a single wink.',
          'Generative text-to-emoji services cover any vocabulary, but they need a round trip to a server, they answer at their own pace, and you cannot inspect why a word became what it became. Here the whole dictionary ships with the page, the answer is immediate and deterministic, and the rules — the plural rule, the whole-word boundary, the pass-through — are stated on the page instead of hidden in a model.',
          'The trade is stated rather than buried: coverage is 150 headwords, not the full emoji set. For everyday caption work that coverage is the point; for technical, foreign-language or figurative language, the honest answer is that this tool passes the words through instead of inventing a match.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The dictionary is small by design, so the common surprises are all coverage: technical terms, brand names and non-English words pass through, and the coverage line is the first thing to read when a translation looks sparse. Words with several meanings get one fixed answer — like and good both land the thumbs-up character, and orange lands the citrus, not a color square.',
          'The plural rule is the only stemming, so watch its edges: longer inflections match only when listed, and a possessive like cat\u2019s tokenizes as cat followed by a stray s — the word matches, the remnant passes through alone. Digits never match, and punctuation stays exactly where you typed it, so pizza followed by three exclamation marks gains its slice before the marks rather than eating them.',
          'If nothing matched at all, the emoji-line copy button stays disabled because there is no line to copy, and the output pane shows your sentence unchanged. Check the dictionary panel before concluding a word is mishandled — what you see in that list is everything the tool knows, with no hidden second table behind it.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'The text you paste lives in this tab\u2019s memory only. It does not autosave, a reload clears it, and nothing is ever transmitted — the browser\u2019s network tab will show nothing but the page itself, because the dictionary ships with the page and the translation is string work in this tab.',
          'The one exception is the mode choice, which persists in this browser under sow-emoji-translator-settings-v1 so the tool opens the way you left it. The sample, the dictionary panel and the copy buttons all read from and write to this tab only.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Every entry in the dictionary is a Unicode character, and some are two: a number of them carry a variation selector, the code point U+FE0F that asks a device to render the glyph in its emoji form. That is why a single translated word can paste as more than one code point — and if you are curious, pasting the output into this site\u2019s Unicode Inspector lists the selector by name, row by row.',
          'The headwords are the stable surface. Keywords bend the same character toward related words — doughnut and donut share a character, espresso and latte share the coffee cup, puppy and doggo share the dog — and the chip list marks each headword with a +N count so the shape of the dictionary is visible at a glance. The keyword total next to the 150 headwords is computed from the list itself, not stated by hand.',
          'One habit on this page: characters are named by description rather than printed in the page\u2019s copy, because the characters belong in your text. The tool itself is the place to see them — type the word and the character appears exactly where it will be used.',
        ],
      },
    ],
  },

  // ------------------------------------------------------ unicode-inspector
  'unicode-inspector': {
    lede: [
      'Unicode Inspector lays your text out character by character: one table row each, with the character, its U+ code point, decimal value, UTF-8 byte sequence and a coarse class — Letter, Digit, Punctuation, Symbol, Space, Mark, Invisible. The standout job is finding the invisible passengers that ride along when text is copied between apps: zero-width spaces, joiners, soft hyphens, byte order marks, direction marks and isolates, non-breaking spaces, tabs and line breaks all get a named, tinted row you can spot at a glance.',
      'Typographic spaces — the em space, thin space and friends that word processors insert quietly — are flagged too, with honest names, because they break exact matching while looking like nothing at all. A block-level summary counts seven coarse ranges and calls itself coarse; the table and scan caps are stated in the page instead of silent; and every number is computed in this tab as you type.',
    ],
    sections: [
      {
        heading: 'What Unicode Inspector is for',
        paragraphs: [
          'Most text trouble that looks like nothing is an invisible character: a script that refuses to match a supposedly identical string, a form that rejects a pasted value, a diff showing two blank differences, a file that will not parse. The cause is usually a zero-width space picked up from a chat app, a non-breaking space from a word processor, a byte order mark from an export — none of them printable, all of them real characters with real code points.',
          'This page makes them visible and named. Paste the suspect text and read which characters are actually there, with the code point as the truth. It doubles as a plain character reference: any character\u2019s U+ value, decimal value and UTF-8 bytes are one paste away, and the block summary answers the coarser question of what kind of text you are holding — ASCII-only, Latin with accents, CJK, emoji-heavy.',
        ],
      },
      {
        heading: 'How the scan works inside your browser',
        paragraphs: [
          'The analyzer walks the text one code point at a time, so multi-codepoint characters such as flags or skin-tone sequences stay intact rather than splitting into lone halves. For each character it records the code point in U+ form, the decimal value, the UTF-8 byte sequence — computed with the browser\u2019s own text encoder — and a class from Unicode category tests.',
          'The name column comes from a curated watchlist, not the full Unicode name database: a named table of the invisible family — zero width space, joiners, direction marks and isolates, byte order mark, soft hyphen, non-breaking space, the control characters — plus range rules for variation selectors, the typographic spaces, the replacement character and the guaranteed-invalid noncharacters. Anything on that watchlist is flagged and tinted; everything else is classified and left alone.',
          'Two caps keep long pastes from stalling the tab: the per-character table shows the first 2,000 characters, and the counts and block summary scan up to 100,000. Both limits are stated in the page when they bite, and the whole analysis recomputes on every keystroke.',
        ],
      },
      {
        heading: 'Step by step: paste to report',
        paragraphs: [
          'Paste into Your text — the paste button beside the label reads your clipboard in this tab — or press Try a sample, which loads a built-in sentence with one of each headline offender planted inside: a zero-width space inside a word, a soft hyphen, a non-breaking space, an em space, a direction mark, a byte order mark at the end, plus accented and CJK text for contrast.',
          'Three stat cards fill immediately: Characters scanned, Flagged (invisible & suspicious) — which tints when there is something to see — and Non-ASCII. Below them, the Which rows to list filter offers All characters, Flagged / invisible only and Non-ASCII only. Read the Name column on the tinted rows; hovering a character cell shows the same name as a tooltip.',
          'Copy report (TSV) puts the currently shown rows on your clipboard as tab-separated text — a header row included, the char column escaped so tabs and newlines cannot break the columns — ready to paste into a spreadsheet or an editor, where the passengers can be cleaned out with real names in hand.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'One setting, the row filter, and it is remembered per browser under sow-unicode-inspector-settings-v1. All characters is the reading mode — every row in order, the way a character reference should read. Flagged / invisible only is the working mode when the job is finding passengers: the tinted rows surface with their names. Non-ASCII only narrows to everything above the ASCII range, the fastest view for spotting an encoding surprise in plain English text.',
          'The caps behave predictably. The table lists the first 2,000 characters and says so when there are more; the counts and the block summary cover the first 100,000 and say so when the paste is longer. The TSV report copies exactly the rows currently displayed — filter and cap included — so the report never silently disagrees with the screen.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Character map apps and Unicode chart sites are for browsing what exists; this page is for finding what is actually in your string. The direction of work is different: you are not looking up a name, you are asking a specific paste to account for itself.',
          'The usual alternative is a hand-typed pattern — a range for zero-width spaces, another for direction marks — and it works until the passenger is one the pattern never covered: a soft hyphen, a narrow no-break space, a variation selector. The watchlist here is curated in one place, each flag carries a plain-language name, and combining accents are deliberately never flagged, so ordinary accented text does not trip the alarm.',
          'The honest trade: this is a watchlist, not the full name database, and the block summary says coarse in its own heading. What it does — named flags, exact bytes, stated caps — it does entirely in this tab, with no paste-to-server step anywhere in the flow.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'A rare invisible character that is not on the watchlist will not be named — it still appears, with its code point and class, which is why the code point column is the thing to trust. The replacement character U+FFFD is flagged with a reason worth reading: it is a sign of broken encoding somewhere upstream, meaning the damage happened before the paste.',
          'A lone surrogate — half of a split pair — encodes to the replacement bytes EF BF BD, so its row shows what is really stored rather than pretending the half is a character. Empty states cover the remaining confusion: no text brings the prompt to type or paste, and a filter with no matches in the first 2,000 characters says exactly that instead of showing an empty table.',
          'If the Flagged count is nonzero but the table shows nothing tinted under your filter, the passenger is likely beyond the 2,000-row window: the flagged stat scans the full analyzed text, so the number can point at trouble the table cannot show — trim the text or scan it in chunks to bring the row into view.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Everything runs in this tab as you type: the text is not stored between visits and never sent anywhere. There is no upload and no request behind the sample — the analysis is string work and byte encoding in this tab, and the network tab will show only the page itself.',
          'The filter choice persists in this browser under sow-unicode-inspector-settings-v1. The text itself never does — close the tab and the inspected string is gone, which is the right default for a tool whose typical input is text you are worried about.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Code points and what you see as one character are different things. A single row here is a code point; a grapheme cluster — what a reader perceives as one character — can span several rows: a family emoji takes four or five, a flag takes a pair of regional indicators, and é typed as e plus the combining accent U+0301 takes two. That is not damage; it is how Unicode composes.',
          'UTF-8 length is worth a glance per row: ASCII characters take one byte, most Latin-accented letters two, Greek, Cyrillic, CJK and common punctuation three, and emoji four. Watching the bytes column is the quickest way to understand why a system that counts bytes — not characters — treats your short string as long.',
          'The display conventions are stated on the page and worth learning once: spaces render as an open-box glyph and tinted zero-width or control characters as a centered dot, because printing an actual zero-width space would print nothing. The code point column is the truth; the Char column is a courtesy. And the summary\u2019s seven buckets — ASCII, Latin-1 Supplement, Latin Extended, Greek & Cyrillic, CJK, the emoji blocks, everything else — answer what kind of text this is, not what block each character belongs to.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ review-check
  'review-check': {
    lede: [
      'Review Authenticity Check scores the textual signals people associate with inauthentic reviews: nine transparent meters covering exclamation density, ALL-CAPS words, superlatives and generic adjectives from built-in lists, first-person pronouns and concrete specifics as trust signals, repeated phrases, punctuation runs and unusual length. Every meter shows its computed value, its threshold and one plain-English reason; the overall 0–100 blend shows its weights, and the two trust signals are inverted in it and labelled as such.',
      'The honesty line sits at the top of the page and is worth repeating here: this is a heuristic, not a verdict. A high score means worth a closer look — never proof. The meters are deliberately neutral gray, because a red meter would claim a certainty the text cannot support, and the three strongest signals quote the exact sentences behind them so every number can be checked by eye.',
    ],
    sections: [
      {
        heading: 'What Review Authenticity Check is for',
        paragraphs: [
          'Reading a review before trusting it is the everyday job: a product page of breathless praise, a five-star rave with no detail in it, a one-star rant that could describe any business. This page scores the words themselves — the patterns experience associates with hype — and shows the work, so you can agree or disagree with the numbers.',
          'It is also useful in the other direction: checking your own review before posting, to see whether it reads as generic enthusiasm or carries the concrete detail that makes a review useful to strangers. What it is not is a detector of lies — it reads one review\u2019s text, one review at a time, and has no access to accounts, purchase history or platform data.',
        ],
      },
      {
        heading: 'How the scoring works inside your browser',
        paragraphs: [
          'The text is split into sentences after terminal punctuation, and the sentences into letter-and-number tokens. Against those tokens the meters count: exclamation marks per hundred words, words typed in all caps, hits on a built-in list of 23 superlatives and a list of 20 generic adjectives, first-person pronouns from a ten-word list, and specificity markers — digit runs, capitalized words that are not the sentence\u2019s opener (brand-like names), and time references from built-in unit, weekday, month and time-word lists.',
          'Repeated phrases are three-word sequences that never bridge a sentence break; the share of duplicated sequences drives that meter, and the first sentence to use a repeated phrase is quoted in the flags. Raw measures are normalized on one stated scale: the notable point lands at meter 50 and double it saturates at 100, which is why every threshold reads as a per-100-words figure. Length sits at zero inside the 25–500 word band and rises toward both edges, because very short reviews are hard to judge and very long ones are unusual.',
          'The overall score is a weighted blend of the nine meters with the weights shown, and the two trust signals — first-person pronouns and specificity — enter inverted: a personal, concrete review pulls the score down. Everything recomputes live as you type, entirely in this tab.',
        ],
      },
      {
        heading: 'Step by step: paste to scorecard',
        paragraphs: [
          'Paste one review into the field labeled One review — the page asks for a single review, not a page of them — or load a built-in sample: Try a sample: hype review loads a generic superlative rave that scores high, and Try a sample: specific review loads a mundane, concrete account that scores low. Both run without fetching anything.',
          'The Overall signal score card shows the 0–100 blend with a sentence spelling out the weights by name, and a note that the meter is neutral gray on purpose. Below it, nine meter cards each carry a score, a meter, a computed reason and — when the Show weights and thresholds switch is on — the threshold, the weight and the direction. The two trust-signal cards wear a small trust signal badge.',
          'The sentences behind the 3 strongest signals quotes the evidence, each line labelled as what tipped the meter or, for a trust signal, a reassuring signal shown for balance. Copy report puts a plain-text version on your clipboard: the honesty line, the overall score, every raw value and threshold, the blend weights and the quoted sentences.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'One switch: Show weights and thresholds, on by default, remembered per browser under sow-review-check-settings-v1. On, every meter card adds its threshold and weight — exclamation density 15%, ALL-CAPS words 10%, superlatives 15%, generic adjectives 10%, first-person pronouns 15%, specificity 15%, repeated phrases 10%, punctuation runs 5%, length 5%, the blend summing to 100. Off, the cards keep their scores and reasons and the page reads more quietly.',
          'The direction sentence under each weight is the part to read once carefully: for the two trust signals, high is reassuring and pulls the overall score down; for the other seven, high adds to the overall score. That asymmetry — suspicion signals and trust signals weighted on the same 0–100 scale — is the whole design, and the toggle exists so you can choose to see its machinery or just its output.',
          'There is no sensitivity slider, no calibration and no account: the thresholds are fixed and stated, which is what keeps the scorecard auditable. If you disagree with a threshold, the copied report gives you every number to argue with.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Automatic fake-review detectors exist, and their usual output is a verdict you cannot inspect — a percentage from a model, with the reasons hidden. This page takes the opposite shape: every threshold, weight and quoted sentence is visible, the word lists and their sizes are stated on the page, and the report copies out as plain text. You are meant to check the math, not trust it.',
          'It also keeps the review local. Pasting a review you are suspicious of into an upload-based checker sends the text — possibly someone else\u2019s words — to a stranger; here the analysis is counting and arithmetic in this tab and nothing is transmitted. There is no account and no per-day quota, because there is no server doing the work.',
          'The honest trade: no machine-learned patterns, no cross-referencing with platform data, no network of reviews to compare against. This tool reads text only — one review, its words, its punctuation — and says so at the top rather than implying more.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The failure mode to internalize first: a real review can contain every flagged pattern, and a fake one can contain none. Excitable genuine customers write in caps; practiced fakes write specific-sounding detail. The page says this at the top and again under the quoted sentences — the quotes are evidence for the meters, not accusations.',
          'Short texts break ratios, and the page says so: below 8 words, every number on the scorecard is noise and should be treated as a demo. The word lists are English, so a review in another language scores oddly on the list-driven meters while the raw counts — exclamation marks, caps, runs — still work mechanically. Numbers, prices and dates drive the specificity meter, so a review full of detail without numerals reads lower on that one meter than its usefulness deserves.',
          'Flags quote at most the three strongest meters that can point at a sentence, and long sentences are truncated at 220 characters in the quote. The length meter has no sentence to attribute, so it never appears among the quotes — its threshold line on the card carries the explanation instead.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Everything runs in this tab as you type: the review is not stored between visits and never sent anywhere. No upload, no model call, no account — the analysis is counting and arithmetic in this tab, and the network tab will show only the page itself.',
          'Only the show-weights toggle persists in this browser, under sow-review-check-settings-v1; the review text itself never does. Close the tab and the pasted words are gone, which suits a tool whose input is often someone else\u2019s writing.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The normalization scale explains most of the numbers: a meter at 50 means the raw measure hit its notable point — four exclamation marks per hundred words, five percent all-caps, three superlatives per hundred, eight generic adjectives per hundred, four first-person pronouns per hundred, two-and-a-half specificity markers per hundred, five percent repeated three-word sequences — and double the notable point saturates the meter at 100. Reading the threshold line on each card is faster than memorizing that.',
          'The trust inversion is the part people misread, so it is labelled twice: on the card and in the blend sentence. A review that says I, my, we — that names a weekday, a price, a time — is doing what genuine reviews do, so those meters pull the overall down. The word-list sizes — 23 superlatives, 20 generic adjectives, the pronoun list, the time-reference sets — are stated on the page rather than hidden, and matching is whole-word and case-insensitive.',
          'The two samples are calibration instruments: load the hype one, note which meters moved, load the specific one, and you have read the tool\u2019s worldview in a minute. The report is the durable artifact — every raw value, threshold and weight in plain text, ready to paste wherever the discussion about the review is happening.',
        ],
      },
    ],
  },

  // ----------------------------------------------------------- html-entities
  'html-entities': {
    lede: [
      'HTML Entities escapes and unescapes live as you type, in both directions. Escape offers three modes: Basic, which covers the five markup-critical characters; All non-ASCII, which additionally turns every code point above 127 into a numeric &#xHHHH; reference; and Named, which uses a built-in table of 65 real HTML5 named entities — amp, nbsp, hellip, mdash, euro, the Greek letters and more — falling back to a numeric reference for anything it does not know, because an invented name renders as literal text in a browser.',
      'Unescape handles named, decimal &#NNNN; and hex &#xHHHH; references in one pass, and it is deliberately strict: a reference only decodes when it ends with a semicolon, named lookup is case-sensitive, numeric values are range-guarded, and whatever does not decode passes through untouched and is counted. A breakdown list names every replacement found, so the transform can be checked by eye rather than taken on faith.',
    ],
    sections: [
      {
        heading: 'What HTML Entities is for',
        paragraphs: [
          'Five characters cannot be dropped into HTML as themselves: the ampersand starts a reference, the angle brackets start and end tags, and the two quote marks delimit attributes. Escaping them is the daily job — embedding user-supplied text in a page, writing code samples in a blog post, putting a query string into markup without breaking it.',
          'The other direction is just as common: a blob of numeric references arrives in a content-management field or a template and nobody can read it; paste it here and the text comes back. Between the modes the tool also answers encoding questions — how a character becomes a numeric reference that survives an ASCII-only pipeline, and which of your characters have real names worth using.',
        ],
      },
      {
        heading: 'How the transform works inside your browser',
        paragraphs: [
          'Escape walks the text one code point at a time. The five markup-critical characters go first: ampersand, both angle brackets and the double quote keep their classic named forms, while the apostrophe becomes the numeric &#39; in Basic and All non-ASCII modes and &apos; in Named mode — the numeric form is valid in HTML and XML alike. In All non-ASCII mode, every remaining code point above 127 becomes an uppercase hexadecimal reference.',
          'Named mode looks each non-ASCII character up in a reverse table built from 65 real HTML5 names and falls back to numeric for anything else. The table is checked against the HTML5 named-reference list precisely because a made-up name does not error — it renders as literal text in a browser, the kind of failure that hides until someone reads the page.',
          'Unescape is a single pass with one pattern that only matches references ending in a semicolon. Decimal and hexadecimal bodies parse to numbers, which are range-guarded to 0 through U+10FFFF with surrogates excluded — half of a surrogate pair is not a character on its own, and the decode step would fail on it. Names are looked up case-sensitively. Counts are kept as it goes: references found, decoded, and passed through untouched.',
        ],
      },
      {
        heading: 'Step by step: paste to copy',
        paragraphs: [
          'Pick a direction with the Escape / Unescape chips. In Escape mode the three mode chips — Basic (the five markup-critical characters in its label), All non-ASCII numeric, Named where possible — choose how far the escaping goes; in Unescape mode the mode chips dim, and a line explains why: unescape understands all three encodings at once.',
          'Paste into Input and the output pane fills live, labeled Escaped or Unescaped to match the direction, with a count line beneath: N characters found, N entities found, or nothing to transform yet. Try a sample loads mixed markup — an anchor tag, accents, curly quotes, a fraction, a copyright mark and an approximation sign that is deliberately not in the named table, so the numeric fallback shows itself. Clear wipes the draft.',
          'Below the panes the breakdown does the checking for you: the first 12 distinct replacements as chips, from → to, and in unescape mode a Passed through untouched list where each survivor carries its reason — name not in the built-in table, number outside the Unicode range, surrogate code point — with the tally: N of M references did not decode. Copy puts the output on the clipboard.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Basic is the mode for the everyday job: text about to be embedded in a page needs exactly the five markup-critical characters escaped and nothing else, keeping the source short and readable. All non-ASCII is the mode for hostile pipelines — legacy systems, email templates, anything that mangles UTF-8 — where turning every accent and symbol into an ASCII-safe numeric reference is the point. Named where possible is the mode for source that humans will keep reading: nbsp, mdash and euro are self-documenting in a way a bare hexadecimal number is not.',
          'Direction and mode persist in this browser under sow-html-entities-settings-v1, and the text itself autosaves as a local draft under sow-html-entities-draft-v1, so a half-finished transform survives a reload. Clear wipes the draft when you are done; both keys are named in the privacy strip on the page.',
          'The direction chips are the first thing to check when output looks wrong: escape and unescape share the same input pane by design, so an escaped blob fed in with Escape still selected just escapes further — flip to Unescape and the same text decodes.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Developer consoles and one-line library calls do the same transform, but they hide the result inside a build step; this page shows both directions side by side, updates as you type, and names every replacement so a subtle mistake — one entity left standing, one name mis-cased — is visible before the copy.',
          'Entity reference sites list thousands of names for browsing; this tool transforms your text and states its coverage honestly: 65 names, with numeric fallback instead of guessing. That is the safer shape for a transform — an unknown name passing through with a count is a visible fact, while an invented name in the output is a bug that ships.',
          'Against upload-based converters the difference is structural: these are two single-pass string transforms computed in this tab, with nothing sent anywhere — which matters when the text being escaped is credentials, tokens or customer data that should not leave the machine.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Semicolon strictness is the first limit to meet: a reference without its semicolon is not decoded, because the pattern only matches complete references. Browsers do silently decode some legacy semicolon-less forms in text content; this tool refuses to guess, which is the conservative reading and the one that keeps round-trips predictable. The fix belongs in the source, not the tool.',
          'Case-sensitivity follows HTML: &AMP; is not the same reference as &amp; here and stays as typed. Named unescape covers the 65-name built-in table; other perfectly valid HTML5 names pass through untouched and are counted, so the pass-through list is not an error report — it is the boundary of the table, stated.',
          'Surrogates and out-of-range numbers stay as typed with their reasons shown. Line endings are normalized to LF on paste, which matters when the output is destined for a context where a stray carriage return would show as a broken character. If the count line says nothing to transform yet, the input has no markup-critical characters (escaping) or no complete references (unescaping) — both are facts about the text, not failures.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Both directions are single-pass string transforms that run in this tab as you type — the text never leaves this page. There is no request behind the sample; it is embedded in the code.',
          'What persists stays in this browser: the text autosaves to a localStorage draft under sow-html-entities-draft-v1, and the direction and mode choices under sow-html-entities-settings-v1. Clear wipes the draft on demand. If the text you are escaping is sensitive, Clear and a closed tab are the full cleanup — there is nothing on a server to wipe.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The five markup-critical characters earn their list: the ampersand opens a reference, the less-than sign opens a tag, the greater-than sign closes one, and the two quote marks delimit attribute values. Numeric references work anywhere a character can appear; named references are worth preferring in source humans read, but they only exist where names exist — hence the fallback.',
          'Decimal and hex forms are equivalent to the parser — the same character comes out of either — and the tool emits uppercase hex for stability. The U+10FFFF ceiling is the top of the Unicode range, and the surrogate exclusion is not pedantry: surrogates are the internal halves of characters beyond the Basic Multilingual Plane, and treating one as a character is exactly the bug that produces replacement characters downstream.',
          'The sample is a teaching instrument: it contains an approximation sign deliberately outside the 65-name table, so escaping it in Named mode shows the numeric fallback in action, and unescaping the result shows the pass-through counting in reverse. One round trip through the sample is usually enough to understand both directions.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------ recipe-units
  'recipe-units': {
    lede: [
      'Recipe Converter does the four conversions a kitchen actually asks for: volume in cooking units through exact published factors anchored to the milliliter; ingredient amounts — cups, tablespoons, teaspoons — into grams and ounces through per-cup averages for 25 ingredients, labeled as estimates; a recipe scaler that multiplies quantities by ×¼ through ×8; and oven temperatures between Fahrenheit and Celsius, both ways.',
      'The labeling is the point. The US volume set derives from the exact US gallon and the UK set from the exact imperial gallon, with the differences — a UK fluid ounce about 4% smaller, a UK pint about 20% larger — stated on the panel rather than hidden. The gram weights are the commonly published averages with the caveat in the same breath: brands and humidity differ. The scaler re-emits vulgar fractions where they are clean and decimals where they are not, and lines it cannot parse pass through unchanged, counted.',
    ],
    sections: [
      {
        heading: 'What the Recipe Converter is for',
        paragraphs: [
          'The recurring jobs: a US recipe in a metric kitchen — cups into grams and milliliters; a UK recipe in a US one, where pint names a different measure than the word suggests; doubling a batch for a crowd or halving it for two, without multiplying each fraction by hand; and a Fahrenheit oven dial read by a Celsius-trained baker.',
          'One panel per job, all on one page: Volume ⇄ volume for the liquid measures, Ingredient ⇄ grams / ounces for weighing instead of scooping, the Recipe scaler for whole ingredient lists, and Oven °F ⇄ °C for the dial. Everything computes as you type, in this tab, and results come back in forms a person can actually measure — a clean half-cup rather than 0.500.',
        ],
      },
      {
        heading: 'How the math works inside the tab',
        paragraphs: [
          'Volume pivots through the milliliter: the typed value multiplies by the source unit\u2019s exact milliliter figure and divides by the target\u2019s. The US set derives from the exact US gallon — 231 cubic inches, 3,785.411784 ml — so a US teaspoon is exactly 1/768 of it, a tablespoon 1/256, a fluid ounce 1/128, a cup 1/16, a pint 1/8 and a quart 1/4. The UK set derives from the exact imperial gallon, 4,546.09 ml. Kitchen shorthand rounds the small units — 5 ml, 15 ml — and the panel shows both truths side by side in the unit notes.',
          'Ingredient conversion multiplies the amount by the selected ingredient\u2019s published grams-per-cup average, with tablespoon and teaspoon derived exactly as a sixteenth and a forty-eighth of the cup, and the ounce exact at 28.349523125 g. The reverse direction divides the same way, so grams come back as cups, tablespoons, teaspoons and ounces at once.',
          'The scaler parses one ingredient per line: a quantity (decimals, plain fractions, mixed numbers like 1 1/2, and vulgar fraction glyphs), then a unit matched singular or plural against the volume-and-weight list, then the ingredient text. Quantities multiply by the chosen factor and re-emit as vulgar fractions where the result is clean — halves, thirds, quarters, eighths — and plain decimals otherwise. The oven fields convert with the affine formula, °F = °C × 9/5 + 32, each field writing the other live. All of it is plain arithmetic in this tab.',
        ],
      },
      {
        heading: 'Step by step: four panels, one page',
        paragraphs: [
          'Volume ⇄ volume: pick the US or Metric preset chip — it changes the selected units and leaves typed values alone — then type into Volume A or Volume B; both sides convert either way, a swap button exchanges the units, and a line beneath shows the working factor with its note, like the teaspoon\u2019s exact gallon fraction. The digits row sets significant figures from 3 to 8.',
          'Ingredient ⇄ grams / ounces: pick an ingredient — the dropdown shows each one\u2019s per-cup figure — type an amount, and choose cups, tbsp, tsp, grams or ounces. Volume amounts return grams and ounces; weight amounts return cups, tablespoons, teaspoons and ounces. The honesty note beneath says what the numbers are: published averages, exact cup fractions, an exact ounce.',
          'Recipe scaler: choose a factor chip — ×¼, ×½, ×1, ×1½, ×2, ×3, ×4, ×8 — paste lines into Recipe lines, and read the Scaled pane with its count: N lines scaled, M passed through unchanged. Try a sample loads a short list that deliberately includes 2 eggs, a line with no unit, so the pass-through behavior is visible immediately; the passed lines are listed with line numbers and reasons. Copy takes the scaled list. Oven °F ⇄ °C: type either field and the other fills, with the fan-assist note beneath.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'Significant digits — 3 to 8, default 6 — are the display honesty control: fewer digits for a card on the fridge, more for checking a factor against a published table. The presets change which units are selected, not the math. The factor chips cover quarter through eightfold, the realistic range of cooking arithmetic, and the factor is remembered with everything else.',
          'Persistence is split the way the inputs are: the scaler\u2019s ingredient list autosaves as a local draft under sow-recipe-units-draft-v1, while the unit pair, ingredient row, factor, digit count and oven fields persist as settings under sow-recipe-units-settings-v1. Clear wipes the draft; the privacy strip names both keys.',
          'The ingredient dropdown is where the estimates live: each option shows its grams-per-cup figure, and picking the closest match — bread flour at 127 grams per cup versus all-purpose at 120 — matters more than any digit setting when precision is the goal.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'General unit converters convert volume to volume and stop; they cannot turn a cup of flour into grams, because that requires a per-ingredient density. This page carries 25 published per-cup averages and says in the same sentence that they are estimates — the numbers and the honest labels together are what a search result usually strips out.',
          'A kitchen scale is the ground truth, and this tool does not compete with it: the estimates are for planning — shopping, scaling, substituting a weight for a scoop — before the scale comes out. Against blog conversions, the exact factors with their fraction notes (a US teaspoon is 1/768 of the gallon, not a rounded 5 ml) make the arithmetic auditable rather than folklore.',
          'And against doing it by hand, the scaler\u2019s value is the counting: it tells you which lines it scaled and which it passed through with reasons, so a recipe never comes back silently wrong because one line failed to parse.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'The per-cup gram weights are estimates and the page says so in those words: brands, packing and humidity move them. Scooped versus spooned flour is the classic gap — treat the gram figures as good planning numbers, and let a scale decide on baking day. The ounce and the tablespoon-cup and teaspoon-cup relations are exact; the averages are not.',
          'The scaler refuses to guess: lines with no quantity at the start, an unreadable quantity, a quantity over 1000 — flagged as a suspicious parse — or a unit outside the volume-and-weight list pass through unchanged, each with its reason and line number in the pass-through list. Units never silently consolidate — no teaspoon-to-tablespoon rewriting — and quantities scale in their own unit.',
          'The oven\u2019s fan-assist row is labeled as the rule of thumb it is — most guides suggest setting the dial about 20 °C or 25 °F lower for a fan oven, and every oven differs — and the temperature formula is affine rather than proportional, so there is no single multiplication factor between the scales. Invalid numbers in any field come back with plain-language reasons rather than a silent blank.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every panel computes in this tab as you type — nothing is sent anywhere, and the math is plain arithmetic with no library call behind it. The network tab will show only the page itself.',
          'What persists stays in this browser: the scaler\u2019s list autosaves as a draft under sow-recipe-units-draft-v1 and the controls under sow-recipe-units-settings-v1, so the unit pair, factor and digits wait for the next visit. Clear wipes the draft; nothing on any server needs wiping because there is no server in the flow.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'Volume precision in baking is exactly why the ingredient panel exists: a cup is a volume, flour is compressible, and the same measuring cup can hold noticeably different weights depending on how it was filled. Weighing removes the variable, which is why published recipes increasingly give grams — and why this panel labels its averages as estimates rather than pretending a cup of flour is a constant.',
          'The exact anchors are worth knowing once: the US gallon is 231 cubic inches by definition, the imperial gallon is 4,546.09 ml, and the international pound is 453.59237 g — the ounce\u2019s exact 28.349523125 g is a sixteenth of that. The US and UK sets share the names but not the sizes: a UK fluid ounce is about 4% smaller than a US one, and a UK pint about 20% larger, which is why both sets stay visible with their notes.',
          'The fraction output follows measurement habit rather than pure math: results re-emit as halves, thirds, quarters and eighths — the fractions measuring spoons actually come in — and fall back to trimmed decimals otherwise, so one and a half tablespoons prints as 1.5 and never 1.500. Three-line summary of the whole page: exact anchors, honest estimates, counted pass-throughs.',
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ coords
  coords: {
    lede: [
      'Coordinate Converter switches one point between the three notations people actually meet: decimal degrees, degrees-minutes-seconds (DMS) and degrees plus decimal-minutes (DM) — live in both directions, with range errors named in words and hemisphere letters or signs, whichever you prefer. From the same decimal fields it builds Google Maps and OpenStreetMap links, and a batch table converts up to 200 lat, lon lines with a per-row reason for every invalid one.',
      'The conversions are plain arithmetic in this tab: decimal splits into degrees, minutes and seconds rounded to exactly five decimals, with a carry when rounding lands on 60; DMS folds back with sign × (degrees + minutes/60 + seconds/3600). The map links are strings this page assembles and opens in a new tab — it fetches nothing — and the batch table never lets one bad line stop the run.',
    ],
    sections: [
      {
        heading: 'What the Coordinate Converter is for',
        paragraphs: [
          'Formats are the friction: a GPS unit or a photo\u2019s location panel speaks decimal degrees, a survey form or a hiking listing asks for DMS, a nautical or aviation habit prefers degrees and decimal minutes, and a map app wants something it can paste. This page is the meeting point — type a point in the form the panels accept and read it out in the others, at working precision.',
          'The batch panel covers the list-shaped job: a set of places for a trip sheet, points pulled from a spreadsheet, GPS decimals read out of photos. Paste lat, lon pairs, get DMS and DM for every valid line, and read a named reason for every invalid one instead of a silent skip.',
        ],
      },
      {
        heading: 'How the conversion works inside the tab',
        paragraphs: [
          'Decimal to DMS splits the absolute value: degrees are the whole part, minutes the whole part of the fraction times sixty, seconds the remainder times sixty — rounded to exactly five decimals, with a carry when the rounding lands on 60, and another when the minutes do. The hemisphere letter comes from the sign under a stated convention: zero and positive are N and E, negative S and W. DM shows degrees plus decimal minutes at whatever precision the slider sets.',
          'DMS to decimal folds the fields back with sign × (degrees + minutes/60 + seconds/3600), and every field is checked with named errors: negative degrees are rejected because degrees are the magnitude and the hemisphere chip carries the sign; minutes and seconds must sit between 0 and 60; the folded result must stay within ±90° latitude and ±180° longitude.',
          'The link builders assemble Google Maps and OpenStreetMap URLs from the current decimal values — a query-marker link for the first, a marker plus a zoom-15 map position for the second. They are strings this page builds, shown in full, copied or opened in a new tab; nothing is fetched by this page in making them.',
        ],
      },
      {
        heading: 'Step by step: one point or two hundred',
        paragraphs: [
          'Start in the Decimal ⇄ DMS ⇄ DM panel. Type a Decimal latitude and longitude — the paste button beside the latitude field splits a lat, lon pair into both fields for you — and four readouts fill in live: Lat DMS, Lat DM, Lon DMS and Lon DM. The toggle labeled hemisphere letters (N/S/E/W) instead of signs chooses the notation style, and the Decimal places slider runs from 3 to 7.',
          'For the other direction, type degrees, minutes and seconds into the DMS latitude and longitude fields and tap the N/S and E/W hemisphere chips; the decimal readouts fill beneath, or a named error explains what is out of range. Then the Map links from the decimal panel: a Google Maps row and an OpenStreetMap row, each showing its full URL with Copy and Open buttons.',
          'The Batch — lat, lon per line panel takes a list: one pair per line, separated by comma, semicolon or space, up to 200 lines. A status line counts what was read, how many pairs flagged invalid and how many empty lines were skipped; the table shows each input with its Latitude DMS, Longitude DMS and DM pair, and invalid rows show the line and the reason. Try a sample loads real points — Everest, K2, Denali, Uluru, the Sagrada Família — and the pairing note points out that GPS decimals read from a photo in the site\u2019s EXIF Studio paste straight in.',
        ],
      },
      {
        heading: 'Choosing the settings',
        paragraphs: [
          'The hemisphere toggle and the decimal-places slider are the display choices, both remembered per browser. Letters — N, S, E, W — read naturally on paper and charts; signed numbers paste into APIs and spreadsheets without a parsing step. The toggle exists because both habits are common and neither is universal. The slider affects the DM readouts, the decimal echo of the DMS panel and the map links; DMS seconds always carry their five decimals regardless.',
          'Persistence follows the inputs: the batch list autosaves as a local draft under sow-coords-draft-v1, while the display choices and every typed field — decimals, DMS fields, hemisphere chips — persist as settings under sow-coords-settings-v1, so a half-finished conversion survives a reload. Clear wipes the batch draft.',
          'Precision has a place to stop: five decimal places on a degree is finer than the fix a handheld GPS reports, and the slider\u2019s range covers everything from trip-card rough to survey-pedantic. More digits are not more accurate — the source value decides that — so the default of 5 is a working choice, not a compromise.',
        ],
      },
      {
        heading: 'When this beats the alternatives',
        paragraphs: [
          'Map apps place pins but do not hand the point back in another notation; conversion pages that wrap a server do the arithmetic remotely and round without telling you. Here the working is stated — the five-decimal seconds, the 60-carry, the sign convention — and every error is named in words, so a past-the-pole latitude reads as past the pole rather than failing silently.',
          'Spreadsheet formulas can do the math, but they are where silent mistakes live: a sign dropped, a division by 60 forgotten, a latitude allowed past 90. The batch table applies the same checks per line and keeps going — one malformed line never costs the rest of the list.',
          'The honest boundary: this page converts notation only. It does not transform between geodetic datums, does not produce geohashes, plus codes or grid references, and does not look up addresses. What it does — three notations, two map links, a checked batch — it does entirely in this tab.',
        ],
      },
      {
        heading: 'Limits and troubleshooting',
        paragraphs: [
          'Range errors are named, which makes them debuggable: a latitude past ±90° is told apart from a typing slip (not a number — digits with an optional decimal point and sign), longitude past ±180° notes that it wraps past the antimeridian, minutes and seconds must be between 0 and 60, and negative degrees are rejected with the reason that degrees are the magnitude — the hemisphere chip carries the sign.',
          'The batch panel stops at 200 lines and says so — showing the first 200 of N lines — rather than quietly truncating. Separators are comma, semicolon or whitespace; a line with anything else comes back with the expected-two-numbers message. Empty lines are skipped and counted, not flagged as errors, and each row is judged independently so one bad line never stops the run.',
          'The map links only build when both decimal fields hold valid, in-range values — incomplete fields leave the panel showing its prompt instead of half a URL. The links open in a new tab by design: if one does not open, check for a popup blocker, then check that the decimal fields still contain the point you meant.',
        ],
      },
      {
        heading: 'What happens to your content',
        paragraphs: [
          'Every conversion runs in this tab. The map links are strings this page builds, not requests it makes — opening one sends the coordinates to the map service you chose, by you, in a tab you opened; the converter itself never transmits them.',
          'The batch list autosaves to this browser only, under sow-coords-draft-v1, and the display choices and typed fields under sow-coords-settings-v1; Clear wipes the draft. Nothing sits on a server, because nothing in the conversion flow touches one.',
        ],
      },
      {
        heading: 'Details worth knowing',
        paragraphs: [
          'The sexagesimal habit is old: degrees, minutes and seconds come from the base-60 astronomy of the Babylonians, carried into navigation and kept because sixty divides evenly by two, three, four, five and six. Degrees-plus-decimal-minutes is the seafaring compromise — whole degrees for the chart, decimal minutes for the plotter — which is why it survives in marine and aviation use.',
          'What the digits are worth on the ground: the fifth decimal place of a degree is on the order of a meter, and a second of latitude is roughly thirty meters, so five-decimal seconds describe positions far more precisely than a consumer GPS fix needs. That headroom is deliberate — the converter should never be the step that loses precision the source had.',
          'Conventions worth stating once: zero and positive read as N and E here, negative as S and W, and the page prints the convention instead of inferring it. DMS and DM round-trip through the tool at the stated precisions, and the batch table keeps hemisphere letters consistent with the toggle you set — one style across the whole list, not a mix.',
        ],
      },
    ],
  },
}
