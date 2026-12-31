// Per-tool SEO/GEO copy and FAQs — the "every tool ranks on its own search
// terms" layer. Written per tool, not templated: search engines and answer
// engines reward specific, honest phrasing, and each tool page should read
// like its own product. All claims here mirror actual app behavior.
//
// Keys are tool ids ('share', 'call', …). Mode-specific FAQs stay keyed under
// the variant ids ('drop', 'video-call', …) and surface when that mode is
// picked on the tool's landing page.

import type { AppDef } from '@/lib/registry'
import {
  CODES_SEO_TITLES,
  CODES_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/codes'
import { M1_SEO_TITLES, M1_SEO_DESCRIPTIONS, M1_SEO_FAQS } from '@/lib/registry-fragments/mercury-m1'
import {
  CONVERTERS_SEO_TITLES,
  CONVERTERS_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/converters'
import {
  SECURITY_SEO_TITLES,
  SECURITY_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/security'
import {
  VIEWERS_SEO_TITLES,
  VIEWERS_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/viewers'
import {
  Q8_SEO_TITLES,
  Q8_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q8'
import {
  Q11_SEO_TITLES,
  Q11_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q11'
import {
  Q12_SEO_TITLES,
  Q12_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q12'
import {
  Q13_SEO_TITLES,
  Q13_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q13'
import {
  Q14_SEO_TITLES,
  Q14_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q14'
import {
  Q15_SEO_TITLES,
  Q15_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q15'
import {
  Q16_SEO_TITLES,
  Q16_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q16'
import {
  Q17_SEO_TITLES,
  Q17_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q17'
import {
  Q18_SEO_TITLES,
  Q18_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q18'
import {
  Q19_DECK_SEO_TITLES,
  Q19_DECK_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q19-deck'
import {
  Q19_POSTER_SEO_TITLES,
  Q19_POSTER_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q19-poster'
import {
  Q19_LANDING_SEO_TITLES,
  Q19_LANDING_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q19-landing'
import {
  Q19_CERTIFICATE_SEO_TITLES,
  Q19_CERTIFICATE_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q19-certificate'
import {
  Q19_WIREFRAME_SEO_TITLES,
  Q19_WIREFRAME_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q19-wireframe'
import {
  Q20_BOOK_SEO_TITLES,
  Q20_BOOK_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q20-book'
import {
  Q20_SCREENPLAY_SEO_TITLES,
  Q20_SCREENPLAY_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q20-screenplay'
import {
  Q20_SCHEMA_SEO_TITLES,
  Q20_SCHEMA_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q20-schema'
import {
  Q20_SPECIMEN_SEO_TITLES,
  Q20_SPECIMEN_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q20-specimen'
import {
  Q20_NEWSLETTER_SEO_TITLES,
  Q20_NEWSLETTER_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q20-newsletter'
import {
  Q21_API_SPEC_SEO_TITLES,
  Q21_API_SPEC_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q21-api-spec'
import {
  Q21_FLOOR_PLAN_SEO_TITLES,
  Q21_FLOOR_PLAN_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q21-floor-plan'
import {
  Q21_STORYBOARD_SEO_TITLES,
  Q21_STORYBOARD_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q21-storyboard'
import {
  Q21_ITINERARY_SEO_TITLES,
  Q21_ITINERARY_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q21-itinerary'
import {
  Q21_CATALOG_SEO_TITLES,
  Q21_CATALOG_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q21-catalog'
import {
  Q22_SEATING_SEO_TITLES,
  Q22_SEATING_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q22-seating'
import {
  Q22_FAMILY_TREE_SEO_TITLES,
  Q22_FAMILY_TREE_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q22-family-tree'
import {
  Q22_MEAL_PLAN_SEO_TITLES,
  Q22_MEAL_PLAN_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q22-meal-plan'
import {
  Q22_WORKOUT_SEO_TITLES,
  Q22_WORKOUT_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q22-workout-plan'
import {
  Q22_CALENDAR_SEO_TITLES,
  Q22_CALENDAR_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q22-content-calendar'
import {
  Q23_STORY_BIBLE_SEO_TITLES,
  Q23_STORY_BIBLE_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q23-story-bible'
import {
  Q23_ROSTER_SEO_TITLES,
  Q23_ROSTER_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q23-roster'
import {
  Q23_SYLLABUS_SEO_TITLES,
  Q23_SYLLABUS_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q23-syllabus'
import {
  Q23_HOME_INVENTORY_SEO_TITLES,
  Q23_HOME_INVENTORY_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q23-home-inventory'
import {
  Q23_BABY_LOG_SEO_TITLES,
  Q23_BABY_LOG_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q23-baby-log'
import {
  Q24_HABIT_TRACKER_SEO_TITLES,
  Q24_HABIT_TRACKER_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q24-habit-tracker'
import {
  Q24_SUBSCRIPTION_TRACKER_SEO_TITLES,
  Q24_SUBSCRIPTION_TRACKER_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q24-subscription-tracker'
import {
  Q24_VEHICLE_LOG_SEO_TITLES,
  Q24_VEHICLE_LOG_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q24-vehicle-log'
import {
  Q24_ATTENDANCE_SEO_TITLES,
  Q24_ATTENDANCE_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q24-attendance'
import {
  Q24_JOB_APPLICATIONS_SEO_TITLES,
  Q24_JOB_APPLICATIONS_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q24-job-applications'
import {
  Q25_GARDEN_BED_SEO_TITLES,
  Q25_GARDEN_BED_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q25-garden-bed'
import {
  Q25_MEDICATION_LOG_SEO_TITLES,
  Q25_MEDICATION_LOG_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q25-medication-log'
import {
  Q25_RELEASE_NOTES_SEO_TITLES,
  Q25_RELEASE_NOTES_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q25-release-notes'
import {
  Q25_DATA_DICTIONARY_SEO_TITLES,
  Q25_DATA_DICTIONARY_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q25-data-dictionary'
import {
  Q25_LABEL_SHEET_SEO_TITLES,
  Q25_LABEL_SHEET_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q25-label-sheet'
import {
  Q26_GRADEBOOK_SEO_TITLES,
  Q26_GRADEBOOK_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q26-gradebook'
import {
  Q26_RENT_LEDGER_SEO_TITLES,
  Q26_RENT_LEDGER_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q26-rent-ledger'
import {
  Q26_LEND_BORROW_SEO_TITLES,
  Q26_LEND_BORROW_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q26-lend-borrow'
import {
  Q26_DEBT_PAYOFF_SEO_TITLES,
  Q26_DEBT_PAYOFF_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q26-debt-payoff'
import {
  Q26_TEST_RUNS_SEO_TITLES,
  Q26_TEST_RUNS_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q26-test-runs'
import {
  Q27_SEO_TITLES,
  Q27_SEO_DESCRIPTIONS,
} from '@/lib/registry-fragments/q27'

export interface Faq {
  q: string
  a: string
}

/** Hand-tuned search titles (the blue link) — intent-first, tool-named. */
const SEO_TITLES: Record<string, string> = {
  'share': 'Share — send files, text and folders between devices',
  'zip': 'Zip & Unzip — pack and unpack archives locally',
  'image': 'Image Toolkit — compress, convert, resize and crop',
  hash: 'Hash & Verify — MD5 and SHA-256 checksums',
  'encode': 'Base64 Encode & Decode — text and files, data URLs',
  'json': 'JSON Formatter — format, validate and minify',
  text: 'Text Tools — word counter, case converter, line cleanup',
  'password': 'Password Generator — strong, random, in your browser',
  'qr': 'QR Studio — QR codes with logos and batch export',
  call: 'Call — video and voice rooms with a link, no accounts',
  'screen': 'Screen — share your screen live from the browser',
  camera: 'Camera — live camera sharing, phone webcam, baby monitor',
  'voice': 'Voice — walkie-talkie, wireless mic and recorder',
  notepad: 'Notepad — write notes and code together, live',
  present: 'Present — slides on every screen, clicker on your phone',
  canvas: 'Canvas — draw together on a live whiteboard',
  roundtable: 'Poll Room — a quick room for chat and live polls',
  'co-browse': 'Browse Together — browse the same page together',
  'location-share': 'Live Location — share where you are, live',
  'live-captions': 'Live Captions — caption and translate speech',
  'pdf': 'PDF Toolkit — merge, split, organize and rotate',
  'pdf-view': 'PDF Viewer — read and search PDFs in your browser',
  'pdf-text': 'PDF to Text — extract every word as a .txt download',
  'images-to-pdf': 'Images to PDF — photos and scans into one PDF',
  'office-view': 'Word & Excel Viewer — open DOCX and XLSX online',
  'epub-view': 'EPUB Reader — read e-books in your browser',
  'audio': 'Audio Toolkit — trim, merge, pitch and analyze audio',
  'gif': 'GIF Studio — video to GIF or shrink a GIF',
  'frame-grab': 'Frame Grabber — pull PNG stills from any video',
  'recorder': 'Screen, Camera & Mic Recorder — capture to a local file',
  'upscaler': 'Image Upscaler — photo, pixel-art or crisp modes',
  'archive': 'Archive Explorer — open TAR archives, extract',
  'file-tools': 'File Workshop — split, merge and rename files',
  'encrypt': 'Encrypt — AES-256 password protection, no upload',
  'meta-scrub': 'Metadata Cleaner — strip EXIF & GPS from photos',
  'jwt': 'JWT Inspector — decode and verify tokens locally',
  'hash-file-batch': 'Batch Checksums — MD5 & SHA-256 for many files',
  'cron': 'Cron Studio — parse, explain and preview crons',
  'diff': 'Text Diff — compare two texts line by line',
  'uuid': 'ID Generator — UUID v4, v7 and ULID in bulk',
  'convert-units': 'Unit Converter — 73 units, bases, Roman numerals',
  'lorem': 'Placeholder Text Studio — seeded filler text',
  'fake-data': 'Fake Data Studio — seeded test records as CSV/JSON',
  'css-tools': 'CSS Style Studio — gradient, shadow, radius tools',
  'meta-tags': 'Meta Tag Studio — Open Graph & X cards, previews',
  'barcode': 'Barcode Studio — Code 128 and EAN-13, checksum',
  'calculator': 'Calculator Studio — scientific, with a tape',
  'percentage': 'Percentage Studio — discounts, tips, tax, change',
  'date-calculator': 'Date Math Studio — age, date gaps, business days',
  'bmi': 'Body Metrics Studio — BMI, calories, body fat',
  'loan': 'Loan & Interest Studio — EMI and amortization',
  'timer': 'Timer Studio — stopwatch, countdown, pomodoro',
  'picker': 'Random Picker Studio — wheel, dice, team splits',
  'regex': 'Regex Studio — live testing with groups',
  'csv': 'CSV & JSON Studio — RFC 4180 conversions',
  'color': 'Color Studio — HEX/RGB/HSL, WCAG contrast',
  'signature': 'Signature Studio — draw or type, transparent PNG',
  'invoice': 'Invoice Studio — line items, tax, print-ready',
  'timezone': 'Time Zone Studio — world clock and meetings',
  'pdf-to-image': 'PDF to Image Studio — every page to PNG or JPG',
  'device-test': 'Camera & Mic Test — webcam & mic tests, live',
  'beautify': 'Code Formatter Studio — HTML, CSS, JS, SQL',
  'favicon': 'Favicon Studio — every size plus a real .ico',
  'watermark': 'Watermark Studio — text or logo, batch, tile',
  'typing-test': 'Typing Test Studio — WPM and accuracy, 15s–3min',
  'markdown': 'Markdown Studio — live preview, clean HTML',
  'stats': 'Statistics Calculator — mean, median, std dev',
  'number-to-words': 'Number to Words — cheque amounts, USD/INR & more',
  'morse': 'Morse Code Translator — text ↔ Morse, live audio',
  'font-changer': 'Font Changer — 13 Unicode styles for bios',
  'emoji': 'Emoji Finder — search, click to copy, no tracking',
  'json-to-ts': 'JSON to TypeScript — interfaces, dedup done right',
  'compress-pdf': 'PDF Compressor — shrink PDFs locally, pick quality',
  'time-card': 'Time Card Calculator — punch hours to gross pay',
  'grade': 'Grade Calculator — weighted grades and GPA',
  'todo': 'Local Checklist — a to-do list in your browser',
  meme: 'Meme Maker — multi-line captions, fonts, no watermark',
  'svg-convert': 'SVG to PNG/JPG Converter — any size, transparent ok',
  'cipher': 'Cipher Studio — ROT13, Caesar, Vigenère + brute',
  'due-date': 'Due Date Calculator — LMP, weeks, trimesters',
  'word-frequency': 'Word Frequency Counter — density + reading ease',
  'vcard': 'vCard & QR Generator — contact card as .vcf',
  'calendar-link': 'Add to Calendar Links — Google/Outlook + .ics',
  'px-rem': 'px ⇄ rem Converter — px, rem, em, % + clamp()',
  'binary': 'Binary to Text Converter — hex, octal, decimal',
  'sound-tools': 'Sound Tools — dB meter, tone, tuner, metronome',
  'tts': 'Text to Speech Reader — your browser’s own voices',
  'fuel-cost': 'Fuel Cost Calculator — trip cost, split per rider',
  'salary': 'Salary Converter — hourly to annual, OT included',
  'sleep': 'Sleep Calculator — 90-minute sleep cycle alarms',
  'pace': 'Running Pace Calculator — splits and race times',
  'one-rep-max': 'One Rep Max Calculator — 4 formulas + table',
  'fraction': 'Fraction Calculator — add, subtract, divide, steps',
  'quadratic': 'Quadratic Calculator — roots, vertex and steps',
  'spreadsheet': 'Spreadsheet Studio — xlsx & CSV with formulas',
  'chart-maker': 'Chart Maker — bar, line, pie, scatter from data',
  'resume': 'Resume Builder — ATS-friendly, print-perfect PDF',
  'video-studio': 'Video Studio — compress and trim with real ffmpeg',
  'bg-remove': 'Background Remover — AI cutouts on this device',
  'speed-test': 'Internet Speed Test — download, upload, ping, jitter',
  // --------------------------------------------------- R17 batch (101–126)
  'doc-summarizer': 'AI Document Summarizer — TL;DR and key points',
  'chat-with-pdf': 'Chat with PDF — answers strictly from your document',
  'ocr-studio': 'OCR Studio — text from images & scans, 12 languages',
  'email-assistant': 'AI Email Assistant — write, improve or reply, six tones',
  'meeting-notes': 'AI Meeting Notes Generator — transcripts to clean minutes',
  'ai-translator': 'AI Translator — 23 languages, natural or faithful style',
  'grammar-studio': 'Grammar & Paraphrasing Studio — fix grammar or paraphrase',
  flashcards: 'AI Flashcard Generator — notes to cards, Anki-ready CSV',
  'mini-crm': 'Mini CRM — a five-stage pipeline for freelancers, CSV',
  quotation: 'Quotation Generator — line items, GST/VAT, total in words',
  'expense-tracker': 'Expense Tracker — month totals, categories, budget line',
  'appointment-scheduler': 'Appointment Scheduler — slot grids and .ics invites',
  'inventory-manager': 'Inventory Manager — stock by SKU, low-stock alerts, value',
  'payment-reminder': 'Payment Reminder Generator — gentle, firm and final tones',
  'proposal-builder': 'Proposal Builder — client-ready proposals, Save as PDF',
  'profit-loss-calculator': 'Profit & Loss Calculator — gross, margins, bottom line',
  'citation-generator': 'Citation Generator — APA, MLA, Chicago, IEEE + in-text',
  'quiz-generator': 'Quiz Generator — notes to MCQs, take it in the page',
  'study-planner': 'Study Planner — day-by-day plan with spaced revision',
  'math-solver': 'Math Solver — step-by-step solutions, working shown',
  'mind-map': 'Mind Map Maker — outline to map, drag, SVG & PNG export',
  'flowchart-maker': 'Diagram & Flowchart Maker — shapes, arrows, SVG export',
  'api-tester': 'API Tester — send requests, inspect, copy as cURL',
  'sql-playground': 'SQL Playground — real SQLite in the tab, sample data',
  'og-preview': 'Open Graph Preview — see the social card before you post',
  'duplicate-file-finder': 'Duplicate File Finder — find duplicates by content hash',
  'webhook-inspector': 'Webhook Inspector — a live inbox for webhook requests',
  'html-css-playground': 'HTML CSS JS Playground — live preview, sandboxed',
  'color-palette-extractor': 'Color Palette Extractor — image colors, hex out',
  'password-strength': 'Password Strength Analyzer — entropy and crack time',

  // ------------------------------------------- latest batch (131–134) — hand-tuned
  'screen-light': 'Screen Light — white light, dimmer & strobe online',
  'prank-screens': 'Prank Screens — fake update & hacker typer',
  'mini-arcade': 'Mini Arcade — Snake & Flappy, free online games',
  'card-validator': 'Card Validator — Luhn check & card verifier',

  // ------------------------------------- Q3 batch — live and mobile
  'document-scanner': 'Document Scanner — Photos To PDF In Your Browser',
  'business-card': 'Business Card Scanner — OCR To vCard On Your Device',
  'whiteboard-capture': 'Whiteboard Capture — Clean Board Photos In-Browser',

  // ------------------------------------- Q2 batch — the mass quarter
  'video-to-audio': 'Video to MP3 — Extract Audio as MP3, M4A or WAV',
  'video-mute': 'Remove Audio from Video — Mute MP4, WebM, MOV',
  'video-speed': 'Change Video Speed — Slow Motion and Fast Forward',
  'video-rotate': 'Rotate a Video — 90, 180 Degrees and Flip',
  'video-crop': 'Crop a Video — Keep Any Region in Your Browser',
  'video-resize': 'Resize Video — 1080p, 720p and SD Web Sizes',
  'video-fps': 'Change Video Frame Rate — Convert to 30 or 24 FPS',
  'video-join': 'Join Videos — Merge Clips in Your Browser',
  'video-reverse': 'Reverse a Video — Play It Backwards, With Audio',
  'video-loop': 'Loop a Video — Repeat N Times or Boomerang It',
  'video-subtitles': 'Add Subtitles to a Video — Soft Track or Burn In',
  'frames-to-video': 'Turn Images Into a Video — Slideshow from Pictures',
  'video-metadata': 'Remove Video Metadata — Strip Tags and Chapters',
  'video-watermark': 'Add a Watermark to a Video — Text or Logo Stamp',
  'gif-loop': 'Change GIF Loop Count — Forever or Fixed, Lossless',
  'xml-format': 'XML Formatter — pretty-print, minify, XML to JSON',
  'yaml-format': 'YAML Formatter — YAML to JSON & JSON to YAML',
  'toml-format': 'TOML to JSON Converter — JSON to TOML Too',
  'json-to-csv': 'JSON to CSV Converter — Array of Objects to CSV',
  'csv-to-json': 'CSV to JSON Converter — RFC 4180, Type Inference',
  'delimiter-swap': 'Delimiter Converter — CSV, TSV, Pipe & Space',
  'json-schema': 'JSON Schema Generator & Validator',
  'json-diff': 'JSON Diff — Compare Two JSON Documents',
  'sql-format': 'SQL Formatter — Format Queries Online',
  'capture-groups': 'Regex Capture Groups Extractor & Table',
  'markdown-table': 'Markdown Table Converter — CSV, JSON, HTML',
  'relational-data': 'Sample Database Generator — Seeded Fake Data',
  duotone: 'Duotone Effect — Two-Color Photos In Your Browser',
  posterize: 'Posterize Image — Flat Color Levels In Your Browser',
  vignette: 'Vignette Effect — Soft Photo Edges In Your Browser',
  'film-grain': 'Film Grain Effect — Seeded Photo Noise In-Browser',
  'auto-crop': 'Auto Crop Image — Trim Uniform Borders In-Browser',
  'blur-region': 'Blur Image Regions — Redact, Pixelate Or Black Out',
  'image-blend': 'Blend Two Images — Multiply, Screen, Overlay Modes',
  'sticker-sheet': 'Sticker Sheet Maker — Print Grid For Up To 20 Images',
  'alt-text': 'Alt Text Generator — accessible image descriptions',

  // Q5 — the sound and the words.
  'ringtone-trimmer': 'Ringtone Trimmer — Cut a Song into a Ringtone',
  'audio-normalizer': 'Audio Normalizer — Even Loudness in Your Browser',
  'audio-fade': 'Fade In/Out — Add Fades to Audio in Your Browser',
  'voice-changer': 'Voice Changer — Shift Voice Pitch in Your Browser',
  spectrogram: 'Spectrogram Viewer — See Sound as a Picture',
  'audio-visualizer': 'Audio Visualizer — Export Your Music as a Video',
  'voice-notes': 'Voice Notes — Speech to Text in Your Browser',
  'tts-export': 'TTS File Export — Text to a Spoken WAV via AI',
  readability: 'Readability Panel — six readability scores, live',
  'overlap-check': 'Overlap Checker — compare two texts for shared phrases',
  'accent-remover': 'Accent Remover — strip accents and straighten punctuation',
  'char-counter': 'Char Counter — platform limits and real SMS segmentation',
  'hashtag-generator': 'Hashtag Generator — tags from your own words',
  'hashtag-remover': 'Hashtag Remover — Strip Hashtags from Text',
  'emoji-translator': 'Emoji Translator — Add Emoji to Everyday Words',
  'unicode-inspector': 'Unicode Inspector — Find Invisible Characters',
  'review-check': 'Review Authenticity Check — Heuristic Fake-Review Signals',
  'batch-resize': 'Batch Resize Images — One Size For Many Photos',
  'batch-convert': 'Batch Convert Images — PNG, JPEG, WebP In-Browser',
  'exif-studio': 'EXIF Studio — Read Photo Metadata, Get A Clean Copy',

  // Q6 — the codes, the conversions, the keys and the viewers. Titles live in
  // the batch fragments so the copy stays beside the implementation it
  // describes; they are spread here exactly as written there.
  ...CODES_SEO_TITLES,
  ...CONVERTERS_SEO_TITLES,
  ...SECURITY_SEO_TITLES,
  ...VIEWERS_SEO_TITLES,

  // Q8 — the label codes and the paperwork chain, same fragment discipline.
  ...Q8_SEO_TITLES,

  // Q10 — the thin shelves, third count: the SEO layer the lean round left
  // to fallbacks, closed here beside Q11's entries.
  'base-converter': 'Base Converter — any base 2 to 36, exact math',
  'html-to-markdown': 'HTML to Markdown — paste or drop, convert live',
  'file-type': 'File Type Identifier — check a file by magic bytes',

  // Q11 — the PDF watermark and the calendar reader, fragment discipline.
  ...Q11_SEO_TITLES,

  // Q12 — the broader-thinking five, same fragment discipline.
  ...Q12_SEO_TITLES,

  // Q13 — the seed-first five, same fragment discipline.
  ...Q13_SEO_TITLES,

  // Q14 — the broader-thinking five, second count, same fragment discipline.
  ...Q14_SEO_TITLES,

  // Q15 — the broader-thinking five, third count, same fragment discipline.
  ...Q15_SEO_TITLES,

  // Q16 — the broader-thinking five, fourth count, same fragment discipline.
  ...Q16_SEO_TITLES,

  // Q17 — the broader-thinking five, fifth count, same fragment discipline.
  ...Q17_SEO_TITLES,

  // Q18 — the builder five, same fragment discipline.
  ...Q18_SEO_TITLES,

  // Q19 — the held-work five, same fragment discipline.
  ...Q19_DECK_SEO_TITLES,
  ...Q19_POSTER_SEO_TITLES,
  ...Q19_LANDING_SEO_TITLES,
  ...Q19_CERTIFICATE_SEO_TITLES,
  ...Q19_WIREFRAME_SEO_TITLES,

  // Q20 — the long-form five, same fragment discipline.
  ...Q20_BOOK_SEO_TITLES,
  ...Q20_SCREENPLAY_SEO_TITLES,
  ...Q20_SCHEMA_SEO_TITLES,
  ...Q20_SPECIMEN_SEO_TITLES,
  ...Q20_NEWSLETTER_SEO_TITLES,

  // Q21 — the plan-before-the-thing five, same fragment discipline.
  ...Q21_API_SPEC_SEO_TITLES,
  ...Q21_FLOOR_PLAN_SEO_TITLES,
  ...Q21_STORYBOARD_SEO_TITLES,
  ...Q21_ITINERARY_SEO_TITLES,
  ...Q21_CATALOG_SEO_TITLES,

  // Q22 — the life-admin five, same fragment discipline.
  ...Q22_SEATING_SEO_TITLES,
  ...Q22_FAMILY_TREE_SEO_TITLES,
  ...Q22_MEAL_PLAN_SEO_TITLES,
  ...Q22_WORKOUT_SEO_TITLES,
  ...Q22_CALENDAR_SEO_TITLES,

  // Q23 — the running-record five, same fragment discipline.
  ...Q23_STORY_BIBLE_SEO_TITLES,
  ...Q23_ROSTER_SEO_TITLES,
  ...Q23_SYLLABUS_SEO_TITLES,
  ...Q23_HOME_INVENTORY_SEO_TITLES,
  ...Q23_BABY_LOG_SEO_TITLES,
  ...Q24_HABIT_TRACKER_SEO_TITLES,
  ...Q24_SUBSCRIPTION_TRACKER_SEO_TITLES,
  ...Q24_VEHICLE_LOG_SEO_TITLES,
  ...Q24_ATTENDANCE_SEO_TITLES,
  ...Q24_JOB_APPLICATIONS_SEO_TITLES,
  ...Q25_GARDEN_BED_SEO_TITLES,
  ...Q25_MEDICATION_LOG_SEO_TITLES,
  ...Q25_RELEASE_NOTES_SEO_TITLES,
  ...Q25_DATA_DICTIONARY_SEO_TITLES,
  ...Q25_LABEL_SHEET_SEO_TITLES,
  ...Q26_GRADEBOOK_SEO_TITLES,
  ...Q26_RENT_LEDGER_SEO_TITLES,
  ...Q26_LEND_BORROW_SEO_TITLES,
  ...Q26_DEBT_PAYOFF_SEO_TITLES,
  ...Q26_TEST_RUNS_SEO_TITLES,

  // Q27 — the everyday five, same fragment discipline.
  ...Q27_SEO_TITLES,
  ...M1_SEO_TITLES,
}

/** Hand-tuned meta descriptions (the snippet) — honest, specific, ~150 chars. */
const SEO_DESCRIPTIONS: Record<string, string> = {
  share:
    'Move text, files and whole folders between your phone and computer directly, up to 50 MB per file. One code serves text, files and folders. Nothing stored.',
  zip:
    'Pack files or a whole folder into a ZIP, or extract any archive with its structure intact. Runs entirely in your browser, so nothing is ever uploaded.',
  image:
    'Compress to a target size, convert PNG/JPEG/WebP, resize, crop with a draggable box, rotate finely, pixelate, black & white. Batch, local, no upload.',
  hash:
    'Get MD5, SHA-1, SHA-256 and SHA-512 checksums for any file or text, then verify against the published hash. Computed on your device, instantly.',
  encode:
    'Encode text to Base64 and back, turn files into data URLs, decode Base64 files into downloads. Unicode-safe and entirely client-side.',
  json:
    'Format, minify, sort and validate JSON with the exact line and column of any error. Perfect for API responses, and nothing is sent anywhere.',
  text:
    'Count words, characters and reading time; switch case; sort, dedupe and clean up lines; find and replace with regex. One quick, private page.',
  password:
    'Generate strong passwords and memorable passphrases with real browser randomness: length, symbols and look-alike controls, entropy shown.',
  qr:
    'QR codes for links, text, Wi-Fi, contacts, UPI, email and phone, plus logos, contrast checks, batch ZIP, SVG and Present mode, all rendered locally.',
  call:
    'One-click video or voice rooms for two people or a small group: meetings, interviews, classrooms, webinars. Everyone joins from a browser. Nothing recorded.',
  screen:
    'Share a tab, window or whole screen from the browser, watch your PC on your phone, or guide someone through a fix. Peer-to-peer, nothing recorded.',
  camera:
    'Stream what your camera sees, use a phone as a wireless webcam, or turn two devices into a consent-first baby monitor. Live, direct and temporary.',
  voice:
    'Push-to-talk between devices like real walkie-talkies, use a phone as a PC microphone, or record while everyone listens live. Nothing kept afterwards.',
  notepad:
    'One live document on every device: shared notes that sync as you type, plus a pair-programming mode with highlighting and snapshots. No accounts.',
  present:
    'Present slides while the audience follows on their phones at full quality, and drive the deck from your phone. No upload, no signup, nothing stored.',
  canvas:
    'A shared whiteboard that opens in every browser. Draw together from a phone, tablet or laptop with strokes syncing live. Nothing saved afterwards.',
  roundtable:
    'Open a room, share the six-character code and run a quick discussion with live chat and instant polls. No accounts, room expires on its own.',
  'co-browse':
    'Open a web page in a session and everyone sees the same page, a shared pointer and a notes strip; each screen scrolls its own view. Logins stay on your side.',
  'location-share':
    'Share your live position with people in the session, from your browser. Only session members see it; nothing is stored afterwards.',
  'live-captions':
    'Live captions for speech in the session, with translation built in. Runs in the browser; speech recognition support varies by browser.',
  pdf:
    'Merge PDFs in any order, rearrange pages with live thumbnails, extract ranges like 1-3 or split every N pages into a ZIP, using local pdf-lib, nothing uploads.',
  'pdf-view':
    'Read any PDF right in the browser: page navigation, zoom, rotation and a search that shows which pages match. Rendered locally with pdf.js, never uploaded.',
  'pdf-text':
    'Extract all text from a PDF page by page, copy it or download it as a .txt. Scanned image-only PDFs are detected honestly. Runs entirely on your device.',
  'images-to-pdf':
    'Combine JPEG, PNG, WebP and more into one PDF with ordered pages, A4 or Letter sizes, margins and EXIF-correct rotation. Built locally with pdf-lib.',
  'office-view':
    'Open DOCX, XLSX and CSV files without Office: formatted documents, spreadsheet grids with sheet tabs, plus DOCX→HTML and CSV→XLSX conversion. All local.',
  'epub-view':
    'Read DRM-free EPUB books in the browser: paginated chapters, table of contents, text-size control and live progress. Rendered locally with epub.js.',
  audio:
    'Trim, merge, speed up, normalize, shift pitch, reduce vocals, estimate tempo and key, with Web Audio and ffmpeg on your device, exported as WAV or MP3.',
  gif:
    'Convert video to a looping GIF with your own start, length, fps and width, or shrink a GIF by scaling and frame-skipping. Encoded locally, nothing uploaded.',
  'frame-grab':
    'Scrub a video and grab exact frames as PNGs at native resolution, or sweep the clip every N seconds and download the set as a ZIP. Fully local.',
  recorder:
    'Record the screen with system audio and mic narration, or the front or back camera, with countdown, pause and resume, WebM download, nothing leaves your device.',
  upscaler:
    'Enlarge images 2–4× with stepped resampling in three modes: photo smooths, pixel art keeps edges, crisp sharpens text. Live before/after. In your browser.',
  archive:
    'Open .tar and .tar.gz archives, list every entry, extract a selection to a ZIP, build tar.gz from a folder or gzip one file, all in your browser.',
  'file-tools':
    'Split files into verified parts and rejoin them, bulk-rename with live preview, swap extensions and find duplicates, all in your browser, nothing uploaded.',
  encrypt:
    'Encrypt files or text with a password: AES-256-GCM plus PBKDF2 key stretching at 310,000 iterations, all inside your browser tab. No upload, no account, no recovery.',
  'meta-scrub':
    'See every EXIF record a photo carries (camera, GPS coordinates, timestamps), then strip them losslessly: JPEG segment surgery, PNG critical-chunk rebuild. Runs in your browser, nothing uploaded.',
  jwt:
    'Decode a JWT’s header and payload, read every claim as a local date, and verify HS*, RS*, PS* or ES* signatures with WebCrypto, all in your browser.',
  'hash-file-batch':
    'Checksum many files or a whole folder with MD5, SHA-1 and SHA-256, export sha256sum-compatible lists and verify pasted checksums visually. Nothing uploads.',
  cron:
    'Read a cron expression in plain English, preview its next fire times from your device clock and simulate its per day/week/month load. Hand-written parser, real Vixie rules, nothing uploaded.',
  diff:
    'Compare two texts with a real patience diff (word-level highlights, side-by-side or inline), and export a unified patch that applies with git apply. Local.',
  uuid:
    'Generate UUID v4, v7 and ULID in bulk from your browser’s crypto engine, with monotonic ULID mode plus an inspector that decodes versions and timestamps.',
  'convert-units':
    'Convert 73 units across 10 categories through exact published factors, switch between bases 2–36 and read strict Roman numerals, computed in your browser.',
  lorem:
    'Generate Lorem ipsum or plain-English wireframe filler as paragraphs, sentences, words or lists (seeded, so the same seed rebuilds the same text). HTML mode included, nothing uploaded.',
  'fake-data':
    'Generate up to 500 guaranteed-fake test records (names, e-mails, phones, addresses, companies across six locales) as CSV or JSON. Reserved-range honest, seeded, entirely in your browser.',
  'css-tools':
    'Build CSS gradients (linear, radial, conic), layered box shadows and per-corner border radius with live previews, and copy the exact CSS you are looking at. Everything runs in your browser.',
  'meta-tags':
    'Build Open Graph, X card and search meta tags with live Google and social-card previews, with escaped HTML output, length guidance, nothing uploaded.',
  barcode:
    'Generate scannable Code 128 and EAN-13 barcodes as vector SVG or 3× PNG, with real EAN-13 check-digit validation and adjustable bar width and height. Rendered locally, no watermark.',
  calculator:
    'A real online calculator: full expressions with precedence, scientific functions, DEG/RAD, memory keys and a reusable tape, with no eval and nothing uploaded.',
  percentage:
    'Six percentage calculators on one page: X% of Y, percent change, discounts, tips with splitting, and sales tax/VAT, and every answer shows its formula.',
  'date-calculator':
    'Age in years, months and days, days between dates, add or subtract time with real month-end clamping, business days, a live countdown, all on your device.',
  bmi:
    'BMI with WHO bands, BMR and TDEE calorie targets, ideal weight by four published formulas and body-fat estimates, with every formula shown and nothing sent.',
  loan:
    'Loan and mortgage payments with the full amortization schedule, extra-payment savings and a savings-goal planner, with CSV exports, computed locally.',
  timer:
    'Online stopwatch with laps, countdown with alarm, pomodoro and tabata intervals, timestamp-driven so a throttled tab cannot drift, with a local alarm.',
  picker:
    'Wheel of names, crypto-random numbers, coin flips, dice, list shuffling and balanced team splits, with crypto.getRandomValues randomness, drawn on your device.',
  regex:
    'Test JavaScript regexes live: highlighted matches, capture and named groups, replace preview, zero-length-loop protection and a pattern library. Fully local.',
  csv:
    'Convert CSV to JSON and JSON to CSV with a real RFC 4180 parser: quoted fields, CRLF, custom delimiters, type inference and honest malformed-quote warnings.',
  color:
    'Convert any color between HEX, RGB and HSL with alpha, sample from an image or screen, test WCAG 2.1 contrast, and build tints, shades and harmonies.',
  signature:
    'Draw with mouse, finger or stylus, or type your name in handwriting faces, and a transparent PNG trimmed to the ink bounds downloads at your chosen width. Nothing is uploaded or stored.',
  invoice:
    'Build an invoice with line items, percent or flat discount, tax on the post-discount base, shipping and notes, then print or save as PDF, and nothing is stored.',
  timezone:
    'Convert a time across IANA zones with next-day badges, keep world-clock cards, and read a meeting-planner strip that names every overlap window. Fully local.',
  'pdf-to-image':
    'Turn PDF pages into PNG or JPG images at 1×, 2× or 3× scale with pdf.js, plus page thumbnails, single downloads or a ZIP of the run. The file never leaves your device.',
  'device-test':
    'Test your webcam and microphone before the real call: track resolution, measured FPS, a live mic level meter and a device info card. No recording code exists on the page.',
  beautify:
    'Format HTML, CSS and JavaScript with js-beautify and SQL with sql-formatter, compact with calc-safe minifiers, and pin JSON errors to the line, all local.',
  favicon:
    'One image becomes every favicon: 16–512 px PNGs, a genuine multi-size .ico built to spec, an apple-touch icon and the link tags, with true-size previews, ZIP out.',
  watermark:
    'Stamp text or your logo across a batch of photos with position, rotation, opacity and tiling, preview live, and download the watermarked set as a ZIP. Nothing uploads.',
  'typing-test':
    'Measure real typing speed: WPM, CPM, accuracy and consistency over 15 seconds to 3 minutes, and the clock starts on your first keystroke, not on page load.',
  markdown:
    'Write Markdown with a live preview, a table generator and HTML exports from a built-in engine that escapes raw HTML by default. READMEs, drafts and docs, rendered on your device.',
  stats:
    'Paste any list of numbers for mean, median, mode, quartiles, IQR, variance and standard deviation, with outliers named by the 1.5×IQR rule, plus a live histogram.',
  'number-to-words':
    'Write amounts in words the way a cheque needs: dollars and cents, euros, pounds, rupees and paise, with Indian lakh/crore or international million/billion. Truncates, never rounds, and states the limit.',
  morse:
    'Translate text to Morse code and back in one box, with live audio playback at 5–35 WPM on the standard PARIS timing and an adjustable tone. The full ITU table, unencodable characters named.',
  'font-changer':
    'Turn text into the Unicode styles bios use (bold, italic, script, fraktur, small caps and more): thirteen styles, one-click copy, coverage limits stated.',
  emoji:
    'Find the emoji you mean by name or keyword (“heart”, “fire”, “sad”) across nine categories, click to copy. Built in, works offline, tracks nothing.',
  'json-to-ts':
    'Generate clean TypeScript interfaces from any JSON: one per distinct shape, missing fields marked optional, unions for mixed arrays, local and deterministic.',
  'compress-pdf':
    'Shrink PDFs in your browser: pages rasterized at your chosen scale and JPEG quality, rebuilt at the original size, with an honest before/after verdict.',
  'time-card':
    'Turn a week of in/out punches into hours and pay: two pairs per day, break deductions, shifts across midnight, overtime at your multiplier, gross pay shown.',
  grade:
    'Three grade calculators: weighted grade over your coursework, the score you need on the final (algebra printed), and GPA on the standard unweighted 4.0 scale.',
  todo:
    'A to-do list that lives in your browser: Enter to add, click to tick, drag to reorder, filters and a Markdown export, persisted locally, synced with nobody.',
  'svg-convert':
    'Rasterize SVG markup to PNG or JPG at native, 2×, 4× or custom sizes, transparent PNG supported, scripts stripped before render, all client-side.',
  cipher:
    'Encode and decode ROT13, Caesar, Atbash and Vigenère in one box, with case and punctuation preserved and a brute-force table of all 25 Caesar shifts.',
  'due-date':
    'Due date by Naegele’s rule from the last period (cycle-adjusted) or 266 days from conception: weeks pregnant today, trimester. An estimate, not advice.',
  'word-frequency':
    'Paste text and get a live keyword density table with a stopword switch, totals and reading time, plus Flesch reading ease and grade level from your words.',
  vcard:
    'Build a contact card and export it as a real vCard 3.0 .vcf plus a QR of the same card, with only filled fields, RFC-correct escaping, UTF-8 names, all local.',
  'calendar-link':
    'One event, every calendar: Google, Outlook and Yahoo deep links plus an RFC 5545 .ics, with all-day events and exclusive end days handled exactly right.',
  'px-rem':
    'Convert px to rem, em and % at once against a configurable root and em context, with a reference grid, a clamp() builder and the inverted-bounds warning.',
  binary:
    'Convert text to binary, hex, octal or decimal and back, live both ways: UTF-8 with real byte counts, or strict ASCII that names the first bad character.',
  'sound-tools':
    'Four sound tools on one page: a dB meter with calibration, a 20 Hz–20 kHz tone generator, an autocorrelation guitar tuner, a metronome on the audio clock.',
  tts:
    'Read any text aloud with the voices your browser ships: sentence-chunked playback that survives long articles, real progress, pause and stop that work.',
  'fuel-cost':
    'Work out a trip’s fuel cost in km or miles, L/100km or MPG (US/UK), per liter or gallon, with an even passenger split and the MPG equivalence both ways.',
  salary:
    'Convert pay between hourly, daily, weekly, monthly and annual, with unpaid breaks deducted first, overtime at its multiplier on top, gross and pre-tax throughout.',
  sleep:
    'Bedtimes that complete 3–6 ninety-minute sleep cycles before your alarm, or wake times after whole cycles, with adjustable fall-asleep latency, caveat stated.',
  pace:
    'Pace per km and per mile, an even-pace splits table, and race-time predictions for 5K to the marathon by Riegel’s formula, with assumptions stated on the page.',
  'one-rep-max':
    'Estimate your one-rep max from weight × reps with Epley, Brzycki, Lander and Lombardi side by side, a consensus average, and the training-percentage table.',
  fraction:
    'Add, subtract, multiply and divide fractions with the worked steps (LCD, cross products, GCD reduction), plus decimal conversion, repeating cycles shown.',
  quadratic:
    'Solve ax² + bx + c = 0: discriminant, real or complex roots, vertex and axis of symmetry, factored form when clean, with worked steps and an SVG parabola.',
  spreadsheet:
    'Open .xlsx, .xls and .csv in your tab: edit cells with a formula bar, run SUM/AVERAGE-style formulas, pivot, find-and-replace, export back to xlsx or csv.',
  'chart-maker':
    'Paste any table and get publication-ready bar, line, area, pie, donut or scatter charts, with editable titles, axes and legend, PNG and SVG export, drawn locally.',
  resume:
    'Build an ATS-friendly resume with a live true-scale A4 preview, three themes and reorderable bullets, then print a pixel-perfect PDF; drafts autosave locally.',
  'video-studio':
    'Compress video with CRF quality control and trim with fast keyframe cuts or frame-exact re-encodes, with real ffmpeg on your own CPU, no upload, MP4 output.',
  'bg-remove':
    'AI cutouts and solid-color keys run in this tab; swap in white, black, a custom color or a blurred backdrop, compare on a slider, and nothing ever uploads.',
  'speed-test':
    'Measure real download, upload, ping, jitter and bufferbloat right in this tab, then see what your line can carry, from 4K streaming to HD calls. No app, nothing stored.',
  // --------------------------------------------------- R17 batch (101–126)
  'doc-summarizer':
    'PDFs, DOCX or pasted text become a TL;DR, 3–6 key bullets and a "so what" line. Files are read on this device; only the text travels to the AI gateway.',
  'chat-with-pdf':
    'Ask your PDF questions and get answers strictly from the document. Text is read on this device, recent turns ride along for follow-ups, nothing stored.',
  'ocr-studio':
    'Pull text from images and scanned PDFs in twelve languages. The OCR engine runs in this tab, so photos, screenshots and scans never leave your device.',
  meme:
    'Classic meme captions with multi-line blocks, Impact or system fonts, stroke width and size control. Live canvas, watermark-free PNG, never uploaded.',
  'email-assistant':
    'Write from a brief, improve your draft, or reply to an incoming email, with six tones and one-tap regenerate. Drafts are AI-written from your text, never stored.',
  'meeting-notes':
    'Drop a messy transcript and get clean minutes: overview, decisions, action items with owners, open questions, next steps. Nothing invented, nothing stored.',
  'ai-translator':
    'Translate into 23 languages or any you name, with Natural or Faithful style and formatting preserved. Text goes to the AI gateway and is never stored.',
  'grammar-studio':
    'Fix grammar only, or paraphrase in Standard, Formal, Simple or Concise, and your facts stay facts. Word counts and a "shorter by" percent show the edit.',
  flashcards:
    'Paste notes and get recall-testing flashcards: flip in the tab, shuffle for revision, export a Question/Answer CSV that Anki imports. Notes read locally first.',
  'mini-crm':
    'A freelancer-sized pipeline: deals from Lead to Won with values and notes, live open and won totals, search and CSV backup, all on this device.',
  quotation:
    'Line items, discount before tax, GST or VAT at your rate, the grand total in words, with Indian numbering for rupees. A print-ready sheet; quotes saved locally.',
  'expense-tracker':
    'Log spends in seconds and watch month totals, category bars and your budget line update live. Kept in this browser, CSV out when you outgrow it.',
  'appointment-scheduler':
    'Set services and working hours; any date becomes a slot grid. Bookings give Google Calendar links, .ics files and invite text, kept in this browser.',
  'inventory-manager':
    'Track stock by SKU with one-tap stock in/out, low-stock items surfaced on top and live total value. Persists in this browser; CSV export included.',
  'payment-reminder':
    'Unpaid invoices become ready-to-send reminders in three tones (gentle, firm, final) as email or WhatsApp text, with days overdue computed live.',
  'proposal-builder':
    'Fill a form; the client proposal lands on a live printable sheet: overview, scope, timeline, investment, terms, acceptance block. Print gives a clean PDF.',
  'profit-loss-calculator':
    'Name revenue lines, split costs into cost-of-goods and operating, and the P&L builds itself: gross, operating and net profit with margins, print-ready.',
  'citation-generator':
    'APA 7, MLA 9, Chicago 17 and IEEE references for websites, books, journals, news and videos, with each style\'s real rules and the in-text citation shown.',
  'quiz-generator':
    'Paste notes, choose count and difficulty, get a multiple-choice quiz you take right in the page, with score, per-question explanations and a CSV answer key.',
  'study-planner':
    'Topics, weights and confidence in, exam date in: a day-by-day plan front-loading weak topics, with spaced revision passes and a buffer day before the exam.',
  'math-solver':
    'Paste an equation, percentage or word problem and get the full working, step by step, ending in a clear final answer. Quick mode skips the steps.',
  'mind-map':
    'Paste an indented outline and the map builds itself; add, rename and drag nodes, tidy in one click. SVG and 2x PNG exports, auto-saved in this browser.',
  'flowchart-maker':
    'Build flowcharts with real shapes (process boxes, decision diamonds, start/end pills), label branches, drag, tidy in one click, export SVG or 2x PNG.',
  'api-tester':
    'Fire GET/POST/PATCH and more straight from the browser, inspect status, timing, headers and the pretty-printed body, then copy the exact request as cURL.',
  'sql-playground':
    'Real SQLite (sql.js) in the tab: create tables, load the sample dataset, run queries into a results grid, open or export .sqlite files. Nothing to install.',
  'og-preview':
    'See a link\'s real social card before you post: Facebook, X and Slack previews from the actual OG tags, with an inspector that flags what to fix.',
  'duplicate-file-finder':
    'Find true duplicates by SHA-256 content hash, not name. Groups sort by wasted bytes, a CSV report included. Your files never leave this device.',
  'webhook-inspector':
    'Start a session, get a webhook URL, and watch Stripe, GitHub or cron requests land live: method, headers, body, copy as cURL. Nothing stored.',
  'html-css-playground':
    'Write HTML, CSS and JS side by side with a live, debounced preview and a real console bridge, sandboxed so the page cannot touch this site.',
  'color-palette-extractor':
    'Drop an image and a median-cut quantizer returns its real dominant colors: hex, RGB, HSL, each color\'s share of the frame, CSS and JSON out.',
  'password-strength':
    'Character-pool entropy plus the penalties that kill real passwords: common lists, keyboard walks, repeats, dates. Crack time at two attacker speeds.',

  // ------------------------------------------- latest batch (131–134) — hand-tuned
  'screen-light':
    'Turn the whole screen into a light for photos, video calls and dead-pixel tests, in white, warm, black or custom color, with dimmer, timer and strobe.',
  'prank-screens':
    'A Windows-style update screen crawls, stalls and parks at 99% before finishing, plus a hacker typer. Esc three times exits; the escape is on the setup page.',
  'mini-arcade':
    'Snake with arrows, WASD, swipe or d-pad at three speeds, and Flappy with tap or space, and both auto-pause when the tab hides, best scores kept in your browser.',
  'card-validator':
    'Luhn shown digit by digit, the issuer from public IIN ranges, expiry and CVC checks, and a sandbox test-card generator labeled never-real, and nothing is stored.',

  // ------------------------------------- Q3 batch — live and mobile
  'document-scanner':
    'Capture pages with your camera or a photo, straighten the corners and build a multi-page PDF with an honest live proof, and it runs entirely on your device.',
  'business-card':
    'Photograph a card and read it on this device, and parsed fields land editable and export as vCard 3.0. The OCR model downloads once and runs locally.',
  'whiteboard-capture':
    'Turn a gray board photo into a clean white one with a flat-field white balance and an optional ink-boost curve, then download the PNG, on your device.',

  // ------------------------------------- Q2 batch — the mass quarter
  'video-to-audio':
    'Extract audio from a video in your browser: MP3 at 320, 192 or 128 kbps, AAC M4A or WAV. The track is demuxed on-device: duration unchanged, nothing uploads.',
  'video-mute':
    'Mute a video by stripping its audio track with stream copy: no re-encode, seconds not minutes, quality unchanged. MP4, MOV, MKV and WebM keep their container.',
  'video-speed':
    'Speed a video up or down from 0.25x to 4x in your browser. Audio resamples to match or mutes; pitch shifts with speed. Proof preview before the encode runs.',
  'video-rotate':
    'Rotate a video 90 or 180 degrees, or flip it horizontally or vertically. A proof frame from your own file previews the result before the on-device encode.',
  'video-crop':
    'Crop a video to any region in your browser. Sizes are forced even for encoders, ratio presets center the crop, and a proof frame shows the kept region first.',
  'video-resize':
    'Resize a video to 1920, 1280, 854, 640 or 480 pixels wide with the aspect kept. Optional 30 or 24 fps retime. Honest warning when the target upscales.',
  'video-fps':
    'Convert a video to 60, 30, 24 or 15 fps on this device. Lower rates shrink the file; higher rates duplicate frames and add no detail. Audio is copied.',
  'video-join':
    'Join 2 to 6 video clips in your browser. Fast stream copy for matching files, or a letterboxed re-encode into the first clip’s size. Nothing uploads.',
  'video-reverse':
    'Play a video backwards in your browser. Picture and audio are reversed on this device via ffmpeg.wasm, with a preview of the reversed clip before download.',
  'video-loop':
    'Loop a video in your browser: repeat the whole file 2–5 times with instant stream copy, or boomerang it forward-then-backward with a re-encode. Nothing uploads.',
  'video-subtitles':
    'Add subtitles to a video in your browser: attach an .srt as a selectable soft track with stream copy, or burn the text into the frames with a re-encode.',
  'frames-to-video':
    'Turn 2 to 50 images into a slideshow video in your browser. Each picture is letterboxed to one frame size and encoded on this device, so nothing uploads.',
  'video-metadata':
    'Remove a video’s metadata in your browser: title, author, creation date, comments and chapters are stripped while every stream is copied untouched, a remux.',
  'video-watermark':
    'Watermark a video with text or a logo in your browser. A proof frame from your own file shows the stamp before the on-device encode runs. Nothing uploads.',
  'gif-loop':
    'Change a GIF’s loop count in your browser, forever or a fixed number of repeats. A lossless byte patch with no re-encode; every other byte stays untouched.',
  'xml-format':
    'Format or minify XML, and convert XML to JSON or JSON to XML. Attribute keys, comments and errors with positions. Parsing runs in your browser tab.',
  'yaml-format':
    'Convert YAML to JSON or JSON to YAML, or re-format with your indent. Errors carry the exact line and column. Runs entirely in your browser tab.',
  'toml-format':
    'Convert TOML to JSON or JSON to TOML in your browser. TOML has no null, so dropped nulls are counted and reported. Errors carry line and column.',
  'json-to-csv':
    'Turn a JSON array of objects into RFC 4180 CSV: dot-path flattening, first-seen column order, and a real table preview. Runs in your browser tab.',
  'csv-to-json':
    'Convert CSV to JSON or NDJSON with a strict RFC 4180 parser: quoted fields, embedded newlines, honest line-and-column errors. Runs in your tab.',
  'delimiter-swap':
    'Swap delimited text between comma, semicolon, tab, pipe and space, with RFC 4180 re-quoting. Detection is shown honestly. Runs in your browser tab.',
  'json-schema':
    'Generate a draft-07 JSON schema from a pasted sample, or validate JSON against a schema with the common keywords. Errors carry paths. Runs in your browser tab.',
  'json-diff':
    'Compare two JSON documents as a readable added/removed/changed list or an RFC 6902 JSON Patch with escaped pointers. Parsed and diffed in your browser tab.',
  'sql-format':
    'Format SQL online in six dialects with your indent width and keyword casing. The library’s own errors show unchanged. Formatting runs in your browser tab.',
  'capture-groups':
    'Turn regex matches into a table of capture groups: position, full match, numbered and named groups. Export JSON or CSV. Matching runs in your browser tab.',
  'markdown-table':
    'Convert markdown pipe tables to CSV, TSV, JSON or HTML, or generate an aligned markdown table from CSV and JSON. Parsing happens in your browser tab.',
  'relational-data':
    'Generate seeded fake datasets with real foreign keys (shop or org schemas), exported as JSON, SQL inserts, or one CSV per table. Runs in your browser tab.',
  duotone:
    'Map a photo onto two colors with a strength dial and Noir, Sepia, Cyan or Forest presets. Live before/after proof, PNG or WebP export, and it runs on your device.',
  posterize:
    'Snap every color channel to 2–16 flat levels for the screenprint look. Live before/after proof on every change, PNG or WebP export, and it runs on your device.',
  vignette:
    'Blend photo edges into shadow or tint with strength, inner radius, softness and color controls. Live before/after proof, and it runs entirely on your device.',
  'film-grain':
    'Add seeded, reproducible film grain: mono or color noise in 1–3 px blocks. Live before/after proof, PNG or WebP export, and it runs entirely on your device.',
  'auto-crop':
    'Detect and trim a uniform border with a tolerance slider, optional color match and an editable rectangle. Live proof before download, and it runs on your device.',
  'blur-region':
    'Drag rectangles over what the export must hide, then blur, pixelate or black out exactly those regions. Live redacted proof, and it runs entirely on your device.',
  'image-blend':
    'Combine a base and layer image with multiply, screen, overlay, difference, lighten or darken plus opacity. Live render, and it runs entirely on your device.',
  'sticker-sheet':
    'Compose 1–20 images into one print-ready PNG grid: cell size, columns, gap, margin, background and labels. Live preview, and it runs entirely on your device.',
  'alt-text':
    'Three alt-text candidates and a longer description, written for screen readers. The picture goes to the AI gateway once, with your consent, and nothing is stored.',

  // Q5 — the sound and the words.
  'ringtone-trimmer':
    'Cut a ringtone from any song in your browser: drag the region on the real waveform, add edge fades, export M4A, MP3 or WAV. On-device, nothing uploads.',
  'audio-normalizer':
    'Normalize audio loudness to \u221216, \u221214 or \u221223 LUFS with ffmpeg loudnorm, on your device. A real before/after RMS and peak table proves the change.',
  'audio-fade':
    'Add fade-in and fade-out to any audio clip with linear, log, exponential or quarter-sine curves, drawn over the waveform live. WAV or MP3, nothing uploads.',
  'voice-changer':
    'Shift a voice \u221212 to +12 semitones with Deep, Monster, Chipmunk and Squeaky presets. Tempo-compensated, previewed in-tab, exported on-device.',
  spectrogram:
    'Turn any audio file into a real spectrogram in your browser: FFT computed in this tab, hover to read time, frequency and dB, export a PNG. Nothing uploads.',
  'audio-visualizer':
    'Record an animated video of your audio, with bars, wave or dual ripple, teal, amber or monochrome, 720p or 1080p. Captured in real time here; nothing uploads.',
  'voice-notes':
    'Dictate notes with your browser\u2019s own speech engine and keep the transcript as a text file. Speech goes to your browser\u2019s vendor, never to ShareOnWeb\u2019s servers.',
  'tts-export':
    'Turn text into a spoken WAV with the AI gateway\u2019s voice packs. The text goes to the gateway once, is not stored, and the audio assembles in your browser.',
  readability:
    'Flesch, Flesch–Kincaid, Gunning Fog, SMOG, Coleman–Liau and ARI with every formula shown, plus a what-to-tighten panel. Runs entirely in this tab; the draft autosaves to this browser only.',
  'overlap-check':
    'Word-shingle overlap, Jaccard similarity, containment both ways and the top shared phrases between two texts. A heuristic self-check, and the sources never leave the tab.',
  'accent-remover':
    'Strip Latin accents, straighten smart quotes and dashes, normalize the ellipsis and collapse whitespace, with a change list. The text never leaves this page.',
  'char-counter':
    'Live gauges for ten platform limits and an SMS row with real GSM-7/UCS-2 segmentation. Limits labeled as publicly documented; the draft autosaves to this browser only.',
  'hashtag-generator':
    'Frequency-ranked hashtag suggestions from your own words, with a copyable selection and an X budget check. No trending data, so no network call.',
  'hashtag-remover':
    'Remove hashtags three ways (delete, keep the words, or move them to the end) without touching URL fragments like example.com/#anchor. Runs live in your browser tab.',
  'emoji-translator':
    'Add emoji to everyday words from a built-in dictionary of 150 honest entries. Append, replace, or an emoji-only line, with a live matched-X-of-Y coverage line. Runs in your browser tab.',
  'unicode-inspector':
    'Every character, one row: code point, decimal, UTF-8 bytes, class, with invisible passengers (zero-width, BOM, NBSP, soft hyphen) named and flagged. Runs in your browser tab.',
  'review-check':
    'A heuristic, not a verdict: nine transparent meters score the textual signals associated with inauthentic reviews, with thresholds and weights shown. Runs in your browser tab.',
  'batch-resize':
    'Resize many photos to one size in one local pass: fit or exact, pad, crop or stretch. Per-file byte deltas, ZIP download, and it runs entirely on your device.',
  'batch-convert':
    'Convert a batch of images to PNG, JPEG or WebP with per-file byte deltas and a first-file proof. Nothing uploads, and it runs entirely on your device.',
  'exif-studio':
    'Read a photo\u2019s EXIF (camera, exposure, GPS) in a plain table, then export a clean re-encode that drops every metadata block. Runs on your device.',

  // Q6 — same discipline as the titles: the fragments own the copy.
  ...CODES_SEO_DESCRIPTIONS,
  ...CONVERTERS_SEO_DESCRIPTIONS,
  ...SECURITY_SEO_DESCRIPTIONS,
  ...VIEWERS_SEO_DESCRIPTIONS,

  // Q8 — the label codes and the paperwork chain, same fragment discipline.
  ...Q8_SEO_DESCRIPTIONS,

  // Q10 backfill, beside Q11: hand-written instead of the tagline fallback.
  'base-converter':
    'Convert numbers between any base 2 to 36 with BigInt-exact integers, fractions that admit when they repeat, and an opt-in two\u2019s complement view. On-device.',
  'html-to-markdown':
    'Turn pasted or dropped HTML into Markdown live: headings, lists, tables, fenced code and links, parsed by the browser\u2019s own DOM parser. Nothing uploads.',
  'file-type':
    'Identify a file by its magic bytes instead of its extension: 40-plus signatures, ZIP-container sub-identification, and a verdict on whether the name agrees.',

  // Q11 — same fragment discipline.
  ...Q11_SEO_DESCRIPTIONS,

  // Q12 — same fragment discipline.
  ...Q12_SEO_DESCRIPTIONS,

  // Q13 — same fragment discipline.
  ...Q13_SEO_DESCRIPTIONS,

  // Q14 — same fragment discipline.
  ...Q14_SEO_DESCRIPTIONS,

  // Q15 — same fragment discipline.
  ...Q15_SEO_DESCRIPTIONS,

  // Q16 — same fragment discipline.
  ...Q16_SEO_DESCRIPTIONS,

  // Q17 — same fragment discipline.
  ...Q17_SEO_DESCRIPTIONS,

  // Q18 — the builder five, same fragment discipline.
  ...Q18_SEO_DESCRIPTIONS,

  // Q19 — the held-work five, same fragment discipline.
  ...Q19_DECK_SEO_DESCRIPTIONS,
  ...Q19_POSTER_SEO_DESCRIPTIONS,
  ...Q19_LANDING_SEO_DESCRIPTIONS,
  ...Q19_CERTIFICATE_SEO_DESCRIPTIONS,
  ...Q19_WIREFRAME_SEO_DESCRIPTIONS,

  // Q20 — the long-form five, same fragment discipline.
  ...Q20_BOOK_SEO_DESCRIPTIONS,
  ...Q20_SCREENPLAY_SEO_DESCRIPTIONS,
  ...Q20_SCHEMA_SEO_DESCRIPTIONS,
  ...Q20_SPECIMEN_SEO_DESCRIPTIONS,
  ...Q20_NEWSLETTER_SEO_DESCRIPTIONS,

  // Q21 — the plan-before-the-thing five, same fragment discipline.
  ...Q21_API_SPEC_SEO_DESCRIPTIONS,
  ...Q21_FLOOR_PLAN_SEO_DESCRIPTIONS,
  ...Q21_STORYBOARD_SEO_DESCRIPTIONS,
  ...Q21_ITINERARY_SEO_DESCRIPTIONS,
  ...Q21_CATALOG_SEO_DESCRIPTIONS,

  // Q22 — the life-admin five, same fragment discipline.
  ...Q22_SEATING_SEO_DESCRIPTIONS,
  ...Q22_FAMILY_TREE_SEO_DESCRIPTIONS,
  ...Q22_MEAL_PLAN_SEO_DESCRIPTIONS,
  ...Q22_WORKOUT_SEO_DESCRIPTIONS,
  ...Q22_CALENDAR_SEO_DESCRIPTIONS,

  // Q23 — the running-record five, same fragment discipline.
  ...Q23_STORY_BIBLE_SEO_DESCRIPTIONS,
  ...Q23_ROSTER_SEO_DESCRIPTIONS,
  ...Q23_SYLLABUS_SEO_DESCRIPTIONS,
  ...Q23_HOME_INVENTORY_SEO_DESCRIPTIONS,
  ...Q23_BABY_LOG_SEO_DESCRIPTIONS,
  ...Q24_HABIT_TRACKER_SEO_DESCRIPTIONS,
  ...Q24_SUBSCRIPTION_TRACKER_SEO_DESCRIPTIONS,
  ...Q24_VEHICLE_LOG_SEO_DESCRIPTIONS,
  ...Q24_ATTENDANCE_SEO_DESCRIPTIONS,
  ...Q24_JOB_APPLICATIONS_SEO_DESCRIPTIONS,
  ...Q25_GARDEN_BED_SEO_DESCRIPTIONS,
  ...Q25_MEDICATION_LOG_SEO_DESCRIPTIONS,
  ...Q25_RELEASE_NOTES_SEO_DESCRIPTIONS,
  ...Q25_DATA_DICTIONARY_SEO_DESCRIPTIONS,
  ...Q25_LABEL_SHEET_SEO_DESCRIPTIONS,
  ...Q26_GRADEBOOK_SEO_DESCRIPTIONS,
  ...Q26_RENT_LEDGER_SEO_DESCRIPTIONS,
  ...Q26_LEND_BORROW_SEO_DESCRIPTIONS,
  ...Q26_DEBT_PAYOFF_SEO_DESCRIPTIONS,
  ...Q26_TEST_RUNS_SEO_DESCRIPTIONS,

  // Q27 — the everyday five, same fragment discipline.
  ...Q27_SEO_DESCRIPTIONS,
  ...M1_SEO_DESCRIPTIONS,
}

/**
 * Per-tool FAQs. Mode-specific entries keep the variant ids as keys and are
 * shown on the landing page when that mode is selected; the tool-level entries
 * ship in structured data for the tool page.
 */
export const APP_FAQS: Record<string, Faq[]> = {
  // ------------------------------------------------------------- tool-level
  share: [
    {
      q: 'Are my files uploaded to a server?',
      a: 'No. Text, files and folders travel through the live session directly between the devices in it, and they are discarded when the session ends. The 50 MB per-file limit keeps the relay’s memory footprint sane, because files live only in the session’s memory while it runs.',
    },
    {
      q: 'What happens if the connection drops mid-transfer?',
      a: 'ShareOnWeb reconnects on its own, and failed files stay queued on your side so you can resend them with one tap once the link is back.',
    },
    {
      q: 'Do text, files and folders need separate codes?',
      a: 'No, one session serves all of them. Inside the room you switch between Text, Files and Folder tabs freely; the code stays the same.',
    },
  ],
  call: [
    {
      q: 'Do my guests need to install anything?',
      a: 'No. Everyone joins from a browser with the code, the link or the QR, on a phone or a computer. No accounts anywhere.',
    },
    {
      q: 'Are meetings recorded?',
      a: 'No. There is no recording and no cloud storage; when the session ends, it is gone.',
    },
    {
      q: 'Is the video routed through a server?',
      a: 'The connection is set up through our relay, but the video and audio flow directly between the browsers whenever the networks allow it.',
    },
  ],
  screen: [
    {
      q: 'Can I share just one tab instead of my whole screen?',
      a: 'Yes. Your browser’s picker offers tabs, windows and entire screens. Pick the narrowest thing that does the job; nothing leaves the session.',
    },
    {
      q: 'Can the helper control the other device?',
      a: 'No, and that is deliberate. Remote Assist sees the shared view and talks the person through the fix; their device stays theirs.',
    },
    {
      q: 'What does the viewer need?',
      a: 'A browser and the session code. They watch live on any device, including a phone.',
    },
  ],
  camera: [
    {
      q: 'Is the video stored anywhere?',
      a: 'No. Streams exist only between the devices in the session and disappear when it ends. The baby and pet monitor adds explicit consent and loud disconnect alerts on top.',
    },
    {
      q: 'How does the phone become a webcam?',
      a: 'Open the session on your computer, join from the phone with the code, allow the camera, and the phone’s video appears on the computer as a webcam source.',
    },
  ],
  voice: [
    {
      q: 'How does push-to-talk work?',
      a: 'Hold the button to talk, release to listen, on any device in the session. It behaves like real walkie-talkies, so nobody talks over anybody.',
    },
    {
      q: 'Where do my recordings go?',
      a: 'Nowhere on our side. Recorder mode saves the file to the device that recorded, the moment you press stop.',
    },
    {
      q: 'Why use a phone as a microphone?',
      a: 'Phone mics are usually better than laptop mics, and this works even if the computer has no mic at all. The phone joins the session and its audio lands on the computer.',
    },
  ],
  notepad: [
    {
      q: 'Can several people type at the same time?',
      a: 'Yes, it is one live document. Everyone in the session writes into the same note and sees the others as they type, in prose or in the code mode.',
    },
    {
      q: 'Is the note saved for later?',
      a: 'Nothing is stored on our side. Copy the note out (or keep the session alive) before you end it; ending the session discards the text.',
    },
    {
      q: 'Does the code mode need any setup or extensions?',
      a: 'No. It opens in the browser like every tool here. Create a session, share the code, and you are editing together with highlighting and snapshots.',
    },
  ],
  present: [
    {
      q: 'Can the audience follow on their phones?',
      a: 'That is the main setup: you present from your laptop, everyone else opens the session code on their phone and sees the current slide live.',
    },
    {
      q: 'Are my slides uploaded anywhere?',
      a: 'No. Slides travel through the live session at full quality and exist only on the devices in it.',
    },
    {
      q: 'Can I control slides from my phone?',
      a: 'Yes: join the same session on your phone and it becomes the remote, with next, back, blank and a live preview of the current slide from your phone.',
    },
  ],
  canvas: [
    {
      q: 'Can I draw on Canvas from a phone?',
      a: 'Yes. Canvas is touch-first: draw with a finger or stylus on phones and tablets, or with the mouse on a laptop, and every stroke reaches the other devices live.',
    },
    {
      q: 'Is the whiteboard saved anywhere?',
      a: 'No. The board lives only while the session does. If you want to keep it, export or screenshot before you end the session.',
    },
  ],
  roundtable: [
    {
      q: 'How do I get people into a Poll Room room?',
      a: 'Share the six-character code, the link or the QR code. They join in a browser: no app, no account.',
    },
    {
      q: 'What is Poll Room good for?',
      a: 'Short, ad-hoc discussions: a quick stand-up, a decision, a class check-in. Chat keeps the context and polls settle questions in seconds.',
    },
  ],
  'co-browse': [
    {
      q: 'Does Browse Together work with every website?',
      a: 'With sites that allow being shown inside a session page. Some (banks, portals with strict security) refuse to be embedded and cannot be co-browsed.',
    },
    {
      q: 'Do the other people see my logins?',
      a: 'No. You browse as yourself on your side; the session shares the page (plus a pointer and a notes strip), not your credentials.',
    },
  ],
  'location-share': [
    {
      q: 'Who can see my location?',
      a: 'Only the devices in that session, and only while it runs. There is no history: when the session ends, the position is discarded.',
    },
    {
      q: 'Can I see everyone on a map?',
      a: 'Yes. Every live position is plotted on one map inside the tool, with accuracy circles and an expiry on each; classic Google Maps and OpenStreetMap links stay available for navigation.',
    },
  ],
  'live-captions': [
    {
      q: 'Which browsers support the captions?',
      a: 'Speech recognition in the browser varies: Chrome and Edge currently give the best results, and the tool tells you honestly when your browser cannot caption.',
    },
    {
      q: 'Can it translate while captioning?',
      a: 'Yes, captions can be translated live for other people in the session, so a mixed-language room can still follow along.',
    },
  ],

  // ------------------------------------------------- instant tools (14)
  zip: [
    {
      q: 'Is there a file size limit?',
      a: 'Packing is limited only by device memory. Extract-everything is capped at 1 GB uncompressed (the page counts real extracted bytes and says so), because everything lands in this tab at once; save big archives entry by entry.',
    },
    {
      q: 'Does the folder structure survive?',
      a: 'Yes. Subfolders arrive nested exactly as they went in, and extracting a ZIP rebuilds its internal structure.',
    },
    {
      q: 'Can I see what is inside a ZIP before extracting?',
      a: 'Yes, every entry is listed first, so you can take a single file or download everything at once.',
    },
  ],
  image: [
    {
      q: 'Are my photos uploaded anywhere?',
      a: 'No. Compression, conversion and resizing use the browser’s own image encoder on this device. The files never leave your machine.',
    },
    {
      q: 'Can I hit an exact file size, like “under 100 KB”?',
      a: 'Yes, target-size mode searches the quality scale automatically until the output fits under your number where the format allows.',
    },
    {
      q: 'Which formats can I convert between?',
      a: 'PNG, JPEG and WebP in any direction, for one image or a whole batch, with a preview showing the real before/after size before you download.',
    },
    {
      q: 'How does crop work for a batch of different-sized images?',
      a: 'Drag the crop box on the live preview (by its body to move, by its corner and edge handles to resize), or type the exact left, top, width and height. Ratio presets (1:1, 4:3, 16:9, A4, the golden ratio and more) lock the box shape, and a rule-of-thirds grid helps you place it. The rectangle is applied to every image in the batch and clamped to each image\u2019s own bounds, so one setting always produces a valid rectangle per file instead of erroring the batch.',
    },
    {
      q: 'Does rotating blur the image?',
      a: 'Quarter turns (90\u00b0, 180\u00b0, 270\u00b0) move pixels without resampling them, so no blur at all, and 90\u00b0/270\u00b0 swap the width and height. There is also a fine-angle dial from \u2212180\u00b0 to +180\u00b0 for straightening shots: any other angle has to interpolate, which can soften detail slightly, and an Enlarge-background switch pads the canvas so corners are not cut.',
    },
  ],
  hash: [
    {
      q: 'Can this verify a download is intact?',
      a: 'Yes: paste the hash the publisher published and the tool gives a clear match / no-match. A match proves the file is byte-for-byte what was published.',
    },
    {
      q: 'How big can the file be?',
      a: 'Files are hashed in streaming chunks, so multi-gigabyte ISOs work without freezing the tab, and without uploading anything.',
    },
    {
      q: 'Which algorithms are supported?',
      a: 'MD5, SHA-1, SHA-256 and SHA-512, computed in one pass for both files and plain text.',
    },
  ],
  encode: [
    {
      q: 'Does it handle emojis and non-Latin text?',
      a: 'Yes. Encoding is Unicode-safe: text is UTF-8 encoded before Base64, so emoji, CJK and accented text round-trip exactly.',
    },
    {
      q: 'What is a data URL for?',
      a: 'It embeds a file directly inside HTML, CSS or JSON (an inline image in a stylesheet, for example), so the file ships with the code instead of as a separate request.',
    },
    {
      q: 'Can I turn Base64 back into a file?',
      a: 'Yes. Drop or paste Base64 and decode it into a downloadable file, byte-for-byte.',
    },
  ],
  json: [
    {
      q: 'What does “exact error position” mean?',
      a: 'When JSON fails to parse, the validator reports the line and column and the parser’s message, so a stray comma takes seconds to find, even in a large document.',
    },
    {
      q: 'Is my JSON sent to a server?',
      a: 'No. Parsing and formatting happen in this tab, so API responses with tokens or private data are safe to paste.',
    },
    {
      q: 'Can I sort keys alphabetically?',
      a: 'Yes, sorted keys make two documents easy to diff and compare side by side.',
    },
  ],
  text: [
    {
      q: 'What counts as a word?',
      a: 'Whitespace-separated tokens, the same way most word processors count. Character, sentence, paragraph and reading-time counts update live as you type.',
    },
    {
      q: 'Can I remove duplicate lines?',
      a: 'Yes, along with sorting, trimming, numbering, reversing and removing empty lines, each one click on the same text.',
    },
    {
      q: 'Does find and replace support regex?',
      a: 'Yes, switch the pattern to regex for bulk edits; plain-text mode stays the default for simple swaps.',
    },
  ],
  password: [
    {
      q: 'Are these passwords really random?',
      a: 'They come from the browser’s cryptographic random source, not Math.random, and they are generated on your device, never transmitted, never stored.',
    },
    {
      q: 'What is the passphrase mode for?',
      a: 'Word-based passphrases are easier to type and remember (on a TV remote or a phone), while still carrying high entropy. Separators and numbering are optional.',
    },
    {
      q: 'What does the strength estimate mean?',
      a: 'It is the entropy of what was generated: how many tries a brute-force attack would need on average. Longer and more varied means more entropy.',
    },
  ],
  qr: [
    {
      q: 'Do the QR codes expire?',
      a: 'Never. The code is rendered on your device and encodes your content directly, so it works offline, forever, and you download the PNG.',
    },
    {
      q: 'Can I make a UPI payment QR code?',
      a: 'Yes, the UPI tab builds the standard upi://pay intent (payee ID, display name, optional fixed amount, note) that GPay, PhonePe, Paytm and bank apps open directly. The raw payload is always shown so you can verify the ID before printing.',
    },
    {
      q: 'Can I put my logo inside the code?',
      a: 'Yes, pick any image and it is drawn into the center with a padded box. The studio recommends error correction Q or H when a logo covers modules, because the code must still scan; L or M with a logo triggers a warning.',
    },
    {
      q: 'Can I generate many codes at once?',
      a: 'Batch mode takes one link or line of text per row (up to 200), renders each at your chosen size and settings, and downloads a ZIP of sequentially named PNGs, all rendered locally.',
    },
    {
      q: 'Can this page read a QR code too, not just draw one?',
      a: 'Yes, the Scan tab reads codes from your camera or from an image you drop in. It decodes inside this tab (native BarcodeDetector when your browser has one, a bundled engine otherwise), and parsed payloads get real actions: links open, Wi-Fi payloads reveal their password, vCards unpack their fields, and a ShareOnWeb session QR offers a one-tap join. Frames never leave the device.',
    },
  ],
  pdf: [
    {
      q: 'Are my PDFs uploaded to a server?',
      a: 'No. Merging, organizing and splitting run entirely in your browser with pdf-lib, so the files never leave your device.',
    },
    {
      q: 'How do I extract specific pages?',
      a: 'Type ranges like 1-3, 7, 12- into the extract box and the tool builds a fresh PDF from exactly those pages. “Split every N” cuts the file into parts delivered as a ZIP.',
    },
    {
      q: 'Can I delete or rotate pages?',
      a: 'Yes, every page shows as a live thumbnail; rotate, delete or reorder from there, and deleted pages stay restorable until you rebuild.',
    },
    {
      q: 'What about password-protected PDFs?',
      a: 'Encrypted files are detected and explained up front, rather than failing silently or coming out mangled.',
    },
  ],
  'pdf-view': [
    {
      q: 'Does the whole PDF upload for viewing?',
      a: 'No. pdf.js renders it locally in this tab, so the document never leaves your device, which is also why it works offline once loaded.',
    },
    {
      q: 'Can I search inside the PDF?',
      a: 'Yes, the search scans every page and lists which pages contain the phrase, with hit counts; click a result to jump straight there.',
    },
    {
      q: 'What about password-protected PDFs?',
      a: 'They are refused with the reason. Honest refusal beats a broken viewer.',
    },
  ],
  'pdf-text': [
    {
      q: 'Does it work on scanned PDFs?',
      a: 'Scanned (image-only) PDFs have no text layer; the tool detects that and tells you honestly instead of returning empty pages, with no fake OCR.',
    },
    {
      q: 'How is the text exported?',
      a: 'Copy everything at once, or download a .txt, continuous, or page-marked so you know which page each part came from.',
    },
    {
      q: 'Where does extraction run?',
      a: 'Locally, with pdf.js in this tab. Big documents show live per-page progress; nothing is uploaded.',
    },
  ],
  'images-to-pdf': [
    {
      q: 'Which image formats can I combine?',
      a: 'JPEG, PNG, WebP, GIF, BMP and AVIF, any mix, in the order you arrange.',
    },
    {
      q: 'Will phone photos come out sideways?',
      a: 'No. EXIF rotation is read and applied before embedding, so photos arrive straight-side-up in the PDF.',
    },
    {
      q: 'What page sizes are supported?',
      a: 'A4, US Letter, or a page exactly the size of each image, with auto, portrait or landscape orientation and none, small or large margins.',
    },
  ],
  'office-view': [
    {
      q: 'Do I need Microsoft Office installed?',
      a: 'No. DOCX renders as formatted HTML in a locked-down sandbox; XLSX, XLS and CSV show as a grid with sheet tabs, all inside this browser tab.',
    },
    {
      q: 'Can I convert files here too?',
      a: 'Yes: DOCX to HTML or plain text, CSV to XLSX, and any spreadsheet sheet to CSV, all produced locally.',
    },
    {
      q: 'Why are old .doc and PowerPoint files refused?',
      a: 'They are different binary formats this tool does not parse. It says so honestly and points at what works (convert to .docx, or use the PDF tools) rather than showing garbage.',
    },
  ],
  'epub-view': [
    {
      q: 'Can it open DRM-protected library books?',
      a: 'No, and it says so plainly. DRM-locked files cannot be rendered; DRM-free .epub books open fine.',
    },
    {
      q: 'Where does the book go when I close the tab?',
      a: 'Nowhere. The file is read locally each visit and nothing about you or your library is kept. The table of contents makes it easy to jump back to a chapter.',
    },
    {
      q: 'Can I change the text size?',
      a: 'Yes, from 12 to 28 px, applied without reloading the book.',
    },
  ],
  audio: [
    {
      q: 'Which formats can I drop in?',
      a: 'Whatever your browser decodes: WAV, MP3, OGG, FLAC, M4A and friends. If a file cannot be decoded, the page says so instead of guessing.',
    },
    {
      q: 'Does speeding audio up change the pitch?',
      a: 'Yes, like tape. The samples are resampled, so a 2× clip plays an octave up. It is stated on the control rather than hidden behind a lossy algorithm.',
    },
    {
      q: 'Is the MP3 export real MP3?',
      a: 'Yes, encoded on this device with the LAME engine compiled to JavaScript. WAV export is 16-bit PCM, which plays everywhere.',
    },
  ],
  gif: [
    {
      q: 'How long a video should I convert?',
      a: 'Short is better: every frame is captured and quantized in this tab, so a 5–10 second clip at 10 fps is the sweet spot and finishes in seconds.',
    },
    {
      q: 'Why is my GIF bigger than the video?',
      a: 'GIF stores every frame as raw indexed pixels, so it cannot match video compression. Lower fps, smaller width, or skipping frames in the shrink mode brings the size down.',
    },
    {
      q: 'What does frame-skip do when shrinking a GIF?',
      a: 'It keeps every Nth frame and re-times the delays so the animation plays at the same speed, just with fewer frames to store.',
    },
  ],
  'frame-grab': [
    {
      q: 'What resolution are the frames?',
      a: 'The video’s own native resolution, straight from the decoder: a 1080p clip yields 1920×1080 PNGs unless you pick a smaller scale.',
    },
    {
      q: 'Why does the video have to play in this browser?',
      a: 'Frames are decoded by the browser’s video engine, so formats it supports (WebM, MP4/H.264 on most systems) work and DRM-protected streams are honestly refused.',
    },
    {
      q: 'Can I grab every frame?',
      a: 'You can sweep at a fixed interval (every 0.5 s, 1 s, …) or request an even count across the clip. True every-single-frame export is a job for desktop tools.',
    },
  ],
  recorder: [
    {
      q: 'Where does the recording go?',
      a: 'Into this tab’s memory only. When you stop, the WebM is handed to you as a download, and there is no cloud copy, because there is no upload code here.',
    },
    {
      q: 'Why does my browser ask for permission?',
      a: 'Screen and microphone capture are protected browser features: you choose the surface (screen, window, tab) and can cancel any time. The page records only what you granted.',
    },
    {
      q: 'What file do I get?',
      a: 'WebM: VP8/VP9 video with Opus audio, or Opus alone for voice recordings. It plays in any modern browser and VLC.',
    },
    {
      q: 'Can I record my camera too?',
      a: 'Yes, the camera surface records front or back, with a probe before switching so a missing camera never surprises you. The preview is mirrored like a mirror; the recording is not.',
    },
  ],
  upscaler: [
    {
      q: 'Is this AI super-resolution?',
      a: 'No, and the page will not pretend otherwise. It uses stepped high-quality resampling plus an unsharp mask: real, predictable quality without a 50 MB model download.',
    },
    {
      q: 'Why step through 2× doublings instead of one jump?',
      a: 'Each doubling reuses smooth interpolation on an already-clean intermediate, which preserves far more edge structure than a single large resample.',
    },
    {
      q: 'What does the sharpening slider do?',
      a: 'An unsharp-mask pass: it exaggerates local contrast along edges. Small amounts crisp up enlargement; heavy amounts start to halo, and the preview shows it honestly.',
    },
  ],
  archive: [
    {
      q: 'Should I use this or the Zip tool?',
      a: 'ZIP files belong to the Zip tool: packing, unpacking and batch downloads all live there. Archive Explorer is for the TAR family: .tar, .tar.gz, .tgz and lone .gz files. Both run entirely on your device, so choosing wrong costs nothing but one tab.',
    },
    {
      q: 'What happens to symlinks inside a TAR?',
      a: 'They are listed with the path they point to, but never extracted or followed. Links are skipped when the ZIP of your selection is rebuilt, so an archive cannot place files outside the tree you chose.',
    },
    {
      q: 'Is there a size limit?',
      a: 'Extraction is capped at 1 GB uncompressed. The work runs in this tab’s memory on purpose, and the cap keeps that honest on small devices, and the page shows the archive’s uncompressed total before you extract anything.',
    },
    {
      q: 'Are my archives uploaded anywhere?',
      a: 'No. There is no upload code on this page at all: the archive is parsed and rebuilt in this tab, and the only network traffic is the page itself. The browser’s network tab will confirm it.',
    },
  ],
  'file-tools': [
    {
      q: 'Can it delete the duplicate files from my disk?',
      a: 'No, and no browser page can. The sandbox only lets a page hand you downloads, never modify files on disk. File Workshop marks a suggested keeper per group (the oldest copy) and gives you a keeper list (.txt), but removing the duplicates stays a manual step on your side.',
    },
    {
      q: 'Is merging split parts safe?',
      a: 'When the manifest is picked, every claim is checked: the total size must match the recorded original, and the rejoined bytes are streamed through SHA-256 again and compared with the hash taken at split time. A green banner means the restore is byte-identical; a mismatch stops the automatic download and tells you which verdict failed instead of handing you a broken file.',
    },
    {
      q: 'How big can the files be?',
      a: 'Single-file operations (split and merge) are capped at 2 GB, because the work runs in this tab and the cap keeps it honest on ordinary devices. Duplicate detection full-hashes files up to 256 MB each; bigger files are judged on their first and last 64 KB and marked as a likely duplicate on a partial hash.',
    },
    {
      q: 'Does renaming change my original files?',
      a: 'No. A browser cannot rename files on disk. Applying downloads copies with the new names (individually or as one ZIP), and the originals stay exactly where and as they were.',
    },
    {
      q: 'Are my files uploaded anywhere?',
      a: 'No. There is no upload code on this page: splitting, hashing, renaming and duplicate detection all read your files locally in this tab, and the only network traffic is the page itself.',
    },
  ],
  encrypt: [
    {
      q: 'Is this compatible with OpenSSL, GPG or age?',
      a: 'No, and it does not pretend to be. The primitives are the standard ones (AES-256-GCM and PBKDF2-SHA256), but the wiring is ShareOnWeb\u2019s own KENC1 container format, so a .enc file made here opens with this page, not with those tools. The full byte layout is printed on the page, so another developer could implement a reader from the spec.',
    },
    {
      q: 'What happens if I lose the password?',
      a: 'The data is unrecoverable. There is no recovery, no reset and no backdoor, which is what working encryption means. Keep the password in a password manager, and encrypt again before deleting anything you still care about.',
    },
    {
      q: 'How strong is the encryption?',
      a: 'The cipher is AES-256-GCM, the authenticated mode browsers use for TLS, and the key is stretched from your password with PBKDF2-SHA256 at 310,000 iterations plus a fresh random salt and IV per operation. That makes brute force expensive, but the weakest link stays the password itself, which is why the page shows an entropy estimate and checks it against the most common passwords.',
    },
    {
      q: 'What if I type the wrong password when decrypting?',
      a: 'GCM authentication fails and the page reports honestly: \u201CWrong password, or the file is damaged.\u201D It never decrypts to garbage, because an authenticated cipher refuses to produce output when the tag does not check out.',
    },
    {
      q: 'Does anything get uploaded?',
      a: 'No. There is no upload code on the page at all: the key is derived in this tab, the file is encrypted or decrypted in this tab\u2019s memory, and the only network traffic is the page itself. The browser\u2019s network tab will confirm it.',
    },
  ],
  'meta-scrub': [
    {
      q: 'What exactly survives the scrub?',
      a: 'The pixels, exactly. For a JPEG, the scrub copies the structural segments (quantization tables, frame, Huffman tables, scan data, EOI) byte for byte, so the image data is untouched, and only APPn/EXIF/ICC/COM segments are cut. For a PNG, the file is rebuilt from its critical chunks (IHDR, PLTE, IDATs, IEND), so the pixel data is identical and every ancillary chunk (text, EXIF, timestamps, color profile) is gone.',
    },
    {
      q: 'Will it break my photo?',
      a: 'No, when the lossless path runs, and it is the only path for PNG. The JPEG strip never re-encodes anything, so there is no quality loss at all; if a JPEG has an unusual structure the page cannot walk, it falls back to a canvas re-encode at quality 0.92 and labels that honestly (pixels touched, metadata gone). One honest side effect: the ICC color profile rides in an APPn segment and goes with the scrub: sRGB photos shift nothing, wide-gamut photos can shift colors slightly.',
    },
    {
      q: 'Which formats does it work with?',
      a: 'JPEG and PNG, detected by magic bytes rather than file names. HEIC/HEIF (the iPhone default) and WebP are not parsed here, and the page says so instead of guessing: export or share those photos as JPEG first, then bring them back.',
    },
    {
      q: 'Do social networks strip metadata anyway?',
      a: 'Usually yes, because major platforms re-encode uploads and drop most EXIF in the process. But that only covers what you upload to them. Send the file directly by email, chat attachment, AirDrop or a link, and the metadata travels with it, GPS coordinates and all. That is the case this tool closes.',
    },
    {
      q: 'Does anything get uploaded?',
      a: 'No. There is no upload code on this page at all: the photo is parsed and rebuilt in this tab\u2019s memory, and the only network traffic is the page itself. Even the verification pass that re-checks the cleaned file runs locally. The browser\u2019s network tab will confirm it.',
    },
  ],
  jwt: [
    {
      q: 'Is it safe to paste a token here?',
      a: 'Mechanically, yes: decoding and verification run entirely in this browser tab, there is no upload code on the page, and nothing is stored, and the paste lives only in component state and disappears when you press Clear or close the tab. But a token is still a credential: prefer test tokens, and press Clear when you are done.',
    },
    {
      q: 'Can it verify RS256 signatures?',
      a: 'Yes, paste the issuer\u2019s public key as a JWK, or a whole JWKS document; if the token header carries a kid, the matching key is picked automatically. RS256/384/512, PS256/384/512 and ES256/384/512 all verify locally with the browser\u2019s crypto engine. HS* tokens verify against the shared secret instead.',
    },
    {
      q: 'Does it fetch the jwks_uri to get the key?',
      a: 'No, this tool is offline by design and has no fetch code at all. Copy the JWK from your identity provider\u2019s JWKS endpoint yourself and paste it; it stays in the tab and never travels anywhere.',
    },
    {
      q: 'What about alg "none"?',
      a: 'It is flagged loudly: a token with alg "none" is unsigned, meaning nothing binds its contents to any key and anyone can forge one. The page never reports such a token as verified, and it says plainly that there is nothing to verify.',
    },
    {
      q: 'Does it accept expired tokens?',
      a: 'Yes, inspection and validity are separate. An expired token still decodes fully so you can read its claims and see exactly when it stopped being valid; the badge simply says EXPIRED. Every status is computed against your device clock, which the page shows next to the verdict, wrong clock and all.',
    },
  ],
  'hash-file-batch': [
    {
      q: 'Is the export compatible with Linux sha256sum -c?',
      a: 'Yes. The .sha256, .sha1 and .md5 exports use the GNU two-space format (“HASH  filename”), which sha256sum -c, sha1sum -c and md5sum -c read directly. Filenames are written as-is, never quoted: names containing plain spaces parse correctly, but GNU tools backslash-escape names containing backslashes or newlines and this export does not, so that is the one known gap. The optional ./ prefix matches what GNU tools print for explicit paths.',
    },
    {
      q: 'How big can the files be?',
      a: 'Each file can be up to 2 GB. Anything larger is refused honestly before hashing starts, because browser file handling gets unreliable past that size and a native tool such as sha256sum or certutil does it better. The whole queue carries a soft cap of 8 GB: past it the page warns you but still runs, at the cost of possible slowdowns or memory pressure on smaller devices.',
    },
    {
      q: 'Is MD5 still safe to use?',
      a: 'For integrity, yes: MD5 reliably detects a corrupted, truncated or re-downloaded file. For security it is broken: collisions can be crafted on purpose, so an MD5 match is never proof a file is authentic. That is why SHA-256 is ticked by default; keep MD5 for comparing against older lists that only publish it.',
    },
    {
      q: 'Do my files get uploaded?',
      a: 'No. There is no upload code on this page at all: files are read with the browser File API and hashed in this tab, and the only network traffic is the page itself, and the browser’s network tab will confirm it. Pasted checksum lists are parsed and matched in memory the same way, and the self-test runs on-device too.',
    },
  ],
  cron: [
    {
      q: 'Why does 0 0 13 * FRI fire on every Friday, not only Friday the 13th?',
      a: 'That is the classic Vixie cron rule: when day-of-month and day-of-week are both restricted, a day fires when EITHER matches, not both. The expression above fires on the 13th of every month and on every Friday. Cron cannot say “both at once” in a single line, so the page warns whenever both day fields are restricted, and the next-runs grid shows the combined schedule so you can see the real behavior before it surprises you.',
    },
    {
      q: 'Does it support L, W and # like Quartz?',
      a: 'No, and that is deliberate: L (last day), W (nearest weekday) and # (nth weekday) are Quartz extensions, not part of standard crontab syntax. Guessing what a Quartz expression means risks a silently wrong schedule, so the parser refuses them with an error that names the field and the exact character. The one exception is ? in the two day fields: it reads exactly like *, is accepted, and is flagged as Quartz-only syntax that Vixie cron would reject.',
    },
    {
      q: 'What timezone are the next runs computed in?',
      a: 'Your device’s local timezone, shown next to the grid. Cron daemons fire in the timezone of the machine they run on, usually the server’s, which may differ from yours. The schedule is in local wall-clock time, so on daylight-saving nights real-world intervals shift with the clock: an hour that does not exist resolves to the next real instant, and a repeated hour shows its first occurrence.',
    },
    {
      q: 'Can I preview @reboot?',
      a: 'No, honestly. @reboot means “fire when the machine boots”, which has no wall-clock time to compute, so there is nothing to preview on a device that is always on. The other shortcuts expand automatically: @hourly is 0 * * * *, @daily is 0 0 * * *, @weekly is 0 0 * * 0, @monthly is 0 0 1 * * and @yearly is 0 0 1 1 *.',
    },
    {
      q: 'Does this tool run my job when the time comes?',
      a: 'No. It only computes when a schedule would fire: nothing executes here, no process starts and no notification is scheduled. It is a reading lamp for crontab lines: paste an expression from your server, check the next runs against your calendar, then fix or keep it. The per day/week/month load numbers are simulations over one representative window, and nothing is uploaded while you do any of it.',
    },
  ],

  // ------------------------------------------------------------------ lorem
  lorem: [
    {
      q: 'Why does my text rebuild exactly the same every time?',
      a: 'That is the seed working, not a bug. The generator hashes the seed string and drives every pick from it, so the same seed with the same settings always produces the identical text, which means a wireframe’s filler survives refreshes and a teammate who re-enters your seed sees exactly what you saw. Press the dice button (or type a new seed) for different text.',
    },
    {
      q: 'What is the plain-English corpus for?',
      a: 'Some prototypes go straight to stakeholders who find Latin distracting or fake-looking. The plain-English corpus is neutral interface vocabulary (sections, headers, controls, samples), so filler reads like wireframe copy instead of Lorem ipsum. Both corpora are hand-written word banks, not scraped text, and both are generated on this device.',
    },
    {
      q: 'How do I get paragraphs wrapped in <p> tags?',
      a: 'Flip on the “Wrap in <p> tags” switch, and every paragraph is emitted as its own <p> element, one per line, ready to paste into HTML or a CMS block. The word and character counters strip the tags before counting, so the numbers reflect the visible text.',
    },
    {
      q: 'Is the text real Latin?',
      a: 'It is the classic Lorem Ipsum vocabulary: real Latin words, scrambled by centuries of typesetters into nonsense that reads like prose. That is the point: filler that looks like language but carries no meaning nobody has to fact-check. It is generated here, not fetched, so nothing is uploaded anywhere.',
    },
  ],

  // -------------------------------------------------------------- fake-data
  'fake-data': [
    {
      q: 'Can any of this data reach a real person?',
      a: 'No, and that is by construction. E-mails use only the IANA-reserved example.com / example.net / example.org domains that cannot receive mail. North-American phones use the 555-01XX exchange that is officially reserved for fiction. Other locales’ numbers start with a digit that makes them invalid for international dialing, and IPv4s come from the RFC 5737 documentation blocks that are never routed on the public internet.',
    },
    {
      q: 'What is the seed for?',
      a: 'Reproducibility. The generator is deterministic: the same seed with the same locale and fields always rebuilds the identical dataset, so a bug report can say “row 14 of seed ktv29x breaks the form” and anyone can reproduce that exact row. Roll the dice for a fresh seed when you want new data instead.',
    },
    {
      q: 'How many records can I generate?',
      a: 'Up to 500 per run. The table shows the first 25 so the page stays fast; the CSV and JSON exports always contain the full set. Change the count field and the dataset rebuilds immediately, and everything is generated in this tab at the speed of your device.',
    },
    {
      q: 'Which fields can I export?',
      a: 'Exactly the ones you toggled on. Every field switch (name, username, e-mail, phone, street, city, company, job, birthday, IP, user agent, color) shapes both the table and the CSV/JSON columns, so the export matches what your form or spreadsheet actually needs.',
    },
  ],

  // -------------------------------------------------------------- css-tools
  'css-tools': [
    {
      q: 'Does the preview show exactly the CSS I copy?',
      a: 'Yes, that is the core rule of the page. The preview element is styled from the same state that generates the output block, so there is no rendering gap: what you see is byte-for-byte what lands in your stylesheet. The only deliberate difference is the radius preview clamping corners to 100 px so extreme values stay visible, while the copied CSS keeps the true numbers.',
    },
    {
      q: 'How do multiple box-shadow layers work?',
      a: 'Comma-separated shadows composite front to back: the first layer in the list paints on top. The layer list here writes in the same order, so adding a layer in the UI adds it to the front of the CSS list, and the preset “Ring + shadow” shows the technique: a zero-blur spread layer for the ring behind a soft blur layer for depth.',
    },
    {
      q: 'What is the difference between radial and conic gradients?',
      a: 'A radial gradient sweeps outward from a center point, good for glows and vignettes. A conic gradient sweeps around the center like a clock hand, good for color wheels, pie-chart washes and hard-edged angular stops. The controls adapt: radial and conic get a center point, conic additionally gets a start angle.',
    },
    {
      q: 'Is there a color picker?',
      a: 'Yes, every gradient stop and every shadow layer carries the browser’s native color picker plus an editable value field, so you can either pick visually or paste a hex (including #RRGGBBAA alpha values for shadows).',
    },
  ],

  // -------------------------------------------------------------- meta-tags
  'meta-tags': [
    {
      q: 'What lengths should the title and description be?',
      a: 'Titles land best between 50 and 60 characters (results pages clamp near 70), descriptions between 120 and 158 (the clamp sits near 165). The counters under each field show your exact distance from those sweet spots as you type, and the search preview clamps the same way a results page does so you can see the cut before Google makes it.',
    },
    {
      q: 'Why does the emitted HTML escape my quotes?',
      a: 'Attribute values sit inside double quotes, so a title like 5" speakers would break out of the attribute and corrupt the tag. Every value is HTML-escaped (& becomes &amp;, " becomes &quot;, < and > become entities), which is exactly what browsers expect to read back. Your text displays correctly everywhere.',
    },
    {
      q: 'What is the difference between the X card and the Open-Graph card?',
      a: 'Facebook, LinkedIn and Slack read the og:* tags; X reads its own twitter:* tags and falls back to the Open-Graph values when they are missing. This page emits both sets so the same link unfurls properly everywhere, and the two previews show exactly what each platform will draw from your fields.',
    },
    {
      q: 'Does this submit my URL to any service?',
      a: 'No. The previews are drawn from your own fields inside this tab: nothing is fetched from a crawler, no validator is called, no URL is submitted anywhere. What you type never leaves the device.',
    },
  ],

  // ---------------------------------------------------------------- barcode
  barcode: [
    {
      q: 'Which format should I use?',
      a: 'Code 128 when you get to choose: it takes any ASCII text (SKUs, serials, asset tags, short URLs) and stays compact. EAN-13 when the barcode is a retail product: it is the worldwide standard for consumer packages, encodes exactly 13 digits, and scanners expect its strict structure.',
    },
    {
      q: 'What is the check digit, and what if mine is wrong?',
      a: 'EAN-13 ends with a mod-10 check digit computed from the first twelve. Type 12 digits and the page computes and appends it for you; type all 13 and it verifies, naming the expected digit on mismatch. A wrong check digit means a scanner would reject the code at the till, so the page refuses to draw it rather than handing you a broken barcode.',
    },
    {
      q: 'Why does my text with an emoji or accent fail?',
      a: 'Code 128 encodes ASCII 0–127 only. Characters outside that range (emoji, curly quotes, accented letters) are reported with their exact position instead of being silently mangled into a barcode that would not scan. Replace them with plain ASCII and the code renders.',
    },
    {
      q: 'Should I download SVG or PNG?',
      a: 'SVG for anything printed or sized after download: it is vector, so it stays sharp at any dimension. The PNG export renders at three times the display size with a white underlay, safe for slides, documents and screens where SVG support is awkward. Both are generated in this tab from the same rendering.',
    },
  ],

  // -------------------------------------------------------------- calculator
  calculator: [
    {
      q: 'Is this a real calculator or a JavaScript eval wrapper?',
      a: 'A real calculator. The expression is tokenized and compiled to reverse-polish notation with the shunting-yard algorithm, then evaluated on an explicit stack: there is no eval() and no Function constructor anywhere in the page. Precedence, parentheses, unary minus and postfix factorial and percent all behave the way a math teacher would expect.',
    },
    {
      q: 'How do the memory keys work?',
      a: 'Like the hardware calculator on your desk: MS stores the current result, MR recalls it into the expression, M+ and M− add or subtract the current result from the stored value, and MC clears it. ANS inserts the last committed answer. The stored value lives only in this tab and disappears when you close it.',
    },
    {
      q: 'Does sin(30) mean degrees or radians?',
      a: 'It depends on the switch: DEG is the default because that is what most people mean, and RAD makes the trigonometric functions interpret arguments as radians for real math and engineering. The inverse functions return values in the selected unit too, so asin(0.5) is 30 in DEG mode and 0.524 in RAD mode.',
    },
    {
      q: 'What happens when an expression is invalid?',
      a: 'You get a specific message, not a NaN shrug: division by zero says so, an unbalanced parenthesis names which one, an unknown word lists the available functions, and two numbers without an operator between them are called out. The live preview shows the error before you commit anything to the tape.',
    },
  ],

  // -------------------------------------------------------------- percentage
  percentage: [
    {
      q: 'Which mode answers “what is 15% of 80”?',
      a: 'The first mode, X% of Y: type 15 and 80 and it answers 12, with the formula (15 ÷ 100) × 80 printed right under the result so you can check the math on sight. It also shows 80 minus and plus that amount, which covers most shopping and markup questions in one view.',
    },
    {
      q: 'How is percent change computed, and why does the direction matter?',
      a: '(New − Old) ÷ |Old| × 100: the absolute value in the denominator is deliberate, so a change from −40 to −20 reads as a 50% increase, not a negative mess. The result card names “increase” or “decrease” explicitly, and a change from exactly 0 is honestly reported as undefined instead of inventing a number.',
    },
    {
      q: 'Can it extract tax from a price that already includes it?',
      a: 'Yes, flip on “Extract from gross” in the tax mode. A gross of 121 at a 21% rate gives a net of 100 and 21 of tax, using Gross ÷ (1 + rate). That is the backwards calculation VAT invoices need, and it is shown with its formula like every other result.',
    },
    {
      q: 'Does the tip mode split the bill?',
      a: 'It does: set the people count and you get the tip, the total, and what each person pays. The “round tip up” switch rounds the tip to the next whole unit before splitting, which is the restaurant-friendly way to do it. Everything recomputes live as you type, and any card copies its value with one tap.',
    },
  ],

  // ---------------------------------------------------------- date-calculator
  'date-calculator': [
    {
      q: 'How exact is the age calculation?',
      a: 'Calendar-exact: years, months and days are counted the way calendars actually work, with the month borrow taken from the real length of the previous month, not a 30-day approximation. Totals in weeks, months, days, hours and minutes are computed from the actual timestamps, and the next-birthday countdown handles Feb 29 birthdays by clamping to Feb 28 on non-leap years.',
    },
    {
      q: 'What does “exclude the end day” mean in the difference mode?',
      a: 'It settles the booking-style question: from Jan 1 to Jan 2 is that one day or two? With the toggle on (the default) it is one day, the hotel-night count. With it off, both endpoints count, the way you would count a job that runs from Monday to Friday as five working days.',
    },
    {
      q: 'What happens when I add one month to January 31?',
      a: 'You get February 28 or 29, not March 3rd. The month arithmetic clamps to the real end of the target month, the same convention most calendar libraries use and the one people actually mean. A note under the result tells you the clamp was applied.',
    },
    {
      q: 'How are business days counted?',
      a: 'Weekend days are skipped one day at a time, never approximated with a 5/7 ratio, so the count between two dates is exact, and adding or subtracting N business days walks the calendar one day at a time until it has skipped past every weekend. Public holidays vary by country, so they are deliberately not assumed; count to a holiday and shift by the extra days it costs.',
    },
  ],

  // ---------------------------------------------------------------------- bmi
  bmi: [
    {
      q: 'Is BMI actually meaningful?',
      a: 'As a population screen, yes; as a personal diagnosis, no. It cannot see muscle mass, bone density or fat distribution, which is why athletes read as overweight. The page shows the WHO band your BMI falls in and the weight range that would move you into the healthy band, and it says plainly that this is an estimate, not medical advice.',
    },
    {
      q: 'Why are there four different ideal weights?',
      a: 'Because Robinson, Miller, Devine and Hamwi are four different published formulas, and they genuinely disagree, by several kilograms at some heights. Showing all four side by side is more honest than picking one and pretending it is authoritative. The BMI-derived healthy range is usually the most defensible reference.',
    },
    {
      q: 'Which calorie formula does the page use?',
      a: 'Mifflin-St Jeor for BMR (the equation most clinical guidelines consider the best general formula), then one of five activity multipliers (1.2 to 1.9) for TDEE. The targets (−500, −250, +500) correspond roughly to half a kilo per week of loss or gain, which is the rate most sources call sustainable.',
    },
    {
      q: 'How accurate is the Navy body-fat method?',
      a: 'It is a circumference estimate, typically within 3–4% of a DEXA scan for most people, better than the BMI-based estimate, and sensitive to how you measure. Measure the neck below the larynx and the waist at the navel (plus hips for the female formula), keep the tape level and snug, and read the result as an estimate. The Deurenberg number is shown only as a rougher cross-check.',
    },
  ],

  // --------------------------------------------------------------------- loan
  loan: [
    {
      q: 'How is the monthly payment computed?',
      a: 'The standard annuity formula: P·r·(1+r)ⁿ ÷ ((1+r)ⁿ − 1), where r is the monthly rate (annual ÷ 12) and n the number of months. At a 0% rate the page switches to simple division. The same schedule then runs month by month (interest on the remaining balance first, the rest to principal), which is exactly how amortizing loans work.',
    },
    {
      q: 'What does the extra payment field do?',
      a: 'It simulates the loan again with your extra amount added to every payment, then compares: the result names how much interest you save and how many months earlier the loan ends. The savings come from the real simulation, not a rule of thumb, and the schedule table shows the shortened loan, not the original one.',
    },
    {
      q: 'What is the difference between monthly and daily compounding?',
      a: 'How often the rate is applied. Annual applies 6% once a year; monthly applies 0.5% twelve times, which earns slightly more through interest-on-interest; daily applies a sliver 365 times. The page simulates month by month with your chosen frequency and monthly contributions landing at month end, so the year-by-year table is honest about the timing.',
    },
    {
      q: 'Does the calculator include fees, insurance or taxes?',
      a: 'No, and it says so rather than pretending. Real loans carry arrangement fees, mandatory insurance, rate resets, and none of that can be known from amount, rate and term. Treat the results as the exact math of the numbers you entered, and treat a real lender offer as the only binding truth.',
    },
  ],

  // -------------------------------------------------------------------- timer
  timer: [
    {
      q: 'Why does the countdown stay accurate when I switch tabs?',
      a: 'Because the clock is not counted (it is computed). Every tick recalculates the remaining time from performance.now() timestamps instead of adding up interval fires, so the browser throttling a background tab can delay the picture but cannot make the alarm late. When you come back, the display re-syncs to the true time immediately.',
    },
    {
      q: 'How does the alarm sound?',
      a: 'It is synthesized locally with WebAudio (an oscillator, not an audio file), so it works offline and never waits on a download. Browsers may hold audio until your first interaction with the page; press anything once if the first alarm is silent. The alarm repeats for twenty seconds and can be dismissed or set to restart the countdown automatically.',
    },
    {
      q: 'What does the pomodoro cycle do automatically?',
      a: 'After each work phase it moves to a short break; after every N completed work rounds (four by default) it takes a long break instead, then the cycle repeats. A counter tracks completed rounds, and a chime marks each phase change. All the durations are editable: 25/5/15 is the tradition, not a requirement.',
    },
    {
      q: 'Will my phone keep the screen on while the timer runs?',
      a: 'The page requests a screen wake-lock while a timer is running, which keeps the display awake on supporting browsers. If the platform refuses it, the timer still runs, and the tab title mirrors the clock, so a glance at your tab switcher shows the time even from another app.',
    },
  ],

  // ------------------------------------------------------------------- picker
  picker: [
    {
      q: 'How random is this, really?',
      a: 'Cryptographically random. Every draw (wheel result, number, coin, die, shuffle, team assignment) comes from crypto.getRandomValues, the browser’s cryptographic randomness source, with rejection sampling used to keep the distribution exactly uniform. Math.random is never used. Nothing is drawn on a server, so nothing can be rigged or logged.',
    },
    {
      q: 'How does the wheel decide the winner?',
      a: 'The spin gets a random number of full turns and a random angle, decelerates with a real ease-out curve, and the winner is the segment actually sitting under the pointer when the wheel stops: read from the geometry at rest, not chosen in advance and animated toward.',
    },
    {
      q: 'What is the raffle mode for numbers?',
      a: 'The “no repeats” switch: each drawn number is removed from the pool before the next draw, so you get unique results (a raffle, not a dice roll). It needs integer bounds, and if you ask for more unique numbers than exist in the range, the page says so instead of looping forever.',
    },
    {
      q: 'Are the teams split fairly?',
      a: 'The names are shuffled first (Fisher–Yates with the same crypto source), then dealt round-robin into the teams, the same way a sensible playground captain does it, and balance is guaranteed to within one person per team. Changing the team count re-deals from scratch; nothing is remembered between runs.',
    },
  ],

  // -------------------------------------------------------------------- regex
  regex: [
    {
      q: 'Which regex flavor does this test?',
      a: 'JavaScript’s own RegExp engine, the same one that will run your pattern in Node and the browser. That is the point: what matches here matches in your code. Perl, PCRE and Python have small differences (lookbehind support, unicode \\p classes, flag names), so verify there before shipping if your target is another language.',
    },
    {
      q: 'Why does my /a*/g pattern not freeze the page?',
      a: 'Zero-length matches are the classic infinite-loop trap: a pattern that matches the empty string can match forever at the same position. The page steps the engine past any zero-length match explicitly (the standard guard), so patterns like that return their matches and stop instead of hanging. The same trick your production code should use.',
    },
    {
      q: 'How do I read the capture-group columns?',
      a: 'Numbered groups appear as $1, $2… in match order, and named groups as $<name>. An empty circle means the group did not participate in that particular match, common with alternations. Those same references work in the replace preview and in real code: String.replace and String.replaceAll accept exactly this syntax.',
    },
    {
      q: 'Is my test data sent anywhere?',
      a: 'No. Matching runs on this device against the browser’s engine: there is no upload step at all, which matters when the test string is a production log, a token, or customer data. Close the tab and nothing persists; the page stores no history.',
    },
  ],

  // ---------------------------------------------------------------------- csv
  csv: [
    {
      q: 'Why not just split on commas?',
      a: 'Because real CSV breaks: quoted fields containing commas (“Asha, senior”), embedded newlines, escaped quotes ("""), and CRLF line endings are all standard RFC 4180 behavior that split(",") mangles. The parser here is a real state machine for the spec, and it warns you by line number when a quote never closes, instead of silently corrupting the rest of the file.',
    },
    {
      q: 'What does “infer types” change?',
      a: 'With it on (the default), "42" becomes the number 42, "true" becomes boolean true and "null"/"n/a" become null in the JSON output, which is what most APIs expect. With it off, every cell stays a string exactly as written, which is safer when leading zeros matter (postal codes, phone numbers, part numbers).',
    },
    {
      q: 'How does JSON → CSV handle objects with different keys?',
      a: 'The columns are the union of every key found across all rows, so objects that are missing a field simply leave that cell empty, and nothing is dropped to make the grid rectangular. Nested objects and arrays are serialized as JSON strings inside their cell, which is lossless and re-parseable, and a note in the description says so plainly.',
    },
    {
      q: 'Can I use semicolons or tabs instead of commas?',
      a: 'Yes, the delimiter switch covers comma, semicolon, tab and pipe, which covers European Excel exports (semicolon) and TSV files (tab) without any pre-conversion. The chosen delimiter is used for parsing in the CSV→JSON direction and for escaping/quoting in the JSON→CSV direction, and fields containing the delimiter are re-quoted on output.',
    },
  ],

  // -------------------------------------------------------------------- color
  color: [
    {
      q: 'Which color formats can I paste in?',
      a: 'Hex in 3, 4, 6 or 8 digits (#f7a, #ff7a45, #ff7a45ff), rgb() and rgba() with commas or spaces and % or 0–255 components, and hsl()/hsla() in the modern and legacy syntaxes. The page answers in every format at once (hex, rgb, hsl plus the bare components), each with a one-tap copy and a live swatch.',
    },
    {
      q: 'How does picking from an image work?',
      a: 'The image you drop is drawn onto a local canvas; hovering reads the pixel under the cursor with getImageData and clicking commits that color as the working color. The image is never uploaded: the canvas lives in your tab. For picking anywhere on your screen, the browser’s EyeDropper API is used where it exists (Chrome, Edge); where it does not, the button simply is not shown rather than pretending.',
    },
    {
      q: 'What do the WCAG verdicts mean?',
      a: 'The ratio is computed with the WCAG 2.1 relative-luminance formula. 4.5:1 passes AA for normal text, 3:1 passes AA for large text (roughly 18.66px bold or 24px), and 7:1 / 4.5:1 are the AAA levels. The verdicts are shown for both normal and large text so you can match the verdict to the text you are actually styling.',
    },
    {
      q: 'How are the palettes generated?',
      a: 'With real HSL math: the tint-and-shade ramp walks the lightness axis through nine steps at your exact hue and saturation, and the harmonies rotate the hue by 180° (complementary), ±30° (analogous) or ±120° (triadic). Click any swatch to make it the working color, and the contrast tab then tests it against your background immediately.',
    },
  ],

  // --------------------------------------------------------------- signature
  signature: [
    {
      q: 'Is a typed or drawn signature legally valid?',
      a: 'The page produces an image, and the legal weight of an image comes from the agreement around it, not from the pixels. Many jurisdictions accept typed or drawn signatures on contracts (with the usual caveats), and the drawn PNG is what most e-sign flows ask you to supply anyway. For regulated documents, use a qualified e-signature service. This page is where you make the mark, not where you sign the deal.',
    },
    {
      q: 'Why is the PNG trimmed instead of the full canvas?',
      a: 'A signature pasted into a document works better without dead space around it: trimmed ink sits at the size you place it, scales predictably, and does not carry an invisible margin that pushes layouts around. The export crops to the actual bounds of the strokes with a little padding, then scales to the width you picked with high-quality resampling.',
    },
    {
      q: 'Does the background really stay transparent?',
      a: 'Yes, the canvas is transparent by default and the export encodes it as an alpha channel. The checkerboard behind the preview is the standard way of showing transparency honestly: it is not part of the image. If a tool you paste the PNG into shows a white box, that tool is flattening the alpha, not the file.',
    },
    {
      q: 'Does my signature get stored or analyzed anywhere?',
      a: 'No. The strokes live in this tab\u2019s memory, the export happens on a local canvas, and the download is handed to your browser directly. There is no upload endpoint on the page and no stroke data is kept after you close it. Refresh and it is gone.',
    },
  ],

  // ----------------------------------------------------------------- invoice
  invoice: [
    {
      q: 'How do I get a PDF of the invoice?',
      a: 'Press Print invoice and choose “Save as PDF” as the destination, and every browser\u2019s print dialog offers it. The print stylesheet hides everything except the invoice sheet, so the PDF contains exactly the document you previewed: header, parties, items, totals, notes and terms.',
    },
    {
      q: 'Is tax computed before or after the discount?',
      a: 'After. The subtotal gets the discount first, tax applies to the post-discount base, and shipping adds on top untaxed. That order is how most tax authorities describe it (a discount reduces the taxable amount) and the on-page math breakdown shows every step so your accountant can verify it in seconds.',
    },
    {
      q: 'Can I use my own currency or symbol?',
      a: 'Yes, pick Dollar, Euro, Pound, Rupee, Yen and more from the list, or choose Custom and type any symbol. The symbol applies consistently across the editor, the sheet and the totals, and the discount selector follows it when you switch between percent and flat discounts.',
    },
    {
      q: 'Where is the invoice data saved?',
      a: 'Nowhere. There is no account, no database and no draft folder: the invoice exists in the form fields of this tab and prints from this tab. If you need a copy for the next month, save the PDF; the fields are re-editable any time the page is open.',
    },
  ],

  // ---------------------------------------------------------------- timezone
  timezone: [
    {
      q: 'Where does the zone data come from?',
      a: 'From your browser\u2019s own Intl database, the same IANA tzdata your operating system ships and updates. That means DST rule changes your OS has already downloaded are honored here automatically, and the page never serves a stale timezone table from a server.',
    },
    {
      q: 'What do the “next day” / “previous day” badges mean?',
      a: 'Exactly what they say about the wall-clock date: a 23:00 meeting in New York lands on the next calendar day in Tokyo, and the badge names it with the actual date. The mistake this prevents is scheduling the wrong day in a calendar invite. Same-date rows say so plainly.',
    },
    {
      q: 'How is the meeting-planner strip colored?',
      a: 'Green means the hour falls inside that zone\u2019s working hours (9:00–18:00 by default, adjustable), amber means the person is awake but off the clock, grey means asleep. Hours read left to right in your source zone\u2019s time, the current hour is marked, and the overlap line names every window where all zones are green at once.',
    },
    {
      q: 'Can I compare more than three zones?',
      a: 'Convert and world-clock modes take up to twelve zones each. The planner caps at three because a strip of colored cells stops being readable past that. If you are coordinating more than three zones, run the planner for the critical three and check the stragglers on the convert tab.',
    },
  ],

  // ------------------------------------------------------------- pdf-to-image
  'pdf-to-image': [
    {
      q: 'Which scale should I pick?',
      a: '1× renders at the PDF\u2019s native point size (roughly 72 dpi, fine for screens), 2× doubles it (roughly 144 dpi, good for slides and most print), 3× gives the sharpest text at the cost of four to nine times the pixels per page. For archiving printed pages, 2× is the sweet spot; for zoomable page art, go 3×.',
    },
    {
      q: 'PNG or JPG?',
      a: 'PNG is lossless and keeps text edges crisp: it is the right call for documents, diagrams and screenshots of code. JPG compresses scans and photo-heavy pages far smaller, with the quality slider controlling artifacts. Either way the render is identical; only the encoding differs.',
    },
    {
      q: 'How big a PDF can it handle?',
      a: 'Pages render sequentially with a progress count, so long documents do not freeze the tab; the practical cap is memory, and the page states it honestly when a run hits it: the first 100 pages render, and splitting the PDF lets the rest through. A 500-page file is not a crash here, it is a number you are told.',
    },
    {
      q: 'Does anything upload?',
      a: 'No. The PDF is read into this tab\u2019s memory, each page is rasterized by pdf.js onto a local canvas, and the images go straight to your downloads. You can watch the network tab: no request ever carries a page.',
    },
  ],

  // ------------------------------------------------------------- device-test
  'device-test': [
    {
      q: 'Is my camera or microphone recording anything?',
      a: 'No, there is no recording code on this page at all. No MediaRecorder, no capture graph, no buffer that could be saved: the camera stream paints to a video element and the mic stream feeds a level analyser, and both are stopped the instant you press Stop or close the tab.',
    },
    {
      q: 'Why does the measured FPS differ from the track setting?',
      a: 'The track setting is what the camera promises; the measured number is what actually arrived on screen during a two-second window. Browsers commonly deliver less than the promise under load, in dim light, or when another app holds the camera. If the measured FPS is far below the setting, close other capture apps or drop the resolution.',
    },
    {
      q: 'The browser blocked the camera. What now?',
      a: 'A denied permission is explained on the page, not hidden: click the lock or camera icon in the address bar, set camera (or microphone) to allow for this site, then press Start again. The page only asks for permission when you press a Start button, so nothing opens a hardware light uninvited.',
    },
    {
      q: 'What is the device info card for?',
      a: 'Support tickets. Screen size, pixel ratio, CPU cores, memory hint, touch support, languages, timezone and the full user agent are laid out with a copy-all button, so you can paste exactly what a support engineer asks for instead of describing it, with a secure-context line that explains why camera APIs refuse on plain http.',
    },
  ],

  // ---------------------------------------------------------------- beautify
  beautify: [
    {
      q: 'Which formatter engines are used?',
      a: 'js-beautify for HTML, CSS and JavaScript (the same library that powers browser devtools and JSFiddle), and sql-formatter for SQL, with Standard, MySQL, PostgreSQL, T-SQL and PL/SQL dialects. They run in this tab after loading from the app bundle; your code is never sent anywhere to be formatted.',
    },
    {
      q: 'Why is there no JavaScript minifier?',
      a: 'Because whitespace-stripping minifiers break automatic-semicolon-insertion: remove the wrong newline and two statements merge, silently changing what the program does. Real minifiers parse first and re-emit. That is bundler territory, not a paste-and-pray box. This page ships the beautifier and says no to the footgun, out loud.',
    },
    {
      q: 'What does CSS compact preserve, and why?',
      a: 'Comments and newlines go away, but the spaces inside calc(), min(), max() and clamp() survive. Those functions require spaces around + and − operators (`calc(100% - 24px)` collapses into invalid CSS without them), so the compactor guards those argument lists and restores them byte-exact after collapsing everything else.',
    },
    {
      q: 'How does HTML compact treat pre, textarea, script and style?',
      a: 'As byte-exact islands. Comments and inter-tag whitespace are removed everywhere else, but the contents of those elements are protected verbatim: collapsing whitespace inside a <pre> or a script would change what the browser executes or displays, so the compactor simply never enters them.',
    },
  ],

  // ----------------------------------------------------------------- favicon
  favicon: [
    {
      q: 'Which sizes does a modern site actually need?',
      a: 'This page generates the set the standard <link> tags reference: 16 and 32 for browser tabs, 48 for the classic favicon.ico, 180 for apple-touch, and 192 plus 512 for PWA manifests, plus 64, 96 and 128 for the contexts that ask. The generated HTML snippet lists exactly which file serves which tag.',
    },
    {
      q: 'Is the .ico file just a renamed PNG?',
      a: 'No, it is a real ICO container built to the spec byte-by-byte: an ICONDIR header, one directory entry per size with planes, bit depth and data offsets, then the embedded 16, 32 and 48 pixel images. That is why it works everywhere, including the tools that still refuse anything else.',
    },
    {
      q: 'Cover or contain: which fit should I choose?',
      a: 'Cover center-crops the source to a square and fills the tile edge to edge, right for logos and photos. Contain letterboxes the whole image inside the square with a background color you pick (or transparency), which keeps a wide logo fully visible at the cost of empty margins. Check the 16 px preview either way: that is the size that actually decides legibility.',
    },
    {
      q: 'Why do the previews sit on light and dark chips?',
      a: 'Because a dark-mode browser tab is a different surface: a dark-grey logo that dies on dark needs to be caught in the preview, not in production. Every size renders at true pixel size on both backgrounds, so what you judge is what users get.',
    },
  ],

  // --------------------------------------------------------------- watermark
  watermark: [
    {
      q: 'Text or logo: which watermark should I use?',
      a: 'Text for statements: copyright lines, “SAMPLE”, a name. It scales with the image and never needs a second file. A logo for brands: your PNG sits on the photo at a size you set, and its own transparency is preserved so there is no white box. Both support the same nine positions, opacity, rotation and tiling.',
    },
    {
      q: 'What does tile mode do?',
      a: 'It repeats the watermark across the whole image in a diagonal grid instead of one anchored spot, the pattern photographers use because it cannot be cropped or cloned out from a single corner. Spacing follows your watermark size automatically, and the preview shows the density before you commit the batch.',
    },
    {
      q: 'Are my original files kept intact?',
      a: 'Yes, the stamping happens on a canvas copy of each decoded image, and the originals are never modified or re-uploaded. Exports are format-faithful: a JPEG in gives a JPEG out (at the quality you set), a PNG in gives a PNG out with its transparency preserved, named original.watermarked.ext.',
    },
    {
      q: 'How many images can the batch take?',
      a: 'Up to sixty per run, processed sequentially with every result held in memory for the ZIP: the honest limit is device RAM, and large originals at high resolution are the thing that meets it. For phone-photo batches this is a non-issue; for 50-megapixel TIFFs, work in smaller runs.',
    },
  ],

  // ------------------------------------------------------------- typing-test
  'typing-test': [
    {
      q: 'How are WPM and CPM defined here?',
      a: 'The standard way: WPM is correct characters ÷ 5 ÷ minutes, where five characters is the conventional “word” for typing measurement; CPM is raw characters ÷ minutes. Correct characters means the text that is right at the end: a mistake you fix stops counting against you, one you leave in does count.',
    },
    {
      q: 'When does the timer start?',
      a: 'On your first keystroke, not on page load. Reading the word stream before you type is not cheating, it is how the test should work. The clock runs for the duration you picked (15 seconds to 3 minutes) and the test ends itself, so nobody grades their own stopping point.',
    },
    {
      q: 'What does the accuracy number count?',
      a: 'Correct keystrokes over total keystrokes, counted live as you type. The active word shows character-by-character what matches and what does not; uncorrected errors stay in the tally. Fixing as you go is the honest habit, and the consistency score (from the variance of your per-second pace) shows whether you type in bursts or in rhythm.',
    },
    {
      q: 'Where do the words come from, and is my best score saved?',
      a: 'The words come from a built-in list of the most common English words, shuffled locally each run: no network word API, no per-day unlocks. Your session best lives in this tab\u2019s memory only; close the tab and it is gone. There is no account and no leaderboard because typing speed is between you and your keyboard.',
    },
  ],

  // ---------------------------------------------------------------- markdown
  markdown: [
    {
      q: 'Which Markdown features are supported?',
      a: 'What people actually write: headings through h6, bold, italic, strikethrough, inline and fenced code with a language label, links and images, blockquotes, horizontal rules, ordered and unordered lists with nesting, and GFM tables with :--- alignment. Raw HTML is handled per the safety switch, not silently.',
    },
    {
      q: 'Why is raw HTML escaped by default?',
      a: 'Because a Markdown tool is where pasted text lands: issue bodies, chat logs, drafts written by strangers or models. Rendering that text as live HTML would execute whatever they embedded. Escaped, a pasted <script> displays as the text it is; the switch exists for documents you wrote, and a URL guard still refuses javascript: links.',
    },
    {
      q: 'What is the difference between the two HTML exports?',
      a: '“HTML” downloads the rendered fragment, the part you embed in an existing page or CMS. “Standalone HTML” wraps the same content in a complete document with embedded styles, so it opens in any browser as a finished file. Both render exactly what the preview shows.',
    },
    {
      q: 'How does the table generator work?',
      a: 'Set rows and columns, and it emits a properly aligned GFM table with placeholder cells, the pipe-and-dash syntax nobody remembers, generated once. Insert it into the editor (it renders in the preview immediately) or copy it for another tool. Alignment defaults to left; edit the dashes to :---: or ---: for center or right.',
    },
  ],

  // ------------------------------------------------------------------- stats
  stats: [
    {
      q: 'Which quartile method does this use?',
      a: 'Linear interpolation (the same convention as Excel PERCENTILE.INC and numpy\'s default) for the median, Q1 and Q3. Several textbook definitions exist and disagree by small amounts; this one matches what your spreadsheet already produces, which matters most when you are checking homework against software.',
    },
    {
      q: 'Sample or population variance: which should I pick?',
      a: 'Sample (divide by n−1) when your numbers are a sample of a bigger group and you want to estimate that group\'s spread; population (divide by n) when your numbers ARE the whole group. The switch changes variance and standard deviation together, and each card\'s label and formula update with it.',
    },
    {
      q: 'How are outliers decided?',
      a: 'The 1.5×IQR rule: values below Q1 − 1.5×IQR or above Q3 + 1.5×IQR are outliers, and both fences are printed so the classification is checkable rather than asserted. The outliers themselves are listed with the count.',
    },
    {
      q: 'What happens to words mixed into my numbers?',
      a: 'They are skipped and counted: the page reports "N numbers parsed · M non-numeric tokens skipped", so pasting straight from a messy spreadsheet works, and you can see exactly how much of your paste was ignored instead of wondering.',
    },
  ],

  // ---------------------------------------------------------- number-to-words
  'number-to-words': [
    {
      q: 'How do I write a cheque amount in words?',
      a: 'Type the figure, pick the currency framing (USD, EUR, GBP or INR), and read the cheque line: "Dollars one million two hundred thirty-four thousand five hundred sixty-seven and eighty-nine cents only". Every money line ends in "only", the convention that makes the written amount hard to alter.',
    },
    {
      q: 'What is the difference between the international and Indian systems?',
      a: 'Grouping. International groups by thousands (thousand, million, billion); the Indian system groups two-after-three (thousand, lakh, crore, arab). The same digits 12,34,567 read as "twelve lakh thirty-four thousand five hundred sixty-seven" in one and "one million two hundred…" in the other. Pick the one your bank or document expects.',
    },
    {
      q: 'What happens to amounts with more than two decimals?',
      a: 'They are truncated, not rounded, and the page says so. A cheque whose words say "one hundred and 1/100" while the figures say 100.005 is the mismatch banks reject. Keeping the written amount equal to the figures is the only correct behavior, even when rounding would look nicer.',
    },
    {
      q: 'How large a number can this convert?',
      a: 'Up to 9,007,199,254,740,991 (the JavaScript safe-integer maximum, about nine quadrillion) in either system. Beyond that, floating-point numbers stop being exact and the tool refuses with an explanation rather than inventing words for a number it cannot represent faithfully.',
    },
  ],

  // ------------------------------------------------------------------- morse
  morse: [
    {
      q: 'How fast should the WPM setting be?',
      a: 'Beginners start at 5–10 WPM to learn the shapes; the amateur radio exam pace is around 5–15; experienced operators run 20–35. The unit length follows the PARIS convention (1.2 ÷ WPM seconds), which is the standard every practice recording and every test uses, and the page prints the computed unit so you can verify it.',
    },
    {
      q: 'Why does my Morse input decode automatically without a toggle?',
      a: 'The tool detects direction from the characters: predominantly dots, dashes, slashes and spaces reads as Morse, anything else as plain text. One box, both directions: there is no mode to forget to switch, and the badge above the input always states how the current input was read.',
    },
    {
      q: 'Which characters have Morse code?',
      a: 'The full ITU set: letters A–Z, digits 0–9, and the punctuation block every guide lists: period, comma, question mark, slash, apostrophe, parentheses, equals, plus, hyphen, @ and friends. Anything outside the table (emoji, accented letters) is skipped and named on the page rather than silently dropped.',
    },
    {
      q: 'Can I practice without the sound?',
      a: 'Yes, the flashing dot/dash readout follows the audio beat, so you can watch the rhythm of a message at any speed. It also helps when learning to copy by eye before your ear is trained, or in a place where a beeping speaker would not be welcome.',
    },
  ],

  // ------------------------------------------------------------ font-changer
  'font-changer': [
    {
      q: 'Are these real fonts?',
      a: 'No, they are Unicode characters from the Mathematical Alphanumeric Symbols block and friends. That is why they paste anywhere plain text is accepted with no font file needed, and why they render even in apps that know nothing about typography.',
    },
    {
      q: 'Why do some styles miss digits or certain letters?',
      a: 'Because the Unicode blocks genuinely do not provide them: italic, script and fraktur carry letters only; small caps has no true capital X. The tool maps only what exists, keeps unmapped characters as-is, and lists them on the card, with no silent substitutions to discover after you paste.',
    },
    {
      q: 'Do these styles cause any accessibility problems?',
      a: 'Yes, worth knowing: screen readers announce 𝐛𝐨𝐥𝐝 as "mathematical bold small b…" character by character, so styled text is a slog for assistive tech. Fine for a display name or a short heading-flavored line; write paragraphs in plain text.',
    },
    {
      q: 'Where do these styles paste correctly?',
      a: 'Anywhere that accepts plain text: Instagram and X bios, Discord, Telegram, WhatsApp status, notes apps. They are characters, not formatting, so they survive copy-paste, but they do not "turn off" like real bold, and search engines match them poorly.',
    },
  ],

  // ------------------------------------------------------------------ emoji
  emoji: [
    {
      q: 'How many emojis are in the set, and which ones?',
      a: 'Several hundred everyday emojis organized into nine categories: smileys and hearts, people and gestures, animals and nature, food and drink, activity and music, travel and places, objects, symbols, flags. The page states the count in the search bar. It is the everyday set, not the full Unicode catalog.',
    },
    {
      q: 'How does the search work?',
      a: 'Every entry carries its common name plus the keywords people actually type ("heart", "fire", "sad", "pizza"), and search matches both live as you type. Typing "sob" finds 😭 even though its official name is "loudly crying face", because the keywords model how you think, not the registry.',
    },
    {
      q: 'Is anything sent to a server when I search or copy?',
      a: 'No. The emoji table ships with the page; search is a local filter and copies go straight to your clipboard. The Recently-copied row lives in this tab\'s memory only and vanishes when you close the page.',
    },
    {
      q: 'Does it work offline?',
      a: 'Yes, the dataset is embedded on the page, so search and copy run with no connection at all. Once you have opened the page here, it is cached for offline use, the plane case included.',
    },
  ],

  // -------------------------------------------------------------- json-to-ts
  'json-to-ts': [
    {
      q: 'Why are some fields marked optional with a question mark?',
      a: 'Because they are genuinely optional: the field is missing (or null) in some members of an array but present in others. The generator inspects array members together, marks the field `?`, and gives it the real type from a member that carries it, which is exactly how a hand-written type for "the API sometimes omits this" would look.',
    },
    {
      q: 'What happens when two object shapes are identical?',
      a: 'Structural dedup: the second occurrence re-uses the first\'s interface instead of emitting a duplicate. The signature compares keys, member types and optional flags, so only truly identical shapes merge: two similar-but-different shapes stay separate interfaces.',
    },
    {
      q: 'What do empty arrays and mixed arrays become?',
      a: 'An empty array becomes `unknown[]`: an empty list carries no evidence, and guessing would write a wrong type into your code. A mixed array produces an honest union like `(string | number)[]`, and an array of objects produces one merged item interface with the optionals marked.',
    },
    {
      q: 'Should I choose interfaces or type aliases?',
      a: 'Either compiles the same for object shapes. Interfaces read more conventionally in most codebases and can be augmented by declaration merging; type aliases are the pragmatic choice when a root is a primitive or a union. The switch exists because both are common house styles, not because one is correct.',
    },
  ],

  // ------------------------------------------------------------ compress-pdf
  'compress-pdf': [
    {
      q: 'Why did my PDF come out larger after compression?',
      a: 'Because it is vector-heavy. Text and line art compress extremely well as vectors; rasterizing them into JPEG pages can only lose that. The result card reports the real delta and recommends keeping the original when the math lost: the honest answer, not a fake win.',
    },
    {
      q: 'What settings should I use for a scanned document?',
      a: 'Start at 1× scale and 60% JPEG quality. For typical scans that lands well below the original with readable text. Push quality down toward 30% for reference-only copies, up toward 95% for documents people will read closely; the file re-compresses each time you change a setting.',
    },
    {
      q: 'Does compression change the page dimensions?',
      a: 'No. The rebuilt pages carry the original point size (the scale-1 viewport), whatever render scale you chose. Print layout never changes; only the pixel density inside each page does.',
    },
    {
      q: 'What is the cost of the rasterization route?',
      a: 'The pages become images: text stops being selectable and searchable. For a scanned contract you are emailing, that is the right trade; for a form someone must fill digitally, it is not, and the page states the trade on the result every time.',
    },
  ],

  // --------------------------------------------------------------- time-card
  'time-card': [
    {
      q: 'How do I enter a shift that ends after midnight?',
      a: 'Just type it: an out time earlier than its in is read as crossing midnight and counted forward: 22:00 in, 06:00 out is eight hours, never negative. The overnight handling applies per pair, so a split shift can span midnight in either half.',
    },
    {
      q: 'Why two in/out pairs per day?',
      a: 'The lunch split: clock out, clock back in, and both spans add to the day. One pair covers a continuous shift; leave the second pair empty and it contributes nothing. The break column (in minutes) comes off the day\'s total after both pairs.',
    },
    {
      q: 'How is overtime calculated?',
      a: 'Hours beyond your weekly threshold (default 40) multiply by your multiplier (default 1.5×) at the same hourly rate. Both numbers are editable because schedules and jurisdictions differ. The formula (regular × rate + overtime × rate × multiplier) is printed under the pay card with your numbers substituted.',
    },
    {
      q: 'Is the pay figure my take-home?',
      a: 'No, it is gross pay before taxes and deductions, and the page says so rather than guessing your tax situation. Payroll systems vary in withholding; the calculator\'s job is the hours-and-rate math you can check against it.',
    },
  ],

  // ------------------------------------------------------------------ grade
  grade: [
    {
      q: 'What do I need on my final to get a certain grade?',
      a: 'Open the "Grade on my final" tab: enter your current grade, the final\'s weight, and the target. The solver rearranges target = current × (1 − w) + final × w and prints the required score with the algebra shown, plus a plain-language verdict, including "not reachable" when the needed score exceeds 100%.',
    },
    {
      q: 'My weights do not add up to 100%. What happens?',
      a: 'The weighted grade is computed over the graded weights only, and the result says exactly that: "over the graded weights so far". That is your standing on what is done: the ungraded remainder is not predicted, because guessing it would make the number up.',
    },
    {
      q: 'How is GPA computed here?',
      a: 'Unweighted 4.0 scale: A=4.0, A−=3.7, B+=3.3, B=3.0 … F=0, multiplied by each course\'s credit hours and divided by total credits. Percents are accepted too and convert through the 90/80/70/60 letter band. Schools with weighted scales or A+ above 4.0 differ. That is a policy choice, not a math error, and the page says so.',
    },
    {
      q: 'Are my grades saved anywhere?',
      a: 'No. Every tab runs in page memory: nothing persists between visits, nothing syncs, nothing is submitted. Close the tab and the inputs are gone, which is the correct privacy model for something as personal as a transcript.',
    },
  ],

  // ------------------------------------------------------------------- todo
  todo: [
    {
      q: 'Where is my checklist stored?',
      a: 'In this browser\'s localStorage. That is the entire storage system. It survives reloads and browser restarts on the same device and browser, and it exists nowhere else: no account, no sync, no server. Clearing site data or pressing Delete everything removes it permanently.',
    },
    {
      q: 'Can I move the list to another device?',
      a: 'Not automatically. That is what "no sync" means. Use Copy as Markdown for a one-way export: a GitHub-flavored task list (`- [x] done item`) that pastes into issues, PR descriptions and note apps. The copy carries the done-state, so the list arrives complete.',
    },
    {
      q: 'How do I edit or reorder items?',
      a: 'Double-click an item (or the pencil) to edit inline; Enter saves, Escape cancels. Drag items to reorder, or use the up/down arrows that appear on hover: the buttons are there for touch screens and keyboards, where HTML drag-and-drop alone is hostile.',
    },
    {
      q: 'What happens if the stored list is corrupted?',
      a: 'The page discards it and starts empty rather than crashing: the storage read validates every entry\'s shape and silently drops anything malformed. A checklist should survive a bad reload, and that is why the read is defensive instead of trusting the blob.',
    },
  ],

  // ------------------------------------------------------------------- meme
  meme: [
    {
      q: 'Is there a watermark?',
      a: 'No. The download is exactly what the preview shows: your image and the captions as a PNG at the canvas resolution (photos wider than 800 px are scaled to fit, as the page states). No logo burned in, no paid tier, because there is no server.',
    },
    {
      q: 'What if my caption is too long for the image?',
      a: 'It wraps: a caption wider than the picture splits at the space that balances the two halves best, up to two lines per caption. A single word too wide to fit is drawn as-is rather than mangled, so shrink the font and try again.',
    },
    {
      q: 'Can I use a photo of a real person?',
      a: 'That is your call, not a filter: the tool processes images and does not know or store what they contain. Follow the law and common decency for the pictures you caption. The tool has no server to implicate you, which is exactly why the responsibility stays with you.',
    },
    {
      q: 'Why is there a sample image?',
      a: 'So the tool works before you upload anything: the sample is drawn by the page itself on the canvas (a generated scene clearly marked as a sample), letting you try the captions and download path without dropping in a real photo.',
    },
  ],

  // ------------------------------------------------------------ svg-convert
  'svg-convert': [
    {
      q: 'Why does my SVG render smaller or larger than expected?',
      a: 'The rasterizer uses the SVG’s own dimensions (its width/height attributes or its viewBox) as the starting size. If the markup has neither, the render falls back to a sane default and the size fields show it, so you can set the output box explicitly before downloading.',
    },
    {
      q: 'Is rendering a foreign SVG safe?',
      a: 'Script elements, on* attributes and external references are stripped from the markup before anything renders, and a badge appears when the stripping changed something. This is defense in depth on top of the browser’s own rule that an SVG drawn through an img element never executes scripts.',
    },
    {
      q: 'Why is my JPG white where the design should be transparent?',
      a: 'JPG has no transparency channel. A transparent background chosen with a JPG target is forced to white, and the page says so. PNG is the format that keeps transparency, and the selector keeps both honest.',
    },
    {
      q: 'What does “2×” actually do?',
      a: 'It multiplies the current output width and height, re-rendering from the vector source at the new size, so a 2× render is crisp curves redrawn, not a bitmap upscaled. 4× is the same deal; the pixels are computed fresh each time.',
    },
  ],

  // ----------------------------------------------------------------- cipher
  cipher: [
    {
      q: 'Which cipher should I use?',
      a: 'For fun and puzzles: any of them. ROT13 for the classic spoiler convention, Caesar when a shift is specified (or the brute-force table when it is not), Atbash for mirror-alphabet puzzles, Vigenère when someone says “use my keyword”. None of them are encryption. That is a feature of the genre, not a flaw of this page.',
    },
    {
      q: 'How do I decode a Caesar message when I do not know the shift?',
      a: 'Switch to Caesar and look at the brute-force panel: it lists all 25 shifts at once, and you read down the rows until English appears. No guessing, no math: the panel exists precisely for the “unknown shift” case.',
    },
    {
      q: 'Does it handle punctuation, numbers and accents?',
      a: 'Punctuation, digits and spaces pass through untouched: only A-Z and a-z transform. Accented characters (é, ü) are not in the cipher alphabets and pass through as-is too, so a French word stays legible rather than becoming garbage.',
    },
    {
      q: 'Is ROT13 the same as Caesar?',
      a: 'ROT13 is Caesar with the shift fixed at 13, exactly half the 26-letter alphabet, making it self-inverse: applying it twice returns the original text. That is why the page gives it its own mode with no encode/decode toggle.',
    },
  ],

  // --------------------------------------------------------------- due-date
  'due-date': [
    {
      q: 'How accurate is this estimate?',
      a: 'It is arithmetic, not foresight: the estimate is the midpoint of a window (roughly 80% of births happen between week 37 and 42). First-trimester ultrasound dating is more accurate than LMP math, and individual cycles vary. Treat the date as a conversation starter with your clinician.',
    },
    {
      q: 'My cycle is not 28 days. Does that matter?',
      a: 'The rule assumes 28; the tool shifts the estimate by your cycle length minus 28 days, so a 32-day cycle moves it four days later. That adjustment is the standard convention, and the page tells you how many days it moved.',
    },
    {
      q: 'Which mode should I use, LMP or conception?',
      a: 'Last period if that is the date you know (it usually is); conception if you know it precisely, for example from fertility tracking. The two modes agree by construction: 280 days from LMP equals 266 from conception, two weeks apart.',
    },
    {
      q: 'Is anything I enter stored or sent?',
      a: 'No. The dates are picked, the arithmetic runs in this tab, and nothing is transmitted or remembered. A pregnancy date is exactly the kind of thing that should never need an upload to be calculated.',
    },
  ],

  // ---------------------------------------------------------- word-frequency
  'word-frequency': [
    {
      q: 'What counts as a “word”?',
      a: 'A run of letters, digits, apostrophes or hyphens, so “don’t” is one word and “mother-in-law” is one word, not four. The tokenization is Unicode-aware, which keeps accented text and non-Latin scripts counted properly.',
    },
    {
      q: 'What does the Flesch score actually measure?',
      a: 'Two ratios: words per sentence and syllables per word. Short sentences and short words push the score up (easier); the label bins are the standard ones used by plain-language laws and readability research: 60–70 is roughly the range of ordinary newspaper prose.',
    },
    {
      q: 'Why is my score above 100 or below 0?',
      a: 'The formula is not clamped: a one-syllable word list scores over 100, dense legal prose can score under 0. The page shows the raw number with an honest label rather than faking a tidy range; the extremes carry information too.',
    },
    {
      q: 'Is keyword density an SEO ranking factor?',
      a: 'Not directly, and it has not been for many years, but density is still the fastest way to notice that a draft repeats one phrase into absurdity, or that the words you thought you were using are not actually on the page. Read it as a mirror, not a target.',
    },
  ],

  // ------------------------------------------------------------------ vcard
  vcard: [
    {
      q: 'What is the difference between the .vcf and the QR?',
      a: 'Same card, two carriers. The .vcf is a file any address book imports. Attach it to an email or host it. The QR is the same vCard text encoded as an image: the other phone scans it with its camera and saves the contact. Neither needs an app on either side.',
    },
    {
      q: 'Will non-English characters survive?',
      a: 'Yes, the card is UTF-8 end to end, which vCard 3.0 supports properly. Accented names, CJK names and emoji in the note field all survive the export and the QR; the tool does not transliterate or mangle them.',
    },
    {
      q: 'How big should I print the QR?',
      a: 'A card with several fields is a dense QR: at business-card size, print it at least 3 cm across, more if it sits on glossy paper. The page would rather tell you the honest number than let a 1 cm QR fail in the field.',
    },
    {
      q: 'Can I include my photo or logo?',
      a: 'Not in this builder. vCard photo fields bloat the QR past the point where phone cameras scan it reliably. The card here keeps to the fields that scan well: name, org, title, phone, email, web, note.',
    },
  ],

  // ----------------------------------------------------------- calendar-link
  'calendar-link': [
    {
      q: 'Which link should I share?',
      a: 'Whatever your audience uses: Google Calendar’s link for Gmail and Android users, Outlook.com’s for Microsoft accounts, Yahoo’s for Yahoo Calendar. For everyone else (Apple Calendar, Thunderbird, anything standards-based), the .ics file is the universal answer, which is why the page provides both.',
    },
    {
      q: 'What is an “all-day” event, technically?',
      a: 'A date-bounded event with no time component, whose end day is exclusive: a one-day event on the 5th runs from the 5th to the 6th. That exclusive end is where hand-built calendar files go wrong, and it is handled per provider here because each provider spells it differently.',
    },
    {
      q: 'Why does the .ics preview show times without a Z?',
      a: 'The file uses floating local time (RFC 5545’s form-one datetime), so the event lands at the wall-clock time you typed regardless of the recipient’s time zone. The deep links carry the absolute UTC instant instead; each format does the job it is best at.',
    },
    {
      q: 'Does re-downloading a corrected event duplicate it?',
      a: 'No, the UID is derived deterministically from the event’s title and start, so re-importing an edited version updates the existing calendar entry instead of adding a second one. It is a small detail that saves real annoyance.',
    },
  ],

  // ----------------------------------------------------------------- px-rem
  'px-rem': [
    {
      q: 'Why does my rem value look wrong in the browser?',
      a: 'Check the root size: 1 rem is whatever the html element’s font-size is, and user stylesheets, accessibility settings or a CSS reset may have moved it off 16. Set the root field here to your actual root and the numbers will match what the browser computes.',
    },
    {
      q: 'What is the difference between rem and em here?',
      a: 'rem resolves against the root font-size always; em resolves against the element’s own context, which in this tool is the separate context field. Same number, different base: that is why the converter asks for both instead of guessing one.',
    },
    {
      q: 'When should I use the clamp() builder?',
      a: 'When a size should flex between two bounds as the viewport changes, most commonly type. The builder emits clamp(min, ideal, max) with your units; keep min below max or the browser will not interpolate, which the page warns about rather than letting you ship a frozen value.',
    },
    {
      q: 'How precise are the conversions?',
      a: 'Exact to four decimals with trailing zeros trimmed: 24px at root 16 is 1.5rem, not 1.5000. Sub-pixel values like 4px are 0.25rem exactly; there is no hidden rounding to make output look tidy.',
    },
  ],

  // ----------------------------------------------------------------- binary
  binary: [
    {
      q: 'Why does one character turn into several byte groups?',
      a: 'UTF-8 encodes characters beyond ASCII as multi-byte sequences: an emoji is four bytes, most CJK characters three, accented Latin two. The byte count under the panes says exactly how many: the tool shows the real encoding rather than pretending one character is always one byte.',
    },
    {
      q: 'Why does my binary paste fail to decode?',
      a: 'Most likely the byte sequence is not valid UTF-8. Every 8-bit group is a byte, but not every sequence decodes to a character. The tool validates the sequence and reports the first bad byte instead of printing replacement characters; check for a truncated copy or a wrong base.',
    },
    {
      q: 'What separators does the byte input accept?',
      a: 'Spaces, newlines and commas, freely mixed; hex groups may carry a leading 0x. Real-world bytes arrive messy, so the parser is forgiving about grouping and strict about the digits themselves: a stray letter in a binary group is named with its position.',
    },
    {
      q: 'What is ASCII mode for?',
      a: 'Strictness: it refuses any character above 127, naming the exact character and its position, the right mode when the target system genuinely only speaks ASCII (many protocols, labels and legacy formats), where a silent é would produce bytes the other end cannot read.',
    },
  ],

  // ------------------------------------------------------------ sound-tools
  'sound-tools': [
    {
      q: 'Is the dB meter accurate?',
      a: 'It is an estimate until you calibrate it, and the page says so. The raw measurement is dBFS (real and repeatable for your device), and the displayed figure adds an adjustable offset (default 100). Hold a trusted SPL meter next to the mic once, slide the offset until the numbers agree, and the estimate is genuinely useful for that room. A laptop mic is not a Class-2 instrument, and pretending otherwise would be the dishonest version.',
    },
    {
      q: 'Does the meter or tuner record me?',
      a: 'No. The microphone stream is analysed in memory one buffer at a time (the meter reads RMS levels, the tuner reads pitch), and the stream is stopped and closed the moment you press stop or leave the mode. There is no recording buffer, no file, and no upload path in the code; you can watch the network tab stay silent.',
    },
    {
      q: 'Why can’t the tuner find my pitch?',
      a: 'The detector needs a clean single pitch above a quiet floor: pluck one open string, let it ring, and play nothing else. Heavy fret buzz, multiple strings at once or a noisy room drop the correlation peak below the confidence gate: the tool shows “—” rather than a wrong note it does not believe.',
    },
    {
      q: 'Why doesn’t the metronome drift like web metronomes usually do?',
      a: 'Clicks are scheduled on the AudioContext clock through a 25 ms look-ahead loop, not fired by setTimeout, the same discipline professional metronome apps use. Timer throttling slows the scheduler, but every click still lands where the audio clock says it should, so the tempo stays true even in a busy tab.',
    },
  ],

  // -------------------------------------------------------------------- tts
  tts: [
    {
      q: 'Which voices does it use?',
      a: 'Whatever your operating system and browser already ship. Nothing is downloaded. The list loads asynchronously (browsers populate it after the page starts), local voices are preferred by default, and network voices are labelled as such since they can be slower and stop working offline.',
    },
    {
      q: 'Why is my long text split into chunks?',
      a: 'Browsers silently truncate or stall a single utterance that runs too long: the failure is invisible, the audio just stops. Sentence-bounded chunks (about 220 characters) each become their own utterance, so playback is stable, pause and resume land cleanly between sentences, and the visible chunk list shows the real queue with the current line highlighted.',
    },
    {
      q: 'Does my text get uploaded anywhere?',
      a: 'No. The Web Speech API is the browser’s own engine running on your device; the text is handed to it locally and never leaves the tab. There is no server call in this page at all. That is also why the tool cannot fake a voice when your browser has none.',
    },
    {
      q: 'Why is there no play button working in some browsers?',
      a: 'When a browser ships no speech synthesis engine, or the system has no installed voices, the page states exactly that instead of showing a button that does nothing, which is the honest failure state. Chrome, Edge and Safari all ship an engine; some minimal browsers and kiosk setups do not.',
    },
  ],

  // -------------------------------------------------------------- fuel-cost
  'fuel-cost': [
    {
      q: 'Why does MPG need a US/UK switch?',
      a: 'Because “gallon” means two things: a US gallon is 3.785 liters and a UK (imperial) gallon is 4.546. The same “35 MPG” is 6.7 L/100km in the US system and 8.1 in the UK: two different cars. The tool keeps the systems separate and the equivalence line shows what your figure means in both, plus L/100km.',
    },
    {
      q: 'How is the per-passenger split computed?',
      a: 'Total fuel cost divided evenly by the passenger count including the driver, the fair default for a shared road trip where everyone rides the same distance. Parking, tolls and wear are deliberately excluded; this is the fuel line only.',
    },
    {
      q: 'Can I price fuel per gallon?',
      a: 'Yes: per liter, per US gallon or per UK gallon, in $, €, £, ₹ or unit-free. Everything normalizes to currency per liter internally, so mixing “MPG UK car with US pump prices” still gives the honest answer instead of the silently wrong one most calculators produce.',
    },
    {
      q: 'Why does my real cost come out higher?',
      a: 'Real consumption climbs with highway speed, headwinds, roof boxes, cold starts, short trips and air conditioning. Brochure figures assume ideal conditions. Budget 10–15% above the calculator’s number for a loaded car driven fast; the tool is the planning center of the range, not the receipt.',
    },
  ],

  // ----------------------------------------------------------------- salary
  salary: [
    {
      q: 'Why is my unpaid break deducted?',
      a: 'Because it is unpaid: a 60-minute lunch inside an 8-hour shift means 7 paid hours, and annualizing from 8 overstates the true hourly rate by about 6%. The deduction happens before anything else is derived, so hourly, weekly and annual figures all stay consistent with what actually gets paid.',
    },
    {
      q: 'Are these numbers take-home pay?',
      a: 'No, and the tool refuses to pretend otherwise. Everything shown is gross and pre-tax; net pay depends on tax brackets, social contributions and deductions that vary by year and jurisdiction, and a bracket-less “net” estimate would be a confident-looking wrong number. The gross boundary is stated on the table itself.',
    },
    {
      q: 'How is overtime handled?',
      a: 'Overtime hours per week are paid at the hourly rate times your multiplier (1.5 default), on top of the base salary, added after annualization and never folded invisibly into the rate. The pipeline line at the bottom shows the exact OT math so you can check it against your pay slip.',
    },
    {
      q: 'What if I don’t work 52 weeks a year?',
      a: 'Set the weeks-per-year field: teachers on 40-week contracts, seasonal workers and contractors with unpaid time off all break the default 52, and a converter that hardcodes 52 quietly lies to them. Every figure in the table re-derives from your weeks.',
    },
  ],

  // ------------------------------------------------------------------ sleep
  sleep: [
    {
      q: 'Is the 90-minute cycle rule real?',
      a: 'It is a useful average, not a law: sleep cycles run roughly 80–110 minutes and vary between people and between nights. The calculator treats it as the planning heuristic it is (good for choosing between a 23:00 and a 23:45 bedtime), and the page states the real-world variation instead of hiding it behind false precision.',
    },
    {
      q: 'Why do the bedtimes include a 15-minute offset?',
      a: 'You do not fall asleep the moment your head hits the pillow. The default 15-minute fall-asleep latency is added on top of the sleep time; if you typically take 30 minutes, set it, because a “six cycles” bedtime computed without your real latency is really five and a bit cycles in practice.',
    },
    {
      q: 'Should I aim for 6 cycles?',
      a: 'Six cycles is about 9 hours of sleep and is the most-rested target on the list; five is solid, four is a decent short night, three is the shortest the tool suggests deliberately. Adults generally do best in the 5–6 cycle range: consistently waking tired on 6 cycles is information worth acting on, not something to override with more alarms.',
    },
    {
      q: 'Is this medical advice?',
      a: 'No, and the page says so. This is arithmetic around the standard sleep-cycle heuristic. Persistent trouble falling asleep, waking unrefreshed on a full schedule, or snoring with breathing gaps are things to raise with a doctor, not to solve with a calculator.',
    },
  ],

  // ------------------------------------------------------------------- pace
  pace: [
    {
      q: 'How accurate are the race predictions?',
      a: 'Riegel’s formula T₂ = T₁ × (D₂/D₁)^1.06 is fitted from real performances and holds well for trained runners between distances they have trained for. Long jumps are the least reliable (a 5K under-predicts a marathon for a runner without long-run volume), so treat the table as directional: a sanity check on a goal, not a promise.',
    },
    {
      q: 'What pace should I aim for on race day?',
      a: 'The splits table shows the even-pace line: elapsed time at every kilometer or mile at your target pace. Even splits are the standard recommendation; if you plan to negative-split, run the first half slightly slower than the table and bank the difference: the table is the baseline to deviate from deliberately.',
    },
    {
      q: 'Why does the tool show both km and miles?',
      a: 'Because runners are bilingual in practice: races are measured in km (5K, 10K, marathon 42.195 km), treadmills often speak mph, and training plans mix both. Pace per km and per mile, speed in km/h and mph, and the distance itself in both units are all shown so no conversion happens in your head.',
    },
    {
      q: 'Is my pace from a treadmill the same as outside?',
      a: 'The math is identical, but treadmills often overestimate: no wind resistance, a belt that assists stride, and frequently uncalibrated speed readouts. Enter an outdoor race or GPS run for predictions; treat treadmill-derived pace as its own local currency.',
    },
  ],

  // ------------------------------------------------------------ one-rep-max
  'one-rep-max': [
    {
      q: 'Why do the formulas disagree?',
      a: 'Each was fitted on a different population of lifters doing reps-to-failure, and none accounts for how fatigue resistance varies by lift and by person. They agree tightly at 1–6 reps and drift apart beyond: by 12 reps the spread can exceed 10%. The tool shows all four so the disagreement is visible, and anchors the training table to a consensus average of Epley, Brzycki and Lander.',
    },
    {
      q: 'How many reps should I base the estimate on?',
      a: 'A hard, honest set of 3–5 reps. Short sets keep the formulas in their tight-agreement window and avoid the compounding errors of high-rep estimates; a true maximal set of 1 also works but carries the injury risk the whole point of estimating is to avoid.',
    },
    {
      q: 'What is the training table for?',
      a: 'Programming loads as percentages of your 1RM: 95% for heavy doubles, 90% for strength fours, 85% for sixes, 80% for the classic eights, 75% for tens, 70% for twelves, 60% for endurance work. Percent-based programming lets the whole plan scale automatically when the estimated max moves.',
    },
    {
      q: 'Can I test a real 1RM instead?',
      a: 'You can, and it is the ground truth, but it is a skill: warm-up ramping, bar-speed judgment, and a spotter or safety pins are not optional. An estimate from a hard set of 3–5 is as useful for programming and considerably safer; the page prints that because it is the part that prevents injuries.',
    },
  ],

  // --------------------------------------------------------------- fraction
  fraction: [
    {
      q: 'Why does the answer show both 19/12 and 1 7/12?',
      a: 'The same value in two dialects: the reduced improper fraction is the canonical math form, and the mixed number is the practical one for recipes, lengths and shop drawings. The decimal expansion is the third form, with repeating cycles shown in parentheses rather than truncated into a lie.',
    },
    {
      q: 'How does the tool decide the LCD?',
      a: 'Least common multiple of the two denominators by Euclid’s GCD: lcm(a, b) = |a·b| / gcd(a, b). The steps show the LCM, the multiplier each fraction needed, and the arithmetic over the common denominator, the exact sequence a graded solution is expected to show.',
    },
    {
      q: 'What does 0.(142857) mean?',
      a: 'The digits in parentheses repeat forever: 1/7 = 0.142857142857… . The long-division engine detects the cycle by watching remainders (the first remainder seen twice starts it), so repeating fractions are shown exactly, not cut off after some digits with the rest silently lost.',
    },
    {
      q: 'How exact is decimal → fraction?',
      a: 'Exact through eight decimal places by place value: 0.375 is exactly 375/1000 reduced to 3/8. Longer decimals get the closest small-denominator fraction with the error printed, honestly labelled approximate, because a fifteen-digit decimal is usually not exactly any short fraction.',
    },
  ],

  // -------------------------------------------------------------- quadratic
  quadratic: [
    {
      q: 'What does a negative discriminant mean?',
      a: 'That no real number solves the equation: the parabola never crosses the x-axis. The roots are complex conjugates x = (−b ± i√|D|)/2a, which the tool states as the correct answer rather than “no solution”: complex roots are a real answer, just not a point on the real-number line.',
    },
    {
      q: 'Why does the factored form sometimes refuse?',
      a: 'It prints only when both roots are clean at three decimals, so you get (x − 1)(x − 2), not (x − 1.0000001)(x − 1.9999999) dressed up as factoring. Irrational roots (discriminant not a perfect square) and complex roots are named as such, a refusal with a reason instead of a fake factorization.',
    },
    {
      q: 'How is the vertex computed?',
      a: 'x = −b/2a, then y = c − b²/4a (equivalently f(−b/2a)). The card shows both coordinates with the axis of symmetry and whether the point is a minimum (a > 0) or maximum (a < 0), the same numbers the SVG plot uses to position the vertex dot, so the two views cannot disagree.',
    },
    {
      q: 'What if a = 0?',
      a: 'Then the equation is linear (bx + c = 0), not quadratic, and the tool says so instead of dividing by zero. Set a to any non-zero value to get the full solve: the nature of the discriminant, the roots, the vertex and the plot all follow from that one constraint.',
    },
  ],

  // ------------------------------------------------------------ spreadsheet
  spreadsheet: [
    {
      q: 'Can I open an Excel file without installing Excel?',
      a: 'Yes, drop the .xlsx (or .xls, or .csv) on the page and it opens as editable tabs. SheetJS parses the workbook on your device; multi-sheet workbooks open every sheet with its dimensions shown.',
    },
    {
      q: 'Which formulas are supported?',
      a: 'The lite engine covers SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, ROUND and ABS plus cell references, ranges and arithmetic with proper precedence, the functions behind most budgets, invoices and grade sheets. The page states this scope honestly rather than pretending to be a full Excel clone.',
    },
    {
      q: 'Is my spreadsheet uploaded anywhere?',
      a: 'No. Parsing, recalculation, pivoting and export all run in this tab. You can watch the network panel: nothing is sent, because there is nothing to send it to.',
    },
    {
      q: 'What can I export?',
      a: 'A real .xlsx file that desktop Excel opens without complaint, or a .csv of the active sheet. Edits, formulas, sorts and pivots all round-trip.',
    },
  ],

  // ------------------------------------------------------------ chart-maker
  'chart-maker': [
    {
      q: 'What data format does it accept?',
      a: 'Paste any table separated by commas, tabs or semicolons, straight from Excel, Google Sheets or a text file. The first column becomes the category labels, every further column becomes a series. Percent signs and thousands separators are cleaned automatically.',
    },
    {
      q: 'Which chart types can I make?',
      a: 'Grouped bars, lines, filled areas, pie, donut (with the total in the middle) and scatter plots with real numeric axes on both dimensions. Series can be toggled individually, and the stats strip shows n, sum, average and range per series.',
    },
    {
      q: 'Should I export PNG or SVG?',
      a: 'PNG renders at 2× for slides and retina screens; SVG is vector, so it stays sharp at any size and can be edited in design tools or printed on a poster. Both come from the same drawing, so the export matches the preview exactly.',
    },
    {
      q: 'Are the axis scales fixed or automatic?',
      a: 'Automatic by default, computed with a nice-ticks algorithm that lands on readable round steps. Type a minimum or maximum in and the axis respects it exactly, useful for percent scales pinned at 0–100 or matching two charts for comparison.',
    },
  ],

  // ---------------------------------------------------------------- resume
  resume: [
    {
      q: 'Is the PDF really free and watermark-free?',
      a: 'Yes, the PDF is produced by your own browser\u2019s print pipeline from a dedicated print stylesheet, so there is no export paywall and no watermark. What you proofread on screen is what prints.',
    },
    {
      q: 'Will applicant tracking systems parse this resume?',
      a: 'The structure is deliberately ATS-safe: single column, standard section headings, no layout tables, no text baked into images, real selectable characters. Themes change presentation without touching that skeleton.',
    },
    {
      q: 'Where is my resume stored?',
      a: 'In this browser\u2019s localStorage, autosaved about half a second after you stop typing with a visible status line. It never uploads: there is no account, and clearing the site data (or pressing Reset) erases it completely.',
    },
    {
      q: 'Can I reorder jobs and bullet points?',
      a: 'Yes, every experience, education, project and contact entry has add, remove and move up/down controls, because promoting one bullet or one role is the edit resumes actually need.',
    },
  ],

  // ----------------------------------------------------------- video-studio
  'video-studio': [
    {
      q: 'How much smaller will my video get?',
      a: 'It depends on the footage, and the page says so instead of promising a magic percentage: CRF is quality-based, so static talking-head clips shrink dramatically while fast motion with grain barely compresses. Lower CRF means better quality and a bigger file; try 23 first, 28 for a small file.',
    },
    {
      q: 'Is my video uploaded to a server?',
      a: 'No. The ffmpeg engine runs on your CPU inside the tab. The only network request is fetching the ~32 MB engine itself from this site, once. After that it is cached, and your file never leaves the device.',
    },
    {
      q: 'Why does the first compression take longer?',
      a: 'The engine loads and initializes on first use (~32 MB), which takes a few seconds. Subsequent runs start instantly. Processing speed itself is single-threaded wasm: real time on long clips, shown honestly in the progress bar.',
    },
    {
      q: 'What is the difference between the fast and precise trim?',
      a: 'Fast re-muxes without re-encoding, instant even on huge files, but the cut snaps to the nearest keyframe (usually within a second or two). Precise re-encodes the kept section and lands exactly where you pointed. You pick per job; both state the trade-off.',
    },
  ],
  'bg-remove': [
    {
      q: 'Is the AI cutout really private?',
      a: 'The image is segmented in this tab and never uploaded: there is no upload code on the page. The one thing that does download is the model itself (tens of MB, once, from the vendor CDN), after which the browser caches it for reuse.',
    },
    {
      q: 'When should I use the solid-color key instead of AI?',
      a: 'Flat backgrounds: green screens, white product shots, studio backdrops. It is instant, needs no download, and its tolerance slider with a soft alpha ramp handles anti-aliased edges cleanly. Busy scenes with many colors belong to the AI engine.',
    },
    {
      q: 'Why does the edge look soft or shredded at the wrong tolerance?',
      a: 'Key mode ramps alpha between two thresholds so anti-aliased edges blend instead of shredding. If the cutout eats into the subject, lower the tolerance; if background speckles survive, raise it and re-apply, and the loop is instant because no model is involved.',
    },
    {
      q: 'What format is the download and why PNG?',
      a: 'Always PNG, because it is the format that carries the alpha channel transparency requires. JPEG has no alpha and would flatten the cutout onto black. The result card prints the before/after sizes honestly, since a transparent PNG can be larger than the compressed JPEG you started with.',
    },
    {
      q: 'Can I put a new background behind the cutout?',
      a: 'Yes: transparent, white, black, any custom color, or the original blurred behind a sharp cutout with a strength dial. It composites on canvas without re-running the model.',
    },
  ],

  // ------------------------------------------------------------- speed-test
  'speed-test': [
    {
      q: 'How accurate is a browser speed test compared to the app ones?',
      a: 'Close enough to trust, different enough to expect. This test pulls up to four parallel streams through Cloudflare\u2019s public endpoints and caps the transfer, so on very fast lines (hundreds of Mbps) the number can read slightly low while the TCP ramp-up finishes. For the decisions that matter (did the router change help, is the upload good enough for calls), it is the same answer the big apps give, without installing anything.',
    },
    {
      q: 'What do ping, jitter and bufferbloat actually mean?',
      a: 'Ping is the round-trip time of a tiny request: how fast the line reacts. Jitter is how much that time wobbles between probes; high jitter breaks real-time audio even on fast lines. Bufferbloat is the latency added when the line is saturated: if a big download adds hundreds of milliseconds, every call stutters while it runs. The test measures all three and grades the last one from A to F.',
    },
    {
      q: 'Why does the test transfer real data, and how much?',
      a: 'Speed is bytes over time: nothing can be measured without moving some bytes. The run is capped at roughly 48 MB down and 12 MB up, stops early on slow connections, and the exact volumes are printed in the result card, because a test that secretly eats a data plan would be a bad deal on mobile.',
    },
    {
      q: 'Is anything about my connection stored or shared?',
      a: 'No. The probes go from this browser tab straight to Cloudflare\u2019s public speed endpoints; ShareOnWeb\u2019s servers are never in the path and there is no result to store, log or share. Closing the tab erases everything, because there is nothing anywhere else to erase.',
    },
  ],

  // ------------------------------------------------------------------ diff
  diff: [
    {
      q: 'Which diff algorithm does this use?',
      a: 'A patience diff, the strategy git diff --patience uses. Lines that appear exactly once on both sides act as anchors, the longest increasing subsequence of those anchors forms the diff’s spine, and the segments between anchors are diffed recursively. It avoids the classic LCS failure where every line of a rearranged file shows as changed, and it falls back to a block replace only when nothing unique remains, so the result is always a correct diff.',
    },
    {
      q: 'Will the exported patch really apply?',
      a: 'Yes, it is a standard unified diff with @@ hunk headers, three context lines and correct no-newline-at-EOF handling. It was validated against git apply: every generated patch applies cleanly and reconstructs the target byte for byte, including files without a trailing newline. Save it with the Download button and run git apply the-name.patch in the folder that holds the original file.',
    },
    {
      q: 'What do the ignore options actually change?',
      a: 'They change how lines are compared, not what is shown: ignore-case compares lines lowercased, ignore-whitespace collapses runs of spaces and tabs before comparing, and ignore-blank-lines removes empty lines from the comparison entirely. The displayed text is always your original, unmodified text: only the matching is relaxed.',
    },
    {
      q: 'Is there a size limit?',
      a: 'A million characters per side, stated in the page rather than failing silently past it. The diff runs synchronously in this tab, and patience diffs stay fast even on large rearranged files; if you regularly need to diff more than that, git diff --no-index on real files is the better tool. This page aims at the paste-two-snippets moment.',
    },
  ],

  // ------------------------------------------------------------------ uuid
  uuid: [
    {
      q: 'Which format should I pick?',
      a: 'v4 when you just need uniqueness. v7 when the IDs land in a database or a sorted list: the first 48 bits are the creation time in Unix milliseconds, so indexing by ID is roughly indexing by time. ULID when a 26-character, case-insensitive, slightly shorter form is convenient; it carries the same timestamp idea with 80 random bits behind it.',
    },
    {
      q: 'Are these cryptographically random?',
      a: 'Yes. The randomness comes from crypto.getRandomValues, the browser’s CSPRNG, not Math.random. A v4 UUID carries 122 random bits shaped by the RFC’s version and variant bits, so the chance of two colliding is about one in 5.3 × 10³⁶. Generated IDs are not secrets, but they are unguessable in practice.',
    },
    {
      q: 'What does the monotonic ULID option do?',
      a: 'Normally two ULIDs generated within the same millisecond differ only by their random half, so their order is a coin flip. Monotonic mode keeps the millisecond and increments the random part, making every ID strictly greater than the previous one, the property database indexes want when you insert faster than the clock ticks.',
    },
    {
      q: 'What does the inspector tell me?',
      a: 'Paste any UUID or ULID and it decodes the version nibble and the variant bits, and, for time-ordered IDs, the timestamp hidden inside, shown as a real date. For v1 it recovers the 60-bit Gregorian timestamp; for v7 the Unix milliseconds; for ULIDs the first ten Crockford characters. It also rejects impossible ULIDs, like ones containing I, L, O or U, with the reason.',
    },
  ],

  // ---------------------------------------------------------- convert-units
  'convert-units': [
    {
      q: 'How precise are the conversions?',
      a: 'Every category converts through a table of exact published factors (the international inch is exactly 0.0254 m and the avoirdupois pound exactly 0.45359237 kg), not rounded chart values. You control the display precision from 4 to 12 significant digits (7 by default), and when the ratio between two units terminates cleanly (1 in = 2.54 cm, 1 KB = 0.9765625 KiB) the page says “exactly”; when it would be a repeating decimal, it stays silent rather than pretending. Underneath, arithmetic is IEEE-754 double precision, so roughly the first 15 digits are trustworthy, honest for every everyday conversion.',
    },
    {
      q: 'Why is temperature handled differently?',
      a: 'Because degrees are affine, not proportional: 0 °C is not “zero temperature”, it is 273.15 kelvins. Multiplying by a factor cannot map one scale onto the other, so temperature is special-cased with its own formulas (°F = °C × 9/5 + 32, K = °C + 273.15, °R = °F + 459.67) instead of sitting in the factor table. The classic converter bug of “multiplying Celsius by 1.8” cannot happen here.',
    },
    {
      q: 'What is the difference between KB and KiB?',
      a: 'Two families share the “kilo” name: decimal units step by 10³ (KB, MB, GB: what drive makers quote) and binary units step by 2¹⁰ (KiB, MiB, GiB: what memory actually counts and what Windows reports, mislabeled, as “MB”). The table keeps both side by side with the labels intact, and the exact line shows the honest gap: 1 KB = 0.9765625 KiB, exactly.',
    },
    {
      q: 'Why do Roman numerals stop at 3999?',
      a: 'The classical subtractive grammar has no symbol larger than M (1000) and M may repeat at most three times, so the largest expressible number is MMMCMXCIX, 3999. Larger values were written with a bar over the numeral (the vinculum, ×1000), which plain text cannot carry. The page states the limit instead of inventing notation, and the strict parser rejects anything that breaks the classical rules (IIII, VX, IC), naming the rule that was broken.',
    },
    {
      q: 'Does anything get uploaded?',
      a: 'No. Every conversion (units, bases, Roman numerals) is computed in this tab with plain arithmetic; there is no session, no account and no upload code on the page at all. Close the tab and nothing remains: no history, no storage, nothing on a server to trust or delete.',
    },
  ],

  // ------------------------------------------------------------ mode-level
  drop: [
    {
      q: 'What happens if a file fails halfway?',
      a: 'ShareOnWeb reconnects on its own, and the failed file stays queued on your side so you can resend it with one tap once the link is back.',
    },
    {
      q: 'Why is there a 50 MB per-file limit?',
      a: 'Because files live only in the session’s memory while it runs (no disk, no bucket, no account). The per-file cap keeps that memory honest.',
    },
  ],
  'folder-share': [
    {
      q: 'Does the folder structure survive the transfer?',
      a: 'Yes, nested subfolders arrive exactly as they left. The receiving device can download everything as a single ZIP or grab files one by one.',
    },
    {
      q: 'How big can a folder be?',
      a: 'Each file can be up to 50 MB, and a session holds up to 80 MB of files in total. Bigger folders need a second session. The tab must stay open on both devices while the transfer runs.',
    },
  ],
  'quick-pair': [
    {
      q: 'What does pairing actually do?',
      a: 'It puts two devices into the same live session instantly, so you can move to the real work (files, text) without typing a code on the second device.',
    },
    {
      q: 'Does it use Bluetooth?',
      a: 'No. Pairing runs over the web like everything else on ShareOnWeb: the second device joins through a link or QR, so it works across networks, not just in the same room.',
    },
  ],
  'video-call': [
    {
      q: 'How many people can a two-person call hold?',
      a: 'It is built for two devices; that is what keeps the media direct between browsers. For a group, pick the Group Meeting mode.',
    },
  ],
  'audio-call': [
    {
      q: 'Why choose a voice-only call?',
      a: 'It is much lighter on battery and mobile data than video, and it opens faster, which is good for a long talk on a weak connection.',
    },
  ],
  'interview-room': [
    {
      q: 'What does the candidate need?',
      a: 'Just the link or code and a browser. No account, no download, no calendar magic, which is exactly what you want for a one-off interview.',
    },
  ],
  classroom: [
    {
      q: 'How do students join the class?',
      a: 'You share the six-character code or QR; they type it in at the top of the site or scan it. No sign-up, so a class can be running in under a minute.',
    },
    {
      q: 'Can I show my screen to the class?',
      a: 'Yes. Share a tab, a window or the whole screen, and students follow live on their own devices.',
    },
  ],
  'webinar-room': [
    {
      q: 'Do viewers need to register?',
      a: 'No. They open the code or link and they are in. The room is temporary and needs no roster.',
    },
  ],
  'remote-assist': [
    {
      q: 'How do I start helping someone?',
      a: 'Open Screen, pick Remote Assist, start a session, and send them the code. They point their camera at the problem; you see it live and guide them.',
    },
  ],
  'guided-pointer': [
    {
      q: 'What does everyone else see when I point?',
      a: 'Your pointer and your marks render live on the shared screen for the whole session, which is useful for “look here” moments during a walkthrough.',
    },
  ],
  'support-session': [
    {
      q: 'What is the difference from plain screen sharing?',
      a: 'A Support Session bundles the pieces a fix actually needs (screen sharing plus the camera) and keeps a transcript of the steps you took.',
    },
  ],
  'walkie-talkie': [
    {
      q: 'Does the tab need to stay open?',
      a: 'Yes, on every device in the session. It runs in the browser, so keep the tab in the foreground while you use it.',
    },
  ],
  'voice-record': [
    {
      q: 'Can others hear the recording while I record?',
      a: 'Yes. People in the session hear it live as you speak, which is the point: share audio without sending files afterwards.',
    },
  ],
  'camera-live': [
    {
      q: 'Can I show my phone’s camera on a laptop?',
      a: 'Yes, that is the classic setup. The laptop opens the session, the phone joins with the code, and the camera streams live.',
    },
  ],
  'baby-monitor': [
    {
      q: 'What if the phone locks its screen?',
      a: 'Some phones pause video when the screen locks. Keep the watcher plugged in and the tab open; if your browser allows it, allow audio/video playback in the background.',
    },
  ],
  'temp-stream': [
    {
      q: 'What is a temporary stream for?',
      a: 'Short-lived moments: a demo, a quick view from a camera, a one-off event. Open the session, stream, close it. Nothing lingers.',
    },
  ],
  'phone-mic': [
    {
      q: 'Is the audio uploaded anywhere?',
      a: 'No. It streams through the live session between your devices only.',
    },
  ],
  'presentation-clicker': [
    {
      q: 'Does it work with PowerPoint or Keynote?',
      a: 'It is built to drive Live Presentation and shared screens inside the session. For desktop apps, share your screen and use the pointer to walk through your deck.',
    },
  ],
  'screen-to-phone': [
    {
      q: 'Can I control the computer from the phone?',
      a: 'No. This is a viewer. Control stays on the computer, which keeps it safe to share the code inside your home or office.',
    },
  ],
  'shared-docs': [
    {
      q: 'Is the shared note saved for later?',
      a: 'Nothing is stored on our side. Copy the note out (or keep the session alive) before you end it; ending the session discards the text.',
    },
  ],
  'code-editor': [
    {
      q: 'Do both people need to open the editor in the same session?',
      a: 'Yes. The editor is live pair-programming: one shared buffer, keystrokes from both sides as they happen.',
    },
  ],
  'live-present': [
    {
      q: 'Are my slides uploaded anywhere?',
      a: 'No. Slides travel through the live session at full quality and exist only on the devices in it.',
    },
  ],
  // --------------------------------------------------- R17 batch (101–126)
  'doc-summarizer': [
    {
      q: 'Is my document uploaded?',
      a: 'The file never leaves this device: pdf.js and mammoth extract the text locally. Only the extracted text travels to the AI gateway, and nothing is stored.',
    },
    {
      q: 'What does the summary look like?',
      a: 'A one-sentence TL;DR, three to six bullets carrying the substance, and a closing "so what" line, the same structure on every document, in the language of the source.',
    },
    {
      q: 'How much can I summarize at once?',
      a: '24,000 characters of text. The cap is printed on the page. Scanned PDFs are pointed to OCR Studio first instead of failing quietly.',
    },
    {
      q: 'Is there a usage limit?',
      a: 'A free daily meter on the page shows the uses left and resets at midnight UTC. No account needed.',
    },
  ],
  'chat-with-pdf': [
    {
      q: 'Does my PDF get uploaded?',
      a: 'The file itself is read on this device; the extracted text travels with each question to the AI gateway, which is instructed to answer strictly from the document. Nothing is stored.',
    },
    {
      q: 'What if the answer is not in the PDF?',
      a: 'It says so in one line instead of improvising. The model is constrained to the document: no invented facts, no outside knowledge.',
    },
    {
      q: 'Can I ask follow-up questions?',
      a: 'Yes, the recent turns ride along, so "what about the other one?" works. The 30,000-character context cap is shown in the header.',
    },
    {
      q: 'What about scanned PDFs?',
      a: 'Scanned pages hold images, not text. They are pointed to OCR Studio first: it converts the pages to text on this device, then chat works on that.',
    },
  ],
  'ocr-studio': [
    {
      q: 'Is my document uploaded anywhere?',
      a: 'No. The OCR engine (Tesseract, WebAssembly) runs in this tab: images decode locally and scanned PDFs render page by page locally. Only the one-time engine download comes from a CDN.',
    },
    {
      q: 'Which languages does it read?',
      a: 'Eight, combinable per run (English, Hindi, Spanish, French, German, Arabic, Simplified Chinese and Japanese), so eng+hin handles mixed-language pages.',
    },
    {
      q: 'How big a scan can it take?',
      a: 'Images (PNG, JPG, WebP, BMP) go one by one; scanned PDFs render their first 8 pages at 2x for accuracy. Progress is the engine\'s real percentage, not a fake spinner.',
    },
    {
      q: 'Can I use the extracted text?',
      a: 'Yes: copy per file or per page, with word and character counts on every result label, or download everything as .txt.',
    },
  ],
  'email-assistant': [
    {
      q: 'What can it actually do?',
      a: 'Three jobs: Write turns a brief into a sendable email, Improve cleans your draft without touching intent or facts, and Reply reads the incoming email plus your points and drafts the answer.',
    },
    {
      q: 'Which tones are there?',
      a: 'Professional, Friendly, Direct, Apologetic, Persuasive and Casual: pick one per run, and regenerate for a second take without retyping anything.',
    },
    {
      q: 'Is my email text stored?',
      a: 'It goes to the AI gateway for the one reply and is not stored. Output stays prose: no "Here is your email" scaffolding, no fake signatures.',
    },
  ],
  'meeting-notes': [
    {
      q: 'What input does it take?',
      a: 'The raw transcript in any form (Zoom exports, voice-recorder text, your own shorthand), pasted, or as TXT, MD, DOCX and PDF files read locally first.',
    },
    {
      q: 'What do the minutes look like?',
      a: 'A two-sentence overview, the decisions actually made, action items with owners (or an honest Unassigned), the questions left open, and next steps.',
    },
    {
      q: 'Will it invent names or numbers?',
      a: 'It is told not to: names keep their spelling, numbers keep their value, and unclear points land in Open questions instead of being smoothed over.',
    },
    {
      q: 'Where does the transcript go?',
      a: 'Only to the AI gateway, for the one pass: never stored. Copy or download the minutes when they land.',
    },
  ],
  'ai-translator': [
    {
      q: 'Which languages can it translate into?',
      a: 'Twenty-three presets cover the languages people really translate into from here (English, Hindi, Spanish, French, German, Arabic, Chinese, Japanese and more), and "Other…" takes any language you type.',
    },
    {
      q: 'What is the difference between Natural and Faithful?',
      a: 'Natural reads as if it were written in the target language; Faithful mirrors the original structure sentence by sentence. You choose per run. Neither changes the facts.',
    },
    {
      q: 'Does formatting survive the translation?',
      a: 'Yes. Line breaks, lists, numbering, code snippets and URLs are kept, and proper nouns stay proper rather than being transliterated.',
    },
    {
      q: 'Is my text stored anywhere?',
      a: 'It travels to the AI gateway for the one translation and is never stored: no account, no history. The daily-use meter lives on the page.',
    },
  ],
  'grammar-studio': [
    {
      q: 'Will it rewrite my meaning?',
      a: 'No. Fix grammar deliberately touches nothing else; the four paraphrase modes (Standard, Formal, Simple, Concise) keep every fact and claim exactly.',
    },
    {
      q: 'What is Concise mode good for?',
      a: 'Tightening. It reports a "shorter by" percentage so you see what the edit actually did, alongside live word counts on both sides.',
    },
    {
      q: 'How much text fits in one run?',
      a: '24,000 characters. The cap is printed on the page. Copy or download the edited text, and the free daily quota lives on a meter.',
    },
  ],
  flashcards: [
    {
      q: 'How many cards per run?',
      a: 'You choose, from 6 to 24, before the run. Questions stay specific and unambiguous; answers are brief and self-contained.',
    },
    {
      q: 'Can I use the cards in Anki?',
      a: 'Yes, the CSV export is (Question, Answer), which Anki imports directly. Any other app that reads CSV takes it too.',
    },
    {
      q: 'Are my notes uploaded?',
      a: 'Files are read on this device first (TXT, MD, DOCX, PDF); only the text goes to the AI gateway. Nothing stored, and the daily meter lives on the page.',
    },
    {
      q: 'What if a run comes back untidy?',
      a: 'The parser is defensive: a malformed run shows the raw text honestly instead of fake cards. Regenerate and it usually cleans up.',
    },
  ],
  'mini-crm': [
    {
      q: 'Who is it for?',
      a: 'Freelancers and one-person businesses who need a deal pipeline without a CRM subscription: five stages, deal values, and a note on each card saying what actually happened.',
    },
    {
      q: 'Where does my pipeline data live?',
      a: 'In this browser, on this device: no account, no server. CSV export is the backup, and the day you outgrow it, the spreadsheet takes over.',
    },
    {
      q: 'What do the totals mean?',
      a: 'Open pipeline sums the deals still moving; Won sums the closed-won values. Both compute live from the card values as you edit them.',
    },
    {
      q: 'Can I find a deal later?',
      a: 'Search covers deal names, clients, contacts and notes, and every card moves stages with one select.',
    },
  ],
  quotation: [
    {
      q: 'How is the discount applied?',
      a: 'Before tax, as every accountant expects: the discount comes off the subtotal first, then GST or VAT computes on the discounted base.',
    },
    {
      q: 'What is the total in words?',
      a: 'The grand total is spelled out: Indian numbering (lakh, crore) for rupees, international thousands for the rest. The label follows the currency you pick.',
    },
    {
      q: 'Can I reuse a quote?',
      a: 'Quotes save in this browser with client, number and total, and reload with one click. The sheet prints as the clean PDF a client expects, with validity date and your terms.',
    },
    {
      q: 'What about non-rupee currencies?',
      a: 'Set any currency and the tax label follows; a 0% rate removes the tax line entirely.',
    },
  ],
  'expense-tracker': [
    {
      q: 'Where does my expense data live?',
      a: 'In this browser, on this device: auto-saved after every entry, no account, no cloud. CSV export moves the ledger into any spreadsheet whenever you want it out.',
    },
    {
      q: 'Can I set a monthly budget?',
      a: 'Yes, a budget per month with a live progress line that warns you before you cross it.',
    },
    {
      q: 'Which categories are there?',
      a: 'Twelve colored categories covering the usual spends, plus a note field for context. Month totals, category bars and the top spend recompute on every keystroke.',
    },
    {
      q: 'Can I delete entries?',
      a: 'Delete or re-add freely: the totals recompute immediately, and other months stay untouched in their tabs.',
    },
  ],
  'appointment-scheduler': [
    {
      q: 'Where are my services and bookings kept?',
      a: 'In this browser, on this device: no account, no server. Clearing browser data clears the register, so use the .ics export as your backup.',
    },
    {
      q: 'What exactly does a client receive?',
      a: 'A Google Calendar link that pre-fills the event, a downloadable .ics their app imports, and copy-ready invite text for WhatsApp or email.',
    },
    {
      q: 'How long can a service be?',
      a: 'Any duration you choose, a 15-minute slot or a two-hour workshop. Working hours shape the grid, taken slots grey out, and past dates lock.',
    },
  ],
  'inventory-manager': [
    {
      q: 'Where is my inventory stored?',
      a: 'In this browser on this device. Every change auto-saves. CSV export hands the sheet to your accountant; clearing browser data clears the register.',
    },
    {
      q: 'How does low-stock work?',
      a: 'You set a reorder level per item. Anything at or below it surfaces at the top of the list; the rest stays quiet until you need it.',
    },
    {
      q: 'Can I see the value of my stock?',
      a: 'Yes, the total inventory value computes live from quantity × cost of what you actually hold, and updates on every stock in and out.',
    },
    {
      q: 'How big can it get?',
      a: 'It is sized for small shops and home stockrooms: search by name or SKU keeps it navigable, and CSV export moves it to a spreadsheet when you outgrow it.',
    },
  ],
  'payment-reminder': [
    {
      q: 'What do I enter?',
      a: 'The unpaid invoice: client, invoice number, amount and due date. Days overdue compute live from the due date as time passes.',
    },
    {
      q: 'What are the three tones?',
      a: 'Gentle for the first nudge, firm for the follow-up, final notice for the one that has waited too long, each a complete, sendable message.',
    },
    {
      q: 'How do I send a reminder?',
      a: 'One tap copies the email subject and body, or the WhatsApp-ready text; mailto: and wa.me links come prefilled with your message.',
    },
    {
      q: 'Does it track what I sent?',
      a: 'Yes, sent badges on each invoice show who has been nudged, and how hard.',
    },
  ],
  'proposal-builder': [
    {
      q: 'What sections does a proposal have?',
      a: 'Overview, scope of work, timeline, investment and terms, each a plain field that lands in its right place on the live sheet, with the acceptance block and signature lines at the foot.',
    },
    {
      q: 'How do I send it to the client?',
      a: 'Print (the browser dialog offers Save as PDF) and attach. The layout, the part freelancers usually lose hours to, is already done.',
    },
    {
      q: 'Does it keep scope honest?',
      a: 'Deliverable bullets and milestone lines are part of the sheet, so both sides agree on what is included before signatures.',
    },
  ],
  'profit-loss-calculator': [
    {
      q: 'What does it compute?',
      a: 'From your revenue and cost lines: gross profit, operating profit and net profit, each with its margin as a percentage, updating on every keystroke.',
    },
    {
      q: 'Why split costs into two groups?',
      a: 'Cost-of-goods and operating costs produce gross and operating profit separately, the breakdown owners get asked for at banks and reviews.',
    },
    {
      q: 'Can I print it?',
      a: 'Yes, the statement prints as a clean document (the browser dialog also offers Save as PDF), with a period label (month, quarter, financial year) keeping the run honest.',
    },
  ],
  'citation-generator': [
    {
      q: 'Which citation styles are supported?',
      a: 'APA 7th, MLA 9th, Chicago 17th (author–date) and IEEE, each implementing its style guide\'s real rules, not a loose approximation.',
    },
    {
      q: 'Does it give the in-text citation too?',
      a: 'Yes, the in-text form shows next to every full reference, with each style\'s own name formatting and et al. thresholds applied.',
    },
    {
      q: 'Which source types can I cite?',
      a: 'Websites, books, journal articles, news pieces and videos, with repeatable authors formatted per style.',
    },
    {
      q: 'Can I build a whole bibliography?',
      a: 'Yes, entries collect into a list that numbers for IEEE and alphabetizes for the rest. Copy one, copy all, or download it as .txt.',
    },
  ],
  'quiz-generator': [
    {
      q: 'What do the questions look like?',
      a: 'Multiple choice, four options each, with distractors drawn from the material\'s own near-misses, not generic filler. You pick the count and the difficulty: easy, medium or hard.',
    },
    {
      q: 'Can I take the quiz here?',
      a: 'Yes, take it inside the page, submit, and see the score with a one-line explanation per question. The CSV answer key loads into any quiz or LMS tool.',
    },
    {
      q: 'Are my notes uploaded?',
      a: 'The notes travel to the AI gateway to generate the quiz and are not stored. No account; the free daily meter is on the page.',
    },
    {
      q: 'What material works best?',
      a: 'Chapters, lecture notes and definition lists, anything factual. A few sentences give the model little to test against.',
    },
  ],
  'study-planner': [
    {
      q: 'How is the plan ordered?',
      a: 'Weak topics come first with the longer blocks (weight × inverse-confidence priority), and every topic gets a second, lighter pass days later: spaced repetition, scheduled instead of aspirational.',
    },
    {
      q: 'What if I miss a day?',
      a: 'Tick sessions off as you finish; the progress bar shows the truth. Regenerate anytime and the plan adapts to what is left.',
    },
    {
      q: 'Where does the plan live?',
      a: 'In this browser, with no account. The checklist, the hours per day you set and the buffer day before the exam all persist locally.',
    },
  ],
  'math-solver': [
    {
      q: 'What kinds of problems does it handle?',
      a: 'Algebra, arithmetic, percentages, ratios and word problems in plain words, typed or pasted, ending in a clear final answer with a quick verification when cheap.',
    },
    {
      q: 'Does it show the working?',
      a: 'Yes, full steps, not just the result. Quick mode skips the steps when you only need the answer.',
    },
    {
      q: 'Can I solve homework from a photo?',
      a: 'Go through OCR Studio first: it turns the image into text on this device, then the solver works on the text. The chain is honest about where each part runs.',
    },
    {
      q: 'Is my problem stored anywhere?',
      a: 'The text travels to the AI gateway for the one solution and is not stored. No account; the daily meter is on the page.',
    },
  ],
  'mind-map': [
    {
      q: 'How fast can I build a map?',
      a: 'Paste an indented outline (indentation is depth), and the whole map builds itself in one paste. Or work node by node: select, add child, rename.',
    },
    {
      q: 'What if I drag everything into spaghetti?',
      a: 'Tidy restores a clean layered layout in one click, branch colors inherit down the tree, and Undo covers the last 24 states.',
    },
    {
      q: 'Does it save my work?',
      a: 'The map auto-saves to this browser between visits: no account, nothing uploaded.',
    },
    {
      q: 'What exports are there?',
      a: 'SVG for crisp scaling and editing, and a 2x-resolution PNG for slides and documents.',
    },
  ],
  'flowchart-maker': [
    {
      q: 'Which shapes are there?',
      a: 'The ones that mean things in real flowcharts: rounded pills for start/end, rectangles for processes, diamonds for decisions, with labeled arrows between.',
    },
    {
      q: 'How do I connect two shapes?',
      a: 'Switch to Connect mode, click the first node, then the second: the arrow appears with an editable label for the yes/no branches.',
    },
    {
      q: 'Does it auto-save?',
      a: 'Yes, the diagram persists in this browser between visits. Undo covers the last 24 moves, and Tidy restores a layered layout after a free-form dragging session.',
    },
    {
      q: 'What can I export?',
      a: 'SVG for editing or crisp print, and a 2x PNG for slides and docs.',
    },
  ],
  'api-tester': [
    {
      q: 'Do my API requests go through ShareOnWeb servers?',
      a: 'No, requests fire from your browser straight to the API you name. Anything reachable from your machine stays reachable here.',
    },
    {
      q: 'Why does a request fail here but work in Postman?',
      a: 'Browsers enforce CORS: the API must answer with permissive headers. The tool names the real blocker instead of hiding it, and browser-forbidden headers are called out honestly.',
    },
    {
      q: 'Can I share the exact request with a teammate?',
      a: 'Yes, copy-as-cURL puts the full request on your clipboard as a curl command they can run in a terminal unchanged.',
    },
  ],
  'sql-playground': [
    {
      q: 'Is this real SQL?',
      a: 'Real SQLite, via sql.js on WebAssembly, the same engine running in your tab. Multi-statement scripts wrap in a transaction: a mid-script failure rolls back and names the exact line.',
    },
    {
      q: 'Can I practice on sample data?',
      a: 'One click loads a customers-products-orders dataset with a demo join, so you can practice SELECT, JOIN and GROUP BY before touching your own schema.',
    },
    {
      q: 'Where is my database?',
      a: 'In this tab. Open an existing .sqlite file, export the live database, or download any result as CSV: nothing uploads, nothing to install.',
    },
    {
      q: 'How do I run a query?',
      a: 'Ctrl/Cmd+Enter runs the editor\'s content; results land in a proper grid with sticky headers, row counts and per-result CSV export.',
    },
  ],
  'og-preview': [
    {
      q: 'What does it check on a link?',
      a: 'The real Open Graph tags: og:title, og:description, og:image, og:url, og:type, og:site_name and the twitter pair, each with a present/missing badge and fix-first notes for the gaps.',
    },
    {
      q: 'Which previews do I get?',
      a: 'Three, side by side, rendered from the page\'s actual tags: a Facebook/WhatsApp/LinkedIn-style large card, an X/Twitter summary card and a Slack unfurl.',
    },
    {
      q: 'What if tags are missing?',
      a: 'The previews draw dashed placeholder slots so the gaps are visible, exactly what a shared link would look like empty.',
    },
    {
      q: 'Does it work on any URL?',
      a: 'It fetches the page once through ShareOnWeb\u2019s guarded meta reader: a browser cannot read another origin\u2019s page directly, so this one step runs on the server, meta tags only, stored nowhere. Redirects are followed up to a limit; private or non-responding hosts come back with an honest error.',
    },
  ],
  'duplicate-file-finder': [
    {
      q: 'How are duplicates detected?',
      a: 'By content: files group by exact size first, then SHA-256 hash locally through the Web Crypto API. Identical hashes mean identical bytes: a rename fools nothing.',
    },
    {
      q: 'Do my files get uploaded?',
      a: 'No, hashing happens in this tab. Files over 256 MB use an honest fast-hash (first and last 16 MB plus length), badged as such.',
    },
    {
      q: 'Why can\'t I drag a whole folder in?',
      a: 'Browsers cannot enumerate dragged folders, so use the folder picker: it grants exactly the folder you chose, nothing more.',
    },
    {
      q: 'How do I know what I can free?',
      a: 'Groups sort by wasted bytes with a recoverable-space summary on top, and every group exports to CSV with paths, sizes and hashes. A 5,000-file cap keeps the tab responsive.',
    },
  ],
  'webhook-inspector': [
    {
      q: 'What is the webhook URL?',
      a: 'One URL per session, shown on the page as soon as the room opens: the relay host plus /api/hook/ and your six-character code. It accepts any HTTP method and any content type for as long as the room lives.',
    },
    {
      q: 'Are the webhook payloads stored anywhere?',
      a: 'No. The relay holds events in the room\'s memory (up to 400, bodies capped at 32 KB) and writes nothing to disk. When the session ends or expires, the inbox is gone.',
    },
    {
      q: 'Which services can I point at it?',
      a: 'Anything that can send an HTTP request: Stripe and GitHub test deliveries, Shopify, a cron job, another app. Test deliveries from services\' dashboards land as fast as the inbox updates live.',
    },
    {
      q: 'How big can a payload be?',
      a: '32 KB. Larger bodies are refused with an honest error. Events also carry a truncated flag when the kept view was capped, so you always know if something was cut.',
    },
    {
      q: 'Can I resend a request I received?',
      a: 'Yes, Replay fires the same request from your browser at the URL, and Copy as cURL hands you the exact command for a terminal.',
    },
  ],
  'html-css-playground': [
    {
      q: 'Is the preview safe to run random code in?',
      a: 'The preview iframe is sandboxed with allow-scripts only: no same-origin access either way. The page you run cannot read ShareOnWeb\'s data or cookies, and ShareOnWeb cannot reach into it.',
    },
    {
      q: 'Where do console.log and errors go?',
      a: 'A small bootstrap inside the preview forwards console.log/warn/error and uncaught errors to the parent through postMessage: the Console panel shows them live, with Clear when it gets noisy.',
    },
    {
      q: 'How do I save my work?',
      a: 'Download as one .html file (styles and script inlined), or copy the panes out. There is no account and nothing is stored: closing the tab clears the playground.',
    },
    {
      q: 'Does it run on a phone?',
      a: 'Yes, the three panes stack vertically on small screens, and the preview sits below them. The Run button forces a re-render when live preview is off.',
    },
  ],
  'color-palette-extractor': [
    {
      q: 'How is the palette computed?',
      a: 'A median-cut quantizer walks the image\'s real pixels: the color space splits repeatedly on its widest channel until the requested count, then each bucket reports its mean color and its share of the frame, sorted by dominance.',
    },
    {
      q: 'Is my image uploaded?',
      a: 'No, the image decodes and its pixels are read on a canvas inside this tab. Very large images are downsampled to a working size first so analysis stays instant.',
    },
    {
      q: 'What exports are there?',
      a: 'CSS variables (one per color, with its share commented), a JSON array with hex/rgb/hsl, or copy all hex values at once. Every value on a swatch is click-to-copy.',
    },
    {
      q: 'What is the text color on each swatch?',
      a: 'The WCAG relative-luminance math picks the readable text color per swatch (dark text on light colors, white on dark ones), so the values stay legible when you screenshot the palette.',
    },
  ],
  'password-strength': [
    {
      q: 'How is strength measured?',
      a: 'Character-pool entropy is the floor (length × pool size), then the penalties that kill real passwords stack on top: common-password dictionary, keyboard walks, repeats, sequences, years, single character classes.',
    },
    {
      q: 'Does my password leave this device?',
      a: 'Never. All analysis runs in this tab as you type: no network calls, nothing stored between visits. Paste from your password manager and the network log stays empty.',
    },
    {
      q: 'What are the two attacker speeds?',
      a: 'A throttled web login (100 guesses/second, what a site that slows you down allows) and an offline rig (100 billion/second, a stolen hash and serious GPUs). The same password is a year against one and centuries against the other.',
    },
    {
      q: 'Why does qwerty123 score so badly?',
      a: 'It is on the common-password list AND a keyboard walk AND short. Each penalty is reported with what it costs, ranked by damage. Fix the first item on the list and the score moves.',
    },
  ],

  // ------------------------------------------- latest batch (131–134) — hand-tuned
  'screen-light': [
    {
      q: 'What is a screen light for?',
      a: 'Soft light from a screen you already own: white as a fill light for video calls, makeup and reading in the dark, warm amber as a night lamp, black for OLED checks, and red / green / blue sweeps for dead pixels and backlight uniformity.',
    },
    {
      q: 'Is the strobe safe?',
      a: 'It flashes your chosen color against black at 1–10 flashes per second, and the control says outright that it is a flashing light to skip around photosensitive people. Skip it if that is you or anyone nearby.',
    },
    {
      q: 'Does the dimmer change my system brightness?',
      a: 'No, it darkens the color this page draws, not the device’s brightness setting. Nothing outside the tab is touched.',
    },
    {
      q: 'Does it work offline?',
      a: 'Yes, the light is this tab rendering a color. Nothing is downloaded and nothing is sent, so the page keeps working with no connection at all.',
    },
  ],
  'prank-screens': [
    {
      q: 'How do I exit the prank?',
      a: 'Press Esc three times within about a second and a half, or triple-tap the percentage number (update screen) or the prompt line (typer) on a touch screen. The escape is printed on the setup page only.',
    },
    {
      q: 'Is it safe to run on someone’s computer?',
      a: 'Yes, it is just a fullscreen web page. Nothing installs, nothing is sent, and the exit always works, even when the browser refuses full screen and an honest fallback overlay is used instead.',
    },
    {
      q: 'Does it do anything to my computer?',
      a: 'No. It draws a fake screen in this tab and turns keystrokes into typed code for the typer: no files, no settings, no history. Closing the tab ends the prank completely.',
    },
  ],
  'mini-arcade': [
    {
      q: 'What are the controls?',
      a: 'Snake: arrow keys, WASD, swipes or the on-screen d-pad, at slow, normal or fast. Flappy: tap, click or the space bar to flap.',
    },
    {
      q: 'Is there a leaderboard?',
      a: 'No, there is no server to hold one. Each game keeps your best score in this browser’s localStorage, compared against nobody.',
    },
    {
      q: 'Do my scores sync between devices?',
      a: 'No, best scores are kept on this device, in this browser only. Clearing the site’s storage resets them, and there is no account to attach them to.',
    },
  ],
  'card-validator': [
    {
      q: 'Does it check whether a card has money?',
      a: 'No. It validates the number’s format: the Luhn checksum, the issuer prefix, the expiry and the CVC shape. Whether a card is live and funded is something only the issuing bank can answer.',
    },
    {
      q: 'Is my card number stored or sent anywhere?',
      a: 'No. The checks are pure math in this tab: the number never leaves the page, nothing is saved, and there is no network call to log it.',
    },
    {
      q: 'What is the test-card generator for?',
      a: 'Sandbox numbers completed from the industry’s public QA prefixes, so test forms get valid-shaped data. They pass Luhn but cannot be charged. They are labeled never-real because they are never real cards.',
    },
  ],

  // ---- Q2 batch FAQs (the video and data and image tools; the graph had gone dark) ----
  'video-to-audio': [
    {
      q: 'Does extracting the audio change the video’s quality?',
      a: 'There is no video quality involved: the picture is discarded, and the track is demuxed and re-encoded to your chosen audio format. Duration stays exactly the same.',
    },
    {
      q: 'Which formats and bitrates can I get?',
      a: 'MP3 at 320, 192 or 128 kbps, AAC M4A at 192 or 128, or uncompressed 16-bit WAV. MP4, WebM, MOV and MKV inputs all decode, and the exported audio plays in the tab before you download.',
    },
    {
      q: 'Is my video uploaded?',
      a: 'No, ffmpeg.wasm decodes and re-encodes the audio on your CPU in this tab, and the file never leaves the device. The 300 MB input cap is stated with its reason: the job holds the file in memory several times over.',
    },
  ],
  'video-mute': [
    {
      q: 'Does muting re-encode the video?',
      a: 'No, it is a remux. The video stream is copied bit-for-bit into a fresh container and only the audio track is left out, so quality is unchanged and a large file finishes in seconds, not minutes.',
    },
    {
      q: 'Which containers are kept?',
      a: 'MP4, MOV, MKV and WebM come out in their own container, and an optional toggle strips subtitle and data tracks too. The muted result plays in the tab before you download.',
    },
    {
      q: 'Does anything upload?',
      a: 'No, the remux runs on your CPU in this tab via ffmpeg.wasm, with a progress bar and an honest failure line when a container cannot carry the copy.',
    },
  ],
  'video-speed': [
    {
      q: 'Does the audio keep its pitch?',
      a: 'No, and the page says so plainly: this is a plain resample, so pitch rises when you speed up and falls when you slow down. One toggle mutes the audio instead.',
    },
    {
      q: 'What speeds are available?',
      a: 'Presets at 0.5x, 1x, 1.5x, 2x and 4x, plus a custom slider from 0.25x to 4x in 0.05 steps, with a live duration estimate for the clip at the chosen speed.',
    },
    {
      q: 'Where does the encoding run?',
      a: 'On your CPU in this tab via ffmpeg.wasm: nothing uploads, the re-timed result plays in the tab before download, and the 300 MB input cap is stated with its memory reason.',
    },
  ],
  'video-rotate': [
    {
      q: 'Why does rotating have to re-encode?',
      a: 'Rotation rewrites the frame geometry, so the pixels have to be re-encoded, and the tool is upfront about that instead of pretending otherwise. The audio track, meanwhile, is stream-copied untouched.',
    },
    {
      q: 'What rotations are available?',
      a: '90 degrees clockwise or counter-clockwise, 180, and horizontal or vertical flips. Quarter turns transpose the width and height, and the output dimensions are shown before you commit.',
    },
    {
      q: 'Can I see the result before the encode?',
      a: 'Yes, a proof frame rendered from your own file goes through the same canvas transform as the export, and you can scrub the input to pick the moment it shows.',
    },
  ],
  'video-crop': [
    {
      q: 'Why are crop sizes forced to even numbers?',
      a: 'Video encoders need even dimensions, so width, height and position are clamped to the source and snapped even. Ratio presets (Source, 16:9, 1:1, 9:16, 4:5) recompute a centered crop for you.',
    },
    {
      q: 'Can I preview exactly what stays?',
      a: 'Yes, the proof frame dims everything outside the crop rectangle, rendered from your own file, and you can scrub to pick the moment it shows before the encode runs.',
    },
    {
      q: 'Is the audio affected?',
      a: 'No. The picture re-encodes at x264 CRF 20 and the audio track is stream-copied untouched, all on your CPU in this tab, with nothing uploading.',
    },
  ],
  'video-resize': [
    {
      q: 'What target sizes are offered?',
      a: 'Widths of 1920, 1280, 854, 640 and 480 pixels with the aspect kept and the height snapped even, plus an optional retime to 30 or 24 fps in the same pass.',
    },
    {
      q: 'Will upscaling make my video sharper?',
      a: 'No, and the page warns you when the target beats the source width: upscaling adds pixels, not detail. Downscaling for the web is the honest use.',
    },
    {
      q: 'Does the audio survive the resize?',
      a: 'Yes, it is stream-copied untouched while the picture re-encodes at x264 CRF 20, and a proof frame drawn at the target size shows the framing before the encode runs.',
    },
  ],
  'video-fps': [
    {
      q: 'Does converting to 60 fps make my video smoother?',
      a: 'Not by itself. Raising the frame rate duplicates existing frames, and the page says so up front: no detail can be invented that was never captured. Lowering the rate is the useful direction; it genuinely shrinks the file.',
    },
    {
      q: 'What frame rates can I target?',
      a: '60, 30, 24 or 15 fps, re-encoded at x264 CRF 20 with the audio track stream-copied untouched.',
    },
    {
      q: 'Where does the retime run?',
      a: 'On this device: ffmpeg.wasm retimes the clip on your CPU in this tab, nothing uploads, and the result plays in the tab before download.',
    },
  ],
  'video-join': [
    {
      q: 'Why does Fast mode refuse some clips?',
      a: 'Stream copy through the concat demuxer only works when every clip already shares codec and resolution. When ffmpeg refuses, the page names the mismatch instead of shipping a broken file. Re-encode mode then letterboxes every clip into the first clip’s frame size, slower but it always works.',
    },
    {
      q: 'How many clips can I join?',
      a: 'Two to six, in the order you list them, with a per-clip first-frame thumbnail so the order is visible before you run. Total input is capped at 300 MB, stated plainly with the memory reason.',
    },
    {
      q: 'Is anything uploaded?',
      a: 'No, concatenation and any re-encode run on your CPU in this tab via ffmpeg.wasm, and the combined video plays there before you download.',
    },
  ],
  'video-reverse': [
    {
      q: 'Why does a long clip warn past 60 seconds?',
      a: 'Reversing buffers every decoded frame in memory, so the page warns honestly when the clip passes a minute rather than letting the tab die quietly.',
    },
    {
      q: 'What happens to the audio?',
      a: 'It either runs backwards with the picture (optional, as AAC 128 kbps) or is dropped: reversed speech usually sounds odd, and the choice is yours. The picture re-encodes at x264 CRF 20 and the reversed result plays in the tab before download.',
    },
    {
      q: 'Can I stop a run?',
      a: 'Yes, Cancel terminates the job immediately, and the engine reloads on the next run, which takes a second or two.',
    },
  ],
  'video-loop': [
    {
      q: 'What is the difference between Repeat and Boomerang?',
      a: 'Repeat plays the whole file 2 to 5 times end to end through stream copy: instant, quality untouched, audio included. Boomerang concatenates the clip with a reversed copy of itself for the forward-then-back effect, which is a real re-encode.',
    },
    {
      q: 'Why does Boomerang export video only?',
      a: 'Reversed audio sounds odd in most cases, so boomerang drops it and the page says so honestly. Repeat keeps the audio untouched.',
    },
    {
      q: 'Will I know how long the result is?',
      a: 'Yes, a duration estimate for the repeated clip is shown before you run, and the looped video plays in the tab before download.',
    },
  ],
  'video-subtitles': [
    {
      q: 'What is the difference between Attach and Burn in?',
      a: 'Attach packs the .srt as a soft mov_text track inside an MP4 with video and audio stream-copied untouched: the track stays selectable in players that support soft subs. Burn renders the text into every frame with a re-encode, so it is visible in any player.',
    },
    {
      q: 'Why does Attach need an MP4 source?',
      a: 'The soft mov_text track rides in an MP4 container. Hand it an MKV or WebM and the page says so and points at Burn in. If this engine cannot render burned text, the honest failure message points back at Attach.',
    },
    {
      q: 'Can I check the .srt before running?',
      a: 'Yes, the file is parsed in the tab and the first cues show before anything encodes, and a 3-letter language tag (defaulting to eng) labels the track.',
    },
  ],
  'frames-to-video': [
    {
      q: 'How many images can become one video?',
      a: 'Two to fifty. Each is decoded with EXIF orientation honored, letterboxed onto a black canvas sized to the largest image’s even-rounded dimensions, and encoded into one MP4. Nothing is stretched and nothing uploads.',
    },
    {
      q: 'How fast does the slideshow go?',
      a: 'You choose half a second to two seconds per frame, and the total runtime is shown before you encode.',
    },
    {
      q: 'Will the video look like the preview?',
      a: 'Yes, a proof strip shows the exact composited frames before the encode runs, because the sheet you see is the frame you get. Cancel stops the job mid-run; the engine reloads on the next run.',
    },
  ],
  'video-metadata': [
    {
      q: 'What metadata gets removed?',
      a: 'Global tags (title, author, creation date, comments, encoder lines) and chapter lists, while every video and audio stream is copied bit-for-bit. Playback is identical and the size is near-identical.',
    },
    {
      q: 'Does it re-encode?',
      a: 'No, it is a remux, so it takes seconds not minutes and quality is bit-identical. MP4, WebM, MOV and MKV keep their container, and the before/after byte sizes are printed on the result card.',
    },
    {
      q: 'How do I verify what was removed?',
      a: 'The result card prints before and after sizes, and the streams are copied untouched, so the difference is exactly the metadata. Drop the cleaned file back in and the probe shows what remains.',
    },
  ],
  'video-watermark': [
    {
      q: 'What can the stamp be?',
      a: 'Text or a logo image. Text sizes as a share of the video’s height, a logo keeps its own aspect ratio, and both sit on a nine-position grid with opacity and margin controls, remembered between visits, while the logo file never is.',
    },
    {
      q: 'Can I see the stamp before encoding?',
      a: 'Yes, the stamp is composited onto a real frame grabbed from your file and shown as a proof before the encode runs, so position and opacity are decided on your own footage.',
    },
    {
      q: 'Is the watermark removable later?',
      a: 'No, and the page is honest about that: the stamp becomes part of the picture once encoded. The audio track is copied untouched.',
    },
  ],
  'gif-loop': [
    {
      q: 'Does changing the loop count re-encode the GIF?',
      a: 'No, it is a lossless byte patch. The tool rewrites the Netscape loop block in place (inserting one after the color table when the file has none) and every other byte stays identical.',
    },
    {
      q: 'What loop settings can I set?',
      a: 'Forever, a fixed count from 1 to 100, or effectively once. The current state is read and reported honestly first: forever, N times, or no loop block at all.',
    },
    {
      q: 'Does it need ffmpeg or an upload?',
      a: 'Neither. It is a synchronous byte patch in this tab, with no engine loads and nothing uploading, and the preview plays before you download.',
    },
  ],
  'xml-format': [
    {
      q: 'How are XML attributes handled in the JSON output?',
      a: 'They come back as @_name keys and comments as #comment, the fast-xml-parser conventions stated on the page, so a round trip keeps attributes, text nodes and comments distinguishable.',
    },
    {
      q: 'What happens to JSON with no single root element?',
      a: 'JSON to XML wraps awkward roots (arrays, bare values, multi-key objects) in a <root> element and says so in the output rather than doing it silently.',
    },
    {
      q: 'How big a document can it take?',
      a: 'Inputs over 2 MB are refused inline: this tab parses, it does not stream. Element counting also stops at depth 10 and labels itself when it stops there.',
    },
  ],
  'yaml-format': [
    {
      q: 'Does re-formatting preserve my comments?',
      a: 'No, Format is a parse-then-emit cycle and the yaml library does not round-trip comments, so they are dropped on re-emit. The output hint says so rather than letting you discover it in a diff.',
    },
    {
      q: 'What do the errors look like?',
      a: 'They carry the exact line and column from the yaml library and are shown unchanged: a broken indent is pinned to its line, not described vaguely.',
    },
    {
      q: 'What are the modes?',
      a: 'YAML to JSON, JSON to YAML, and Format, which re-emits the document with your indent (2 or 4 spaces) and wraps long lines at 100 columns. Inputs over 2 MB are refused inline.',
    },
  ],
  'toml-format': [
    {
      q: 'Why did my nulls disappear?',
      a: 'TOML has no null, so JSON nulls are removed before conversion and the count is shown, including a note that a null dropped from an array shifts every element after it. Honest accounting beats silent mangling.',
    },
    {
      q: 'Can I convert a JSON array at the top level?',
      a: 'No, the JSON root must be an object; arrays and bare values are refused with an explanation instead of producing a broken TOML document.',
    },
    {
      q: 'Are errors locatable?',
      a: 'Yes, parse errors carry line and column from the smol-toml parser and are shown unchanged. Inputs over 2 MB are refused inline.',
    },
  ],
  'json-to-csv': [
    {
      q: 'How are nested objects and arrays handled?',
      a: 'Nested objects flatten to dot paths, arrays join into one cell, and the column order follows the first-seen keys across all rows: nothing is dropped to make the grid rectangular.',
    },
    {
      q: 'What if a row is not an object?',
      a: 'It is refused with the offending row indexes listed, not quietly stringified: messy input surfaces its problems instead of producing wrong cells.',
    },
    {
      q: 'Can I trust the preview?',
      a: 'Yes, the first-ten-rows table is built from the same cells the CSV text uses, and RFC 4180 quoting (doubled quotes, quoted newlines, or quote-everything) applies to the download. Inputs over 2 MB are refused inline.',
    },
  ],
  'csv-to-json': [
    {
      q: 'What happens with malformed quoting?',
      a: 'It is an error naming the exact line and column, not a silent guess: a file with a broken quote surfaces its problem instead of quietly corrupting every row after it.',
    },
    {
      q: 'How are types handled?',
      a: 'The type-inference toggle turns numbers, booleans and empty cells into real types; off, every cell stays a string, which is safer when leading zeros matter. Without a header row, keys become r1, r2, r3…',
    },
    {
      q: 'Does it detect the delimiter?',
      a: 'Yes, and the detection is stated rather than applied silently, and comma, semicolon or tab can be pinned by hand. Output is a JSON array or NDJSON, one object per line.',
    },
  ],
  'delimiter-swap': [
    {
      q: 'Will it guess my delimiter?',
      a: 'It detects the source delimiter from the text and states it, along with row and column counts, before you pick a target. Detection is shown honestly, never applied silently.',
    },
    {
      q: 'When do fields get quoted?',
      a: 'Only when a field actually contains the target delimiter, a quote or a newline: RFC 4180 re-quoting, not quote-everything noise. Quoted fields, escaped quotes and embedded newlines parse correctly on the way in.',
    },
    {
      q: 'What does the download come out as?',
      a: 'The right extension for the target: .csv, .tsv or .txt. Inputs over 2 MB are refused inline: this tab parses, it does not stream.',
    },
  ],
  'json-schema': [
    {
      q: 'Is the generated schema ready to ship?',
      a: 'It is labeled “inferred, review before use” for a reason: one sample can only guess. You get draft-07 types, null unions when a field flips, required lists built from every sampled array element, and format guesses for dates, emails, URIs and UUIDs, each honestly labeled.',
    },
    {
      q: 'Which validation keywords are supported?',
      a: 'The common draft-07 keywords, not the full spec. Anything outside that list is reported as “not checked” rather than silently ignored, and every error carries its JSON path and the keyword that failed.',
    },
    {
      q: 'Why did inference stop early?',
      a: 'The walk caps at depth 8 and says so out loud when it stops there; inputs are capped at 2 MB so the walk cannot stall the tab.',
    },
  ],
  'json-diff': [
    {
      q: 'Can I get a patch instead of a list?',
      a: 'Yes, the JSON Patch view emits RFC 6902 add, remove and replace operations with properly escaped JSON Pointers, alongside the readable color-coded list with truncated before and after values.',
    },
    {
      q: 'What about arrays?',
      a: 'They are compared by index path (a.b[0].c), so the diff is exact, but index shifts can make a generated patch apply differently than intended, and the tool says so rather than pretending patches are reorder-safe.',
    },
    {
      q: 'How big can the documents be?',
      a: 'Either over 2 MB is refused with an inline notice. Empty objects and arrays are compared too, not skipped, and identical documents are stated plainly instead of faking a near-diff.',
    },
  ],
  'sql-format': [
    {
      q: 'Will formatting change what my query does?',
      a: 'No, formatting is whitespace and casing only, and the tool never rewrites the query’s meaning. Pick 2 spaces, 4 spaces or tabs, and whether keywords go UPPERCASE or stay as written.',
    },
    {
      q: 'Which dialects are supported?',
      a: 'Standard SQL, PostgreSQL, MySQL, SQLite, MariaDB and BigQuery, the sql-formatter library’s dialects, with its own parse errors shown unchanged, position info included.',
    },
    {
      q: 'How big a script can it take?',
      a: 'Inputs over 2 MB are refused. Split large scripts and format them in pieces. Output re-renders live about a quarter-second after you stop typing, and downloads as .sql.',
    },
  ],
  'capture-groups': [
    {
      q: 'What does one row show?',
      a: 'Index, position, the full match, every numbered group and every named group, so you can check at a glance what your regex actually captures on real text, then export the table as JSON or CSV.',
    },
    {
      q: 'Which flags work?',
      a: 'The i, m and s flags are checkboxes, g is always on and labeled as such, and x (free-spacing) is emulated locally because JavaScript has no x flag, labeled as an emulation, not PCRE-exact.',
    },
    {
      q: 'Why did matching stop at 5,000 matches?',
      a: 'That is the stated cap that keeps the main thread responsive; test text over 200 KB is refused too. The fix is the honest one: refine the pattern rather than paging through ten thousand rows.',
    },
  ],
  'markdown-table': [
    {
      q: 'How is the direction detected?',
      a: 'It is auto-detected and stated: rows that start and end with a pipe plus a --- separator row mark a markdown table; CSV or JSON input generates one. What cannot be detected is said plainly rather than guessed.',
    },
    {
      q: 'What happens to pipes and newlines inside cells?',
      a: 'In markdown output they are escaped (pipes as \\| and newlines folded to <br>), so the generated table does not break itself. Per-column alignment colons, trim-cells and header toggles are yours to set.',
    },
    {
      q: 'Which exports are available?',
      a: 'A markdown table exports as CSV, TSV, JSON or an HTML table, and the rendered preview is built from the same parsed rows the exports use. Inputs are capped at 2 MB.',
    },
  ],
  'relational-data': [
    {
      q: 'Is the data really deterministic?',
      a: 'Yes, your seed text is hashed (FNV-1a) into a mulberry32 PRNG, so the same seed always yields the exact same customers, orders and line items. Re-run it tomorrow and the rows match.',
    },
    {
      q: 'Are the foreign keys real?',
      a: 'Yes, every child row points at a parent generated in the same run, and order totals match their line items, so the dataset loads with constraints intact. Emails are derived names at example.com: plausible shape, never a real address.',
    },
    {
      q: 'What exports are there?',
      a: 'One relational JSON object, SQL with CREATE TABLEs and escaped INSERTs, or one CSV per table in a ZIP. Root rows go 5–200 and children per parent 1–5; totals beyond 20,000 rows are refused with a note to dial it down.',
    },
  ],
  duotone: [
    {
      q: 'How does the two-color map work?',
      a: 'Every pixel is rewritten from its luminance (dark areas take the shadow color, bright areas the highlight color), and a strength slider blends the effect back toward the original. Noir, Sepia, Cyan and Forest presets set both colors in one click.',
    },
    {
      q: 'Is my photo uploaded?',
      a: 'No, the whole map runs on the browser Canvas in this tab, with a live before/after proof re-rendering on every change. The download is the exact PNG, JPEG or WebP the proof showed.',
    },
    {
      q: 'What happens with a huge photo?',
      a: 'Images over 100 MP are refused and anything over 25 MP is downscaled first so the tab stays responsive, and the page tells you which happened rather than shrinking silently.',
    },
  ],
  posterize: [
    {
      q: 'What does the levels slider do?',
      a: 'It snaps each red, green and blue channel to 2–16 evenly spaced values, collapsing smooth gradients into flat tonal bands. Two levels per channel is harsh black-and-white; sixteen is nearly continuous.',
    },
    {
      q: 'Does it destroy transparency?',
      a: 'No, alpha is never touched, so cutouts keep their transparency. The live proof re-renders on every slider move, and the download matches it exactly.',
    },
    {
      q: 'Where does the processing run?',
      a: 'On this device: plain per-pixel math on the browser Canvas in this tab, with PNG, JPEG or WebP export and a quality slider. Photos over 100 MP are refused and anything over 25 MP is downscaled first, stated on the page.',
    },
  ],
  vignette: [
    {
      q: 'What do the three sliders control?',
      a: 'Inner radius is where pixels stay untouched, softness is the span where the falloff eases in and out, and strength caps the effect at the farthest corner. The falloff is a smooth curve, so there are no hard rings.',
    },
    {
      q: 'Can the vignette be a color other than black?',
      a: 'Yes, black darkens the edges, and any other color tints them; warm browns give the faded-print look. The live before/after proof re-renders on every change, and the PNG, JPEG or WebP export matches it.',
    },
    {
      q: 'Does it upload my photo?',
      a: 'No, the falloff is computed per pixel on the browser Canvas in this tab. Images over 100 MP are refused and anything over 25 MP is downscaled first, and the page says which.',
    },
  ],
  'film-grain': [
    {
      q: 'What does the seed do?',
      a: 'A seeded PRNG (mulberry32) drives the speckle pattern, so the same seed re-renders the exact same grain: a saved look stays reproducible instead of reshuffling on every export.',
    },
    {
      q: 'Mono or color grain?',
      a: 'Monochrome drives all three channels with one noise value for the classic emulsion feel; color noise gives each channel its own. Block size of 1–3 px sets how coarse the grain reads, with the intensity slider on top.',
    },
    {
      q: 'Is the download the same as the proof?',
      a: 'Yes, the pass runs on the browser Canvas in this tab and the export goes through the same encode path: PNG, JPEG or WebP with a quality slider. Nothing uploads.',
    },
  ],
  'auto-crop': [
    {
      q: 'How does border detection work?',
      a: 'It samples the four corners and walks rows and columns inward while every pixel stays within tolerance of that reference color: the tolerance slider runs 0–60, and an optional color match lets you pick the border color yourself.',
    },
    {
      q: 'Can I fix the rectangle by hand?',
      a: 'Yes, the X/Y/W/H fields are always editable, and editing one honestly switches the tool to manual until Re-detect is pressed. When no uniform border matches, it says so plainly instead of faking a crop.',
    },
    {
      q: 'Is the result previewed?',
      a: 'Yes, a live cropped-versus-original proof renders before download, and the scan runs on the browser Canvas in this tab with nothing uploaded.',
    },
  ],
  'blur-region': [
    {
      q: 'What can I do to a region?',
      a: 'Blur it (4–24 px), pixelate it (collapsed to 1/12 size and re-scaled), or black it out entirely: each dragged rectangle gets its own effect, and rows are switchable or removable before the export.',
    },
    {
      q: 'Which mode actually redacts?',
      a: 'Solid black removes the pixels outright; blur and pixelate obscure rather than erase: the pixelate blocks are 1/12 of the image size re-scaled up, so fine text survives as smudge, not as letters. The export applies exactly the listed regions and nothing more.',
    },
    {
      q: 'Does it work in every browser?',
      a: 'Yes, with an honest fallback: where canvas filters are unsupported, blur falls back to a box blur and the page notes it. Everything runs on the browser Canvas in this tab; nothing uploads.',
    },
  ],
  'image-blend': [
    {
      q: 'Which blend modes are there?',
      a: 'Multiply, screen, overlay, difference, lighten and darken: six classic per-channel modes, each with one honest line explaining what it does, plus a layer opacity slider from base untouched to full blend.',
    },
    {
      q: 'What happens to the layer’s size?',
      a: 'It is scaled to cover the base frame and cover-cropped, never stretched, and the result always comes out at the base size. The base is capped at 12 MP so the pixel pass stays responsive.',
    },
    {
      q: 'Will the download match what I see?',
      a: 'Yes, the live render runs through the same encode path as the download, so the result card shows exactly what gets saved. Everything is per-pixel math on the Canvas in this tab; no filters, no servers.',
    },
  ],
  'sticker-sheet': [
    {
      q: 'How many images fit on one sheet?',
      a: 'One to twenty, added or removed freely. Every cell is cover-cropped to fill, so nothing is squashed, and the sheet is one printable PNG.',
    },
    {
      q: 'What can I control?',
      a: 'Cell size (128, 256 or 384 px), columns (2–6), gap, margin and background (transparent, white or custom, and PNG keeps transparency), plus rounded corners and small index labels as toggles.',
    },
    {
      q: 'Is the preview the real sheet?',
      a: 'Yes, the live preview composes the exact sheet the export saves, all on the browser Canvas in this tab. Images over 100 MP are refused and anything over 12 MP is downscaled first, which cells never exceed anyway.',
    },
  ],
  'alt-text': [
    {
      q: 'Where does my image go?',
      a: 'Only where you approve: drop the image, tick the required consent box, and the picture bytes go to the AI gateway for that one run: nothing is stored, not the image, not the text. Consent is asked every visit and never remembered.',
    },
    {
      q: 'What does it return?',
      a: 'Three concise alt-text candidates, each 125 characters or fewer and never “Image of”, plus a 2–4 sentence longer description for figures and captions, all copy-ready for a screen reader to speak.',
    },
    {
      q: 'Is there a usage limit?',
      a: 'The free daily AI quota applies, and the meter shows what is left with the midnight-UTC reset stated plainly; a Via line names the model that answered. Images over 8 MB are refused before the run, so compress first.',
    },
    {
      q: 'Is the preview sent anywhere?',
      a: 'No, the image is previewed and read on this device, and nothing is sent until you tick the consent box and press the button. Only the Concise/Detailed mode is remembered in this browser.',
    },
  ],
  'document-scanner': [
    {
      q: 'Where do the scanned pages go?',
      a: 'Nowhere. The camera feed, every page and the finished PDF stay in this tab, and pdf-lib assembles the multi-page PDF locally at each page’s own size.',
    },
    {
      q: 'How does corner detection behave?',
      a: 'A lightweight on-device scan proposes the page corners with a confidence score and says honestly when it is not confident: the corners stay draggable either way, and misses are disclosed, never faked.',
    },
    {
      q: 'Does the camera stay on?',
      a: 'No, the camera releases the moment a frame is grabbed, and a permission refusal is reported with the photo-file fallback offered inline. Contrast comes from a 0–100 auto-levels slider you dial per page.',
    },
  ],
  'business-card': [
    {
      q: 'Does the card photo upload anywhere?',
      a: 'No, OCR runs on this device with tesseract.js. The language model (~10–15 MB) downloads once, is disclosed before the first run, then caches; the card itself never leaves the tab.',
    },
    {
      q: 'How accurate is the field parsing?',
      a: 'It is honest regex heuristics, not understanding: email, phone, website, a name guess and an organization guess, with everything else landing in an address/notes bucket. Card layouts vary, the tool says so, and every field lands editable next to the raw OCR text so you can check each one.',
    },
    {
      q: 'What is the output?',
      a: 'The same RFC 2426-escaped vCard 3.0 the vCard tool writes: download the .vcf or copy the text. Seven OCR languages are supported and the choice is remembered for next time.',
    },
  ],
  'whiteboard-capture': [
    {
      q: 'Why does my gray board photo come out white?',
      a: 'Flat-field white balance: the board’s own brightness map becomes the white point, so shading and glare cannot hold the board gray. A light auto-levels pass then pins the ink black.',
    },
    {
      q: 'What is the ink boost for?',
      a: 'Faint markers. It is an optional contrast curve, off by default: raise it only if the proof shows washed-out ink, and the before/after proof shows the exact image the PNG download saves.',
    },
    {
      q: 'Does it upload the photo?',
      a: 'No, the pipeline is plain canvas math in this tab. Glare and shadows stay in the photo if the stretch cannot lift them, so frame the board squarely and avoid reflections for the cleanest result.',
    },
  ],

  // ---- Q5 batch FAQs (the sound and the words) ----
  'ringtone-trimmer': [
    {
      q: 'Is the cut exactly what I selected?',
      a: 'Yes, the real decoded waveform is drawn in the tab, you drag the region (or tap a 15, 20, 30 or 40-second preset), and ffmpeg.wasm cuts exactly what is highlighted, on your CPU. The result plays in the tab before download.',
    },
    {
      q: 'Which formats does it export?',
      a: 'M4A (AAC 256 kbps) for phone ringtone slots, MP3 (320 kbps) or WAV (PCM 16-bit). Optional fade-in and fade-out at 0.5, 1 or 2 seconds soften both edges.',
    },
    {
      q: 'Is my song uploaded?',
      a: 'No, the audio never leaves the tab. The 300 MB input cap is stated with its reason (the job holds the file in memory several times over), and only your format, length and fade choices are remembered, never the files.',
    },
  ],
  'audio-normalizer': [
    {
      q: 'What do the three targets mean?',
      a: '−16 LUFS for podcast delivery, −14 for streaming platforms, −23 for broadcast, chosen in plain language and applied with ffmpeg’s loudnorm filter under a −1.5 dBTP true-peak ceiling.',
    },
    {
      q: 'How do I know it actually normalized?',
      a: 'The proof is measured, not claimed: the source is decoded and measured before the run (RMS and peak in dBFS), the export is measured the same way after, and a before/after table shows exactly what moved, with an honest note that dBFS is not LUFS.',
    },
    {
      q: 'Can I stop a long run?',
      a: 'Yes, Cancel terminates the job and the engine reloads on the next run. Files never leave the tab, the 300 MB cap is stated, and only the target and format are remembered.',
    },
  ],
  'audio-fade': [
    {
      q: 'Will the fade I see be the fade I get?',
      a: 'Yes, the envelope is drawn over the real decoded waveform on the real timeline before anything encodes: the rise and fall you see is the shape the encoder applies, with linear, logarithmic, exponential or quarter-sine curves.',
    },
    {
      q: 'What if my fade is longer than the clip?',
      a: 'It is trimmed to fit the clip’s real duration, and the result says so rather than silently cutting the curve short.',
    },
    {
      q: 'What are the exports?',
      a: 'WAV or MP3 (320 kbps), playable in the tab before download. It runs on ffmpeg.wasm on your CPU: the 300 MB cap is stated with its reason, and only durations, curve and format are remembered.',
    },
  ],
  'voice-changer': [
    {
      q: 'Does the pitch shift change the length?',
      a: 'No, the shift is tempo-compensated: asetrate retunes the samples and atempo stretches time back, so the exported file keeps the original duration. The math is shown on the page.',
    },
    {
      q: 'Why does the preview sound different from the export?',
      a: 'The in-tab preview is honest about being approximate: it plays the samples at the shifted rate, so pitch and speed both move. The export is the exact tempo-compensated audio as WAV or MP3 (320 kbps).',
    },
    {
      q: 'What are the presets?',
      a: 'Deep at −6 semitones, Monster at −10, Chipmunk at +8 and Squeaky at +12, plus a custom slider from −12 to +12. Nothing auto-plays. The preview starts only when you press Start.',
    },
  ],
  spectrogram: [
    {
      q: 'Is it a real FFT or a fake picture?',
      a: 'Real. A hand-rolled radix-2 FFT with a Hann window runs on this CPU, with frame sizes of 1024, 2048 or 4096 trading frequency detail against time detail. Time runs left to right, 0 Hz at the bottom and the Nyquist limit at the top.',
    },
    {
      q: 'What can I read off it?',
      a: 'Hover the canvas for the exact time, frequency and level under the pointer; three colormaps (perceptual magma, grayscale, teal-to-amber) map −90 to −10 dB with the floor stated rather than hidden. Playback sweeps a playhead across the spectrogram in sync.',
    },
    {
      q: 'What does the export save?',
      a: 'A PNG of the exact canvas you are looking at, one click. Decode, transform, render and export all run in this tab: nothing leaves the browser, and the sample audio is synthesized here so you can try it without a file.',
    },
  ],
  'audio-visualizer': [
    {
      q: 'Why does exporting take as long as the song?',
      a: 'The capture runs in real time: the canvas and audio are recorded together by MediaRecorder, so a three-minute track takes three minutes, with a live elapsed counter and a Stop button that finalizes early. The page says this plainly instead of faking a progress bar.',
    },
    {
      q: 'Which browsers can record?',
      a: 'Ones with MediaRecorder and canvas capture: Chrome, Edge and Firefox do. Without it the page says so honestly rather than pretending to record; the drawing and recording run in this tab and the file never uploads.',
    },
    {
      q: 'What styles and sizes are there?',
      a: 'Frequency bars, a wave line or a mirrored dual ripple, in teal, amber or monochrome on a dark stage, at 720p or 1080p: what you preview is what gets recorded, into a WebM with an honest codec fallback chain.',
    },
  ],
  'voice-notes': [
    {
      q: 'Where does my speech go?',
      a: 'To your browser’s own speech engine (on Chrome that is the browser vendor’s service), never to ShareOnWeb’s servers. The data flow is stated exactly on the page, and the transcript itself autosaves in this browser only.',
    },
    {
      q: 'Which browsers support dictation?',
      a: 'Chrome, Edge and other Chromium browsers have the Web Speech API today; Firefox and Safari do not, and the page says so plainly with typing still working. Eleven languages are offered, with availability depending honestly on your browser.',
    },
    {
      q: 'Can I edit while speaking?',
      a: 'Yes, the transcript is an ordinary textarea: finalized words land as you speak, interim text shows separately below, and you can type corrections mid-session. Copy or download the result as a .txt.',
    },
    {
      q: 'Can I keep the audio too?',
      a: 'Optionally, a toggle records a WebM in this tab, and the decision must be made before you start, never mid-session. The live mic-level meter runs as its own second stream, honestly labeled.',
    },
  ],
  'tts-export': [
    {
      q: 'Where does my text go?',
      a: 'To the AI gateway for the one run you trigger: encrypted, used to speak, nothing stored. The typed text is deliberately not persisted; only voice and speed are remembered in this browser.',
    },
    {
      q: 'How much text fits in one run?',
      a: '4,000 characters, spoken in up to four sentence-boundary chunks of 1,000. A live counter shows the cap and the chunk count before you spend the run.',
    },
    {
      q: 'What comes out?',
      a: 'One downloadable WAV: the chunks come back and are decoded and stitched together in this tab (mono/stereo handled), then play here before download. Speed runs 0.5× to 2×.',
    },
    {
      q: 'Is it free?',
      a: 'The free daily AI quota applies, with the meter showing what is left and the midnight-UTC reset stated. For playback-only reading that sends nothing anywhere, the browser’s own TTS reader is the honest alternative.',
    },
  ],
  readability: [
    {
      q: 'Which scores does it compute?',
      a: 'Six, live as you type: Flesch Reading Ease, Flesch–Kincaid Grade, Gunning Fog, SMOG, Coleman–Liau and the Automated Readability Index, with every formula shown verbatim under a disclosure, and the plain-English Flesch band table beside them.',
    },
    {
      q: 'How accurate are the scores?',
      a: 'Honest about their limits: syllable counts come from a documented vowel-group heuristic, so treat the numbers as approximations, especially on short texts. There is no fake precision: the same text always produces the same numbers.',
    },
    {
      q: 'What is “What to tighten”?',
      a: 'The panel that makes it actionable: the three longest sentences with their word counts, the -ly adverbs and a rough passive-voice count. The draft autosaves to this browser only, and the whole panel copies as a plain-text report.',
    },
  ],
  'overlap-check': [
    {
      q: 'Is this a plagiarism checker?',
      a: 'No, and it says so from the first line: it is a heuristic self-check for reuse, accidental duplication and consistent sourcing, never a verdict. A plagiarism service compares against a corpus; this compares exactly two texts you paste.',
    },
    {
      q: 'What does it measure?',
      a: 'Word-shingle overlap with the window selectable from 1 to 5 words (default 3), Jaccard similarity, containment of A in B and B in A, and a table of the top 12 shared phrases: phrases extend across shared windows, so a repeated sentence shows up whole.',
    },
    {
      q: 'Where do my two texts go?',
      a: 'Nowhere. They stay in tab memory only, not even saved as a draft, and nothing is uploaded. One side over 300,000 characters is refused with a notice to trim.',
    },
  ],
  'accent-remover': [
    {
      q: 'Will it mangle Cyrillic, Greek or CJK text?',
      a: 'No, the diacritic rule is deliberately narrow: marks come off Latin letters only, other scripts pass through untouched, and the tool counts how many characters it left alone. ß, æ and ø are distinct letters, not accents, so they stay too.',
    },
    {
      q: 'What punctuation gets straightened?',
      a: 'Smart quotes and dashes map to straight ASCII over a documented list, the ellipsis becomes three full stops, and repeated whitespace collapses while paragraph breaks survive, each on its own remembered switch.',
    },
    {
      q: 'How do I check what changed?',
      a: 'A changed-character count plus a before→after list of the first 12 distinct replacements make the transform checkable by eye. The draft autosaves to this browser only; nothing is transmitted.',
    },
  ],
  'char-counter': [
    {
      q: 'Which limits does it track?',
      a: 'Ten rows live as you type: X/Twitter post, SMS, Meta title and description, Instagram caption, LinkedIn post, YouTube title and description, Pinterest description and Reddit title, each with used/limit, a gauge bar and characters remaining.',
    },
    {
      q: 'Is the SMS count real?',
      a: 'Yes, real GSM 03.38 work: GSM-7 detection with the extension table costing two units per character, a switch to UCS-2 at 70/67 per segment the moment any character falls outside GSM-7, and segments shown in a live preview line.',
    },
    {
      q: 'Are the limits guaranteed current?',
      a: 'They are labeled as publicly documented, and the footnote says exactly that platforms change them. The tool does not pretend to scrape live policies. Over-limit rows say “over” outright, never color alone.',
    },
  ],
  'hashtag-generator': [
    {
      q: 'Does it know what is trending?',
      a: 'No, suggestions come only from your own words, ranked by frequency, and the honest line sits at the top of the page: no trending data, because that would need a network call this page does not make.',
    },
    {
      q: 'How are candidates chosen?',
      a: 'Single words (numbers, one-letter tokens and a built-in list of ~120 filler words filtered) plus multi-word phrases from adjacent bigrams and trigrams seen at least twice, with a two-word phrase folded into an equally frequent three-word one that covers it.',
    },
    {
      q: 'What does the selection block do?',
      a: 'Click rows to toggle tags into a copyable selection with a total character count and the X budget check: “X leaves <n> characters for the post body”. The text itself is never stored; only the panel choices persist.',
    },
  ],
  'hashtag-remover': [
    {
      q: 'Will it break links or things like C#?',
      a: 'No, a # only counts as a hashtag after a space, the start of the text or an opening bracket, so example.com/#anchor keeps its fragment and C# stays whole. The boundary rule is stated on the page where you can check it.',
    },
    {
      q: 'What are the three modes?',
      a: 'Remove tags entirely, keep the words and drop only the #, or move every tag to the end as one block. An optional toggle also strips http(s) and www. URLs, and removed tags are counted and listed.',
    },
    {
      q: 'What about “#great!”?',
      a: 'The exclamation mark stays with the sentence: trailing punctuation is treated as the sentence’s, not the tag’s. Everything runs in this tab and the text autosaves to this browser only.',
    },
  ],
  'emoji-translator': [
    {
      q: 'How big is the dictionary?',
      a: '150 curated entries covering everyday food, animals, weather, objects, places and feelings: the full list with every keyword is printed on the page, and there is no network lookup behind it. The honest smallness is the feature.',
    },
    {
      q: 'Why did some words not get emoji?',
      a: 'Matching is whole-word and case-insensitive with one documented plural rule (cherries → cherry) and nothing more: no silent stemming. The live coverage line tells you exactly what matched: “matched X of Y words”.',
    },
    {
      q: 'What are the three modes?',
      a: 'Append the emoji after each matched word, replace the words with emoji, or gather an emoji-only line below the text. The pasted text stays in this tab only; only the mode choice persists.',
    },
  ],
  'unicode-inspector': [
    {
      q: 'What is it for?',
      a: 'Catching the invisible passengers that ride along when text is copied between apps: zero-width spaces, joiners, soft hyphens, BOMs, direction marks and isolates get a named, tinted row, while every character also shows its U+ code point, decimal value and UTF-8 bytes.',
    },
    {
      q: 'Will ordinary accented text set off alarms?',
      a: 'No, combining accents are listed as Mark and never tinted, so é in résumé is not a false positive. Typographic spaces (em space, thin space…) are flagged honestly as not-a-plain-space.',
    },
    {
      q: 'How much text can it take?',
      a: 'The per-character table shows the first 2,000 characters and analysis scans up to 100,000: both caps are stated when hit, not silent truncation. Copy the report as TSV with control characters safely escaped.',
    },
  ],
  'review-check': [
    {
      q: 'Does a high score mean the review is fake?',
      a: 'No, and the honesty line sits at the top: a high score means worth a closer look, never proof. A real review can contain every flagged pattern and a fake one can contain none; the meters are deliberately neutral gray because color must not imply a verdict.',
    },
    {
      q: 'What do the nine meters measure?',
      a: 'Exclamation density, ALL-CAPS words, superlatives, generic adjectives, missing first-person pronouns and missing specifics (as inverted trust signals, labeled as such), repeated phrases, punctuation runs and unusual length, each with its computed value, threshold and one plain-English reason.',
    },
    {
      q: 'How is the overall score built?',
      a: 'A weighted 0–100 blend with the weights shown, and the three strongest signals quote the exact sentences behind them. Copy the plain-text report: every raw value, threshold and weight rides along.',
    },
  ],
  'batch-resize': [
    {
      q: 'How many photos can one run take?',
      a: 'Up to 200 files or 50 MB total, because every file is held and re-encoded in this tab’s memory: files past the caps are skipped and counted out loud, not silently dropped.',
    },
    {
      q: 'What happens to aspect ratios?',
      a: 'Fit-within never enlarges unless you switch upscaling on (it defaults to off); exact sizes come as contain-pad (white or transparent), a centered cover-crop, or a plain stretch, and each option says what it does to the ratio.',
    },
    {
      q: 'Can I stop mid-batch?',
      a: 'Yes, cancel stops the run between files, with a canvas pass already underway finishing first; that is stated, not faked. A per-file table shows real bytes in and out, the first result gets a proof, and the ZIP is named after the target size.',
    },
  ],
  'batch-convert': [
    {
      q: 'Why did my file get bigger after converting?',
      a: 'Because the delta depends on the pair: WebP usually shrinks a JPEG, and PNG from a JPEG usually grows. The per-file table shows the honest before-and-after bytes with thumbnails rather than promising every row shrinks.',
    },
    {
      q: 'What happens to transparency in JPEG?',
      a: 'JPEG has none, so transparent areas flatten to white by default, with black or a custom color one toggle away. GIF and BMP decode to their first frame, and GIF re-encodes as PNG or WebP because browsers cannot encode GIF.',
    },
    {
      q: 'What if one file fails to decode?',
      a: 'It fails its own row with its reason and the run continues: one bad file never stops 200 good ones. Caps are 200 files or 50 MB total per run, all on this device, with a ZIP named after the target format.',
    },
  ],
  'exif-studio': [
    {
      q: 'What metadata can it read?',
      a: 'JPEG EXIF decoded byte by byte (camera make and model, software, orientation, shutter speed, f-number, ISO, focal length, white balance, flash and dates), plus PNG text chunks. Formats this page cannot read say so honestly.',
    },
    {
      q: 'Why is the GPS row tinted?',
      a: 'Because GPS records where the photo was taken: the coordinates are decoded to plain decimal and marked with an explicit privacy warning, so you decide whether they should travel with the file.',
    },
    {
      q: 'How do I get a clean copy?',
      a: 'One button re-encodes the photo on a canvas and drops every metadata block, with an original-versus-clean proof that should look identical; the original can always be saved untouched. Files are capped at 100 MB because parsing and re-encoding happen in this tab’s memory.',
    },
  ],

  // ---- Q6 batch FAQs (the codes, the conversions, the keys and the viewers) ----
  'barcode-reader': [
    {
      q: 'Which barcode types can it read?',
      a: 'QR codes decode in every browser here: the image is drawn to a canvas and decoded with the jsQR engine in this tab. The other symbologies (EAN, Code 128, UPC, DataMatrix, Aztec, PDF417) ride the browser\u2019s own BarcodeDetector, so they work only where your browser ships it; the availability card on the page names your browser\u2019s capability honestly instead of pretending.',
    },
    {
      q: 'Why did a real barcode come back empty?',
      a: 'Photos of codes fail most often on glare, blur or a code that fills the frame without a quiet zone. Try a straighter, sharper shot; the upscale-retry toggle re-attempts small codes at double size before giving up.',
    },
    {
      q: 'What happens to the images I drop?',
      a: 'They are decoded to pixels on a canvas in this tab and nothing is sent anywhere: decoding runs entirely on your device, and nothing about the codes or the files is stored.',
    },
  ],
  'gtin-check': [
    {
      q: 'What does the verdict actually check?',
      a: 'The GS1 mod-10 check digit: every position is weighted 3 or 1 from the right, the products are summed, and the digit that would complete the next multiple of ten is computed. A valid code passes; a wrong digit is named with its exact position, and the step table shows the whole computation so you can check the checker.',
    },
    {
      q: 'Which families does it know?',
      a: 'GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13 (EAN-13, including ISBN-13 prefixes 978/979) and GTIN-14 (ITF-14 carton codes), plus a GS1 element-string decoder for the common application identifiers: GTIN, lot, serial, best-before dates and the net-weight fields with their decimal positions.',
    },
    {
      q: 'Is the prefix table complete?',
      a: 'No, and it says so: the table carries the published GS1 prefix ranges abridged to the common ones. A prefix outside the table is not an error; it just means this page does not name the region.',
    },
  ],
  datamatrix: [
    {
      q: 'What is DataMatrix used for?',
      a: 'Small, dense two-dimensional codes on parts, parcels, labels and industrial marks: it packs more into less space than a QR at the same data. This studio renders it with the bwip-js engine in this tab, with scale, color and rectangular-shape controls and a contrast warning before you print something a scanner would refuse.',
    },
    {
      q: 'What can I encode and how big can it get?',
      a: 'Plain text, URLs, Wi-Fi join strings or GS1-style data with the ^FNC1 parse switch. DataMatrix tops out around 2,335 alphanumeric characters at the largest square size; data beyond that fails with the engine\u2019s real error message instead of a silently truncated code.',
    },
    {
      q: 'Can I get a vector export?',
      a: 'Yes when the bwip-js build in your bundle exposes its SVG writer; otherwise you get a PNG raster export and the page says which one happened (no pretending).',
    },
  ],
  aztec: [
    {
      q: 'How is Aztec different from a QR code?',
      a: 'Aztec needs no quiet zone, encodes more data per area, and is the code on airline boarding passes and transit tickets. Error correction is yours to set from 10% to 90% of the codewords: higher percentages survive more damage but carry less data.',
    },
    {
      q: 'What are the layer options?',
      a: 'Auto (the engine picks the smallest valid layout), Compact (the small family, one to four layers) or Full-range (one to thirty-two). The applied options are printed under the controls so what you exported is never a mystery.',
    },
    {
      q: 'Where does the rendering happen?',
      a: 'In this tab, with the bwip-js engine loaded only when this page opens. Nothing about the payload or the export leaves your device.',
    },
  ],
  'url-encode': [
    {
      q: 'Why are there three encode modes?',
      a: 'Because the standards differ: component encoding escapes everything a single value needs (including & and =), full-URI encoding keeps reserved separators intact for a complete URL, and strict RFC 3986 additionally escapes the characters JavaScript\u2019s own functions leave alone (the !\'()* set). The mode chips say which one is applied.',
    },
    {
      q: 'What does the parse panel do?',
      a: 'It takes a complete URL apart with the browser\u2019s URL parser: scheme, host, port, path, fragment and a query table with every parameter percent-decoded, so you can see exactly what a tracking-laden link carries. Broken %XX escapes are reported with their exact index instead of a generic failure.',
    },
    {
      q: 'Does anything leave this tab?',
      a: 'No. Encoding, decoding and parsing are pure text work in your browser; the URL is never fetched, only parsed.',
    },
  ],
  'html-entities': [
    {
      q: 'What is the difference between the escape modes?',
      a: 'Basic escapes only the five characters HTML syntax requires (& < > " \'), all-numeric turns every non-ASCII character into a numeric reference for maximum transport safety, and named-where-possible uses real HTML5 entity names from a built-in table, with a numeric fallback for anything the table does not carry, so the output is always valid.',
    },
    {
      q: 'What happens to entities it does not recognize?',
      a: 'On unescape, unknown names pass through untouched and are counted; the page names the count instead of silently mangling them. Recognized named, decimal and hexadecimal references decode with a per-entity breakdown you can check.',
    },
    {
      q: 'Why would I escape at all?',
      a: 'To paste text containing markup or unicode into HTML, JSON strings or CMS fields where a raw < or a curly quote would break the surrounding syntax. The escape list shows exactly which characters were replaced.',
    },
  ],
  epoch: [
    {
      q: 'Does it know seconds from milliseconds?',
      a: 'Yes. Ten-digit values are treated as seconds and thirteen-digit values as milliseconds, the assumption is stated on the card, and a toggle overrides it for ambiguous inputs. Either way the conversion is exact integer math, not floating-point guesswork.',
    },
    {
      q: 'What is the ISO week number about?',
      a: 'ISO-8601 weeks start on Monday and week 1 contains the year\u2019s first Thursday, a definition simple-looking formulas get wrong at year boundaries. This page implements the full algorithm, so December 29th saying "week 1" is the truth, not a bug.',
    },
    {
      q: 'Is there a year-2038 catch?',
      a: 'The honest note is on the page: 32-bit time_t overflows in January 2038. This tool works on the wide range JavaScript numbers give you, so dates beyond 2038 convert correctly, but systems storing timestamps as 32-bit signed integers will not.',
    },
  ],
  'recipe-units': [
    {
      q: 'How accurate are the cup-to-gram numbers?',
      a: 'They are the commonly published per-cup averages: a cup of flour is 120 grams on paper, but scooping style, brand and humidity move the real number. The page labels the table as good estimates, not lab values, which is exactly what a home kitchen needs and no more than the truth.',
    },
    {
      q: 'Why do US and UK measures differ?',
      a: 'Because the gallons do: a US fluid ounce is 29.57 ml and an imperial one 28.41 ml, and a UK pint is about 20% larger than a US pint. Both exact sets are on the panel with their anchors stated, so a British recipe does not silently shrink.',
    },
    {
      q: 'What does the recipe scaler do with lines it cannot parse?',
      a: 'It passes them through unchanged and counts them; a line like "salt to taste" travels to the output as-is. Recognized lines get their quantity (decimals, fractions like \u00bd, and mixed "1 \u00bd") multiplied by the chosen factor, with units never silently converted.',
    },
  ],
  'case-convert': [
    {
      q: 'How does it handle acronyms?',
      a: 'The splitter treats consecutive capitals as one token: XMLHttpRequest becomes XML, Http, Request, so to_camel_case yields xmlHttpRequest while PRESERVE-style names stay whole. The token split is shown as chips above the results so you can see exactly how your text was read before trusting any output.',
    },
    {
      q: 'Which cases are covered?',
      a: 'camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab-case, dot.case, Title Case, Sentence case, lower/UPPER and path/case: twelve rows, each with its own copy button, all computed live as you type.',
    },
    {
      q: 'What happens to numbers?',
      a: 'Digit runs stay whole: route66mapper splits as route, 66, mapper, giving route_66_mapper instead of the mangled route6_6mapper a naive per-character splitter produces.',
    },
  ],
  coords: [
    {
      q: 'Which formats does it convert between?',
      a: 'Decimal degrees, degrees-minutes-seconds (DMS) and degrees-decimal-minutes (DM): live in both directions, with hemisphere letters from the sign and range errors named (a latitude of 95 is refused with the reason, not clamped).',
    },
    {
      q: 'Where do the map links go?',
      a: 'Google Maps and OpenStreetMap links are built locally from your coordinates (constructing a URL, never fetching one), and each has its own copy button.',
    },
    {
      q: 'Can I use coordinates from a photo?',
      a: 'Yes. EXIF Studio decodes a photo\u2019s GPS block to plain decimal coordinates; paste them here to get DMS and the map links. Both tools run on-device, so checking where a photo was taken leaks nothing.',
    },
  ],
  totp: [
    {
      q: 'Is my 2FA secret safe here?',
      a: 'The secret never leaves this tab and is never written to storage: no localStorage, no sessionStorage, nothing saved; reloading the page wipes every account. The codes are computed with the WebCrypto HMAC your browser provides, per RFC 6238.',
    },
    {
      q: 'What inputs does it accept?',
      a: 'A full otpauth:// URI (label, issuer, digits and period from the URI are honored) or a raw base32 secret with spaces, dashes or missing padding tolerated. HOTP URIs are refused by name because counter-based codes are a different algorithm, not a broken TOTP.',
    },
    {
      q: 'Why show the secret as a QR?',
      a: 'So you can enroll the same account on another device: the QR is drawn in this tab from your own secret. The page says plainly what that means: anyone who sees the QR can generate your codes, so treat it like the secret itself.',
    },
  ],
  'hmac-signer': [
    {
      q: 'What is this for?',
      a: 'Checking that your HMAC computation matches what an API expects before you ship code: paste the message and key, pick the algorithm, and get the digest in hex, Base64 or Base64url with all three encodings shown. It is a debugging bench, not a library.',
    },
    {
      q: 'Is the key stored anywhere?',
      a: 'No. The key input is never persisted; the message persists only while the treat-as-secret toggle is off, and switching it on deletes the stored draft immediately. Everything is computed with WebCrypto in this tab.',
    },
    {
      q: 'How honest is the "constant-time" compare?',
      a: 'The page says exactly what it is: all bytes are XOR-folded into one accumulator so there is no early exit, which is better than a naive comparison, but JavaScript cannot guarantee constant-time execution, and the note says so rather than overselling.',
    },
  ],
  shamir: [
    {
      q: 'What does K-of-N actually mean?',
      a: 'The secret is split into N shares and any K of them recombine it: with K of 3 and N of 5, any three shares restore the secret while two reveal nothing about it, mathematically. Shares are checked with CRC-32 and duplicate indices are rejected by name during recombination.',
    },
    {
      q: 'Where do the shares live?',
      a: 'Nowhere but your clipboard and your own storage. The split happens in this tab with coefficients from crypto.getRandomValues, nothing is saved, and the privacy strip repeats it: losing K of the N shares loses the secret forever.',
    },
    {
      q: 'Is this real Shamir or a demo?',
      a: 'Real Shamir over GF(256) with the AES polynomial: hand-written log/exp tables, one polynomial per secret byte, Lagrange interpolation at zero for recombination. The implementation is small enough to read in the page source, which is part of the point.',
    },
  ],
  steganography: [
    {
      q: 'How much text fits in one image?',
      a: 'Three bits per pixel (one in each of R, G and B) minus an 8-byte header; the capacity readout computes it for your exact image before encoding and tells you the shortfall if the message does not fit, instead of silently truncating.',
    },
    {
      q: 'Why PNG only?',
      a: 'Because the message lives in the least-significant bits, and JPEG is lossy. Re-encoding rewrites those bits and the payload is gone. A dropped JPEG is refused with that reason; the hidden data survives only in the exact PNG this tool exports.',
    },
    {
      q: 'Can anyone else read the hidden message?',
      a: 'Anyone who knows the layout: the SGW1 header, scanline order and channel order are documented on the page itself so third-party tools can decode it. This is steganography for transport, not encryption: encrypt separately if secrecy matters.',
    },
  ],
  'hex-view': [
    {
      q: 'How big a file can it open?',
      a: 'Up to 50 MB, capped honestly because the whole file is held in a typed array in this tab\u2019s memory. The dump renders a moving window of rows, so even the cap opens instantly instead of mounting millions of DOM nodes.',
    },
    {
      q: 'What do the signature and structure panels show?',
      a: 'Magic-byte detection for the common formats (PNG, JPEG, GIF, PDF, ZIP, GZIP, MP4, WAV, WebP, FLAC, ELF and more), each with a confidence note. PNG and JPEG additionally get a real structure walk: chunks with types and sizes, or JPEG markers with the image dimensions decoded.',
    },
    {
      q: 'What is the entropy strip for?',
      a: 'It colors 64 KB blocks by their Shannon entropy (the formula is shown): compressed or encrypted regions read near 8 bits per byte, plain text sits far lower, and the boundary between them is visible at a glance. It is a heuristic lens, and the page says so.',
    },
  ],
  'font-view': [
    {
      q: 'Which font formats work?',
      a: 'TrueType, OpenType with CFF, WOFF and WOFF2. The file is sniffed by its real magic bytes (not the extension) and the format is named on the descriptor row. Loading uses the browser\u2019s own FontFace API, so rendering is exactly what your browser would do with a webfont.',
    },
    {
      q: 'Why does bold look synthesized?',
      a: 'Because most font files ship a single weight, and the browser fakes bold by smearing glyphs, and the page labels that honestly instead of implying the font carries real bold. If the file is a variable font, your browser renders the axis natively.',
    },
    {
      q: 'How does the coverage probe work?',
      a: 'It renders code points from Basic Latin through Latin Extended, Greek, Cyrillic, Devanagari and a CJK sample and compares measurements against a fallback font, a measure-based probe that the page notes can misreport a few complex scripts, with the missing code points listed by name.',
    },
  ],
  'log-view': [
    {
      q: 'What log formats does it understand?',
      a: 'Plain text lines with level words (ERROR, WARN, INFO, DEBUG and their variants, bracketed forms included), JSON-lines with a level field, and timestamps in ISO, bracket, syslog or epoch styles. Lines that continue a stack trace (leading whitespace, "at ...", "Caused by") attach to the entry above, and the UI says when continuations were merged.',
    },
    {
      q: 'How large a log can it take?',
      a: 'Up to 50 MB, parsed in a deferred tick so typing in the filters never blocks the page. Filtering covers up to 200,000 lines and says so when it truncates; rendering itself is windowed so even long result lists stay responsive.',
    },
    {
      q: 'Can I get just the errors out?',
      a: 'Yes. Tick the level boxes, filter by text or regex (invalid patterns are named, not silently swallowed), then export the filtered view as .txt or JSON. Level colors always ride with the word, so the meaning survives a black-and-white export.',
    },
  ],
  'svg-view': [
    {
      q: 'Is opening an SVG file safe here?',
      a: 'The SVG renders inside an img element, where scripts never run and external references do not execute (the browser\u2019s own sandbox, stated on the page). The info panel reads the markup with DOMParser separately and never injects it into the document.',
    },
    {
      q: 'What does the info panel tell me?',
      a: 'Dimensions and viewBox (with an honest note when it is missing), a census of the shapes inside (paths, rects, circles, text, embedded images), the top colors used, and whether the file carries a script element, which stays inert but is named.',
    },
    {
      q: 'What does the PNG export include?',
      a: 'A rasterization at 1\u00d7, 2\u00d7 or 4\u00d7 on transparent or white, plus a proof pair that draws the live render beside the export at the same scale, so a rendering mismatch is visible before the file matters.',
    },
  ],
  'eml-view': [
    {
      q: 'What parts of an email does it show?',
      a: 'The headers (From, To, Subject, Date, Message-ID; RFC 2047 encoded-words decoded by hand), the body with a plain-text and a sandboxed HTML view, and every attachment with its real bytes decoded for download. The HTML view runs in an iframe with no script permission, and the page says so.',
    },
    {
      q: 'Which encodings are supported?',
      a: 'Quoted-printable and base64 transfer encodings, multipart trees with nesting, and the common charsets through the browser\u2019s TextDecoder: UTF-8, Latin-1 and Windows-1252, with a note when decoding had to fall back. The MIME walk is hand-written, which is why parse failures can name the exact header or boundary that broke.',
    },
    {
      q: 'What about encrypted or signed mail?',
      a: 'Listed, not decrypted: PGP and S/MIME parts are named as the opaque blocks they are, .msg files are refused by name (they are OLE containers, not MIME), and winmail.dat is flagged as TNEF. Pretending to open what cannot be opened is not honesty.',
    },
  ],
  'midi-view': [
    {
      q: 'What does the inspector parse?',
      a: 'The full standard MIDI file structure with a hand-written running-status reader: header format and division (PPQ or SMPTE, both decoded), every track\u2019s notes, the tempo map, time signatures and program names, with malformed chunks reported at their byte offset and a partial parse continuing where safe.',
    },
    {
      q: 'What is on the piano roll?',
      a: 'Every note as a rectangle positioned by beat and pitch, tinted by velocity, with tempo markers along the top and a hover readout naming the note, its start and its duration. Very long files cap the roll at a stated note count rather than pretending to draw them all.',
    },
    {
      q: 'Can I get the notes out as data?',
      a: 'Yes. A per-note table (track, channel, note name, start, duration, velocity) with a CSV export, so a riff you found in a .mid file becomes rows you can sort, filter or feed into something else. Parsing happens entirely in this tab.',
    },
  ],

  // Q8 — the label codes and the paperwork chain.

  code39: [
    {
      q: 'Which characters can a Code 39 barcode contain?',
      a: 'The standard 43-character alphabet: digits 0-9, capital letters A-Z, the space and the symbols - . $ / + %. The validator names any character outside that set with its position, and lowercase letters are rejected with a one-click "Use capitals" fix; Code 39 has no lowercase.',
    },
    {
      q: 'Why can\u2019t I turn off the white margin around the bars?',
      a: 'Because scanners need it: the quiet zone is how a reader finds the bars in the first place. The tool fixes four modules of white margin around the symbol; removing it is how barcodes end up scanning "sometimes", which is worse than not scanning at all.',
    },
    {
      q: 'Does it encode lowercase letters or full ASCII?',
      a: 'Not in this tool, on purpose. Full-ASCII Code 39 escapes lowercase and control characters into $/+% pairs that only decode on readers configured for extended mode: the tool draws plain Code 39 so the result scans on every 1D reader, not just some.',
    },
    {
      q: 'What do the SVG and PNG exports contain?',
      a: 'The SVG is true vector: real bar geometry from the bundled bwip-js engine, so print at any size stays crisp. The PNG re-renders at your chosen 1\u20138\u00d7 multiplier with a white underlay. Both are drawn in this tab; your label never leaves the device.',
    },
  ],

  itf14: [
    {
      q: 'I only have 13 digits. What does the tool print?',
      a: 'The 14th digit of a GTIN-14 is a mod-10 check digit, so the tool computes it from your 13 digits, shows it, and prints the complete 14-digit symbol. If you already have all 14 digits, it verifies yours instead and names the digit it expected when the check fails.',
    },
    {
      q: 'What are the thick horizontal bars above and below the code?',
      a: 'The ITF-14 standard\u2019s bearer bars. Cartons get scanned at angles, edges and speeds shelf labels never meet, and the bearer bars give the scanner a defined frame so the wide ITF bars still read. The engine draws them always; they are not optional.',
    },
    {
      q: 'What does the first digit of the code mean?',
      a: 'It is the GS1 indicator digit: 0 marks a regular distribution carton of one standard item, higher digits mark aggregated packaging levels. The tool shows the breakdown (indicator, item reference, check digit) beside the preview.',
    },
    {
      q: 'How is this different from GTIN Check?',
      a: 'This tool prints the carton symbol; GTIN Check (also in this catalog) validates a number you already have against its check digit at any GTIN length. They pair: check the number first, print the case code here.',
    },
  ],

  upc: [
    {
      q: 'I have 11 digits. Is that enough?',
      a: 'Yes. A UPC-A code is 11 data digits plus one mod-10 check digit; the tool computes the check, shows it, and prints the full 12-digit symbol. If you type all 12, it verifies your last digit and names the expected one when they disagree.',
    },
    {
      q: 'What does the first digit of a UPC mean?',
      a: 'The number-system character: 0, 6 and 7 are regular products, 2 is a random-weight item priced in the store, 3 is pharmaceutical, 4 is in-store use only, 5 is a coupon. The tool reads yours and says which it is beside the preview.',
    },
    {
      q: 'Why are some bars longer than others?',
      a: 'The guard bars at each end and the longer center bars are part of the standard; scanners use them to calibrate the code\u2019s timing. The engine draws them exactly where the standard places them; they are not decoration.',
    },
    {
      q: 'EAN-13 and UPC-A: which do I need?',
      a: 'Geographic convention: UPC-A (12 digits) is the North American retail standard; EAN-13 (13 digits) is used most everywhere else. Barcode Studio in this catalog draws EAN-13, and its check-digit discipline works the same way.',
    },
  ],

  receipt: [
    {
      q: 'Is a receipt the same as an invoice?',
      a: 'No. An invoice asks for payment; a receipt confirms money was received, the document a tenant keeps for the landlord or a client keeps for their books. That is why the fields are the proof-of-payment set: amount, method, date, receipt number and what it was paid toward.',
    },
    {
      q: 'Can I use this as a rent receipt?',
      a: 'Yes. The Rent Receipt example is one click away. It fills the title, a tenancy purpose line, amount and payment method for you to overwrite with your own details, and the sheet prints cleanly on A4 for the monthly copy.',
    },
    {
      q: 'Where is my receipt stored?',
      a: 'In your browser only. The draft autosaves to this browser\u2019s localStorage (sow-receipt-v1) about half a second after you stop typing, so a reload never loses it; Clear all wipes that draft. Nothing is uploaded anywhere; printing and Save as PDF happen in your own browser dialog.',
    },
    {
      q: 'Do I need an account to print a receipt?',
      a: 'No. The tool is free with no account, the sheet is the real document, and the browser\u2019s own print dialog is where Save as PDF lives. There is nothing to sign up for and no watermark.',
    },
  ],

  'purchase-order': [
    {
      q: 'What is the difference between a purchase order and an invoice?',
      a: 'Direction. The purchase order goes from buyer to vendor: what was ordered, where it ships, on what terms. The invoice goes from vendor back to buyer asking for payment. This tool prints the buyer-side paper; Invoice Studio in this catalog prints the vendor side.',
    },
    {
      q: 'Why is there a separate "Deliver to" address?',
      a: 'Because the goods usually travel somewhere other than where the paperwork lives (a site, a warehouse, a branch). The deliver-to block is kept separate from the buyer block and prints as its own section so the vendor ships to the right place.',
    },
    {
      q: 'What goes in the "unit" column?',
      a: 'Whatever your vendor prices against: pcs, kg, hrs, box, litres. The field is free text on purpose, because the tool should never guess your trade\u2019s wording. Quantity \u00d7 rate still computes the line and the totals.',
    },
    {
      q: 'How is the total computed?',
      a: 'Subtotal first, then tax as a percentage of the subtotal, then shipping on top; the full breakdown (subtotal, tax, shipping, total) is shown on screen and prints on the sheet. A percent above 100 is capped and the page says so.',
    },
  ],

  'break-even': [
    {
      q: 'What exactly is the break-even point?',
      a: 'The number of units where total contribution exactly covers your fixed costs: below it, the month loses money; above it, every unit adds its margin as profit. The calculator divides fixed costs by the contribution margin per unit (price minus variable cost) and rounds up to a whole unit you can actually sell.',
    },
    {
      q: 'Why does it round 333.33 up to 334 units?',
      a: 'Because nobody sells two-thirds of a unit. At 333 units the fixed costs are not fully covered yet, so the honest answer is the next whole unit, and the page shows the exact fractional point alongside the rounded one.',
    },
    {
      q: 'What does "margin of safety" mean?',
      a: 'How far sales can fall before profit becomes loss, as a percentage: (expected sales \u2212 break-even units) \u00f7 expected sales. Type your expected monthly sales and the tool computes it alongside the projected profit at that volume.',
    },
    {
      q: 'What if my variable cost is higher than my price?',
      a: 'Then no break-even exists, and the page says so plainly: every unit deepens the loss by the gap between them. The fix is structural (raise the price, cut the variable cost, or both), and the chart draws the revenue line below the cost line so you can see the gap.',
    },
  ],

  // Q10 backfill: the three tools the lean round shipped without FAQs, closed
  // here beside Q11's.

  'base-converter': [
    {
      q: 'How exact is the conversion, really?',
      a: 'Integer conversion runs on BigInt, so values far past the safe-integer line (like the full unsigned 64-bit range) arrive intact instead of rounding at the fifteenth digit. Fractions convert under an exact numerator-over-denominator scheme, and when a fraction has no finite form in the target base the output ends with an ellipsis and the reason, not a hidden rounding.',
    },
    {
      q: 'Why did my fractional 0.1 end with “…” in binary?',
      a: 'Because one tenth has no finite binary form: the digits repeat forever. A converter that prints a rounded run of bits and stops is teaching a wrong fact. This one converts 32 digits and states plainly that the fraction does not terminate, which is how off-by-one bugs get caught instead of born.',
    },
    {
      q: 'What does two\u2019s complement mode do?',
      a: 'It shows a negative value the way hardware stores it at 8, 16, 32 or 64 bits: minus one at 8 bits is FF. It is opt-in because it is an integer view, and a magnitude that does not fit the chosen width is told so and pointed at the wider one instead of wrapping silently.',
    },
    {
      q: 'Which bases are supported in and out?',
      a: 'Any base from 2 to 36 in, the everyday four (binary, octal, decimal, hex) out live, plus a custom target base for the assignment the everyday four do not cover. Prefixes 0x, 0b and 0o are read when the base selector agrees, and invalid digits are named exactly (“g” is not a digit in base 16).',
    },
  ],

  'html-to-markdown': [
    {
      q: 'Which HTML survives the conversion?',
      a: 'The everyday surface: headings keep their level, bold, italic and strikethrough become emphasis, links carry their hrefs, nested ordered, unordered and task lists keep their shape with checkboxes mapped to [x] and [ ], blockquotes nest, code blocks become fenced blocks with language hints from class="language-x", and tables become GFM pipe rows with the pipes escaped.',
    },
    {
      q: 'What happens to script and style tags?',
      a: 'They are dropped outright, along with svg and iframe, because Markdown has no safe representation for them and pasting them through would only carry junk. Everyday container tags unwrap to their content instead of mangling the text, and the dropped-and-unwrapped list is stated on the page.',
    },
    {
      q: 'Can I drop a file instead of pasting?',
      a: 'Yes: an .html file up to 2 MB drops onto the page and converts the same as pasted markup. The parsing runs on the browser\u2019s own DOMParser, so the markup is walked as nodes, never injected anywhere, and nothing leaves this tab.',
    },
    {
      q: 'How do I get the Markdown out?',
      a: 'Copy it or download it as converted.md, with live character, word and line counts beside the output. Bullet style (dash, star, plus), underscore emphasis and a keep-images switch cover the dialect arguments before they start.',
    },
  ],

  'file-type': [
    {
      q: 'Why does this tool exist when I can just look at the extension?',
      a: 'Because extensions lie and files lose them. A PNG renamed to .pdf, a download with no name, a ZIP wearing a .docx costume: the bytes answer what the name cannot. The verdict line compares what the signature says against what the filename claims, and names the no-extension case as the one this tool is for.',
    },
    {
      q: 'Which formats does the signature table cover?',
      a: 'Forty-plus: JPEG, PNG, GIF, WebP, BMP, ICO, TIFF, PDF, the whole ZIP family with DOCX, XLSX, PPTX, EPUB, JAR, APK and ODF named by the parts inside, GZIP, 7z, RAR, TAR, MP3, FLAC, OGG, WAV, AVI, MP4 by its ftyp brand, WebM and MKV by their EBML DocType, WASM, SQLite, ELF, Windows PE, Java class, four font formats and PSD. Signature-less text falls through to a heuristic that separates JSON, XML, HTML and plain text.',
    },
    {
      q: 'How much of the file does it read?',
      a: 'Two windows: the first and last 64 KB, read into this tab for signature matching. The whole file never loads, so a 10 GB video answers as fast as a thumbnail. The first 64 bytes are shown as a hex dump with an ASCII gutter, and the report copies for a ticket.',
    },
    {
      q: 'The bytes and the filename disagree. Which do I trust?',
      a: 'The bytes, until proven otherwise. The page says exactly that when the verdict is a mismatch, because a wrong extension is a one-property change and a wrong magic number means somebody rebuilt the file. Copy the report and ask whoever sent it which one they meant.',
    },
  ],

  // Q11 — the PDF watermark and the calendar reader.

  'pdf-watermark': [
    {
      q: 'Will the watermark change my original file?',
      a: 'No. The export writes a fresh copy named -watermarked and downloads it; the file you dropped is never modified. pdf-lib draws the stamp on a copy it loaded into memory, and the input bytes stay exactly as they arrived.',
    },
    {
      q: 'Why does my stamp text refuse some characters?',
      a: 'The standard PDF fonts write Latin text only, and the refusal names the exact character that has no form in them. This is the honest limit of drawing text with pdf-lib\u2019s built-in fonts; embedding a full Unicode font would mean shipping several megabytes of font data for a stamp. The workaround is one click away: stamp a PNG of the wording instead.',
    },
    {
      q: 'Can I stamp my company logo instead of text?',
      a: 'Yes: a PNG or JPEG logo, sized as a percent of the page width, drawn with the same opacity and angle controls. The file is identified by its magic bytes rather than its extension, so a renamed image is refused by name rather than producing a broken stamp.',
    },
    {
      q: 'How do I know where the stamp will land?',
      a: 'The preview renders your own first page with pdf.js and overlays the stamp exactly where pdf-lib will write it, scaled point for point, tiled layouts included. What the preview shows is what the export draws; the same math positions both.',
    },
  ],

  'ics-view': [
    {
      q: 'What is an .ics file, and why do I have one?',
      a: 'It is the calendar format the whole industry exchanges: meeting invitations from Outlook and Google Calendar, course schedules from a university portal, exported event lists. Double-clicking one usually tries to open a calendar app; this viewer just reads it and shows you what is inside, without any calendar app getting involved.',
    },
    {
      q: 'The times show in odd timezones. Why?',
      a: 'Because the file itself names a zone per event, and the viewer respects it: a UTC value shows with (UTC), a TZID value shows in that IANA zone with real DST math, and a floating time says it names no zone rather than guessing yours. The zone each line carries is printed beside it.',
    },
    {
      q: 'Does it expand recurring events into every future date?',
      a: 'No, and that is deliberate: a rule like FREQ=WEEKLY with no end date has no last occurrence to expand to. Instead the RRULE is read into a sentence (Repeats every 2 weeks, on Monday, 10 times in total) beside the first occurrence, with EXDATE skips and RECURRENCE-ID overrides labeled. Rules are read here, not promised.',
    },
    {
      q: 'What are the amber warnings at the bottom?',
      a: 'Every line the reader could not fully parse, named with its line number: a malformed date, an unknown TZID, broken nesting, a missing colon. Nothing is dropped silently; if a part of the file is shown as written instead of interpreted, the reason is in that block.',
    },
  ],

  // ------------------------------------------------------------- Q12
  'contrast-checker': [
    {
      q: 'Which contrast ratio do I need to pass?',
      a: 'For normal text, WCAG AA requires 4.5:1 and AAA requires 7:1. Large text (roughly 18.66px bold or 24px regular) passes AA at 3:1, and UI components and icons also sit at 3:1. The tool prints all four verdicts for your pair at once, so you can see how far each one is.',
    },
    {
      q: 'How is the contrast ratio computed?',
      a: 'By the published WCAG formula: each color\u2019s sRGB channels are linearized, the relative luminance is built from them, and the ratio is (lighter + 0.05) / (darker + 0.05). The formula is printed beside the result, so the score can be checked by hand rather than trusted.',
    },
    {
      q: 'Why does the tool refuse semi-transparent colors?',
      a: 'Alpha is not supported on purpose: a semi-transparent pair resolves to a different solid color depending on what is underneath it, so a score computed on the RGBA pair directly would describe a color you are not actually shipping. Flatten the pair over its real background first, then check the result.',
    },
    {
      q: 'Does it remember the colors I checked?',
      a: 'No. There is no localStorage key: reload resets both colors and the sample text. The numbers belong to the moment you asked, and nothing about your palette is stored or sent anywhere.',
    },
  ],
  'bill-split': [
    {
      q: 'Which currency does it use?',
      a: 'Neither — and that is deliberate. The tool shows plain numbers in your currency\u2019s units, with no symbol and no exchange-rate guess, so the same panel works for a rupee bill and a dollar one. What it computes is arithmetic; what the units are is your table\u2019s business.',
    },
    {
      q: 'What happens when I turn on whole-unit rounding?',
      a: 'Every person\u2019s share rounds up to the nearest whole unit, and the tool states the consequence in plain numbers: how much extra the table pays in total compared to the exact split. The exact figures stay visible beside the rounded ones, so nothing is hidden inside the rounding.',
    },
    {
      q: 'Can I use a custom tip percentage?',
      a: 'Yes. The presets cover 0, 5, 10 and 15 percent, and a custom field takes any percentage. The tip amount, grand total and per-person share all update live as the number changes.',
    },
    {
      q: 'Is the bill stored anywhere?',
      a: 'No. There is no localStorage key, no account, and no upload code on the page: the math runs per keystroke in this tab and reload clears everything. A shared bill is transient by nature and the tool treats it that way.',
    },
  ],
  'cgpa-percentage': [
    {
      q: 'Which conversion formula is correct for my university?',
      a: 'The one your institution publishes — that is why the tool carries four conventions instead of one. The AKTU circular\u2019s (CGPA \u2212 0.75) \u00d7 10, CBSE\u2019s \u00d7 9.5, the plain linear \u00d7 10, and a custom multiplier for your own circular. The formula you picked is printed beside the result, and your university\u2019s circular always wins over any converter.',
    },
    {
      q: 'How does the AKTU conversion work?',
      a: 'AKTU\u2019s published conversion for its 10-point scale is percentage = (CGPA \u2212 0.75) \u00d7 10, so a CGPA of 8.5 converts to 77.5%. The inverse (CGPA = percentage \u00f7 10 + 0.75) is printed when you convert the other way, and the tool refuses values outside the scale instead of clamping them silently.',
    },
    {
      q: 'What does the semester list mode actually compute?',
      a: 'An equal-credit mean of the SGPA values you paste. The assumption is stated on the page: real CGPAs are credit-weighted, and the credits on your transcript are what make the official number. Use the mean as a quick estimate, not as the figure that goes on a form.',
    },
    {
      q: 'Why is my percentage above 100 refused?',
      a: 'Because every convention here converts a 0\u201310 CGPA onto a 0\u2013100 scale, and a value outside the range is not a conversion problem — it is an input problem. The tool names the limit instead of clamping, so a typo cannot become a quietly wrong number.',
    },
  ],
  'sip-growth': [
    {
      q: 'What compounding convention does the SIP projection use?',
      a: 'Monthly: each monthly contribution grows at the annual rate divided by 12, the standard SIP convention, and the convention is stated on the page. The year-by-year table shows contributed, estimated value and gain for every year of the horizon you set.',
    },
    {
      q: 'What does the step-up percent do?',
      a: 'It raises your monthly amount every 12 months by the percent you set, which is how real SIPs usually grow with income. The table reflects it, so year 8 with a 10% step-up is a visibly different row from a flat plan.',
    },
    {
      q: 'Why does the tool show a value in today\u2019s money?',
      a: 'Because a nominal end value and its purchasing power are different numbers. Add an inflation percent and the same end value is reprinted in today\u2019s money, so the projection can be judged on what it will actually buy.',
    },
    {
      q: 'Is the projected value a guarantee?',
      a: 'No, and the page says so in plain words. A constant annual return is an assumption markets do not honor — real returns arrive unevenly and can be negative for stretches. The projection is arithmetic on your inputs, not advice, and it is worth exactly as much as its assumptions.',
    },
  ],
  'url-parser': [
    {
      q: 'What parts of the URL does it show?',
      a: 'Every part the browser\u2019s URL API exposes, each in its own row: protocol, hostname, explicit port (with the default named when absent), the path split into segment chips, the fragment, and the full query table. Encoded and decoded forms sit side by side for comparison.',
    },
    {
      q: 'What happens to duplicate query parameters?',
      a: 'They are counted and listed, never silently overwritten. A URL like ?tag=a&tag=b shows both values under one key with the count beside it — which is the honest answer, and the one most parsers skip.',
    },
    {
      q: 'Why are credentials shown only as present or absent?',
      a: 'Because a parser has no business echoing a password back. A URL carrying user:password in it is reported as containing credentials, and the values themselves are never displayed, stored, or included in the copy output.',
    },
    {
      q: 'Can I edit the parameters and rebuild the URL?',
      a: 'Yes, in both directions: add, edit or remove a parameter and the URL rebuilds live with correct percent-encoding. The rebuilt URL is checked the same way as a pasted one, so a broken rebuild is refused with the reason named rather than shown as valid.',
    },
  ],

  // ------------------------------------------------------------- Q13
  'gst-calculator': [
    {
      q: 'How does removing GST from a final price work?',
      a: 'The tax is already inside the total, so subtracting a percent of the total answers the wrong question. Remove mode divides the total by the multiplier (1 + rate/100) to get the base, then reports the difference as the tax \u2014 the same division an accountant runs, printed with its multiplier so it stays checkable.',
    },
    {
      q: 'Where are CGST, SGST and IGST on the page?',
      a: 'Under the split switch: intra-state shows the tax as two equal CGST and SGST halves; inter-state shows IGST as the whole. The document tools on the business shelf carry one tax line per sheet by design \u2014 this page is where the split math lives.',
    },
    {
      q: 'Does it work for VAT or other taxes?',
      a: 'Yes. The fields are rate and price \u2014 nothing is GST-specific except the slab presets, and the amounts are plain numbers with no currency symbol. Any tax that is a flat percent of the base works, at whatever rate you type.',
    },
    {
      q: 'Are the slab presets always current?',
      a: 'They are the common GST slabs as of writing, and tax policy moves. The custom field takes any rate from 0 to 100, and the rate on your own invoice always wins \u2014 this is arithmetic at the rate you type, not filing advice.',
    },
  ],
  'subtitle-shift': [
    {
      q: 'What is the difference between shifting and scaling?',
      a: 'Shift moves every cue by a fixed offset \u2014 the subtitles work but start three seconds too early. Scale multiplies every timestamp by a factor \u2014 the subtitles fit a different playback speed or frame rate. The two compose: both fields apply to every cue.',
    },
    {
      q: 'How do I fix subtitles for a video that was sped up or converted between frame rates?',
      a: 'Use the factor field. A video re-encoded 25% faster takes 1.25; a 23.976 fps subtitle applied to a 25 fps video takes 25/23.976 \u2014 the fraction form is accepted, so you can type the two frame rates directly and read the exact factor you used.',
    },
    {
      q: 'What happens to cues that would start before zero?',
      a: 'They are clamped to 00:00:00 and named in the warnings block \u2014 cue numbers listed, nothing hidden. A negative shift on a file whose first cues sit near zero is exactly where this matters, and the warnings are how the result stays auditable.',
    },
    {
      q: 'Does it convert SRT to VTT?',
      a: 'Yes, in either direction, as an output choice rather than a side effect: SRT gets comma milliseconds and sequential numbers, WebVTT gets the dot form and the WEBVTT header. VTT-only cue settings (position, alignment) are kept for VTT output and named as dropped when the target is SRT, which has no settings field.',
    },
  ],
  transcribe: [
    {
      q: 'Where does my audio go when I run this?',
      a: 'To ShareOnWeb\u2019s AI gateway for the one run you approved, and nowhere else \u2014 no server copy, no log with the content. The consent checkbox asks before every visit\u2019s first run and is never remembered; the audio and the transcript live in the tab and clear on reload.',
    },
    {
      q: 'How is this different from Voice Notes?',
      a: 'Voice Notes listens live through the browser\u2019s own speech engine, which stops at Chromium and at a live microphone. This page takes a file that already exists \u2014 a lecture recording, an interview, a meeting export \u2014 and runs it through the gateway\u2019s speech model, which works on any modern browser and reads the room, not your mic.',
    },
    {
      q: 'What formats and sizes does it take?',
      a: 'WAV, MP3, M4A, OGG, FLAC, AAC and WebM, up to 8 MB \u2014 the ceiling is named on the page and enforced before anything is read or sent. Longer or larger files need trimming first; clean speech transcribes better than heavy noise or overlapping voices, which is a fact about the job.',
    },
    {
      q: 'Does the transcript have timestamps or speaker labels?',
      a: 'No \u2014 it is plain text as the model heard it, to read, copy or download as a .txt file. The model follows the recording\u2019s language; its accuracy is the accuracy you get, and reading the transcript once before trusting it is part of the job.',
    },
  ],
  'utm-builder': [
    {
      q: 'Which UTM parameters does it build?',
      a: 'The five analytics fields: utm_source and utm_medium (the two that make attribution meaningful \u2014 the page warns when either is missing), utm_campaign, and the optional utm_term and utm_content. Presets cover common sources and mediums; every field takes free text.',
    },
    {
      q: 'What happens if my base URL already has utm parameters?',
      a: 'They are flagged, counted and listed above the form, and the rebuild replaces them instead of stacking a second set \u2014 a URL with two utm_source values tracks nothing reliably, so the honest rebuild is one that cannot double-tag.',
    },
    {
      q: 'How does the parse-back check work?',
      a: 'Paste any existing campaign link into the check field and its utm_* values fill the fields above, so a link built elsewhere can be verified or edited. The teardown is the browser\u2019s own URL API \u2014 the same engine the URL Parser bench runs, scoped to the tagging.',
    },
    {
      q: 'Does the built URL actually track anything?',
      a: 'Only if the analytics platform on the other side reads the utm_* parameters \u2014 the tags ride on the URL you already publish, and nothing is registered anywhere on this page. The parameter table shows every value as encoded and decoded, so what you copy is what the platform sees.',
    },
  ],
  'sun-times': [
    {
      q: 'How accurate are the times?',
      a: 'The published NOAA solar equations run with one refinement pass, honest to a minute or two of the almanac values \u2014 fine for planning a day, not for surveying. The golden-hour windows use the +6\u00b0 altitude rule of thumb and are labeled as the approximation they are.',
    },
    {
      q: 'Why are there two time columns?',
      a: 'The left column reads UTC, the right reads your device\u2019s timezone. The sun does not care about zones, so for a place far from you the UTC column is the ground truth \u2014 read it and convert once. The convention is stated on the panel rather than buried.',
    },
    {
      q: 'What does it show inside the polar circles?',
      a: 'The truth, which is the part most calculators fake: on a summer Arctic day it reports that the sun does not set, in winter that it does not rise \u2014 the hour-angle equation has no solution for a horizon crossing, and printing a fabricated time would be a lie with a colon in it.',
    },
    {
      q: 'Does the location button send my coordinates anywhere?',
      a: 'No. It reads the device\u2019s GPS through a browser permission and fills the two fields, and the computation happens in this tab with no network call at all \u2014 the whole page works offline, for any date the Gregorian calendar covers.',
    },
  ],
  teleprompter: [
    {
      q: 'Does the scroll stay accurate when the tab is throttled?',
      a: 'The scroll is driven by performance.now() timestamps inside a requestAnimationFrame loop, the same discipline Timer Studio runs on. A throttled tab costs a frame, not the rate: the engine measures how much time actually passed and advances the read accordingly.',
    },
    {
      q: 'What is mirror mode for?',
      a: 'Beam-splitter teleprompter rigs bounce the screen off a piece of glass sitting in front of the camera lens, which flips the image left to right. Mirror mode flips the text the same way so it reads correctly through the glass. For the phone propped beside the camera, leave it off.',
    },
    {
      q: 'Where should the recording happen?',
      a: 'Anywhere else \u2014 this page is a reader, not a camera. The site\u2019s own Screen Recorder runs in another tab, or use your camera app. The honest scope is stated on the page: a reading surface for the take, nothing more.',
    },
    {
      q: 'Does my script get saved anywhere?',
      a: 'No. There is no localStorage key, no upload code and no network call on the page: the script lives in the tab and vanishes on reload. Paste it in each session, or keep the text in your own notes and paste again.',
    },
  ],
  'heart-rate-zones': [
    {
      q: 'Which max-heart-rate formula should I pick?',
      a: 'The one your training plan names. The classic 220 \u2212 age is what older plans quote; the Tanaka equation (208 \u2212 0.7 \u00d7 age) is what the research moved to because it fits measured maxima better across ages. Both numbers are shown side by side, and either drives the zones.',
    },
    {
      q: 'What does the Karvonen formula change?',
      a: 'It works from heart-rate reserve \u2014 target = resting + (max \u2212 resting) \u00d7 intensity \u2014 so your resting rate shifts every boundary. For a fitter heart the zones sit higher than flat percent-of-max bands would put them, which is the point of the method.',
    },
    {
      q: 'How accurate is the max heart rate estimate?',
      a: 'Roughly \u00b110\u201312 bpm for an individual \u2014 a population formula, not a measurement of your body. The zones are a map for the plan you already follow; field tests and supervised labs measure the real number.',
    },
    {
      q: 'Is this medical advice?',
      a: 'No. The page prints its formulas so the arithmetic is checkable, states the scatter honestly and stops there. Training decisions belong to you and, where relevant, to a professional who can actually measure you.',
    },
  ],
  'cash-denominations': [
    {
      q: 'Is the split always the fewest possible pieces?',
      a: 'For canonical systems like the Indian note series and US coins, greedy largest-first is provably minimal, and the page says which system it ran. For an arbitrary custom row set it is a convention \u2014 a row set like 1, 3, 4 makes greedy answer 4+1+1+1 where 3+4 is shorter \u2014 and the page labels that honestly.',
    },
    {
      q: 'Can I use my own currency?',
      a: 'Yes. The Indian series rides as the default rows because that is who asked, but every row can be edited or removed and new denominations added, including decimals like 0.50. Amounts are plain numbers with no symbol imposed, so any currency tallies on the same page.',
    },
    {
      q: 'What happens if an amount cannot be represented?',
      a: 'The remainder is named, not swallowed: the split reports what is left over after the largest-first pass, and the message says the fix \u2014 add a smaller denomination or accept the remainder. The rows you removed matter, and the page tells you what they cost you.',
    },
    {
      q: 'Does it store the counts for tomorrow?',
      a: 'No. There is no localStorage key: reload clears every count and the custom rows, and the drawer\u2019s numbers belong to the shift they were counted in. For a drawer you tally daily, that is the honest default \u2014 today\u2019s count is today\u2019s.',
    },
  ],
  'chmod-calculator': [
    {
      q: 'What do the special bits actually do?',
      a: 'setuid (4) runs a program as the file\u2019s owner; setgid (2) runs it as the group, or makes a directory inherit its group; sticky (1) on a directory restricts deletion to owners \u2014 the /tmp behavior. They are the leading octal digit, and the symbolic string renders them as s or S, t or T.',
    },
    {
      q: 'Why does the symbolic string show a capital S?',
      a: 'Uppercase S and T mean the special bit is set but the execute bit underneath it is missing \u2014 almost always a mistake, since a setuid file nobody can execute does nothing. Lowercase means the bit rides on a live execute permission.',
    },
    {
      q: 'Why is 777 marked careful on its own button?',
      a: '777 is world-writable: any user on the system can rewrite the file. It is on the preset list because it is genuinely typed sometimes, but the warning rides on the button so the choice is made with the consequence visible.',
    },
    {
      q: 'Does this account for umask or ACLs?',
      a: 'No, and the page says so: umask applies when new files are created, ACLs and SELinux add layers beyond the nine bits, and Windows filesystems do not carry this model at all. This page computes the classic permission bits, with the scope stated so the quiet part is not mistaken for the whole story.',
    },
  ],
  'moon-phase': [
    {
      q: 'How accurate is the phase?',
      a: 'The arithmetic uses the mean synodic month, which ignores the orbit\u2019s eccentricity, so phase boundaries carry roughly \u00b11 day of honest error. An answer read at a boundary is \u201cabout this phase\u201d \u2014 the page states this instead of printing a fake precision.',
    },
    {
      q: 'Why does the date field read my timezone while the table shows UTC?',
      a: 'The datetime field is the device\u2019s own clock, because that is the moment you are asking about; the arithmetic runs in UTC against the 2000-01-06 18:14 UTC anchor. The next-phases table shows both columns, so a moment far from you reads honestly.',
    },
    {
      q: 'What is the moon age number?',
      a: 'How many days into the current 29.53-day synodic lunation the moment sits, counted from a known new moon. Zero is new, about 14.77 is full, and the eight conventional phase bands divide the month evenly from that count.',
    },
    {
      q: 'Does it work for dates in the far past or future?',
      a: 'Yes, within the approximation\u2019s honesty: the same arithmetic runs for any date the field accepts, and the drift of the mean-synodic method accumulates slowly over decades. The Apollo 11 landing sample is one click away if you want to see a historical moment.',
    },
  ],

  // ---- Q15 batch FAQs (the command translation, the asset schedule, the
  // breath clock, the colored noise, the size chart) ----
  'curl-to-fetch': [
    {
      q: 'Does this send the request?',
      a: 'No — the translation is text-to-text computed in the tab, and no network code exists on the page. The request fires when your code runs the fetch call. When you want a request actually sent and inspected, API Tester is the bench for that.',
    },
    {
      q: 'Which curl flags are supported?',
      a: 'The everyday grammar: -X methods, repeated -H headers, -d and --data-raw and --data-binary bodies, -F multipart parts, -u basic auth, cookies, quoted strings and backslash line continuations. Flags that need no translation are named with their reasons, and flags the parser does not understand are listed as warnings \u2014 never dropped silently.',
    },
    {
      q: 'How does the -u flag come across?',
      a: 'It becomes an Authorization: Basic header built with btoa, printed literally in the generated code so no fake base64 appears. The same honesty applies to multipart: the file part assumes an input element on your page, and no Content-Type header is emitted because the browser sets the multipart boundary.',
    },
    {
      q: 'Is the command safe to paste if it carries a token?',
      a: 'The command never leaves the page \u2014 there is no upload code on it \u2014 and nothing persists: no localStorage key exists, so reload clears the command and the output. The paste dies with the tab.',
    },
  ],
  depreciation: [
    {
      q: 'Which methods does it compute?',
      a: 'Three: straight-line, the same charge every year; declining balance at any rate you set; and double-declining with the rate fixed at 2 ÷ life. The method\u2019s formula prints beside the schedule so every row is checkable rather than trusted.',
    },
    {
      q: 'What happens when the book value reaches salvage?',
      a: 'A declining charge that would take the book value below salvage is capped at salvage, the row where the cap landed is named in place, and the remaining years run flat with the fact stated. An asset\u2019s book value crossing below salvage is a schedule lying, not a schedule working.',
    },
    {
      q: 'Is this tax advice?',
      a: 'No, and the page says so in the same breath as its features: depreciation conventions differ by jurisdiction and by asset class, and your jurisdiction\u2019s schedule or your accountant\u2019s method wins over any generic rule. This is the arithmetic of the three methods, checkable, not a filing answer.',
    },
    {
      q: 'Why is the final straight-line year sometimes a different amount?',
      a: 'So the schedule lands exactly on salvage instead of drifting by a rounding cent: the first years charge the even quotient and the final year absorbs the exact remainder. The division is printed, so the difference is visible arithmetic, not an error.',
    },
  ],
  'breathing-guide': [
    {
      q: 'Which patterns does it run?',
      a: 'The three named ones \u2014 box 4-4-4-4, 4-7-8 and resonant 5.5-5.5 \u2014 plus a custom panel where every phase length is yours. A phase set to zero is skipped, and the resulting sequence is shown before you start, so the pattern you run is the pattern you read.',
    },
    {
      q: 'What happens if the phone locks or the tab throttles?',
      a: 'Nothing to the pattern. The timing runs on performance.now() timestamps inside a requestAnimationFrame loop, so a throttled tab loses frames, not seconds \u2014 an interval-counter timer drifts exactly when a phone locks its screen, which is when someone is most likely to be mid-breath.',
    },
    {
      q: 'Is this medical advice?',
      a: 'No, and the page says it plainly: this is a pacing aid. Breath patterns can make some people dizzy, and the right answer to dizziness is stopping, not pushing through \u2014 the page prints that instead of a warning badge.',
    },
    {
      q: 'Does the tone need an audio file?',
      a: 'No \u2014 the optional tone on each phase change is a synthesized oscillator through WebAudio, off by default. No file downloads, no network call, and the choice stays in the tab until reload resets it.',
    },
  ],
  'noise-generator': [
    {
      q: 'Where does the sound actually come from?',
      a: 'From arithmetic: white noise is uniform random samples, pink noise runs the published Paul Kellet filter, and brown noise integrates white with a leak. A five-second buffer is synthesized on the press and looped \u2014 no audio files, no streams, no downloads.',
    },
    {
      q: 'Will the loop have a seam?',
      a: 'A loop has a seam, and the page names it instead of pretending otherwise: five seconds is long enough that the join mostly hides in the texture, and the honest scope \u2014 synthesized colored noise only, no recorded soundboards \u2014 is printed where you can read it before you press play.',
    },
    {
      q: 'How does the sleep timer stop on time?',
      a: 'On a performance.now() timestamp, like the site\u2019s other clocks \u2014 so a locked or throttled phone still stops at 15, 30, 45 or 60 minutes. The minutes remaining print while it counts down, and stopping the tab stops the sound with it.',
    },
    {
      q: 'How loud should it be?',
      a: 'Moderate \u2014 masking works at low volume better than most people expect, and the page says so beside the dial. A masking aid is not medical advice; tinnitus and sleep questions belong with a clinician.',
    },
  ],
  'shoe-size': [
    {
      q: 'Why is this a chart and not a formula?',
      a: 'Because shoe sizes are a convention, not a unit \u2014 there is no exact factor, so an honest page prints the whole chart it uses instead of dressing a lookup up as arithmetic. The table is visible in full, and the convention travels in the open.',
    },
    {
      q: 'Which charts does it carry?',
      a: 'The common adult charts for men and women across US, UK, EU and foot length in centimetres. Kids\u2019 charts are their own machinery and out of scope, and the page says so rather than extending a lookup past its data.',
    },
    {
      q: 'What is the Indian shoe size?',
      a: 'India follows UK numbering, so the UK column is the India column \u2014 one sentence, not a fifth chart. The same page states the measure that travels best: foot length in centimetres, taken standing from heel to longest toe.',
    },
    {
      q: 'What if my foot length falls between two rows?',
      a: 'Both rows show, and the chart\u2019s own rule is printed: round up \u2014 the fitters\u2019 rule. Brands vary by up to half a size around any chart, so the brand\u2019s own table wins over any generic one; this page gets you the right neighborhood.',
    },
  ],

  // ---- Q16 batch FAQs (the radio spelling, the agent string teardown, the
  // courier's weight, the paint math, the tire decode) ----
  'nato-alphabet': [
    {
      q: 'Which alphabet is this \u2014 NATO or ICAO?',
      a: 'The same one: the spelling alphabet ICAO published and NATO adopted, Alfa through Zulu. The spellings are the official ones \u2014 Alfa with one F and Juliett with two T \u2014 left uncorrected because correcting them would produce non-standard spellings.',
    },
    {
      q: 'Why did my punctuation pass through unchanged?',
      a: 'The alphabet names letters and digits only; symbols have no code words, so they pass through visibly with a count rather than disappearing silently \u2014 a speller that eats characters would lie about what got transmitted.',
    },
    {
      q: 'Can it read received code words back?',
      a: 'Yes \u2014 flip to Read mode and paste the words; each is matched case-insensitively against the code-word table (X-ray\u2019s hyphen is tolerated), and anything that is not a code word is reported, never guessed.',
    },
    {
      q: 'Is my text sent anywhere?',
      a: 'No \u2014 the spelling is two static lookup tables and a character walk computed per keystroke in this tab, with no network code. Nothing is stored; reload clears the panel.',
    },
  ],
  'user-agent-reader': [
    {
      q: 'Which browser does my string name?',
      a: 'The parser reads the tokens in the order browsers emit them \u2014 Edg, OPR and SamsungBrowser before Chrome, because Chromium descendants carry the Chrome token too. Press \u201cRead this browser\u2019s own string\u201d and this browser\u2019s claim fills the panel.',
    },
    {
      q: 'Why does Windows NT 10.0 say \u201cWindows 10 or 11\u201d?',
      a: 'Because the UA string genuinely cannot tell them apart \u2014 Microsoft froze the platform token at NT 10.0 for both, so an honest reader prints the ambiguity instead of guessing.',
    },
    {
      q: 'Can these numbers be trusted?',
      a: 'As claims, always; as facts, never. The string is self-reported, spoofing it is one line of code, and modern Chrome freezes minor versions by design. The caveats panel ships with every result for exactly that reason.',
    },
    {
      q: 'Does the reader send the string anywhere?',
      a: 'No \u2014 the paste is parsed as text per keystroke in this tab with no network code, and the read-your-browser button reads navigator.userAgent locally. Nothing is stored; reload clears the paste.',
    },
  ],
  'chargeable-weight': [
    {
      q: 'Which divisor should I pick?',
      a: 'The one your courier prints on its rate card \u2014 5000 is the widely used default and 6000 the other one you meet constantly, with 4500 and 7000 serving some express and economy services. The divisor is courier policy, not physics, so the page makes it a named choice and prints it in the formula.',
    },
    {
      q: 'What does \u201cthe space governs\u201d mean?',
      a: 'Couriers bill on the larger of the actual weight and the volumetric weight \u2014 light but bulky parcels pay for the room they take. The summary names which side won and prints both figures, so the governing number is checkable rather than trusted.',
    },
    {
      q: 'Why is there a rounded and an exact figure?',
      a: 'Couriers commonly round the chargeable weight up to the next half-kilo. The exact figure and the rounded one sit beside each other, the rounding is shown rather than hidden, and the switch applies or removes it \u2014 because a rounding that hides its remainder is just a smaller lie.',
    },
    {
      q: 'Does it compute my shipping cost?',
      a: 'No \u2014 it computes the weight the courier bills on, the number every other charge multiplies. Fuel surcharges, zone rates and minimums are your courier\u2019s own arithmetic; this page takes centimetres and kilograms and does not pretend to know them.',
    },
  ],
  'paint-coverage': [
    {
      q: 'How much paint does a room need?',
      a: 'The wall area (2 \u00d7 (L + W) \u00d7 H) minus the doors and windows, multiplied by the coats, divided by the coverage per litre, times the wastage margin \u2014 every step printed beside its number so the litres are checkable rather than trusted.',
    },
    {
      q: 'Where do the door and window areas come from?',
      a: 'Stated constants the page prints: a door at 2.0 \u00d7 0.9 m (1.8 m\u00b2) and a window at 1.2 \u00d7 1.2 m (1.44 m\u00b2), so the subtraction is visible rather than a guess. Your actual openings win \u2014 count what the room has.',
    },
    {
      q: 'What coverage should I type?',
      a: 'The figure on your tin if it differs from the default. 10 m\u00b2 per litre is a common emulsion default, but coverage depends on the paint, the surface, the roller and whether you are changing colour \u2014 the tin\u2019s number wins over any default this page carries.',
    },
    {
      q: 'Why does it suggest more litres than the exact need?',
      a: 'Paint is bought in tins, not millilitres. The can mix covers the need from 10, 4 and 1 litre cans, and the over-purchase is named as a number \u2014 the smallest-over purchase, stated rather than smoothed over.',
    },
  ],
  'tire-size': [
    {
      q: 'What do the numbers on a sidewall mean?',
      a: 'In 205/55R16, the 205 is the tread width in millimetres, the 55 is the aspect ratio (the sidewall is 55% of the width) and the 16 is the rim diameter in inches. The decode prints the sidewall height, overall diameter, circumference and revolutions per kilometre, each with its formula.',
    },
    {
      q: 'Will a different tire change my speedometer?',
      a: 'Any diameter change does, and the comparison prints it: at the speed you set, the true speed prints beside the indicated one, with the error in km/h and percent \u2014 taller tires make the speedometer under-read, shorter ones over-read.',
    },
    {
      q: 'What is the \u00b13% figure?',
      a: 'A rule of thumb drivers use for acceptable diameter differences, labeled on the page as exactly that \u2014 not law. Your vehicle\u2019s manual, the load the tire must carry and the wheel-arch clearance are checks no formula settles.',
    },
    {
      q: 'Why is the load index ignored?',
      a: 'It is a separate stamp on the sidewall \u2014 the weight the tire can carry \u2014 and scoring it is a different job from decoding geometry. The parser sets the suffix aside and says so in a note rather than pretending to score it.',
    },
  ],

  // ---- Q17 batch FAQs (the care tag, the pet's chart, the status reference,
  // the brew ratio, the paper shelf) ----
  'care-label': [
    {
      q: 'How do I build a label from my garment\u2019s tag?',
      a: 'Tap the pictograms in the order the tag prints them \u2014 the tiles group by family (tub, triangle, the squares, iron, circle), each tap joins the label strip, a chip taps off again, and the decode prints every meaning beside the standard\u2019s own numbers.',
    },
    {
      q: 'What do the dots mean?',
      a: 'It depends on the family: iron dots name temperatures (one about 110 \u00b0C, two 150, three 200) and tumble-dry dots name heat levels (one low, two normal) \u2014 the same conventions the standard prints, decoded symbol by symbol on the page.',
    },
    {
      q: 'What do P, F and W in the circle mean?',
      a: 'Solvent families for the professional: P is the perchloroethylene family, F the hydrocarbons with gentle treatment, W professional wet cleaning \u2014 letters that name the solvent, not a brand, and the crossed circle refuses dry cleaning outright.',
    },
    {
      q: 'Are the drawings exact?',
      a: 'They are drawn in this tab as recognisable approximations of the ISO care symbols \u2014 close enough to match a tag at a glance, honest enough to say so on the page, and the garment\u2019s own tag wins over any decoder.',
    },
  ],
  'pet-age': [
    {
      q: 'Which chart do the dogs use?',
      a: 'The widely circulated sixteen-row convention chart, split by size class \u2014 small, medium, large and giant carry different rows from year six onward \u2014 and the full table prints on the page so the number is checkable rather than trusted.',
    },
    {
      q: 'Why does size class matter?',
      a: 'Because the convention says bigger dogs age faster \u2014 a ten-year large dog reads 66 human years while a small dog reads 56, and giant breeds carry their own rows (12 at one year, 79 at ten). The weight bands print beside the picker.',
    },
    {
      q: 'Is it really seven years per year?',
      a: 'No \u2014 the page retires that myth in the same breath it shows the chart: the first year counts about 15 for most dogs, the curve flattens after, and the seven-year rule was always an oversimplification.',
    },
    {
      q: 'Can the chart be wrong about my pet?',
      a: 'Yes \u2014 these are conventions, not biology; breed, weight, dental care and the individual animal all move the answer, and a vet who knows the animal wins over any table.',
    },
  ],
  'http-status': [
    {
      q: 'Which codes are in the table?',
      a: 'Forty-two across the five classes \u2014 the informational 100s, the 2xx successes, the redirect family, the 4xx client errors from 400 to 451, and the 5xx server failures from 500 to 511 \u2014 searchable by code or by the words the error taught you.',
    },
    {
      q: 'What is the difference between 401 and 403?',
      a: '401 means \u201cwho are you\u201d \u2014 no valid credentials; 403 means \u201cI know who you are and the answer is still no.\u201d The row says it in those words, and re-logging in will not fix a 403.',
    },
    {
      q: 'Is 418 real?',
      a: 'It is in the table with its history named: born in an April Fools\u2019 RFC (2324), adopted by the ecosystem anyway and kept in modern collections \u2014 and some services use it as a fingerprinting wall, which the row mentions.',
    },
    {
      q: 'Does the explorer send anything?',
      a: 'No \u2014 it is a static table and a text filter computed per keystroke in this tab, with no network code. The RFCs hold the semantics; your response body holds the detail.',
    },
  ],
  'coffee-ratio': [
    {
      q: 'How do the three inputs work together?',
      a: 'Type a dose and a ratio and the water derives (dose \u00d7 ratio, formula printed); type a dose and the water you actually poured and the ratio derives (water \u00f7 dose) \u2014 the direction the page used is printed beside the number.',
    },
    {
      q: 'Which ratio should I start with?',
      a: 'The filter neighborhood \u2014 1:15 to 1:17 \u2014 unless the method names itself: espresso near 1:2, cold-brew concentrate around 1:6, moka 1:10. The presets fill the ratio and print the convention beside it.',
    },
    {
      q: 'How much is a tablespoon of coffee?',
      a: 'About six grams, level \u2014 the convention the spoon line uses, with the honesty printed beside it: weigh once and the spoon stops mattering.',
    },
    {
      q: 'Why does 1:20 read \u201clight\u201d?',
      a: 'The classification bands print as ranges, not verdicts: concentrate territory below 1:9, the moka ground around 1:10 to 1:13, the filter neighborhood from 1:14 to 1:18 \u2014 your palate is the judge, the page just names the neighborhood.',
    },
  ],
  'paper-sizes': [
    {
      q: 'Which sizes are in the table?',
      a: 'The ISO A series A0 through A8, the B series B0 through B8, the envelope C sizes and DL, and the North American set \u2014 Letter, Legal, Tabloid, ANSI C and D, Executive \u2014 twenty-nine sheets in millimetres and inches.',
    },
    {
      q: 'How are the pixels computed?',
      a: 'Millimetres \u00f7 25.4 \u00d7 DPI, rounded to the whole pixel, at the DPI you pick (72, 96, 150 or 300) \u2014 the formula prints above the table, so the number a canvas or print job needs is checkable rather than trusted.',
    },
    {
      q: 'Why is A4 narrower and taller than Letter?',
      a: 'A4 is 210 \u00d7 297 mm and Letter is about 216 \u00d7 279 mm \u2014 the compare mode draws them overlaid and prints the delta: Letter lands about 3% smaller in area, six millimetres wider and eighteen shorter. The two conventions have argued about it for decades.',
    },
    {
      q: 'Which envelope takes A4?',
      a: 'C4 unfolded, C5 with one fold, C6 with two, DL with three \u2014 the envelope logic is printed with the sizes, and the C series is the geometric mean that makes the fit work.',
    },
  ],

  // ---- Q18 batch FAQs (the builder five: the bio page, the project
  // timeline, the collage, the event dashboard, the form file) ----
  'bio-page': [
    {
      q: 'Where does the bio page actually live when I am done?',
      a: 'Wherever you put it: the export is one standalone HTML file, and you drop it on any static host you already have \u2014 GitHub Pages, Netlify, anything that serves files. There is no hosting here and no account; the file is the site.',
    },
    {
      q: 'How does the avatar get into the file?',
      a: 'As a data URL inside the HTML itself, which is why the pick is capped at 2 MB \u2014 the image travels inside the file, so the exported page still works offline and no image ever uploads anywhere.',
    },
    {
      q: 'Can people open the exported file without internet?',
      a: 'Yes. The export is inline styles, no JavaScript and no external requests \u2014 the only things that need a connection are the links themselves, which are ordinary anchors to wherever they point.',
    },
    {
      q: 'Does my page keep working if I never come back to this tool?',
      a: 'Yes \u2014 that is the point of ending in a file. The build autosaves in this browser so you can come back and edit, but the exported page carries nothing of this site with it once it is downloaded.',
    },
  ],
  'project-planner': [
    {
      q: 'How does the timeline pick its grid?',
      a: 'From the span: day cells when the whole plan runs forty-five days or less, ISO week cells (Mondays, numbered) up to two hundred days, month cells beyond \u2014 and the page prints which mode it chose, so the grid is never a guess.',
    },
    {
      q: 'Can I drag the bars?',
      a: 'No, and the page says why: a drag handle that silently drops a date is worse than a click. Click a bar and its editor row focuses; you change the dates in the form, and the bar moves by arithmetic.',
    },
    {
      q: 'What do the stats count as overdue?',
      a: 'A task whose end date is past and whose progress is under 100 \u2014 counted against today\u2019s local date, printed beside tasks, done, average progress, span in days and the longest task.',
    },
    {
      q: 'How do I move the plan to another computer?',
      a: 'Download the JSON and import it there \u2014 the import validates the shape and refuses with the reason named rather than half-reading a file. CSV export is there for the spreadsheet people.',
    },
  ],
  'collage': [
    {
      q: 'Do my photos upload anywhere?',
      a: 'No. They are decoded and drawn on a canvas in this tab, and the export is a toBlob download straight from that canvas. There is no server in this flow at all.',
    },
    {
      q: 'Why is there no save or autosave?',
      a: 'Photographs are big blobs and localStorage is the wrong place for them, so the tray is memory only \u2014 reload clears it. The collage you rendered is the artifact; download it and it is kept.',
    },
    {
      q: 'What does cover-crop mean for my photos?',
      a: 'Each image is scaled to fill its cell completely, centered, and the overflow clipped \u2014 nothing stretches and nothing leaves gaps. The visible preview is drawn by the same function as the export.',
    },
    {
      q: 'What size is the output?',
      a: 'You pick the width \u2014 1080, 1440 or 2160 pixels \u2014 and the height follows the cells. A 16.7-megapixel ceiling keeps the canvas inside what browsers render reliably, and the page says when it binds.',
    },
  ],
  'event-planner': [
    {
      q: 'What happens when the event date has passed?',
      a: 'The countdown answers with the days since rather than a negative pretending to be future \u2014 and on the day itself it says so, with the weekday of the date always printed.',
    },
    {
      q: 'How are unanswered guests counted?',
      a: 'As invited \u2014 the tally prints counts and percentages for yes, no, maybe and unanswered, because the number that matters while you chase replies is everyone who has not said yes yet.',
    },
    {
      q: 'What currency does the budget use?',
      a: 'None, on purpose: the rows are plain numbers you total yourself, so the plan works in rupees, euros or doesn\u2019t-matter \u2014 no symbol is imposed on the math.',
    },
    {
      q: 'How do I share the plan?',
      a: 'Copy the plan as text \u2014 a structured plain-text summary of the countdown, the RSVP tally, the budget, the agenda and the checklist, ready for the group chat \u2014 or download the JSON and import it in another browser.',
    },
  ],
  'form-builder': [
    {
      q: 'Where do form answers go?',
      a: 'Nowhere through a server \u2014 there is no server in this tool and the exported form says so in its own small print. The visitor\u2019s browser saves their answers as a JSON file, or, if you set a reply email and pick the mailto channel, opens their mail app with the answers addressed to you.',
    },
    {
      q: 'Why does the exported file have no backend?',
      a: 'Because a zero-upload catalog cannot honestly run one. The export is one standalone HTML file with inline styles and no external requests; you drop it on any static host and the artifact itself names the submit channel it uses.',
    },
    {
      q: 'Does the preview validate like the real form?',
      a: 'Yes \u2014 it runs the same rules the exported file ships: required fields flagged under the field with a message, and a valid submit shows the answers JSON the visitor would get, so there is nothing to discover only after publishing.',
    },
    {
      q: 'What if my form title contains code or symbols?',
      a: 'Everything you type is escaped into the export \u2014 a title containing script tags arrives as text, not executable markup. The escaping is a named part of the export, not an accident.',
    },
  ],

  // ---- Q19 batch FAQs (the held-work five: the deck file, the print
  // poster, the product one-pager, the award document, the wireframe board) ----
  'deck-builder': [
    {
      q: 'Where does the exported deck run?',
      a: 'Anywhere that opens a file: the export is one standalone HTML document with the styles inline, and it works opened straight from disk, dropped on a static host, or attached to an email. The only JavaScript inside is the few lines that handle the arrow keys, and the file says so itself.',
    },
    {
      q: 'How do I get a PDF of the deck?',
      a: 'The print button lays the deck out one slide per page and opens your browser\u2019s own print dialog, where “Save as PDF” does the rest. The tool does not invent a PDF engine; it hands the job to the one you already have.',
    },
    {
      q: 'What is the difference between this and Present?',
      a: 'Present is the live room: it shares what you are doing with people in a session, right now. Deck Builder is the file maker: it builds the deck, presents it to your own screen, and exports it. One shows, one builds.',
    },
    {
      q: 'Where does my deck live between visits?',
      a: 'In this browser, under one localStorage key (kontivo-deck-v1). No account, no sync, no server. Clear everything deletes the key and the deck together, and the page says where that button sits.',
    },
  ],
  'poster-studio': [
    {
      q: 'What resolution does the PNG come out at?',
      a: '300 DPI for the paper presets: the pixel size is millimetres divided by 25.4, times 300, and the math is printed beside every preset. The 1080 square is a feed export, not a print size, and the page labels it that way.',
    },
    {
      q: 'Does the backdrop image get uploaded anywhere?',
      a: 'No. The image is picked from your device, decoded in memory, drawn on your own canvas, and never leaves the tab. Nothing uploads and nothing stores, which is also why reloading the page clears the tray.',
    },
    {
      q: 'How do I print the poster?',
      a: 'The print button hands the rendered poster to your browser\u2019s own print dialog, where the PDF option lives. Choose the paper size you designed for and the margins your printer offers; the canvas already carries the real dimensions.',
    },
    {
      q: 'Why is there no save or draft here?',
      a: 'On purpose. Image work does not belong in localStorage, so the tool keeps no key at all: reload resets the panel, and the page says so instead of pretending to remember. Type the headline again; it takes a minute.',
    },
  ],
  'landing-page': [
    {
      q: 'Where does the finished page live?',
      a: 'Wherever you put it: the export is one standalone HTML file with inline styles, and you drop it on GitHub Pages, Netlify, any static host, or open it straight from disk. There is no hosting here and no account; the file is the site.',
    },
    {
      q: 'Does the exported page carry JavaScript?',
      a: 'None. Inline styles, real anchors with rel=noopener, and no external requests. Everything you typed is escaped into the export, so a headline containing script tags arrives as text and not executable markup.',
    },
    {
      q: 'Can the page collect form submissions?',
      a: 'No, and the page is built to say so honestly: this tool builds the one-pager and its CTA links out. If you need a form that ships its own honesty inside the file, Form Builder is the neighbor that owns that job.',
    },
    {
      q: 'Is this different from Bio Page Builder?',
      a: 'Yes, and the distinction is on purpose: Bio Page Builder is the personal links page, one name and twelve links. Landing Page Builder is the product one-pager: hero, features, proof, call to action.',
    },
  ],
  'certificate-studio': [
    {
      q: 'How does the batch mode work?',
      a: 'Paste the names one per line (up to 100, the cap is named), press Render batch, and step through the recipients with the arrows: each name renders the same document, with a per-name PNG download and a Print all that lays one certificate per landscape sheet.',
    },
    {
      q: 'How do I get a PDF?',
      a: 'Through your browser\u2019s own print dialog: the print view lays the sheets out at A4 landscape and the PDF option does the rest. There is no second PDF engine here to disagree with your printer.',
    },
    {
      q: 'What is stored about the recipients?',
      a: 'The field text only, in this browser under kontivo-certificate-v1. Images are never stored, the roster never uploads, and Clear everything deletes the fields and the roster together.',
    },
    {
      q: 'Are the borders and the seal images?',
      a: 'No. Every border style, the title flourish and the seal are drawn with canvas paths at the same 300 DPI the export uses, so nothing pixelates and nothing external loads.',
    },
  ],
  'wireframe-studio': [
    {
      q: 'Why is everything grayscale?',
      a: 'On purpose. Lo-fi wireframes answer questions about layout and flow; color answers questions that come later, and gray keeps the conversation honest. The one accent lives in the editor\u2019s selection outline, not on the board.',
    },
    {
      q: 'What do the exports look like?',
      a: 'SVG first: crisp vectors that scale to any size, generated from the same geometry the screen draws. PNG at 2x rides along for dropping into docs. One geometry model serializes to both, so the exports cannot drift from each other.',
    },
    {
      q: 'How many screens can one board hold?',
      a: 'Up to eight frames as tabs, each with its own shapes and label. A small flow fits on one board; the cap is named because an honest limit beats a surprise.',
    },
    {
      q: 'How is this different from Flowchart Maker?',
      a: 'Flowchart Maker models logic: decisions, loops, the shapes an algorithm wears. Wireframe Studio models screens: nav bars, buttons, image boxes, the boxes an interface wears. One is the plan of the code; the other is the plan of the UI.',
    },
  ],

  // ---- Q20 batch FAQs (the long-form five: the book file, the screenplay,
  // the schema drawing, the specimen sheet, the email issue) ----
  'book-builder': [
    {
      q: 'Where does the exported book run?',
      a: 'Anywhere a file opens: the export is one standalone HTML document with the styles inline and zero JavaScript — the cover, a table of contents built from your own chapter titles, and chapters linked with ordinary anchors. It works from disk, a USB stick, or any static host.',
    },
    {
      q: 'How do I get a PDF of the book?',
      a: 'The print button lays out the cover, the contents and one chapter per page, then opens your browser\u2019s own dialog, where “Save as PDF” does the rest. Long chapters flow across pages the way books do.',
    },
    {
      q: 'How many chapters can a book hold?',
      a: 'Sixty, and each body stops at 20,000 characters — both caps are named on the page when they bind. A blank line in the body is the paragraph break; there is no markup syntax to learn.',
    },
    {
      q: 'What is the difference between this and Markdown Studio?',
      a: 'Markdown Studio owns the single document, and the EPUB Reader reads other people\u2019s packages. Book Builder owns the multi-chapter book as one file you build: cover metadata, an ordered chapter list, the contents page generated from your titles.',
    },
  ],
  'screenplay-studio': [
    {
      q: 'Does the output follow the industry layout?',
      a: 'The renderer implements the trade\u2019s geometry: Courier at twelve points, a one-and-a-half-inch left margin, character cues and dialogue indented as readers expect, and a page estimate at fifty-five lines. The export carries the print stylesheet, so the browser\u2019s own dialog produces it on US Letter.',
    },
    {
      q: 'What is the Fountain export for?',
      a: 'Fountain is the plain-text interchange that Fountain-aware writing apps open. The export carries your title page as key-value header lines and the script in Fountain\u2019s conventions — uppercase cues, parentheticals in parentheses, forced transitions — so the draft is not locked inside this tool.',
    },
    {
      q: 'Is the page count exact?',
      a: 'It is an estimate, and the page says so: the arithmetic wraps each block at the widths Courier actually gives and divides by fifty-five lines. It is the same math a producer does by eye, not a typesetting engine\u2019s promise.',
    },
    {
      q: 'How is this different from Markdown Studio?',
      a: 'Markdown Studio treats text as text. Screenplay Studio knows what a screenplay is: four block types with the industry\u2019s own layout, a title page, and exports that speak the format the trade ships.',
    },
  ],
  'schema-studio': [
    {
      q: 'What do the three exports contain?',
      a: 'SQL create statements in your chosen dialect (SQLite, PostgreSQL or MySQL) with keys, constraints and foreign keys carried as drawn; an SVG diagram that scales to any size; and the JSON model for backup. All three come from the same table data the board draws.',
    },
    {
      q: 'Can I run the SQL directly on my database?',
      a: 'Treat it as a starting point, not a migration tool: identifiers are sanitized to what SQL accepts (the changes are named on the page), auto-increment maps to each engine\u2019s own words, and types pass through as written. Verify against your engine before running anything.',
    },
    {
      q: 'Is there auto-layout?',
      a: 'No, on purpose and stated: you drag the tables where you want them and the positions persist with the schema. A rearrange you did not ask for is a lie about where things are — the foreign-key lines redraw as you move boxes, so the drawing never drifts from the structure.',
    },
    {
      q: 'How is this different from SQL Playground or JSON Schema Tool?',
      a: 'SQL Playground runs queries, SQL Formatter tidies text, and JSON Schema Tool validates payloads. Schema Studio designs the database before any of those touch it: tables, columns, primary and foreign keys, drawn and exportable.',
    },
  ],
  'type-specimen': [
    {
      q: 'What happens to my font file when I upload it?',
      a: 'It is read on your device and loaded through the browser\u2019s own FontFace API. It never uploads anywhere, and it deliberately does not persist between visits — font binaries do not belong in localStorage, so the file re-loads per session and the page says so instead of pretending to remember.',
    },
    {
      q: 'What is on the sheet?',
      a: 'A real specimen sheet: the family name set large, a waterfall from ten to seventy-two points, a paragraph at reading size, a glyph grid of letters, digits and punctuation, and a pairing strip where a second face sets the body under the subject\u2019s headline.',
    },
    {
      q: 'Why is there no SVG export?',
      a: 'On purpose, and the page says why: an SVG of text ships the letter shapes only if the reader owns the font, so an SVG export would quietly promise something it cannot deliver. The 2x PNG is drawn by the same canvas renderer as the preview, so the sheet you look at is the sheet you get.',
    },
    {
      q: 'Which system fonts can I pick from?',
      a: 'A curated list of stacks the browser can actually produce — system sans, serif and mono plus named families like Georgia and Helvetica. What renders is what your device has; the honest note about platform variance sits under the sheet.',
    },
  ],
  'newsletter-builder': [
    {
      q: 'Why tables and inline styles?',
      a: 'Because that is what mail clients actually render: Gmail strips <style> blocks, Outlook freezes at modern layouts, and JavaScript does not run at all. Every block the builder emits is table rows with the styles written inline on the cells, at the 600-pixel width mail clients give.',
    },
    {
      q: 'How do I send the newsletter?',
      a: 'The copy action puts exactly the table markup a mail service wants as the HTML part on your clipboard — paste it into your service\u2019s own HTML editor and send from there. The tool does not send anything itself, and the page says so: sending needs an account with a service, and building the HTML is the part a browser can do honestly.',
    },
    {
      q: 'Why do my links have to be https?',
      a: 'The builder validates every link and image URL and refuses anything that is not https, with the reason named where you type: http images break on modern clients and javascript: links never worked in email. Images must be hosted somewhere public — there is no upload here.',
    },
    {
      q: 'What is the difference between this and Landing Page Builder?',
      a: 'Landing Page Builder owns the product web page, where any CSS a browser understands is fair game. Email Newsletter Builder owns the issue that survives the inbox, where the format is tables, inline styles and nothing clever. AI Email Assistant writes the words of a reply; this one builds the campaign.',
    },
  ],

  // ---- Q21 batch FAQs (the plan-before-the-thing five: the API contract,
  // the floor plan, the storyboard, the itinerary, the catalog) ----
  'api-spec': [
    {
      q: 'Does this send any requests to my API?',
      a: 'Never, and the page says so: designing is the job, firing is API Tester\u2019s. The spec is edited, previewed and exported entirely in this tab — the base URL and the examples are text, not traffic, and nothing here touches the network.',
    },
    {
      q: 'Which OpenAPI version does the export use?',
      a: '3.0.3, written by a hand-rolled serializer with no yaml dependency: quoted strings, block scalars for multi-line text, and status codes as the string keys the spec expects. The same object downloads as JSON if your pipeline prefers it, and rows with an invalid status are flagged and skipped, never faked into the file.',
    },
    {
      q: 'Can I paste the YAML into Swagger tools?',
      a: 'Yes — the export is standard OpenAPI 3.0.3, so the Swagger Editor, code generators and docs generators read it as their own. The docs page is a separate export: one HTML file with inline styles and zero JavaScript that opens from disk or any static host.',
    },
    {
      q: 'How is this different from API Tester?',
      a: 'API Tester sends a real request and shows what came back; this studio designs the contract before anything exists to test. One checks the delivery, the other writes the promise — and JSON Schema Tool validates payloads, Schema Studio draws the database, so each bench neighbor keeps its own job.',
    },
  ],
  'floor-plan': [
    {
      q: 'How accurate are the dimensions?',
      a: 'The math is honest: everything is stored and computed in centimeters, the snap is 10 cm, and the SVG export is true to scale — one unit is one centimeter — with a scale bar drawn in the corner. What your printer produces at what size is up to the paper, which is exactly why the scale bar is there: check it with a ruler.',
    },
    {
      q: 'Where do the furniture dimensions come from?',
      a: 'Real standard sizes — the numbers catalogs quote: a bed 160 \u00d7 200, a sofa 220 \u00d7 90, a bathtub 170 \u00d7 75. If your actual furniture differs, place the closest piece and the live readout still tells you exactly what you claimed, which is the honest version of planning a room.',
    },
    {
      q: 'What does the overlap warning mean?',
      a: 'When two pieces\u2019 rotated footprints intersect, both tint amber and a count shows beside the board. Rugs are exempt because rugs sit on things, and the door and window strips are exempt because they mount on walls — the exemption is stated on the page where it happens.',
    },
    {
      q: 'How is this different from Wireframe Studio?',
      a: 'Wireframe Studio draws UI screens in pixels; this draws a physical room in meters. One plans the interface, the other plans where the desk actually fits — and Schema Studio draws databases, so each drawn-plan tool keeps its own geometry.',
    },
  ],
  'storyboard': [
    {
      q: 'Can I paint detailed frames?',
      a: 'No, and the page is upfront about it: the sketches are line drawings — pencil, three inks, line widths, undo — not paintings. A board\u2019s job is composition and continuity before the shoot, so strokes stay simple and the frame holds at most two hundred of them, named when it binds.',
    },
    {
      q: 'Why vector strokes instead of an image per panel?',
      a: 'Vectors redraw at any size — preview, export and print all drink from the same coordinates — and they keep the storage small enough to survive one browser key. Images would bloat the save and blur when printed; a stroke redraws crisp at every size.',
    },
    {
      q: 'What do the export and the print path carry?',
      a: 'One standalone HTML contact sheet with zero JavaScript — the scene name, the panel count, the total runtime, every sketch redrawn as an inline SVG polyline — and a print path that lays the board across A4 landscape pages through your browser\u2019s own dialog, which does the PDF.',
    },
    {
      q: 'How is this different from Screenplay Studio?',
      a: 'Screenplay Studio owns the words; this owns the shots. The script says what happens, the board says what the camera sees — shot sizes, moves, durations — and the two sit next to each other on purpose, not one tool pretending to be both.',
    },
  ],
  'itinerary': [
    {
      q: 'Can I link maps or booking pages?',
      a: 'Any https page: the link renders only after validation, with rel set so it opens safely, and a refused URL names the reason where you type. Nothing is embedded, though — an offline trip document cannot fetch maps, so the link is a door, not a window.',
    },
    {
      q: 'How does the budget math work?',
      a: 'Every stop can carry an optional cost and a category — travel, food, stay, see, other. The math adds the numbers you typed in one currency: per-day totals, the trip total, and a by-category breakdown, shown beside the plan and carried into the export. No conversion and no tax logic; days without costs simply show none.',
    },
    {
      q: 'Why is the stop time a free-text field?',
      a: 'Because trips are not timetable-precise: \u201cmorning\u201d, \u201c09:30\u201d and \u201cafter the ferry\u201d are all honest answers, and a picker would force a precision the plan does not have. You type exactly what you mean and the document prints exactly that.',
    },
    {
      q: 'How is this different from Event Planner?',
      a: 'Event Planner holds one event\u2019s whole dashboard — one day, one venue. This lays out many days of a trip, each with its own stops and costs, and hands you a document at the end. Calendar Link turns a single event into an .ics; Project Planner sequences work, not holidays.',
    },
  ],
  'product-catalog': [
    {
      q: 'Where do product images live?',
      a: 'They are https links to hosts you already use — the catalog references them, nothing is uploaded here. A URL that is not https is refused where you type with the reason named, and alt text is required whenever an image is present, because a catalog without alt text is a catalog half its readers cannot see.',
    },
    {
      q: 'What happens to items without an image?',
      a: 'They get an honest empty frame — the sample catalog shows one on purpose — never a stock placeholder pretending to be your product. The frame carries the item\u2019s name and price, and the export keeps the same honesty.',
    },
    {
      q: 'Can buyers filter or order from the file?',
      a: 'No, and the export says it carries no script: the catalog is a document — a category index with anchor links and item cards — not a shop. Ordering needs your own checkout; showing the whole line on pages a buyer can flip through or print is what this does.',
    },
    {
      q: 'How is this different from Landing Page Builder?',
      a: 'Landing Page Builder sells one product on one page; this lays out the whole line — up to thirty-six items with prices, categories and spec lines — as a catalog. Invoice, Quotation and Purchase Order remain the single-paperwork neighbors; Inventory Manager tracks stock, this shows the shelf.',
    },
  ],

  // ---- Q22 batch FAQs (the life-admin five: the seating chart, the family
  // tree, the meal plan, the workout week, the content month) ----
  'seating-chart': [
    {
      q: 'How do I move a table on the board?',
      a: 'Pointer drag: press a table and pull — the move snaps to a 10-pixel grid and stays inside the board. Click a table to select it, and the tray beside the board offers every unseated guest as one-click assignments; each seated card carries an unseat control, so fixing a mistake is one click, not a rebuild.',
    },
    {
      q: 'What happens when a table is over capacity?',
      a: 'Nothing is hidden and nothing is blocked: the table\u2019s row and its board card flag amber (seated 9 of 8), the banner names the offending tables, and the export carries the same numbers — because a plan that quietly lies about chairs is worse than one that shows the squeeze and lets you fix it.',
    },
    {
      q: 'Can I paste my guest list in bulk?',
      a: 'Yes — paste comma- or newline-separated names and each becomes a guest row, up to the 120-guest cap; the toast says how many landed and how many the cap refused. Groups stay free text (\u201Cbride\u2019s side\u201D, \u201Cwork\u201D) and get stable color dots, so the chart reads at a glance.',
    },
    {
      q: 'What do the exports contain?',
      a: 'Three ways out: the board as a true-scale SVG download, one standalone HTML file with the board plus a guest directory table and a footer that says it carries zero JavaScript, and the print path on A4 landscape — the browser\u2019s own dialog turns that into the PDF. The chart persists under kontivo-seating-v1 in this browser only.',
    },
  ],
  'family-tree': [
    {
      q: 'Can the tree loop back on itself?',
      a: 'No, and the refusal is named: choosing a parent who would make someone their own ancestor is refused with the reason in the toast — the layout walks the parent graph before accepting a link, so generation numbers stay meaningful. One person, one parent slot per reference; duplicated slots are refused too.',
    },
    {
      q: 'How are generations decided?',
      a: 'By arithmetic, not by hand: a person\u2019s generation is the longest distance up to a root ancestor, roots sit in Generation 1, and bands lay out oldest-first with birth-year ordering where years parse. The layout recomputes on every edit, so the drawing never disagrees with the links.',
    },
    {
      q: 'What about half-siblings, adoptions, second marriages?',
      a: 'The model is honest about being small: at most two parent references per person, biological links by convention, and everything beyond that — adoptions, godparents, the aunt who raised you — belongs in the free-text note, which renders on the card and in the person directory. The page says this rather than pretending the boxes cover every family.',
    },
    {
      q: 'What do the exports contain?',
      a: 'The tree as a true-to-layout SVG download, one standalone HTML file with the tree plus a person directory (name, generation, born, died, parents, note) and a zero-JavaScript footer, and the print path on A4 landscape. Missing years print as blank, never invented; the tree persists under kontivo-family-tree-v1 in this browser only.',
    },
  ],
  'meal-plan': [
    {
      q: 'How does the grocery list add things up?',
      a: 'Every assigned slot scales its recipe\u2019s ingredients by servings \u00f7 base servings, then lines merge by item and unit across the week with parseable quantities summed — \u201C2\u201D on Monday plus \u201C1\u00BD\u201D on Thursday reads \u201C3\u00BD\u201D. Quantities that do not parse (\u201Cto taste\u201D) are never turned into numbers: they list verbatim and the line is flagged \u201Cqty as written\u201D.',
    },
    {
      q: 'Which fractions does the scaler understand?',
      a: 'Plain decimals, \u201C1/2\u201D, mixed numbers like \u201C1 \u00BD\u201D, and the vulgar glyphs \u00BD \u00BC \u00BE \u2153 \u2154 \u215B. Scaled results re-emit cleanly — integers as integers, clean halves, thirds and quarters as glyphs — and anything outside the \u00d7\u00bc\u2013\u00d724 serving range simply cannot happen, because servings are capped.',
    },
    {
      q: 'Does the plan decide what I should eat?',
      a: 'No — the six aisles, the six sample recipes and the empty slots are scaffolding, not advice. Nothing here counts calories or nutrients; the math is multiplication for scaling and addition for the grocery list, and the page says so instead of dressing it up as nutrition.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with the plan header, the week grid, the recipe cards and the grocery list grouped by aisle, a footer that says it carries zero JavaScript, and the print path on A4 portrait. The plan persists under kontivo-meal-plan-v1 in this browser only.',
    },
  ],
  'workout-plan': [
    {
      q: 'Does it tell me how many sets I should do?',
      a: 'Never, and the volume card says so in its own caption: what it counts is what you built — sets per muscle group, total sets, total exercises, rest days — printed as arithmetic. Prescribing volume is your coach\u2019s job or yours; a tool that dressed a count as a recommendation would be guessing with a straight face.',
    },
    {
      q: 'How do I use the exercise library?',
      a: 'The chip tray holds thirty-six movements grouped by chest, back, legs, shoulders, arms, core and other, filterable by group; clicking a chip inserts it into the selected day with three sets, 8\u201312 reps and 90-second rest as defaults. Typing your own name is always allowed — the library is a shortcut, not a gate.',
    },
    {
      q: 'Why are the days fixed at seven?',
      a: 'Because the week is the unit programs are argued about in: seven days always exist, and a rest day is real — it renders as rest everywhere, never faked into activity. Fill the days you train, leave the rest honest, and the volume math still adds up.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with the plan header, the week overview, every day\u2019s exercise table and the volume table, a footer that says it carries zero JavaScript, and the print path with one day per page on A4 portrait. The plan persists under kontivo-workout-plan-v1 in this browser only.',
    },
  ],
  'content-calendar': [
    {
      q: 'Does this post to Instagram or schedule anywhere?',
      a: 'No, and the page says it plainly: \u201Cpublished\u201D is a status you set by hand, not an API call. The calendar stores what you type, filters what you see and exports what you built — the actual posting stays in whichever platform app you already use.',
    },
    {
      q: 'What happens to posts beyond the chosen month length?',
      a: 'They stay in your data and are flagged \u201Cbeyond the month\u201D — never silently dropped — so switching a 30-day month to 31 does not lose anything, and shrinking it shows you exactly which posts now sit past the edge. The board, the rows and the export all carry the same flag.',
    },
    {
      q: 'How do the filters work?',
      a: 'View-only, on purpose: the platform and status filters change what the board shows and count what is hidden, but the data underneath never moves — clear the filter and everything is where you left it. The caption distinguishes \u201Cnothing planned\u201D from \u201Chidden by filter\u201D so an empty cell never lies.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with the month header, the month grid, a platform index, every post card — caption, hashtags and only https-valid links — and the pipeline counts, a footer that says it carries zero JavaScript, and the print path on A4 landscape. The month persists under kontivo-content-calendar-v1 in this browser only.',
    },
  ],
  // ---- Q23 batch FAQs (the running-record five: the story bible, the
  // roster, the syllabus, the home inventory, the baby log) ----
  'story-bible': [
    {
      q: 'How is the cast web drawn?',
      a: 'One stated ring: every character one node on a circle, drawn alphabetically, with one arrow per relationship pointing from \u2192 to and node fill painted in the role\u2019s dot color. No auto-layout on purpose \u2014 the drawing says it is a ring rather than pretending to see structure in your story.',
    },
    {
      q: 'What happens when I delete a character?',
      a: 'The lines that pointed at them go too, and the toast says how many \u2014 the same honesty as unseating guests. A line drawn from someone to themselves is refused outright, with the reason named; a note on their card carries that thought instead.',
    },
    {
      q: 'Why are duplicate names flagged instead of blocked?',
      a: 'Because twins, recasts and two Sols exist: the banner counts the duplicates and names them, and the export carries the same flag \u2014 rename one and the flag clears. A tool that silently merged them would be editing your cast behind your back.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the cast web as inline SVG, a dossier per character with their ties listed by direction (incoming and outgoing, never merged), the relationship table, the places and the timeline, plus the print path on A4 portrait. The bible persists under kontivo-story-bible-v1 in this browser only.',
    },
  ],
  'roster': [
    {
      q: 'What counts as the hours for a shift?',
      a: 'Only what parses: \u201C09:00\u201D, \u201C6 am\u201D, noon and midnight all work, an end earlier than the start counts across midnight, and \u201Cnight\u201D stays verbatim \u2014 printed \u201Cas written\u201D, excluded from the hour math, named in the conflicts list. A tool that guessed would be making up your payroll.',
    },
    {
      q: 'How are double-bookings found?',
      a: 'Arithmetic: the same person with two overlapping shifts on the same day flags amber, with both shifts named in the conflicts list \u2014 counted, never blocked. Weekly hours are also summed per person against their optional cap, and passing it is flagged the same way.',
    },
    {
      q: 'What happens when I remove a person?',
      a: 'Their shifts go open instead of disappearing \u2014 the toast says how many \u2014 because the work someone planned is not deleted by a picker. Open shifts count in the banner and print as open, so Friday\u2019s gap is visible before the week starts, not after.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header with the week day by day (closed days named as closed), the hours table against the caps, the conflicts list, and the print path on A4 landscape. The roster persists under kontivo-roster-v1 in this browser only.',
    },
  ],
  'syllabus': [
    {
      q: 'What if my assessment weights don\u2019t sum to 100%?',
      a: 'The banner says so honestly \u2014 \u201Csums to 95% \u00B7 5% open\u201D or \u201Csums to 110% \u00B7 10% over\u201D \u2014 flagged amber, counted, never silently rebalanced. A blank weight stays blank and a word stays verbatim; closing the scale is your call, and the export carries the same numbers.',
    },
    {
      q: 'How many weeks does a course get?',
      a: 'Up to sixteen, added and removed freely: a summer intensive with six and a full term with sixteen both fit. Weeks print in row order and rows swap whole \u2014 label, topic, readings and note travel together \u2014 so a week that moves prints where you moved it.',
    },
    {
      q: 'What does the grading scale check?',
      a: 'Order, nothing else: five bands editable in place \u2014 the scale is the course\u2019s own, not this tool\u2019s opinion \u2014 and cutoffs that parse must walk strictly downward. A band that climbs above the one before it is flagged with both names, never silently fixed.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header with the course\u2019s facts and description, the week-by-week with its readings, the assessment table with its sum line, the grading bands, and the print path on A4 portrait. The syllabus persists under kontivo-syllabus-v1 in this browser only.',
    },
  ],
  'home-inventory': [
    {
      q: 'How are values parsed?',
      a: 'As plain numbers: currency symbols, thousands commas and spaces are stripped, so \u201C\u00A31,250.50\u201D parses cleanly. The European \u201C1.250,50\u201D refuses politely \u2014 it counts as written rather than silently reading as 1.25 \u2014 and words stay verbatim. A blank value stays blank: counted, never priced for you.',
    },
    {
      q: 'What happens to items when I delete a room?',
      a: 'They move to \u201Cno room yet\u201D instead of vanishing, and the toast says how many \u2014 the hallway bike and the shed things belong on the list even when no room covers them, and they count in the grand total either way.',
    },
    {
      q: 'What currency does the total use?',
      a: 'Whatever you typed \u2014 the list converts nothing and says so. The grand total is arithmetic over the parsed values, printed with per-room subtotals beside it; what your things are worth is your call, the list just adds honestly.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, one room section per page with item tables and subtotals, the no-room items, the grand total band, and the print path on A4 portrait. The inventory persists under kontivo-home-inventory-v1 in this browser only.',
    },
  ],
  'baby-log': [
    {
      q: 'What if I don\u2019t know the exact time?',
      a: 'Write what you know: \u201Cafter the bath\u201D stays verbatim, counted as written, and the gap math sits it out and says so. Parsed times \u2014 \u201C03:40\u201D, \u201C6 am\u201D, noon \u2014 feed the interval arithmetic; a tool that guessed would be inventing your night.',
    },
    {
      q: 'How are the gaps computed?',
      a: 'Between consecutive entries of the same kind whose times both parse \u2014 \u201Cfeed 09:40 \u2192 12:15 = 2 h 35 m\u201D \u2014 printed as arithmetic. A pair whose times go backward is skipped and named, never silently bent into a positive number.',
    },
    {
      q: 'Does it tell me how often the baby should feed?',
      a: 'Never, and the page says so twice: this is arithmetic over what you typed, not advice \u2014 what a feed or a nap should be is your midwife\u2019s, your doctor\u2019s, or your own call. The counts and gaps describe the day; they never prescribe the next one.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the day in order with every entry\u2019s time, kind, detail and note, the counts table, the gaps list, and the print path on A4 portrait. The log persists under kontivo-baby-log-v1 in this browser only.',
    },
  ],
  'habit-tracker': [
    {
      q: 'What breaks a streak?',
      a: 'A missed day, and only a missed day. The rule is stated on the page in one sentence: a streak is consecutive done days, a missed day breaks it, and a blank day neither breaks nor extends it \u2014 a blank is a day off, not a failure, and the tally never invents a done day to keep a streak alive.',
    },
    {
      q: 'What does \u201Cso far\u201D mean on the tallies?',
      a: 'In the current month, the counts and the current streak run through today \u2014 the rest of the month has not happened yet, and the sheet does not pretend otherwise. A past month counts all of its days. Both cases are stated once on the page and honored everywhere the numbers print.',
    },
    {
      q: 'What happens to a habit\u2019s marks when I delete it?',
      a: 'They go with it, and the toast says how many marked days were erased \u2014 the grid never keeps orphan dots pointing at a habit that no longer exists. If you want the month on record first, export the HTML or the JSON before you delete.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the month grid as a table (dot for done, x for missed, \u00B7 for blank), the per-habit tallies with the streak rule printed above them, and the print path on A4 landscape. The sheet persists under kontivo-habits-v1 in this browser only.',
    },
  ],
  'subscription-tracker': [
    {
      q: 'How is the weekly cycle converted?',
      a: 'Weekly amounts multiply by 52 and divide by 12, and the page says why: the calendar has 52 weeks, not 48 \u2014 counting a month as four weeks is a rounding lie that hides real money. Quarterly divides by 3, yearly by 12, monthly as-is; the yearly equivalent is the monthly one times twelve.',
    },
    {
      q: 'What happens to amounts that do not parse?',
      a: 'They stay verbatim, flagged amber, counted \u2014 never summed. \u201CVaries \u2014 winter months\u201D is a fact about your billing, not a number the list may guess, so the totals count only parsed amounts and the banner names how many rows sat out.',
    },
    {
      q: 'Does cancelling delete a subscription?',
      a: 'No \u2014 cancelling is a toggle. The row stays listed, sits out of every total, and the toast says so: cancelled things are part of the year\u2019s story and often come back. Deleting is a separate, deliberate act.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the totals band with the as-written count, the active table with due-soon flags, the cancelled section, and the print path on A4 portrait. The list persists under kontivo-subscriptions-v1 in this browser only.',
    },
  ],
  'vehicle-log': [
    {
      q: 'How are dates and odometer readings parsed?',
      a: 'As honest text: \u201C2026-01-14\u201D and \u201CJan 14\u201D (no year means this year) feed the gap math, while \u201Csometime in the rains\u201D stays verbatim and counts as written. Odometer strips commas so \u201C142,500\u201D works; \u201Cunknown\u201D stays a word, never a guessed number.',
    },
    {
      q: 'What is the \u201C9 months between services\u201D line?',
      a: 'The gap between consecutive same-kind entries whose dates both parse \u2014 arithmetic over what you logged. A pair whose dates run backward is skipped and named, never silently bent into a positive number, and entries with unparseable dates sit out of the gaps list.',
    },
    {
      q: 'Does it tell me when the next service is due?',
      a: 'Never, and the page says so plainly: this is arithmetic over what you typed, not maintenance advice \u2014 what is due next is your manual\u2019s call. The log shows what happened and the honest gaps between services; the schedule stays yours.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: a section per vehicle \u2014 its line, the entries as typed, the totals band with spend, per-kind counts and the odometer span, and the gaps list \u2014 plus the print path with one vehicle per A4 portrait page. Persists under kontivo-vehicle-log-v1.',
    },
  ],
  'attendance': [
    {
      q: 'How are the percentages computed?',
      a: 'Under one rule, printed above the tallies in the panel and in the export: present and late count as attended; excused and absent do not; a day not yet taken sits out of both sides \u2014 a blank is not a miss. Percentage is attended \u00F7 taken \u00D7 100, rounded to whole, and days-taken is per person.',
    },
    {
      q: 'Why is late counted as attended?',
      a: 'Because the rule is printed, not hidden: showing up late is showing up. If your register means otherwise, the marks still say it \u2014 the late column is counted separately in every tally, so you can read the stricter number straight off the table.',
    },
    {
      q: 'What happens to marks when I delete a person or a date?',
      a: 'They go together, and the toast says how many cells were cleared \u2014 the grid never keeps marks pointing at a person or a date that no longer exists. Both deletes are named, and the whole register still moves as JSON if you want a backup first.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the grid as a table with the mark letters, the stated rule above the full tally table \u2014 present, late, excused, absent, taken, attended, percent \u2014 and the print path on A4 landscape. Persists under kontivo-attendance-v1.',
    },
  ],
  'job-applications': [
    {
      q: 'What are the five statuses?',
      a: 'Saved, applied, interview, offer, closed \u2014 fixed, in that order, each with its constant dot. The pipeline line (\u201Csaved 4 \u00B7 applied 18 \u00B7 interviewing 3 \u00B7 offers 1 \u00B7 closed 9\u201D) is counted from the data on every render and never stored, so it cannot drift from the board.',
    },
    {
      q: 'Why does one application show a dash instead of days-since?',
      a: 'Because its applied-on date does not parse \u2014 \u201Cearly December\u201D stays verbatim and the arithmetic refuses to guess which day it means. Parsed dates print \u201C21 days\u201D honestly; a date that parses into the future says so too. As-written is counted, never invented.',
    },
    {
      q: 'What lands on the follow-up watchlist?',
      a: 'Rows whose parsed follow-up date falls within the next seven days, today included \u2014 highlighted in your manual row order, never reordered. \u201CCall HR Friday\u201D stays verbatim and sits out, and the banner says how many did. When to follow up is your call; the watchlist only points.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the pipeline band, the flags, the watchlist, and the five status sections with every field as typed \u2014 links render as anchors only when they validate as https. Persists under kontivo-job-apps-v1 in this browser only.',
    },
  ],
  'garden-bed': [
    {
      q: 'How is the \u201Cfits ~N by spacing\u201D number computed?',
      a: 'Floor(area \u00F7 spacing\u00B2), printed only when the bed\u2019s width, length and the plant\u2019s spacing all parse \u2014 arithmetic, never a recommendation. A bed with no measured area prints a dash and keeps the values as written; a tool that guessed would be inventing your garden.',
    },
    {
      q: 'How do the companion flags work?',
      a: 'A fixed table of twelve well-known pairings \u2014 tomato and potato avoid, tomato and basil good \u2014 checked between plants sharing a bed. Avoid pairs flag amber with the reason; good pairs print as a small note. Pairs key off exact library names, the page says so, and nothing is ever blocked \u2014 flagged, counted, your call.',
    },
    {
      q: 'What happens to a bed\u2019s plants when I delete it?',
      a: 'They go with it, and the toast says how many \u2014 the sheet never keeps plants pointing at a bed that no longer exists. If you want the season on record first, export the HTML or the JSON before you delete.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, one section per bed with the plant table, the companion notes and flags, the 12-month sow/harvest strips, and the print path on A4 landscape \u2014 beds need the width. Persists under kontivo-garden-v1 in this browser only.',
    },
  ],
  'medication-log': [
    {
      q: 'How is \u201Cabout N days left\u201D computed?',
      a: 'Floor(supply \u00F7 the number of time slots written) \u2014 30 tablets at twice a day prints \u201Cabout 15 days left at the times written\u201D. A supply with no slots, or no supply at all, prints a dash: nothing rounds up and nothing invents a schedule the sheet cannot see.',
    },
    {
      q: 'What if my medicine doesn\u2019t have fixed times?',
      a: 'Then it has no slots to tap and every mark cell prints a dash \u2014 the as-needed inhaler sits honestly beside the scheduled ones. Write the pattern in the instructions line instead; \u201Cas needed\u201D is a valid way to keep a medicine here.',
    },
    {
      q: 'Is this medical advice?',
      a: 'Never, and the page says so twice: this is arithmetic over what you tapped \u2014 what counts as taken is your call, a skipped slot is a deliberate skip, not a failure, and the sheet never judges. Doses, schedules and changes belong to your doctor or pharmacist; the log just remembers what happened.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the medicines table with doses, slots, instructions and the refill math, the mark window with taken and skipped, and the print path on A4 portrait. Persists under kontivo-meds-v1 in this browser only.',
    },
  ],
  'release-notes': [
    {
      q: 'What are the five entry kinds?',
      a: 'Added, fixed, changed, removed and known \u2014 known being known issues. Each keeps a constant dot color across the editor, the preview, the export and the printout, and the counts band per release is computed from the data on every render, never stored, so it cannot drift from the entries.',
    },
    {
      q: 'Does it reorder my releases by date?',
      a: 'Never \u2014 manual order rules everywhere: releases and entries move only by the arrows, and dates are free text printed verbatim (\u201CDec 24\u201D stays \u201CDec 24\u201D; \u201Csoon\u201D stays \u201Csoon\u201D). The export groups entries by kind inside a release but keeps your order inside each group.',
    },
    {
      q: 'What does the Markdown export look like?',
      a: '# Product name and the audience line, then ## 1.4.0 \u2014 Dec 24 per release and ### Added through ### Known issues with - bullets inside \u2014 empty categories skipped, your entry order kept. Copy it to the clipboard or download the .md; both come from the same store as the HTML export.',
    },
    {
      q: 'What do the exports contain?',
      a: 'Two files from one store: the standalone HTML with zero JavaScript \u2014 product header, one section per release with kind-grouped entries \u2014 and the Markdown. A JSON export moves the whole document; the print path on A4 portrait keeps one release per page. Persists under kontivo-release-notes-v1.',
    },
  ],
  'data-dictionary': [
    {
      q: 'Does this validate my data against the fields?',
      a: 'No, and the page names what does: the dictionary writes what each field MEANS \u2014 type, allowed values, one sentence of sense \u2014 while JSON Schema Tool validates machines against a schema. Humans read this file; the validator reads the data.',
    },
    {
      q: 'Why are some fields flagged amber?',
      a: 'Three honest counts, never blocks: a duplicate field name inside a dataset, a field whose meaning was never written (\u201Cmeaning not written\u201D prints everywhere it appears), and a type left on \u201Cother\u201D with no allowed-values note \u2014 the loose ends. A dictionary that hides its gaps would be lying about what the team knows.',
    },
    {
      q: 'What does the Markdown export look like?',
      a: '# Collection name, then ## dataset \u2014 one-line description per dataset and one | field | type | allowed | meaning | notes | table inside. Pipes you type are escaped so the table survives, and the owner line lands under the heading. Copy it or download the .md.',
    },
    {
      q: 'What do the exports contain?',
      a: 'Three files from one store: the standalone HTML with zero JavaScript \u2014 one section per dataset with its field table and the amber counts \u2014 the Markdown, and the JSON that moves the whole dictionary. The print path on A4 landscape keeps one dataset per page. Persists under kontivo-data-dictionary-v1.',
    },
  ],
  'label-sheet': [
    {
      q: 'How many labels fit on one page?',
      a: 'Three fixed grids: small 8\u00D75 (40 per A4 page), medium 5\u00D73 (15) and large 3\u00D72 (6). The preview shows page 1 with the page count; the export and the printout spill onto as many pages as needed in row order, and empty cells print as dashed cut-guide frames \u2014 honest emptiness, never a placeholder.',
    },
    {
      q: 'Do the codes still work in the exported file?',
      a: 'Yes \u2014 the export is one HTML file with zero JavaScript, and every QR and barcode is embedded as an inline SVG string generated by the installed qrcode and jsbarcode libraries. Open it from disk on a machine with no internet: the sheet draws and the codes scan.',
    },
    {
      q: 'What happens when a label can\u2019t produce a code?',
      a: 'An honest empty frame and an amber flag with the reason: \u201Cnothing to encode\u201D when the big line is empty, a non-ASCII note for Code 128, an over-length note for QR \u2014 counted in the flags box, never blocking. No placeholder graphic pretends a code exists.',
    },
    {
      q: 'What do the exports contain?',
      a: 'The standalone HTML with zero JavaScript \u2014 title strip, every page of the chosen grid, codes as inline SVG, the footer contact on the last page \u2014 plus a JSON export of the whole sheet. The print path on A4 portrait keeps page breaks off label cells. Persists under kontivo-label-sheet-v1.',
    },
  ],
  gradebook: [
    {
      q: 'How is the average computed?',
      a: '\u03A3(score \u00F7 max \u00D7 weight) \u00F7 \u03A3(weights) over the columns where the mark and the max both parse, with blank weights counting as 1 \u2014 the rule prints above the averages. A blank cell is not graded yet, never a zero, and a column with an unparsable max sits out of the percentage math entirely.',
    },
    {
      q: 'What happens when a score is above the max?',
      a: 'It stays exactly as written and flags amber \u2014 counted, never blocked or corrected. The sheet does not \u201Cfix\u201D a 21 in a /20 column; it prints 21 and flags it, because arithmetic over what you wrote is the only thing this page owns.',
    },
    {
      q: 'What do the flags mean?',
      a: 'Four honest counts, never blocks: duplicate student or assignment names, a score above its max, a blank or unparsable max (that column sits out of the averages), and weights half-written (blanks count as 1). The gradebook still exports and prints with every flag showing.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header with course and term, the grid as a table with the averages column, the class means, the totals band and the flags \u2014 plus a JSON export of the whole gradebook. The print path on A4 landscape keeps student rows whole and repeats the header row. Persists under kontivo-gradebook-v1 in this browser only.',
    },
  ],
  'rent-ledger': [
    {
      q: 'How is the balance computed?',
      a: 'Rent \u00D7 unpaid months, printed only when the rent parses, under the rule stated above the table: the balance counts unpaid months only; partial months print separately and settle by hand. A rent like \u201C6,500 + water, see note\u201D stays verbatim, flags amber, and prints a dash for the balance \u2014 nothing is guessed.',
    },
    {
      q: 'Why free-text months instead of a date picker?',
      a: 'Because a rent book reads \u201CJul 2026\u201D, \u201CDec\u201D, even \u201CDiwali month\u201D \u2014 and the marks matter more than the labels. The columns are whatever you write, in your order, and the arithmetic counts columns and marks, never dates it cannot see.',
    },
    {
      q: 'What lands on the arrears watchlist?',
      a: 'Every tenant with at least one unpaid month, highlighted in your manual row order \u2014 the ledger never reorders. Partial-only tenants are not arrears under the printed rule; the watchlist points, and settling is your call.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, one section per tenant with its mark row and counts, the ledger band and the watchlist \u2014 plus a JSON export of the whole book. The print path on A4 landscape keeps tenant sections whole. Persists under kontivo-rent-ledger-v1 in this browser only.',
    },
  ],
  'lend-borrow': [
    {
      q: 'How do days-out and overdue work?',
      a: 'Days-out prints only where the out date parses (\u201CMar 3\u201D counts, \u201Cbefore the move\u201D prints a dash and stays verbatim). Overdue means a parsed promised-back before today; due soon means within the next seven days, today included. Nothing is invented for a date you did not write.',
    },
    {
      q: 'Does the watchlist reorder my entries?',
      a: 'Never \u2014 it highlights overdue and due-soon entries in your manual row order and that is all. Verbatim promised-backs (\u201Cafter exams\u201D) sit out and are counted (\u201C2 sit out \u2014 dates as written\u201D). The register\u2019s order is yours; the watchlist only points.',
    },
    {
      q: 'What are the amber flags?',
      a: 'Three honest counts, never blocks: the same item and person entered twice, dates that do not parse (kept as written), and a returned entry with no returned-on (\u201Creturned, day not written\u201D). The register exports and prints with every flag showing.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the counts band, the flags, the watchlist, and two sections \u2014 lent out, then borrowed in \u2014 every field as typed. Plus a JSON export that moves the whole register. The print path on A4 portrait. Persists under kontivo-lend-borrow-v1 in this browser only.',
    },
  ],
  'debt-payoff': [
    {
      q: 'How are the months computed?',
      a: 'A floor: balance \u00F7 payment, rounded up, printed as \u201Cabout N months\u201D only when both parse and the payment is not zero \u2014 and the page says what it is not twice: no interest is simulated and no payoff date is promised. Interest is your lender\u2019s math; this is balance \u00F7 payment arithmetic over what you wrote.',
    },
    {
      q: 'What is the difference between the Snowball and Avalanche lenses?',
      a: 'Snowball orders the parsed balances smallest first; Avalanche orders the parsed APRs highest first. Each names a suggested first target \u2014 and neither reorders your ledger, because the rows are yours. Debts with as-written numbers sit out and are counted.',
    },
    {
      q: 'What does the extra-each-month field do?',
      a: 'It sets the pace above the minimums: the combined floor \u201Cat this pace, at least N months\u201D divides the parsed balances by the parsed payments plus the extra. Blank means the plan runs at the minimums \u2014 the stated rule prints beside the field, and the caveat prints in the band and the export.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the debt table exactly as written with the month floors, both strategy lenses, and the totals band with the no-interest sentence \u2014 plus a JSON export of the whole plan. The print path on A4 portrait. Persists under kontivo-debt-payoff-v1 in this browser only.',
    },
  ],
  'test-runs': [
    {
      q: 'How is the pass rate computed?',
      a: 'By the rule printed above the tallies and again in the export: passes \u00F7 (passes + fails). Skip counts separately and a blank sits out of both sides \u2014 a case not yet run in that sweep is not a failure. The rate is computed from the marks on every render, never stored, so it cannot drift.',
    },
    {
      q: 'What is the \u201Cmixed\u201D flag?',
      a: 'A case holding at least one pass AND at least one fail across the runs \u2014 named arithmetic, not a judgment. It prints beside the case so the flaky history is visible where the marks are.',
    },
    {
      q: 'What lands on the watchlist?',
      a: 'The cases that failed the most recent run \u2014 the last column in your manual order \u2014 highlighted in row order, never reordered. When the last run has no marks yet, the watchlist says so in one sentence instead of inventing a list.',
    },
    {
      q: 'What do the exports contain?',
      a: 'One standalone HTML file with zero JavaScript: the header, the grid as a table with the mark letters, the stated rule above the tallies, the per-run counts, the mixed list and the watchlist \u2014 plus a JSON export of the whole ledger. The print path on A4 landscape. Persists under kontivo-test-runs-v1 in this browser only.',
    },
  ],

  // ------------------------------------------------------------- Q27
  currency: [
    {
      q: 'Where do the rates come from?',
      a: 'The endpoint fetches the day\u2019s reference rates from open.er-api.com and ShareOnWeb caches them for six hours, so the day\u2019s visitors share one upstream fetch. The date printed on the result is the truth about how fresh your rate is.',
    },
    {
      q: 'Is the reference rate what my bank gives me?',
      a: 'Usually not. Banks and card networks add their own spread on top of the mid-market reference rate, so treat the converted figure as the honest baseline and expect the real charge to be a little worse.',
    },
    {
      q: 'What happens when the feed is down?',
      a: 'The tool refuses to invent a rate. It switches to a manual mode where you type the rate yourself, and the same arithmetic runs on your number, labeled manual so the two modes never blur.',
    },
    {
      q: 'Why is the cross rate computed through USD?',
      a: 'The feed publishes every currency as units per US dollar, so a EUR to INR rate is computed as INR per USD divided by EUR per USD. The math line on the result shows that division with the real numbers in it.',
    },
  ],
  'income-tax': [
    {
      q: 'Which financial year do these slabs follow?',
      a: 'The published FY 2025-26 (AY 2026-27) rules for individual residents: the new regime\u2019s seven slabs from 0 to 30 percent with the 75,000 rupee standard deduction, and the old regime\u2019s age-aware slabs with the 50,000 deduction and the Chapter VI-A deductions.',
    },
    {
      q: 'Which regime should I pick?',
      a: 'Enter your deductions honestly and the tool computes both regimes on the same numbers and declares the cheaper one with the savings figure. The verdict is arithmetic on your inputs, not a recommendation.',
    },
    {
      q: 'How is the 87A rebate applied?',
      a: 'In the new regime, taxable income up to 12 lakh pays no tax through a rebate of up to 60,000, with marginal relief softening the cliff just above the line. In the old regime the rebate is up to 12,500 at taxable incomes up to 5 lakh. Both print as their own line.',
    },
    {
      q: 'Does the surcharge math include marginal relief?',
      a: 'Yes. When income crosses a surcharge threshold, the relief caps the incremental tax plus surcharge at the income above the threshold, and the tool prints the relief line whenever it is nonzero.',
    },
  ],
  calorie: [
    {
      q: 'Which equation does the BMR use?',
      a: 'Mifflin-St Jeor: 10 times weight in kilograms, plus 6.25 times height in centimeters, minus 5 times age, plus 5 for men or minus 161 for women. The formula line on your result substitutes your own numbers so it can be checked by hand.',
    },
    {
      q: 'What is the difference between BMR and TDEE?',
      a: 'BMR is what your body burns at complete rest. TDEE multiplies it by an activity factor from 1.2 to 1.9, each factor printed with a plain-language note about what it assumes, and that is the number maintenance calories come from.',
    },
    {
      q: 'Are the calorie targets safe to follow?',
      a: 'They are estimates from published equations, not medical advice. A target below 1200 or 1500 kcal depending on sex gets an amber warning, and real intakes deserve a doctor or a dietitian.',
    },
    {
      q: 'How are the macros computed?',
      a: 'At your target calories: carbs and protein at 4 kcal per gram, fat at 9. Pick a preset split or enter your own, and the tool normalizes a custom split that misses 100, stating the scaling it applied.',
    },
  ],
  'passport-photo': [
    {
      q: 'Which sizes does the sheet support?',
      a: '35 by 45 mm (India and Schengen), 51 by 51 mm (US visa), 25 by 35 mm stamp size, and a custom size from 20 to 80 mm. The crop frame locks to the exact aspect ratio of the size you pick.',
    },
    {
      q: 'Will my photo print at 300 dpi?',
      a: 'The tool checks the crop\u2019s source pixels against the millimeter size at the chosen DPI and warns with the exact numbers when the print would be soft. A crisp 35 by 45 at 300 dpi wants about 413 by 531 pixels from your crop.',
    },
    {
      q: 'How do I get the PDF?',
      a: 'Print the sheet and choose Save as PDF in your browser\u2019s print dialog, or download the sheet as a PNG. The print path uses your browser\u2019s engine, so nothing is uploaded.',
    },
    {
      q: 'Are the guides official requirements?',
      a: 'The head oval and crosshair follow the common agency guidance of a head height near 70 to 75 percent of the frame, but each authority publishes its own rules; check the checklist of the office you are applying to.',
    },
  ],
  'word-to-pdf': [
    {
      q: 'How is the PDF produced?',
      a: 'The .docx is read in your tab, converted to clean HTML, laid out on A4 pages and handed to your browser\u2019s print engine, where Save as PDF finishes the job. No upload happens at any point.',
    },
    {
      q: 'What parts of my document survive?',
      a: 'Headings, paragraphs, bold and italics, lists, tables, embedded images and hyperlinks. Multi-column layouts, headers and footers, text boxes, comments and tracked changes do not; the honesty card on the page lists both directions.',
    },
    {
      q: 'Why does the PDF look different from Word?',
      a: 'The conversion keeps content and structure, not Word\u2019s exact fonts and spacing. Your browser supplies the fonts, and A4 margins of 20 by 18 mm frame the pages.',
    },
    {
      q: 'Can it read the old .doc format?',
      a: 'No. The legacy binary .doc predates the format this tool reads; open the file in Word or a free office suite, save it as .docx, and the conversion works.',
    },
  ],

  // The catch-up round: ten older tools whose pages had no structured FAQs
  // of their own. Written against each tool's actual behavior.
  'pdf-page-numbers': [
    {
      q: 'Does stamping page numbers change my original file?',
      a: 'No. The stamped copy is a fresh download written by pdf-lib in your tab, and the file you dropped stays untouched on your device.',
    },
    {
      q: 'Where can the numbers sit on the page?',
      a: 'Six positions: top or bottom, with left, center or right inside each. Margin and text size are set in real PDF points, and the live preview of your own first page shows the stamp before you commit.',
    },
    {
      q: 'What number formats are supported?',
      a: 'Four: plain 1, the dash-framed style, Page 1 of N, and 1/N. You can choose the start count, skip the cover, and cap the stamp at the first N pages.',
    },
    {
      q: 'Does anything upload?',
      a: 'No. The file is read and rewritten entirely in this tab; no server sees it.',
    },
  ],
  'pdf-metadata': [
    {
      q: 'What does my PDF say about itself?',
      a: 'Eight fields are read and shown: title, author, subject, keywords, creator, producer, created and modified, with the page count beside them so you know the file opened whole.',
    },
    {
      q: 'Can I clear the metadata instead of editing it?',
      a: 'Yes. Each field has its own clear button, and one Blank-all switch produces a copy with the info dictionary emptied.',
    },
    {
      q: 'What date format gets written?',
      a: 'Real PDF date strings, produced from a plain date or a full timestamp, so readers like Acrobat and Preview parse them correctly.',
    },
    {
      q: 'Is my original file modified?',
      a: 'No. Save produces a fresh download; the original stays as it was.',
    },
  ],
  'roman-numerals': [
    {
      q: 'What range does the converter cover?',
      a: '1 to 3999, the honest range of standard Roman numerals. Anything outside it is refused with the reason named rather than fudged.',
    },
    {
      q: 'How are invalid numerals handled?',
      a: 'Strictly. VX, IVI, VV and four-of-a-kind runs are refused, and the parsing follows the six subtractive pairs exactly; the rules table sits beside every result.',
    },
    {
      q: 'Can I convert a whole list at once?',
      a: 'Yes. Batch mode takes one value per line and converts each line on its own, reporting errors per line instead of failing the list.',
    },
    {
      q: 'Does it work both ways?',
      a: 'Yes. Numbers to Roman and Roman to numbers, live as you type, with copy buttons on every row.',
    },
  ],
  'transfer-time': [
    {
      q: 'Why does my download take longer than the answer says?',
      a: 'The tool states the caveat itself: the clock is best case. Real throughput varies with congestion, disk and the server on the other end, and protocol overhead is not modeled.',
    },
    {
      q: 'What is the MB-versus-Mb trap?',
      a: 'File sizes are in bytes (MB, GB) while connection speeds are usually advertised in bits (Mb, Gbit). One byte is eight bits, so an 8 in the wrong place is a factor-of-eight error; the tool labels both sides.',
    },
    {
      q: 'Which units can I use?',
      a: 'Bytes through terabytes (decimal, stated) and bits per second through gigabits per second. The reference table shows common sizes at your current speed.',
    },
    {
      q: 'Does the answer come in plain words too?',
      a: 'Yes: a precise clock figure plus the same estimate written as a sentence, so you can quote either.',
    },
  ],
  'screen-info': [
    {
      q: 'What does the tool read from my device?',
      a: 'Screen and viewport sizes, device pixel ratio, the physical-pixel wallpaper hint, color depth, orientation, touch support, online state, and platform, language, timezone, CPU cores and device memory where the browser exposes them.',
    },
    {
      q: 'Is any of it stored or sent anywhere?',
      a: 'No. Values read after mount, update live, and are stored nowhere; the page says so itself. Nothing leaves the device.',
    },
    {
      q: 'Why do the numbers change when I resize or zoom?',
      a: 'Because the readout is live. Viewport and zoom changes flow straight into the panel, which is exactly what makes it useful for checking media queries.',
    },
    {
      q: 'What is the copy button for?',
      a: 'One tap copies the whole report, formatted for pasting into a support ticket or a bug report.',
    },
  ],
  'color-blind': [
    {
      q: 'Which conditions are simulated?',
      a: 'Three cone conditions and grayscale: protanopia, deuteranopia and tritanopia, each shown beside your original image.',
    },
    {
      q: 'Is the simulation medically accurate?',
      a: 'No, and the page says so every time. It is per-pixel matrix math on the Canvas, a good approximation for checking contrast and color choices, not a clinical model.',
    },
    {
      q: 'Does my image get uploaded?',
      a: 'No. The pixels are read and rewritten in this tab, panel by panel; nothing leaves your device.',
    },
    {
      q: 'Can I save the simulated versions?',
      a: 'Yes. Every panel downloads as a full-size PNG, so you can compare them side by side elsewhere.',
    },
  ],
  'csv-view': [
    {
      q: 'Which files can it open?',
      a: 'CSV, TSV and semicolon- or pipe-separated text. The delimiter is detected from the file itself and the choice is shown, with an override if detection ever guesses wrong.',
    },
    {
      q: 'What about quoted fields and commas inside cells?',
      a: 'Parsing follows the RFC 4180 rules: quoted fields, doubled quotes, embedded commas and multi-line cells all survive intact.',
    },
    {
      q: 'Is there a file size limit?',
      a: 'Yes, 60 MB, stated on the page. A browser tab parsing a gigabyte is a hang, not a feature; the cap keeps the tool honest and responsive.',
    },
    {
      q: 'Can I sort and search the table?',
      a: 'Yes. Any column sorts, numeric columns numerically and everything else alphabetically; search runs across every cell, and rows paginate 100 at a time.',
    },
  ],
  'aspect-ratio': [
    {
      q: 'What can I do without uploading a file?',
      a: 'Everything. Simplify a ratio with real GCD reduction, resize with the lock on, fit inside or cover a target box, and read the decimal ratio. It is pure arithmetic on this device.',
    },
    {
      q: 'How does the locked resize handle rounding?',
      a: 'Enter a width, height or scale percent and the missing side is solved; the rounding is stated rather than hidden.',
    },
    {
      q: 'Are there presets?',
      a: 'The working set: 1:1, 5:4, 4:3, 3:2, 16:10, 16:9, 21:9, 2:1 and 3:1, plus the portrait reverses, one tap each.',
    },
    {
      q: 'What is the difference between contain and cover?',
      a: 'Contain fits the undistorted image inside the box with letterboxing; cover fills the box completely and crops the overflow. Both are computed against your target dimensions.',
    },
  ],
  'subnet-calc': [
    {
      q: 'What notation does it accept?',
      a: 'ip/prefix, an IP with a dotted subnet mask, or a wildcard mask, in either order of notation, and it names what it parsed before showing results.',
    },
    {
      q: 'What does it compute?',
      a: 'Network, broadcast, wildcard mask, first and last usable hosts, total and usable counts, plus a binary breakdown of address, mask, network and broadcast, dotted per octet.',
    },
    {
      q: 'How are /31 and /32 handled?',
      a: 'By their RFCs instead of a formula that lies: a point-to-point link with two addresses and a single-host route, exactly as the standards define them.',
    },
    {
      q: 'Can it split a subnet for me?',
      a: 'Yes. Set a larger prefix and the child subnets are listed, capped at 256 with the cap stated, and RFC range flags (private, loopback, link-local, CGNAT, multicast, public) are marked for each input.',
    },
  ],
  keycode: [
    {
      q: 'What does the tool show for each key?',
      a: 'The real KeyboardEvent readout: key, code, keyCode, location, repeat and isComposing, with modifier chords rendered the way a shortcut handler parses them.',
    },
    {
      q: 'Why do some keys move focus instead of logging?',
      a: 'Tab, space and friends are browser-reserved. Capture mode, off by default, catches them, and the page names the keys it still cannot intercept.',
    },
    {
      q: 'Is the log kept anywhere?',
      a: 'No. The log of your last twenty presses lives in the tab and disappears with it; nothing is stored.',
    },
    {
      q: 'What is it useful for?',
      a: 'Comparing keyboards, checking what a game or editor actually receives, and building bug reports; the copyable log carries the exact sequence.',
    },
  ],
  ...M1_SEO_FAQS,
}

/** Home-page FAQs: the questions a first-time visitor asks. */
export const HOME_FAQS: Faq[] = [
  {
    q: 'What is the difference between Instant and Live tools?',
    a: 'Instant tools (ZIP, PDF, images, JSON, passwords…) open ready to use: no session, no code, no upload step. Almost all of them compute entirely on your device; the few that need a server for one step say so on their own pages. Live tools (Share, Call, Screen, Notepad…) connect two or more devices in real time through a six-character code.',
  },
  {
    q: 'Is ShareOnWeb really free?',
    a: 'Yes. There are no accounts, no plans and no paywalls: instant tools open ready to use, and a live session starts with one click.',
  },
  {
    q: 'Do the people I invite need an account?',
    a: 'No. They join a live session with the six-character code, the QR code or the link, from any modern browser, on a phone or a computer. Instant tools never involve anyone else.',
  },
  {
    q: 'Where does my content go?',
    a: 'Most of it, nowhere: instant tools compute on your device, and live sessions pass content directly between the devices in the room, discarded when the session ends. What stays behind stays in your browser (your recent and pinned tools, your drafts, your preferences), kept on this device only, never synced. The honest exceptions are named on their pages: the AI gateway tools send only the extracted text to the AI provider once, never stored; the link previewer has the page\u2019s meta tags fetched once by the server, stored nowhere; the currency converter gets the day\u2019s reference rates from our own cached endpoint, which stores nothing about your use; background removal downloads its model once so it can run on your device; and optional caption translation in a session routes capped caption text through the server to a translation model. There is no storage bucket and no profile on my side.',
  },
  {
    q: 'Does it work on phones?',
    a: 'Yes. The tools are built phone-first: touch to draw, camera and mic tools, join-by-QR, and pages that fit a small screen.',
  },
  {
    q: 'Can I use it once and leave?',
    a: 'That is the design. Open the tool, do the thing, close the tab. Instant tools keep nothing about you and ask for no account: the AI ones connect once per run and store nothing. Live sessions expire on their own and nothing about you is kept.',
  },
  {
    q: 'Is there something to install?',
    a: 'Installing is optional. When your browser supports it, an Install button appears; on iPhone the browser offers “Add to Home Screen”. Without installing, everything works the same in the tab.',
  },
]

/**
 * The FAQ set a tool page shows on first paint: the default mode's FAQs (for
 * tools with modes) merged with the tool-level set, deduped. The server
 * JSON-LD must mirror exactly what SSR renders, so both the landing view and
 * the structured-data builder call this one function.
 */
export function defaultFaqsFor(app: AppDef): Faq[] {
  const modes = app.variants ?? []
  const defaultModeId =
    modes.length > 1 ? (app.defaultVariantId ?? modes[0].id) : undefined
  const seen = new Set<string>()
  return [
    ...(defaultModeId ? (APP_FAQS[defaultModeId] ?? []) : []),
    ...(APP_FAQS[app.id] ?? []),
  ]
    .filter((f) => {
      if (seen.has(f.q)) return false
      seen.add(f.q)
      return true
    })
    .slice(0, 4)
}

/** Metadata for one tool URL: title, description, keywords. */
export function appMeta(app: AppDef): {
  title: string
  description: string
  keywords: string[]
} {
  // The description must make sense to a reader who has never heard of the
  // site (owner's SERP-context rule): the tool's own tagline carries the
  // what, and the suffix carries the who/where/how-much. Truncation, when it
  // happens, lands on a sentence or word boundary — never mid-thought.
  const fallbackBase = SEO_DESCRIPTIONS[app.id] ?? `${app.tagline} Free on ShareOnWeb. No account, nothing stored.`
  const description =
    fallbackBase.length <= 158
      ? fallbackBase
      : (fallbackBase.slice(0, 158).match(/^(.*[.!?])\s/) ?? [
          fallbackBase.slice(0, 158).replace(/\s+\S*$/, ''),
        ])[0].trim()
  // ≤70-char SERP rule (the site's own SXO rule): title + ' · ShareOnWeb'
  // must fit. The hand-tuned SEO_TITLES already do; this clamp is the
  // seatbelt — when a title part overflows, trim it back to the last whole
  // word (never mid-word), the same spirit as the description clamp above.
  const SUFFIX = ' · ShareOnWeb'
  const TITLE_MAX = 70
  const base = SEO_TITLES[app.id] ?? app.name
  const cut = base.slice(0, TITLE_MAX - SUFFIX.length)
  const trimmedBase =
    base.length + SUFFIX.length <= TITLE_MAX
      ? base
      : (cut.match(/^(.*?)\s+\S*$/)?.[1] ?? cut).trimEnd()
  return {
    title: `${trimmedBase}${SUFFIX}`,
    description,
    keywords: [
      app.name.toLowerCase(),
      ...(app.variants ?? []).map((v) => v.name.toLowerCase()),
      ...app.intents.slice(0, 10),
    ],
  }
}
