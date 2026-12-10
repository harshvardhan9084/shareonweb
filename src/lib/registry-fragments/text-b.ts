// Registry fragment — the four text-family instant tools from batch B:
// hashtag-remover, emoji-translator, unicode-inspector and review-check.
// Merged into the registry (src/lib/registry.ts) and seo.ts by the
// integration lane; this file only carries the definitions and SEO strings
// in the exact shapes those files consume. All four are fully on-device:
// zero network, no AI, nothing stored — the copy says so plainly.

import type { AppDef } from '@/lib/registry'

export const TEXT_B_APPS: AppDef[] = [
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

export const TEXT_B_SEO_TITLES: Record<string, string> = {
  'hashtag-remover': 'Hashtag Remover — Strip Hashtags from Text',
  'emoji-translator': 'Emoji Translator — Add Emoji to Everyday Words',
  'unicode-inspector': 'Unicode Inspector — Find Invisible Characters',
  'review-check': 'Review Authenticity Check — Heuristic Fake-Review Signals',
}

export const TEXT_B_SEO_DESCRIPTIONS: Record<string, string> = {
  'hashtag-remover':
    'Remove hashtags three ways — delete, keep the words, or move them to the end — without touching URL fragments like example.com/#anchor. Runs live in your browser tab.',
  'emoji-translator':
    'Add emoji to everyday words from a built-in dictionary of 150 honest entries. Append, replace, or an emoji-only line — with a live matched-X-of-Y coverage line. Runs in your browser tab.',
  'unicode-inspector':
    'Every character, one row: code point, decimal, UTF-8 bytes, class — with invisible passengers (zero-width, BOM, NBSP, soft hyphen) named and flagged. Runs in your browser tab.',
  'review-check':
    'A heuristic, not a verdict: nine transparent meters score the textual signals associated with inauthentic reviews, with thresholds and weights shown. Runs in your browser tab.',
}
