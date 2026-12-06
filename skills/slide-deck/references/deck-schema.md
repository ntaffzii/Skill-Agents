# deck.json schema

One JSON object. `build.js` validates every field and reports problems as `path: what is wrong (how to fix)`, for example `slides[3].cards[1].icon: unknown "secure" (did you mean: shield?)`.

## Deck fields

| Field | Required | Values | Notes |
|---|---|---|---|
| `slides` | yes | list of 1–40 slide objects | see `layouts.md` |
| `title` | no | text | file title; defaults to the first slide's title |
| `lang` | no | `"th"` (default), `"en"`, `"bilingual"` | picks fonts and default labels |
| `style` | no | `"paper-manga"` (default), `"formal"`, `"project"`, `"academic"` | the whole look |
| `theme` | no | `paper-manga`: `"warm-paper"` (default), `"legal-pad"`, `"manga-ink"` · `academic`: `"stripes"` (default), `"circles"` | `formal` and `project` have one theme |
| `colors` | no | `{ "primary": "#1B3A6B", "accent": "#F2B705" }` | hex only; see Colors |
| `meta` | no | `{ "people": [{ "role", "name" }], "author": "...", "date": "..." }` | shown on the cover; `people` (1–3) becomes one column per person on the `academic` cover ("จัดทำโดย" / "อาจารย์ที่ปรึกษา"), one line elsewhere |

```json
{
  "title": "นำเสนอความก้าวหน้าครั้งที่ 1",
  "lang": "th",
  "style": "academic",
  "colors": { "primary": "#7A0019" },
  "meta": {
    "people": [{ "role": "จัดทำโดย", "name": "ชื่อผู้นำเสนอ" }, { "role": "อาจารย์ที่ปรึกษา", "name": "ชื่ออาจารย์" }],
    "date": "ธันวาคม 2569"
  },
  "slides": [ { "layout": "cover", "title": "..." } ]
}
```

## Fields every slide accepts

| Field | Use |
|---|---|
| `layout` | required; one of the 16 names in `layouts.md` |
| `notes` | speaker notes: what to say. Write them for every slide (2–4 sentences; one on `cover` and `closing`) |
| `icon` | meaning icon name (`--list icons`). On `cover`, `panels3` panels, `before-after`, `closing`, `stat` (single number) and `section` it fills the picture slot; required on `focus` (unless `image`) and on each `icon-cards` card |
| `sticker` | mood sticker (`--list stickers`): faces, burst, arrows… Shown only in styles with stickers (`paper-manga`, `project`). `icon` wins if both are set |
| `title_en`, `subtitle_en` | `bilingual` decks: the English line under the Thai title/subtitle. Ignored in `th`/`en` decks |

## Styles at a glance

| | paper-manga | formal | project | academic |
|---|---|---|---|---|
| Background | paper texture | white | light grey | white + blue diagonal stripes (`stripes`) or corner circles (`circles`) |
| Titles | highlighter marker | thin underline | short accent bar | bold navy, centred (`stripes`) or left (`circles`) |
| Icons | line art on a colored disc | color | color | color |
| Stickers, bubbles, bursts | yes | no | stickers only | no |
| Cover | text + manga panel | text + color band | text + color band | centred; `stripes` adds a white frame, a pill subtitle and a column per person |
| Icon cards | cards | cards | cards | no card boxes in `stripes` |

## Colors

- `primary`: titles, bands, stamps (and the corner stripes or circles and the pills in `academic`).
- `accent`: highlights, the last timeline node, bars in `stat`, `**emphasis**` (`academic` stripes uses red for emphasis until you set `accent`).
- The highlight fill is a light tint made from one of them, so it always stays readable.
- `paper-manga` keeps its paper and ink; only the accents change (`manga-ink` stays black and white except the highlight).
- A color too light for titles (below 4.5:1 contrast on the background) is replaced by the ink color and the build prints a warning.
- Words like "navy and gold" are not accepted: turn them into hex yourself (`#1B3A6B`, `#F2B705`).

## Emphasis

Wrap a word or short phrase in `**...**` to make it bold in the emphasis color: `"เช็คอินด้วย **พิกัดตำแหน่ง** และภาพสด"`. Works in points, card text, list items and table cells; in bubbles and stickers the marks are dropped. Use it for one or two key words per slide, not whole sentences.

## Icons, logos, stickers

```
node <skill>/scripts/build.js --list icons      # name  Thai keywords | English keywords
node <skill>/scripts/build.js --list logos      # slug  Title
node <skill>/scripts/build.js --list stickers
```

- 84 icons, one name works in every style. 13 have no fitting color emoji and are always line art on a disc: database, code, network, spreadsheet, list, upload, download, qrcode, fingerprint, privacy, cloud, chat, message.
- 71 logos. In `tech-stack` write the name as people say it ("Next.js", "Tailwind CSS", "PostgreSQL"); it is matched to a logo automatically. A name with no logo is shown as a name chip. Force a specific logo with `{ "name": "...", "logo": "<slug>" }`.

## Images (the user's own pictures)

- Used by `focus.image`, `showcase.items[].images[]` and `tech-stack` items `{ "name", "image" }`.
- Path relative to the folder that holds `deck.json`, e.g. `"images/screen.png"`.
- PNG or JPG, at most 5 MB each (resize big photos to about 1920 px wide).
- Fitted without stretching; screenshots of light UIs read best.

## Errors and fixes

| Message starts with | Fix |
|---|---|
| `...: required text is missing` / `required list is missing` | add the field |
| `...: needs 2-5 items (found 7)` | cut or split the slide |
| `...: unknown "x" (did you mean: ...)` | use one of the suggested names, or `--list` |
| `...: file not found` | fix the path; it is relative to the deck.json folder |
| `...: too long (est. 3 lines, max 2). Shorten to about N characters` | rewrite shorter; keep the meaning |
| `...: text does not fit its box` | cut words or split the slide |
| `Warnings` (contrast) | pick a darker `primary`, or accept the ink fallback |

Exit codes: `0` built · `1` fix deck.json · `2` setup (run the printed command).
