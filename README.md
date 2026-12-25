# HW Fix Gallery

A bench reference for phone repair technicians: hardware issues, part
cross-compatibility, board components, and step-by-step fix cards.

Live site: GitHub Pages from this repository (hash-routed static app).

Plain HTML/CSS/JS — no framework, no build step. `index.html` keeps the
early `<head>` prefetch inline, loads `styles.css`, and boots native ES
modules under `js/` (`state.js`, `util.js`, `storage.js`, `data.js`,
`search.js`, `views.js`, `lightbox.js`, `offline.js`, `app.js`).

> Search engines are intentionally blocked: `robots.txt` disallows all
> crawlers and the page carries noindex meta tags. Do not "fix" this.

## Starter data

The JSON under `data/` and the SVG diagrams under `photos/` are **starter
examples**. They exist so search, routes, the photo stage, and the
lightbox work out of the box. They are not a verified repair database.
Replace them with bench notes and real photos before using a card on a
customer phone.

`scripts/build_starter.py` regenerates the starter files. After any data
edit, run:

```
python3 scripts/validate_data.py
node scripts/test_search.js
```

## Data layout

| File | Contents |
| --- | --- |
| `data/index.json` | Brand list (`id`, `name`, model/solution counts), `solutions` map of solution id → brand id, and catalogue totals. Loaded at boot. |
| `data/issues.json` | Hardware issues / symptoms (`id`, `name`, `aliases`, `summary`). |
| `data/compat.json` | Part types and cross-compatibility groups (LCD/LED, batteries, charging boards, ICs) with fitment notes and reverse model lookup. |
| `data/components.json` | Board components: kind, value, package, rail, diode-mode notes, symptoms, models, donor boards. |
| `data/brands/<brand>.json` | One brand's models (name, codes, issue ids, solution ids) and that brand's solution cards. Loaded when the brand, one of its models, or one of its solutions is opened. |
| `data/search.json` | Unified search index: models, codes, issues, compatible parts, components, and solutions. |
| `videos/` | Browser-safe H.264 MP4 reels and poster JPEGs. Not in the service-worker precache. |

Photos live in `photos/`. Starter files are SVG board diagrams. Real
bench or reel photos can be JPEG/WebP/PNG; point `solutions[].photos[].src`
at the file.

## Hash routes

- `#/` — home, unified search, Video Fixes with brand folders, quick browse, recents, favourites
- `#/videos` — all in-gallery repair reels, filterable by phone brand
- `#/b/<brand>` and `#/b/<brand>/<model>` — brand and model
- `#/issue` and `#/issue/<issue-id>` — issue index and solutions
- `#/compat` and `#/compat/<part-type>` — compatibility explorer
- `#/components` and `#/components/<component-id>` — component reference
- `#/solution/<solution-id>` — fix card with photo stage and lightbox

`404.html` turns a clean path such as `/samsung/galaxy-a12` into the
matching hash route.

## Schema notes for new cards

### Model (`data/brands/<brand>.json`)

```json
{
  "id": "galaxy-a12",
  "name": "Galaxy A12",
  "codes": ["SM-A125F"],
  "issues": ["no-backlight"],
  "solutions": ["a12-no-backlight-l3201"]
}
```

### Solution

```json
{
  "id": "a12-no-backlight-l3201",
  "title": "Galaxy A12 no backlight — replace L3201",
  "issue": "no-backlight",
  "verified": true,
  "summary": "Short bench summary.",
  "models": [{ "b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12" }],
  "steps": ["First step", "Second step"],
  "traps": ["What not to do"],
  "components": ["l3201-a12"],
  "donors": [{ "b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "note": "Same coil" }],
  "photos": [{ "src": "photos/a12-l3201.svg", "caption": "L3201", "source": "Bench" }],
  "video": { "src": "videos/redmi-note-9-logo-restart.mp4", "poster": "videos/redmi-note-9-logo-restart.jpg", "duration": "27s" },
  "source": {
    "kind": "reel",
    "label": "TikTok reel",
    "url": "https://www.tiktok.com/@handle/video/…",
    "date": "2026-10-18"
  }
}
```

`verified: true` shows the Verified badge. `verified: false` shows
Community / Reel. `photos` may be empty when `video` is present. The
solution page plays `video.src` in a native `<video>` player. Keep
`index.json` `solutions`, `index.json` `videos`, and `data/search.json`
in sync.

### Compatibility group

```json
{
  "id": "lcd-a12-a13",
  "type": "lcd",
  "name": "Galaxy A12 / A13 6.5\" TFT",
  "part": "6.5 inch TFT LCD",
  "fit": "drop-in",
  "notes": "Confirm the connector key.",
  "models": [
    { "b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12", "codes": ["SM-A125F"] }
  ]
}
```

`fit` is `drop-in`, `adaptation`, or a short note. Per-model `fit`
overrides the group when a sibling needs extra work.

### Component

```json
{
  "id": "l3201-a12",
  "kind": "coil",
  "name": "L3201 backlight boost coil",
  "value": "4.7 µH",
  "package": "2016",
  "rail": "VLED / backlight boost",
  "diode": "0.45–0.52 V to GND on the switch node",
  "symptoms": ["no-backlight"],
  "models": [{ "b": "samsung", "m": "galaxy-a12", "n": "Galaxy A12" }],
  "donors": [{ "b": "samsung", "m": "galaxy-a13", "n": "Galaxy A13", "note": "Same footprint" }],
  "notes": "Open coil, image visible with a torch."
}
```

## Offline

`sw.js` precaches the shell, `styles.css`, every `js/*.js` file, and core
data. Brand JSON is network-first. Photos are cache-first. The explicit
offline save writes to Cache Storage `hwfg-saved`, which version bumps
leave alone.

Storage keys use the `hwfg.*` prefix (recents, favourites, enhance, wake
lock).

## Scripts

- `scripts/validate_data.py` — schemas, cross-references, photo paths
- `scripts/test_search.js` — model, code, issue, LCD compatibility,
  component, and typo-tolerant queries against `js/search.js`
- `scripts/build_starter.py` — rewrite the starter catalogue and diagrams

## License

Site code (HTML/CSS/JS and `scripts/`) is MIT. Starter diagrams are part
of this repository. Replace third-party reel photos only with permission
from the source.
