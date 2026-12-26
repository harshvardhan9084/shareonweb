import type { AppDef } from '@/lib/registry'

// Mercury batch m1 — generated on-device instant tools.

export const M1_APPS: AppDef[] = [
  {
    id: 'xml-to-json',
    name: 'XML to JSON',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Convert XML documents into clean JSON with attribute handling, live preview, and download.',
    description: 'I parse your XML right in this tab and turn it into readable JSON. Attributes become keys with an @ prefix, text content becomes #text, and arrays are created automatically when repeated elements appear. You get a live preview, one-click copy, and a downloadable file. Everything runs on your device with the browser\'s DOMParser — nothing is ever uploaded.',
    icon: 'file-code',
    intents: [
      'xml to json converter',
      'convert xml file to json',
      'xml to json online',
      'transform xml to json',
      'xml to json with attributes',
      'parse xml to json',
      'xml to json browser',
      'convert xml string to json',
      'xml to json free',
      'xml to json no upload',
    ],
    features: [
      'Attribute handling with @ prefix',
      'Automatic arrays for repeated elements',
      'Text content preserved as #text',
      'Live preview as you type',
      'One-click copy with feedback',
      'Download result as .json file',
    ],
    howItWorks: [
      'Paste or type your XML into the input area.',
      'The parser runs instantly and shows the JSON result on the right.',
      'Copy the output or download it as a JSON file.',
    ],
    deviceNote: 'Runs entirely on this device using the browser\'s built-in DOMParser. No data ever leaves your tab.',
  },
  {
    id: 'yaml-formatter',
    name: 'YAML Formatter',
    category: 'data',
    status: 'live',
    kind: 'instant',
    tagline: 'Validate, prettify and fix indentation in YAML files right in your browser.',
    description: 'I parse your YAML with a real YAML parser and re-emit it with clean, consistent indentation. If your YAML has errors, I\'ll tell you exactly where they are so you can fix them fast. Everything runs on this device — your data never leaves this tab. I also offer a compact output mode and a copy button for quick reuse.',
    icon: 'braces',
    intents: [
      'yaml formatter',
      'format yaml online',
      'prettify yaml',
      'yaml indentation fixer',
      'yaml validator',
      'clean up yaml indentation',
      'yaml pretty printer',
      'fix yaml spacing',
      'yaml lint tool',
      'format yaml file',
      'yaml beautifier',
    ],
    features: [
      'Live YAML validation with line and column error reporting',
      'Automatic indentation normalization to 2-space style',
      'Compact output mode for minimized YAML',
      'One-click copy of the formatted result',
      'Download the result as a .yaml file',
      'Handles anchors, aliases, and multi-line strings',
    ],
    howItWorks: [
      'Paste or type your YAML into the input area.',
      'Click Format to parse, validate, and re-indent the YAML.',
      'Copy or download the clean output — or fix any reported errors.',
    ],
    deviceNote: 'Runs entirely on this device with a JavaScript YAML parser. No file is uploaded or sent anywhere.',
  },
  {
    id: 'zalgo-text',
    name: 'Zalgo Text Generator',
    category: 'text',
    status: 'live',
    kind: 'instant',
    tagline: 'Add glitchy marks above and below your text for a creepy, fun look.',
    description: 'I turn plain text into Zalgo text by sprinkling combining diacritical marks above and below each character. You control how intense the corruption gets with a single slider, and the result updates live as you type. Copy the output or download it as a text file. Everything happens on this device using plain browser APIs — your text never leaves your tab.',
    icon: 'ghost',
    intents: [
      'zalgo text generator',
      'creepy text generator',
      'glitch text generator',
      'zalgo font maker',
      'corrupted text generator',
      'zalgo text copy paste',
      'scary text maker',
      'zalgo letters generator',
    ],
    features: [
      'Live preview as you type',
      'Intensity slider from mild to extreme',
      'Marks added above and below letters',
      'One-click copy to clipboard',
      'Download result as a .txt file',
      'Plain browser APIs — nothing leaves your device',
    ],
    howItWorks: [
      'Type your text into the input box.',
      'Drag the slider to choose how corrupted you want the result.',
      'Copy the output or download it as a file.',
    ],
    deviceNote: 'Runs entirely in this tab. Your text is processed locally and never sent anywhere.',
  },
]

export const M1_SEO_TITLES: Record<string, string> = {
  'xml-to-json': 'XML to JSON — convert XML to JSON with attributes in your browser',
  'yaml-formatter': 'YAML Formatter — validate and fix indentation in your browser',
  'zalgo-text': 'Zalgo Text Generator — make creepy glitch text in your browser',
}

export const M1_SEO_DESCRIPTIONS: Record<string, string> = {
  'xml-to-json': 'I turn XML into clean JSON with attribute handling, live preview, copy, and download. Runs entirely in this tab — no upload, no account.',
  'yaml-formatter': 'I validate your YAML, fix indentation, and let you copy or download clean output. Runs entirely in this tab — no upload, no account.',
  'zalgo-text': 'Turn plain text into Zalgo text with an intensity slider, live preview, copy and download. Runs entirely on this device — no upload.',
}

export const M1_SEO_FAQS: Record<string, { q: string; a: string }[]> = {
  'xml-to-json': [
    { q: 'Does my XML get uploaded to a server?', a: 'No. The conversion happens entirely in your browser using the built-in DOMParser. Your XML never leaves your device, so you can safely convert sensitive documents.' },
    { q: 'How are XML attributes converted to JSON?', a: 'Attributes become keys prefixed with an @ symbol. For example, <book id="5"> becomes {"@id": "5"} inside the book object. This keeps attributes clearly separate from child elements.' },
    { q: 'What happens when the same element appears multiple times?', a: 'Repeated sibling elements are grouped into an array automatically. For example, multiple <item> elements inside a <list> become an array of item objects, so no data is lost during conversion.' },
    { q: 'Can I download the converted JSON?', a: 'Yes. After conversion, you\'ll see a Download .json button that creates a file from the result and saves it to your device. You can also copy the JSON to your clipboard with one click.' },
  ],
  'yaml-formatter': [
    { q: 'Does my YAML get uploaded to a server?', a: 'No. The parser and formatter run entirely in your browser using JavaScript. Your text never leaves this tab, and there is no network request involved.' },
    { q: 'What does the tool do if my YAML has errors?', a: 'I show the exact line and column where the problem occurs, along with a short description. You can fix it and re-run the formatter until it passes.' },
    { q: 'Can I choose the indentation width?', a: 'Yes. The select menu lets you pick 2, 4, or 8 spaces. The output is re-indented consistently with your chosen width.' },
    { q: 'Does the compact mode change the meaning of my YAML?', a: 'No. Compact mode only removes blank lines and produces denser output. The structure and values of your YAML are preserved exactly.' },
  ],
  'zalgo-text': [
    { q: 'What is Zalgo text?', a: 'Zalgo text is normal text with combining diacritical marks stacked above and below each character, creating a corrupted or glitchy look. It\'s often used for horror memes or to make text look \'cursed\'. This tool generates that effect instantly from whatever you type.' },
    { q: 'Does my text get uploaded to a server?', a: 'No. The text you type is processed entirely in your browser using JavaScript. Nothing is ever sent to a server, and there is no account or network request involved. You can even use it offline.' },
    { q: 'Can I control how intense the effect is?', a: 'Yes. The intensity slider goes from 1 (subtle marks) to 10 (heavily corrupted text). The result updates live as you drag the slider, so you can find the exact level of chaos you want.' },
    { q: 'Can I copy or download the generated text?', a: 'Yes. The \'Copy result\' button copies the Zalgo text to your clipboard, and the \'Download .txt\' button saves it as a plain text file on your device. Both actions work entirely locally.' },
  ],
}
