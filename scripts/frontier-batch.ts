/**
 * Batch retry v2: match model output sections by topic KEY (stable, short),
 * splice into failed sections matched via their _ids:_ line. Incremental writes.
 */
import ZAI from 'z-ai-web-dev-sdk';
import { BUCKETS } from './frontier-research';
import { readFile } from 'node:fs/promises';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function snippetOf(r: Record<string, unknown>): string {
  const title = String(r.name ?? r.title ?? '(untitled)');
  const url = String(r.url ?? '');
  const snip = String(r.snippet ?? '').slice(0, 180);
  return `- ${title} | ${url} | ${snip}`;
}

async function main() {
  const raw = JSON.parse(await readFile('/tmp/frontier-raw.json', 'utf8')) as Record<string, Array<Record<string, unknown>>>;
  let md = await readFile('/tmp/frontier-distilled.md', 'utf8');
  const sections = md.split('\n---\n\n');
  const failedIdx: number[] = [];
  sections.forEach((s, i) => { if (s.includes('(distill fail') || s.includes('(still failed')) failedIdx.push(i); });
  console.log('failed sections:', failedIdx.length);

  // ids line per failed section
  const failedMeta = failedIdx.map((si) => {
    const ids = sections[si].match(/_ids: ([^_]+)_/)?.[1]?.trim() ?? '';
    const bucket = BUCKETS.find((b) => b.ids.join(', ') === ids);
    return { si, ids, key: bucket?.key ?? '', label: sections[si].match(/^## (.+)$/m)?.[1] ?? '' };
  }).filter((m) => m.key);

  const zai = await ZAI.create();
  const CHUNK = 10;
  for (let c = 0; c < failedMeta.length; c += CHUNK) {
    const chunk = failedMeta.slice(c, c + CHUNK);
    const topics = chunk.map((m) => {
      const results = (raw[m.key] || []).map(snippetOf).join('\n');
      return `TOPIC KEY: ${m.key} — ${m.label}\nSearch results:\n${results}`;
    }).join('\n\n');

    const prompt = [
      'For EACH topic below, in the same order, output a markdown section that starts with EXACTLY "## <the topic KEY>" (e.g. "## share-transfer"), then:',
      '**<Frontier tool 1 name>** (URL) — one line why users love it.',
      '**<Frontier tool 2 name>** (URL) — one line why users love it.',
      'What they give users: 6-10 concrete use cases and UI controls as "- item" bullets (autosave/localStorage, presets/samples, clear-all, drag & drop, keyboard shortcuts, export/share formats, preview modes, unit toggles, offline mode, etc).',
      '',
      'Rules: max 12 lines per topic; concrete and terse; the FIRST LINE of each section must be "## <key>" with the exact key I gave, nothing else on that line.',
      '',
      topics,
    ].join('\n');

    let text = '';
    for (let attempt = 1; attempt <= 3 && !text; attempt++) {
      try {
        const comp = await zai.chat.completions.create({
          messages: [
            { role: 'system', content: 'You are a product researcher. Output plain markdown sections exactly in the requested format.' },
            { role: 'user', content: prompt },
          ],
          max_tokens: 3600,
          thinking: { type: 'disabled' },
        });
        text = (comp.choices[0]?.message?.content || '').trim();
        console.log(`chunk ${Math.floor(c / CHUNK) + 1}: got ${text.length} chars`);
      } catch (e) {
        const msg = String(e);
        console.log(`chunk ${Math.floor(c / CHUNK) + 1} attempt ${attempt} failed: ${msg.slice(0, 90)}`);
        if (attempt < 3) { console.log('cooling 60s...'); await sleep(60000); }
      }
    }

    if (text) {
      const parts = text.split(/\n(?=## )/).map((p) => p.trim()).filter(Boolean);
      for (const m of chunk) {
        const repl = parts.find((p) => {
          const first = p.split('\n')[0].replace(/^##\s*/, '').trim().split(/\s+/)[0];
          return first === m.key;
        });
        if (repl) {
          sections[m.si] = `## ${m.label}\n_ids: ${m.ids}_\n\n${repl.split('\n').slice(1).join('\n').trim()}\n`;
        } else {
          console.log(`no section for key "${m.key}" — sample: ${parts[0]?.slice(0, 60)}`);
        }
      }
    }
    md = sections.join('\n---\n\n');
    await Bun.write('/tmp/frontier-distilled.md', md);
    const left = sections.filter((s) => s.includes('(distill fail') || s.includes('(still failed')).length;
    console.log(`progress: still failed = ${left}`);
    if (left) await sleep(20000);
  }
  console.log('BATCH DONE');
}

main().catch((e) => { console.error('FATAL', e); process.exit(1); });
