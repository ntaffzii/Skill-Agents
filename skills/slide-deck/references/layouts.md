# Layouts

16 layouts. `*` = required. Text budgets are rough maximums in **Thai characters** (English fits about 25% more). The build measures the real font and tells you the exact number to cut to, so treat these as a writing target, not a rule to compute.

Every slide also accepts `notes`, `icon`, `sticker`, `title_en` (bilingual). See `deck-schema.md`.

## cover

Opening slide. Title as the promise of the talk.

| Field | Budget |
|---|---|
| `title`* | ~25 (2 lines); `academic` (`stripes`) ~22–25 (1 line) |
| `subtitle` | ~45 (2 lines) |
| `bubble` | a short tag line, ~25 ("รายงานประจำไตรมาส 4", "Final project demo") |
| `sfx` | 1–8 chars shown big in the side panel/band ("ว้าว!", "v1.0", "ลดลง 42%"); not shown in `academic` |
| `stamp` | `paper-manga` only, ~6 ("ผ่าน!") |
| `icon` / `sticker` | picture in the panel/band; `academic` shows `icon` above the title |

People, author and date come from deck `meta`. In `academic` (`stripes`) the subtitle sits in a blue pill and each `meta.people` entry gets its own column (role over name).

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

In `academic` (`stripes`) the title runs across the top in one line (~22–25 Thai chars), like every other slide.

```json
{ "layout": "focus", "icon": "warning", "title": "ปัญหาของระบบเดิม", "numbered": true,
  "points": ["ต้องคีย์รายชื่อเองทุกกิจกรรม", "ใบเซ็นชื่ออ่านยากและปลอมง่าย"] }
```

## agenda

What the talk covers, as blue pills (the "ขอบเขตการนำเสนอ" slide). One column up to 6 items, then two.

| Field | Budget |
|---|---|
| `title`* | ~30 |
| `subtitle` | ~45 |
| `items`* | 2–12 short labels, ~25 each (one line) |
| `numbered` | `true` → "1. 2. 3." |

```json
{ "layout": "agenda", "title": "ขอบเขตการนำเสนอ", "items": ["ที่มาและความสำคัญ", "วัตถุประสงค์", "ขอบเขตโครงงาน", "DEMO"] }
```

## list

A list that has to be complete: project scope, every objective, requirements. Numbered by default; two columns over 6 items. This is the one place where more than 5 points is fine — still one line each where you can.

| Field | Budget |
|---|---|
| `title`* | ~30 |
| `subtitle` | ~45 |
| `items`* | 3–12; ~60 each (up to 6 items) / ~40 (7–12 items), max 2 lines |
| `numbered` | `false` → bullets |
| `icon` | small picture under the list; only with up to 6 items |

```json
{ "layout": "list", "title": "วัตถุประสงค์", "icon": "target",
  "items": ["ส่งออก**ข้อมูลชั่วโมงกิจกรรม**ตามรูปแบบมหาวิทยาลัย", "ลดความผิดพลาดในการบันทึก", "ลดขั้นตอนตรวจหลักฐาน"] }
```

## plan

Work plan as a Gantt table: periods across the top, one shaded span per row.

| Field | Budget |
|---|---|
| `title`*, `subtitle` | as `icon-cards` |
| `periods`* | 3–12 short labels, unique ("ก.ค.", "ส.ค." · "W1" · "Q1") |
| `rows`* | 1–8 × `{ label*, from*, to* }`; `from`/`to` are period labels; label ~25 (2 lines) |
| `note` | ~70 |

```json
{ "layout": "plan", "title": "ภาพรวมแผนการพัฒนา", "periods": ["ก.ค.", "ส.ค.", "ก.ย.", "ต.ค."],
  "rows": [ { "label": "ฟังก์ชันหลัก", "from": "ก.ค.", "to": "ส.ค." }, { "label": "ทดสอบ", "from": "ต.ค.", "to": "ต.ค." } ] }
```

## icon-cards

2–6 parts, each with an icon: problems, features, safeguards, user roles. 2–3 cards = one row; 4 = 2×2; 5 = 3+2; 6 = 3+3. In `academic` (`stripes`) there are no card boxes, and cards without `body` (for example 6 user roles) sit in one row with the icon above the name; with `numbered` the heading comes first and the icon under it, as in "ปัญหา 1, 2, 3…".

| Field | Budget |
|---|---|
| `title`* | ~30 (1 line) |
| `subtitle` | ~45, one line under the title (e.g. "งานที่ทำเสร็จแล้ว (Phase 1)") |
| `numbered` | `true` → "1. 2. 3." before each heading |
| `cards`* | 2–6 × `{ icon*, heading*, body }` |
| `heading` | ~15; ~12 with 5–6 cards in one row |
| `body` | ~45 (4–6 cards) / ~60 (2–3 cards) |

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
| `items` | 1–6 per group. Each item is one of: `"Docker"` (logo matched by name; the build warns if no logo matches) · `{ "name": "Typhoon" }` (no logo → name chip) · `{ "name": "X", "logo": "<slug>" }` · `{ "name": "X", "image": "logos/x.png" }` · `{ "text": "Hybrid RAG + SQL" }` (a short note, ~20) |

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

One big number, or 2–6 bars. Use only for user-approved **comparisons, impact metrics, or system/AI benchmarks** (never internal dev counts like tests, pages, or DB tables). Always pair with `note` stating the source or test condition.

| Field | Budget |
|---|---|
| `title`* | ~30 — say what the number means |
| `stat` | `{ value*, label*, context }`: value ~6 chars ("2 เท่า", "42%"), label ~30, context ~120 |
| `bars` | instead of `stat`: 2–6 × `{ label*, value* }` (numbers ≥ 0); label ~15 |
| `icon` / `sticker` | small picture beside the single number (not shown with `bars`) |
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

In `academic` (`stripes`) a divider sits centred in the white frame (like "DEMO MOCKUP"); `sfx` is not shown.

## closing

| Field | Budget |
|---|---|
| `title`* | ~30 ("สรุป", "ขั้นต่อไป"); without `steps` it is the big centred line ("ขอบคุณครับ", "THANK YOU") |
| `steps` | 1–3 items, each ~55. Leave out for a thank-you slide: `title` big in the middle, `qa` and `contact` as smaller lines under it |
| `qa` | big text in the side card, ~12; default "ถาม-ตอบ" / "Q&A" ("ขอบคุณครับ" works too) |
| `contact` | ~60, a smaller line under `qa`: contact details, or "ถาม-ตอบ" when `qa` says thanks |
| `icon` / `sticker` | small picture by the card |
