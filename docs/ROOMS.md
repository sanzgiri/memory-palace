# Room renders — getting palace-quality backgrounds

The placeholder SVGs are dark gradients with a label. They work but they don't *feel* like a place. Real renders make recall dramatically better because your brain has more visual hooks to anchor mnemonics to.

This guide is a recipe: how to generate the 5 rooms, what to ask for, how to keep them consistent, and how to swap them in.

---

## The rules every render must follow

1. **16:9 wide aspect ratio** — the app renders rooms in 16:9 (4:3 on mobile). Anything else gets letterboxed badly.
2. **Wide-angle, ~one-point perspective** — like you've walked in and stopped 6 feet from the back wall. NOT tight close-ups. NOT bird's-eye.
3. **Distinct furniture matching the station list** — see per-room checklists below. The renderer cannot invent your stations; you must prompt for them.
4. **Furniture well spaced** — at least 15% of the image between major objects, so station hotspots don't overlap.
5. **Consistent style across all 5 rooms** — same time of day, same lighting style, same level of realism. The brain treats them as one continuous palace; if one is anime and another is photoreal, immersion breaks.
6. **No people, no text, no clutter** — bare rooms recall better. Empty space *is* the canvas your mnemonics live on.

---

## Master style suffix (paste at the end of every prompt)

> *wide angle one-point perspective, 16:9 cinematic composition, soft warm afternoon light through windows, photoreal, unreal engine 5, no people, no text, no clutter, distinct well-spaced furniture, muted color palette, shallow depth of field*

This suffix is what makes all 5 rooms feel like the same palace. **Use it identically for all five.**

---

## Per-room prompts

Open Midjourney / DALL-E / Sora / Flux. For each room, paste the prompt below + the style suffix above.

### 🏛️ Entrance Hall — `entrance-hall.jpg`
Stations the image must include: front door (center), coat rack (left), umbrella stand (left), console table (right), large mirror (right wall), chandelier (ceiling center), welcome mat (floor center), grandfather clock (between center and left), staircase (between center and right), suit of armor (far left).

> Grand Victorian entrance hall, dark wood paneling, marble checkered floor, double front door at center with stained glass, antique coat rack on left wall, umbrella stand below it, ornate console table on right wall with large gilded mirror above, crystal chandelier hanging from ceiling, persian welcome mat on floor, tall grandfather clock left of center, sweeping curved staircase rising right of center, polished suit of armor in far left corner

### 📚 Library — `library.jpg`
Stations: reading chair (left), globe (far left low), fireplace (center), mantel clock (center high), bookshelf left wall, bookshelf right wall, writing desk (right), quill & inkwell (on the desk), telescope (left), persian rug (floor center).

> Cozy Victorian library, floor-to-ceiling mahogany bookshelves on left and right walls, large stone fireplace at the back center with mantel clock above, leather wingback reading chair on left with antique globe beside it, wooden writing desk on right with quill and inkwell, brass telescope on tripod left of center, deep red persian rug on floor, warm fireplace glow

### 🍳 Kitchen — `kitchen.jpg`
Stations: refrigerator (far left), stove (left of center), oven (below stove), sink (center), dishwasher (below sink), cutting board (right of center), spice rack (right wall high), toaster (right), coffee machine (far right), kitchen island (floor center).

> Modern farmhouse kitchen, stainless steel refrigerator on far left wall, gas stove with oven below to the right of it, central farmhouse sink in white porcelain with dishwasher below, butcher block cutting board on counter right of sink, wooden spice rack mounted on right wall, chrome toaster and copper coffee machine on right counter, large wooden kitchen island in center foreground, hanging copper pots above

### 🌳 Garden — `garden.jpg`
Stations: garden gate (back center), stone path (center vertical), rose bush (left), birdbath (right), oak tree (far left), wooden bench (center), sundial (left foreground), vegetable patch (right foreground), garden shed (far right back), pond (front center).

> English country garden in summer, wrought iron garden gate at back center under arch of climbing roses, stone path leading from gate to foreground, blooming rose bush on left, stone birdbath on right, mature oak tree in far left background, weathered wooden bench in center, brass sundial on stone pedestal in left foreground, raised vegetable patch with leafy greens in right foreground, small wooden garden shed at far right back, lily pond in front foreground

### 🛏️ Bedroom — `bedroom.jpg`
Stations: bed (center), headboard (center high), nightstand left, nightstand right, bedside lamp (left), wardrobe (far left), dressing table (far right), window (right wall), rocking chair (left foreground), rug (floor center).

> Quiet Victorian bedroom, four-poster bed at center with carved wooden headboard against back wall, matching nightstands on either side, brass bedside lamp on left nightstand, tall wardrobe on far left wall, ornate dressing table with oval mirror on far right wall, large arched window on right wall with sheer curtains, wooden rocking chair in left foreground, large oriental rug on hardwood floor

---

## Workflow

1. **Generate.** Run all 5 prompts in *one session*, with the *same style suffix*, on the *same model and version*. This is the single most important consistency tip.
2. **Pick.** Generate 4 variations per room. Pick the one where:
   - The named furniture is actually visible and identifiable
   - Furniture is spread out (not clumped)
   - Style matches the other rooms
3. **Crop to 16:9.** Most generators give you 16:9 natively; if not, crop in Preview/Photoshop. Target: **1920×1080** or larger.
4. **Compress.** Use [Squoosh](https://squoosh.app) or `cwebp` to get each under ~250KB without visible loss.
5. **Save as `.jpg`** (smaller than PNG for photos):
   ```
   public/assets/rooms/entrance-hall.jpg
   public/assets/rooms/library.jpg
   public/assets/rooms/kitchen.jpg
   public/assets/rooms/garden.jpg
   public/assets/rooms/bedroom.jpg
   ```
6. **Update the config.** In `public/palace-config.js`, change each room's `background` from `.svg` to `.jpg`:
   ```js
   background: '/assets/rooms/entrance-hall.jpg',
   ```
7. **Re-align the stations** using the coord-picker (next section).

---

## Re-aligning station hotspots with the coord-picker

Your new render won't have the grandfather clock at exactly (35%, 45%) like the placeholder. The app has a built-in **coord-picker**:

1. Reload the app
2. Walk to the room you just swapped
3. Hold **Alt** (or **⌥** on Mac) and *click* on the new spot for a station
4. A small toast in the corner shows you the new `x, y` percentages
5. Update those numbers in `public/palace-config.js` for that station
6. Save → hot reload → repeat for each station in that room

> ⚠️ **Important:** moving a station's *coordinates* on a new background is fine — you're just re-pointing at the same conceptual locus. **Do NOT rename stations or change their order.** That breaks the unchanging-palace contract and ghosts every memory you've placed.

If you want, after you've generated your 5 renders, paste them in here and I can produce the coordinate updates for you in one pass.

---

## Tools comparison

| Tool | Best for | Cost |
|---|---|---|
| **Midjourney v6+** | Best photoreal interiors, consistent style across runs | $10/mo |
| **DALL-E 3** (via ChatGPT) | Easy to iterate, good at following furniture lists, sometimes cartoonish | Included in ChatGPT Plus |
| **Flux 1.1 Pro** (via Replicate/fal.ai) | Photoreal, cheap per image | ~$0.04/image |
| **Sora (image mode)** | Cinematic lighting, harder to control composition | ChatGPT Pro |
| **Leonardo.ai** | Free tier, good interior models | Free + paid |

For a one-time job like this, **Midjourney** gives the most cohesive set. Flux is the cheapest path if you want to iterate a lot.

---

## Future upgrade: 360° rooms

Once 2D works for you, the next leap is **equirectangular 360° panoramas** with a pan/zoom controller (panolens.js / three.js). Same workflow — just append `, 360 equirectangular panorama, 2:1 aspect ratio` to the prompts. This is where the experience starts feeling like memoryOS proper. Out of scope for v1 — but it's a one-component swap when you're ready.
