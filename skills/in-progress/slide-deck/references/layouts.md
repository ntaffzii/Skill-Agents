# Layouts

13 layouts. `*` = required. Text budgets are rough maximums in **Thai characters** (English fits about 25% more). The build measures the real font and tells you the exact number to cut to, so treat these as a writing target, not a rule to compute.

Every slide also accepts `notes`, `icon`, `sticker`, `title_en` (bilingual). See `deck-schema.md`.

## cover

Opening slide. Title as the promise of the talk.

| Field | Budget |
|---|---|
| `title`* | ~25 (2 lines); `academic` ~40 |
| `subtitle` | ~45 (2 lines) |
| `bubble` | a short tag line, ~25 ("รายงานประจำไตรมาส 4", "Final project demo") |
| `sfx` | 1–8 chars shown big in the side panel/band ("ว้าว!", "v1.0", "ลดลง 42%"); not shown in `academic` |
| `stamp` | `paper-manga` only, ~6 ("ผ่าน!") |
| `icon` / `sticker` | picture in the panel/band; `academic` shows `icon` above the title |

Author and date come from deck `meta`.

```json
{ "layout": "cover", "title": "นำเสนอความก้าวหน้าครั้งที่ 1", "subtitle": "ระบบผู้ช่วยกิจกรรมนักศึกษา", "notes": "..." }
```

## focus

One big picture that means the topic, with a title and 2–5 short points. The workhorse for "problem", "objectives", "idea", "scope".

| Field | Budget |
|---|---|
| `title`* | ~35 (2 lines) |
| `icon`* or `image`* | icon name, or a PNG/JPG path |
| `points`* | 2–5 items, each ~30 for one line (max ~45) |
| `numbered` | `true` → "1. 2. 3." instead of bullets |

```json
{ "layout": "focus", "icon": "warning", "title": "ปัญหาของระบบเดิม", "numbered": true,
  "points": ["ต้องคีย์รายชื่อเองทุกกิจกรรม", "ใบเซ็นชื่ออ่านยากและปลอมง่าย"] }
```

## icon-cards

2–4 parts side by side, each with an icon. 2–3 cards = one row; 4 cards = 2×2 grid.

| Field | Budget |
|---|---|
| `title`* | ~30 (1 line) |
| `subtitle` | ~45, one line under the title (e.g. "งานที่ทำเสร็จแล้ว (Phase 1)") |
| `cards`* | 2–4 × `{ icon*, heading*, body }` |
| `heading` | ~15 |
| `body` | ~45 (4 cards) / ~60 (2–3 cards) |

```json
{ "layout": "icon-cards", "title": "ความปลอดภัยระบบเช็คอิน 4 ชั้น", "cards": [
  { "icon": "pin", "heading": "GPS Geofencing", "body": "ต้องอยู่ในรัศมีที่กำหนด" },
  { "icon": "camera", "heading": "ถ่ายภาพสด", "body": "เลือกรูปเก่าจากคลังไม่ได้" } ] }
```

## tech-stack

Technologies grouped in 2–5 columns.

| Field | Budget |
|---|---|
| `title`*, `subtitle` | as `icon-cards` |
| `groups`* | 2–5 × `{ name*, items* }`; `name` ~12 |
| `items` | 1–6 per group. Each item is one of: `"Docker"` (logo matched by name) · `{ "name": "Typhoon" }` (no logo → name chip) · `{ "name": "X", "logo": "<slug>" }` · `{ "name": "X", "image": "logos/x.png" }` · `{ "text": "Hybrid RAG + SQL" }` (a short note, ~20) |

Logo captions are the item names, so keep names short ("Tailwind CSS", not "Tailwind CSS v4 utility classes"). With 5 groups, keep names under ~10 characters.

```json
{ "layout": "tech-stack", "title": "เทคโนโลยีที่ใช้พัฒนา", "groups": [
  { "name": "Frontend", "items": ["Next.js", "TypeScript", "Tailwind CSS"] },
  { "name": "Backend", "items": ["Python", "FastAPI", { "text": "Hybrid RAG + SQL" }] } ] }
```

## showcase

Real screenshots or scanned documents with a heading and a caption; 1–2 columns.

| Field | Budget |
|---|---|
| `title`*, `subtitle` | as `icon-cards` |
| `items`* | 1–2 × `{ heading*, caption, images* }` |
| `heading` | ~30 (2 lines) |
| `caption` | ~60 (2 lines) |
| `images` | 1–3 paths per item, relative to the deck.json folder |

```json
{ "layout": "showcase", "title": "หลักฐานจิตอาสา", "items": [
  { "heading": "1. สมุดบันทึก", "caption": "แนบรูปหลักฐาน บันทึกร่างอัตโนมัติ", "images": ["images/log.png"] } ] }
```

## panels3

Three comic panels: a 3-beat story or 3 pain points. The third panel is wider (the punchline).

| Field | Budget |
|---|---|
| `title`* | ~30 |
| `panels`* | exactly 3 × `{ caption*, bubble, sfx, icon / sticker }` |
| `caption` | ~40 (3 lines) |
| `bubble` | ~35, what someone says |
| `sfx` | 1–6 chars ("งง!", "01") |

## cards3

Exactly three text cards (no icons). Use `icon-cards` when a picture helps.

| Field | Budget |
|---|---|
| `title`* | ~30 |
| `cards`* | exactly 3 × `{ heading*, body* }`; heading ~25, body ~70 |
| `note` | ~60, one line under the cards |

## before-after

Old way vs new way, with a proof panel.

| Field | Budget |
|---|---|
| `title`* | ~30 — state the result ("ใช้กระดาษลดลง 42% ภายใน 6 เดือน") |
| `before`*, `after`* | `{ heading, points* }`; 1–3 points, each ~60; default headings "แบบเดิม / แบบใหม่" |
| `sfx` | the big result ("-42%", "3x") |
| `proof` | ~40, where the number comes from |
| `icon` / `sticker` | small picture on the proof panel |

## stat

One big number, or 2–6 bars.

| Field | Budget |
|---|---|
| `title`* | ~30 — say what the number means |
| `stat` | `{ value*, label*, context }`: value ~6 chars ("2 เท่า", "42%"), label ~30, context ~120 |
| `bars` | instead of `stat`: 2–6 × `{ label*, value* }` (numbers ≥ 0); label ~15 |
| `unit` | appended to bar values ("%", " ชม.") |
| `note` | ~70, the data source |

## table

| Field | Budget |
|---|---|
| `title`* | ~30 |
| `columns`* | 2–4 headers |
| `rows`* | 1–6 rows, each with exactly one cell per column; cells ~35 (4 columns) to ~60 (2 columns) |
| `note` | ~70, the data source |

Keep tables for data people will compare; move anything longer to notes.

## timeline

| Field | Budget |
|---|---|
| `title`* | ~30 |
| `steps`* | 3–6 × `{ label*, text* }`; label ~12 ("สัปดาห์ 1–2", "Phase 3"), text ~50 (4 steps) to ~35 (6 steps) |

## section

A divider between parts, or a quote.

| Field | Budget |
|---|---|
| `title`* | ~30 (2 lines, big) — divider form |
| `kicker` | ~20 above the title ("บทที่ 2") |
| `subtitle` | ~60 |
| `quote` | instead of `title`: `{ text*, by }`; text ~100, by ~40 |
| `sfx`, `icon` / `sticker` | picture on the right |

## closing

| Field | Budget |
|---|---|
| `title`* | ~30 ("สรุป", "ขั้นต่อไป") |
| `steps`* | 1–3 items, each ~55 |
| `qa` | big text in the side card; default "ถาม-ตอบ" / "Q&A" |
| `contact` | ~60 under `qa` |
| `icon` / `sticker` | small picture by the card |
