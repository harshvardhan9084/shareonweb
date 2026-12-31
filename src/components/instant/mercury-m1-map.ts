import type React from 'react'

// Mercury batch m1 component map — spread into instant-tool-map.ts.

import { A11yColorPairsTool } from '@/components/instant/a11y-color-pairs-tool'
import { AccentColorPickerTool } from '@/components/instant/accent-color-picker-tool'
import { ActionFigureBoxGraderTool } from '@/components/instant/action-figure-box-grader-tool'
import { ActiveRecallQuizTool } from '@/components/instant/active-recall-quiz-tool'
import { AgeCalcTool } from '@/components/instant/age-calc-tool'
import { AllowanceLedgerTool } from '@/components/instant/allowance-ledger-tool'
import { AngularScalperTool } from '@/components/instant/angular-scalper-tool'
import { AnkiToSpacedCsvTool } from '@/components/instant/anki-to-spaced-csv-tool'
import { ApartmentNoiseLeaseMatrixTool } from '@/components/instant/apartment-noise-lease-matrix-tool'
import { ApartmentSharedSuppliesTrackerTool } from '@/components/instant/apartment-shared-supplies-tracker-tool'
import { AquariumCo2BubbleTool } from '@/components/instant/aquarium-co2-bubble-tool'
import { AquariumFishCompatibilityTool } from '@/components/instant/aquarium-fish-compatibility-tool'
import { AquariumGallonageTool } from '@/components/instant/aquarium-gallonage-tool'
import { AquariumHeaterWattageTool } from '@/components/instant/aquarium-heater-wattage-tool'
import { AquariumLightParTool } from '@/components/instant/aquarium-light-par-tool'
import { AquariumQuarantineTimerTool } from '@/components/instant/aquarium-quarantine-timer-tool'
import { AquariumSaltMixTool } from '@/components/instant/aquarium-salt-mix-tool'
import { AquariumStockLevelTool } from '@/components/instant/aquarium-stock-level-tool'
import { AquariumSubstrateDepthTool } from '@/components/instant/aquarium-substrate-depth-tool'
import { ArraySamplerTool } from '@/components/instant/array-sampler-tool'
import { AsciiImageTool } from '@/components/instant/ascii-image-tool'
import { AsciiTableTool } from '@/components/instant/ascii-table-tool'
import { AsmrAudioMixerTool } from '@/components/instant/asmr-audio-mixer-tool'
import { AspectCropCalcTool } from '@/components/instant/aspect-crop-calc-tool'
import { AspectRatioCalcTool } from '@/components/instant/aspect-ratio-calc-tool'
import { AspectRatioCropGuideTool } from '@/components/instant/aspect-ratio-crop-guide-tool'
import { AttendanceTrackerTool } from '@/components/instant/attendance-tracker-tool'
import { AudioAcousticEchoTunerTool } from '@/components/instant/audio-acoustic-echo-tuner-tool'
import { AudioBeatSlicerTool } from '@/components/instant/audio-beat-slicer-tool'
import { AudioClipPacketBuilderTool } from '@/components/instant/audio-clip-packet-builder-tool'
import { AudioFaderAutomationDrawerTool } from '@/components/instant/audio-fader-automation-drawer-tool'
import { AudioKaraokeVolumeMixerTool } from '@/components/instant/audio-karaoke-volume-mixer-tool'
import { AudioMidiNoteRouteTool } from '@/components/instant/audio-midi-note-route-tool'
import { AudioPitchShiftPresetsTool } from '@/components/instant/audio-pitch-shift-presets-tool'
import { AudioRadioVoiceProcessorTool } from '@/components/instant/audio-radio-voice-processor-tool'
import { AudioReverbSimulatorTool } from '@/components/instant/audio-reverb-simulator-tool'
import { AudioRoomSoundSimulatorTool } from '@/components/instant/audio-room-sound-simulator-tool'
import { AudioSampleRateConvertTool } from '@/components/instant/audio-sample-rate-convert-tool'
import { AudioSidechainHelperTool } from '@/components/instant/audio-sidechain-helper-tool'
import { AudioSilenceGapPercentTool } from '@/components/instant/audio-silence-gap-percent-tool'
import { AudioTextureSynthTool } from '@/components/instant/audio-texture-synth-tool'
import { AudioVinylRippleTransformTool } from '@/components/instant/audio-vinyl-ripple-transform-tool'
import { AztecGeneratorTool } from '@/components/instant/aztec-generator-tool'
import { BabysitterRateNegotiatorTool } from '@/components/instant/babysitter-rate-negotiator-tool'
import { BandwidthConvertTool } from '@/components/instant/bandwidth-convert-tool'
import { BarBackStockCheckTool } from '@/components/instant/bar-back-stock-check-tool'
import { BarRecipeCostCalculatorTool } from '@/components/instant/bar-recipe-cost-calculator-tool'
import { BarRecipeCostCardTool } from '@/components/instant/bar-recipe-cost-card-tool'
import { BarStockSheetBuilderTool } from '@/components/instant/bar-stock-sheet-builder-tool'
import { BarcodeGeneratorTool } from '@/components/instant/barcode-generator-tool'
import { BarcodeSymbologyScanTool } from '@/components/instant/barcode-symbology-scan-tool'
import { BarcodeTextMixerTool } from '@/components/instant/barcode-text-mixer-tool'
import { BaseConvertTool } from '@/components/instant/base-convert-tool'
import { Base64ValidatorTool } from '@/components/instant/base64-validator-tool'
import { BathroomShowerSchedulePlannerTool } from '@/components/instant/bathroom-shower-schedule-planner-tool'
import { BatteryPack18650CalculatorTool } from '@/components/instant/battery-pack-18650-calculator-tool'
import { BeadingCordLengthConverterTool } from '@/components/instant/beading-cord-length-converter-tool'
import { BearBagHangTool } from '@/components/instant/bear-bag-hang-tool'
import { BeautyCoveraConverterTool } from '@/components/instant/beauty-covera-converter-tool'
import { BeforeAfterJoinerTool } from '@/components/instant/before-after-joiner-tool'
import { BiasBindingCalcTool } from '@/components/instant/bias-binding-calc-tool'
import { BiasGrainAnglePlotterTool } from '@/components/instant/bias-grain-angle-plotter-tool'
import { BikeCassetteGearRatioTool } from '@/components/instant/bike-cassette-gear-ratio-tool'
import { BikeChainWearCheckerTool } from '@/components/instant/bike-chain-wear-checker-tool'
import { BikeFittingReachCalculatorTool } from '@/components/instant/bike-fitting-reach-calculator-tool'
import { BikeReachStackFitterTool } from '@/components/instant/bike-reach-stack-fitter-tool'
import { BikeRotorSizeMatchTool } from '@/components/instant/bike-rotor-size-match-tool'
import { BikeSuspensionSagSetupTool } from '@/components/instant/bike-suspension-sag-setup-tool'
import { BillPaycheckMapperTool } from '@/components/instant/bill-paycheck-mapper-tool'
import { BillReminderTool } from '@/components/instant/bill-reminder-tool'
import { BinaryConverterTool } from '@/components/instant/binary-converter-tool'
import { BinauralGeneratorTool } from '@/components/instant/binaural-generator-tool'
import { BitrateCalcTool } from '@/components/instant/bitrate-calc-tool'
import { BlankLineRemoverTool } from '@/components/instant/blank-line-remover-tool'
import { BlobBgGenTool } from '@/components/instant/blob-bg-gen-tool'
import { BmrCalcTool } from '@/components/instant/bmr-calc-tool'
import { BoardGameBoxArtRemixTool } from '@/components/instant/board-game-box-art-remix-tool'
import { BoardGameEventBudgeterTool } from '@/components/instant/board-game-event-budgeter-tool'
import { BoardGameExpansionRoiTool } from '@/components/instant/board-game-expansion-roi-tool'
import { BoardGameIconScavengerTool } from '@/components/instant/board-game-icon-scavenger-tool'
import { BoardGameInsertCutlistTool } from '@/components/instant/board-game-insert-cutlist-tool'
import { BoardGameInsertMeasureTool } from '@/components/instant/board-game-insert-measure-tool'
import { BoardGameMaintenanceSchedulerTool } from '@/components/instant/board-game-maintenance-scheduler-tool'
import { BoardGameMapZoomTool } from '@/components/instant/board-game-map-zoom-tool'
import { BoardGameMeasurePartyTool } from '@/components/instant/board-game-measure-party-tool'
import { BoardGamePawnPathDrawerTool } from '@/components/instant/board-game-pawn-path-drawer-tool'
import { BoardGamePickOrderDraftTool } from '@/components/instant/board-game-pick-order-draft-tool'
import { BoardGamePlayerSeatRotatorTool } from '@/components/instant/board-game-player-seat-rotator-tool'
import { BoardGameRandomMapGeneratorTool } from '@/components/instant/board-game-random-map-generator-tool'
import { BoardGameRoundTrackerTool } from '@/components/instant/board-game-round-tracker-tool'
import { BoardGameRulebookScannerTool } from '@/components/instant/board-game-rulebook-scanner-tool'
import { BoardGameRulesCondenserTool } from '@/components/instant/board-game-rules-condenser-tool'
import { BoardGameRulesTableTool } from '@/components/instant/board-game-rules-table-tool'
import { BoardGameScoreCardReaderTool } from '@/components/instant/board-game-score-card-reader-tool'
import { BoardGameScorekeeperTool } from '@/components/instant/board-game-scorekeeper-tool'
import { BoardGameSleeveProjectionTool } from '@/components/instant/board-game-sleeve-projection-tool'
import { BoardGameTeardownTimerTool } from '@/components/instant/board-game-teardown-timer-tool'
import { BoardGameTiebreakSequenceTool } from '@/components/instant/board-game-tiebreak-sequence-tool'
import { BoardGameTileSetBuilderTool } from '@/components/instant/board-game-tile-set-builder-tool'
import { BoardGameTokenColoredTool } from '@/components/instant/board-game-token-colored-tool'
import { BoardLayoutGeneratorTool } from '@/components/instant/board-layout-generator-tool'
import { BoardStateSnapshotViewerTool } from '@/components/instant/board-state-snapshot-viewer-tool'
import { BoltPitchGaugeTool } from '@/components/instant/bolt-pitch-gauge-tool'
import { BookCoverColorPaletteTool } from '@/components/instant/book-cover-color-palette-tool'
import { BookCoverMockupFrameTool } from '@/components/instant/book-cover-mockup-frame-tool'
import { BookSpineLabelGeneratorTool } from '@/components/instant/book-spine-label-generator-tool'
import { BookTitleCaseTunerTool } from '@/components/instant/book-title-case-tuner-tool'
import { BookmarkDesignStudioTool } from '@/components/instant/bookmark-design-studio-tool'
import { BorderGeneratorTool } from '@/components/instant/border-generator-tool'
import { BoxLabelBuilderTool } from '@/components/instant/box-label-builder-tool'
import { BoxTapeEstimatorTool } from '@/components/instant/box-tape-estimator-tool'
import { BracketCheckerTool } from '@/components/instant/bracket-checker-tool'
import { BrailleTextTool } from '@/components/instant/braille-text-tool'
import { BrainstormGridTool } from '@/components/instant/brainstorm-grid-tool'
import { BrakePadWearEstimatorTool } from '@/components/instant/brake-pad-wear-estimator-tool'
import { BrandAssetLockupTool } from '@/components/instant/brand-asset-lockup-tool'
import { BrandColorSetTool } from '@/components/instant/brand-color-set-tool'
import { BreadboardVoltageProbeTool } from '@/components/instant/breadboard-voltage-probe-tool'
import { BreakEvenCalcTool } from '@/components/instant/break-even-calc-tool'
import { BrickCalcTool } from '@/components/instant/brick-calc-tool'
import { BrightnessContrastTool } from '@/components/instant/brightness-contrast-tool'
import { BudgetLumpSumTool } from '@/components/instant/budget-lump-sum-tool'
import { BudgetVarianceReportTool } from '@/components/instant/budget-variance-report-tool'
import { BudgetWaterfallChartTool } from '@/components/instant/budget-waterfall-chart-tool'
import { BusinessMileageLogTool } from '@/components/instant/business-mileage-log-tool'
import { ButtonSpacingGuideTool } from '@/components/instant/button-spacing-guide-tool'
import { ButtonStatesDesignerTool } from '@/components/instant/button-states-designer-tool'
import { ByteSizeConvertTool } from '@/components/instant/byte-size-convert-tool'
import { CacCalcTool } from '@/components/instant/cac-calc-tool'
import { CaesarCipherTool } from '@/components/instant/caesar-cipher-tool'
import { CafeBeverageCostMatrixTool } from '@/components/instant/cafe-beverage-cost-matrix-tool'
import { CafeMenuCostMarginTool } from '@/components/instant/cafe-menu-cost-margin-tool'
import { CafeOrderReceiptGeneratorTool } from '@/components/instant/cafe-order-receipt-generator-tool'
import { CafePlaylistTempoSorterTool } from '@/components/instant/cafe-playlist-tempo-sorter-tool'
import { CafeShiftCashoutTool } from '@/components/instant/cafe-shift-cashout-tool'
import { CafeShiftCoveragePlannerTool } from '@/components/instant/cafe-shift-coverage-planner-tool'
import { CafeVolumeTrafficTrackerTool } from '@/components/instant/cafe-volume-traffic-tracker-tool'
import { CaffeineHalfLifeTool } from '@/components/instant/caffeine-half-life-tool'
import { CamelCaseConvertTool } from '@/components/instant/camel-case-convert-tool'
import { CampMenuPlannerTool } from '@/components/instant/camp-menu-planner-tool'
import { CampStoveBudgetTool } from '@/components/instant/camp-stove-budget-tool'
import { CampsiteOccupancyTool } from '@/components/instant/campsite-occupancy-tool'
import { CapacitorChargeDischargePlotTool } from '@/components/instant/capacitor-charge-discharge-plot-tool'
import { CapacitorMarkingDecoderTool } from '@/components/instant/capacitor-marking-decoder-tool'
import { CarBatteryGroupSizeTool } from '@/components/instant/car-battery-group-size-tool'
import { CarBrakeBleedOrderTool } from '@/components/instant/car-brake-bleed-order-tool'
import { CarOilViscosityGuideTool } from '@/components/instant/car-oil-viscosity-guide-tool'
import { CarTimingBeltScheduleTool } from '@/components/instant/car-timing-belt-schedule-tool'
import { CarTireSizeUpgradeTool } from '@/components/instant/car-tire-size-upgrade-tool'
import { CarburetorJetSizingWheelTool } from '@/components/instant/carburetor-jet-sizing-wheel-tool'
import { CardDeckSimulatorTool } from '@/components/instant/card-deck-simulator-tool'
import { CardSleeveCountEstimatorTool } from '@/components/instant/card-sleeve-count-estimator-tool'
import { CardSleeveSizeChartTool } from '@/components/instant/card-sleeve-size-chart-tool'
import { CashEnvelopeBudgeterTool } from '@/components/instant/cash-envelope-budgeter-tool'
import { CashFlowForecastTool } from '@/components/instant/cash-flow-forecast-tool'
import { CashRegisterCountTool } from '@/components/instant/cash-register-count-tool'
import { CashRunwayTool } from '@/components/instant/cash-runway-tool'
import { ChainSlackMeasurementLogTool } from '@/components/instant/chain-slack-measurement-log-tool'
import { CharCodeConvertTool } from '@/components/instant/char-code-convert-tool'
import { CharSwapperTool } from '@/components/instant/char-swapper-tool'
import { CharsetCounterTool } from '@/components/instant/charset-counter-tool'
import { CheckdigitCalculatorTool } from '@/components/instant/checkdigit-calculator-tool'
import { ChecklistMakerTool } from '@/components/instant/checklist-maker-tool'
import { ChessBoardDownloaderTool } from '@/components/instant/chess-board-downloader-tool'
import { ChessEndgameClockTool } from '@/components/instant/chess-endgame-clock-tool'
import { ChessFenBuilderTool } from '@/components/instant/chess-fen-builder-tool'
import { ChessOpeningExplorerTool } from '@/components/instant/chess-opening-explorer-tool'
import { ChildCareHourlyCostCalcTool } from '@/components/instant/child-care-hourly-cost-calc-tool'
import { ChildTaxCreditEstimatorTool } from '@/components/instant/child-tax-credit-estimator-tool'
import { ChordVoicingCompressorTool } from '@/components/instant/chord-voicing-compressor-tool'
import { ChoreChartTool } from '@/components/instant/chore-chart-tool'
import { ChoreWheelRandomizerTool } from '@/components/instant/chore-wheel-randomizer-tool'
import { ChurchAnnouncementDesignerTool } from '@/components/instant/church-announcement-designer-tool'
import { ChurchBudgetLineItemsTool } from '@/components/instant/church-budget-line-items-tool'
import { ChurchEmailSignatureTool } from '@/components/instant/church-email-signature-tool'
import { ChurnCalcTool } from '@/components/instant/churn-calc-tool'
import { CircuitSymbolViewerTool } from '@/components/instant/circuit-symbol-viewer-tool'
import { CitationInlineFlaggerTool } from '@/components/instant/citation-inline-flagger-tool'
import { ClassSeatingChartGeneratorTool } from '@/components/instant/class-seating-chart-generator-tool'
import { ClassicCarAlternatorRippleTesterTool } from '@/components/instant/classic-car-alternator-ripple-tester-tool'
import { ClassicCarChokeTuneSimulatorTool } from '@/components/instant/classic-car-choke-tune-simulator-tool'
import { ClassicCarCollarBatteryShelfLifeTool } from '@/components/instant/classic-car-collar-battery-shelf-life-tool'
import { ClassicCarCompressionTestAnalyzerTool } from '@/components/instant/classic-car-compression-test-analyzer-tool'
import { ClassicCarEngineVacuumDecoderTool } from '@/components/instant/classic-car-engine-vacuum-decoder-tool'
import { ClassicCarFloatLevelMeasureTool } from '@/components/instant/classic-car-float-level-measure-tool'
import { ClassicCarGapVernierEyeballTool } from '@/components/instant/classic-car-gap-vernier-eyeball-tool'
import { ClassicCarMsdTimingAdvanceTool } from '@/components/instant/classic-car-msd-timing-advance-tool'
import { ClassicCarSaeMetricBoltMapperTool } from '@/components/instant/classic-car-sae-metric-bolt-mapper-tool'
import { ClassicCarStarterCurrentDrawTool } from '@/components/instant/classic-car-starter-current-draw-tool'
import { ClassicExhaustPopSyncTool } from '@/components/instant/classic-exhaust-pop-sync-tool'
import { CleaningScheduleTool } from '@/components/instant/cleaning-schedule-tool'
import { CleaningSuppliesInventoryTool } from '@/components/instant/cleaning-supplies-inventory-tool'
import { ClientFeedbackThemeClusterTool } from '@/components/instant/client-feedback-theme-cluster-tool'
import { ClientIntakeFormGeneratorTool } from '@/components/instant/client-intake-form-generator-tool'
import { ClosetCapsulePlannerTool } from '@/components/instant/closet-capsule-planner-tool'
import { ClosetOdorEliminatorTimerTool } from '@/components/instant/closet-odor-eliminator-timer-tool'
import { ClothesSizeConvertTool } from '@/components/instant/clothes-size-convert-tool'
import { ClubMemberInterestSurveyTool } from '@/components/instant/club-member-interest-survey-tool'
import { Code128EncoderDecoderTool } from '@/components/instant/code128-encoder-decoder-tool'
import { Code128GeneratorTool } from '@/components/instant/code128-generator-tool'
import { Code39GeneratorTool } from '@/components/instant/code39-generator-tool'
import { CoffeeShopShiftSignupTool } from '@/components/instant/coffee-shop-shift-signup-tool'
import { CoinCollectionValueListTool } from '@/components/instant/coin-collection-value-list-tool'
import { ColorBlindFilterMatrixTool } from '@/components/instant/color-blind-filter-matrix-tool'
import { ColorBlindSimulateTool } from '@/components/instant/color-blind-simulate-tool'
import { ColorGradingLutPreviewTool } from '@/components/instant/color-grading-lut-preview-tool'
import { ColorHarmoniesTool } from '@/components/instant/color-harmonies-tool'
import { ColorMixerTool } from '@/components/instant/color-mixer-tool'
import { ColorPaletteGenTool } from '@/components/instant/color-palette-gen-tool'
import { ColorfastnessTestTimerTool } from '@/components/instant/colorfastness-test-timer-tool'
import { ColumnExtractorTool } from '@/components/instant/column-extractor-tool'
import { ColumnMergerTool } from '@/components/instant/column-merger-tool'
import { ColumnReordererTool } from '@/components/instant/column-reorderer-tool'
import { ComicIssueGraderTool } from '@/components/instant/comic-issue-grader-tool'
import { CommaSplitterTool } from '@/components/instant/comma-splitter-tool'
import { CommentStripperTool } from '@/components/instant/comment-stripper-tool'
import { CompanionPlantingMatrixTool } from '@/components/instant/companion-planting-matrix-tool'
import { CompostCarbonNitrogenMixerTool } from '@/components/instant/compost-carbon-nitrogen-mixer-tool'
import { CompoundInterestTool } from '@/components/instant/compound-interest-tool'
import { ConcreteCalcTool } from '@/components/instant/concrete-calc-tool'
import { ConicGradientMakerTool } from '@/components/instant/conic-gradient-maker-tool'
import { ConsoleLogCleanerTool } from '@/components/instant/console-log-cleaner-tool'
import { ContactSheetMakerTool } from '@/components/instant/contact-sheet-maker-tool'
import { ContractAuditChecklistTool } from '@/components/instant/contract-audit-checklist-tool'
import { ContractRateScalerTool } from '@/components/instant/contract-rate-scaler-tool'
import { ContractRenewalScoreTool } from '@/components/instant/contract-renewal-score-tool'
import { ConventionalCommitTool } from '@/components/instant/conventional-commit-tool'
import { CookingBakerPercentageTool } from '@/components/instant/cooking-baker-percentage-tool'
import { CosmeticExpiryDecoderTool } from '@/components/instant/cosmetic-expiry-decoder-tool'
import { CountdownCalcTool } from '@/components/instant/countdown-calc-tool'
import { CoverLetterBuilderTool } from '@/components/instant/cover-letter-builder-tool'
import { CrankAngleTimingCalcTool } from '@/components/instant/crank-angle-timing-calc-tool'
import { Crc32CalcTool } from '@/components/instant/crc32-calc-tool'
import { CropImageTool } from '@/components/instant/crop-image-tool'
import { CropRotationPlannerTool } from '@/components/instant/crop-rotation-planner-tool'
import { CropSafeZonesTool } from '@/components/instant/crop-safe-zones-tool'
import { CropYieldEstimatorTool } from '@/components/instant/crop-yield-estimator-tool'
import { CspBuilderTool } from '@/components/instant/csp-builder-tool'
import { CssGridPainterTool } from '@/components/instant/css-grid-painter-tool'
import { CssMinifierTool } from '@/components/instant/css-minifier-tool'
import { CssSelectorMatchCheckerTool } from '@/components/instant/css-selector-match-checker-tool'
import { CsvChunkSplitterTool } from '@/components/instant/csv-chunk-splitter-tool'
import { CsvCleanerTool } from '@/components/instant/csv-cleaner-tool'
import { CsvColumnStatsTool } from '@/components/instant/csv-column-stats-tool'
import { CsvDataProfileSummaryTool } from '@/components/instant/csv-data-profile-summary-tool'
import { CsvDatasetSummaryViewerTool } from '@/components/instant/csv-dataset-summary-viewer-tool'
import { CsvDedupeTool } from '@/components/instant/csv-dedupe-tool'
import { CsvNumberFormatNormalizerTool } from '@/components/instant/csv-number-format-normalizer-tool'
import { CsvSchemaInferrerTool } from '@/components/instant/csv-schema-inferrer-tool'
import { CsvToHtmlTableTool } from '@/components/instant/csv-to-html-table-tool'
import { CsvToJsonlTool } from '@/components/instant/csv-to-jsonl-tool'
import { CsvToMarkdownTool } from '@/components/instant/csv-to-markdown-tool'
import { CsvToSqlTool } from '@/components/instant/csv-to-sql-tool'
import { CsvViewerTool } from '@/components/instant/csv-viewer-tool'
import { CurrencyTripWalletTool } from '@/components/instant/currency-trip-wallet-tool'
import { DailySalesSheetTool } from '@/components/instant/daily-sales-sheet-tool'
import { DailySpecialCalculatorTool } from '@/components/instant/daily-special-calculator-tool'
import { DartTransferPlotterTool } from '@/components/instant/dart-transfer-plotter-tool'
import { DataAnonymizerTool } from '@/components/instant/data-anonymizer-tool'
import { DataCsvHeadTailTool } from '@/components/instant/data-csv-head-tail-tool'
import { DataLogTailLiveTool } from '@/components/instant/data-log-tail-live-tool'
import { DataTransferTimeTool } from '@/components/instant/data-transfer-time-tool'
import { DateAddTool } from '@/components/instant/date-add-tool'
import { DateToTimestampTool } from '@/components/instant/date-to-timestamp-tool'
import { DebtAvalanchePlannerTool } from '@/components/instant/debt-avalanche-planner-tool'
import { DecibelMeterTool } from '@/components/instant/decibel-meter-tool'
import { DecimalFractionConvertTool } from '@/components/instant/decimal-fraction-convert-tool'
import { DecisionLogTool } from '@/components/instant/decision-log-tool'
import { DecisionMatrixTool } from '@/components/instant/decision-matrix-tool'
import { DelayTimeCalcTool } from '@/components/instant/delay-time-calc-tool'
import { DeliveryNoteTool } from '@/components/instant/delivery-note-tool'
import { DeliveryRouteLogTool } from '@/components/instant/delivery-route-log-tool'
import { DepositSplitPlannerTool } from '@/components/instant/deposit-split-planner-tool'
import { DesignCardGridTilerTool } from '@/components/instant/design-card-grid-tiler-tool'
import { DesignCheckerboardPatternBuilderTool } from '@/components/instant/design-checkerboard-pattern-builder-tool'
import { DesignGridOverlayComposerTool } from '@/components/instant/design-grid-overlay-composer-tool'
import { DesignMotionPathBooleanTool } from '@/components/instant/design-motion-path-boolean-tool'
import { DesignShapeMorphSimulatorTool } from '@/components/instant/design-shape-morph-simulator-tool'
import { DesignSpotlightFocusFrameTool } from '@/components/instant/design-spotlight-focus-frame-tool'
import { DeveloperCronJobValidatorTool } from '@/components/instant/developer-cron-job-validator-tool'
import { DeveloperSpdxLicenseResolverTool } from '@/components/instant/developer-spdx-license-resolver-tool'
import { DeviceMockupFrameTool } from '@/components/instant/device-mockup-frame-tool'
import { DiaperBudgetCalculatorTool } from '@/components/instant/diaper-budget-calculator-tool'
import { DiceBalanceTestLogTool } from '@/components/instant/dice-balance-test-log-tool'
import { DiceOddsSimulatorTool } from '@/components/instant/dice-odds-simulator-tool'
import { DicePipsOcrViewerTool } from '@/components/instant/dice-pips-ocr-viewer-tool'
import { DiceProbabilityTool } from '@/components/instant/dice-probability-tool'
import { DiceRollerHistoryTool } from '@/components/instant/dice-roller-history-tool'
import { DilutionCalcTool } from '@/components/instant/dilution-calc-tool'
import { DiscardPileAnalyzerTool } from '@/components/instant/discard-pile-analyzer-tool'
import { DiscountCalcTool } from '@/components/instant/discount-calc-tool'
import { DividerStyleGenTool } from '@/components/instant/divider-style-gen-tool'
import { DocTextExpanderTemplatesTool } from '@/components/instant/doc-text-expander-templates-tool'
import { DockerComposeValidatorTool } from '@/components/instant/docker-compose-validator-tool'
import { DotenvFileSorterTool } from '@/components/instant/dotenv-file-sorter-tool'
import { DotenvTemplateTool } from '@/components/instant/dotenv-template-tool'
import { DpiPrintSizeCalculatorTool } from '@/components/instant/dpi-print-size-calculator-tool'
import { DriveBeltLengthCalcTool } from '@/components/instant/drive-belt-length-calc-tool'
import { DryCleanOnlyDecoderTool } from '@/components/instant/dry-clean-only-decoder-tool'
import { DtmfGeneratorTool } from '@/components/instant/dtmf-generator-tool'
import { DuplicateColorFinderTool } from '@/components/instant/duplicate-color-finder-tool'
import { DuplicateKeyFinderTool } from '@/components/instant/duplicate-key-finder-tool'
import { DuplicateParagraphRemoverTool } from '@/components/instant/duplicate-paragraph-remover-tool'
import { DurationFormatterTool } from '@/components/instant/duration-formatter-tool'
import { DwellAngleAudioMeterTool } from '@/components/instant/dwell-angle-audio-meter-tool'
import { DynamicPricingUiTool } from '@/components/instant/dynamic-pricing-ui-tool'
import { Ean13GeneratorTool } from '@/components/instant/ean-13-generator-tool'
import { EanCheckTool } from '@/components/instant/ean-check-tool'
import { EanJanUpcCheckDigitCalcTool } from '@/components/instant/ean-jan-upc-check-digit-calc-tool'
import { EisenhowerSorterTool } from '@/components/instant/eisenhower-sorter-tool'
import { EmSizePxConvertTool } from '@/components/instant/em-size-px-convert-tool'
import { EmailExtractorTool } from '@/components/instant/email-extractor-tool'
import { EmbroideryStitchCountTool } from '@/components/instant/embroidery-stitch-count-tool'
import { EmiCalcTool } from '@/components/instant/emi-calc-tool'
import { EncodingFixerTool } from '@/components/instant/encoding-fixer-tool'
import { EnergyCostTool } from '@/components/instant/energy-cost-tool'
import { EngineKnockDetectionTool } from '@/components/instant/engine-knock-detection-tool'
import { EnvFileEditorTool } from '@/components/instant/env-file-editor-tool'
import { EnvelopeBudgetTool } from '@/components/instant/envelope-budget-tool'
import { EventBannerGeneratorTool } from '@/components/instant/event-banner-generator-tool'
import { EventBudgetAllocatorTool } from '@/components/instant/event-budget-allocator-tool'
import { EventDayEmergencyKitBuilderTool } from '@/components/instant/event-day-emergency-kit-builder-tool'
import { EventRunSheetTool } from '@/components/instant/event-run-sheet-tool'
import { EventSignupSheetGeneratorTool } from '@/components/instant/event-signup-sheet-generator-tool'
import { EventVendorComparisonTool } from '@/components/instant/event-vendor-comparison-tool'
import { EventVolunteerSignupTool } from '@/components/instant/event-volunteer-signup-tool'
import { EvictionTimelinePlannerTool } from '@/components/instant/eviction-timeline-planner-tool'
import { ExamAnswerSheetScorerTool } from '@/components/instant/exam-answer-sheet-scorer-tool'
import { ExamCheatSheetGeneratorTool } from '@/components/instant/exam-cheat-sheet-generator-tool'
import { ExamCountdownTool } from '@/components/instant/exam-countdown-tool'
import { ExamErrorLogAnalyzerTool } from '@/components/instant/exam-error-log-analyzer-tool'
import { ExamGradeBoundaryCalculatorTool } from '@/components/instant/exam-grade-boundary-calculator-tool'
import { ExamPaperScannerTool } from '@/components/instant/exam-paper-scanner-tool'
import { ExamPaperStatsTool } from '@/components/instant/exam-paper-stats-tool'
import { ExamPaperTimerTool } from '@/components/instant/exam-paper-timer-tool'
import { ExamQuestionBankShufflerTool } from '@/components/instant/exam-question-bank-shuffler-tool'
import { ExamQuestionTimerTool } from '@/components/instant/exam-question-timer-tool'
import { ExamScoreAnalyzerTool } from '@/components/instant/exam-score-analyzer-tool'
import { ExamScoreBandCalculatorTool } from '@/components/instant/exam-score-band-calculator-tool'
import { ExamScoreDistributionPlotTool } from '@/components/instant/exam-score-distribution-plot-tool'
import { ExamTimetableConflictCheckerTool } from '@/components/instant/exam-timetable-conflict-checker-tool'
import { ExamTimetableOptimizerTool } from '@/components/instant/exam-timetable-optimizer-tool'
import { ExamTimetablePlannerTool } from '@/components/instant/exam-timetable-planner-tool'
import { ExamVocabGeneratorTool } from '@/components/instant/exam-vocab-generator-tool'
import { ExifStripTool } from '@/components/instant/exif-strip-tool'
import { ExifViewerTool } from '@/components/instant/exif-viewer-tool'
import { ExitInterviewPrepperTool } from '@/components/instant/exit-interview-prepper-tool'
import { ExpenseAllocatorTool } from '@/components/instant/expense-allocator-tool'
import { ExpenseRatioCheckerTool } from '@/components/instant/expense-ratio-checker-tool'
import { ExpenseReceiptSplitterTool } from '@/components/instant/expense-receipt-splitter-tool'
import { ExpenseTrendOutlierDetectorTool } from '@/components/instant/expense-trend-outlier-detector-tool'
import { ExpiryDateTrackerTool } from '@/components/instant/expiry-date-tracker-tool'
import { FabricPlyCuttingSimulatorTool } from '@/components/instant/fabric-ply-cutting-simulator-tool'
import { FabricShrinkageCalcTool } from '@/components/instant/fabric-shrinkage-calc-tool'
import { FabricYardageEstimatorTool } from '@/components/instant/fabric-yardage-estimator-tool'
import { FadeInOutTool } from '@/components/instant/fade-in-out-tool'
import { FakeDataGeneratorTool } from '@/components/instant/fake-data-generator-tool'
import { FancyTextGeneratorTool } from '@/components/instant/fancy-text-generator-tool'
import { FaqBuilderTool } from '@/components/instant/faq-builder-tool'
import { FaviconMakerTool } from '@/components/instant/favicon-maker-tool'
import { FaviconSnippetTool } from '@/components/instant/favicon-snippet-tool'
import { FdCalcTool } from '@/components/instant/fd-calc-tool'
import { FenceWireTensionerTool } from '@/components/instant/fence-wire-tensioner-tool'
import { FencingCostTool } from '@/components/instant/fencing-cost-tool'
import { FieldRotationPlannerTool } from '@/components/instant/field-rotation-planner-tool'
import { FileEntropyViewTool } from '@/components/instant/file-entropy-view-tool'
import { FileHexViewerTool } from '@/components/instant/file-hex-viewer-tool'
import { FileIntegritySnapshotTool } from '@/components/instant/file-integrity-snapshot-tool'
import { FileSizeEstimateTool } from '@/components/instant/file-size-estimate-tool'
import { FilterThreadIdentifierTool } from '@/components/instant/filter-thread-identifier-tool'
import { FilterTrackerTool } from '@/components/instant/filter-tracker-tool'
import { FindReplaceTool } from '@/components/instant/find-replace-tool'
import { FirewoodCalculatorTool } from '@/components/instant/firewood-calculator-tool'
import { FirstAidSaKitTool } from '@/components/instant/first-aid-sa-kit-tool'
import { FixedWidthToCsvTool } from '@/components/instant/fixed-width-to-csv-tool'
import { FlashbulbLightingTool } from '@/components/instant/flashbulb-lighting-tool'
import { FlashcardCsvExporterTool } from '@/components/instant/flashcard-csv-exporter-tool'
import { FlashcardOptimizerTool } from '@/components/instant/flashcard-optimizer-tool'
import { FlashcardReviewQueueTool } from '@/components/instant/flashcard-review-queue-tool'
import { FlashcardReviewSchedulerTool } from '@/components/instant/flashcard-review-scheduler-tool'
import { FlashcardsMakerTool } from '@/components/instant/flashcards-maker-tool'
import { FleschScoreTool } from '@/components/instant/flesch-score-tool'
import { FlightConnectionBufferTool } from '@/components/instant/flight-connection-buffer-tool'
import { FlipImageTool } from '@/components/instant/flip-image-tool'
import { FontPairScorerTool } from '@/components/instant/font-pair-scorer-tool'
import { FontSubsetWoff2Tool } from '@/components/instant/font-subset-woff2-tool'
import { FontViewerTool } from '@/components/instant/font-viewer-tool'
import { ForexLotSizeCalcTool } from '@/components/instant/forex-lot-size-calc-tool'
import { FormulaUnitConverterTool } from '@/components/instant/formula-unit-converter-tool'
import { FpsCompareTool } from '@/components/instant/fps-compare-tool'
import { FragileBoxTagTool } from '@/components/instant/fragile-box-tag-tool'
import { FreelanceContractRenewalDateTrackerTool } from '@/components/instant/freelance-contract-renewal-date-tracker-tool'
import { FreelanceDayRateConverterTool } from '@/components/instant/freelance-day-rate-converter-tool'
import { FreelanceExperienceAdderTool } from '@/components/instant/freelance-experience-adder-tool'
import { FreelanceHourlyProjectBidderTool } from '@/components/instant/freelance-hourly-project-bidder-tool'
import { FreelanceInterviewQuestionPrepperTool } from '@/components/instant/freelance-interview-question-prepper-tool'
import { FreelanceInvoicePaymentTrackerTool } from '@/components/instant/freelance-invoice-payment-tracker-tool'
import { FreelanceProposalTemplateBuilderTool } from '@/components/instant/freelance-proposal-template-builder-tool'
import { FreelanceRateTool } from '@/components/instant/freelance-rate-tool'
import { FreelanceRetainerRenewalEmailTool } from '@/components/instant/freelance-retainer-renewal-email-tool'
import { FreelanceScopeCreepLoggerTool } from '@/components/instant/freelance-scope-creep-logger-tool'
import { FreelanceTaxSetAsideCalculatorTool } from '@/components/instant/freelance-tax-set-aside-calculator-tool'
import { FreelanceWeeklyTimesheetBuilderTool } from '@/components/instant/freelance-weekly-timesheet-builder-tool'
import { FridgeExpiryDateCheckerTool } from '@/components/instant/fridge-expiry-date-checker-tool'
import { FridgeInventoryDateCheckTool } from '@/components/instant/fridge-inventory-date-check-tool'
import { FrostDateCountdownWidgetTool } from '@/components/instant/frost-date-countdown-widget-tool'
import { FuelInjectorTestTimerTool } from '@/components/instant/fuel-injector-test-timer-tool'
import { FuelMixTool } from '@/components/instant/fuel-mix-tool'
import { FurnitureFitCheckerTool } from '@/components/instant/furniture-fit-checker-tool'
import { GameBoxInventoryViewerTool } from '@/components/instant/game-box-inventory-viewer-tool'
import { GameSessionPlayBookTool } from '@/components/instant/game-session-play-book-tool'
import { GameTimerBundleTool } from '@/components/instant/game-timer-bundle-tool'
import { GardenFrostShrubZoneTool } from '@/components/instant/garden-frost-shrub-zone-tool'
import { GardenHarvestYieldEstimatorTool } from '@/components/instant/garden-harvest-yield-estimator-tool'
import { GardenJournalDailyLogTool } from '@/components/instant/garden-journal-daily-log-tool'
import { GardenLayoutPlannerTool } from '@/components/instant/garden-layout-planner-tool'
import { GardenSunlightShadowMapperTool } from '@/components/instant/garden-sunlight-shadow-mapper-tool'
import { GardenTaskChecklistGeneratorTool } from '@/components/instant/garden-task-checklist-generator-tool'
import { GearRatioCadenceTool } from '@/components/instant/gear-ratio-cadence-tool'
import { GenreShelfOrganizerTool } from '@/components/instant/genre-shelf-organizer-tool'
import { GeojsonViewTool } from '@/components/instant/geojson-view-tool'
import { GiftTrackerTool } from '@/components/instant/gift-tracker-tool'
import { GitBlameStatisticsTool } from '@/components/instant/git-blame-statistics-tool'
import { GitignoreGeneratorTool } from '@/components/instant/gitignore-generator-tool'
import { GlassmorphismGenTool } from '@/components/instant/glassmorphism-gen-tool'
import { GoldenRatioCalcTool } from '@/components/instant/golden-ratio-calc-tool'
import { GopCalcTool } from '@/components/instant/gop-calc-tool'
import { GpxViewerTool } from '@/components/instant/gpx-viewer-tool'
import { GradeBoundaryVisualizerTool } from '@/components/instant/grade-boundary-visualizer-tool'
import { GradeDistributionChartTool } from '@/components/instant/grade-distribution-chart-tool'
import { GradeDistributionTableTool } from '@/components/instant/grade-distribution-table-tool'
import { GradePointCalculatorTool } from '@/components/instant/grade-point-calculator-tool'
import { GradebookAverageCalculatorTool } from '@/components/instant/gradebook-average-calculator-tool'
import { GraderScorerTool } from '@/components/instant/grader-scorer-tool'
import { GradesToGpaViewerTool } from '@/components/instant/grades-to-gpa-viewer-tool'
import { GradientBuilderTool } from '@/components/instant/gradient-builder-tool'
import { GradientImageMakerTool } from '@/components/instant/gradient-image-maker-tool'
import { GrayscaleConvertTool } from '@/components/instant/grayscale-convert-tool'
import { GreenhouseTempVentilatorTool } from '@/components/instant/greenhouse-temp-ventilator-tool'
import { GroceryListTool } from '@/components/instant/grocery-list-tool'
import { GroceryUnitPriceCompareTool } from '@/components/instant/grocery-unit-price-compare-tool'
import { Gs1AiDataMatrixBuilderTool } from '@/components/instant/gs1-ai-data-matrix-builder-tool'
import { Gs1DatamatrixGeneratorTool } from '@/components/instant/gs1-datamatrix-generator-tool'
import { Gs1LogisticsLabelBuilderTool } from '@/components/instant/gs1-logistics-label-builder-tool'
import { Gs1SsccValidatorTool } from '@/components/instant/gs1-sscc-validator-tool'
import { GuitarTunerTool } from '@/components/instant/guitar-tuner-tool'
import { GymEquipmentPlannerTool } from '@/components/instant/gym-equipment-planner-tool'
import { HarmonicaTunerTool } from '@/components/instant/harmonica-tuner-tool'
import { HarmonyVoiceLeadingAnalyzerTool } from '@/components/instant/harmony-voice-leading-analyzer-tool'
import { HarvestCrewPayrollTool } from '@/components/instant/harvest-crew-payroll-tool'
import { HarvestLossCalculatorTool } from '@/components/instant/harvest-loss-calculator-tool'
import { HashIdentifierTool } from '@/components/instant/hash-identifier-tool'
import { HashImageFingerprintTool } from '@/components/instant/hash-image-fingerprint-tool'
import { HashtagExtractorTool } from '@/components/instant/hashtag-extractor-tool'
import { HeaderNormalizerTool } from '@/components/instant/header-normalizer-tool'
import { HearingRangeTestTool } from '@/components/instant/hearing-range-test-tool'
import { HeartRateZoneTimerTool } from '@/components/instant/heart-rate-zone-timer-tool'
import { HeicExifViewerTool } from '@/components/instant/heic-exif-viewer-tool'
import { HemDropMotionSimulatorTool } from '@/components/instant/hem-drop-motion-simulator-tool'
import { HemStitchGuideTool } from '@/components/instant/hem-stitch-guide-tool'
import { HexDumpTool } from '@/components/instant/hex-dump-tool'
import { HexToRgbTool } from '@/components/instant/hex-to-rgb-tool'
import { HikeSunsetPlannerTool } from '@/components/instant/hike-sunset-planner-tool'
import { HistogramViewerTool } from '@/components/instant/histogram-viewer-tool'
import { HmacGeneratorTool } from '@/components/instant/hmac-generator-tool'
import { HomeBinderIndexTool } from '@/components/instant/home-binder-index-tool'
import { HomeMaintenanceTool } from '@/components/instant/home-maintenance-tool'
import { HomeWorkoutSpacePlannerTool } from '@/components/instant/home-workout-space-planner-tool'
import { HomeworkTrackerTool } from '@/components/instant/homework-tracker-tool'
import { HouseViewingComparisonSheetTool } from '@/components/instant/house-viewing-comparison-sheet-tool'
import { HtmlDomTreeInspectorTool } from '@/components/instant/html-dom-tree-inspector-tool'
import { HtmlEscapeTool } from '@/components/instant/html-escape-tool'
import { HtmlMinifierTool } from '@/components/instant/html-minifier-tool'
import { HtmlPreviewTool } from '@/components/instant/html-preview-tool'
import { HtmlSourceTreeViewerTool } from '@/components/instant/html-source-tree-viewer-tool'
import { HtmlTableToCsvTool } from '@/components/instant/html-table-to-csv-tool'
import { HtmlToJsxTool } from '@/components/instant/html-to-jsx-tool'
import { HttpCookieParserTool } from '@/components/instant/http-cookie-parser-tool'
import { HttpRequestBuilderTool } from '@/components/instant/http-request-builder-tool'
import { HttpStatusCodesTool } from '@/components/instant/http-status-codes-tool'
import { HueRotateTool } from '@/components/instant/hue-rotate-tool'
import { HymnChordChartTool } from '@/components/instant/hymn-chord-chart-tool'
import { HymnTempoMapTool } from '@/components/instant/hymn-tempo-map-tool'
import { IbanValidatorTool } from '@/components/instant/iban-validator-tool'
import { IconGridLayoutTool } from '@/components/instant/icon-grid-layout-tool'
import { IcsEventPropertiesViewerTool } from '@/components/instant/ics-event-properties-viewer-tool'
import { IcsViewerTool } from '@/components/instant/ics-viewer-tool'
import { IframeEmbedGeneratorTool } from '@/components/instant/iframe-embed-generator-tool'
import { IfscValidatorTool } from '@/components/instant/ifsc-validator-tool'
import { IgnitionAdvanceCalculatorTool } from '@/components/instant/ignition-advance-calculator-tool'
import { ImageAutoLevelsTool } from '@/components/instant/image-auto-levels-tool'
import { ImageBackgroundColorTool } from '@/components/instant/image-background-color-tool'
import { ImageBorderTool } from '@/components/instant/image-border-tool'
import { ImageCaptionAddTool } from '@/components/instant/image-caption-add-tool'
import { ImageCollageTool } from '@/components/instant/image-collage-tool'
import { ImageColorPickerTool } from '@/components/instant/image-color-picker-tool'
import { ImageColorReplaceTool } from '@/components/instant/image-color-replace-tool'
import { ImageColorizeBwTool } from '@/components/instant/image-colorize-bw-tool'
import { ImageCompressTool } from '@/components/instant/image-compress-tool'
import { ImageCountColorsTool } from '@/components/instant/image-count-colors-tool'
import { ImageCropCircleTool } from '@/components/instant/image-crop-circle-tool'
import { ImageDimensionsInfoTool } from '@/components/instant/image-dimensions-info-tool'
import { ImageDitherTool } from '@/components/instant/image-dither-tool'
import { ImageDuotoneMapTool } from '@/components/instant/image-duotone-map-tool'
import { ImageExifAuditTool } from '@/components/instant/image-exif-audit-tool'
import { ImageFileSizeTargetTool } from '@/components/instant/image-file-size-target-tool'
import { ImageFormatConvertTool } from '@/components/instant/image-format-convert-tool'
import { ImageHistogramMatchingTool } from '@/components/instant/image-histogram-matching-tool'
import { ImageInvertTool } from '@/components/instant/image-invert-tool'
import { ImagePadSquareTool } from '@/components/instant/image-pad-square-tool'
import { ImagePaletteAssistantTool } from '@/components/instant/image-palette-assistant-tool'
import { ImagePixelArtCreatorTool } from '@/components/instant/image-pixel-art-creator-tool'
import { ImageQuoteCardTool } from '@/components/instant/image-quote-card-tool'
import { ImageResizeBatchTool } from '@/components/instant/image-resize-batch-tool'
import { ImageRoundedCornersTool } from '@/components/instant/image-rounded-corners-tool'
import { ImageSharpenTool } from '@/components/instant/image-sharpen-tool'
import { ImageSoftenBlurTool } from '@/components/instant/image-soften-blur-tool'
import { ImageSplitGridTool } from '@/components/instant/image-split-grid-tool'
import { ImageThumbnailSetTool } from '@/components/instant/image-thumbnail-set-tool'
import { ImageTiltShiftTool } from '@/components/instant/image-tilt-shift-tool'
import { ImageToIcoTool } from '@/components/instant/image-to-ico-tool'
import { ImageVignetteTool } from '@/components/instant/image-vignette-tool'
import { ImageWatermarkTool } from '@/components/instant/image-watermark-tool'
import { IncomeIrregularBucketTool } from '@/components/instant/income-irregular-bucket-tool'
import { InflationCalcTool } from '@/components/instant/inflation-calc-tool'
import { IniParserTool } from '@/components/instant/ini-parser-tool'
import { InksPotLifeTimerTool } from '@/components/instant/inks-pot-life-timer-tool'
import { InspectionPhotoTimelineTool } from '@/components/instant/inspection-photo-timeline-tool'
import { InspectionReportBuilderTool } from '@/components/instant/inspection-report-builder-tool'
import { IntegerRomanConverterTool } from '@/components/instant/integer-roman-converter-tool'
import { InternetBillPerDeviceSplitTool } from '@/components/instant/internet-bill-per-device-split-tool'
import { IntervalTrainerTool } from '@/components/instant/interval-trainer-tool'
import { InterviewPrepTool } from '@/components/instant/interview-prep-tool'
import { InterviewQuestionTimerTool } from '@/components/instant/interview-question-timer-tool'
import { InventoryCountSheetTool } from '@/components/instant/inventory-count-sheet-tool'
import { InventoryRollAllocatorTool } from '@/components/instant/inventory-roll-allocator-tool'
import { InvisibleCharsRevealTool } from '@/components/instant/invisible-chars-reveal-tool'
import { InvoiceDueDateTrackerTool } from '@/components/instant/invoice-due-date-tracker-tool'
import { InvoiceMakerTool } from '@/components/instant/invoice-maker-tool'
import { InvoicePaymentReminderSchedulerTool } from '@/components/instant/invoice-payment-reminder-scheduler-tool'
import { IpExtractorTool } from '@/components/instant/ip-extractor-tool'
import { IpToBinaryTool } from '@/components/instant/ip-to-binary-tool'
import { IpynbNotebookDiffViewerTool } from '@/components/instant/ipynb-notebook-diff-viewer-tool'
import { IronTemperatureChartTool } from '@/components/instant/iron-temperature-chart-tool'
import { IrrigationRunCostTool } from '@/components/instant/irrigation-run-cost-tool'
import { IrrigationSchedulePlannerTool } from '@/components/instant/irrigation-schedule-planner-tool'
import { IsbnCheckTool } from '@/components/instant/isbn-check-tool'
import { ItineraryWeatherWindowTool } from '@/components/instant/itinerary-weather-window-tool'
import { IvDripRateConverterTool } from '@/components/instant/iv-drip-rate-converter-tool'
import { JobCostEstimatorTool } from '@/components/instant/job-cost-estimator-tool'
import { JobOfferCompareTool } from '@/components/instant/job-offer-compare-tool'
import { JpegQualityTuneTool } from '@/components/instant/jpeg-quality-tune-tool'
import { JsonDiffKeysTool } from '@/components/instant/json-diff-keys-tool'
import { JsonEscapeTool } from '@/components/instant/json-escape-tool'
import { JsonFlattenTool } from '@/components/instant/json-flatten-tool'
import { JsonMergeTool } from '@/components/instant/json-merge-tool'
import { JsonMinifyTool } from '@/components/instant/json-minify-tool'
import { JsonObjectCounterTool } from '@/components/instant/json-object-counter-tool'
import { JsonPathQueryTool } from '@/components/instant/json-path-query-tool'
import { JsonPrettyPathViewerTool } from '@/components/instant/json-pretty-path-viewer-tool'
import { JsonSchemaFromSampleTool } from '@/components/instant/json-schema-from-sample-tool'
import { JsonSizeReduceTool } from '@/components/instant/json-size-reduce-tool'
import { JsonToDartTool } from '@/components/instant/json-to-dart-tool'
import { JsonToEnvTool } from '@/components/instant/json-to-env-tool'
import { JsonToGoTool } from '@/components/instant/json-to-go-tool'
import { JsonToPhpArrayTool } from '@/components/instant/json-to-php-array-tool'
import { JsonToPythonTool } from '@/components/instant/json-to-python-tool'
import { JsonToSqlTool } from '@/components/instant/json-to-sql-tool'
import { JsonToTypescriptTool } from '@/components/instant/json-to-typescript-tool'
import { JsonToYamlTool } from '@/components/instant/json-to-yaml-tool'
import { JsonlToCsvTool } from '@/components/instant/jsonl-to-csv-tool'
import { KeybindingsCheatsheetTool } from '@/components/instant/keybindings-cheatsheet-tool'
import { KeyboardPressScorerTool } from '@/components/instant/keyboard-press-scorer-tool'
import { KeyframeMotionPathTool } from '@/components/instant/keyframe-motion-path-tool'
import { KeywordDensityTool } from '@/components/instant/keyword-density-tool'
import { KidsScreenTimeTool } from '@/components/instant/kids-screen-time-tool'
import { LabelShelfOrganizerTool } from '@/components/instant/label-shelf-organizer-tool'
import { LaundryDecoderTool } from '@/components/instant/laundry-decoder-tool'
import { LaundryDetergentDoseCalculatorTool } from '@/components/instant/laundry-detergent-dose-calculator-tool'
import { LayoutGridGuidesTool } from '@/components/instant/layout-grid-guides-tool'
import { LayoverItineraryBuilderTool } from '@/components/instant/layover-itinerary-builder-tool'
import { LeaseBreakEvenAnalyzerTool } from '@/components/instant/lease-break-even-analyzer-tool'
import { LeaseInventoryCheckTool } from '@/components/instant/lease-inventory-check-tool'
import { LeaseOptionTemplateTool } from '@/components/instant/lease-option-template-tool'
import { LeaseRenewalCompareTool } from '@/components/instant/lease-renewal-compare-tool'
import { LeaseRenewalLetterTool } from '@/components/instant/lease-renewal-letter-tool'
import { LeaseRenewalNoticeGeneratorTool } from '@/components/instant/lease-renewal-notice-generator-tool'
import { LeaveNoTraceScoreTool } from '@/components/instant/leave-no-trace-score-tool'
import { LedCurrentLimitingCalculatorTool } from '@/components/instant/led-current-limiting-calculator-tool'
import { LessonPlannerTool } from '@/components/instant/lesson-planner-tool'
import { LetterFormatterTool } from '@/components/instant/letter-formatter-tool'
import { LevenshteinDistanceTool } from '@/components/instant/levenshtein-distance-tool'
import { LibraryDeweyDecimalFinderTool } from '@/components/instant/library-dewey-decimal-finder-tool'
import { LibraryFineCalculatorTool } from '@/components/instant/library-fine-calculator-tool'
import { LineEndingsConvertTool } from '@/components/instant/line-endings-convert-tool'
import { LineHeightCalcTool } from '@/components/instant/line-height-calc-tool'
import { LineNumbererTool } from '@/components/instant/line-numberer-tool'
import { LineSorterTool } from '@/components/instant/line-sorter-tool'
import { LineStatsTool } from '@/components/instant/line-stats-tool'
import { LinkedinHeadlineOptimizerTool } from '@/components/instant/linkedin-headline-optimizer-tool'
import { ListAlphabetizerTool } from '@/components/instant/list-alphabetizer-tool'
import { ListToJsonTool } from '@/components/instant/list-to-json-tool'
import { LivestockFeedBudgetTool } from '@/components/instant/livestock-feed-budget-tool'
import { LivestockFeedMixerTool } from '@/components/instant/livestock-feed-mixer-tool'
import { LoanCompareTool } from '@/components/instant/loan-compare-tool'
import { LogToJsonTool } from '@/components/instant/log-to-json-tool'
import { LogViewerTool } from '@/components/instant/log-viewer-tool'
import { LoremCodeTool } from '@/components/instant/lorem-code-tool'
import { LoremGeneratorTool } from '@/components/instant/lorem-generator-tool'
import { LotteryOddsTool } from '@/components/instant/lottery-odds-tool'
import { LtvCalcTool } from '@/components/instant/ltv-calc-tool'
import { LugNutSizeMatrixTool } from '@/components/instant/lug-nut-size-matrix-tool'
import { LuhnValidatorTool } from '@/components/instant/luhn-validator-tool'
import { MacFormatterTool } from '@/components/instant/mac-formatter-tool'
import { MacroSplitPlannerTool } from '@/components/instant/macro-split-planner-tool'
import { MaintenanceRequestSorterTool } from '@/components/instant/maintenance-request-sorter-tool'
import { MakeupSkincarePairingTool } from '@/components/instant/makeup-skincare-pairing-tool'
import { MarkdownLinkCheckerTool } from '@/components/instant/markdown-link-checker-tool'
import { MarkdownPreviewTool } from '@/components/instant/markdown-preview-tool'
import { MarkdownToCsvTool } from '@/components/instant/markdown-to-csv-tool'
import { MarkdownTocTool } from '@/components/instant/markdown-toc-tool'
import { MarkupMarginTool } from '@/components/instant/markup-margin-tool'
import { MaxRepEstimatorTool } from '@/components/instant/max-rep-estimator-tool'
import { McqOptionDistributionTool } from '@/components/instant/mcq-option-distribution-tool'
import { MeeplesCountPhotoTool } from '@/components/instant/meeples-count-photo-tool'
import { MeetingAgendaTool } from '@/components/instant/meeting-agenda-tool'
import { MeetingAgendaPricingTool } from '@/components/instant/meeting-agenda-pricing-tool'
import { MeetingMinutesTool } from '@/components/instant/meeting-minutes-tool'
import { MemeMakerTool } from '@/components/instant/meme-maker-tool'
import { MenuRotatorTool } from '@/components/instant/menu-rotator-tool'
import { MetaTagsGeneratorTool } from '@/components/instant/meta-tags-generator-tool'
import { MetronomeTool } from '@/components/instant/metronome-tool'
import { MetronomeSubdivisionLoopTool } from '@/components/instant/metronome-subdivision-loop-tool'
import { MicroInteractionPreviewTool } from '@/components/instant/micro-interaction-preview-tool'
import { MidiNoteHeatmapTool } from '@/components/instant/midi-note-heatmap-tool'
import { MileageCalcTool } from '@/components/instant/mileage-calc-tool'
import { MindMapTextTool } from '@/components/instant/mind-map-text-tool'
import { MiniatureScaleConverterTool } from '@/components/instant/miniature-scale-converter-tool'
import { MixRatioTool } from '@/components/instant/mix-ratio-tool'
import { MnemonicAcronymBuilderTool } from '@/components/instant/mnemonic-acronym-builder-tool'
import { MnemonicsMakerTool } from '@/components/instant/mnemonics-maker-tool'
import { ModelKitBoxScaleComparerTool } from '@/components/instant/model-kit-box-scale-comparer-tool'
import { MorseAudioTool } from '@/components/instant/morse-audio-tool'
import { MorseCodeTool } from '@/components/instant/morse-code-tool'
import { MosaicPhotoGridTool } from '@/components/instant/mosaic-photo-grid-tool'
import { MovingChecklistTool } from '@/components/instant/moving-checklist-tool'
import { MovingTruckPackingListTool } from '@/components/instant/moving-truck-packing-list-tool'
import { Mp3TagsViewTool } from '@/components/instant/mp3-tags-view-tool'
import { MultimeterReadingAnalyzerTool } from '@/components/instant/multimeter-reading-analyzer-tool'
import { MultimeterReadingDecoderTool } from '@/components/instant/multimeter-reading-decoder-tool'
import { MutualExclusionCheckerTool } from '@/components/instant/mutual-exclusion-checker-tool'
import { NGramExtractTool } from '@/components/instant/n-gram-extract-tool'
import { NarrationPacingScriptTool } from '@/components/instant/narration-pacing-script-tool'
import { NatoTextReaderTool } from '@/components/instant/nato-text-reader-tool'
import { NeumorphismGenTool } from '@/components/instant/neumorphism-gen-tool'
import { NewbornFeedTrackingTool } from '@/components/instant/newborn-feed-tracking-tool'
import { NginxLogParseTool } from '@/components/instant/nginx-log-parse-tool'
import { NoiseCssGenTool } from '@/components/instant/noise-css-gen-tool'
import { NoiseHoursRuleSignTool } from '@/components/instant/noise-hours-rule-sign-tool'
import { NoiseTextureMakerTool } from '@/components/instant/noise-texture-maker-tool'
import { NoteFrequencyTool } from '@/components/instant/note-frequency-tool'
import { NumberExtractorTool } from '@/components/instant/number-extractor-tool'
import { NumberWordsTool } from '@/components/instant/number-words-tool'
import { NurseHandoffEmailDraftTool } from '@/components/instant/nurse-handoff-email-draft-tool'
import { NurseHuddleBoardGeneratorTool } from '@/components/instant/nurse-huddle-board-generator-tool'
import { NurseLabsResultsNormalizerTool } from '@/components/instant/nurse-labs-results-normalizer-tool'
import { NurseMedDoseCalcTool } from '@/components/instant/nurse-med-dose-calc-tool'
import { NurseMedicationCardBuilderTool } from '@/components/instant/nurse-medication-card-builder-tool'
import { NurseOvertimeCalculatorTool } from '@/components/instant/nurse-overtime-calculator-tool'
import { NurseOvertimeHoursTrackerTool } from '@/components/instant/nurse-overtime-hours-tracker-tool'
import { NursePatientHandoffMatrixTool } from '@/components/instant/nurse-patient-handoff-matrix-tool'
import { NursePaycheckEstimatorTool } from '@/components/instant/nurse-paycheck-estimator-tool'
import { NursePriorityTaskTriagerTool } from '@/components/instant/nurse-priority-task-triager-tool'
import { NurseReportCardGeneratorTool } from '@/components/instant/nurse-report-card-generator-tool'
import { NurseSalaryShiftDiffCalcTool } from '@/components/instant/nurse-salary-shift-diff-calc-tool'
import { NurseSchedulePatternGeneratorTool } from '@/components/instant/nurse-schedule-pattern-generator-tool'
import { NurseShiftHandoffCardTool } from '@/components/instant/nurse-shift-handoff-card-tool'
import { NurseShiftHandoffPhotoFlaggerTool } from '@/components/instant/nurse-shift-handoff-photo-flagger-tool'
import { NurseShiftNoteCompressorTool } from '@/components/instant/nurse-shift-note-compressor-tool'
import { NurseShiftScheduleVisualizerTool } from '@/components/instant/nurse-shift-schedule-visualizer-tool'
import { NurseShiftSwapSchedulerTool } from '@/components/instant/nurse-shift-swap-scheduler-tool'
import { NurseTaskPrioritizerTool } from '@/components/instant/nurse-task-prioritizer-tool'
import { NurseVitalTrendChartTool } from '@/components/instant/nurse-vital-trend-chart-tool'
import { NurseVitalsTimelinePlotTool } from '@/components/instant/nurse-vitals-timeline-plot-tool'
import { NursingAcuityPatientLoadCalcTool } from '@/components/instant/nursing-acuity-patient-load-calc-tool'
import { NursingNclexQuestionTimerTool } from '@/components/instant/nursing-nclex-question-timer-tool'
import { NursingShiftPayBreakdownTool } from '@/components/instant/nursing-shift-pay-breakdown-tool'
import { NursingUnitCensusTrackerTool } from '@/components/instant/nursing-unit-census-tracker-tool'
import { ObjModelViewerTool } from '@/components/instant/obj-model-viewer-tool'
import { ObjViewerTool } from '@/components/instant/obj-viewer-tool'
import { OfficeDeskPhotoFrameTool } from '@/components/instant/office-desk-photo-frame-tool'
import { OhmsLawTool } from '@/components/instant/ohms-law-tool'
import { OilChangeMileageDashboardTool } from '@/components/instant/oil-change-mileage-dashboard-tool'
import { OpAmpGainCalculatorTool } from '@/components/instant/op-amp-gain-calculator-tool'
import { OpacityScaleGenTool } from '@/components/instant/opacity-scale-gen-tool'
import { OpampBreadboardCheckerTool } from '@/components/instant/opamp-breadboard-checker-tool'
import { OpampGainBuilderTool } from '@/components/instant/opamp-gain-builder-tool'
import { OpenGraphGeneratorTool } from '@/components/instant/open-graph-generator-tool'
import { OpenapiEndpointTesterTool } from '@/components/instant/openapi-endpoint-tester-tool'
import { OrchardSprayCalculatorTool } from '@/components/instant/orchard-spray-calculator-tool'
import { OrderTicketJumbleUntanglerTool } from '@/components/instant/order-ticket-jumble-untangler-tool'
import { OtpCheckerTool } from '@/components/instant/otp-checker-tool'
import { OtpQrDecoderTool } from '@/components/instant/otp-qr-decoder-tool'
import { OtpUrlBuilderTool } from '@/components/instant/otp-url-builder-tool'
import { OutlineBuilderTool } from '@/components/instant/outline-builder-tool'
import { PaceConverterTool } from '@/components/instant/pace-converter-tool'
import { PackageJsonCleanerTool } from '@/components/instant/package-json-cleaner-tool'
import { PackingListTool } from '@/components/instant/packing-list-tool'
import { PackingListDensityPlotTool } from '@/components/instant/packing-list-density-plot-tool'
import { PackingWeatherWardrobeTool } from '@/components/instant/packing-weather-wardrobe-tool'
import { PageCountReaderEstimatorTool } from '@/components/instant/page-count-reader-estimator-tool'
import { PaintAreaTool } from '@/components/instant/paint-area-tool'
import { PaintMixingRatioCalcTool } from '@/components/instant/paint-mixing-ratio-calc-tool'
import { PaletteExtractTool } from '@/components/instant/palette-extract-tool'
import { PalindromeCheckerTool } from '@/components/instant/palindrome-checker-tool'
import { PaperKraftWeightGuideTool } from '@/components/instant/paper-kraft-weight-guide-tool'
import { ParagraphSnippetSummarizerTool } from '@/components/instant/paragraph-snippet-summarizer-tool'
import { ParentalLeaveSplitterTool } from '@/components/instant/parental-leave-splitter-tool'
import { PartyPlannerTool } from '@/components/instant/party-planner-tool'
import { PassphraseGeneratorTool } from '@/components/instant/passphrase-generator-tool'
import { PasswordBreachDatabaseTool } from '@/components/instant/password-breach-database-tool'
import { PasswordPhraseDiceTool } from '@/components/instant/password-phrase-dice-tool'
import { PasswordStrengthAuditorTool } from '@/components/instant/password-strength-auditor-tool'
import { PasswordTimingEstimatorTool } from '@/components/instant/password-timing-estimator-tool'
import { PasteUnifierTool } from '@/components/instant/paste-unifier-tool'
import { PathToCamelcaseKeysTool } from '@/components/instant/path-to-camelcase-keys-tool'
import { PatternGrainMatchTool } from '@/components/instant/pattern-grain-match-tool'
import { PatternNotchIdentifierTool } from '@/components/instant/pattern-notch-identifier-tool'
import { PatternSizeGraderTool } from '@/components/instant/pattern-size-grader-tool'
import { PatternTileMakerTool } from '@/components/instant/pattern-tile-maker-tool'
import { PcbHoleSizeConverterTool } from '@/components/instant/pcb-hole-size-converter-tool'
import { PcbTraceCurrentCapacityTool } from '@/components/instant/pcb-trace-current-capacity-tool'
import { PdfA4NormalizeTool } from '@/components/instant/pdf-a4-normalize-tool'
import { PdfBarcodeStickerizerTool } from '@/components/instant/pdf-barcode-stickerizer-tool'
import { PdfBatchStampMarginTool } from '@/components/instant/pdf-batch-stamp-margin-tool'
import { PdfBlackfillPageTool } from '@/components/instant/pdf-blackfill-page-tool'
import { PdfBookletTool } from '@/components/instant/pdf-booklet-tool'
import { PdfBookletFoldCheckTool } from '@/components/instant/pdf-booklet-fold-check-tool'
import { PdfComicPanelCropTool } from '@/components/instant/pdf-comic-panel-crop-tool'
import { PdfCompareSliderTool } from '@/components/instant/pdf-compare-slider-tool'
import { PdfCropMarginsTool } from '@/components/instant/pdf-crop-margins-tool'
import { PdfDuplicatePageDetectorTool } from '@/components/instant/pdf-duplicate-page-detector-tool'
import { PdfFlattenFormsTool } from '@/components/instant/pdf-flatten-forms-tool'
import { PdfFontSizeScannerTool } from '@/components/instant/pdf-font-size-scanner-tool'
import { PdfFormFillerTool } from '@/components/instant/pdf-form-filler-tool'
import { PdfGrayscaleTool } from '@/components/instant/pdf-grayscale-tool'
import { PdfInvertColorsTool } from '@/components/instant/pdf-invert-colors-tool'
import { PdfLayoutQcInspectorTool } from '@/components/instant/pdf-layout-qc-inspector-tool'
import { PdfMergeInterleaveTool } from '@/components/instant/pdf-merge-interleave-tool'
import { PdfMetadataEditTool } from '@/components/instant/pdf-metadata-edit-tool'
import { PdfMetadataViewTool } from '@/components/instant/pdf-metadata-view-tool'
import { PdfNupTool } from '@/components/instant/pdf-nup-tool'
import { PdfOrientationCheckTool } from '@/components/instant/pdf-orientation-check-tool'
import { PdfOutlineViewTool } from '@/components/instant/pdf-outline-view-tool'
import { PdfPageBatchRenameTool } from '@/components/instant/pdf-page-batch-rename-tool'
import { PdfPageBindingMarginCheckTool } from '@/components/instant/pdf-page-binding-margin-check-tool'
import { PdfPageBlankDetectorTool } from '@/components/instant/pdf-page-blank-detector-tool'
import { PdfPageBleedGuideTool } from '@/components/instant/pdf-page-bleed-guide-tool'
import { PdfPageCountEstimatorTool } from '@/components/instant/pdf-page-count-estimator-tool'
import { PdfPageDeleteTool } from '@/components/instant/pdf-page-delete-tool'
import { PdfPageExtractTool } from '@/components/instant/pdf-page-extract-tool'
import { PdfPageExtractOddEvenTool } from '@/components/instant/pdf-page-extract-odd-even-tool'
import { PdfPageLabelsTool } from '@/components/instant/pdf-page-labels-tool'
import { PdfPageMarginMeasurerTool } from '@/components/instant/pdf-page-margin-measurer-tool'
import { PdfPageNumberStamperTool } from '@/components/instant/pdf-page-number-stamper-tool'
import { PdfPagePairerTool } from '@/components/instant/pdf-page-pairer-tool'
import { PdfPageReorderTool } from '@/components/instant/pdf-page-reorder-tool'
import { PdfPageRotateTool } from '@/components/instant/pdf-page-rotate-tool'
import { PdfPageSizeInfoTool } from '@/components/instant/pdf-page-size-info-tool'
import { PdfPageSizePickerTool } from '@/components/instant/pdf-page-size-picker-tool'
import { PdfPageSizeUniformerTool } from '@/components/instant/pdf-page-size-uniformer-tool'
import { PdfPaperTypeGuideTool } from '@/components/instant/pdf-paper-type-guide-tool'
import { PdfPrintCheckTool } from '@/components/instant/pdf-print-check-tool'
import { PdfPrintInspectorTool } from '@/components/instant/pdf-print-inspector-tool'
import { PdfPrintReadyBleedTool } from '@/components/instant/pdf-print-ready-bleed-tool'
import { PdfRulerOverlayTool } from '@/components/instant/pdf-ruler-overlay-tool'
import { PdfScannedOcrSearchTool } from '@/components/instant/pdf-scanned-ocr-search-tool'
import { PdfSignaturePadTool } from '@/components/instant/pdf-signature-pad-tool'
import { PdfSplitByMarkerTool } from '@/components/instant/pdf-split-by-marker-tool'
import { PdfSplitEveryNTool } from '@/components/instant/pdf-split-every-n-tool'
import { PdfStampImageTool } from '@/components/instant/pdf-stamp-image-tool'
import { PdfStampSequenceTool } from '@/components/instant/pdf-stamp-sequence-tool'
import { PdfTableExtractorTool } from '@/components/instant/pdf-table-extractor-tool'
import { PdfTextSearchHighlighterTool } from '@/components/instant/pdf-text-search-highlighter-tool'
import { PdfThumbnailGridTool } from '@/components/instant/pdf-thumbnail-grid-tool'
import { PdfTileBleedCheckerTool } from '@/components/instant/pdf-tile-bleed-checker-tool'
import { PdfTransparencyFlattenerTool } from '@/components/instant/pdf-transparency-flattener-tool'
import { PdfWatermarkTextTool } from '@/components/instant/pdf-watermark-text-tool'
import { PdfWordFrequencyTool } from '@/components/instant/pdf-word-frequency-tool'
import { PdfWordsProfilerTool } from '@/components/instant/pdf-words-profiler-tool'
import { PdfZoomPanReaderTool } from '@/components/instant/pdf-zoom-pan-reader-tool'
import { Pdf417BarcodeGeneratorTool } from '@/components/instant/pdf417-barcode-generator-tool'
import { PemInspectorTool } from '@/components/instant/pem-inspector-tool'
import { PercentChangeTool } from '@/components/instant/percent-change-tool'
import { PercentageCalcTool } from '@/components/instant/percentage-calc-tool'
import { PetLogTool } from '@/components/instant/pet-log-tool'
import { PettyCashReceiptLogTool } from '@/components/instant/petty-cash-receipt-log-tool'
import { Pharma2dBarcodeBuilderTool } from '@/components/instant/pharma-2d-barcode-builder-tool'
import { PhoneAppUsageTimeBalancerTool } from '@/components/instant/phone-app-usage-time-balancer-tool'
import { PhoneBatteryDrainEstimatorTool } from '@/components/instant/phone-battery-drain-estimator-tool'
import { PhoneContrastReadingCheckTool } from '@/components/instant/phone-contrast-reading-check-tool'
import { PhoneDarkModeCheckerTool } from '@/components/instant/phone-dark-mode-checker-tool'
import { PhoneExtractorTool } from '@/components/instant/phone-extractor-tool'
import { PhoneNotchRatioTesterTool } from '@/components/instant/phone-notch-ratio-tester-tool'
import { PhoneNumberNormalizerTool } from '@/components/instant/phone-number-normalizer-tool'
import { PhoneStoragePhotoSizeTool } from '@/components/instant/phone-storage-photo-size-tool'
import { PhotoCaptionReflowTool } from '@/components/instant/photo-caption-reflow-tool'
import { PhotoToEmbroideryTool } from '@/components/instant/photo-to-embroidery-tool'
import { PinGeneratorTool } from '@/components/instant/pin-generator-tool'
import { PixelArtScalerTool } from '@/components/instant/pixel-art-scaler-tool'
import { PixelateImageTool } from '@/components/instant/pixelate-image-tool'
import { PlaceholderImageGeneratorTool } from '@/components/instant/placeholder-image-generator-tool'
import { PlankProgressionBuilderTool } from '@/components/instant/plank-progression-builder-tool'
import { PlantGrowthStagePhotoAnalyzerTool } from '@/components/instant/plant-growth-stage-photo-analyzer-tool'
import { PlantSpacingCalculatorGridTool } from '@/components/instant/plant-spacing-calculator-grid-tool'
import { PlantWateringTool } from '@/components/instant/plant-watering-tool'
import { PlantingDepthGuideTool } from '@/components/instant/planting-depth-guide-tool'
import { PleatFoldMathTool } from '@/components/instant/pleat-fold-math-tool'
import { PngChunkViewerTool } from '@/components/instant/png-chunk-viewer-tool'
import { PoMakerTool } from '@/components/instant/po-maker-tool'
import { PodcastAudienceSizeEstimatorTool } from '@/components/instant/podcast-audience-size-estimator-tool'
import { PodcastBumperMusicLoopTool } from '@/components/instant/podcast-bumper-music-loop-tool'
import { PodcastChapterMarkerTool } from '@/components/instant/podcast-chapter-marker-tool'
import { PodcastEpisodeMetaTool } from '@/components/instant/podcast-episode-meta-tool'
import { PodcastIntroOutroBuilderTool } from '@/components/instant/podcast-intro-outro-builder-tool'
import { PodcastMicCheckTool } from '@/components/instant/podcast-mic-check-tool'
import { PodcastSoundEffectTaggerTool } from '@/components/instant/podcast-sound-effect-tagger-tool'
import { PodcastTranscriptToTimestampsTool } from '@/components/instant/podcast-transcript-to-timestamps-tool'
import { PointsDwellMeterTool } from '@/components/instant/points-dwell-meter-tool'
import { PolaroidFrameTool } from '@/components/instant/polaroid-frame-tool'
import { PolyhedronNetBuilderTool } from '@/components/instant/polyhedron-net-builder-tool'
import { PomodoroTimerTool } from '@/components/instant/pomodoro-timer-tool'
import { PortfolioCaseStudyCondenserTool } from '@/components/instant/portfolio-case-study-condenser-tool'
import { PosReceiptTaxAnalyzerTool } from '@/components/instant/pos-receipt-tax-analyzer-tool'
import { PostMoveAddressListTool } from '@/components/instant/post-move-address-list-tool'
import { PowerCalcTool } from '@/components/instant/power-calc-tool'
import { PracticeLogVisualizerTool } from '@/components/instant/practice-log-visualizer-tool'
import { PrayerRequestLogTool } from '@/components/instant/prayer-request-log-tool'
import { PregnancyDueTool } from '@/components/instant/pregnancy-due-tool'
import { PricingMarkupConverterTool } from '@/components/instant/pricing-markup-converter-tool'
import { PricingTierMakerTool } from '@/components/instant/pricing-tier-maker-tool'
import { PrintDpiTool } from '@/components/instant/print-dpi-tool'
import { ProConListTool } from '@/components/instant/pro-con-list-tool'
import { ProformaMakerTool } from '@/components/instant/proforma-maker-tool'
import { ProjectEstimateTool } from '@/components/instant/project-estimate-tool'
import { ProjectQuoteBuilderTool } from '@/components/instant/project-quote-builder-tool'
import { ProjectScopeRequestFormTool } from '@/components/instant/project-scope-request-form-tool'
import { ProjectorThrowTool } from '@/components/instant/projector-throw-tool'
import { PropertyHandoverCheckTool } from '@/components/instant/property-handover-check-tool'
import { PropertyTaxProrationCalcTool } from '@/components/instant/property-tax-proration-calc-tool'
import { PuzzleChessPuzzleRankerTool } from '@/components/instant/puzzle-chess-puzzle-ranker-tool'
import { PuzzleCrosswordGridTool } from '@/components/instant/puzzle-crossword-grid-tool'
import { PuzzleNonogramGeneratorTool } from '@/components/instant/puzzle-nonogram-generator-tool'
import { PuzzleSlidingBlockSolverTool } from '@/components/instant/puzzle-sliding-block-solver-tool'
import { PuzzleSudokuSolverTool } from '@/components/instant/puzzle-sudoku-solver-tool'
import { QifBuilderTool } from '@/components/instant/qif-builder-tool'
import { QrSafetyScannerTool } from '@/components/instant/qr-safety-scanner-tool'
import { QrVersionDecoderTool } from '@/components/instant/qr-version-decoder-tool'
import { QuizTimerTool } from '@/components/instant/quiz-timer-tool'
import { QuoteMakerTool } from '@/components/instant/quote-maker-tool'
import { RadiusGeneratorTool } from '@/components/instant/radius-generator-tool'
import { RaffleDrawerTool } from '@/components/instant/raffle-drawer-tool'
import { RandomSeedTool } from '@/components/instant/random-seed-tool'
import { RdCalcTool } from '@/components/instant/rd-calc-tool'
import { ReadingGoalProgressTool } from '@/components/instant/reading-goal-progress-tool'
import { ReadingListTool } from '@/components/instant/reading-list-tool'
import { ReadingTimeTool } from '@/components/instant/reading-time-tool'
import { ReceiptMakerTool } from '@/components/instant/receipt-maker-tool'
import { ReceiptReceiptMapperTool } from '@/components/instant/receipt-receipt-mapper-tool'
import { RecipeCardTool } from '@/components/instant/recipe-card-tool'
import { RecipeScaleTool } from '@/components/instant/recipe-scale-tool'
import { RecordCollectionValueCheckTool } from '@/components/instant/record-collection-value-check-tool'
import { ReferenceRequestEmailTool } from '@/components/instant/reference-request-email-tool'
import { RegexAstViewerTool } from '@/components/instant/regex-ast-viewer-tool'
import { RegexGeneratorHarvesterTool } from '@/components/instant/regex-generator-harvester-tool'
import { RegexGeneratorSimpleTool } from '@/components/instant/regex-generator-simple-tool'
import { RegexTesterTool } from '@/components/instant/regex-tester-tool'
import { RegexVisualizeMatchTool } from '@/components/instant/regex-visualize-match-tool'
import { ReimbursementSplitterTool } from '@/components/instant/reimbursement-splitter-tool'
import { RemPxConvertTool } from '@/components/instant/rem-px-convert-tool'
import { RentEscrowCalculatorTool } from '@/components/instant/rent-escrow-calculator-tool'
import { RentIncreaseAnalyzerTool } from '@/components/instant/rent-increase-analyzer-tool'
import { RentIncreaseNoticeGeneratorTool } from '@/components/instant/rent-increase-notice-generator-tool'
import { RentPaymentSplittingTool } from '@/components/instant/rent-payment-splitting-tool'
import { RentalAdCopywriterTool } from '@/components/instant/rental-ad-copywriter-tool'
import { ResistorBandSolverTool } from '@/components/instant/resistor-band-solver-tool'
import { ResistorColorTool } from '@/components/instant/resistor-color-tool'
import { ResistorColorBandPainterTool } from '@/components/instant/resistor-color-band-painter-tool'
import { ResistorSeriesParallelCombinerTool } from '@/components/instant/resistor-series-parallel-combiner-tool'
import { ResizeImageTool } from '@/components/instant/resize-image-tool'
import { ResolutionCompareTool } from '@/components/instant/resolution-compare-tool'
import { RestDayNutritionCheckerTool } from '@/components/instant/rest-day-nutrition-checker-tool'
import { RestaurantNoiseMeterTool } from '@/components/instant/restaurant-noise-meter-tool'
import { RestaurantPrepTimelineTool } from '@/components/instant/restaurant-prep-timeline-tool'
import { ResumeAtsScoreTool } from '@/components/instant/resume-ats-score-tool'
import { ResumeBulletsTool } from '@/components/instant/resume-bullets-tool'
import { RetainerRenewalDashboardTool } from '@/components/instant/retainer-renewal-dashboard-tool'
import { RetroNotesTool } from '@/components/instant/retro-notes-tool'
import { RevisionTimetablePlannerTool } from '@/components/instant/revision-timetable-planner-tool'
import { RhythmSightReadingDrillTool } from '@/components/instant/rhythm-sight-reading-drill-tool'
import { RiemannSumPlotterTool } from '@/components/instant/riemann-sum-plotter-tool'
import { RingSizeConvertTool } from '@/components/instant/ring-size-convert-tool'
import { RingtoneMakerTool } from '@/components/instant/ringtone-maker-tool'
import { RoadTripMileageMapperTool } from '@/components/instant/road-trip-mileage-mapper-tool'
import { RobotsTxtGeneratorTool } from '@/components/instant/robots-txt-generator-tool'
import { RomanNumeralExamConverterTool } from '@/components/instant/roman-numeral-exam-converter-tool'
import { RoomDimensionPlannerTool } from '@/components/instant/room-dimension-planner-tool'
import { RoomShufflePickerTool } from '@/components/instant/room-shuffle-picker-tool'
import { RoomShuffleSchedulerTool } from '@/components/instant/room-shuffle-scheduler-tool'
import { RoommateChorePointShufflerTool } from '@/components/instant/roommate-chore-point-shuffler-tool'
import { RoommateExpenseDividerTool } from '@/components/instant/roommate-expense-divider-tool'
import { RoommateMoveOutChecklistTool } from '@/components/instant/roommate-move-out-checklist-tool'
import { RoommateNoiseMeterSignTool } from '@/components/instant/roommate-noise-meter-sign-tool'
import { RoommateRentSplitCalcTool } from '@/components/instant/roommate-rent-split-calc-tool'
import { RoommateUtilityEscrowTool } from '@/components/instant/roommate-utility-escrow-tool'
import { Rot13Tool } from '@/components/instant/rot13-tool'
import { RotateImageTool } from '@/components/instant/rotate-image-tool'
import { RouteProfileElevationTool } from '@/components/instant/route-profile-elevation-tool'
import { RowWeedPressureMapTool } from '@/components/instant/row-weed-pressure-map-tool'
import { RsvpTrackerTool } from '@/components/instant/rsvp-tracker-tool'
import { RubberStampGeneratorTool } from '@/components/instant/rubber-stamp-generator-tool'
import { RulebookPointSpotterTool } from '@/components/instant/rulebook-point-spotter-tool'
import { SafeAreaPreviewTool } from '@/components/instant/safe-area-preview-tool'
import { SalaryNegotiatorScriptTool } from '@/components/instant/salary-negotiator-script-tool'
import { SalaryPaycheckBreakdownTool } from '@/components/instant/salary-paycheck-breakdown-tool'
import { SaturationTuneTool } from '@/components/instant/saturation-tune-tool'
import { ScaleFingeringGeneratorTool } from '@/components/instant/scale-fingering-generator-tool'
import { SchoolLunchCostTrackerTool } from '@/components/instant/school-lunch-cost-tracker-tool'
import { ScorecardPhotoScorerTool } from '@/components/instant/scorecard-photo-scorer-tool'
import { ScreenDpiTool } from '@/components/instant/screen-dpi-tool'
import { ScreenSizePreviewTool } from '@/components/instant/screen-size-preview-tool'
import { ScreenshotFrameTool } from '@/components/instant/screenshot-frame-tool'
import { SeamAllowance3dUnfolderTool } from '@/components/instant/seam-allowance-3d-unfolder-tool'
import { SeamAllowanceCalcTool } from '@/components/instant/seam-allowance-calc-tool'
import { SeamAllowanceConverterTool } from '@/components/instant/seam-allowance-converter-tool'
import { SeamStressPlotterTool } from '@/components/instant/seam-stress-plotter-tool'
import { SecondsToHmsTool } from '@/components/instant/seconds-to-hms-tool'
import { SecretSplitterTool } from '@/components/instant/secret-splitter-tool'
import { SecurityDepositDeductionLogTool } from '@/components/instant/security-deposit-deduction-log-tool'
import { SecurityHeadersGraderTool } from '@/components/instant/security-headers-grader-tool'
import { SeedStartingSchedulePlannerTool } from '@/components/instant/seed-starting-schedule-planner-tool'
import { SeedViabilityTrackerTool } from '@/components/instant/seed-viability-tracker-tool'
import { SelfEmployedTaxSetasideTool } from '@/components/instant/self-employed-tax-setaside-tool'
import { SemverCompareTool } from '@/components/instant/semver-compare-tool'
import { SentenceLengthAnalyzerTool } from '@/components/instant/sentence-length-analyzer-tool'
import { SepiaFilterTool } from '@/components/instant/sepia-filter-tool'
import { SergerThreadTensionViewerTool } from '@/components/instant/serger-thread-tension-viewer-tool'
import { SermonTimerTool } from '@/components/instant/sermon-timer-tool'
import { SermonVerseSplitterTool } from '@/components/instant/sermon-verse-splitter-tool'
import { ServiceScriptCueSheetTool } from '@/components/instant/service-script-cue-sheet-tool'
import { ServiceStationRotationTool } from '@/components/instant/service-station-rotation-tool'
import { SewOrderQuoteBuilderTool } from '@/components/instant/sew-order-quote-builder-tool'
import { SewingNeedleSizeMatchTool } from '@/components/instant/sewing-needle-size-match-tool'
import { SewingVideoTutorialCaptionsTool } from '@/components/instant/sewing-video-tutorial-captions-tool'
import { ShadeGeneratorTool } from '@/components/instant/shade-generator-tool'
import { ShadowGeneratorTool } from '@/components/instant/shadow-generator-tool'
import { SharedFridgeSpacePlannerTool } from '@/components/instant/shared-fridge-space-planner-tool'
import { SharedGroceryReceiptSplitterTool } from '@/components/instant/shared-grocery-receipt-splitter-tool'
import { SharedGroceryTallyTool } from '@/components/instant/shared-grocery-tally-tool'
import { SharedMailboxLabelMakerTool } from '@/components/instant/shared-mailbox-label-maker-tool'
import { SharedPantryExpiryRadarTool } from '@/components/instant/shared-pantry-expiry-radar-tool'
import { SharedWifiQrExportTool } from '@/components/instant/shared-wifi-qr-export-tool'
import { ShelfSpineColorExtractorTool } from '@/components/instant/shelf-spine-color-extractor-tool'
import { ShoeSizeConvertTool } from '@/components/instant/shoe-size-convert-tool'
import { ShotListGeneratorVideoTool } from '@/components/instant/shot-list-generator-video-tool'
import { ShpGeodataViewerTool } from '@/components/instant/shp-geodata-viewer-tool'
import { Shutter180Tool } from '@/components/instant/shutter-180-tool'
import { SilenceTrimmerTool } from '@/components/instant/silence-trimmer-tool'
import { SimpleInterestTool } from '@/components/instant/simple-interest-tool'
import { SinkingFundSchedulerTool } from '@/components/instant/sinking-fund-scheduler-tool'
import { SipCalcTool } from '@/components/instant/sip-calc-tool'
import { SkincareDosageSchedulerTool } from '@/components/instant/skincare-dosage-scheduler-tool'
import { SkincarePatchTestGuideTool } from '@/components/instant/skincare-patch-test-guide-tool'
import { SkincareRoutineSchedulerTool } from '@/components/instant/skincare-routine-scheduler-tool'
import { SleepCycleCalcTool } from '@/components/instant/sleep-cycle-calc-tool'
import { SleepTrainScheduleBuilderTool } from '@/components/instant/sleep-train-schedule-builder-tool'
import { SlowMotionRetimerTool } from '@/components/instant/slow-motion-retimer-tool'
import { SlugifyTool } from '@/components/instant/slugify-tool'
import { SmallGroupFinderTool } from '@/components/instant/small-group-finder-tool'
import { SmartQuotesConvertTool } from '@/components/instant/smart-quotes-convert-tool'
import { SmdCodeDatabaseTool } from '@/components/instant/smd-code-database-tool'
import { SmdResistorValueDecoderTool } from '@/components/instant/smd-resistor-value-decoder-tool'
import { SocialCardTemplateTool } from '@/components/instant/social-card-template-tool'
import { SoilAmendmentRatioMixerTool } from '@/components/instant/soil-amendment-ratio-mixer-tool'
import { SolderJointInspectorTool } from '@/components/instant/solder-joint-inspector-tool'
import { SousVideTempGuideTool } from '@/components/instant/sous-vide-temp-guide-tool'
import { SpacedRepetitionSchedulerTool } from '@/components/instant/spaced-repetition-scheduler-tool'
import { SpacingLayoutComposerTool } from '@/components/instant/spacing-layout-composer-tool'
import { SpacingScaleGenTool } from '@/components/instant/spacing-scale-gen-tool'
import { SpectrogramViewTool } from '@/components/instant/spectrogram-view-tool'
import { SpellCheckerCommonTool } from '@/components/instant/spell-checker-common-tool'
import { SpfUvIndexAdvisorTool } from '@/components/instant/spf-uv-index-advisor-tool'
import { SplitBillTool } from '@/components/instant/split-bill-tool'
import { SportsCardAutographVerifierTool } from '@/components/instant/sports-card-autograph-verifier-tool'
import { SqlEscapeTool } from '@/components/instant/sql-escape-tool'
import { SqlFormatterTool } from '@/components/instant/sql-formatter-tool'
import { SqlMinifierTool } from '@/components/instant/sql-minifier-tool'
import { SqlToCsvQueryBuilderTool } from '@/components/instant/sql-to-csv-query-builder-tool'
import { SrtShiftTool } from '@/components/instant/srt-shift-tool'
import { SrtToTextTool } from '@/components/instant/srt-to-text-tool'
import { SrtToVttTool } from '@/components/instant/srt-to-vtt-tool'
import { SshKeyDiffCheckerTool } from '@/components/instant/ssh-key-diff-checker-tool'
import { SsnPhonePiiScrubberTool } from '@/components/instant/ssn-phone-pii-scrubber-tool'
import { StainRemoverCompatibilityTool } from '@/components/instant/stain-remover-compatibility-tool'
import { StainResistantCoatingGuideTool } from '@/components/instant/stain-resistant-coating-guide-tool'
import { StampPerforationCounterTool } from '@/components/instant/stamp-perforation-counter-tool'
import { StandupNotesTool } from '@/components/instant/standup-notes-tool'
import { StarterBoltPatternTool } from '@/components/instant/starter-bolt-pattern-tool'
import { SteganographyEmbedExtractTool } from '@/components/instant/steganography-embed-extract-tool'
import { StereoFieldAnalyzerTool } from '@/components/instant/stereo-field-analyzer-tool'
import { StereoTestTool } from '@/components/instant/stereo-test-tool'
import { StickerMakerTool } from '@/components/instant/sticker-maker-tool'
import { StitchCounterGridTool } from '@/components/instant/stitch-counter-grid-tool'
import { StitchDensityInspectorTool } from '@/components/instant/stitch-density-inspector-tool'
import { StitchGaugeRulerTool } from '@/components/instant/stitch-gauge-ruler-tool'
import { StlViewerTool } from '@/components/instant/stl-viewer-tool'
import { StorefrontSignPlantTool } from '@/components/instant/storefront-sign-plant-tool'
import { StreamAlertSoundBuilderTool } from '@/components/instant/stream-alert-sound-builder-tool'
import { StreamBitCurrencyEstimatorTool } from '@/components/instant/stream-bit-currency-estimator-tool'
import { StreamBrbTimerCardTool } from '@/components/instant/stream-brb-timer-card-tool'
import { StreamCallFaderTool } from '@/components/instant/stream-call-fader-tool'
import { StreamChatWordCloudTool } from '@/components/instant/stream-chat-word-cloud-tool'
import { StreamCommandCheatSheetTool } from '@/components/instant/stream-command-cheat-sheet-tool'
import { StreamDuckingMixerTool } from '@/components/instant/stream-ducking-mixer-tool'
import { StreamEqCurveTool } from '@/components/instant/stream-eq-curve-tool'
import { StreamGoalProgressCardTool } from '@/components/instant/stream-goal-progress-card-tool'
import { StreamLiveMixerTool } from '@/components/instant/stream-live-mixer-tool'
import { StreamMultiOutputDashboardTool } from '@/components/instant/stream-multi-output-dashboard-tool'
import { StreamNoiseGateTool } from '@/components/instant/stream-noise-gate-tool'
import { StreamOverlayWidgetBuilderTool } from '@/components/instant/stream-overlay-widget-builder-tool'
import { StreamPanMixerTool } from '@/components/instant/stream-pan-mixer-tool'
import { StreamPitchCorrectorTool } from '@/components/instant/stream-pitch-corrector-tool'
import { StreamPlosiveFilterTool } from '@/components/instant/stream-plosive-filter-tool'
import { StreamSceneTransitionGeneratorTool } from '@/components/instant/stream-scene-transition-generator-tool'
import { StreamUptimeTrackerTool } from '@/components/instant/stream-uptime-tracker-tool'
import { StreamVoiceEqualizerTool } from '@/components/instant/stream-voice-equalizer-tool'
import { StretchingRoutineBuilderTool } from '@/components/instant/stretching-routine-builder-tool'
import { StringCaseCodeTool } from '@/components/instant/string-case-code-tool'
import { StringEscaperTool } from '@/components/instant/string-escaper-tool'
import { StudentProgressViewerTool } from '@/components/instant/student-progress-viewer-tool'
import { StudyBreakSchedulerTool } from '@/components/instant/study-break-scheduler-tool'
import { StudyNotesCompressorTool } from '@/components/instant/study-notes-compressor-tool'
import { StudySessionTimestampLogTool } from '@/components/instant/study-session-timestamp-log-tool'
import { StudyTimeEquationTool } from '@/components/instant/study-time-equation-tool'
import { StudyTimerTool } from '@/components/instant/study-timer-tool'
import { SubnetCalculatorTool } from '@/components/instant/subnet-calculator-tool'
import { SubsStatsTool } from '@/components/instant/subs-stats-tool'
import { SubscriptionCostPerUseTool } from '@/components/instant/subscription-cost-per-use-tool'
import { SubscriptionRenewalCalendarTool } from '@/components/instant/subscription-renewal-calendar-tool'
import { SubtitleSyncAuditTool } from '@/components/instant/subtitle-sync-audit-tool'
import { SunClockTool } from '@/components/instant/sun-clock-tool'
import { SunExposureRecommenderTool } from '@/components/instant/sun-exposure-recommender-tool'
import { SvgPathAnimatorTool } from '@/components/instant/svg-path-animator-tool'
import { SvgPreviewTool } from '@/components/instant/svg-preview-tool'
import { SwotBuilderTool } from '@/components/instant/swot-builder-tool'
import { SyllableCounterTool } from '@/components/instant/syllable-counter-tool'
import { TShirtMockupMakerTool } from '@/components/instant/t-shirt-mockup-maker-tool'
import { TabSpaceConvertTool } from '@/components/instant/tab-space-convert-tool'
import { TableMarkdownTool } from '@/components/instant/table-markdown-tool'
import { TableStyleThemerTool } from '@/components/instant/table-style-themer-tool'
import { TableTurnoverSimulatorTool } from '@/components/instant/table-turnover-simulator-tool'
import { TableWaitTimeEstimatorTool } from '@/components/instant/table-wait-time-estimator-tool'
import { TabletopCampaignTrackerTool } from '@/components/instant/tabletop-campaign-tracker-tool'
import { TailwindPaletteGenTool } from '@/components/instant/tailwind-palette-gen-tool'
import { TailwindShorthandTool } from '@/components/instant/tailwind-shorthand-tool'
import { TappetNoiseAnalyzerTool } from '@/components/instant/tappet-noise-analyzer-tool'
import { TarViewerTool } from '@/components/instant/tar-viewer-tool'
import { TeacherTimesheetTool } from '@/components/instant/teacher-timesheet-tool'
import { TemplateLiteralConvertTool } from '@/components/instant/template-literal-convert-tool'
import { TempoMapVisualizerTool } from '@/components/instant/tempo-map-visualizer-tool'
import { TempoTapperTool } from '@/components/instant/tempo-tapper-tool'
import { TenantScreeningChecklistTool } from '@/components/instant/tenant-screening-checklist-tool'
import { TenantScreeningScoreTool } from '@/components/instant/tenant-screening-score-tool'
import { TentPitchGuideTool } from '@/components/instant/tent-pitch-guide-tool'
import { TextCaseConvertTool } from '@/components/instant/text-case-convert-tool'
import { TextCleanerTool } from '@/components/instant/text-cleaner-tool'
import { TextDedupeLinesTool } from '@/components/instant/text-dedupe-lines-tool'
import { TextDiffHighlighterTool } from '@/components/instant/text-diff-highlighter-tool'
import { TextEncodingViewerTool } from '@/components/instant/text-encoding-viewer-tool'
import { TextEntropyTool } from '@/components/instant/text-entropy-tool'
import { TextFillerAdderTool } from '@/components/instant/text-filler-adder-tool'
import { TextFirstLineIndentTool } from '@/components/instant/text-first-line-indent-tool'
import { TextJoinerTool } from '@/components/instant/text-joiner-tool'
import { TextRandomPickerTool } from '@/components/instant/text-random-picker-tool'
import { TextRepeatTool } from '@/components/instant/text-repeat-tool'
import { TextReverseTool } from '@/components/instant/text-reverse-tool'
import { TextSaysCountTool } from '@/components/instant/text-says-count-tool'
import { TextSentenceCaseTool } from '@/components/instant/text-sentence-case-tool'
import { TextShadowGenTool } from '@/components/instant/text-shadow-gen-tool'
import { TextToBinaryTool } from '@/components/instant/text-to-binary-tool'
import { TextToBulletTool } from '@/components/instant/text-to-bullet-tool'
import { TextTransliterateTool } from '@/components/instant/text-transliterate-tool'
import { TextTruncateTool } from '@/components/instant/text-truncate-tool'
import { TextUnderlineStylerTool } from '@/components/instant/text-underline-styler-tool'
import { TextWidthCounterTool } from '@/components/instant/text-width-counter-tool'
import { TextWrapTool } from '@/components/instant/text-wrap-tool'
import { ThreadColorMatchTool } from '@/components/instant/thread-color-match-tool'
import { ThreadConsumptionEstimatorTool } from '@/components/instant/thread-consumption-estimator-tool'
import { ThumbnailClickthroughGeneratorTool } from '@/components/instant/thumbnail-clickthrough-generator-tool'
import { TileCalcTool } from '@/components/instant/tile-calc-tool'
import { TilePatternMosaicTool } from '@/components/instant/tile-pattern-mosaic-tool'
import { TimelapseIntervalTool } from '@/components/instant/timelapse-interval-tool'
import { TimesheetCalcTool } from '@/components/instant/timesheet-calc-tool'
import { TimestampToDateTool } from '@/components/instant/timestamp-to-date-tool'
import { TimezoneAbbrResolverTool } from '@/components/instant/timezone-abbr-resolver-tool'
import { TipCalculatorTool } from '@/components/instant/tip-calculator-tool'
import { TipPoolCalculatorTool } from '@/components/instant/tip-pool-calculator-tool'
import { TitleCaseTool } from '@/components/instant/title-case-tool'
import { ToddlerMilestoneBingoTool } from '@/components/instant/toddler-milestone-bingo-tool'
import { TomlConverterTool } from '@/components/instant/toml-converter-tool'
import { ToneGeneratorTool } from '@/components/instant/tone-generator-tool'
import { TractorWheelSlipCalcTool } from '@/components/instant/tractor-wheel-slip-calc-tool'
import { TradingCardSleeveFitTool } from '@/components/instant/trading-card-sleeve-fit-tool'
import { TransistorGainCalculatorTool } from '@/components/instant/transistor-gain-calculator-tool'
import { TransistorPinoutChartTool } from '@/components/instant/transistor-pinout-chart-tool'
import { TransistorPinoutIdentifierTool } from '@/components/instant/transistor-pinout-identifier-tool'
import { TransparentPngMakerTool } from '@/components/instant/transparent-png-maker-tool'
import { TravelChecklistTool } from '@/components/instant/travel-checklist-tool'
import { TravelExpenseReceiptToastTool } from '@/components/instant/travel-expense-receipt-toast-tool'
import { TravelInsuranceCompareTool } from '@/components/instant/travel-insurance-compare-tool'
import { TravelRouteGradientTool } from '@/components/instant/travel-route-gradient-tool'
import { TravelVlogChaptererTool } from '@/components/instant/travel-vlog-chapterer-tool'
import { TripBudgetSplitterTool } from '@/components/instant/trip-budget-splitter-tool'
import { TsvConverterTool } from '@/components/instant/tsv-converter-tool'
import { TuningForkTool } from '@/components/instant/tuning-fork-tool'
import { TurnOrderMarkerGeneratorTool } from '@/components/instant/turn-order-marker-generator-tool'
import { TurnTrackerWheelTool } from '@/components/instant/turn-tracker-wheel-tool'
import { TvSizeCompareTool } from '@/components/instant/tv-size-compare-tool'
import { TweetSplitterTool } from '@/components/instant/tweet-splitter-tool'
import { TypePairingMatcherTool } from '@/components/instant/type-pairing-matcher-tool'
import { TypeScaleGenTool } from '@/components/instant/type-scale-gen-tool'
import { UnderlineStyleGenTool } from '@/components/instant/underline-style-gen-tool'
import { UnicodeConfusablesDetectorTool } from '@/components/instant/unicode-confusables-detector-tool'
import { UnicodeNormalizerTool } from '@/components/instant/unicode-normalizer-tool'
import { UnitAngleTool } from '@/components/instant/unit-angle-tool'
import { UnitAreaTool } from '@/components/instant/unit-area-tool'
import { UnitEnergyTool } from '@/components/instant/unit-energy-tool'
import { UnitFuelTool } from '@/components/instant/unit-fuel-tool'
import { UnitLengthTool } from '@/components/instant/unit-length-tool'
import { UnitPowerTool } from '@/components/instant/unit-power-tool'
import { UnitPressureTool } from '@/components/instant/unit-pressure-tool'
import { UnitSpeedTool } from '@/components/instant/unit-speed-tool'
import { UnitTemperatureTool } from '@/components/instant/unit-temperature-tool'
import { UnitVolumeTool } from '@/components/instant/unit-volume-tool'
import { UnitWeightTool } from '@/components/instant/unit-weight-tool'
import { UnixPathConvertTool } from '@/components/instant/unix-path-convert-tool'
import { UpcAGeneratorTool } from '@/components/instant/upc-a-generator-tool'
import { UpcCheckTool } from '@/components/instant/upc-check-tool'
import { UpiValidatorTool } from '@/components/instant/upi-validator-tool'
import { UploadTimeTool } from '@/components/instant/upload-time-tool'
import { UrgentFundGoalTool } from '@/components/instant/urgent-fund-goal-tool'
import { UrlExtractorTool } from '@/components/instant/url-extractor-tool'
import { UrlParamsBuilderTool } from '@/components/instant/url-params-builder-tool'
import { UrlPathTreeBuilderTool } from '@/components/instant/url-path-tree-builder-tool'
import { UrlQueryParserTool } from '@/components/instant/url-query-parser-tool'
import { UrlSanitizerTool } from '@/components/instant/url-sanitizer-tool'
import { UrlScreenshotMockGeneratorTool } from '@/components/instant/url-screenshot-mock-generator-tool'
import { UserAgentParserTool } from '@/components/instant/user-agent-parser-tool'
import { UtilityBillAllocatorTool } from '@/components/instant/utility-bill-allocator-tool'
import { UuidBatchTool } from '@/components/instant/uuid-batch-tool'
import { VacuumGaugeInterpreterTool } from '@/components/instant/vacuum-gauge-interpreter-tool'
import { ValveShimThicknessTool } from '@/components/instant/valve-shim-thickness-tool'
import { ValveTrainTickTimerTool } from '@/components/instant/valve-train-tick-timer-tool'
import { VarNameSwitcherTool } from '@/components/instant/var-name-switcher-tool'
import { VatGstCalcTool } from '@/components/instant/vat-gst-calc-tool'
import { VcardMakerTool } from '@/components/instant/vcard-maker-tool'
import { VcardParserTool } from '@/components/instant/vcard-parser-tool'
import { VcfViewerTool } from '@/components/instant/vcf-viewer-tool'
import { VideoColorGradingLiftGammaGainTool } from '@/components/instant/video-color-grading-lift-gamma-gain-tool'
import { VideoColorSpaceHistogramTool } from '@/components/instant/video-color-space-histogram-tool'
import { VideoFaceBlurTrackerTool } from '@/components/instant/video-face-blur-tracker-tool'
import { VideoFrameBlendInterpolatorTool } from '@/components/instant/video-frame-blend-interpolator-tool'
import { VideoFrameFreezeFrameTool } from '@/components/instant/video-frame-freeze-frame-tool'
import { VideoFrameGrabEmailTool } from '@/components/instant/video-frame-grab-email-tool'
import { VideoLoopOneshotTool } from '@/components/instant/video-loop-oneshot-tool'
import { VideoMetadataViewTool } from '@/components/instant/video-metadata-view-tool'
import { VideoMotioBlurTrailTool } from '@/components/instant/video-motio-blur-trail-tool'
import { VideoMotionTrailScrubberTool } from '@/components/instant/video-motion-trail-scrubber-tool'
import { VideoNoiseGrainMixerTool } from '@/components/instant/video-noise-grain-mixer-tool'
import { VideoNoiseReductionMetadataTool } from '@/components/instant/video-noise-reduction-metadata-tool'
import { VideoPatternLoopDetectTool } from '@/components/instant/video-pattern-loop-detect-tool'
import { VideoSceneEditMarkerTool } from '@/components/instant/video-scene-edit-marker-tool'
import { VideoSegmentDuplicatorTool } from '@/components/instant/video-segment-duplicator-tool'
import { VideoSlowMoRemoverTool } from '@/components/instant/video-slow-mo-remover-tool'
import { VideoSubtitleWordPulseTool } from '@/components/instant/video-subtitle-word-pulse-tool'
import { VideoTimelineScriptTool } from '@/components/instant/video-timeline-script-tool'
import { VideoTitleCardFactoryTool } from '@/components/instant/video-title-card-factory-tool'
import { VideoTitleThumbnailFitterTool } from '@/components/instant/video-title-thumbnail-fitter-tool'
import { VideoTransitionPreviewerTool } from '@/components/instant/video-transition-previewer-tool'
import { VideoVhsChromaticAberrationTool } from '@/components/instant/video-vhs-chromatic-aberration-tool'
import { VideoWebcamFlipPreviewTool } from '@/components/instant/video-webcam-flip-preview-tool'
import { VideoYoutubeCardSplitterTool } from '@/components/instant/video-youtube-card-splitter-tool'
import { VideoZoomPanToolTool } from '@/components/instant/video-zoom-pan-tool-tool'
import { VigenereCipherTool } from '@/components/instant/vigenere-cipher-tool'
import { VinylRecordSleeveSizeTool } from '@/components/instant/vinyl-record-sleeve-size-tool'
import { VisaRequirementsChecklistTool } from '@/components/instant/visa-requirements-checklist-tool'
import { VisitorFollowupSchedulerTool } from '@/components/instant/visitor-followup-scheduler-tool'
import { VocabListTool } from '@/components/instant/vocab-list-tool'
import { VocalWarmupPatternBuilderTool } from '@/components/instant/vocal-warmup-pattern-builder-tool'
import { VoiceoverScriptTimerTool } from '@/components/instant/voiceover-script-timer-tool'
import { VolunteerRoleRotatorTool } from '@/components/instant/volunteer-role-rotator-tool'
import { WarrantyTrackerTool } from '@/components/instant/warranty-tracker-tool'
import { WashingMachineLoadSizeEstimatorTool } from '@/components/instant/washing-machine-load-size-estimator-tool'
import { WatchlistTrackerTool } from '@/components/instant/watchlist-tracker-tool'
import { WaterIntakeTool } from '@/components/instant/water-intake-tool'
import { WavCutterTool } from '@/components/instant/wav-cutter-tool'
import { WavInfoTool } from '@/components/instant/wav-info-tool'
import { WavJoinerTool } from '@/components/instant/wav-joiner-tool'
import { WavNormalizeTool } from '@/components/instant/wav-normalize-tool'
import { WavPeakMeterTool } from '@/components/instant/wav-peak-meter-tool'
import { WaveBgGenTool } from '@/components/instant/wave-bg-gen-tool'
import { WaveformViewTool } from '@/components/instant/waveform-view-tool'
import { WeatherGapHistogramTool } from '@/components/instant/weather-gap-histogram-tool'
import { WebArchiveToMarkdownTool } from '@/components/instant/web-archive-to-markdown-tool'
import { WebAssemblyModuleInspectorTool } from '@/components/instant/web-assembly-module-inspector-tool'
import { WebpConverterTool } from '@/components/instant/webp-converter-tool'
import { WebpMetadataPreviewTool } from '@/components/instant/webp-metadata-preview-tool'
import { WeddingBudgetAllocatorTool } from '@/components/instant/wedding-budget-allocator-tool'
import { WeddingGuestRsvpTrackerTool } from '@/components/instant/wedding-guest-rsvp-tracker-tool'
import { WeddingWebsiteContentPlannerTool } from '@/components/instant/wedding-website-content-planner-tool'
import { WeekNumberTool } from '@/components/instant/week-number-tool'
import { WhiteNoiseTool } from '@/components/instant/white-noise-tool'
import { WhitespaceNormalizerTool } from '@/components/instant/whitespace-normalizer-tool'
import { WifiCardTool } from '@/components/instant/wifi-card-tool'
import { WifiPassphraseAnalyzerTool } from '@/components/instant/wifi-passphrase-analyzer-tool'
import { WireframeBrowserChromeTool } from '@/components/instant/wireframe-browser-chrome-tool'
import { WoodMakerMetricDowelCalcTool } from '@/components/instant/wood-maker-metric-dowel-calc-tool'
import { WordCounterTool } from '@/components/instant/word-counter-tool'
import { WordcloudPhraseExtractorTool } from '@/components/instant/wordcloud-phrase-extractor-tool'
import { WordsToNumberTool } from '@/components/instant/words-to-number-tool'
import { WorkoutVolumeTrackingTool } from '@/components/instant/workout-volume-tracking-tool'
import { WrenchSizeConverterTool } from '@/components/instant/wrench-size-converter-tool'
import { X509CertificateParserTool } from '@/components/instant/x509-certificate-parser-tool'
import { X509ChainVisualizerTool } from '@/components/instant/x509-chain-visualizer-tool'
import { XmlFormatterTool } from '@/components/instant/xml-formatter-tool'
import { XmlToJsonTool } from '@/components/instant/xml-to-json-tool'
import { XorCipherTool } from '@/components/instant/xor-cipher-tool'
import { XssEscapeTool } from '@/components/instant/xss-escape-tool'
import { YamlFormatterTool } from '@/components/instant/yaml-formatter-tool'
import { YamlPathExtractorTool } from '@/components/instant/yaml-path-extractor-tool'
import { ZalgoTextTool } from '@/components/instant/zalgo-text-tool'
import { ZenerVoltageRegulatorDesignTool } from '@/components/instant/zener-voltage-regulator-design-tool'
import { ZipperLengthGuideTool } from '@/components/instant/zipper-length-guide-tool'

export const M1_TOOL_MAP: Record<string, React.ComponentType> = {
  'a11y-color-pairs': A11yColorPairsTool,
  'accent-color-picker': AccentColorPickerTool,
  'action-figure-box-grader': ActionFigureBoxGraderTool,
  'active-recall-quiz': ActiveRecallQuizTool,
  'age-calc': AgeCalcTool,
  'allowance-ledger': AllowanceLedgerTool,
  'angular-scalper': AngularScalperTool,
  'anki-to-spaced-csv': AnkiToSpacedCsvTool,
  'apartment-noise-lease-matrix': ApartmentNoiseLeaseMatrixTool,
  'apartment-shared-supplies-tracker': ApartmentSharedSuppliesTrackerTool,
  'aquarium-co2-bubble': AquariumCo2BubbleTool,
  'aquarium-fish-compatibility': AquariumFishCompatibilityTool,
  'aquarium-gallonage': AquariumGallonageTool,
  'aquarium-heater-wattage': AquariumHeaterWattageTool,
  'aquarium-light-par': AquariumLightParTool,
  'aquarium-quarantine-timer': AquariumQuarantineTimerTool,
  'aquarium-salt-mix': AquariumSaltMixTool,
  'aquarium-stock-level': AquariumStockLevelTool,
  'aquarium-substrate-depth': AquariumSubstrateDepthTool,
  'array-sampler': ArraySamplerTool,
  'ascii-image': AsciiImageTool,
  'ascii-table': AsciiTableTool,
  'asmr-audio-mixer': AsmrAudioMixerTool,
  'aspect-crop-calc': AspectCropCalcTool,
  'aspect-ratio-calc': AspectRatioCalcTool,
  'aspect-ratio-crop-guide': AspectRatioCropGuideTool,
  'attendance-tracker': AttendanceTrackerTool,
  'audio-acoustic-echo-tuner': AudioAcousticEchoTunerTool,
  'audio-beat-slicer': AudioBeatSlicerTool,
  'audio-clip-packet-builder': AudioClipPacketBuilderTool,
  'audio-fader-automation-drawer': AudioFaderAutomationDrawerTool,
  'audio-karaoke-volume-mixer': AudioKaraokeVolumeMixerTool,
  'audio-midi-note-route': AudioMidiNoteRouteTool,
  'audio-pitch-shift-presets': AudioPitchShiftPresetsTool,
  'audio-radio-voice-processor': AudioRadioVoiceProcessorTool,
  'audio-reverb-simulator': AudioReverbSimulatorTool,
  'audio-room-sound-simulator': AudioRoomSoundSimulatorTool,
  'audio-sample-rate-convert': AudioSampleRateConvertTool,
  'audio-sidechain-helper': AudioSidechainHelperTool,
  'audio-silence-gap-percent': AudioSilenceGapPercentTool,
  'audio-texture-synth': AudioTextureSynthTool,
  'audio-vinyl-ripple-transform': AudioVinylRippleTransformTool,
  'aztec-generator': AztecGeneratorTool,
  'babysitter-rate-negotiator': BabysitterRateNegotiatorTool,
  'bandwidth-convert': BandwidthConvertTool,
  'bar-back-stock-check': BarBackStockCheckTool,
  'bar-recipe-cost-calculator': BarRecipeCostCalculatorTool,
  'bar-recipe-cost-card': BarRecipeCostCardTool,
  'bar-stock-sheet-builder': BarStockSheetBuilderTool,
  'barcode-generator': BarcodeGeneratorTool,
  'barcode-symbology-scan': BarcodeSymbologyScanTool,
  'barcode-text-mixer': BarcodeTextMixerTool,
  'base-convert': BaseConvertTool,
  'base64-validator': Base64ValidatorTool,
  'bathroom-shower-schedule-planner': BathroomShowerSchedulePlannerTool,
  'battery-pack-18650-calculator': BatteryPack18650CalculatorTool,
  'beading-cord-length-converter': BeadingCordLengthConverterTool,
  'bear-bag-hang': BearBagHangTool,
  'beauty-covera-converter': BeautyCoveraConverterTool,
  'before-after-joiner': BeforeAfterJoinerTool,
  'bias-binding-calc': BiasBindingCalcTool,
  'bias-grain-angle-plotter': BiasGrainAnglePlotterTool,
  'bike-cassette-gear-ratio': BikeCassetteGearRatioTool,
  'bike-chain-wear-checker': BikeChainWearCheckerTool,
  'bike-fitting-reach-calculator': BikeFittingReachCalculatorTool,
  'bike-reach-stack-fitter': BikeReachStackFitterTool,
  'bike-rotor-size-match': BikeRotorSizeMatchTool,
  'bike-suspension-sag-setup': BikeSuspensionSagSetupTool,
  'bill-paycheck-mapper': BillPaycheckMapperTool,
  'bill-reminder': BillReminderTool,
  'binary-converter': BinaryConverterTool,
  'binaural-generator': BinauralGeneratorTool,
  'bitrate-calc': BitrateCalcTool,
  'blank-line-remover': BlankLineRemoverTool,
  'blob-bg-gen': BlobBgGenTool,
  'bmr-calc': BmrCalcTool,
  'board-game-box-art-remix': BoardGameBoxArtRemixTool,
  'board-game-event-budgeter': BoardGameEventBudgeterTool,
  'board-game-expansion-roi': BoardGameExpansionRoiTool,
  'board-game-icon-scavenger': BoardGameIconScavengerTool,
  'board-game-insert-cutlist': BoardGameInsertCutlistTool,
  'board-game-insert-measure': BoardGameInsertMeasureTool,
  'board-game-maintenance-scheduler': BoardGameMaintenanceSchedulerTool,
  'board-game-map-zoom': BoardGameMapZoomTool,
  'board-game-measure-party': BoardGameMeasurePartyTool,
  'board-game-pawn-path-drawer': BoardGamePawnPathDrawerTool,
  'board-game-pick-order-draft': BoardGamePickOrderDraftTool,
  'board-game-player-seat-rotator': BoardGamePlayerSeatRotatorTool,
  'board-game-random-map-generator': BoardGameRandomMapGeneratorTool,
  'board-game-round-tracker': BoardGameRoundTrackerTool,
  'board-game-rulebook-scanner': BoardGameRulebookScannerTool,
  'board-game-rules-condenser': BoardGameRulesCondenserTool,
  'board-game-rules-table': BoardGameRulesTableTool,
  'board-game-score-card-reader': BoardGameScoreCardReaderTool,
  'board-game-scorekeeper': BoardGameScorekeeperTool,
  'board-game-sleeve-projection': BoardGameSleeveProjectionTool,
  'board-game-teardown-timer': BoardGameTeardownTimerTool,
  'board-game-tiebreak-sequence': BoardGameTiebreakSequenceTool,
  'board-game-tile-set-builder': BoardGameTileSetBuilderTool,
  'board-game-token-colored': BoardGameTokenColoredTool,
  'board-layout-generator': BoardLayoutGeneratorTool,
  'board-state-snapshot-viewer': BoardStateSnapshotViewerTool,
  'bolt-pitch-gauge': BoltPitchGaugeTool,
  'book-cover-color-palette': BookCoverColorPaletteTool,
  'book-cover-mockup-frame': BookCoverMockupFrameTool,
  'book-spine-label-generator': BookSpineLabelGeneratorTool,
  'book-title-case-tuner': BookTitleCaseTunerTool,
  'bookmark-design-studio': BookmarkDesignStudioTool,
  'border-generator': BorderGeneratorTool,
  'box-label-builder': BoxLabelBuilderTool,
  'box-tape-estimator': BoxTapeEstimatorTool,
  'bracket-checker': BracketCheckerTool,
  'braille-text': BrailleTextTool,
  'brainstorm-grid': BrainstormGridTool,
  'brake-pad-wear-estimator': BrakePadWearEstimatorTool,
  'brand-asset-lockup': BrandAssetLockupTool,
  'brand-color-set': BrandColorSetTool,
  'breadboard-voltage-probe': BreadboardVoltageProbeTool,
  'break-even-calc': BreakEvenCalcTool,
  'brick-calc': BrickCalcTool,
  'brightness-contrast': BrightnessContrastTool,
  'budget-lump-sum': BudgetLumpSumTool,
  'budget-variance-report': BudgetVarianceReportTool,
  'budget-waterfall-chart': BudgetWaterfallChartTool,
  'business-mileage-log': BusinessMileageLogTool,
  'button-spacing-guide': ButtonSpacingGuideTool,
  'button-states-designer': ButtonStatesDesignerTool,
  'byte-size-convert': ByteSizeConvertTool,
  'cac-calc': CacCalcTool,
  'caesar-cipher': CaesarCipherTool,
  'cafe-beverage-cost-matrix': CafeBeverageCostMatrixTool,
  'cafe-menu-cost-margin': CafeMenuCostMarginTool,
  'cafe-order-receipt-generator': CafeOrderReceiptGeneratorTool,
  'cafe-playlist-tempo-sorter': CafePlaylistTempoSorterTool,
  'cafe-shift-cashout': CafeShiftCashoutTool,
  'cafe-shift-coverage-planner': CafeShiftCoveragePlannerTool,
  'cafe-volume-traffic-tracker': CafeVolumeTrafficTrackerTool,
  'caffeine-half-life': CaffeineHalfLifeTool,
  'camel-case-convert': CamelCaseConvertTool,
  'camp-menu-planner': CampMenuPlannerTool,
  'camp-stove-budget': CampStoveBudgetTool,
  'campsite-occupancy': CampsiteOccupancyTool,
  'capacitor-charge-discharge-plot': CapacitorChargeDischargePlotTool,
  'capacitor-marking-decoder': CapacitorMarkingDecoderTool,
  'car-battery-group-size': CarBatteryGroupSizeTool,
  'car-brake-bleed-order': CarBrakeBleedOrderTool,
  'car-oil-viscosity-guide': CarOilViscosityGuideTool,
  'car-timing-belt-schedule': CarTimingBeltScheduleTool,
  'car-tire-size-upgrade': CarTireSizeUpgradeTool,
  'carburetor-jet-sizing-wheel': CarburetorJetSizingWheelTool,
  'card-deck-simulator': CardDeckSimulatorTool,
  'card-sleeve-count-estimator': CardSleeveCountEstimatorTool,
  'card-sleeve-size-chart': CardSleeveSizeChartTool,
  'cash-envelope-budgeter': CashEnvelopeBudgeterTool,
  'cash-flow-forecast': CashFlowForecastTool,
  'cash-register-count': CashRegisterCountTool,
  'cash-runway': CashRunwayTool,
  'chain-slack-measurement-log': ChainSlackMeasurementLogTool,
  'char-code-convert': CharCodeConvertTool,
  'char-swapper': CharSwapperTool,
  'charset-counter': CharsetCounterTool,
  'checkdigit-calculator': CheckdigitCalculatorTool,
  'checklist-maker': ChecklistMakerTool,
  'chess-board-downloader': ChessBoardDownloaderTool,
  'chess-endgame-clock': ChessEndgameClockTool,
  'chess-fen-builder': ChessFenBuilderTool,
  'chess-opening-explorer': ChessOpeningExplorerTool,
  'child-care-hourly-cost-calc': ChildCareHourlyCostCalcTool,
  'child-tax-credit-estimator': ChildTaxCreditEstimatorTool,
  'chord-voicing-compressor': ChordVoicingCompressorTool,
  'chore-chart': ChoreChartTool,
  'chore-wheel-randomizer': ChoreWheelRandomizerTool,
  'church-announcement-designer': ChurchAnnouncementDesignerTool,
  'church-budget-line-items': ChurchBudgetLineItemsTool,
  'church-email-signature': ChurchEmailSignatureTool,
  'churn-calc': ChurnCalcTool,
  'circuit-symbol-viewer': CircuitSymbolViewerTool,
  'citation-inline-flagger': CitationInlineFlaggerTool,
  'class-seating-chart-generator': ClassSeatingChartGeneratorTool,
  'classic-car-alternator-ripple-tester': ClassicCarAlternatorRippleTesterTool,
  'classic-car-choke-tune-simulator': ClassicCarChokeTuneSimulatorTool,
  'classic-car-collar-battery-shelf-life': ClassicCarCollarBatteryShelfLifeTool,
  'classic-car-compression-test-analyzer': ClassicCarCompressionTestAnalyzerTool,
  'classic-car-engine-vacuum-decoder': ClassicCarEngineVacuumDecoderTool,
  'classic-car-float-level-measure': ClassicCarFloatLevelMeasureTool,
  'classic-car-gap-vernier-eyeball': ClassicCarGapVernierEyeballTool,
  'classic-car-msd-timing-advance': ClassicCarMsdTimingAdvanceTool,
  'classic-car-sae-metric-bolt-mapper': ClassicCarSaeMetricBoltMapperTool,
  'classic-car-starter-current-draw': ClassicCarStarterCurrentDrawTool,
  'classic-exhaust-pop-sync': ClassicExhaustPopSyncTool,
  'cleaning-schedule': CleaningScheduleTool,
  'cleaning-supplies-inventory': CleaningSuppliesInventoryTool,
  'client-feedback-theme-cluster': ClientFeedbackThemeClusterTool,
  'client-intake-form-generator': ClientIntakeFormGeneratorTool,
  'closet-capsule-planner': ClosetCapsulePlannerTool,
  'closet-odor-eliminator-timer': ClosetOdorEliminatorTimerTool,
  'clothes-size-convert': ClothesSizeConvertTool,
  'club-member-interest-survey': ClubMemberInterestSurveyTool,
  'code128-encoder-decoder': Code128EncoderDecoderTool,
  'code128-generator': Code128GeneratorTool,
  'code39-generator': Code39GeneratorTool,
  'coffee-shop-shift-signup': CoffeeShopShiftSignupTool,
  'coin-collection-value-list': CoinCollectionValueListTool,
  'color-blind-filter-matrix': ColorBlindFilterMatrixTool,
  'color-blind-simulate': ColorBlindSimulateTool,
  'color-grading-lut-preview': ColorGradingLutPreviewTool,
  'color-harmonies': ColorHarmoniesTool,
  'color-mixer': ColorMixerTool,
  'color-palette-gen': ColorPaletteGenTool,
  'colorfastness-test-timer': ColorfastnessTestTimerTool,
  'column-extractor': ColumnExtractorTool,
  'column-merger': ColumnMergerTool,
  'column-reorderer': ColumnReordererTool,
  'comic-issue-grader': ComicIssueGraderTool,
  'comma-splitter': CommaSplitterTool,
  'comment-stripper': CommentStripperTool,
  'companion-planting-matrix': CompanionPlantingMatrixTool,
  'compost-carbon-nitrogen-mixer': CompostCarbonNitrogenMixerTool,
  'compound-interest': CompoundInterestTool,
  'concrete-calc': ConcreteCalcTool,
  'conic-gradient-maker': ConicGradientMakerTool,
  'console-log-cleaner': ConsoleLogCleanerTool,
  'contact-sheet-maker': ContactSheetMakerTool,
  'contract-audit-checklist': ContractAuditChecklistTool,
  'contract-rate-scaler': ContractRateScalerTool,
  'contract-renewal-score': ContractRenewalScoreTool,
  'conventional-commit': ConventionalCommitTool,
  'cooking-baker-percentage': CookingBakerPercentageTool,
  'cosmetic-expiry-decoder': CosmeticExpiryDecoderTool,
  'countdown-calc': CountdownCalcTool,
  'cover-letter-builder': CoverLetterBuilderTool,
  'crank-angle-timing-calc': CrankAngleTimingCalcTool,
  'crc32-calc': Crc32CalcTool,
  'crop-image': CropImageTool,
  'crop-rotation-planner': CropRotationPlannerTool,
  'crop-safe-zones': CropSafeZonesTool,
  'crop-yield-estimator': CropYieldEstimatorTool,
  'csp-builder': CspBuilderTool,
  'css-grid-painter': CssGridPainterTool,
  'css-minifier': CssMinifierTool,
  'css-selector-match-checker': CssSelectorMatchCheckerTool,
  'csv-chunk-splitter': CsvChunkSplitterTool,
  'csv-cleaner': CsvCleanerTool,
  'csv-column-stats': CsvColumnStatsTool,
  'csv-data-profile-summary': CsvDataProfileSummaryTool,
  'csv-dataset-summary-viewer': CsvDatasetSummaryViewerTool,
  'csv-dedupe': CsvDedupeTool,
  'csv-number-format-normalizer': CsvNumberFormatNormalizerTool,
  'csv-schema-inferrer': CsvSchemaInferrerTool,
  'csv-to-html-table': CsvToHtmlTableTool,
  'csv-to-jsonl': CsvToJsonlTool,
  'csv-to-markdown': CsvToMarkdownTool,
  'csv-to-sql': CsvToSqlTool,
  'csv-viewer': CsvViewerTool,
  'currency-trip-wallet': CurrencyTripWalletTool,
  'daily-sales-sheet': DailySalesSheetTool,
  'daily-special-calculator': DailySpecialCalculatorTool,
  'dart-transfer-plotter': DartTransferPlotterTool,
  'data-anonymizer': DataAnonymizerTool,
  'data-csv-head-tail': DataCsvHeadTailTool,
  'data-log-tail-live': DataLogTailLiveTool,
  'data-transfer-time': DataTransferTimeTool,
  'date-add': DateAddTool,
  'date-to-timestamp': DateToTimestampTool,
  'debt-avalanche-planner': DebtAvalanchePlannerTool,
  'decibel-meter': DecibelMeterTool,
  'decimal-fraction-convert': DecimalFractionConvertTool,
  'decision-log': DecisionLogTool,
  'decision-matrix': DecisionMatrixTool,
  'delay-time-calc': DelayTimeCalcTool,
  'delivery-note': DeliveryNoteTool,
  'delivery-route-log': DeliveryRouteLogTool,
  'deposit-split-planner': DepositSplitPlannerTool,
  'design-card-grid-tiler': DesignCardGridTilerTool,
  'design-checkerboard-pattern-builder': DesignCheckerboardPatternBuilderTool,
  'design-grid-overlay-composer': DesignGridOverlayComposerTool,
  'design-motion-path-boolean': DesignMotionPathBooleanTool,
  'design-shape-morph-simulator': DesignShapeMorphSimulatorTool,
  'design-spotlight-focus-frame': DesignSpotlightFocusFrameTool,
  'developer-cron-job-validator': DeveloperCronJobValidatorTool,
  'developer-spdx-license-resolver': DeveloperSpdxLicenseResolverTool,
  'device-mockup-frame': DeviceMockupFrameTool,
  'diaper-budget-calculator': DiaperBudgetCalculatorTool,
  'dice-balance-test-log': DiceBalanceTestLogTool,
  'dice-odds-simulator': DiceOddsSimulatorTool,
  'dice-pips-ocr-viewer': DicePipsOcrViewerTool,
  'dice-probability': DiceProbabilityTool,
  'dice-roller-history': DiceRollerHistoryTool,
  'dilution-calc': DilutionCalcTool,
  'discard-pile-analyzer': DiscardPileAnalyzerTool,
  'discount-calc': DiscountCalcTool,
  'divider-style-gen': DividerStyleGenTool,
  'doc-text-expander-templates': DocTextExpanderTemplatesTool,
  'docker-compose-validator': DockerComposeValidatorTool,
  'dotenv-file-sorter': DotenvFileSorterTool,
  'dotenv-template': DotenvTemplateTool,
  'dpi-print-size-calculator': DpiPrintSizeCalculatorTool,
  'drive-belt-length-calc': DriveBeltLengthCalcTool,
  'dry-clean-only-decoder': DryCleanOnlyDecoderTool,
  'dtmf-generator': DtmfGeneratorTool,
  'duplicate-color-finder': DuplicateColorFinderTool,
  'duplicate-key-finder': DuplicateKeyFinderTool,
  'duplicate-paragraph-remover': DuplicateParagraphRemoverTool,
  'duration-formatter': DurationFormatterTool,
  'dwell-angle-audio-meter': DwellAngleAudioMeterTool,
  'dynamic-pricing-ui': DynamicPricingUiTool,
  'ean-13-generator': Ean13GeneratorTool,
  'ean-check': EanCheckTool,
  'ean-jan-upc-check-digit-calc': EanJanUpcCheckDigitCalcTool,
  'eisenhower-sorter': EisenhowerSorterTool,
  'em-size-px-convert': EmSizePxConvertTool,
  'email-extractor': EmailExtractorTool,
  'embroidery-stitch-count': EmbroideryStitchCountTool,
  'emi-calc': EmiCalcTool,
  'encoding-fixer': EncodingFixerTool,
  'energy-cost': EnergyCostTool,
  'engine-knock-detection': EngineKnockDetectionTool,
  'env-file-editor': EnvFileEditorTool,
  'envelope-budget': EnvelopeBudgetTool,
  'event-banner-generator': EventBannerGeneratorTool,
  'event-budget-allocator': EventBudgetAllocatorTool,
  'event-day-emergency-kit-builder': EventDayEmergencyKitBuilderTool,
  'event-run-sheet': EventRunSheetTool,
  'event-signup-sheet-generator': EventSignupSheetGeneratorTool,
  'event-vendor-comparison': EventVendorComparisonTool,
  'event-volunteer-signup': EventVolunteerSignupTool,
  'eviction-timeline-planner': EvictionTimelinePlannerTool,
  'exam-answer-sheet-scorer': ExamAnswerSheetScorerTool,
  'exam-cheat-sheet-generator': ExamCheatSheetGeneratorTool,
  'exam-countdown': ExamCountdownTool,
  'exam-error-log-analyzer': ExamErrorLogAnalyzerTool,
  'exam-grade-boundary-calculator': ExamGradeBoundaryCalculatorTool,
  'exam-paper-scanner': ExamPaperScannerTool,
  'exam-paper-stats': ExamPaperStatsTool,
  'exam-paper-timer': ExamPaperTimerTool,
  'exam-question-bank-shuffler': ExamQuestionBankShufflerTool,
  'exam-question-timer': ExamQuestionTimerTool,
  'exam-score-analyzer': ExamScoreAnalyzerTool,
  'exam-score-band-calculator': ExamScoreBandCalculatorTool,
  'exam-score-distribution-plot': ExamScoreDistributionPlotTool,
  'exam-timetable-conflict-checker': ExamTimetableConflictCheckerTool,
  'exam-timetable-optimizer': ExamTimetableOptimizerTool,
  'exam-timetable-planner': ExamTimetablePlannerTool,
  'exam-vocab-generator': ExamVocabGeneratorTool,
  'exif-strip': ExifStripTool,
  'exif-viewer': ExifViewerTool,
  'exit-interview-prepper': ExitInterviewPrepperTool,
  'expense-allocator': ExpenseAllocatorTool,
  'expense-ratio-checker': ExpenseRatioCheckerTool,
  'expense-receipt-splitter': ExpenseReceiptSplitterTool,
  'expense-trend-outlier-detector': ExpenseTrendOutlierDetectorTool,
  'expiry-date-tracker': ExpiryDateTrackerTool,
  'fabric-ply-cutting-simulator': FabricPlyCuttingSimulatorTool,
  'fabric-shrinkage-calc': FabricShrinkageCalcTool,
  'fabric-yardage-estimator': FabricYardageEstimatorTool,
  'fade-in-out': FadeInOutTool,
  'fake-data-generator': FakeDataGeneratorTool,
  'fancy-text-generator': FancyTextGeneratorTool,
  'faq-builder': FaqBuilderTool,
  'favicon-maker': FaviconMakerTool,
  'favicon-snippet': FaviconSnippetTool,
  'fd-calc': FdCalcTool,
  'fence-wire-tensioner': FenceWireTensionerTool,
  'fencing-cost': FencingCostTool,
  'field-rotation-planner': FieldRotationPlannerTool,
  'file-entropy-view': FileEntropyViewTool,
  'file-hex-viewer': FileHexViewerTool,
  'file-integrity-snapshot': FileIntegritySnapshotTool,
  'file-size-estimate': FileSizeEstimateTool,
  'filter-thread-identifier': FilterThreadIdentifierTool,
  'filter-tracker': FilterTrackerTool,
  'find-replace': FindReplaceTool,
  'firewood-calculator': FirewoodCalculatorTool,
  'first-aid-sa-kit': FirstAidSaKitTool,
  'fixed-width-to-csv': FixedWidthToCsvTool,
  'flashbulb-lighting': FlashbulbLightingTool,
  'flashcard-csv-exporter': FlashcardCsvExporterTool,
  'flashcard-optimizer': FlashcardOptimizerTool,
  'flashcard-review-queue': FlashcardReviewQueueTool,
  'flashcard-review-scheduler': FlashcardReviewSchedulerTool,
  'flashcards-maker': FlashcardsMakerTool,
  'flesch-score': FleschScoreTool,
  'flight-connection-buffer': FlightConnectionBufferTool,
  'flip-image': FlipImageTool,
  'font-pair-scorer': FontPairScorerTool,
  'font-subset-woff2': FontSubsetWoff2Tool,
  'font-viewer': FontViewerTool,
  'forex-lot-size-calc': ForexLotSizeCalcTool,
  'formula-unit-converter': FormulaUnitConverterTool,
  'fps-compare': FpsCompareTool,
  'fragile-box-tag': FragileBoxTagTool,
  'freelance-contract-renewal-date-tracker': FreelanceContractRenewalDateTrackerTool,
  'freelance-day-rate-converter': FreelanceDayRateConverterTool,
  'freelance-experience-adder': FreelanceExperienceAdderTool,
  'freelance-hourly-project-bidder': FreelanceHourlyProjectBidderTool,
  'freelance-interview-question-prepper': FreelanceInterviewQuestionPrepperTool,
  'freelance-invoice-payment-tracker': FreelanceInvoicePaymentTrackerTool,
  'freelance-proposal-template-builder': FreelanceProposalTemplateBuilderTool,
  'freelance-rate': FreelanceRateTool,
  'freelance-retainer-renewal-email': FreelanceRetainerRenewalEmailTool,
  'freelance-scope-creep-logger': FreelanceScopeCreepLoggerTool,
  'freelance-tax-set-aside-calculator': FreelanceTaxSetAsideCalculatorTool,
  'freelance-weekly-timesheet-builder': FreelanceWeeklyTimesheetBuilderTool,
  'fridge-expiry-date-checker': FridgeExpiryDateCheckerTool,
  'fridge-inventory-date-check': FridgeInventoryDateCheckTool,
  'frost-date-countdown-widget': FrostDateCountdownWidgetTool,
  'fuel-injector-test-timer': FuelInjectorTestTimerTool,
  'fuel-mix': FuelMixTool,
  'furniture-fit-checker': FurnitureFitCheckerTool,
  'game-box-inventory-viewer': GameBoxInventoryViewerTool,
  'game-session-play-book': GameSessionPlayBookTool,
  'game-timer-bundle': GameTimerBundleTool,
  'garden-frost-shrub-zone': GardenFrostShrubZoneTool,
  'garden-harvest-yield-estimator': GardenHarvestYieldEstimatorTool,
  'garden-journal-daily-log': GardenJournalDailyLogTool,
  'garden-layout-planner': GardenLayoutPlannerTool,
  'garden-sunlight-shadow-mapper': GardenSunlightShadowMapperTool,
  'garden-task-checklist-generator': GardenTaskChecklistGeneratorTool,
  'gear-ratio-cadence': GearRatioCadenceTool,
  'genre-shelf-organizer': GenreShelfOrganizerTool,
  'geojson-view': GeojsonViewTool,
  'gift-tracker': GiftTrackerTool,
  'git-blame-statistics': GitBlameStatisticsTool,
  'gitignore-generator': GitignoreGeneratorTool,
  'glassmorphism-gen': GlassmorphismGenTool,
  'golden-ratio-calc': GoldenRatioCalcTool,
  'gop-calc': GopCalcTool,
  'gpx-viewer': GpxViewerTool,
  'grade-boundary-visualizer': GradeBoundaryVisualizerTool,
  'grade-distribution-chart': GradeDistributionChartTool,
  'grade-distribution-table': GradeDistributionTableTool,
  'grade-point-calculator': GradePointCalculatorTool,
  'gradebook-average-calculator': GradebookAverageCalculatorTool,
  'grader-scorer': GraderScorerTool,
  'grades-to-gpa-viewer': GradesToGpaViewerTool,
  'gradient-builder': GradientBuilderTool,
  'gradient-image-maker': GradientImageMakerTool,
  'grayscale-convert': GrayscaleConvertTool,
  'greenhouse-temp-ventilator': GreenhouseTempVentilatorTool,
  'grocery-list': GroceryListTool,
  'grocery-unit-price-compare': GroceryUnitPriceCompareTool,
  'gs1-ai-data-matrix-builder': Gs1AiDataMatrixBuilderTool,
  'gs1-datamatrix-generator': Gs1DatamatrixGeneratorTool,
  'gs1-logistics-label-builder': Gs1LogisticsLabelBuilderTool,
  'gs1-sscc-validator': Gs1SsccValidatorTool,
  'guitar-tuner': GuitarTunerTool,
  'gym-equipment-planner': GymEquipmentPlannerTool,
  'harmonica-tuner': HarmonicaTunerTool,
  'harmony-voice-leading-analyzer': HarmonyVoiceLeadingAnalyzerTool,
  'harvest-crew-payroll': HarvestCrewPayrollTool,
  'harvest-loss-calculator': HarvestLossCalculatorTool,
  'hash-identifier': HashIdentifierTool,
  'hash-image-fingerprint': HashImageFingerprintTool,
  'hashtag-extractor': HashtagExtractorTool,
  'header-normalizer': HeaderNormalizerTool,
  'hearing-range-test': HearingRangeTestTool,
  'heart-rate-zone-timer': HeartRateZoneTimerTool,
  'heic-exif-viewer': HeicExifViewerTool,
  'hem-drop-motion-simulator': HemDropMotionSimulatorTool,
  'hem-stitch-guide': HemStitchGuideTool,
  'hex-dump': HexDumpTool,
  'hex-to-rgb': HexToRgbTool,
  'hike-sunset-planner': HikeSunsetPlannerTool,
  'histogram-viewer': HistogramViewerTool,
  'hmac-generator': HmacGeneratorTool,
  'home-binder-index': HomeBinderIndexTool,
  'home-maintenance': HomeMaintenanceTool,
  'home-workout-space-planner': HomeWorkoutSpacePlannerTool,
  'homework-tracker': HomeworkTrackerTool,
  'house-viewing-comparison-sheet': HouseViewingComparisonSheetTool,
  'html-dom-tree-inspector': HtmlDomTreeInspectorTool,
  'html-escape': HtmlEscapeTool,
  'html-minifier': HtmlMinifierTool,
  'html-preview': HtmlPreviewTool,
  'html-source-tree-viewer': HtmlSourceTreeViewerTool,
  'html-table-to-csv': HtmlTableToCsvTool,
  'html-to-jsx': HtmlToJsxTool,
  'http-cookie-parser': HttpCookieParserTool,
  'http-request-builder': HttpRequestBuilderTool,
  'http-status-codes': HttpStatusCodesTool,
  'hue-rotate': HueRotateTool,
  'hymn-chord-chart': HymnChordChartTool,
  'hymn-tempo-map': HymnTempoMapTool,
  'iban-validator': IbanValidatorTool,
  'icon-grid-layout': IconGridLayoutTool,
  'ics-event-properties-viewer': IcsEventPropertiesViewerTool,
  'ics-viewer': IcsViewerTool,
  'iframe-embed-generator': IframeEmbedGeneratorTool,
  'ifsc-validator': IfscValidatorTool,
  'ignition-advance-calculator': IgnitionAdvanceCalculatorTool,
  'image-auto-levels': ImageAutoLevelsTool,
  'image-background-color': ImageBackgroundColorTool,
  'image-border': ImageBorderTool,
  'image-caption-add': ImageCaptionAddTool,
  'image-collage': ImageCollageTool,
  'image-color-picker': ImageColorPickerTool,
  'image-color-replace': ImageColorReplaceTool,
  'image-colorize-bw': ImageColorizeBwTool,
  'image-compress': ImageCompressTool,
  'image-count-colors': ImageCountColorsTool,
  'image-crop-circle': ImageCropCircleTool,
  'image-dimensions-info': ImageDimensionsInfoTool,
  'image-dither': ImageDitherTool,
  'image-duotone-map': ImageDuotoneMapTool,
  'image-exif-audit': ImageExifAuditTool,
  'image-file-size-target': ImageFileSizeTargetTool,
  'image-format-convert': ImageFormatConvertTool,
  'image-histogram-matching': ImageHistogramMatchingTool,
  'image-invert': ImageInvertTool,
  'image-pad-square': ImagePadSquareTool,
  'image-palette-assistant': ImagePaletteAssistantTool,
  'image-pixel-art-creator': ImagePixelArtCreatorTool,
  'image-quote-card': ImageQuoteCardTool,
  'image-resize-batch': ImageResizeBatchTool,
  'image-rounded-corners': ImageRoundedCornersTool,
  'image-sharpen': ImageSharpenTool,
  'image-soften-blur': ImageSoftenBlurTool,
  'image-split-grid': ImageSplitGridTool,
  'image-thumbnail-set': ImageThumbnailSetTool,
  'image-tilt-shift': ImageTiltShiftTool,
  'image-to-ico': ImageToIcoTool,
  'image-vignette': ImageVignetteTool,
  'image-watermark': ImageWatermarkTool,
  'income-irregular-bucket': IncomeIrregularBucketTool,
  'inflation-calc': InflationCalcTool,
  'ini-parser': IniParserTool,
  'inks-pot-life-timer': InksPotLifeTimerTool,
  'inspection-photo-timeline': InspectionPhotoTimelineTool,
  'inspection-report-builder': InspectionReportBuilderTool,
  'integer-roman-converter': IntegerRomanConverterTool,
  'internet-bill-per-device-split': InternetBillPerDeviceSplitTool,
  'interval-trainer': IntervalTrainerTool,
  'interview-prep': InterviewPrepTool,
  'interview-question-timer': InterviewQuestionTimerTool,
  'inventory-count-sheet': InventoryCountSheetTool,
  'inventory-roll-allocator': InventoryRollAllocatorTool,
  'invisible-chars-reveal': InvisibleCharsRevealTool,
  'invoice-due-date-tracker': InvoiceDueDateTrackerTool,
  'invoice-maker': InvoiceMakerTool,
  'invoice-payment-reminder-scheduler': InvoicePaymentReminderSchedulerTool,
  'ip-extractor': IpExtractorTool,
  'ip-to-binary': IpToBinaryTool,
  'ipynb-notebook-diff-viewer': IpynbNotebookDiffViewerTool,
  'iron-temperature-chart': IronTemperatureChartTool,
  'irrigation-run-cost': IrrigationRunCostTool,
  'irrigation-schedule-planner': IrrigationSchedulePlannerTool,
  'isbn-check': IsbnCheckTool,
  'itinerary-weather-window': ItineraryWeatherWindowTool,
  'iv-drip-rate-converter': IvDripRateConverterTool,
  'job-cost-estimator': JobCostEstimatorTool,
  'job-offer-compare': JobOfferCompareTool,
  'jpeg-quality-tune': JpegQualityTuneTool,
  'json-diff-keys': JsonDiffKeysTool,
  'json-escape': JsonEscapeTool,
  'json-flatten': JsonFlattenTool,
  'json-merge': JsonMergeTool,
  'json-minify': JsonMinifyTool,
  'json-object-counter': JsonObjectCounterTool,
  'json-path-query': JsonPathQueryTool,
  'json-pretty-path-viewer': JsonPrettyPathViewerTool,
  'json-schema-from-sample': JsonSchemaFromSampleTool,
  'json-size-reduce': JsonSizeReduceTool,
  'json-to-dart': JsonToDartTool,
  'json-to-env': JsonToEnvTool,
  'json-to-go': JsonToGoTool,
  'json-to-php-array': JsonToPhpArrayTool,
  'json-to-python': JsonToPythonTool,
  'json-to-sql': JsonToSqlTool,
  'json-to-typescript': JsonToTypescriptTool,
  'json-to-yaml': JsonToYamlTool,
  'jsonl-to-csv': JsonlToCsvTool,
  'keybindings-cheatsheet': KeybindingsCheatsheetTool,
  'keyboard-press-scorer': KeyboardPressScorerTool,
  'keyframe-motion-path': KeyframeMotionPathTool,
  'keyword-density': KeywordDensityTool,
  'kids-screen-time': KidsScreenTimeTool,
  'label-shelf-organizer': LabelShelfOrganizerTool,
  'laundry-decoder': LaundryDecoderTool,
  'laundry-detergent-dose-calculator': LaundryDetergentDoseCalculatorTool,
  'layout-grid-guides': LayoutGridGuidesTool,
  'layover-itinerary-builder': LayoverItineraryBuilderTool,
  'lease-break-even-analyzer': LeaseBreakEvenAnalyzerTool,
  'lease-inventory-check': LeaseInventoryCheckTool,
  'lease-option-template': LeaseOptionTemplateTool,
  'lease-renewal-compare': LeaseRenewalCompareTool,
  'lease-renewal-letter': LeaseRenewalLetterTool,
  'lease-renewal-notice-generator': LeaseRenewalNoticeGeneratorTool,
  'leave-no-trace-score': LeaveNoTraceScoreTool,
  'led-current-limiting-calculator': LedCurrentLimitingCalculatorTool,
  'lesson-planner': LessonPlannerTool,
  'letter-formatter': LetterFormatterTool,
  'levenshtein-distance': LevenshteinDistanceTool,
  'library-dewey-decimal-finder': LibraryDeweyDecimalFinderTool,
  'library-fine-calculator': LibraryFineCalculatorTool,
  'line-endings-convert': LineEndingsConvertTool,
  'line-height-calc': LineHeightCalcTool,
  'line-numberer': LineNumbererTool,
  'line-sorter': LineSorterTool,
  'line-stats': LineStatsTool,
  'linkedin-headline-optimizer': LinkedinHeadlineOptimizerTool,
  'list-alphabetizer': ListAlphabetizerTool,
  'list-to-json': ListToJsonTool,
  'livestock-feed-budget': LivestockFeedBudgetTool,
  'livestock-feed-mixer': LivestockFeedMixerTool,
  'loan-compare': LoanCompareTool,
  'log-to-json': LogToJsonTool,
  'log-viewer': LogViewerTool,
  'lorem-code': LoremCodeTool,
  'lorem-generator': LoremGeneratorTool,
  'lottery-odds': LotteryOddsTool,
  'ltv-calc': LtvCalcTool,
  'lug-nut-size-matrix': LugNutSizeMatrixTool,
  'luhn-validator': LuhnValidatorTool,
  'mac-formatter': MacFormatterTool,
  'macro-split-planner': MacroSplitPlannerTool,
  'maintenance-request-sorter': MaintenanceRequestSorterTool,
  'makeup-skincare-pairing': MakeupSkincarePairingTool,
  'markdown-link-checker': MarkdownLinkCheckerTool,
  'markdown-preview': MarkdownPreviewTool,
  'markdown-to-csv': MarkdownToCsvTool,
  'markdown-toc': MarkdownTocTool,
  'markup-margin': MarkupMarginTool,
  'max-rep-estimator': MaxRepEstimatorTool,
  'mcq-option-distribution': McqOptionDistributionTool,
  'meeples-count-photo': MeeplesCountPhotoTool,
  'meeting-agenda': MeetingAgendaTool,
  'meeting-agenda-pricing': MeetingAgendaPricingTool,
  'meeting-minutes': MeetingMinutesTool,
  'meme-maker': MemeMakerTool,
  'menu-rotator': MenuRotatorTool,
  'meta-tags-generator': MetaTagsGeneratorTool,
  'metronome': MetronomeTool,
  'metronome-subdivision-loop': MetronomeSubdivisionLoopTool,
  'micro-interaction-preview': MicroInteractionPreviewTool,
  'midi-note-heatmap': MidiNoteHeatmapTool,
  'mileage-calc': MileageCalcTool,
  'mind-map-text': MindMapTextTool,
  'miniature-scale-converter': MiniatureScaleConverterTool,
  'mix-ratio': MixRatioTool,
  'mnemonic-acronym-builder': MnemonicAcronymBuilderTool,
  'mnemonics-maker': MnemonicsMakerTool,
  'model-kit-box-scale-comparer': ModelKitBoxScaleComparerTool,
  'morse-audio': MorseAudioTool,
  'morse-code': MorseCodeTool,
  'mosaic-photo-grid': MosaicPhotoGridTool,
  'moving-checklist': MovingChecklistTool,
  'moving-truck-packing-list': MovingTruckPackingListTool,
  'mp3-tags-view': Mp3TagsViewTool,
  'multimeter-reading-analyzer': MultimeterReadingAnalyzerTool,
  'multimeter-reading-decoder': MultimeterReadingDecoderTool,
  'mutual-exclusion-checker': MutualExclusionCheckerTool,
  'n-gram-extract': NGramExtractTool,
  'narration-pacing-script': NarrationPacingScriptTool,
  'nato-text-reader': NatoTextReaderTool,
  'neumorphism-gen': NeumorphismGenTool,
  'newborn-feed-tracking': NewbornFeedTrackingTool,
  'nginx-log-parse': NginxLogParseTool,
  'noise-css-gen': NoiseCssGenTool,
  'noise-hours-rule-sign': NoiseHoursRuleSignTool,
  'noise-texture-maker': NoiseTextureMakerTool,
  'note-frequency': NoteFrequencyTool,
  'number-extractor': NumberExtractorTool,
  'number-words': NumberWordsTool,
  'nurse-handoff-email-draft': NurseHandoffEmailDraftTool,
  'nurse-huddle-board-generator': NurseHuddleBoardGeneratorTool,
  'nurse-labs-results-normalizer': NurseLabsResultsNormalizerTool,
  'nurse-med-dose-calc': NurseMedDoseCalcTool,
  'nurse-medication-card-builder': NurseMedicationCardBuilderTool,
  'nurse-overtime-calculator': NurseOvertimeCalculatorTool,
  'nurse-overtime-hours-tracker': NurseOvertimeHoursTrackerTool,
  'nurse-patient-handoff-matrix': NursePatientHandoffMatrixTool,
  'nurse-paycheck-estimator': NursePaycheckEstimatorTool,
  'nurse-priority-task-triager': NursePriorityTaskTriagerTool,
  'nurse-report-card-generator': NurseReportCardGeneratorTool,
  'nurse-salary-shift-diff-calc': NurseSalaryShiftDiffCalcTool,
  'nurse-schedule-pattern-generator': NurseSchedulePatternGeneratorTool,
  'nurse-shift-handoff-card': NurseShiftHandoffCardTool,
  'nurse-shift-handoff-photo-flagger': NurseShiftHandoffPhotoFlaggerTool,
  'nurse-shift-note-compressor': NurseShiftNoteCompressorTool,
  'nurse-shift-schedule-visualizer': NurseShiftScheduleVisualizerTool,
  'nurse-shift-swap-scheduler': NurseShiftSwapSchedulerTool,
  'nurse-task-prioritizer': NurseTaskPrioritizerTool,
  'nurse-vital-trend-chart': NurseVitalTrendChartTool,
  'nurse-vitals-timeline-plot': NurseVitalsTimelinePlotTool,
  'nursing-acuity-patient-load-calc': NursingAcuityPatientLoadCalcTool,
  'nursing-nclex-question-timer': NursingNclexQuestionTimerTool,
  'nursing-shift-pay-breakdown': NursingShiftPayBreakdownTool,
  'nursing-unit-census-tracker': NursingUnitCensusTrackerTool,
  'obj-model-viewer': ObjModelViewerTool,
  'obj-viewer': ObjViewerTool,
  'office-desk-photo-frame': OfficeDeskPhotoFrameTool,
  'ohms-law': OhmsLawTool,
  'oil-change-mileage-dashboard': OilChangeMileageDashboardTool,
  'op-amp-gain-calculator': OpAmpGainCalculatorTool,
  'opacity-scale-gen': OpacityScaleGenTool,
  'opamp-breadboard-checker': OpampBreadboardCheckerTool,
  'opamp-gain-builder': OpampGainBuilderTool,
  'open-graph-generator': OpenGraphGeneratorTool,
  'openapi-endpoint-tester': OpenapiEndpointTesterTool,
  'orchard-spray-calculator': OrchardSprayCalculatorTool,
  'order-ticket-jumble-untangler': OrderTicketJumbleUntanglerTool,
  'otp-checker': OtpCheckerTool,
  'otp-qr-decoder': OtpQrDecoderTool,
  'otp-url-builder': OtpUrlBuilderTool,
  'outline-builder': OutlineBuilderTool,
  'pace-converter': PaceConverterTool,
  'package-json-cleaner': PackageJsonCleanerTool,
  'packing-list': PackingListTool,
  'packing-list-density-plot': PackingListDensityPlotTool,
  'packing-weather-wardrobe': PackingWeatherWardrobeTool,
  'page-count-reader-estimator': PageCountReaderEstimatorTool,
  'paint-area': PaintAreaTool,
  'paint-mixing-ratio-calc': PaintMixingRatioCalcTool,
  'palette-extract': PaletteExtractTool,
  'palindrome-checker': PalindromeCheckerTool,
  'paper-kraft-weight-guide': PaperKraftWeightGuideTool,
  'paragraph-snippet-summarizer': ParagraphSnippetSummarizerTool,
  'parental-leave-splitter': ParentalLeaveSplitterTool,
  'party-planner': PartyPlannerTool,
  'passphrase-generator': PassphraseGeneratorTool,
  'password-breach-database': PasswordBreachDatabaseTool,
  'password-phrase-dice': PasswordPhraseDiceTool,
  'password-strength-auditor': PasswordStrengthAuditorTool,
  'password-timing-estimator': PasswordTimingEstimatorTool,
  'paste-unifier': PasteUnifierTool,
  'path-to-camelcase-keys': PathToCamelcaseKeysTool,
  'pattern-grain-match': PatternGrainMatchTool,
  'pattern-notch-identifier': PatternNotchIdentifierTool,
  'pattern-size-grader': PatternSizeGraderTool,
  'pattern-tile-maker': PatternTileMakerTool,
  'pcb-hole-size-converter': PcbHoleSizeConverterTool,
  'pcb-trace-current-capacity': PcbTraceCurrentCapacityTool,
  'pdf-a4-normalize': PdfA4NormalizeTool,
  'pdf-barcode-stickerizer': PdfBarcodeStickerizerTool,
  'pdf-batch-stamp-margin': PdfBatchStampMarginTool,
  'pdf-blackfill-page': PdfBlackfillPageTool,
  'pdf-booklet': PdfBookletTool,
  'pdf-booklet-fold-check': PdfBookletFoldCheckTool,
  'pdf-comic-panel-crop': PdfComicPanelCropTool,
  'pdf-compare-slider': PdfCompareSliderTool,
  'pdf-crop-margins': PdfCropMarginsTool,
  'pdf-duplicate-page-detector': PdfDuplicatePageDetectorTool,
  'pdf-flatten-forms': PdfFlattenFormsTool,
  'pdf-font-size-scanner': PdfFontSizeScannerTool,
  'pdf-form-filler': PdfFormFillerTool,
  'pdf-grayscale': PdfGrayscaleTool,
  'pdf-invert-colors': PdfInvertColorsTool,
  'pdf-layout-qc-inspector': PdfLayoutQcInspectorTool,
  'pdf-merge-interleave': PdfMergeInterleaveTool,
  'pdf-metadata-edit': PdfMetadataEditTool,
  'pdf-metadata-view': PdfMetadataViewTool,
  'pdf-nup': PdfNupTool,
  'pdf-orientation-check': PdfOrientationCheckTool,
  'pdf-outline-view': PdfOutlineViewTool,
  'pdf-page-batch-rename': PdfPageBatchRenameTool,
  'pdf-page-binding-margin-check': PdfPageBindingMarginCheckTool,
  'pdf-page-blank-detector': PdfPageBlankDetectorTool,
  'pdf-page-bleed-guide': PdfPageBleedGuideTool,
  'pdf-page-count-estimator': PdfPageCountEstimatorTool,
  'pdf-page-delete': PdfPageDeleteTool,
  'pdf-page-extract': PdfPageExtractTool,
  'pdf-page-extract-odd-even': PdfPageExtractOddEvenTool,
  'pdf-page-labels': PdfPageLabelsTool,
  'pdf-page-margin-measurer': PdfPageMarginMeasurerTool,
  'pdf-page-number-stamper': PdfPageNumberStamperTool,
  'pdf-page-pairer': PdfPagePairerTool,
  'pdf-page-reorder': PdfPageReorderTool,
  'pdf-page-rotate': PdfPageRotateTool,
  'pdf-page-size-info': PdfPageSizeInfoTool,
  'pdf-page-size-picker': PdfPageSizePickerTool,
  'pdf-page-size-uniformer': PdfPageSizeUniformerTool,
  'pdf-paper-type-guide': PdfPaperTypeGuideTool,
  'pdf-print-check': PdfPrintCheckTool,
  'pdf-print-inspector': PdfPrintInspectorTool,
  'pdf-print-ready-bleed': PdfPrintReadyBleedTool,
  'pdf-ruler-overlay': PdfRulerOverlayTool,
  'pdf-scanned-ocr-search': PdfScannedOcrSearchTool,
  'pdf-signature-pad': PdfSignaturePadTool,
  'pdf-split-by-marker': PdfSplitByMarkerTool,
  'pdf-split-every-n': PdfSplitEveryNTool,
  'pdf-stamp-image': PdfStampImageTool,
  'pdf-stamp-sequence': PdfStampSequenceTool,
  'pdf-table-extractor': PdfTableExtractorTool,
  'pdf-text-search-highlighter': PdfTextSearchHighlighterTool,
  'pdf-thumbnail-grid': PdfThumbnailGridTool,
  'pdf-tile-bleed-checker': PdfTileBleedCheckerTool,
  'pdf-transparency-flattener': PdfTransparencyFlattenerTool,
  'pdf-watermark-text': PdfWatermarkTextTool,
  'pdf-word-frequency': PdfWordFrequencyTool,
  'pdf-words-profiler': PdfWordsProfilerTool,
  'pdf-zoom-pan-reader': PdfZoomPanReaderTool,
  'pdf417-barcode-generator': Pdf417BarcodeGeneratorTool,
  'pem-inspector': PemInspectorTool,
  'percent-change': PercentChangeTool,
  'percentage-calc': PercentageCalcTool,
  'pet-log': PetLogTool,
  'petty-cash-receipt-log': PettyCashReceiptLogTool,
  'pharma-2d-barcode-builder': Pharma2dBarcodeBuilderTool,
  'phone-app-usage-time-balancer': PhoneAppUsageTimeBalancerTool,
  'phone-battery-drain-estimator': PhoneBatteryDrainEstimatorTool,
  'phone-contrast-reading-check': PhoneContrastReadingCheckTool,
  'phone-dark-mode-checker': PhoneDarkModeCheckerTool,
  'phone-extractor': PhoneExtractorTool,
  'phone-notch-ratio-tester': PhoneNotchRatioTesterTool,
  'phone-number-normalizer': PhoneNumberNormalizerTool,
  'phone-storage-photo-size': PhoneStoragePhotoSizeTool,
  'photo-caption-reflow': PhotoCaptionReflowTool,
  'photo-to-embroidery': PhotoToEmbroideryTool,
  'pin-generator': PinGeneratorTool,
  'pixel-art-scaler': PixelArtScalerTool,
  'pixelate-image': PixelateImageTool,
  'placeholder-image-generator': PlaceholderImageGeneratorTool,
  'plank-progression-builder': PlankProgressionBuilderTool,
  'plant-growth-stage-photo-analyzer': PlantGrowthStagePhotoAnalyzerTool,
  'plant-spacing-calculator-grid': PlantSpacingCalculatorGridTool,
  'plant-watering': PlantWateringTool,
  'planting-depth-guide': PlantingDepthGuideTool,
  'pleat-fold-math': PleatFoldMathTool,
  'png-chunk-viewer': PngChunkViewerTool,
  'po-maker': PoMakerTool,
  'podcast-audience-size-estimator': PodcastAudienceSizeEstimatorTool,
  'podcast-bumper-music-loop': PodcastBumperMusicLoopTool,
  'podcast-chapter-marker': PodcastChapterMarkerTool,
  'podcast-episode-meta': PodcastEpisodeMetaTool,
  'podcast-intro-outro-builder': PodcastIntroOutroBuilderTool,
  'podcast-mic-check': PodcastMicCheckTool,
  'podcast-sound-effect-tagger': PodcastSoundEffectTaggerTool,
  'podcast-transcript-to-timestamps': PodcastTranscriptToTimestampsTool,
  'points-dwell-meter': PointsDwellMeterTool,
  'polaroid-frame': PolaroidFrameTool,
  'polyhedron-net-builder': PolyhedronNetBuilderTool,
  'pomodoro-timer': PomodoroTimerTool,
  'portfolio-case-study-condenser': PortfolioCaseStudyCondenserTool,
  'pos-receipt-tax-analyzer': PosReceiptTaxAnalyzerTool,
  'post-move-address-list': PostMoveAddressListTool,
  'power-calc': PowerCalcTool,
  'practice-log-visualizer': PracticeLogVisualizerTool,
  'prayer-request-log': PrayerRequestLogTool,
  'pregnancy-due': PregnancyDueTool,
  'pricing-markup-converter': PricingMarkupConverterTool,
  'pricing-tier-maker': PricingTierMakerTool,
  'print-dpi': PrintDpiTool,
  'pro-con-list': ProConListTool,
  'proforma-maker': ProformaMakerTool,
  'project-estimate': ProjectEstimateTool,
  'project-quote-builder': ProjectQuoteBuilderTool,
  'project-scope-request-form': ProjectScopeRequestFormTool,
  'projector-throw': ProjectorThrowTool,
  'property-handover-check': PropertyHandoverCheckTool,
  'property-tax-proration-calc': PropertyTaxProrationCalcTool,
  'puzzle-chess-puzzle-ranker': PuzzleChessPuzzleRankerTool,
  'puzzle-crossword-grid': PuzzleCrosswordGridTool,
  'puzzle-nonogram-generator': PuzzleNonogramGeneratorTool,
  'puzzle-sliding-block-solver': PuzzleSlidingBlockSolverTool,
  'puzzle-sudoku-solver': PuzzleSudokuSolverTool,
  'qif-builder': QifBuilderTool,
  'qr-safety-scanner': QrSafetyScannerTool,
  'qr-version-decoder': QrVersionDecoderTool,
  'quiz-timer': QuizTimerTool,
  'quote-maker': QuoteMakerTool,
  'radius-generator': RadiusGeneratorTool,
  'raffle-drawer': RaffleDrawerTool,
  'random-seed': RandomSeedTool,
  'rd-calc': RdCalcTool,
  'reading-goal-progress': ReadingGoalProgressTool,
  'reading-list': ReadingListTool,
  'reading-time': ReadingTimeTool,
  'receipt-maker': ReceiptMakerTool,
  'receipt-receipt-mapper': ReceiptReceiptMapperTool,
  'recipe-card': RecipeCardTool,
  'recipe-scale': RecipeScaleTool,
  'record-collection-value-check': RecordCollectionValueCheckTool,
  'reference-request-email': ReferenceRequestEmailTool,
  'regex-ast-viewer': RegexAstViewerTool,
  'regex-generator-harvester': RegexGeneratorHarvesterTool,
  'regex-generator-simple': RegexGeneratorSimpleTool,
  'regex-tester': RegexTesterTool,
  'regex-visualize-match': RegexVisualizeMatchTool,
  'reimbursement-splitter': ReimbursementSplitterTool,
  'rem-px-convert': RemPxConvertTool,
  'rent-escrow-calculator': RentEscrowCalculatorTool,
  'rent-increase-analyzer': RentIncreaseAnalyzerTool,
  'rent-increase-notice-generator': RentIncreaseNoticeGeneratorTool,
  'rent-payment-splitting': RentPaymentSplittingTool,
  'rental-ad-copywriter': RentalAdCopywriterTool,
  'resistor-band-solver': ResistorBandSolverTool,
  'resistor-color': ResistorColorTool,
  'resistor-color-band-painter': ResistorColorBandPainterTool,
  'resistor-series-parallel-combiner': ResistorSeriesParallelCombinerTool,
  'resize-image': ResizeImageTool,
  'resolution-compare': ResolutionCompareTool,
  'rest-day-nutrition-checker': RestDayNutritionCheckerTool,
  'restaurant-noise-meter': RestaurantNoiseMeterTool,
  'restaurant-prep-timeline': RestaurantPrepTimelineTool,
  'resume-ats-score': ResumeAtsScoreTool,
  'resume-bullets': ResumeBulletsTool,
  'retainer-renewal-dashboard': RetainerRenewalDashboardTool,
  'retro-notes': RetroNotesTool,
  'revision-timetable-planner': RevisionTimetablePlannerTool,
  'rhythm-sight-reading-drill': RhythmSightReadingDrillTool,
  'riemann-sum-plotter': RiemannSumPlotterTool,
  'ring-size-convert': RingSizeConvertTool,
  'ringtone-maker': RingtoneMakerTool,
  'road-trip-mileage-mapper': RoadTripMileageMapperTool,
  'robots-txt-generator': RobotsTxtGeneratorTool,
  'roman-numeral-exam-converter': RomanNumeralExamConverterTool,
  'room-dimension-planner': RoomDimensionPlannerTool,
  'room-shuffle-picker': RoomShufflePickerTool,
  'room-shuffle-scheduler': RoomShuffleSchedulerTool,
  'roommate-chore-point-shuffler': RoommateChorePointShufflerTool,
  'roommate-expense-divider': RoommateExpenseDividerTool,
  'roommate-move-out-checklist': RoommateMoveOutChecklistTool,
  'roommate-noise-meter-sign': RoommateNoiseMeterSignTool,
  'roommate-rent-split-calc': RoommateRentSplitCalcTool,
  'roommate-utility-escrow': RoommateUtilityEscrowTool,
  'rot13': Rot13Tool,
  'rotate-image': RotateImageTool,
  'route-profile-elevation': RouteProfileElevationTool,
  'row-weed-pressure-map': RowWeedPressureMapTool,
  'rsvp-tracker': RsvpTrackerTool,
  'rubber-stamp-generator': RubberStampGeneratorTool,
  'rulebook-point-spotter': RulebookPointSpotterTool,
  'safe-area-preview': SafeAreaPreviewTool,
  'salary-negotiator-script': SalaryNegotiatorScriptTool,
  'salary-paycheck-breakdown': SalaryPaycheckBreakdownTool,
  'saturation-tune': SaturationTuneTool,
  'scale-fingering-generator': ScaleFingeringGeneratorTool,
  'school-lunch-cost-tracker': SchoolLunchCostTrackerTool,
  'scorecard-photo-scorer': ScorecardPhotoScorerTool,
  'screen-dpi': ScreenDpiTool,
  'screen-size-preview': ScreenSizePreviewTool,
  'screenshot-frame': ScreenshotFrameTool,
  'seam-allowance-3d-unfolder': SeamAllowance3dUnfolderTool,
  'seam-allowance-calc': SeamAllowanceCalcTool,
  'seam-allowance-converter': SeamAllowanceConverterTool,
  'seam-stress-plotter': SeamStressPlotterTool,
  'seconds-to-hms': SecondsToHmsTool,
  'secret-splitter': SecretSplitterTool,
  'security-deposit-deduction-log': SecurityDepositDeductionLogTool,
  'security-headers-grader': SecurityHeadersGraderTool,
  'seed-starting-schedule-planner': SeedStartingSchedulePlannerTool,
  'seed-viability-tracker': SeedViabilityTrackerTool,
  'self-employed-tax-setaside': SelfEmployedTaxSetasideTool,
  'semver-compare': SemverCompareTool,
  'sentence-length-analyzer': SentenceLengthAnalyzerTool,
  'sepia-filter': SepiaFilterTool,
  'serger-thread-tension-viewer': SergerThreadTensionViewerTool,
  'sermon-timer': SermonTimerTool,
  'sermon-verse-splitter': SermonVerseSplitterTool,
  'service-script-cue-sheet': ServiceScriptCueSheetTool,
  'service-station-rotation': ServiceStationRotationTool,
  'sew-order-quote-builder': SewOrderQuoteBuilderTool,
  'sewing-needle-size-match': SewingNeedleSizeMatchTool,
  'sewing-video-tutorial-captions': SewingVideoTutorialCaptionsTool,
  'shade-generator': ShadeGeneratorTool,
  'shadow-generator': ShadowGeneratorTool,
  'shared-fridge-space-planner': SharedFridgeSpacePlannerTool,
  'shared-grocery-receipt-splitter': SharedGroceryReceiptSplitterTool,
  'shared-grocery-tally': SharedGroceryTallyTool,
  'shared-mailbox-label-maker': SharedMailboxLabelMakerTool,
  'shared-pantry-expiry-radar': SharedPantryExpiryRadarTool,
  'shared-wifi-qr-export': SharedWifiQrExportTool,
  'shelf-spine-color-extractor': ShelfSpineColorExtractorTool,
  'shoe-size-convert': ShoeSizeConvertTool,
  'shot-list-generator-video': ShotListGeneratorVideoTool,
  'shp-geodata-viewer': ShpGeodataViewerTool,
  'shutter-180': Shutter180Tool,
  'silence-trimmer': SilenceTrimmerTool,
  'simple-interest': SimpleInterestTool,
  'sinking-fund-scheduler': SinkingFundSchedulerTool,
  'sip-calc': SipCalcTool,
  'skincare-dosage-scheduler': SkincareDosageSchedulerTool,
  'skincare-patch-test-guide': SkincarePatchTestGuideTool,
  'skincare-routine-scheduler': SkincareRoutineSchedulerTool,
  'sleep-cycle-calc': SleepCycleCalcTool,
  'sleep-train-schedule-builder': SleepTrainScheduleBuilderTool,
  'slow-motion-retimer': SlowMotionRetimerTool,
  'slugify': SlugifyTool,
  'small-group-finder': SmallGroupFinderTool,
  'smart-quotes-convert': SmartQuotesConvertTool,
  'smd-code-database': SmdCodeDatabaseTool,
  'smd-resistor-value-decoder': SmdResistorValueDecoderTool,
  'social-card-template': SocialCardTemplateTool,
  'soil-amendment-ratio-mixer': SoilAmendmentRatioMixerTool,
  'solder-joint-inspector': SolderJointInspectorTool,
  'sous-vide-temp-guide': SousVideTempGuideTool,
  'spaced-repetition-scheduler': SpacedRepetitionSchedulerTool,
  'spacing-layout-composer': SpacingLayoutComposerTool,
  'spacing-scale-gen': SpacingScaleGenTool,
  'spectrogram-view': SpectrogramViewTool,
  'spell-checker-common': SpellCheckerCommonTool,
  'spf-uv-index-advisor': SpfUvIndexAdvisorTool,
  'split-bill': SplitBillTool,
  'sports-card-autograph-verifier': SportsCardAutographVerifierTool,
  'sql-escape': SqlEscapeTool,
  'sql-formatter': SqlFormatterTool,
  'sql-minifier': SqlMinifierTool,
  'sql-to-csv-query-builder': SqlToCsvQueryBuilderTool,
  'srt-shift': SrtShiftTool,
  'srt-to-text': SrtToTextTool,
  'srt-to-vtt': SrtToVttTool,
  'ssh-key-diff-checker': SshKeyDiffCheckerTool,
  'ssn-phone-pii-scrubber': SsnPhonePiiScrubberTool,
  'stain-remover-compatibility': StainRemoverCompatibilityTool,
  'stain-resistant-coating-guide': StainResistantCoatingGuideTool,
  'stamp-perforation-counter': StampPerforationCounterTool,
  'standup-notes': StandupNotesTool,
  'starter-bolt-pattern': StarterBoltPatternTool,
  'steganography-embed-extract': SteganographyEmbedExtractTool,
  'stereo-field-analyzer': StereoFieldAnalyzerTool,
  'stereo-test': StereoTestTool,
  'sticker-maker': StickerMakerTool,
  'stitch-counter-grid': StitchCounterGridTool,
  'stitch-density-inspector': StitchDensityInspectorTool,
  'stitch-gauge-ruler': StitchGaugeRulerTool,
  'stl-viewer': StlViewerTool,
  'storefront-sign-plant': StorefrontSignPlantTool,
  'stream-alert-sound-builder': StreamAlertSoundBuilderTool,
  'stream-bit-currency-estimator': StreamBitCurrencyEstimatorTool,
  'stream-brb-timer-card': StreamBrbTimerCardTool,
  'stream-call-fader': StreamCallFaderTool,
  'stream-chat-word-cloud': StreamChatWordCloudTool,
  'stream-command-cheat-sheet': StreamCommandCheatSheetTool,
  'stream-ducking-mixer': StreamDuckingMixerTool,
  'stream-eq-curve': StreamEqCurveTool,
  'stream-goal-progress-card': StreamGoalProgressCardTool,
  'stream-live-mixer': StreamLiveMixerTool,
  'stream-multi-output-dashboard': StreamMultiOutputDashboardTool,
  'stream-noise-gate': StreamNoiseGateTool,
  'stream-overlay-widget-builder': StreamOverlayWidgetBuilderTool,
  'stream-pan-mixer': StreamPanMixerTool,
  'stream-pitch-corrector': StreamPitchCorrectorTool,
  'stream-plosive-filter': StreamPlosiveFilterTool,
  'stream-scene-transition-generator': StreamSceneTransitionGeneratorTool,
  'stream-uptime-tracker': StreamUptimeTrackerTool,
  'stream-voice-equalizer': StreamVoiceEqualizerTool,
  'stretching-routine-builder': StretchingRoutineBuilderTool,
  'string-case-code': StringCaseCodeTool,
  'string-escaper': StringEscaperTool,
  'student-progress-viewer': StudentProgressViewerTool,
  'study-break-scheduler': StudyBreakSchedulerTool,
  'study-notes-compressor': StudyNotesCompressorTool,
  'study-session-timestamp-log': StudySessionTimestampLogTool,
  'study-time-equation': StudyTimeEquationTool,
  'study-timer': StudyTimerTool,
  'subnet-calculator': SubnetCalculatorTool,
  'subs-stats': SubsStatsTool,
  'subscription-cost-per-use': SubscriptionCostPerUseTool,
  'subscription-renewal-calendar': SubscriptionRenewalCalendarTool,
  'subtitle-sync-audit': SubtitleSyncAuditTool,
  'sun-clock': SunClockTool,
  'sun-exposure-recommender': SunExposureRecommenderTool,
  'svg-path-animator': SvgPathAnimatorTool,
  'svg-preview': SvgPreviewTool,
  'swot-builder': SwotBuilderTool,
  'syllable-counter': SyllableCounterTool,
  't-shirt-mockup-maker': TShirtMockupMakerTool,
  'tab-space-convert': TabSpaceConvertTool,
  'table-markdown': TableMarkdownTool,
  'table-style-themer': TableStyleThemerTool,
  'table-turnover-simulator': TableTurnoverSimulatorTool,
  'table-wait-time-estimator': TableWaitTimeEstimatorTool,
  'tabletop-campaign-tracker': TabletopCampaignTrackerTool,
  'tailwind-palette-gen': TailwindPaletteGenTool,
  'tailwind-shorthand': TailwindShorthandTool,
  'tappet-noise-analyzer': TappetNoiseAnalyzerTool,
  'tar-viewer': TarViewerTool,
  'teacher-timesheet': TeacherTimesheetTool,
  'template-literal-convert': TemplateLiteralConvertTool,
  'tempo-map-visualizer': TempoMapVisualizerTool,
  'tempo-tapper': TempoTapperTool,
  'tenant-screening-checklist': TenantScreeningChecklistTool,
  'tenant-screening-score': TenantScreeningScoreTool,
  'tent-pitch-guide': TentPitchGuideTool,
  'text-case-convert': TextCaseConvertTool,
  'text-cleaner': TextCleanerTool,
  'text-dedupe-lines': TextDedupeLinesTool,
  'text-diff-highlighter': TextDiffHighlighterTool,
  'text-encoding-viewer': TextEncodingViewerTool,
  'text-entropy': TextEntropyTool,
  'text-filler-adder': TextFillerAdderTool,
  'text-first-line-indent': TextFirstLineIndentTool,
  'text-joiner': TextJoinerTool,
  'text-random-picker': TextRandomPickerTool,
  'text-repeat': TextRepeatTool,
  'text-reverse': TextReverseTool,
  'text-says-count': TextSaysCountTool,
  'text-sentence-case': TextSentenceCaseTool,
  'text-shadow-gen': TextShadowGenTool,
  'text-to-binary': TextToBinaryTool,
  'text-to-bullet': TextToBulletTool,
  'text-transliterate': TextTransliterateTool,
  'text-truncate': TextTruncateTool,
  'text-underline-styler': TextUnderlineStylerTool,
  'text-width-counter': TextWidthCounterTool,
  'text-wrap': TextWrapTool,
  'thread-color-match': ThreadColorMatchTool,
  'thread-consumption-estimator': ThreadConsumptionEstimatorTool,
  'thumbnail-clickthrough-generator': ThumbnailClickthroughGeneratorTool,
  'tile-calc': TileCalcTool,
  'tile-pattern-mosaic': TilePatternMosaicTool,
  'timelapse-interval': TimelapseIntervalTool,
  'timesheet-calc': TimesheetCalcTool,
  'timestamp-to-date': TimestampToDateTool,
  'timezone-abbr-resolver': TimezoneAbbrResolverTool,
  'tip-calculator': TipCalculatorTool,
  'tip-pool-calculator': TipPoolCalculatorTool,
  'title-case': TitleCaseTool,
  'toddler-milestone-bingo': ToddlerMilestoneBingoTool,
  'toml-converter': TomlConverterTool,
  'tone-generator': ToneGeneratorTool,
  'tractor-wheel-slip-calc': TractorWheelSlipCalcTool,
  'trading-card-sleeve-fit': TradingCardSleeveFitTool,
  'transistor-gain-calculator': TransistorGainCalculatorTool,
  'transistor-pinout-chart': TransistorPinoutChartTool,
  'transistor-pinout-identifier': TransistorPinoutIdentifierTool,
  'transparent-png-maker': TransparentPngMakerTool,
  'travel-checklist': TravelChecklistTool,
  'travel-expense-receipt-toast': TravelExpenseReceiptToastTool,
  'travel-insurance-compare': TravelInsuranceCompareTool,
  'travel-route-gradient': TravelRouteGradientTool,
  'travel-vlog-chapterer': TravelVlogChaptererTool,
  'trip-budget-splitter': TripBudgetSplitterTool,
  'tsv-converter': TsvConverterTool,
  'tuning-fork': TuningForkTool,
  'turn-order-marker-generator': TurnOrderMarkerGeneratorTool,
  'turn-tracker-wheel': TurnTrackerWheelTool,
  'tv-size-compare': TvSizeCompareTool,
  'tweet-splitter': TweetSplitterTool,
  'type-pairing-matcher': TypePairingMatcherTool,
  'type-scale-gen': TypeScaleGenTool,
  'underline-style-gen': UnderlineStyleGenTool,
  'unicode-confusables-detector': UnicodeConfusablesDetectorTool,
  'unicode-normalizer': UnicodeNormalizerTool,
  'unit-angle': UnitAngleTool,
  'unit-area': UnitAreaTool,
  'unit-energy': UnitEnergyTool,
  'unit-fuel': UnitFuelTool,
  'unit-length': UnitLengthTool,
  'unit-power': UnitPowerTool,
  'unit-pressure': UnitPressureTool,
  'unit-speed': UnitSpeedTool,
  'unit-temperature': UnitTemperatureTool,
  'unit-volume': UnitVolumeTool,
  'unit-weight': UnitWeightTool,
  'unix-path-convert': UnixPathConvertTool,
  'upc-a-generator': UpcAGeneratorTool,
  'upc-check': UpcCheckTool,
  'upi-validator': UpiValidatorTool,
  'upload-time': UploadTimeTool,
  'urgent-fund-goal': UrgentFundGoalTool,
  'url-extractor': UrlExtractorTool,
  'url-params-builder': UrlParamsBuilderTool,
  'url-path-tree-builder': UrlPathTreeBuilderTool,
  'url-query-parser': UrlQueryParserTool,
  'url-sanitizer': UrlSanitizerTool,
  'url-screenshot-mock-generator': UrlScreenshotMockGeneratorTool,
  'user-agent-parser': UserAgentParserTool,
  'utility-bill-allocator': UtilityBillAllocatorTool,
  'uuid-batch': UuidBatchTool,
  'vacuum-gauge-interpreter': VacuumGaugeInterpreterTool,
  'valve-shim-thickness': ValveShimThicknessTool,
  'valve-train-tick-timer': ValveTrainTickTimerTool,
  'var-name-switcher': VarNameSwitcherTool,
  'vat-gst-calc': VatGstCalcTool,
  'vcard-maker': VcardMakerTool,
  'vcard-parser': VcardParserTool,
  'vcf-viewer': VcfViewerTool,
  'video-color-grading-lift-gamma-gain': VideoColorGradingLiftGammaGainTool,
  'video-color-space-histogram': VideoColorSpaceHistogramTool,
  'video-face-blur-tracker': VideoFaceBlurTrackerTool,
  'video-frame-blend-interpolator': VideoFrameBlendInterpolatorTool,
  'video-frame-freeze-frame': VideoFrameFreezeFrameTool,
  'video-frame-grab-email': VideoFrameGrabEmailTool,
  'video-loop-oneshot': VideoLoopOneshotTool,
  'video-metadata-view': VideoMetadataViewTool,
  'video-motio-blur-trail': VideoMotioBlurTrailTool,
  'video-motion-trail-scrubber': VideoMotionTrailScrubberTool,
  'video-noise-grain-mixer': VideoNoiseGrainMixerTool,
  'video-noise-reduction-metadata': VideoNoiseReductionMetadataTool,
  'video-pattern-loop-detect': VideoPatternLoopDetectTool,
  'video-scene-edit-marker': VideoSceneEditMarkerTool,
  'video-segment-duplicator': VideoSegmentDuplicatorTool,
  'video-slow-mo-remover': VideoSlowMoRemoverTool,
  'video-subtitle-word-pulse': VideoSubtitleWordPulseTool,
  'video-timeline-script': VideoTimelineScriptTool,
  'video-title-card-factory': VideoTitleCardFactoryTool,
  'video-title-thumbnail-fitter': VideoTitleThumbnailFitterTool,
  'video-transition-previewer': VideoTransitionPreviewerTool,
  'video-vhs-chromatic-aberration': VideoVhsChromaticAberrationTool,
  'video-webcam-flip-preview': VideoWebcamFlipPreviewTool,
  'video-youtube-card-splitter': VideoYoutubeCardSplitterTool,
  'video-zoom-pan-tool': VideoZoomPanToolTool,
  'vigenere-cipher': VigenereCipherTool,
  'vinyl-record-sleeve-size': VinylRecordSleeveSizeTool,
  'visa-requirements-checklist': VisaRequirementsChecklistTool,
  'visitor-followup-scheduler': VisitorFollowupSchedulerTool,
  'vocab-list': VocabListTool,
  'vocal-warmup-pattern-builder': VocalWarmupPatternBuilderTool,
  'voiceover-script-timer': VoiceoverScriptTimerTool,
  'volunteer-role-rotator': VolunteerRoleRotatorTool,
  'warranty-tracker': WarrantyTrackerTool,
  'washing-machine-load-size-estimator': WashingMachineLoadSizeEstimatorTool,
  'watchlist-tracker': WatchlistTrackerTool,
  'water-intake': WaterIntakeTool,
  'wav-cutter': WavCutterTool,
  'wav-info': WavInfoTool,
  'wav-joiner': WavJoinerTool,
  'wav-normalize': WavNormalizeTool,
  'wav-peak-meter': WavPeakMeterTool,
  'wave-bg-gen': WaveBgGenTool,
  'waveform-view': WaveformViewTool,
  'weather-gap-histogram': WeatherGapHistogramTool,
  'web-archive-to-markdown': WebArchiveToMarkdownTool,
  'web-assembly-module-inspector': WebAssemblyModuleInspectorTool,
  'webp-converter': WebpConverterTool,
  'webp-metadata-preview': WebpMetadataPreviewTool,
  'wedding-budget-allocator': WeddingBudgetAllocatorTool,
  'wedding-guest-rsvp-tracker': WeddingGuestRsvpTrackerTool,
  'wedding-website-content-planner': WeddingWebsiteContentPlannerTool,
  'week-number': WeekNumberTool,
  'white-noise': WhiteNoiseTool,
  'whitespace-normalizer': WhitespaceNormalizerTool,
  'wifi-card': WifiCardTool,
  'wifi-passphrase-analyzer': WifiPassphraseAnalyzerTool,
  'wireframe-browser-chrome': WireframeBrowserChromeTool,
  'wood-maker-metric-dowel-calc': WoodMakerMetricDowelCalcTool,
  'word-counter': WordCounterTool,
  'wordcloud-phrase-extractor': WordcloudPhraseExtractorTool,
  'words-to-number': WordsToNumberTool,
  'workout-volume-tracking': WorkoutVolumeTrackingTool,
  'wrench-size-converter': WrenchSizeConverterTool,
  'x509-certificate-parser': X509CertificateParserTool,
  'x509-chain-visualizer': X509ChainVisualizerTool,
  'xml-formatter': XmlFormatterTool,
  'xml-to-json': XmlToJsonTool,
  'xor-cipher': XorCipherTool,
  'xss-escape': XssEscapeTool,
  'yaml-formatter': YamlFormatterTool,
  'yaml-path-extractor': YamlPathExtractorTool,
  'zalgo-text': ZalgoTextTool,
  'zener-voltage-regulator-design': ZenerVoltageRegulatorDesignTool,
  'zipper-length-guide': ZipperLengthGuideTool,
}
