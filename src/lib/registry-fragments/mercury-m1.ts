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
]

export const M1_SEO_TITLES: Record<string, string> = {
  'xml-to-json': 'XML to JSON — convert XML to JSON with attributes in your browser',
}

export const M1_SEO_DESCRIPTIONS: Record<string, string> = {
  'xml-to-json': 'I turn XML into clean JSON with attribute handling, live preview, copy, and download. Runs entirely in this tab — no upload, no account.',
}

export const M1_SEO_FAQS: Record<string, { q: string; a: string }[]> = {
  'xml-to-json': [
    { q: 'Does my XML get uploaded to a server?', a: 'No. The conversion happens entirely in your browser using the built-in DOMParser. Your XML never leaves your device, so you can safely convert sensitive documents.' },
    { q: 'How are XML attributes converted to JSON?', a: 'Attributes become keys prefixed with an @ symbol. For example, <book id="5"> becomes {"@id": "5"} inside the book object. This keeps attributes clearly separate from child elements.' },
    { q: 'What happens when the same element appears multiple times?', a: 'Repeated sibling elements are grouped into an array automatically. For example, multiple <item> elements inside a <list> become an array of item objects, so no data is lost during conversion.' },
    { q: 'Can I download the converted JSON?', a: 'Yes. After conversion, you\'ll see a Download .json button that creates a file from the result and saves it to your device. You can also copy the JSON to your clipboard with one click.' },
  ],
}
