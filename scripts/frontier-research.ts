/**
 * Frontier tool research — the owner's directive: for EACH tool, study the 1-2
 * most popular/trusted frontier tools (stackedit.io, codepen.io, ...) and extract
 * the use cases and controls they provide.
 *
 * Stage 1: one web_search per bucket (45 buckets, all 130 registry ids exactly once).
 * Stage 2: one LLM distillation per bucket -> top frontier tools + their use cases/controls.
 *
 * Output: /tmp/frontier-raw.json (search), /tmp/frontier-distilled.md (distilled).
 */
import ZAI from 'z-ai-web-dev-sdk';
import { APPS } from '../src/lib/registry';

export type Bucket = { key: string; label: string; ids: string[]; query: string };

export const BUCKETS: Bucket[] = [
  { key: 'share-transfer', label: 'Direct share & file transfer', ids: ['share', 'transfer'], query: 'Sharedrop FilePizza p2p file sharing web tool features no upload browser to browser' },
  { key: 'call-roundtable', label: 'Browser video call & group room', ids: ['call', 'roundtable'], query: 'Jitsi Meet features browser video conferencing no account why popular' },
  { key: 'screen-cobrowse', label: 'Screen share & co-browsing', ids: ['screen', 'co-browse'], query: 'Screenleap co-browsing screen sharing online tool features' },
  { key: 'whiteboard-room', label: 'Collaborative whiteboard / notepad / present', ids: ['notepad', 'present', 'canvas'], query: 'Excalidraw tldraw online whiteboard features why users love it' },
  { key: 'device-tests', label: 'Camera, mic & device testing', ids: ['camera', 'voice', 'device-test'], query: 'webcamtests.com mictests.com online webcam microphone test tool features' },
  { key: 'captions-location', label: 'Live captions & location share', ids: ['location-share', 'live-captions'], query: 'browser live captions speech to text web app features Web Speech API demo' },
  { key: 'zip-archive', label: 'Zip, archive & file utilities', ids: ['zip', 'archive', 'file-tools'], query: 'ezyzip B1 free zip unzip archive online tool features runs in browser' },
  { key: 'pdf-core', label: 'PDF merge/split/compress/convert', ids: ['pdf', 'pdf-text', 'compress-pdf', 'images-to-pdf', 'pdf-to-image'], query: 'iLovePDF Smallpdf features merge split compress pdf to jpg text extract' },
  { key: 'viewers', label: 'PDF / Office / EPUB viewers', ids: ['pdf-view', 'office-view', 'epub-view'], query: 'online pdf viewer docx viewer epub reader free no upload features' },
  { key: 'image-tools', label: 'Image compress / resize / convert', ids: ['image', 'watermark', 'svg-convert'], query: 'Squoosh Tinypng image compression resize convert webp online features' },
  { key: 'bg-remove', label: 'Background removal & upscaling', ids: ['bg-remove', 'upscaler'], query: 'remove.bg background remover online tool features quality download options' },
  { key: 'gif-video', label: 'GIF maker, frame grab, memes, video', ids: ['gif', 'frame-grab', 'meme', 'video-studio'], query: 'ezgif online gif maker video to gif meme generator features crop speed' },
  { key: 'audio', label: 'Audio trim / convert / record', ids: ['audio', 'sound-tools', 'recorder'], query: '123apps online audio cutter mp3 cutter voice recorder features' },
  { key: 'tts', label: 'Text to speech', ids: ['tts'], query: 'best free text to speech online tool download mp3 natural voices features' },
  { key: 'ocr', label: 'OCR studio', ids: ['ocr-studio'], query: 'onlineocr.net OCR image to text editable word features languages free' },
  { key: 'password', label: 'Password generator & strength analyzer', ids: ['password', 'password-strength'], query: 'zxcvbn password strength checker demo passwordmeter entropy crack time features' },
  { key: 'hash-encrypt', label: 'Hash, encryption, metadata scrub', ids: ['hash', 'hash-file-batch', 'encrypt', 'meta-scrub'], query: 'online md5 sha256 hash generator AES encrypt file tool emn178 features' },
  { key: 'json-beautify', label: 'JSON formatter & code beautifier', ids: ['json', 'beautify'], query: 'best JSON formatter validator online JSONLint JSONHero tree view features' },
  { key: 'dev-extras', label: 'JWT debugger, cron, UUID, fake data', ids: ['jwt', 'cron', 'uuid', 'fake-data'], query: 'jwt.io debugger crontab.guru explain cron expression uuid generator features' },
  { key: 'css-favicon', label: 'CSS tools, px-rem, favicon', ids: ['css-tools', 'px-rem', 'favicon'], query: 'realfavicongenerator.net favicon generator online features all platforms' },
  { key: 'meta-og', label: 'Meta tags & Open Graph preview', ids: ['meta-tags', 'og-preview'], query: 'opengraph.xyz metatags.io social media preview checker features' },
  { key: 'regex', label: 'Regex tester', ids: ['regex'], query: 'regex101 online regex tester debugger features match explanation quick reference' },
  { key: 'color', label: 'Color tools & palette extraction', ids: ['color', 'color-palette-extractor'], query: 'coolors.co color palette generator extract colors from image online features' },
  { key: 'api-sql', label: 'API tester & SQL playground', ids: ['api-tester', 'sql-playground'], query: 'Hoppscotch Postman alternative online sqlite playground features' },
  { key: 'webhook', label: 'Webhook inspector', ids: ['webhook-inspector'], query: 'webhook.site test webhooks inspector features unique url inspect request replay' },
  { key: 'playground', label: 'HTML CSS JS playground', ids: ['html-css-playground'], query: 'CodePen features html.onlineviewer.net open html file online live preview' },
  { key: 'markdown', label: 'Markdown editor', ids: ['markdown'], query: 'StackEdit.io features online markdown editor preview sync export publish' },
  { key: 'text-diff', label: 'Text tools & diff checker', ids: ['text', 'diff', 'word-frequency'], query: 'DiffChecker online text diff compare tool word frequency counter features' },
  { key: 'text-fun', label: 'Lorem, morse, fonts, emoji, cipher', ids: ['lorem', 'morse', 'font-changer', 'emoji', 'cipher'], query: 'lingojam fancy text generator morse code translator caesar cipher online features' },
  { key: 'calc-general', label: 'General calculators', ids: ['calculator', 'percentage', 'date-calculator', 'stats', 'number-to-words', 'grade'], query: 'calculator.net online calculator collection features why so popular' },
  { key: 'calc-money', label: 'Loan, salary, fuel, profit calculators', ids: ['loan', 'fuel-cost', 'salary', 'profit-loss-calculator', 'time-card'], query: 'emicalculator.net loan calculator sliders amortization chart features salary calculator' },
  { key: 'calc-health', label: 'BMI, due date, sleep, pace, gym', ids: ['bmi', 'due-date', 'sleep', 'pace', 'one-rep-max'], query: 'BMI calculator pregnancy due date calculator pace calculator one rep max online features' },
  { key: 'calc-math', label: 'Fraction, quadratic, math solver', ids: ['fraction', 'quadratic', 'math-solver'], query: 'mathway photomath step by step math solver online features' },
  { key: 'converters', label: 'Base64, units, binary, JSON-to-TS', ids: ['encode', 'convert-units', 'binary', 'json-to-ts'], query: 'unitconverters.net base64 encode binary converter json to typescript online features' },
  { key: 'speed', label: 'Speed test (Mbps and MB/s)', ids: ['speed-test'], query: 'Cloudflare speed test shows Mbps and MB/s units fast.com speedtest features' },
  { key: 'everyday', label: 'Timer, picker, timezone, typing', ids: ['timer', 'picker', 'timezone', 'typing-test'], query: 'pomofocus.io online pomodoro timer random picker wheel timezone converter monkeytype features' },
  { key: 'todo-study', label: 'Todo & study planner', ids: ['todo', 'study-planner'], query: 'todoist web app features study planner spaced repetition schedule app' },
  { key: 'business-ops', label: 'Mini CRM, expenses, inventory', ids: ['mini-crm', 'expense-tracker', 'inventory-manager'], query: 'Splitwise HubSpot free CRM inventory management web app features' },
  { key: 'scheduler', label: 'Appointment scheduler', ids: ['appointment-scheduler'], query: 'Calendly features scheduling link availability slots booking' },
  { key: 'docs-business', label: 'Invoice, quotation, proposal, signature', ids: ['invoice', 'quotation', 'proposal-builder', 'signature'], query: 'invoice-generator.com free online signature generator proposal software features' },
  { key: 'student-ai', label: 'Citation, flashcards, quiz', ids: ['citation-generator', 'flashcards', 'quiz-generator'], query: 'MyBib citation generator Quizlet flashcards quiz maker online features' },
  { key: 'ai-suite', label: 'AI suite: PDF chat, summarize, notes, email, translate, grammar, reminders', ids: ['chat-with-pdf', 'doc-summarizer', 'meeting-notes', 'email-assistant', 'ai-translator', 'grammar-studio', 'payment-reminder'], query: 'ChatPDF features AI document summarizer DeepL translator Grammarly online features' },
  { key: 'charts-diagrams', label: 'Chart maker, mind map, flowchart', ids: ['chart-maker', 'mind-map', 'flowchart-maker'], query: 'Mermaid live editor draw.io flowchart mind map maker online features export' },
  { key: 'data-files', label: 'CSV, spreadsheet, resume, duplicates', ids: ['csv', 'spreadsheet', 'resume', 'duplicate-file-finder'], query: 'csv to json converter online reactive resume builder features duplicate file finder' },
  { key: 'codes', label: 'QR, barcode, vCard, calendar links', ids: ['qr', 'barcode', 'vcard', 'calendar-link'], query: 'qr-code-generator.com features vcard mecard barcode generator add to calendar link' },
];

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

async function main() {
  // Coverage check: every registry id exactly once across buckets.
  const counts = new Map<string, number>();
  for (const b of BUCKETS) for (const id of b.ids) counts.set(id, (counts.get(id) || 0) + 1);
  const missing = APPS.filter((a) => !counts.get(a.id)).map((a) => a.id);
  const dupes = [...counts.entries()].filter(([, n]) => n > 1).map(([id, n]) => `${id}x${n}`);
  if (missing.length || dupes.length) {
    console.error('COVERAGE PROBLEM missing=', missing, 'dupes=', dupes);
    process.exit(1);
  }
  console.log('coverage ok:', APPS.length, 'ids across', BUCKETS.length, 'buckets');

  const zai = await ZAI.create();
  const raw: Record<string, Array<Record<string, unknown>>> = {};

  // Stage 1 — search
  for (const b of BUCKETS) {
    try {
      const res = (await zai.functions.invoke('web_search', { query: b.query, num: 4 })) as Array<Record<string, unknown>>;
      raw[b.key] = Array.isArray(res) ? res : [];
      console.log('search ok:', b.key, String(raw[b.key].length));
    } catch (e) {
      raw[b.key] = [];
      console.error('search FAIL:', b.key, String(e).slice(0, 120));
    }
    await sleep(250);
  }
  await Bun.write('/tmp/frontier-raw.json', JSON.stringify(raw, null, 1));

  // Stage 2 — distill
  const out: string[] = [];
  const distill = async (b: Bucket) => {
    const results = (raw[b.key] || [])
      .map((r: Record<string, unknown>, i: number) => {
        const title = String(r.name ?? r.title ?? '(untitled)');
        const url = String(r.url ?? '');
        const snip = String(r.snippet ?? '').slice(0, 220);
        return `${i + 1}. ${title} — ${url} :: ${snip}`;
      })
      .join('\n');
    if (!results) {
      out.push(`## ${b.label}\n_ids: ${b.ids.join(', ')}_\n(no search results)\n`);
      return;
    }
    const prompt = [
      `Topic: ${b.label}. Search query: "${b.query}"`,
      '',
      results,
      '',
      'Task: identify the 1-2 most dominant, most-loved frontier tools for this topic (from these results, or a famous one you are certain about). For each: **name** (URL) — one line on why users love it. Then one combined block titled "What they give users:" with 6-10 CONCRETE use cases and UI controls (e.g. autosave/localStorage, presets or samples, clear-all, drag & drop, keyboard shortcuts, export/share formats, preview modes, unit toggles, offline mode, keyboard-first UX). Be specific and terse. Maximum 14 lines, plain markdown, no preamble.',
    ].join('\n');
    try {
      const comp = await zai.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a product researcher studying the most-loved online tools. Output plain markdown only.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 430,
        thinking: { type: 'disabled' },
      });
      const text = (comp.choices[0]?.message?.content || '(empty)').trim();
      out.push(`## ${b.label}\n_ids: ${b.ids.join(', ')}_\n\n${text}\n`);
      console.log('distill ok:', b.key);
    } catch (e) {
      out.push(`## ${b.label}\n_ids: ${b.ids.join(', ')}_\n(distill fail: ${String(e).slice(0, 120)})\n`);
      console.error('distill FAIL:', b.key);
    }
  };

  const queue = [...BUCKETS];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (queue.length) {
        const b = queue.shift();
        if (!b) break;
        await distill(b);
        await sleep(150);
      }
    })
  );

  await Bun.write('/tmp/frontier-distilled.md', out.join('\n---\n\n'));
  console.log('DONE — wrote /tmp/frontier-raw.json and /tmp/frontier-distilled.md');
}

if (import.meta.main) main().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
