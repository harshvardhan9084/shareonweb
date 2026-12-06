/**
 * Retry distillation for buckets that hit 429 in frontier-research.ts.
 * Reads /tmp/frontier-raw.json + /tmp/frontier-distilled.md, re-distills only
 * sections containing "(distill fail", splices them back, rewrites the file.
 * Pacing: concurrency 1, 3s between buckets, 25s backoff on 429 (up to 3 tries).
 */
import ZAI from 'z-ai-web-dev-sdk';
import { BUCKETS } from './frontier-research';
import { readFile } from 'node:fs/promises';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const raw = JSON.parse(await readFile('/tmp/frontier-raw.json', 'utf8')) as Record<string, Array<Record<string, unknown>>>;
  const md = await readFile('/tmp/frontier-distilled.md', 'utf8');
  const sections = md.split('\n---\n\n');
  const failed: string[] = [];
  for (const s of sections) if (s.includes('(distill fail') || s.includes('(still failed')) {
    const m = s.match(/^## (.+)$/m);
    if (m) failed.push(m[1]);
  }
  console.log('failed buckets:', failed.length, failed.join(' | '));

  const zai = await ZAI.create();
  let done = 0;
  for (const label of failed) {
    const bucket = BUCKETS.find((b) => b.label === label);
    if (!bucket) { console.error('no bucket for label', label); continue; }
    const results = (raw[bucket.key] || [])
      .map((r: Record<string, unknown>, i: number) => {
        const title = String(r.name ?? r.title ?? '(untitled)');
        const url = String(r.url ?? '');
        const snip = String(r.snippet ?? '').slice(0, 220);
        return `${i + 1}. ${title} — ${url} :: ${snip}`;
      })
      .join('\n');
    let text = '';
    for (let attempt = 1; attempt <= 3 && !text; attempt++) {
      try {
        const comp = await zai.chat.completions.create({
          messages: [
            { role: 'system', content: 'You are a product researcher studying the most-loved online tools. Output plain markdown only.' },
            { role: 'user', content: [
              `Topic: ${bucket.label}. Search query: "${bucket.query}"`,
              '',
              results,
              '',
              'Task: identify the 1-2 most dominant, most-loved frontier tools for this topic (from these results, or a famous one you are certain about). For each: **name** (URL) — one line on why users love it. Then one combined block titled "What they give users:" with 6-10 CONCRETE use cases and UI controls (e.g. autosave/localStorage, presets or samples, clear-all, drag & drop, keyboard shortcuts, export/share formats, preview modes, unit toggles, offline mode). Be specific and terse. Maximum 14 lines, plain markdown, no preamble.',
            ].join('\n') },
          ],
          max_tokens: 400,
          thinking: { type: 'disabled' },
        });
        text = (comp.choices[0]?.message?.content || '').trim();
      } catch (e) {
        const msg = String(e);
        console.log(`${bucket.key} attempt ${attempt} failed: ${msg.slice(0, 90)}`);
        if (msg.includes('429') && attempt < 3) { console.log('cooling down 25s...'); await sleep(25000); }
        else await sleep(5000);
      }
    }
    const newSection = `## ${bucket.label}\n_ids: ${bucket.ids.join(', ')}_\n\n${text || '(still failed)'}\n`;
    const idx = sections.findIndex((s) => s.startsWith(`## ${label}\n`) || s.startsWith(`## ${label} `));
    if (idx >= 0) sections[idx] = newSection; else sections.push(newSection);
    done++;
    console.log(`done: ${bucket.key} (${done}/${failed.length})`);
    await sleep(3000);
  }

  await Bun.write('/tmp/frontier-distilled.md', sections.join('\n---\n\n'));
  const remaining = sections.filter((s) => s.includes('(distill fail')).length;
  console.log('ALL DONE. remaining failures:', remaining);
}

main().catch((e) => { console.error('FATAL', e); process.exit(1); });
