// registry-fragments/text — the text category's catalog entries, merged
// from the Q5 build batches (A + B). SEO copy lives in seo.ts.

import type { AppDef } from '@/lib/registry'

// Registry fragment — the text batch A (five on-device text tools). The
// registry itself (src/lib/registry.ts) is edited by the merge lane; this
// file carries the five app definitions and their SEO strings in the exact
// shapes the registry and seo.ts consume, so the splice needs no re-authoring.
// The data-flow wording follows the on-device instant register: every tool
// here is a pure local function of the pasted text, zero network, zero
// uploads — and each entry says which parts persist to this browser, if any.


// Registry fragment — the four text-family instant tools from batch B:
// hashtag-remover, emoji-translator, unicode-inspector and review-check.
// Merged into the registry (src/lib/registry.ts) and seo.ts by the
// integration lane; this file only carries the definitions and SEO strings
// in the exact shapes those files consume. All four are fully on-device:
// zero network, no AI, nothing stored — the copy says so plainly.

export const TEXT_APPS: AppDef[] = [
  {
    id: 'readability',
    name: 'Readability Panel',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Six readability formulas, live counts and a what-to-tighten panel — as you type.',
    description:
      'Paste text and the panel computes six classic readability scores live — Flesch Reading Ease, Flesch–Kincaid Grade, Gunning Fog, SMOG, Coleman–Liau and the Automated Readability Index — with every formula shown verbatim under a "Show the formulas" disclosure, and the plain-English Flesch band table (60–69 reads as plain English) right beside them. The syllable engine is a documented vowel-group heuristic and the page says so, because honest scores beat confident ones. A second panel, "What to tighten", lists the three longest sentences with their word counts, the -ly adverbs and a rough passive-voice count, so there is something to act on rather than just a number. Everything is a pure function of the textarea: same text in, same numbers out, nothing uploaded.',
    icon: 'type',
    intents: [
      'readability checker',
      'flesch reading ease calculator',
      'flesch kincaid grade level',
      'gunning fog index calculator',
      'smog index calculator',
      'coleman liau index',
      'text readability score',
      'writing level checker',
    ],
    features: [
      'Six scores live: Flesch Reading Ease, Flesch–Kincaid, Gunning Fog, SMOG, Coleman–Liau, ARI',
      'Every formula shown verbatim under a "Show the formulas" disclosure whose state is remembered',
      'The plain-English Flesch band table, from 90+ very easy down to 0–29 very difficult',
      'A what-to-tighten panel: top 3 longest sentences, -ly adverbs, rough passive detection',
      'A documented syllable heuristic, labeled as one — close enough for trend, not for phonetics',
      'Live counts: words, sentences, paragraphs, characters, averages per sentence and per word',
      'Copy the whole panel as a plain-text report with one click',
      'The draft autosaves to this browser only (sow-readability-draft-v1); nothing is transmitted',
    ],
    howItWorks: [
      'Paste or type the text — every metric and score updates live as you type',
      'Open "Show the formulas" to check exactly how each score was computed',
      'Read "What to tighten", then copy the plain-text report',
    ],
    deviceNote:
      'Runs entirely in this tab. Syllable counts come from a vowel-group heuristic, so treat the scores as approximations, especially on short texts. The draft autosaves to this browser only.',
  },
  {
    id: 'overlap-check',
    name: 'Overlap Checker',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Compare two texts for shared phrases and similarity — a heuristic self-check, never a plagiarism verdict.',
    description:
      'Drop two texts side by side and watch what they share, live as you type: word-shingle overlap with the window size selectable from 1 to 5 words, Jaccard similarity, containment of A in B and B in A, unique shingle counts for each side, and a table of the top 12 shared phrases ranked by the words they cover. Shared phrases extend while every window stays shared, so a repeated sentence shows up whole instead of as overlapping fragments. The framing is honest from the first line: this is a self-check for reuse, accidental duplication and consistent sourcing — a heuristic, never a plagiarism verdict. The comparison sources stay in tab memory only; nothing is saved to the browser, not even as a draft.',
    icon: 'diff',
    intents: [
      'compare two texts',
      'text similarity checker',
      'jaccard similarity text',
      'find repeated phrases between documents',
      'duplicate content checker',
      'check if two texts are similar',
      'phrase overlap checker',
      'self plagiarism check',
    ],
    features: [
      'Word-shingle overlap with n selectable 1–5, default 3, live as you type',
      'Jaccard similarity plus containment A-in-B and B-in-A, each with its formula stated',
      'Top 12 shared phrases with counts per side and words covered, sorted by words covered',
      'Phrases extend across shared windows, so repeated sentences show up whole',
      'Unique shingle counts for each side, so you can see which text is the borrower',
      'Minimum phrase length setting filters the table; both choices are remembered',
      'The sample loads two drafts with a deliberately repeated sentence, so the overlap is visible immediately',
      'Sources stay tab-only — never saved to this browser, not even as a draft',
    ],
    howItWorks: [
      'Paste text A and text B — the metrics and phrase table update live',
      'Tune the shingle size and minimum phrase length until the picture is readable',
      'Copy the plain-text report — the heuristic disclaimer rides along in it',
    ],
    deviceNote:
      'Runs entirely in this tab. Both texts stay in tab memory only — nothing is saved to this browser and nothing is uploaded; only the two panel choices persist (sow-overlap-check-settings-v1).',
  },
  {
    id: 'accent-remover',
    name: 'Accent Remover',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Strip accents, straighten smart quotes and dashes, normalize ellipsis — live, with a change list.',
    description:
      'Paste text and the cleaned copy appears beside it as you type: Latin-script accents stripped via NFD with combining marks removed, smart quotes and dashes mapped to straight ASCII over a documented list (“ ” ‘ ’ — – → " \' -), the ellipsis normalized to three full stops, and repeated whitespace collapsed while paragraph breaks survive. The diacritic rule is deliberately narrow — marks come off Latin letters only, so Cyrillic, Greek and CJK pass through untouched and the tool counts how many such characters it left alone; distinct letters like ß, æ and ø are letters, not accents, and stay. A changed-character count and a before→after list of the first replacements make the transform checkable by eye. Copy the result or download it as .txt.',
    icon: 'type',
    intents: [
      'remove accents from text',
      'strip diacritics online',
      'replace smart quotes with straight quotes',
      'normalize unicode text',
      'em dash to hyphen converter',
      'remove special characters from text',
      'clean up pasted text',
      'accent remover',
    ],
    features: [
      'Latin-only diacritic stripping (NFD + combining-mark removal), live as you type',
      'Non-Latin scripts pass through untouched, with the count of characters left alone reported',
      'Smart quotes and dashes → straight ASCII over the documented mapping list',
      'Ellipsis normalized (… → ...) and repeated whitespace collapsed, each on its own remembered switch',
      'Changed-character count plus a before→after list of the first 12 distinct replacements',
      'Copy the cleaned text or download it as .txt',
      'The draft autosaves to this browser only (sow-accent-remover-draft-v1); nothing is transmitted',
    ],
    howItWorks: [
      'Paste the text on the left — the cleaned copy appears on the right, live',
      'Flip any of the four switches to change what the passes do; your choices are remembered',
      'Check the change list, then copy the result or download it as .txt',
    ],
    deviceNote:
      'Runs entirely in this tab. ß, æ and ø are distinct letters rather than accents, so they stay; other scripts pass through untouched and are counted. The draft autosaves to this browser only.',
  },
  {
    id: 'char-counter',
    name: 'Char Counter',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Ten platform limits with live gauges — and an SMS row that really knows GSM-7 from UCS-2.',
    description:
      'One textarea, ten live rows: X/Twitter post, SMS, Meta title, Meta description, Instagram caption, LinkedIn post, YouTube title, YouTube description, Pinterest description and Reddit title. Each row shows used/limit with a gauge bar, characters remaining, and an explicit "over" word when the limit is crossed — the state never rides on color alone. The SMS row does real GSM 03.38 work: GSM-7 detection with the extension table costing two units per character, a switch to UCS-2 at 70/67 per segment the moment any character falls outside GSM-7, segments and remaining-in-segment shown in a live preview line. Which rows appear is a remembered choice. The limits are labeled as publicly documented — platforms change them, and the footnote says exactly that.',
    icon: 'type',
    intents: [
      'character counter',
      'twitter character limit',
      'sms character counter',
      'meta title length checker',
      'instagram caption limit',
      'linkedin post character limit',
      'youtube title character count',
      'count characters for seo',
    ],
    features: [
      'Ten platform rows live as you type, each with used/limit, a gauge bar and characters remaining',
      'Over-limit rows turn destructive with an explicit "over" word — never color alone',
      'Real GSM-7 detection: basic charset at one unit, extension table (^ { } [ ] ~ | \\ and €) at two',
      'UCS-2 fallback at 70/67 per segment, with segments and remaining-in-segment in a live SMS preview line',
      'Row visibility is a remembered checkbox list, all on by default',
      'A live code-point count above the table, so the counting rule is visible',
      'Honest footnote: limits as publicly documented — platforms change them',
      'The draft autosaves to this browser only (sow-char-counter-draft-v1); nothing is transmitted',
    ],
    howItWorks: [
      'Paste or type the post, title or message — every row updates live',
      'Watch the gauge fill and the remaining count fall; crossed rows say "over" outright',
      'Read the SMS preview line for encoding, segments and what is left in the last one',
    ],
    deviceNote:
      'Runs entirely in this tab. Limits are as publicly documented — platforms change them — and counts are plain code points, not the weighted schemes some composers apply. The draft autosaves to this browser only.',
  },
  {
    id: 'hashtag-generator',
    name: 'Hashtag Generator',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Hashtag suggestions ranked from your own words — no trending data, no network call.',
    description:
      'Paste the post, caption or article and the generator mines it for candidate tags, ranked by frequency in your own words: single words (numbers and one-letter tokens out, a built-in list of ~120 common English filler words filtered) and multi-word phrases built from adjacent bigrams and trigrams seen at least twice, with a two-word phrase an equally frequent three-word phrase covers folded into the longer one. Each suggestion row shows the tag and its count; click rows to toggle them into a selection that renders as a copyable block with a total character count and an X budget check — "X leaves <n> characters for the post body". The honest line sits at the top: suggestions come from your own words, ranked by frequency — no trending data; that would need a network call this page does not make.',
    icon: 'type',
    intents: [
      'hashtag generator',
      'free hashtag suggestions',
      'hashtags from text',
      'instagram hashtag ideas',
      'extract keywords as hashtags',
      'camelcase hashtag generator',
      'frequency based hashtags',
      'hashtag character counter',
    ],
    features: [
      'Frequency-ranked candidate terms from your own words, live as you type',
      'Multi-word phrases from adjacent bigrams and trigrams above a frequency threshold',
      'CamelCase join option (#SocialMedia vs #socialmedia), remembered',
      'Click a suggestion row to toggle it into the selection set',
      'A copyable selection block with total characters and the plain X budget line',
      'Copy the selection or copy all suggestions with one click each',
      'List length of 10, 20 or 40 suggestions, remembered',
      'The text stays tab-only — never saved to this browser, not even as a draft',
    ],
    howItWorks: [
      'Paste the post, caption or article — suggestions appear live, ranked by your own word frequency',
      'Click the tags worth using to build a selection; the X budget line updates as it grows',
      'Copy the selection or the whole suggestion list, then clear what you came with',
    ],
    deviceNote:
      'Runs entirely in this tab. Suggestions come only from your own words — no trending data and no network call. The text is never stored; only the two panel choices persist (sow-hashtag-generator-settings-v1).',
  },

  {
    id: 'hashtag-remover',
    name: 'Hashtag Remover',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Strip hashtags out of text three ways — without touching URL fragments.',
    description:
      'Paste a caption or post and watch hashtags disappear live, three ways: remove them entirely, keep the words and drop only the #, or move every tag to the end as one block. The boundary rule is stated where you can check it — a # only counts as a hashtag after a space, the start of the text or an opening bracket, which is exactly why example.com/#anchor and example.com/page#section keep their fragments and C# stays whole. Trailing punctuation is treated as the sentence\'s, not the tag\'s, so "#great!" keeps its exclamation mark. An optional toggle strips http(s) and www. URLs too. Removed tags are counted and listed. Everything runs in this tab; the text autosaves to this browser only.',
    icon: 'type',
    intents: [
      'remove hashtags from text',
      'hashtag remover',
      'strip hashtags from caption',
      'delete all hashtags at once',
      'remove hashtags keep words',
      'move hashtags to end of post',
      'clean instagram caption',
      'hashtag remover online free',
    ],
    features: [
      'Three modes: remove entirely, keep the word and drop the #, or move all tags to the end as a block',
      'Word-boundary rule protects URL fragments (#anchor) and strings like C# — the rule is stated on the page',
      'Trailing sentence punctuation stays with the sentence, not the tag',
      'Optional toggle also strips http(s):// and www. URLs',
      'Live removed count plus the list of removed tags with occurrence counts',
      'Copy the result or download it as a .txt file',
      'Text autosaves in this browser (sow-hashtag-remover-draft-v1); mode and toggle persist too',
    ],
    howItWorks: [
      'Paste or type the text — the after pane updates live as you type',
      'Pick a mode and, optionally, the strip-URLs toggle',
      'Copy the cleaned text or download it as a .txt file',
    ],
    deviceNote:
      'Fully on-device: nothing is transmitted or logged. Hashtag detection is deliberately narrow — bare domains like example.com/page are left alone, and a # glued inside a word is never treated as a hashtag.',
  },
  {
    id: 'emoji-translator',
    name: 'Emoji Translator',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Add emoji to everyday words — from a small, honest built-in dictionary.',
    description:
      'Type or paste a sentence and matched everyday words get emoji, three ways: appended after each word, replacing the words, or gathered into an emoji-only line below the text. The dictionary is the tool\'s honest product — 150 curated entries covering food, animals, weather, objects, places and feelings, listed in full on the page with every keyword, no network lookup behind it. Matching is whole-word and case-insensitive with one documented plural rule (cherries → cherry, boxes → box, dogs → dog) and nothing more, so a live coverage line tells you exactly what matched: "matched X of Y words". Unmatched words pass through untouched. The pasted text stays in this tab only.',
    icon: 'smile',
    intents: [
      'add emoji to text',
      'emoji translator',
      'word to emoji converter',
      'text to emoji generator',
      'translate words into emoji',
      'emoji picker by word',
      'emoji translator for captions',
    ],
    features: [
      'Three modes: append after each matched word, replace matched words, or an emoji-only line below',
      'A built-in dictionary of 150 curated entries with every keyword visible on the page',
      'Whole-word, case-insensitive matching with one documented plural rule — no silent stemming',
      'Live coverage line: matched X of Y words, dictionary size stated in the same sentence',
      'Copy the translated text or copy the emoji-only line separately',
      'Zero network: the whole dictionary ships on this page',
      'The pasted text is tab memory only — only the mode choice persists',
    ],
    howItWorks: [
      'Type or paste a sentence — matches and emoji land live',
      'Pick how the emoji land: appended, replacing, or an emoji-only line below',
      'Copy the translated text, the emoji line, or both',
    ],
    deviceNote:
      'Fully on-device and honestly small: 150 entries built for everyday words, not a full emoji set — the exact count and the full list are on the page, and the coverage line never lets the result overstate what matched.',
  },
  {
    id: 'unicode-inspector',
    name: 'Unicode Inspector',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'See every character — and catch the invisible ones pasted in.',
    description:
      'Paste text and every character becomes a table row: the character, its U+ code point, decimal value, UTF-8 byte sequence and a coarse class (Letter, Digit, Punctuation, Symbol, Space, Mark, Invisible). The standout job is finding the invisible passengers that ride along when text is copied between apps — zero-width spaces, zero-width joiners, soft hyphens, BOMs, direction marks and isolates, NBSPs, tabs and CR/LF get a named, tinted row so you can spot and fix them. Typographic spaces and variation selectors are flagged too, with honest names. A block-level summary counts seven coarse ranges (ASCII, Latin-1, Latin Extended, Greek/Cyrillic, CJK, emoji, other) and calls itself coarse. Table capped at the first 2,000 characters with the cap stated; everything computed in this tab.',
    icon: 'binary',
    intents: [
      'find invisible characters in text',
      'zero width character finder',
      'unicode inspector',
      'hidden character detector',
      'find zero width space in text',
      'check text for hidden unicode',
      'utf-8 bytes of a character',
      'codepoint lookup table',
    ],
    features: [
      'One row per character: char, U+ code point, decimal, UTF-8 bytes, coarse class',
      'Invisible and suspicious characters (ZWSP, ZWNJ, ZWJ, LRM/RLM, isolates, BOM, NBSP, soft hyphen, tab, CR/LF) get a named, tinted row',
      'Typographic spaces (em space, thin space, figure space…) flagged as not-a-plain-space, honestly named',
      'Filter rows: all, flagged/invisible only, or non-ASCII only — remembered per browser',
      'Coarse block summary: seven buckets, labelled coarse, never pretending to be a block database',
      'Copy the table as TSV with control characters safely escaped',
      'Sample plants one of each offender so the tool proves itself in one click',
    ],
    howItWorks: [
      'Paste the text — the table and the flagged count update live',
      'Filter to flagged or non-ASCII rows and read the names of anything tinted',
      'Copy the report as TSV and clean the passengers out in your editor',
    ],
    deviceNote:
      'Fully on-device. The per-character table shows the first 2,000 characters (stated when hit) and analysis scans up to 100,000 — both caps are honest lines, not silent truncation. Combining accents are listed as Mark and never tinted, so ordinary accented text is not a false alarm.',
  },
  {
    id: 'review-check',
    name: 'Review Authenticity Check',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Score the textual signals behind sketchy-sounding reviews — a heuristic, never a verdict.',
    description:
      'Paste one review and nine transparent meters score the textual signals people associate with inauthentic reviews: exclamation density, ALL-CAPS words, superlatives and generic adjectives from built-in lists, missing first-person pronouns and missing specifics (numbers, prices, brand-like names, time references) as trust signals, repeated phrases, punctuation runs, and unusual length. Every meter shows its computed value, its threshold and one plain-English reason; the overall 0-100 blend shows its weights, and the two trust signals are inverted in the blend and labelled as such. The meters are deliberately neutral gray — color must not imply a verdict — and the honesty line sits at the top: a high score means worth a closer look, never proof. The three strongest signals quote the exact sentences.',
    icon: 'scan-search',
    intents: [
      'fake review checker',
      'review authenticity check',
      'detect fake reviews',
      'is this review fake',
      'spot suspicious reviews',
      'review text analysis',
      'review heuristic checker',
    ],
    features: [
      'Nine transparent meters: exclamation density, ALL-CAPS, superlatives, generic adjectives, first-person pronouns, specificity, repeated phrases, punctuation runs, length',
      'Two trust signals (first-person pronouns, specificity) shown raw but inverted in the blend, labelled as such',
      'Every meter states its computed value, threshold and one plain-English reason',
      'Overall 0-100 weighted blend with the weights shown — neutral gray meters, never red/green',
      'The 3 strongest signals quote the exact sentences behind them',
      'Two switchable samples: a hype review that scores high, a specific mundane one that scores low',
      'Copy a plain-text report with every raw value, threshold and weight',
    ],
    howItWorks: [
      'Paste one review — the scorecard updates live as you type',
      'Read the nine meters, their thresholds and the quoted sentences',
      'Copy the report and decide for yourself whether it is worth a closer look',
    ],
    deviceNote:
      'Fully on-device, one review at a time. The word lists are built-in and their sizes are stated on the page; a real review can contain every flagged pattern and a fake one can contain none — the tool says so at the top.',
  },
]
