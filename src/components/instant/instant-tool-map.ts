// The instant-tool component map — ONE list, two consumers:
// instant-surface.tsx (the full tool page chrome) and /embed/<slug> (the
// bare tool in an iframe). It must NOT carry a 'use client' directive:
// the embed page is a server component, and a map exported from a client
// module arrives there as an opaque client-reference proxy — unindexable.
// The tool components themselves stay client components; this module simply
// sits in both graphs as plain code.

import type React from 'react'

import { ZipTool } from '@/components/instant/zip-tool'
import { ImageTool } from '@/components/instant/image-tool'
import { HashTool } from '@/components/instant/hash-tool'
import { EncodeTool } from '@/components/instant/encode-tool'
import { JsonTool } from '@/components/instant/json-tool'
import { TextTool } from '@/components/instant/text-tool'
import { PasswordTool } from '@/components/instant/password-tool'
import { QrTool } from '@/components/instant/qr-tool'
import { PdfTool } from '@/components/instant/pdf-tool'
import { PdfViewTool } from '@/components/instant/pdf-view-tool'
import { PdfTextTool } from '@/components/instant/pdf-text-tool'
import { ImagesToPdfTool } from '@/components/instant/images-to-pdf-tool'
import { OfficeViewTool } from '@/components/instant/office-view-tool'
import { EpubViewTool } from '@/components/instant/epub-view-tool'
import { AudioTool } from '@/components/instant/audio-tool'
import { GifTool } from '@/components/instant/gif-tool'
import { FrameGrabTool } from '@/components/instant/frame-grab-tool'
import { RecorderTool } from '@/components/instant/recorder-tool'
import { UpscalerTool } from '@/components/instant/upscaler-tool'
import { ArchiveTool } from '@/components/instant/archive-tool'
import { FileToolsTool } from '@/components/instant/file-tools-tool'
import { EncryptTool } from '@/components/instant/encrypt-tool'
import { MetaScrubTool } from '@/components/instant/meta-scrub-tool'
import { JwtTool } from '@/components/instant/jwt-tool'
import { BatchHashTool } from '@/components/instant/hash-file-batch-tool'
import { CronTool } from '@/components/instant/cron-tool'
import { DiffTool } from '@/components/instant/diff-tool'
import { UuidTool } from '@/components/instant/uuid-tool'
import { ConvertUnitsTool } from '@/components/instant/convert-units-tool'
import { LoremTool } from '@/components/instant/lorem-tool'
import { FakeDataTool } from '@/components/instant/fake-data-tool'
import { CssToolsTool } from '@/components/instant/css-tools-tool'
import { MetaTagsTool } from '@/components/instant/meta-tags-tool'
import { BarcodeTool } from '@/components/instant/barcode-tool'
import { CalculatorTool } from '@/components/instant/calculator-tool'
import { PercentageTool } from '@/components/instant/percentage-tool'
import { DateMathTool } from '@/components/instant/date-calculator-tool'
import { BmiTool } from '@/components/instant/bmi-tool'
import { LoanTool } from '@/components/instant/loan-tool'
import { TimerTool } from '@/components/instant/timer-tool'
import { PickerTool } from '@/components/instant/picker-tool'
import { RegexTool } from '@/components/instant/regex-tool'
import { CsvTool } from '@/components/instant/csv-tool'
import { ColorTool } from '@/components/instant/color-tool'
import { SignatureTool } from '@/components/instant/signature-tool'
import { InvoiceTool } from '@/components/instant/invoice-tool'
import { TimeZoneTool } from '@/components/instant/timezone-tool'
import { PdfToImageTool } from '@/components/instant/pdf-to-image-tool'
import { DeviceTestTool } from '@/components/instant/device-test-tool'
import { BeautifyTool } from '@/components/instant/beautify-tool'
import { FaviconTool } from '@/components/instant/favicon-tool'
import { WatermarkTool } from '@/components/instant/watermark-tool'
import { TypingTestTool } from '@/components/instant/typing-test-tool'
import { MarkdownTool } from '@/components/instant/markdown-tool'
import { StatsTool } from '@/components/instant/stats-tool'
import { NumberToWordsTool } from '@/components/instant/number-to-words-tool'
import { MorseTool } from '@/components/instant/morse-tool'
import { FontChangerTool } from '@/components/instant/font-changer-tool'
import { EmojiTool } from '@/components/instant/emoji-tool'
import { JsonToTsTool } from '@/components/instant/json-to-ts-tool'
import { PdfCompressTool } from '@/components/instant/compress-pdf-tool'
import { TimeCardTool } from '@/components/instant/time-card-tool'
import { GradeTool } from '@/components/instant/grade-tool'
import { TodoTool } from '@/components/instant/todo-tool'
import { MemeTool } from '@/components/instant/meme-tool'
import { SvgConvertTool } from '@/components/instant/svg-convert-tool'
import { CipherTool } from '@/components/instant/cipher-tool'
import { DueDateTool } from '@/components/instant/due-date-tool'
import { WordFrequencyTool } from '@/components/instant/word-frequency-tool'
import { VCardTool } from '@/components/instant/vcard-tool'
import { CalendarLinkTool } from '@/components/instant/calendar-link-tool'
import { PxRemTool } from '@/components/instant/px-rem-tool'
import { BinaryTool } from '@/components/instant/binary-tool'
import { SoundToolsTool } from '@/components/instant/sound-tools-tool'
import { TtsTool } from '@/components/instant/tts-tool'
import { FuelCostTool } from '@/components/instant/fuel-cost-tool'
import { SalaryTool } from '@/components/instant/salary-tool'
import { SleepTool } from '@/components/instant/sleep-tool'
import { PaceTool } from '@/components/instant/pace-tool'
import { OneRepMaxTool } from '@/components/instant/one-rep-max-tool'
import { FractionTool } from '@/components/instant/fraction-tool'
import { QuadraticTool } from '@/components/instant/quadratic-tool'
import { SpreadsheetTool } from '@/components/instant/spreadsheet-tool'
import { ChartMakerTool } from '@/components/instant/chart-maker-tool'
import { ResumeTool } from '@/components/instant/resume-tool'
import { VideoStudioTool } from '@/components/instant/video-studio-tool'
import { BgRemoveTool } from '@/components/instant/bg-remove-tool'
import { SpeedTestTool } from '@/components/instant/speed-test-tool'
import { OcrStudioTool } from '@/components/instant/ocr-studio-tool'
import { DuplicateFinderTool } from '@/components/instant/duplicate-finder-tool'
import { CitationTool } from '@/components/instant/citation-tool'
import { ApiTesterTool } from '@/components/instant/api-tester-tool'
import { SqlPlaygroundTool } from '@/components/instant/sql-playground-tool'
import { OgPreviewTool } from '@/components/instant/og-preview-tool'
import { DocSummarizerTool } from '@/components/instant/doc-summarizer-tool'
import { ChatWithPdfTool } from '@/components/instant/chat-with-pdf-tool'
import { EmailAssistantTool } from '@/components/instant/email-assistant-tool'
import { MeetingNotesTool } from '@/components/instant/meeting-notes-tool'
import { TranslatorTool } from '@/components/instant/translator-tool'
import { GrammarTool } from '@/components/instant/grammar-tool'
import { FlashcardsTool } from '@/components/instant/flashcards-tool'
import { MiniCrmTool } from '@/components/instant/mini-crm-tool'
import { QuotationTool } from '@/components/instant/quotation-tool'
import { AppointmentTool } from '@/components/instant/appointment-tool'
import { MindMapTool } from '@/components/instant/mind-map-tool'
import { ExpenseTrackerTool } from '@/components/instant/expense-tracker-tool'
import { InventoryManagerTool } from '@/components/instant/inventory-manager-tool'
import { PaymentReminderTool } from '@/components/instant/payment-reminder-tool'
import { ProposalBuilderTool } from '@/components/instant/proposal-builder-tool'
import { ProfitLossTool } from '@/components/instant/profit-loss-tool'
import { QuizGeneratorTool } from '@/components/instant/quiz-generator-tool'
import { StudyPlannerTool } from '@/components/instant/study-planner-tool'
import { MathSolverTool } from '@/components/instant/math-solver-tool'
import { FlowchartMakerTool } from '@/components/instant/flowchart-maker-tool'
import { PlaygroundTool } from '@/components/instant/playground-tool'
import { PaletteExtractorTool } from '@/components/instant/palette-extractor-tool'
import { PasswordStrengthTool } from '@/components/instant/password-strength-tool'
import { ScreenLightTool } from '@/components/instant/screen-light-tool'
import { PrankScreensTool } from '@/components/instant/prank-screens-tool'
import { MiniArcadeTool } from '@/components/instant/mini-arcade-tool'
import { CardValidatorTool } from '@/components/instant/card-validator-tool'

export const INSTANT_TOOLS: Record<string, () => React.ReactElement> = {
  zip: ZipTool,
  image: ImageTool,
  hash: HashTool,
  encode: EncodeTool,
  json: JsonTool,
  text: TextTool,
  password: PasswordTool,
  qr: QrTool,
  pdf: PdfTool,
  'pdf-view': PdfViewTool,
  'pdf-text': PdfTextTool,
  'images-to-pdf': ImagesToPdfTool,
  'office-view': OfficeViewTool,
  'epub-view': EpubViewTool,
  audio: AudioTool,
  gif: GifTool,
  'frame-grab': FrameGrabTool,
  recorder: RecorderTool,
  upscaler: UpscalerTool,
  archive: ArchiveTool,
  'file-tools': FileToolsTool,
  encrypt: EncryptTool,
  'meta-scrub': MetaScrubTool,
  jwt: JwtTool,
  'hash-file-batch': BatchHashTool,
  cron: CronTool,
  diff: DiffTool,
  uuid: UuidTool,
  'convert-units': ConvertUnitsTool,
  lorem: LoremTool,
  'fake-data': FakeDataTool,
  'css-tools': CssToolsTool,
  'meta-tags': MetaTagsTool,
  barcode: BarcodeTool,
  calculator: CalculatorTool,
  percentage: PercentageTool,
  'date-calculator': DateMathTool,
  bmi: BmiTool,
  loan: LoanTool,
  timer: TimerTool,
  picker: PickerTool,
  regex: RegexTool,
  csv: CsvTool,
  color: ColorTool,
  signature: SignatureTool,
  invoice: InvoiceTool,
  timezone: TimeZoneTool,
  'pdf-to-image': PdfToImageTool,
  'device-test': DeviceTestTool,
  beautify: BeautifyTool,
  favicon: FaviconTool,
  watermark: WatermarkTool,
  'typing-test': TypingTestTool,
  markdown: MarkdownTool,
  stats: StatsTool,
  'number-to-words': NumberToWordsTool,
  morse: MorseTool,
  'font-changer': FontChangerTool,
  emoji: EmojiTool,
  'json-to-ts': JsonToTsTool,
  'compress-pdf': PdfCompressTool,
  'time-card': TimeCardTool,
  grade: GradeTool,
  todo: TodoTool,
  meme: MemeTool,
  'svg-convert': SvgConvertTool,
  cipher: CipherTool,
  'due-date': DueDateTool,
  'word-frequency': WordFrequencyTool,
  vcard: VCardTool,
  'calendar-link': CalendarLinkTool,
  'px-rem': PxRemTool,
  binary: BinaryTool,
  'sound-tools': SoundToolsTool,
  tts: TtsTool,
  'fuel-cost': FuelCostTool,
  salary: SalaryTool,
  sleep: SleepTool,
  pace: PaceTool,
  'one-rep-max': OneRepMaxTool,
  fraction: FractionTool,
  quadratic: QuadraticTool,
  spreadsheet: SpreadsheetTool,
  'chart-maker': ChartMakerTool,
  resume: ResumeTool,
  'video-studio': VideoStudioTool,
  'bg-remove': BgRemoveTool,
  'speed-test': SpeedTestTool,
  // R17 catalog expansion
  'ocr-studio': OcrStudioTool,
  'duplicate-file-finder': DuplicateFinderTool,
  'citation-generator': CitationTool,
  'api-tester': ApiTesterTool,
  'sql-playground': SqlPlaygroundTool,
  'og-preview': OgPreviewTool,
  'doc-summarizer': DocSummarizerTool,
  'chat-with-pdf': ChatWithPdfTool,
  'email-assistant': EmailAssistantTool,
  'meeting-notes': MeetingNotesTool,
  'ai-translator': TranslatorTool,
  'grammar-studio': GrammarTool,
  flashcards: FlashcardsTool,
  'mini-crm': MiniCrmTool,
  quotation: QuotationTool,
  'appointment-scheduler': AppointmentTool,
  'mind-map': MindMapTool,
  'expense-tracker': ExpenseTrackerTool,
  'inventory-manager': InventoryManagerTool,
  'payment-reminder': PaymentReminderTool,
  'proposal-builder': ProposalBuilderTool,
  'profit-loss-calculator': ProfitLossTool,
  'quiz-generator': QuizGeneratorTool,
  'study-planner': StudyPlannerTool,
  'math-solver': MathSolverTool,
  'flowchart-maker': FlowchartMakerTool,
  // R17 finale (127–130) — the three on-device tools; the Webhook Inspector is a session tool and rides the live path
  'color-palette-extractor': PaletteExtractorTool,
  'password-strength': PasswordStrengthTool,
  'html-css-playground': PlaygroundTool,
  // R36 batch — the inspiration-parity tools
  'screen-light': ScreenLightTool,
  'prank-screens': PrankScreensTool,
  'mini-arcade': MiniArcadeTool,
  'card-validator': CardValidatorTool,
}

