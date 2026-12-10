// Registry fragment — the text batch A (five on-device text tools). The
// registry itself (src/lib/registry.ts) is edited by the merge lane; this
// file carries the five app definitions and their SEO strings in the exact
// shapes the registry and seo.ts consume, so the splice needs no re-authoring.
// The data-flow wording follows the on-device instant register: every tool
// here is a pure local function of the pasted text, zero network, zero
// uploads — and each entry says which parts persist to this browser, if any.

import type { AppDef } from '@/lib/registry'

export const TEXT_A_APPS: AppDef[] = [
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
]

export const TEXT_A_SEO_TITLES: Record<string, string> = {
  readability: 'Readability Panel — six readability scores, live',
  'overlap-check': 'Overlap Checker — compare two texts for shared phrases',
  'accent-remover': 'Accent Remover — strip accents and straighten punctuation',
  'char-counter': 'Char Counter — platform limits and real SMS segmentation',
  'hashtag-generator': 'Hashtag Generator — tags from your own words',
}

export const TEXT_A_SEO_DESCRIPTIONS: Record<string, string> = {
  readability:
    'Flesch, Flesch–Kincaid, Gunning Fog, SMOG, Coleman–Liau and ARI with every formula shown, plus a what-to-tighten panel. Runs entirely in this tab; the draft autosaves to this browser only.',
  'overlap-check':
    'Word-shingle overlap, Jaccard similarity, containment both ways and the top shared phrases between two texts. A heuristic self-check — the sources never leave the tab.',
  'accent-remover':
    'Strip Latin accents, straighten smart quotes and dashes, normalize the ellipsis and collapse whitespace, with a change list. The text never leaves this page.',
  'char-counter':
    'Live gauges for ten platform limits and an SMS row with real GSM-7/UCS-2 segmentation. Limits labeled as publicly documented; the draft autosaves to this browser only.',
  'hashtag-generator':
    'Frequency-ranked hashtag suggestions from your own words, with a copyable selection and an X budget check. No trending data — no network call.',
}
