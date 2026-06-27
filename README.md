# Memory Palace 🏛️

An **unchanging memory palace** for training the method of loci — inspired by memoryOS, grounded in 2,500 years of memory science.

The premise: your palace **never changes**. Rooms, stations, and the route between them are fixed in code, not in your data. You place vivid mnemonic images at fixed loci, walk them in a spaced‑repetition loop, and over time train yourself to be a memory expert.

## Why "unchanging"?

Memory champions don't redecorate. Reusing a palace by moving furniture causes **ghosting** — old imagery bleeds into new associations and recall collapses. Strategies experts use instead:

- **Immutable geometry** — rooms, stations, traversal order are constants.
- **Compounding** — at each station, layer 3–5 interacting objects into one weird scene rather than adding new stations.
- **Fallowing** — when a palace fills, let it sit unused so images fade.
- **Multiple palaces** — build new ones; never edit old ones.

This app encodes those rules. `public/palace-config.js` is the source of truth for palace geometry. **Editing it is forbidden once users have memories in it.** Add new palaces instead.

## Stack

Matches your `case-practice-hub` / `mfm-app` pattern — no build step, no React.

- Vanilla HTML + ES modules + CSS
- Netlify hosting
- Netlify Functions (Node 18, ESM)
- Netlify Blobs for per-user persistence
- OpenAI (optional) for AI mnemonic suggestions
- PWA-friendly (works offline via `localStorage`); ready to wrap with Capacitor for iOS

## Run locally

```bash
cd ~/memory-palace
npm install
npm run dev          # starts netlify dev on http://localhost:8888
```

To enable AI mnemonic suggestions, set `OPENAI_API_KEY` in your shell or `.env`:

```bash
echo "OPENAI_API_KEY=sk-..." > .env
```

The app still works without a key — it falls back to a deterministic template.

## Deploy

```bash
# One-time
netlify init                # link to a new Netlify site
netlify env:set OPENAI_API_KEY sk-...   # optional

# Push to GitHub → Netlify auto-deploys
git init && git add -A && git commit -m "init"
gh repo create memory-palace --public --source=. --remote=origin --push
```

The first deploy may also need `NETLIFY_BLOBS_TOKEN` for the functions to access Blobs from non-Netlify-built environments. On Netlify-built deploys, no token is required.

## File layout

```
memory-palace/
├── netlify.toml                       # Netlify config (publish=public, functions=netlify/functions)
├── package.json
├── public/
│   ├── index.html                     # App shell
│   ├── styles.css
│   ├── app.js                         # Main client (ES module)
│   ├── palace-config.js               # ⚠️ IMMUTABLE palace geometry
│   ├── srs.js                         # Spaced repetition (SM-2 variant)
│   └── assets/rooms/*.svg             # Room backgrounds (replace with Midjourney/DALL-E renders)
└── netlify/functions/
    ├── save-progress.js               # POST { userId, progressData } → Netlify Blobs
    ├── load-progress.js               # GET ?userId=... → progressData
    └── generate-mnemonic.js           # POST { content, stationName, roomName } → { mnemonic }
```

## Features (MVP)

- ✅ **Fixed palace**: 1 palace × 5 rooms × 10 stations = 50 loci, immutable in code.
- ✅ **Click-to-place** memories on any station; AI suggests vivid mnemonics.
- ✅ **Explore mode**: walk rooms with arrow keys / room tabs; due stations glow.
- ✅ **Review mode**: SM-2 spaced repetition, palace-themed UI (spotlight on the station you're at).
- ✅ **Stats**: filled loci, due today, streak, per-item history.
- ✅ **CSV export** of all memories.
- ✅ **Lessons modal** teaching loci, ghosting, compounding, fallowing, SRS.
- ✅ **Local-first + cloud sync**: `localStorage` for instant load, Netlify Blobs for cross-device sync.
- ✅ **Mobile-friendly** responsive layout.

## Upgrading the visuals

The SVG room backgrounds are placeholders. To upgrade:

1. Generate one image per room with Midjourney / DALL-E. Suggested prompt template:
   > _"{room} interior, wide angle, cinematic lighting, distinct furniture spaced far apart, photoreal, 16:9, 8k"_
2. Save as `public/assets/rooms/<room-id>.jpg` (filenames must match `palace-config.js` — or update the `background` field).
3. Open the app, click each station, drag it to fit the new image. (Future enhancement: an admin coord-picker overlay.)

## Roadmap

- [ ] Per-station coord-picker (alt-click to log new x/y to console)
- [ ] Multiple palaces (Languages, Numbers, Faces)
- [ ] Compounding UI — multiple items per station with a scene composer
- [ ] Fallow timer on a palace
- [ ] Daily reminder push (PWA notifications)
- [ ] iOS app: `npx cap init && npx cap add ios && npx cap copy` — wraps the same web app
- [ ] Native iOS variant (SwiftUI + same backend) if PWA wrapping isn't enough

## License

MIT — yours to extend and ship.
