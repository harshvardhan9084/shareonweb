import type React from 'react'

// Mercury batch m1 component map — spread into instant-tool-map.ts.

export const M1_TOOL_MAP: Record<string, React.ComponentType> = {
  'upi-validator': UpiValidatorTool,
  'url-query-parser': UrlQueryParserTool,
  'user-agent-parser': UserAgentParserTool,
  'uuid-batch': UuidBatchTool,
  'var-name-switcher': VarNameSwitcherTool,
  'vcard-maker': VcardMakerTool,
  'vcard-parser': VcardParserTool,
  'vcf-viewer': VcfViewerTool,
  'vigenere-cipher': VigenereCipherTool,
  'warranty-tracker': WarrantyTrackerTool,
  'watchlist-tracker': WatchlistTrackerTool,
  'water-intake': WaterIntakeTool,
  'wav-info': WavInfoTool,
  'wav-joiner': WavJoinerTool,
  'wav-normalize': WavNormalizeTool,
  'wave-bg-gen': WaveBgGenTool,
  'waveform-view': WaveformViewTool,
  'webp-converter': WebpConverterTool,
  'week-number': WeekNumberTool,
  'whitespace-normalizer': WhitespaceNormalizerTool,
  'wifi-card': WifiCardTool,
  'word-counter': WordCounterTool,
  'words-to-number': WordsToNumberTool,
  'xml-to-json': XmlToJsonTool,
  'xor-cipher': XorCipherTool,
  'xss-escape': XssEscapeTool,
  'yaml-formatter': YamlFormatterTool,
  'zalgo-text': ZalgoTextTool,
}
