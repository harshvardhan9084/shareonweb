// The instant-tool component map — ONE list, two consumers:
// instant-surface.tsx (the full tool page chrome) and /embed/<slug> (the
// bare tool in an iframe). It must NOT carry a 'use client' directive:
// the embed page is a server component, and a map exported from a client
// module arrives there as an opaque client-reference proxy — unindexable.
// The tool components themselves stay client components; this module simply
// sits in both graphs as plain code.

import type React from 'react'
import nextDynamic from 'next/dynamic'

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
import { ContrastCheckerTool } from '@/components/instant/contrast-checker-tool'
import { BillSplitTool } from '@/components/instant/bill-split-tool'
import { CgpaPercentageTool } from '@/components/instant/cgpa-percentage-tool'
import { SipGrowthTool } from '@/components/instant/sip-growth-tool'
import { UrlParserTool } from '@/components/instant/url-parser-tool'
import { GstCalculatorTool } from '@/components/instant/gst-calculator-tool'
import { SubtitleShiftTool } from '@/components/instant/subtitle-shift-tool'
import { TranscribeTool } from '@/components/instant/transcribe-tool'
import { UtmBuilderTool } from '@/components/instant/utm-builder-tool'
import { SunTimesTool } from '@/components/instant/sun-times-tool'
import { TeleprompterTool } from '@/components/instant/teleprompter-tool'
import { HeartRateZonesTool } from '@/components/instant/heart-rate-tool'
import { CashDenominationsTool } from '@/components/instant/cash-denominations-tool'
import { ChmodTool } from '@/components/instant/chmod-tool'
import { MoonPhaseTool } from '@/components/instant/moon-phase-tool'
import { CurlToFetchTool } from '@/components/instant/curl-to-fetch-tool'
import { DepreciationTool } from '@/components/instant/depreciation-tool'
import { BreathingGuideTool } from '@/components/instant/breathing-guide-tool'
import { NoiseGeneratorTool } from '@/components/instant/noise-generator-tool'
import { ShoeSizeTool } from '@/components/instant/shoe-size-tool'
import { NatoAlphabetTool } from '@/components/instant/nato-alphabet-tool'
import { UserAgentReaderTool } from '@/components/instant/user-agent-reader-tool'
import { ChargeableWeightTool } from '@/components/instant/chargeable-weight-tool'
import { PaintCoverageTool } from '@/components/instant/paint-coverage-tool'
import { TireSizeTool } from '@/components/instant/tire-size-tool'
import { CareLabelTool } from '@/components/instant/care-label-tool'
import { PetAgeTool } from '@/components/instant/pet-age-tool'
import { HttpStatusTool } from '@/components/instant/http-status-tool'
import { CoffeeRatioTool } from '@/components/instant/coffee-ratio-tool'
import { PaperSizesTool } from '@/components/instant/paper-sizes-tool'
import { BioPageTool } from '@/components/instant/bio-page-tool'
import { ProjectPlannerTool } from '@/components/instant/project-planner-tool'
import { CollageTool } from '@/components/instant/collage-tool'
import { EventPlannerTool } from '@/components/instant/event-planner-tool'
import { FormBuilderTool } from '@/components/instant/form-builder-tool'
import { DeckBuilderTool } from '@/components/instant/deck-builder-tool'
import { PosterStudioTool } from '@/components/instant/poster-studio-tool'
import { LandingPageTool } from '@/components/instant/landing-page-tool'
import { CertificateStudioTool } from '@/components/instant/certificate-studio-tool'
import { WireframeStudioTool } from '@/components/instant/wireframe-studio-tool'
import { BookBuilderTool } from '@/components/instant/book-builder-tool'
import { ScreenplayStudioTool } from '@/components/instant/screenplay-studio-tool'
import { SchemaStudioTool } from '@/components/instant/schema-studio-tool'
import { TypeSpecimenTool } from '@/components/instant/type-specimen-tool'
import { NewsletterBuilderTool } from '@/components/instant/newsletter-builder-tool'
import { SeatingChartTool } from '@/components/instant/seating-chart-tool'
import { FamilyTreeTool } from '@/components/instant/family-tree-tool'
import { MealPlanTool } from '@/components/instant/meal-plan-tool'
import { WorkoutPlanTool } from '@/components/instant/workout-plan-tool'
import { ContentCalendarTool } from '@/components/instant/content-calendar-tool'
import { StoryBibleTool } from '@/components/instant/story-bible-tool'
import { RosterBuilderTool } from '@/components/instant/roster-tool'
import { SyllabusBuilderTool } from '@/components/instant/syllabus-tool'
import { HomeInventoryTool } from '@/components/instant/home-inventory-tool'
import { BabyLogTool } from '@/components/instant/baby-log-tool'
import { HabitTrackerTool } from '@/components/instant/habit-tracker-tool'
import { SubscriptionTrackerTool } from '@/components/instant/subscription-tracker-tool'
import { VehicleLogTool } from '@/components/instant/vehicle-log-tool'
import { AttendanceTool } from '@/components/instant/attendance-tool'
import { JobApplicationsTool } from '@/components/instant/job-applications-tool'
import { GardenBedTool } from '@/components/instant/garden-bed-tool'
import { MedicationLogTool } from '@/components/instant/medication-log-tool'
import { ReleaseNotesTool } from '@/components/instant/release-notes-tool'
import { DataDictionaryTool } from '@/components/instant/data-dictionary-tool'
import { LabelSheetTool } from '@/components/instant/label-sheet-tool'
import { GradebookTool } from '@/components/instant/gradebook-tool'
import { RentLedgerTool } from '@/components/instant/rent-ledger-tool'
import { LendBorrowTool } from '@/components/instant/lend-borrow-tool'
import { DebtPayoffTool } from '@/components/instant/debt-payoff-tool'
import { TestRunsTool } from '@/components/instant/test-runs-tool'
import { ApiSpecTool } from '@/components/instant/api-spec-tool'
import { FloorPlanTool } from '@/components/instant/floor-plan-tool'
import { StoryboardTool } from '@/components/instant/storyboard-tool'
import { ItineraryTool } from '@/components/instant/itinerary-tool'
import { ProductCatalogTool } from '@/components/instant/product-catalog-tool'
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
// Q2 — the mass quarter: video, data, image and AI-lane batches
import { VideoToAudioTool } from '@/components/instant/video-to-audio-tool'
import { VideoMuteTool } from '@/components/instant/video-mute-tool'
import { VideoSpeedTool } from '@/components/instant/video-speed-tool'
import { VideoRotateTool } from '@/components/instant/video-rotate-tool'
import { VideoCropTool } from '@/components/instant/video-crop-tool'
import { VideoResizeTool } from '@/components/instant/video-resize-tool'
import { VideoFpsTool } from '@/components/instant/video-fps-tool'
import { VideoJoinTool } from '@/components/instant/video-join-tool'
import { VideoReverseTool } from '@/components/instant/video-reverse-tool'
import { VideoLoopTool } from '@/components/instant/video-loop-tool'
import { VideoSubtitlesTool } from '@/components/instant/video-subtitles-tool'
import { FramesToVideoTool } from '@/components/instant/frames-to-video-tool'
import { VideoMetadataTool } from '@/components/instant/video-metadata-tool'
import { VideoWatermarkTool } from '@/components/instant/video-watermark-tool'
import { GifLoopTool } from '@/components/instant/gif-loop-tool'
import { XmlFormatTool } from '@/components/instant/xml-format-tool'
import { YamlFormatTool } from '@/components/instant/yaml-format-tool'
import { TomlFormatTool } from '@/components/instant/toml-format-tool'
import { JsonToCsvTool } from '@/components/instant/json-to-csv-tool'
import { CsvToJsonTool } from '@/components/instant/csv-to-json-tool'
import { DelimiterSwapTool } from '@/components/instant/delimiter-swap-tool'
import { JsonSchemaTool } from '@/components/instant/json-schema-tool'
import { JsonDiffTool } from '@/components/instant/json-diff-tool'
import { SqlFormatTool } from '@/components/instant/sql-format-tool'
import { CaptureGroupsTool } from '@/components/instant/capture-groups-tool'
import { MarkdownTableTool } from '@/components/instant/markdown-table-tool'
import { RelationalDataTool } from '@/components/instant/relational-data-tool'
import { DuotoneTool } from '@/components/instant/duotone-tool'
import { PosterizeTool } from '@/components/instant/posterize-tool'
import { VignetteTool } from '@/components/instant/vignette-tool'
import { FilmGrainTool } from '@/components/instant/film-grain-tool'
import { AutoCropTool } from '@/components/instant/auto-crop-tool'
import { BlurRegionTool } from '@/components/instant/blur-region-tool'
import { ImageBlendTool } from '@/components/instant/image-blend-tool'
import { StickerSheetTool } from '@/components/instant/sticker-sheet-tool'
import { AltTextTool } from '@/components/instant/alt-text-tool'
import { M1_TOOL_MAP } from '@/components/instant/mercury-m1-map'
// Q3 — the camera-first scanner tools. These three stay lazy on purpose:
// the map is a client-graph list and a cold boot of this catalog must not
// pay for the OCR engine chunk until a scanner page actually opens.
const DocumentScannerTool = nextDynamic(() => import('@/components/instant/document-scanner-tool').then((m) => m.DocumentScannerTool))
const BusinessCardTool = nextDynamic(() => import('@/components/instant/business-card-tool').then((m) => m.BusinessCardTool))
const WhiteboardCaptureTool = nextDynamic(() => import('@/components/instant/whiteboard-capture-tool').then((m) => m.WhiteboardCaptureTool))
// Q5 — the sound and the words. All twenty stay lazy for the same reason:
// a cold boot of the catalog must not pay for the ffmpeg client, the audio
// kit's decoders or the FFT work until a page actually opens them.
const RingtoneTrimmerTool = nextDynamic(() => import('@/components/instant/ringtone-trimmer-tool').then((m) => m.RingtoneTrimmerTool))
const AudioNormalizerTool = nextDynamic(() => import('@/components/instant/audio-normalizer-tool').then((m) => m.AudioNormalizerTool))
const AudioFadeTool = nextDynamic(() => import('@/components/instant/audio-fade-tool').then((m) => m.AudioFadeTool))
const VoiceChangerTool = nextDynamic(() => import('@/components/instant/voice-changer-tool').then((m) => m.VoiceChangerTool))
const SpectrogramTool = nextDynamic(() => import('@/components/instant/spectrogram-tool').then((m) => m.SpectrogramTool))
const AudioVisualizerTool = nextDynamic(() => import('@/components/instant/audio-visualizer-tool').then((m) => m.AudioVisualizerTool))
const VoiceNotesTool = nextDynamic(() => import('@/components/instant/voice-notes-tool').then((m) => m.VoiceNotesTool))
const TtsExportTool = nextDynamic(() => import('@/components/instant/tts-export-tool').then((m) => m.TtsExportTool))
const ReadabilityTool = nextDynamic(() => import('@/components/instant/readability-tool').then((m) => m.ReadabilityTool))
const OverlapCheckTool = nextDynamic(() => import('@/components/instant/overlap-check-tool').then((m) => m.OverlapCheckTool))
const AccentRemoverTool = nextDynamic(() => import('@/components/instant/accent-remover-tool').then((m) => m.AccentRemoverTool))
const CharCounterTool = nextDynamic(() => import('@/components/instant/char-counter-tool').then((m) => m.CharCounterTool))
const HashtagGeneratorTool = nextDynamic(() => import('@/components/instant/hashtag-generator-tool').then((m) => m.HashtagGeneratorTool))
const HashtagRemoverTool = nextDynamic(() => import('@/components/instant/hashtag-remover-tool').then((m) => m.HashtagRemoverTool))
const EmojiTranslatorTool = nextDynamic(() => import('@/components/instant/emoji-translator-tool').then((m) => m.EmojiTranslatorTool))
const UnicodeInspectorTool = nextDynamic(() => import('@/components/instant/unicode-inspector-tool').then((m) => m.UnicodeInspectorTool))
const ReviewCheckTool = nextDynamic(() => import('@/components/instant/review-check-tool').then((m) => m.ReviewCheckTool))
const BatchResizeTool = nextDynamic(() => import('@/components/instant/batch-resize-tool').then((m) => m.BatchResizeTool))
const BatchConvertTool = nextDynamic(() => import('@/components/instant/batch-convert-tool').then((m) => m.BatchConvertTool))
const ExifStudioTool = nextDynamic(() => import('@/components/instant/exif-studio-tool').then((m) => m.ExifStudioTool))
// Q6 — the viewers batch. Lazy like the Q5 block: these parsers pull real
// weight and must not boot with the catalog.
const HexViewTool = nextDynamic(() => import('@/components/instant/hex-view-tool').then((m) => m.HexViewTool))
const FontViewTool = nextDynamic(() => import('@/components/instant/font-view-tool').then((m) => m.FontViewTool))
const LogViewTool = nextDynamic(() => import('@/components/instant/log-view-tool').then((m) => m.LogViewTool))
const SvgViewTool = nextDynamic(() => import('@/components/instant/svg-view-tool').then((m) => m.SvgViewTool))
const EmlViewTool = nextDynamic(() => import('@/components/instant/eml-view-tool').then((m) => m.EmlViewTool))
const MidiViewTool = nextDynamic(() => import('@/components/instant/midi-view-tool').then((m) => m.MidiViewTool))
// Q6 — codes, converters and security. Lazy for the same reason: bwip-js, the
// crypto panels and the GS1 tables must not boot with the catalog.
const BarcodeReaderTool = nextDynamic(() => import('@/components/instant/barcode-reader-tool').then((m) => m.BarcodeReaderTool))
const GtinCheckTool = nextDynamic(() => import('@/components/instant/gtin-check-tool').then((m) => m.GtinCheckTool))
const DataMatrixTool = nextDynamic(() => import('@/components/instant/datamatrix-tool').then((m) => m.DataMatrixTool))
const AztecTool = nextDynamic(() => import('@/components/instant/aztec-tool').then((m) => m.AztecTool))
const UrlEncodeTool = nextDynamic(() => import('@/components/instant/url-encode-tool').then((m) => m.UrlEncodeTool))
const HtmlEntitiesTool = nextDynamic(() => import('@/components/instant/html-entities-tool').then((m) => m.HtmlEntitiesTool))
const EpochTool = nextDynamic(() => import('@/components/instant/epoch-tool').then((m) => m.EpochTool))
const RecipeUnitsTool = nextDynamic(() => import('@/components/instant/recipe-units-tool').then((m) => m.RecipeUnitsTool))
const CaseConvertTool = nextDynamic(() => import('@/components/instant/case-convert-tool').then((m) => m.CaseConvertTool))
const CoordsTool = nextDynamic(() => import('@/components/instant/coords-tool').then((m) => m.CoordsTool))
const TotpTool = nextDynamic(() => import('@/components/instant/totp-tool').then((m) => m.TotpTool))
const HmacSignerTool = nextDynamic(() => import('@/components/instant/hmac-signer-tool').then((m) => m.HmacSignerTool))
const ShamirTool = nextDynamic(() => import('@/components/instant/shamir-tool').then((m) => m.ShamirTool))
const SteganographyTool = nextDynamic(() => import('@/components/instant/steganography-tool').then((m) => m.SteganographyTool))
// Q7 — the thin shelves. Lazy like the Q5/Q6 blocks: pdf.js, the canvas
// pixel pass and the strict parsers must not boot with the catalog.
const PdfPageNumbersTool = nextDynamic(() => import('@/components/instant/pdf-page-numbers-tool').then((m) => m.PdfPageNumbersTool))
const PdfMetadataTool = nextDynamic(() => import('@/components/instant/pdf-metadata-tool').then((m) => m.PdfMetadataTool))
const RomanNumeralsTool = nextDynamic(() => import('@/components/instant/roman-numerals-tool').then((m) => m.RomanNumeralsTool))
const TransferTimeTool = nextDynamic(() => import('@/components/instant/transfer-time-tool').then((m) => m.TransferTimeTool))
const ScreenInfoTool = nextDynamic(() => import('@/components/instant/screen-info-tool').then((m) => m.ScreenInfoTool))
const ColorBlindTool = nextDynamic(() => import('@/components/instant/color-blind-tool').then((m) => m.ColorBlindTool))
// Q8 — the label codes and the paperwork chain. Lazy like the blocks above:
// the bwip studios share the engine the 2D studios load, and the paperwork
// generators print instead of export, but none of it belongs in the catalog
// chunk.
const Code39Tool = nextDynamic(() => import('@/components/instant/code39-tool').then((m) => m.Code39Tool))
const Itf14Tool = nextDynamic(() => import('@/components/instant/itf14-tool').then((m) => m.Itf14Tool))
const UpcTool = nextDynamic(() => import('@/components/instant/upc-tool').then((m) => m.UpcTool))
const ReceiptTool = nextDynamic(() => import('@/components/instant/receipt-tool').then((m) => m.ReceiptTool))
const CsvViewTool = nextDynamic(() => import('@/components/instant/csv-view-tool').then((m) => m.CsvViewTool))
const AspectRatioTool = nextDynamic(() => import('@/components/instant/aspect-ratio-tool').then((m) => m.AspectRatioTool))
const SubnetCalcTool = nextDynamic(() => import('@/components/instant/subnet-calc-tool').then((m) => m.SubnetCalcTool))
const BaseConverterTool = nextDynamic(() => import('@/components/instant/base-converter-tool').then((m) => m.BaseConverterTool))
const HtmlToMarkdownTool = nextDynamic(() => import('@/components/instant/html-to-markdown-tool').then((m) => m.HtmlToMarkdownTool))
const FileTypeTool = nextDynamic(() => import('@/components/instant/file-type-tool').then((m) => m.FileTypeTool))
const PdfWatermarkTool = nextDynamic(() => import('@/components/instant/pdf-watermark-tool').then((m) => m.PdfWatermarkTool))
const IcsViewTool = nextDynamic(() => import('@/components/instant/ics-view-tool').then((m) => m.IcsViewTool))
const KeyCodeTool = nextDynamic(() => import('@/components/instant/keycode-tool').then((m) => m.KeyCodeTool))
const PurchaseOrderTool = nextDynamic(() => import('@/components/instant/purchase-order-tool').then((m) => m.PurchaseOrderTool))
const BreakEvenTool = nextDynamic(() => import('@/components/instant/break-even-tool').then((m) => m.BreakEvenTool))
// Q27 — the everyday five.
const CurrencyTool = nextDynamic(() => import('@/components/instant/currency-tool').then((m) => m.CurrencyTool))
const IncomeTaxCalculatorTool = nextDynamic(() => import('@/components/instant/income-tax-tool').then((m) => m.IncomeTaxCalculatorTool))
const CalorieTool = nextDynamic(() => import('@/components/instant/calorie-tool').then((m) => m.CalorieTool))
const PassportPhotoTool = nextDynamic(() => import('@/components/instant/passport-photo-tool').then((m) => m.PassportPhotoTool))
const WordToPdfTool = nextDynamic(() => import('@/components/instant/word-to-pdf-tool').then((m) => m.WordToPdfTool))


export const INSTANT_TOOLS: Record<string, React.ComponentType> = {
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
  // Q2 — the mass quarter
  'video-to-audio': VideoToAudioTool,
  'video-mute': VideoMuteTool,
  'video-speed': VideoSpeedTool,
  'video-rotate': VideoRotateTool,
  'video-crop': VideoCropTool,
  'video-resize': VideoResizeTool,
  'video-fps': VideoFpsTool,
  'video-join': VideoJoinTool,
  'video-reverse': VideoReverseTool,
  'video-loop': VideoLoopTool,
  'video-subtitles': VideoSubtitlesTool,
  'frames-to-video': FramesToVideoTool,
  'video-metadata': VideoMetadataTool,
  'video-watermark': VideoWatermarkTool,
  'gif-loop': GifLoopTool,
  'xml-format': XmlFormatTool,
  'yaml-format': YamlFormatTool,
  'toml-format': TomlFormatTool,
  'json-to-csv': JsonToCsvTool,
  'csv-to-json': CsvToJsonTool,
  'delimiter-swap': DelimiterSwapTool,
  'json-schema': JsonSchemaTool,
  'json-diff': JsonDiffTool,
  'sql-format': SqlFormatTool,
  'capture-groups': CaptureGroupsTool,
  'markdown-table': MarkdownTableTool,
  'relational-data': RelationalDataTool,
  duotone: DuotoneTool,
  posterize: PosterizeTool,
  vignette: VignetteTool,
  'film-grain': FilmGrainTool,
  'auto-crop': AutoCropTool,
  'blur-region': BlurRegionTool,
  'image-blend': ImageBlendTool,
  'sticker-sheet': StickerSheetTool,
  'alt-text': AltTextTool,
  'document-scanner': DocumentScannerTool,
  'business-card': BusinessCardTool,
  'whiteboard-capture': WhiteboardCaptureTool,

  // Q5 — the sound and the words.
  'ringtone-trimmer': RingtoneTrimmerTool,
  'audio-normalizer': AudioNormalizerTool,
  'audio-fade': AudioFadeTool,
  'voice-changer': VoiceChangerTool,
  spectrogram: SpectrogramTool,
  'audio-visualizer': AudioVisualizerTool,
  'voice-notes': VoiceNotesTool,
  'tts-export': TtsExportTool,
  readability: ReadabilityTool,
  'overlap-check': OverlapCheckTool,
  'accent-remover': AccentRemoverTool,
  'char-counter': CharCounterTool,
  'hashtag-generator': HashtagGeneratorTool,
  'hashtag-remover': HashtagRemoverTool,
  'emoji-translator': EmojiTranslatorTool,
  'unicode-inspector': UnicodeInspectorTool,
  'review-check': ReviewCheckTool,
  'batch-resize': BatchResizeTool,
  'batch-convert': BatchConvertTool,
  'exif-studio': ExifStudioTool,

  // Q6 — the viewers batch.
  'hex-view': HexViewTool,
  'font-view': FontViewTool,
  'log-view': LogViewTool,
  'svg-view': SvgViewTool,
  'eml-view': EmlViewTool,
  'midi-view': MidiViewTool,

  // Q6 — codes, converters and security.
  'barcode-reader': BarcodeReaderTool,
  'gtin-check': GtinCheckTool,
  datamatrix: DataMatrixTool,
  aztec: AztecTool,
  'url-encode': UrlEncodeTool,
  'html-entities': HtmlEntitiesTool,
  epoch: EpochTool,
  'recipe-units': RecipeUnitsTool,
  'case-convert': CaseConvertTool,
  coords: CoordsTool,
  totp: TotpTool,
  'hmac-signer': HmacSignerTool,
  shamir: ShamirTool,
  steganography: SteganographyTool,

  // Q7 — the thin shelves.
  'pdf-page-numbers': PdfPageNumbersTool,
  'pdf-metadata': PdfMetadataTool,
  'roman-numerals': RomanNumeralsTool,
  'transfer-time': TransferTimeTool,
  'screen-info': ScreenInfoTool,
  'color-blind': ColorBlindTool,
  // Q8 — the label codes and the paperwork chain.
  'code39': Code39Tool,
  'itf14': Itf14Tool,
  'upc': UpcTool,
  'receipt': ReceiptTool,
  'purchase-order': PurchaseOrderTool,
  'break-even': BreakEvenTool,
  // Q9 — the counted thin shelves: viewers, design, developer.
  'csv-view': CsvViewTool,
  'aspect-ratio': AspectRatioTool,
  'subnet-calc': SubnetCalcTool,
  'base-converter': BaseConverterTool,
  'html-to-markdown': HtmlToMarkdownTool,
  'file-type': FileTypeTool,
  'pdf-watermark': PdfWatermarkTool,
  'ics-view': IcsViewTool,
  'keycode': KeyCodeTool,
  // Q12 — the broader-thinking five.
  'contrast-checker': ContrastCheckerTool,
  'bill-split': BillSplitTool,
  'cgpa-percentage': CgpaPercentageTool,
  'sip-growth': SipGrowthTool,
  'url-parser': UrlParserTool,
  // Q13 — the seed-first five.
  'gst-calculator': GstCalculatorTool,
  'subtitle-shift': SubtitleShiftTool,
  transcribe: TranscribeTool,
  'utm-builder': UtmBuilderTool,
  'sun-times': SunTimesTool,
  teleprompter: TeleprompterTool,
  'heart-rate-zones': HeartRateZonesTool,
  'cash-denominations': CashDenominationsTool,
  'chmod-calculator': ChmodTool,
  'moon-phase': MoonPhaseTool,
  // Q15 — the broader-thinking five, third count.
  'curl-to-fetch': CurlToFetchTool,
  depreciation: DepreciationTool,
  'breathing-guide': BreathingGuideTool,
  'noise-generator': NoiseGeneratorTool,
  'shoe-size': ShoeSizeTool,
  // Q16 — the broader-thinking five, fourth count.
  'nato-alphabet': NatoAlphabetTool,
  'user-agent-reader': UserAgentReaderTool,
  'chargeable-weight': ChargeableWeightTool,
  'paint-coverage': PaintCoverageTool,
  'tire-size': TireSizeTool,
  // Q17 — the broader-thinking five, fifth count.
  'care-label': CareLabelTool,
  'pet-age': PetAgeTool,
  'http-status': HttpStatusTool,
  'coffee-ratio': CoffeeRatioTool,
  'paper-sizes': PaperSizesTool,
  // Q18 — the builder five.
  'bio-page': BioPageTool,
  'project-planner': ProjectPlannerTool,
  'collage': CollageTool,
  'event-planner': EventPlannerTool,
  'form-builder': FormBuilderTool,
  // Q19 — the held-work five.
  'deck-builder': DeckBuilderTool,
  'poster-studio': PosterStudioTool,
  'landing-page': LandingPageTool,
  'certificate-studio': CertificateStudioTool,
  'wireframe-studio': WireframeStudioTool,
  // Q20 — the long-form five.
  'book-builder': BookBuilderTool,
  'screenplay-studio': ScreenplayStudioTool,
  'schema-studio': SchemaStudioTool,
  'type-specimen': TypeSpecimenTool,
  'newsletter-builder': NewsletterBuilderTool,
  // Q21 — the plan-before-the-thing five.
  'api-spec': ApiSpecTool,
  'floor-plan': FloorPlanTool,
  'storyboard': StoryboardTool,
  'itinerary': ItineraryTool,
  'product-catalog': ProductCatalogTool,
  // Q22 — the life-admin five.
  'seating-chart': SeatingChartTool,
  'family-tree': FamilyTreeTool,
  'meal-plan': MealPlanTool,
  'workout-plan': WorkoutPlanTool,
  'content-calendar': ContentCalendarTool,
  'story-bible': StoryBibleTool,
  roster: RosterBuilderTool,
  syllabus: SyllabusBuilderTool,
  'home-inventory': HomeInventoryTool,
  'baby-log': BabyLogTool,
  'habit-tracker': HabitTrackerTool,
  'subscription-tracker': SubscriptionTrackerTool,
  'vehicle-log': VehicleLogTool,
  attendance: AttendanceTool,
  'job-applications': JobApplicationsTool,
  // Q25 — the caretaker five.
  'garden-bed': GardenBedTool,
  'medication-log': MedicationLogTool,
  'release-notes': ReleaseNotesTool,
  'data-dictionary': DataDictionaryTool,
  'label-sheet': LabelSheetTool,
  // Q26 — the settle-up five.
  gradebook: GradebookTool,
  'rent-ledger': RentLedgerTool,
  'lend-borrow': LendBorrowTool,
  'debt-payoff': DebtPayoffTool,
  'test-runs': TestRunsTool,
  // Q27 — the everyday five.
  currency: CurrencyTool,
  'income-tax': IncomeTaxCalculatorTool,
  calorie: CalorieTool,
  'passport-photo': PassportPhotoTool,
  'word-to-pdf': WordToPdfTool,
  ...M1_TOOL_MAP,
}

