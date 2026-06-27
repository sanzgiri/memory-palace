#!/usr/bin/env node
/**
 * render-rooms.js — generate Memory Palace room backgrounds with fal.ai
 *
 * Usage:
 *   FAL_KEY=xxx npm run render-rooms                       # 1 variation per room, flux-dev
 *   FAL_KEY=xxx npm run render-rooms -- --variations 4     # 4 variations per room
 *   FAL_KEY=xxx npm run render-rooms -- --model flux-pro/v1.1
 *   FAL_KEY=xxx npm run render-rooms -- --rooms library,kitchen
 *   FAL_KEY=xxx npm run render-rooms -- --force            # overwrite existing
 *
 * Variations are saved to public/assets/rooms/_staging/<id>-N.jpg.
 * Pick your favorite in the browser at http://localhost:8888/picker.html
 * (or copy it manually to public/assets/rooms/<id>.jpg).
 *
 * Models (cost is approximate, per image):
 *   fal-ai/flux/schnell      — ~$0.003  fastest, OK quality
 *   fal-ai/flux/dev          — ~$0.025  balanced (default)
 *   fal-ai/flux-pro/v1.1     — ~$0.04   higher quality
 *   fal-ai/flux-pro/v1.1-ultra — ~$0.06 best, slower
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ROOMS_DIR = path.join(ROOT, 'public/assets/rooms');
const STAGING_DIR = path.join(ROOMS_DIR, '_staging');

// --- Style suffix (must be identical for every room) ---
const STYLE_SUFFIX = `wide angle one-point perspective, 16:9 cinematic composition, soft warm afternoon light through windows, photoreal, unreal engine 5, no people, no text, no clutter, distinct well-spaced furniture, muted color palette, shallow depth of field`;

// --- Per-room prompts (must match palace-config.js stations) ---
const ROOMS = [
  {
    id: 'entrance-hall',
    prompt: `Grand Victorian entrance hall, dark wood paneling, marble checkered floor, double front door at center with stained glass, antique coat rack on left wall, umbrella stand below it, ornate console table on right wall with large gilded mirror above, crystal chandelier hanging from ceiling, persian welcome mat on floor, tall grandfather clock left of center, sweeping curved staircase rising right of center, polished suit of armor in far left corner`,
  },
  {
    id: 'library',
    prompt: `Cozy Victorian library, floor-to-ceiling mahogany bookshelves on left and right walls, large stone fireplace at the back center with mantel clock above, leather wingback reading chair on left with antique globe beside it, wooden writing desk on right with quill and inkwell, brass telescope on tripod left of center, deep red persian rug on floor, warm fireplace glow`,
  },
  {
    id: 'kitchen',
    prompt: `Modern farmhouse kitchen, stainless steel refrigerator on far left wall, gas stove with oven below to the right of it, central farmhouse sink in white porcelain with dishwasher below, butcher block cutting board on counter right of sink, wooden spice rack mounted on right wall, chrome toaster and copper coffee machine on right counter, large wooden kitchen island in center foreground, hanging copper pots above`,
  },
  {
    id: 'garden',
    prompt: `English country garden in summer, wrought iron garden gate at back center under arch of climbing roses, stone path leading from gate to foreground, blooming rose bush on left, stone birdbath on right, mature oak tree in far left background, weathered wooden bench in center, brass sundial on stone pedestal in left foreground, raised vegetable patch with leafy greens in right foreground, small wooden garden shed at far right back, lily pond in front foreground`,
  },
  {
    id: 'bedroom',
    prompt: `Quiet Victorian bedroom, four-poster bed at center with carved wooden headboard against back wall, matching nightstands on either side, brass bedside lamp on left nightstand, tall wardrobe on far left wall, ornate dressing table with oval mirror on far right wall, large arched window on right wall with sheer curtains, wooden rocking chair in left foreground, large oriental rug on hardwood floor`,
  },
];

// --- Args ---
const args = parseArgs(process.argv.slice(2));
const MODEL = args.model || 'fal-ai/flux/dev';
const VARIATIONS = Number(args.variations || 1);
const FORCE = !!args.force;
const ROOMS_FILTER = args.rooms ? args.rooms.split(',').map((s) => s.trim()) : null;

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i++; }
    }
  }
  return out;
}

// --- fal.ai call ---
async function callFal(prompt, seed) {
  const apiKey = process.env.FAL_KEY;
  if (!apiKey) throw new Error('FAL_KEY env var is required. Get one at https://fal.ai/dashboard/keys');

  const body = {
    prompt,
    image_size: 'landscape_16_9',
    num_images: 1,
    enable_safety_checker: false,
    output_format: 'jpeg',
  };
  if (seed != null) body.seed = seed;
  // flux/dev supports num_inference_steps & guidance_scale; others ignore extras
  if (MODEL.includes('flux/dev')) {
    body.num_inference_steps = 28;
    body.guidance_scale = 3.5;
  }

  const r = await fetch(`https://fal.run/${MODEL}`, {
    method: 'POST',
    headers: {
      'Authorization': `Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!r.ok) {
    const text = await r.text();
    throw new Error(`fal.ai ${r.status}: ${text.slice(0, 300)}`);
  }
  const json = await r.json();
  const url = json?.images?.[0]?.url;
  if (!url) throw new Error('No image in response: ' + JSON.stringify(json).slice(0, 200));
  return { url, seed: json.seed };
}

async function downloadTo(url, filePath) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`download ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  await fs.writeFile(filePath, buf);
  return buf.length;
}

// --- Main ---
(async function main() {
  await fs.mkdir(STAGING_DIR, { recursive: true });

  const targets = ROOMS_FILTER ? ROOMS.filter((r) => ROOMS_FILTER.includes(r.id)) : ROOMS;
  if (targets.length === 0) {
    console.error('No rooms matched filter:', ROOMS_FILTER);
    process.exit(1);
  }

  console.log(`\n🎨 Memory Palace — rendering ${targets.length} room(s) × ${VARIATIONS} variation(s) with ${MODEL}\n`);
  const startedAt = Date.now();
  let ok = 0, fail = 0;

  for (const room of targets) {
    const fullPrompt = `${room.prompt}, ${STYLE_SUFFIX}`;
    console.log(`📐 ${room.id}`);
    console.log(`   prompt: ${fullPrompt.slice(0, 120)}…`);

    // Parallel variations
    const jobs = Array.from({ length: VARIATIONS }, (_, i) => i + 1).map(async (n) => {
      const filename = VARIATIONS === 1
        ? `${room.id}.jpg`
        : `${room.id}-${n}.jpg`;
      const dest = path.join(STAGING_DIR, filename);

      // Skip existing unless --force
      try {
        await fs.access(dest);
        if (!FORCE) {
          console.log(`   ↪ skip ${filename} (exists, use --force)`);
          return { ok: true, skipped: true };
        }
      } catch { /* not present, continue */ }

      const t0 = Date.now();
      try {
        const { url, seed } = await callFal(fullPrompt);
        const bytes = await downloadTo(url, dest);
        const dt = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`   ✅ ${filename} (${(bytes/1024).toFixed(0)}KB, seed ${seed}, ${dt}s)`);
        return { ok: true };
      } catch (e) {
        console.error(`   ❌ ${filename}: ${e.message}`);
        return { ok: false, err: e.message };
      }
    });

    const results = await Promise.all(jobs);
    ok += results.filter((r) => r.ok).length;
    fail += results.filter((r) => !r.ok).length;
  }

  const dt = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`\n✨ Done in ${dt}s — ${ok} succeeded, ${fail} failed.`);
  console.log(`📂 Files: ${path.relative(ROOT, STAGING_DIR)}/`);
  if (VARIATIONS > 1) {
    console.log(`\n👀 Pick your favorites at:  http://localhost:8888/picker.html`);
    console.log(`   (or copy your chosen file from _staging/ up one level and rename to <id>.jpg)`);
  } else {
    console.log(`\n👀 Preview at:  http://localhost:8888/picker.html`);
    console.log(`   When happy, click "Use this" — it copies to public/assets/rooms/<id>.jpg`);
    console.log(`   and updates palace-config.js automatically.`);
  }
})();
