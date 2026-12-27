# Copy rules

The slide is what the audience glances at; the speaker explains. Keep the slide short and put the explanation in `notes`.

## The whole deck

- **One idea per slide.** If a slide needs "and also", split it.
- **Titles state the takeaway**, not the topic. Reading only the titles in order should tell the whole story.

  | Topic title (avoid) | Takeaway title (use) |
  |---|---|
  | ผลการดำเนินงาน | ใช้กระดาษลดลง 42% ภายใน 6 เดือน |
  | Pilot results | Pilot users planned 3x faster |
  | เทคโนโลยี | ใช้ของที่ทีมถนัด รันได้บนเครื่องเดียว |

  Section titles, `cover`, `closing` and plain labels like "วัตถุประสงค์หลัก" in a progress report are fine as they are.
- **Story order** for a topic-only request: situation → problem → what we did / propose → evidence → next step.
- **Numbers carry units and a source** ("42% เทียบไตรมาสเดียวกันปีก่อน"). Never invent a number; if the user wants an illustration, say it is made up in `note` or `notes`.
- **Which numbers belong on slides:** Ask the user before featuring numbers from a project or repo. By default, **do not put internal engineering inventory counts** (test counts, web pages, DB tables, FR/UC counts, commits, LOC) on slides unless the user asks for an engineering audit slide. When numbers are requested or clearly valuable, prefer three high-signal types:
  1. **Comparison / Impact:** Before vs After, Option A vs B, or cost savings (e.g., OCR `83.33% < 85%`, cost comparison).
  2. **Formula / Rule Credibility:** Official thresholds, scoring formulas, or cited regulations with their source (e.g., calculation tiers + citation).
  3. **System / AI Benchmark:** Measured accuracy, latency, or evaluation score **together with dataset size and test condition** (e.g., `96.3%` across 27 real questions, GPU `6.70s`).
- If no user-approved benchmark or comparison exists, use qualitative visuals (`focus`, `showcase`, `icon-cards`) instead of forcing a `stat` slide.

## On the slide

- At most 5 points; aim for one line each. Exception: a `list` slide for scope or objectives that must be complete (up to 12).
- Fragments, not paragraphs: start with the noun or verb that matters. "เช็คอินด้วย GPS + ภาพสด", not "ระบบของเราสามารถทำการเช็คอินโดยใช้ GPS และภาพถ่ายได้".
- Parallel points: every point in a list has the same shape (all start with a verb, or all are nouns).
- No emoji in text; the icon does that job.
- Emphasis (`**คำ**`) on one or two key words per slide at most; if everything is emphasised, nothing is.
- No exclamation marks except in `sfx` and `bubble` on `paper-manga`.

## Thai

- Write numbers as Arabic digits (2569, 42%), dates as "6 ธ.ค. 2569" (or "ธันวาคม 2569" on the cover) and years as พ.ศ. in Thai decks.
- Keep English technical terms in English (API, GPS, Docker) rather than transliterating; the build adds the space between Thai and Latin text, so do not add or remove spaces around them yourself.
- `ๆ` takes a space before and after ("เปล่า ๆ แล้ว").
- No polite particles (ครับ/ค่ะ) on slides; they belong in the spoken notes, except a closing "ขอบคุณครับ/ค่ะ".
- Plain words over office jargon. Avoid these unless they carry real meaning:

  | Avoid | Say instead |
  |---|---|
  | ในยุคปัจจุบันที่เทคโนโลยีเปลี่ยนแปลงอย่างรวดเร็ว | (cut it; start with the point) |
  | ยกระดับ / ขับเคลื่อน / ครบวงจร / ไร้รอยต่อ | say what actually changes: "ลดเวลาอนุมัติจาก 5 วันเหลือ 1 วัน" |
  | ได้อย่างมีประสิทธิภาพ | the measurable result |
  | ถือเป็น… ที่สำคัญอย่างยิ่ง | state the fact |
  | ไม่ว่าจะเป็น A, B หรือ C | "A, B และ C" |
  | การดำเนินการ / ทำการ + verb | the verb alone ("ตรวจ", not "ทำการตรวจสอบ") |

- Read every line once as if aloud. If you would not say it, rewrite it.

## English

- Plain verbs. Avoid "leverage", "unlock", "seamless", "robust", "game-changer", "delve", "in today's fast-paced world", "it's important to note".
- Sentence case for titles ("Pilot users planned 3x faster").
- Cut filler: "in order to" → "to", "a number of" → "several" or the number.

## Bilingual decks

- Thai is the main line; `title_en` / `subtitle_en` are short natural English, not word-for-word translations.
- Keep body text in one language (usually Thai) to avoid doubling the words on screen; put the other language in notes if needed.

## Speaker notes (`notes`)

Write notes for every slide, 2–4 sentences (one is enough on `cover` and `closing`), in the language the speaker will talk in. Notes may explain *why* a point matters, but the facts in them follow the same rule as the slides: from the user or the source, never invented.

1. the point of the slide in one sentence;
2. the example, story or number behind it (what is *not* on the slide);
3. optional: a transition to the next slide.

```json
"notes": "เล่าทีละข้อพร้อมตัวอย่างจริง เช่น เจ้าหน้าที่ต้องคีย์รายชื่อหลายร้อยคนเองทุกกิจกรรม ปิดด้วยว่าทั้งสี่ข้อทำให้ยอดหน่วยกิจกรรมคลาดเคลื่อน แล้วไปต่อที่วัตถุประสงค์"
```

## Before you build

- [ ] Titles alone tell the story.
- [ ] Every slide with a picture slot has an icon, logo or image that matches its meaning.
- [ ] No slide has more than 5 points; no point is a paragraph.
- [ ] Every number has a unit and a source, or is marked as made up.
- [ ] Every slide has notes.
- [ ] No placeholders like "[รอระบุ]" or "TBD": ask for missing content or drop the slide.
