// NETLIFY FUNCTION: list & promote rendered room images
// GET  /.netlify/functions/rooms-admin?action=list   → { rooms: [{id, current, staging:[...] }] }
// POST /.netlify/functions/rooms-admin?action=use    → { roomId, filename }  promote staging file → canonical
//
// Only runs in dev or when explicitly enabled (ADMIN=1).

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOMS = ['entrance-hall', 'library', 'kitchen', 'garden', 'bedroom'];

export const handler = async (event) => {
  // Cheap guard: refuse in production unless ADMIN=1
  const isLocal = process.env.NETLIFY_DEV === 'true' || process.env.CONTEXT === 'dev';
  if (!isLocal && process.env.ADMIN !== '1') {
    return resp(403, { error: 'Admin disabled in this environment' });
  }

  // Figure out rooms folder (works in `netlify dev` from project root)
  const root = process.cwd();
  const roomsDir = path.join(root, 'public/assets/rooms');
  const stagingDir = path.join(roomsDir, '_staging');

  const action = event.queryStringParameters?.action || 'list';

  try {
    if (action === 'list' && event.httpMethod === 'GET') {
      const out = [];
      for (const id of ROOMS) {
        const current = await pickFirstExisting(roomsDir, [`${id}.jpg`, `${id}.png`, `${id}.webp`, `${id}.svg`]);
        const staging = await listStaging(stagingDir, id);
        out.push({ id, current, staging });
      }
      return resp(200, { rooms: out });
    }

    if (action === 'use' && event.httpMethod === 'POST') {
      const { roomId, filename } = JSON.parse(event.body || '{}');
      if (!ROOMS.includes(roomId)) return resp(400, { error: 'invalid roomId' });
      if (!filename || filename.includes('/') || filename.includes('..')) {
        return resp(400, { error: 'invalid filename' });
      }
      const src = path.join(stagingDir, filename);
      const ext = path.extname(filename).toLowerCase() || '.jpg';
      const dest = path.join(roomsDir, `${roomId}${ext}`);

      // Delete previous canonical variants
      for (const e of ['.jpg', '.png', '.webp']) {
        try { await fs.unlink(path.join(roomsDir, `${roomId}${e}`)); } catch {}
      }
      await fs.copyFile(src, dest);

      // Update palace-config.js so the app uses the new file
      const cfgPath = path.join(root, 'public/palace-config.js');
      let cfg = await fs.readFile(cfgPath, 'utf8');
      const newBg = `/assets/rooms/${roomId}${ext}`;
      const re = new RegExp(`(id:\\s*'${roomId}'[\\s\\S]*?background:\\s*')[^']+(')`);
      if (re.test(cfg)) {
        cfg = cfg.replace(re, `$1${newBg}$2`);
        await fs.writeFile(cfgPath, cfg);
      }

      return resp(200, { ok: true, promoted: dest.replace(root + '/', ''), background: newBg });
    }

    return resp(400, { error: 'unknown action' });
  } catch (err) {
    console.error('rooms-admin error:', err);
    return resp(500, { error: err.message });
  }
};

async function pickFirstExisting(dir, names) {
  for (const n of names) {
    try { await fs.access(path.join(dir, n)); return n; } catch {}
  }
  return null;
}

async function listStaging(dir, id) {
  try {
    const all = await fs.readdir(dir);
    return all.filter((n) => n.startsWith(`${id}.`) || n.startsWith(`${id}-`)).sort();
  } catch {
    return [];
  }
}

function resp(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
    body: JSON.stringify(body),
  };
}
