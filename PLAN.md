# PLAN — สกิล `slide-deck` (สร้างสไลด์ .pptx ไทย/อังกฤษ หลายสไตล์)

> **Revision 16 (2026-12-27, ผู้ใช้เลือก):** ใส่ฟอนต์มากับสกิล 17 แบบ (`assets/fonts/`, OFL จาก Google Fonts) รวมฟอนต์ใหม่ Kanit, Mitr, Noto Sans Thai, Chakra Petch, Bai Jamjuree, Itim, Noto Serif Thai · `deck.json` เลือกฟอนต์เองได้ด้วย `font` · `scripts/install-fonts.js` ติดตั้งให้บัญชีผู้ใช้ และ build เตือนเมื่อเครื่องขาดฟอนต์ · เหตุผล: PowerPoint แสดงตัวอักษรผิดเมื่อไม่มีฟอนต์ ("ว้าว!" เป็น "ว้าวA")

> **Revision 15 (2026-12-24, ผู้ใช้อนุมัติ · ยังไม่เสร็จ เปิดเป็น draft PR):** ตัวการ์ตูนบนสไลด์ (`character` + `effect`, สไตล์ `paper-manga`/`project`), ตัวละครที่วาดด้วยโค้ด 8 ตัว × 7 ท่า, `scripts/make_character.py` สร้างตัวใหม่จากสูตร, prompt สำหรับ AI สร้างภาพ, เพดานจำนวนหน้า 40 → 60 · **ยังไม่ได้ทดสอบ:** prompt สร้างภาพ, Google Slides/Canva กับไฟล์ที่มีตัวการ์ตูน, agent อื่น

> **Revision 14 (2026-12-06):** ผู้ใช้ย้ายสกิลออกจาก draft ไปเป็น `skills/slide-deck/` (ทำผ่าน Gemini: README, `data/skills-index.json`, router `skills/productivity/SKILL.md` ที่ชี้งานสไลด์มาที่สกิลนี้) แก้ path ที่ค้างใน `NOTICE.md` และแผนนี้ · ยังเหลือทดสอบกับ agent อื่น 1 ตัว (ผู้ใช้กำลังทำ)
>
> **Revision 13 (2026-12-06, ผู้ใช้อนุมัติ · ทำเสร็จ):** M6 จากสไลด์ความก้าวหน้ารอบใหม่ของผู้ใช้ใน Canva (21 หน้า) — ผู้ใช้เลือกทำครบ: (1) `academic` มี 2 ธีม `stripes` (ค่าเริ่มต้น: มุมแถบเฉียงทำจาก rtTriangle ซ้อนกัน 5 ชั้นเพื่อให้สีเองใช้ได้, หัวข้อกลางสีกรมท่า, กรอบขาวขอบมนบนปก/หน้าคั่น/หน้าขอบคุณ, การ์ดไม่มีกรอบ) และ `circles` (แบบเดิม) — ธีมกำหนด `decor` ของตัวเองได้; (2) ปก: `meta.people` แยกคอลัมน์ + บรรทัดรองในเม็ดยา; (3) เลย์เอาต์ใหม่ `agenda`, `list` (3–12 ข้อ), `plan` (Gantt) → รวม 16; (4) `icon-cards` 2–6 ใบ + `numbered`; (5) `**คำ**` เน้นคำ (ตัวหนา สี `emph`; stripes = แดง) ในทุกข้อความ รวมช่องตาราง; (6) `closing` ไม่มี `steps` = หน้าขอบคุณกลางจอ; (7) เอกสารแนะนำไดอะแกรมผ่าน `diagram-design` → PNG · พบระหว่างทำ: pptxgenjs 3.12 ไม่บีบอัด zip เมื่อใช้ `writeFile` (ไฟล์ academic 14 หน้า 741 KB) จึงเขียนผ่าน `outputType: 'STREAM', compression: true` → 435 KB; ตัวอย่าง `academic.th` เขียนใหม่ 14 หน้าตามโครงของผู้ใช้ (ข้อมูลสมมติ) และ self-test build ทั้งสองธีม
>
> **Revision 12 (2026-12-06):** M5 ส่วนที่ทำได้ในเครื่องเสร็จ — (1) ทดสอบ trigger: 10 prompt เทียบกับ description ของ pptx / docx / google-workspace / diagram-design / dataviz / xlsx / pdf → เลือกถูก 10/10 (สร้างใหม่ → slide-deck, แก้/สรุป pptx เดิม → pptx, Google Drive → google-workspace, โปสเตอร์ → ไม่เรียก) จุดก้ำกึ่งคือ "ทำไฟล์ pptx ใหม่" จึงเติม "new .pptx files" ใน description (580 ตัวอักษร); (2) ทดสอบ workflow ด้วย agent ใหม่ที่อ่านแค่ SKILL.md 2 ตัว (Haiku: ความก้าวหน้าไทย สีเขียวเข้ม · Sonnet: pitch อังกฤษจากโน้ต สี teal/orange) → build ผ่านรอบแรกทั้งคู่ ตรวจภาพแล้วโลโก้ สี ข้อความถูก · แก้จากผลทดสอบ: ไอคอนหน้า `stat` ทับวงกลมมุมใน academic (ย้ายไปใต้ข้อความ), ชื่อเทคที่ไม่มีโลโก้ตอนนี้มี warning (เขียน `{ "name" }` ถ้าตั้งใจ), เอกสาร: ห้ามใส่ placeholder/ขาดเนื้อหาให้ถามหรือตัดหน้า, การรันแบบไม่มีคนตอบ, เลือกสไตล์ตามจุดประสงค์ก่อน default, สี 2 สีอันเข้มเป็น primary, "หัวข้อ + ประเด็นที่ให้มา" ใช้ลำดับของผู้ใช้, รูปเฉพาะเลย์เอาต์ที่มีช่องรูป, `stat.icon`, `qa`/`contact`, รูปแบบวันที่บนปก, notes ทุกหน้า, `styles/` ในรายการไฟล์ · **ยังรอผู้ใช้:** นำเข้า Canva 1 ครั้ง และลองกับ agent อื่น 1 ตัว (Codex หรือ local LLM)
>
> **Revision 11 (2026-12-06):** M4 ทำเสร็จ — `SKILL.md` (เนื้อหาภาษาอังกฤษให้ทุก agent อ่านเหมือนกัน, คำเรียกไทย+อังกฤษใน description 568 ตัวอักษร), `references/deck-schema.md`, `references/layouts.md` (13 เลย์เอาต์ + งบตัวอักษรโดยประมาณ), `references/copy-rules.md` (ไทย/อังกฤษ/สองภาษา/โน้ตผู้พูด), `NOTICE.md` (เครดิตแนวคิด + ใบอนุญาต Fluent Emoji / Tabler / theSVG + เครดิต CC-BY ของ Angular, Android, Git) · workflow เพิ่มตารางเลือกสไตล์ตามจุดประสงค์ (`academic` สำหรับงานวิชาการ/ความก้าวหน้า) และตารางเลือกเลย์เอาต์ตามสิ่งที่หน้าต้องทำ · `validate-skills.ps1` ยังรันตรง ๆ ไม่ได้ (execution policy) จึงตรวจกฎเดียวกัน (frontmatter / name / description) ด้วย Node แทน: ผ่าน 57 สกิล · ทดลองทำตามเอกสาร: deck อังกฤษสไตล์ academic + สีเอง + รูปจากโฟลเดอร์ deck → error ชื่อไอคอนผิดได้คำแนะนำ แก้แล้ว build ผ่าน
>
> **Revision 10 (2026-12-06):** M3b ทำเสร็จ รอผู้ใช้ตรวจใน Google Slides — ผลจริงต่างจากแผน: (1) ไอคอน 84 ชื่อ (มีแบบสี 71) — `chat`, `message`, `cloud` ของ Fluent เป็นสีขาวมองไม่เห็นบนพื้นขาว และ `privacy` (รูปตา) สื่อไม่ตรง จึงใช้ลายเส้นบนวงกลมแทน; (2) โลโก้ 71 ตัว รับ **CC-BY-3.0/4.0** เพิ่ม (Angular, Android, Git — ต้องให้เครดิตใน NOTICE) ส่วน Vue (CC-BY-NC-SA), Rust/PHP (CC-BY-SA), OpenAI (brand-use) ไม่ฝัง; (3) โลโก้ 8 ตัวที่ variant `default` เป็นสีขาว (Anthropic, Deno, Fastify, Go, MySQL, Prisma, TensorFlow, Vercel) ใช้ variant `light` แทน (กำหนดรายตัวใน `logos/index.json`); (4) สไตล์ใหม่ใช้ token/flag เพิ่ม: theme `line` (สีเส้นขอบ), decor `corners`, `iconSet`, `boldHead`, `coverPanel: "none"` (ปกจัดกลาง); (5) `--list icons|logos|stickers`; รูปของผู้ใช้อ้างอิงจากโฟลเดอร์ของ deck.json · fetch: `scripts/dev/fetch_icons.js` → render: `scripts/dev/render_assets.py`
>
> **Revision 9 (2026-12-06):** เปลี่ยนแหล่งโลโก้เทคจาก Simple Icons เป็น **theSVG** (github.com/glincker/thesvg, pin commit `888443e6a9da`) ตามที่ผู้ใช้เสนอ เหตุผล: theSVG มีโลโก้แบบ**สีจริงของแบรนด์** (Simple Icons มีแต่สีเดียว) ซึ่งตรงกับสไลด์ของผู้ใช้ และมี AWS / Java / Google Cloud ด้วย · เงื่อนไข: (1) ฝังเฉพาะโลโก้ที่ฟิลด์ `license` ของไอคอนนั้นเป็น CC0 / MIT / Apache-2.0 / BSD / Unlicense / public domain (6,403 จาก 8,079 ตัว) ข้ามตัวที่เป็น brand-use / Trademark / Fair Use / Proprietary / GPL / CC-BY-ND / NC; (2) **ไม่ใช้ UI icons ของ theSVG** เพราะตั้งแต่ 2026-12-02 ใบอนุญาตใหม่กำหนดว่าการแจกจ่ายต่อเป็นชุด (package) ต้องแสดงโลโก้ theSVG ในเมนูหลัก ซึ่งสกิลกับไฟล์ pptx ทำไม่ได้ ไอคอนความหมายจึงยังใช้ Fluent Emoji + Tabler
>
> **Revision 8 (2026-12-06):** เพิ่ม **M3b** ก่อน M4 จากสไลด์จริงของผู้ใช้ (ไฟล์ PDF / Canva "นำเสนอความก้าวหน้าครั้งที่ 1") — แนวของผู้ใช้คือ "ข้อความน้อย มีภาพ 1 ชิ้นแทนความหมายของหัวข้อ แล้วอธิบายด้วยการพูด" สติกเกอร์ชุดเดิมเป็นแค่อารมณ์ (หน้าตกใจ, ปัง!) จึงสื่อหัวข้อไม่ได้ · ผู้ใช้เลือก: (1) **ไอคอนความหมายมี 2 ชุด** สี (Fluent Emoji, MIT) สำหรับ formal/project/academic และลายเส้น (Tabler, MIT) สำหรับ paper-manga; (2) **ฝังโลโก้เทคราว 60 ตัว** (Rev 9: เปลี่ยนจาก Simple Icons เป็น theSVG); (3) **สไตล์ที่ 4 `academic`** ตาม Canva ของผู้ใช้; (4) **เลย์เอาต์ใหม่ 4 แบบ** `focus`, `icon-cards`, `tech-stack`, `showcase` (รวมเป็น 13) · ดูรายละเอียดที่ §9.1 และ §10 (แถว M3b)
>
> **Revision 7 (2026-12-06):** M3 ทำเสร็จ — เลย์เอาต์ `stat` (ตัวเลขใหญ่ หรือแท่ง 2–6 แท่ง), `table` (2–4 คอลัมน์ × ≤6 แถว), `timeline` (3–6 ขั้น), `section` (หัวบท หรือคำพูด) · ปรับระหว่างทำ: (1) ความสูงการ์ด timeline / ตำแหน่ง section-quote คำนวณจากความยาวข้อความ (`estH`) และจัดกลุ่ม timeline ให้อยู่กลางแนวตั้ง แทนค่าคงที่ที่เหลือที่ว่าง; (2) สติกเกอร์ `halftone-corner` เปลี่ยนเป็น `sparkle` (halftone มีเป็น decor อยู่แล้ว); (3) halftone.png ย่อเหลือ 11 KB → ไฟล์ paper-manga 8 หน้า 418 KB (เดิม 617 KB) — ขนาดที่เหลือมาจาก pptxgenjs ฝังรูปซ้ำต่อหน้า self-test จึงตั้งเพดานไว้ 550 KB เพื่อจับ asset ที่บวมเท่านั้น; (4) self-test เพิ่ม: ทุกเลย์เอาต์ต้องอยู่ในตัวอย่าง, ข้อความ error ของสติกเกอร์ไม่รู้จัก / แถวตารางไม่ครบ / stat ไม่มีข้อมูล
>
> **Revision 6 (2026-12-06):** M2 ทำเสร็จ — สไตล์ `formal`/`project`, ธีม `legal-pad`/`manga-ink`, โทนสีเอง, โหมด `en`/`bilingual` · การตัดสินใจระหว่างทำ: (1) การตกแต่งเปิด/ปิดด้วย `decor` flags ใน style JSON (`bursts`, `bubbles`, `pins`, `titleStyle` marker/underline/bar, `coverPanel` manga/band) — ไม่มี `if style ===` ในโค้ด; (2) การแมปสีเองอยู่ใน `colorMap` ของ style (ธีมย่อย override ได้ เช่น `manga-ink` ใช้สีเองแค่ไฮไลต์); (3) สองภาษาใช้ฟิลด์ `title_en` / `subtitle_en` ต่อหน้า และค่าข้อความตั้งต้นเป็น "ไทย · English"; (4) ถ้าไม่มี burst (formal/project) คำ sfx กลายเป็นตัวหนาสีเน้น
>
> **Revision 5 (2026-12-06):** M0–M1 ทำเสร็จ รอผู้ใช้ตรวจใน Google Slides — ปรับ 3 จุดจากการลงมือจริง: (1) ระยะบรรทัดใน pptx ใช้ `lineSpacingMultiple` 1.2 สำหรับเนื้อหาไทย (≈ CSS 1.5 ตามที่วัดจาก Slides) ไม่ใช่ 1.5; (2) หัวข้อปกใช้ไฮไลต์ของข้อความ (`<a:highlight>`) แทนสี่เหลี่ยม เพราะสี่เหลี่ยมเลื่อนผิดที่เมื่อหัวข้อขึ้น 2 บรรทัด; (3) halftone.png ถูกฝังซ้ำทุกหน้า (~140 KB/หน้า) → ย่อไฟล์ใน M3
>
> **Revision 4 (2026-12-06):** เขียนแผนละเอียดฉบับแรกลงไฟล์ — รวมผลตัดสินใจจากการคุย 3 รอบ (pptx เป็นหลัก, 3 สไตล์, 9 เลย์เอาต์, โทนสีเอง, 3 โหมดภาษา, ใช้ได้ 4 กลุ่ม agent) และผลตรวจสอบทางเทคนิครอบล่าสุด
> Rev 3: เปลี่ยนชื่อเป็น `slide-deck`, เพิ่มภาษาอังกฤษ/สองภาษา, โทนสีเอง · Rev 2: เปลี่ยน output หลักจาก HTML → .pptx · Rev 1: แผน HTML ไฟล์เดียวสไตล์กระดาษ × มังงะ

สถานะ: **M0 ✅ · M1 ✅ (ผู้ใช้ตรวจใน Google Slides ผ่าน) · M2 ✅ (self-test + ตรวจภาพ LibreOffice) · M3 ✅ (9 เลย์เอาต์ + สติกเกอร์ 18 + ผิวกระดาษ 9) · M3b ✅ (13 เลย์เอาต์, 4 สไตล์, ไอคอน 84, โลโก้ 71; ผู้ใช้ตรวจผ่าน) · M4 ✅ (SKILL.md + references 3 ไฟล์ + NOTICE) · M5 🟡 (trigger 10/10, agent ใหม่ 2 ตัว build ผ่านรอบแรก; รอผู้ใช้ทดสอบ Canva + agent อื่น) · M6 ✅ (ธีม stripes, 16 เลย์เอาต์, เน้นคำ; ผู้ใช้ตรวจไฟล์ตัวอย่างแล้วผ่าน)** · branch `feat/slide-deck-skill` · commit แล้วถึง M6

---

## 1. Goal

สกิล `skills/slide-deck/` ที่ให้ agent ตัวใดก็ได้ (Claude Code, Antigravity/Gemini, Codex CLI, local LLM) สร้างไฟล์ `.pptx` ที่ **แก้ได้จริง** ใน PowerPoint / Google Slides / Canva โดย agent แค่เขียน `deck.json` แล้วสคริปต์ทำงานจัดวาง สไตล์ ฟอนต์ไทย และตรวจคุณภาพทั้งหมด

## 2. ข้อกำหนดที่ตกลงแล้ว

| หัวข้อ | ข้อตกลง |
|---|---|
| Output | `.pptx` 16:9 (13.33×7.5 in) — HTML ไม่ทำในเวอร์ชันนี้ |
| Agent เป้าหมาย | Claude Code, Antigravity/Gemini, Codex CLI, local LLM (LM Studio/OpenCode/Qwen) |
| สไตล์ | `paper-manga` (ธีมย่อย `warm-paper` / `legal-pad` / `manga-ink`), `formal`, `project` |
| เลย์เอาต์ | 9 แบบ: cover, panels3, cards3, before-after, closing, stat/chart, table, timeline, section/quote |
| ภาษา | `th` / `en` / `bilingual` |
| โทนสีเอง | ใส่ hex หรือบอกเป็นคำ (agent แปลงเป็น hex); `paper-manga` เปลี่ยนเฉพาะสีเน้น คงสีกระดาษ+หมึก |
| ภาพประกอบ | คลังสติกเกอร์ในสกิล (ไม่พึ่งโมเดลสร้างภาพ) |
| Input | แค่หัวข้อ / เอกสารหรือโน้ตเดิม / โครงที่เขียนแล้ว |
| ตำแหน่ง | `skills/slide-deck/` (เริ่มที่ `skills/in-progress/`; promote แล้วใน Rev 14) |

## 3. ข้อเท็จจริงที่ตรวจแล้ว (2026-12-06)

| สิ่งที่ตรวจ | ผล | วิธีตรวจ |
|---|---|---|
| pptxgenjs ใส่ฟอนต์ครบ 3 slot | ✅ เขียน `<a:latin>`, `<a:ea>`, `<a:cs>` ชื่อเดียวกัน + `lang="th-TH"` ได้ | แตก XML จาก spike |
| Google Slides นำเข้า spike.pptx | ✅ Sriracha / Mali / IBM Plex Sans Thai แสดงถูก, เงาแข็ง, การหมุน, callout, เทปโปร่งแสง, ภาพพื้นหลัง, speaker notes ครบ | ผู้ใช้อัปโหลดจริง (ภาพหน้าจอ) |
| ข้อความล้นใน Slides | ⚠️ บอลลูนตัด "อ่าน!" ขึ้นบรรทัดใหม่ เพราะ Mali กว้างกว่าฟอนต์อื่น | ภาพหน้าจอ |
| ความกว้างฟอนต์จริง (em ต่ออักษรฐาน) | ไทย: Mali 0.652, Sriracha 0.554, IBM Plex Sans Thai 0.552, Sarabun 0.558, Anuphan 0.540 · ละติน: Mali 0.487, Space Grotesk 0.474, Plex 0.435, Sarabun 0.418, Patrick Hand 0.350 | Playwright + Google Fonts วัดด้วย canvas |
| สูตรประมาณความพอดี (ข้อ 7) กับ spike | ✅ ทายถูก 3/3: บอลลูน Mali → 2 บรรทัด (Slides แสดง 2), การ์ด Plex → 2 บรรทัด (Slides แสดง 2), บอลลูนถ้าเป็น Plex → 1 บรรทัด (LibreOffice ที่ใช้ฟอนต์แคบกว่าแสดง 1) | รันสูตรด้วย Node |
| ฟอนต์มีใน Google Fonts | ✅ ทั้ง 8 ตัว; ฟอนต์ไทย 5 ตัวมี subset ไทย; Patrick Hand / Space Grotesk / IBM Plex Sans **ไม่มีไทย** (ใช้กับโหมด `en` เท่านั้น) | fonts.googleapis.com css2 |
| pptxgenjs `pptxgen.bundle.js` ใน Node | ❌ ใช้ไม่ได้ (เป็น browser bundle) → ต้อง `npm install` | ทดสอบ require |
| รวม pptxgenjs เป็นไฟล์เดียวด้วย esbuild | ⛔ ถูกบล็อกโดย permission (npx ดาวน์โหลดแพ็กเกจ) — ยังไม่ทำ | — |
| เครื่องมือในเครื่อง | Node 24, Python 3.12, Playwright ✅, LibreOffice ✅, python-pptx ❌, ฟอนต์ Google ทั้ง 3 ตัว **ไม่ได้ติดตั้ง** ในเครื่อง | ตรวจ PATH/Fonts |
| sync_skills.py | ⚠️ ไม่ ignore `node_modules` → ถ้า `npm install` ใน repo จะถูกคัดลอกไปทุก provider | อ่าน `IGNORED_NAMES` |
| validate-skills.ps1 | ตรวจแค่ frontmatter, `name` lowercase-hyphen, มี `description` | อ่านสคริปต์ |
| License ต้นทาง | frontend-slides MIT, sketch-note-ppt MIT, kien-thai MIT, mckinsey MIT, open-design Apache-2.0, guizang **AGPL-3.0 (ห้ามคัดโค้ด)**, pptxgenjs MIT | GitHub API |
| ข้อผิดพลาดในไฟล์ handoff | `pptx-html-fidelity-audit` **ไม่มี**กฎห้ามตัวเอียงไทย (กฎมันคือรักษา italic) — กฎห้ามตัวเอียงไทยยังถูก แต่เหตุผลคือฟอนต์ไทยไม่มี italic จริง เบราว์เซอร์/Office บิดเอง | อ่าน SKILL.md ต้นทาง |

## 4. ทางเลือกที่พิจารณา (การตัดสินใจหลัก)

### 4.1 Output
1. **HTML ไฟล์เดียว** — สวยสุด/โต้ตอบได้, แต่แก้ใน Slides/Canva ไม่ได้ · กลาง
2. **.pptx เป็นหลัก** ← เลือก — ไฟล์เดียวเปิดได้ทั้ง 3 โปรแกรม, เสียผิว CSS ไปเป็น PNG · กลาง
3. **ภาพเต็มแผ่น** — ข้อความไทยในภาพเพี้ยน แก้ไม่ได้ · ตัดทิ้ง

### 4.2 ใครทำงานจัดวาง
1. **Agent เขียนโค้ด pptxgenjs เอง** (แบบ Anthropic pptx skill) — ยืดหยุ่น แต่โมเดลเล็กพังง่าย ผลไม่สม่ำเสมอ
2. **Agent เขียน `deck.json` → สคริปต์จัดวาง** ← เลือก — ผลเหมือนกันทุก agent, กฎไทยบังคับในโค้ด, โมเดลเล็กทำได้ · แลกกับต้องมี schema + validator

### 4.3 การติดตั้ง pptxgenjs
1. **`package.json` + lockfile, `npm ci` ครั้งแรกในโฟลเดอร์สกิลที่ติดตั้งแล้ว** ← เลือก — มาตรฐาน, ไม่ต้อง commit ไฟล์ใหญ่ · ต้องมีเน็ตครั้งแรก
2. **Vendor ไฟล์เดียว (esbuild bundle ~0.6 MB)** — ไม่ต้องติดตั้ง ใช้ offline ได้ · ต้องขออนุญาตรัน esbuild ก่อน → เก็บเป็นทางเลือกภายหลัง (Open item O1)

### 4.4 ป้องกันข้อความล้น
1. **ใช้ autofit/shrink ของ PowerPoint** — Google Slides/Canva ไม่เคารพ autofit อย่างสม่ำเสมอ · ตัดทิ้ง
2. **วัดจริงด้วย Playwright ตอน build** — แม่นสุด แต่บังคับ Python+Chromium+เน็ตให้ทุก agent · หนักเกิน
3. **ตารางความกว้างต่อฟอนต์ (วัดไว้ล่วงหน้า) + ประมาณจำนวนบรรทัด** ← เลือก — Node ล้วน เร็ว ใช้ได้ทุก agent · เป็นค่าประมาณ จึงเผื่อ 10% และมี QC ด้วยภาพเป็นทางเลือก

### 4.5 สีของสติกเกอร์เมื่อเปลี่ยนโทนสี
1. **สติกเกอร์สีเต็มหลายชุดตามธีม** — ไฟล์เยอะ เปลี่ยนสีเองไม่ได้
2. **สติกเกอร์เป็นลายเส้นหมึกขาวดำ PNG; ทุกอย่างที่มีสี (ไฮไลต์ เทป ตราปั๊ม บอลลูน) เป็น native shape** ← เลือก — โทนสีเองใช้ได้ทันที และผู้ใช้เปลี่ยนสีต่อใน Slides/Canva ได้

## 5. สถาปัตยกรรม

```
skills/slide-deck/
├── SKILL.md                    # workflow 5 เฟส, agent-neutral, ≤ ~200 บรรทัด
├── package.json                # pptxgenjs 3.12.0 (pin) — dependency เดียว
├── package-lock.json
├── scripts/
│   ├── build.js                # CLI: validate → resolve style → layout → write .pptx
│   ├── lib/                    # (แยกเมื่อ build.js > ~600 บรรทัดเท่านั้น)
│   └── dev/render_assets.py    # dev-only: SVG→PNG สติกเกอร์+ผิวกระดาษ, วัดความกว้างฟอนต์
├── styles/
│   ├── paper-manga.json        # tokens + 3 ธีมย่อย
│   ├── formal.json
│   └── project.json
├── assets/
│   ├── textures/*.png          # ruled / dotgrid / graph × ธีมสี
│   └── stickers/{src/*.svg, *.png}
├── examples/
│   ├── paper-manga.th.deck.json
│   ├── formal.bilingual.custom-colors.deck.json
│   └── project.en.deck.json
└── references/
    ├── deck-schema.md          # ฟิลด์ทุกเลย์เอาต์ + ขีดจำกัดตัวอักษร
    ├── layouts.md              # 9 เลย์เอาต์ ใช้เมื่อไร หน้าตาอย่างไรในแต่ละสไตล์
    └── copy-rules.md           # กฎเขียนข้อความ ไทย + อังกฤษ
```

ตัวอย่าง 3 ไฟล์ครอบคลุมทุกแกน (3 สไตล์ × 3 ภาษา × สีเอง) แทนที่จะทำ 9 ไฟล์

### 5.1 Data flow

```
ผู้ใช้ ──brief──▶ agent ──เขียน──▶ deck.json
                                   │
                node scripts/build.js deck.json
                                   │
   1 parse + validate schema ──✗──▶ error พร้อมวิธีแก้ (exit 1) ──▶ agent แก้ แล้วรันใหม่
   2 resolve style (style + theme + colors + lang → tokens)
   3 enforce text rules (ไทย: ไม่เอียง/ไม่ uppercase/lang th-TH/line ≥1.5)
   4 estimate fit ต่อกล่อง ──เกิน──▶ error "ย่อเหลือ ≤ N ตัวอักษร"
   5 render layout → pptxgenjs
   6 write deck.pptx (+ รายงานสรุป: จำนวนหน้า, คำเตือนสี/ฟอนต์)
```

### 5.2 `deck.json` (ร่าง schema)

```json
{
  "title": "ทำสไลด์ไทยให้น่าอ่าน",
  "lang": "th",
  "style": "paper-manga",
  "theme": "warm-paper",
  "colors": { "primary": "#1B3A6B", "accent": "#F2B705" },
  "meta": { "author": "ชื่อผู้นำเสนอ", "date": "6 ธ.ค. 2569", "footer": "ชื่อหน่วยงาน" },
  "slides": [
    { "layout": "cover", "title": "...", "subtitle": "...", "bubble": "...", "sticker": "lightbulb", "notes": "บทพูด" }
  ]
}
```

- `theme` ใช้กับ `paper-manga` เท่านั้น; `colors` ไม่บังคับ
- โหมด `bilingual`: ฟิลด์ข้อความหลักรับ `"title_en"` / `"subtitle_en"` เพิ่ม (บรรทัดรอง)
- ทุกหน้ามี `notes` (ไม่บังคับ) → speaker notes

### 5.3 เลย์เอาต์และฟิลด์

| # | layout | ฟิลด์ (ขีดจำกัดเบื้องต้น ปรับหลังวัดจริง) | `formal` / `project` แสดงต่างอย่างไร |
|---|---|---|---|
| 1 | `cover` | title, subtitle?, bubble?, sticker?, meta | formal: ไม่มีบอลลูน/สติกเกอร์ ใช้แถบสีหลัก |
| 2 | `panels3` | title, panels[3]{caption, bubble?, sfx?, sticker?} | กล่อง 3 ช่องเรียบ ไม่มี sfx |
| 3 | `cards3` | title, cards[3]{heading, body}, note? | ไม่เอียง ไม่มีหมุด |
| 4 | `before-after` | title, before{heading, points[≤3]}, after{…}, sticker? | ขีดฆ่าเป็นเส้นบาง สีเทา |
| 5 | `closing` | title, steps[≤3], qa? | — |
| 6 | `stat` | title, stat{value, label, context?} **หรือ** bars[≤6]{label, value} | แท่งกราฟเป็น native shape แก้ได้ |
| 7 | `table` | title, columns[≤4], rows[≤6] | เส้นตารางบาง |
| 8 | `timeline` | title, steps[3–6]{label, text} | — |
| 9 | `section` | title, subtitle? **หรือ** quote{text, by} | — |
| 10 | `focus` *(M3b)* | title, icon **หรือ** image, points[2–5] (ข้อละ ≤ ~45 ตัวอักษร), numbered? | ไอคอน/รูปใหญ่ซ้าย ~40% กว้าง, หัวข้อ+รายการขวา (แบบหน้า "ปัญหา" / "วัตถุประสงค์" ของผู้ใช้) |
| 11 | `icon-cards` *(M3b)* | title, subtitle?, cards[2–4]{icon, heading, body? (≤ 2 บรรทัด)} | 2–3 ใบเรียงแถว, 4 ใบเป็น 2×2 (แบบหน้า "ความปลอดภัย 4 ชั้น") |
| 12 | `tech-stack` *(M3b)* | title, subtitle?, groups[2–5]{name, items[1–6]} — item = ชื่อ (จับคู่โลโก้อัตโนมัติ) หรือ {name, logo?, image?} หรือ {text} (คำอธิบายสั้น เช่น "Hybrid RAG + SQL") | คอลัมน์ต่อหมวด เส้นแบ่ง; ชื่อที่ไม่มีโลโก้แสดงเป็นป้ายชื่อ |
| 13 | `showcase` *(M3b)* | title, subtitle?, items[1–2]{heading, caption?, images[1–3]} — images = path รูปของผู้ใช้ (PNG/JPG, อ้างอิงจากโฟลเดอร์ของ deck.json) | รูปจัดแบบ contain ไม่บิดสัดส่วน มีเงา/กรอบตามสไตล์ (แบบหน้า "สมุดบันทึก / นำเข้า Excel") |

ฟิลด์ร่วมใหม่ (M3b): `icon` ใช้ได้ทุกหน้าที่มี `sticker` อยู่แล้ว (cover, panels3, section, closing, before-after) — ชื่อเดียวกันใช้ได้ทุกสไตล์ build เลือกชุดสี/ลายเส้นให้ตาม `decor.iconSet`

กราฟเป็น shape ไม่ใช่ chart object เพราะ Canva ทิ้ง chart และ Google Slides แปลง chart เป็นภาพ

### 5.4 Style tokens (`styles/*.json`)

```json
{
  "fonts": {
    "th": { "head": "Sriracha", "sub": "Mali", "body": "IBM Plex Sans Thai" },
    "en": { "head": "Patrick Hand", "sub": "Patrick Hand", "body": "IBM Plex Sans" }
  },
  "widths": { "Sriracha": { "th": 0.554, "lat": 0.435 }, "Mali": { "th": 0.652, "lat": 0.487 } },
  "themes": {
    "warm-paper": { "paper": "#fcf8ee", "card": "#fffdf7", "ink": "#1e1b18", "accent": "#ff7a59", "highlight": "#ffd84d", "texture": "ruled" }
  },
  "decor": { "rotate": true, "hardShadow": 6, "border": 2.5, "stickers": true, "tape": true, "stamp": true }
}
```

| สไตล์ | ฟอนต์ไทย head / body | ฟอนต์อังกฤษ head / body | decor |
|---|---|---|---|
| paper-manga | Sriracha + Mali / IBM Plex Sans Thai | Patrick Hand / IBM Plex Sans | หมุน, เงาแข็ง, สติกเกอร์, เทป, ตราปั๊ม, ผิวกระดาษ |
| formal | Sarabun / Sarabun | IBM Plex Sans / IBM Plex Sans | ไม่มีทั้งหมด, เส้นบาง 0.75pt, พื้นขาว |
| project | Anuphan / Anuphan | Space Grotesk / IBM Plex Sans | กริด, บล็อกสีเน้น, เงาเบา |

โหมด `bilingual` ใช้ฟอนต์ไทยของสไตล์ทั้งหมด (ฟอนต์ไทยทั้ง 5 ตัวมีตัวละตินในตัว เส้นฐานจึงตรงกัน)

## 6. กฎที่บังคับในโค้ด (ไม่พึ่งให้ agent จำ)

| กฎ | ทำงานอย่างไร |
|---|---|
| ข้อความไทยห้ามเอียง | run ที่มีอักษร U+0E00–U+0E7F → `italic:false` เสมอ |
| ห้าม uppercase/letter-spacing กับไทย | ไม่ใช้ `charSpacing`/caps กับ run ไทย (eyebrow ภาษาไทยเปลี่ยนเป็นตัวปกติ) |
| ภาษาและฟอนต์ | ทุก run ตั้ง `lang` (`th-TH`/`en-US`) และฟอนต์ครบ 3 slot |
| ระยะบรรทัด | pptx `lineSpacingMultiple`: ไทย body 1.2 / หัวข้อ 1.0 (≈ CSS 1.5 / 1.25); อังกฤษ body 1.1 / หัวข้อ 0.95 |
| ขนาดฟอนต์ขั้นต่ำ | body ≥ 18pt, caption ≥ 14pt (โปรเจกเตอร์) |
| เว้นวรรคไทย–อังกฤษ | แทรกช่องว่างระหว่างคำไทยกับคำอังกฤษ/ตัวเลขถ้าไม่มี (เช่น `ใช้Claude` → `ใช้ Claude`) |
| NFC | normalize ข้อความทุกช่องก่อนประมวลผล |
| ข้อความล้น | ประมาณบรรทัด (ข้อ 7) เกิน → error พร้อมจำนวนตัวอักษรที่ต้องตัด |
| สีอ่านไม่ออก | contrast < 4.5:1 → สลับเป็นสีพื้นกล่อง + หมึกเข้ม + คำเตือน |

กฎด้านภาษาที่โค้ดตรวจไม่ได้ (คำฟุ่มเฟือย, หัวข้อเป็นประโยคสรุป, หนึ่งหน้าหนึ่งประเด็น) อยู่ใน `references/copy-rules.md`

## 7. อัลกอริทึมประมาณความพอดีของข้อความ

```
width(text, font, size) =
    Σ ไทยฐาน   × widths[font].th  × size
  + Σ ไทยสระบน/ล่าง/วรรณยุกต์ (U+0E31, U+0E34–0E3A, U+0E47–0E4E) × 0
  + Σ ละติน/ตัวเลข × widths[font].lat × size
  + Σ ช่องว่าง × 0.28 × size
lines  = ceil( width × 1.10 / (boxWidth − margins) )   # เผื่อ 10% เพราะไทยไม่มีช่องว่างระหว่างคำ ตัดบรรทัดไม่เท่ากัน
height = lines × size × lineSpacing
ผ่าน ⇔ height ≤ boxHeight − margins  และ  lines ≤ maxLines ของช่องนั้น
```

- ค่า `widths` วัดจริงด้วย `scripts/dev/render_assets.py` (Playwright + Google Fonts) แล้ว commit ลง `styles/*.json`
- ทดสอบกับกรณีจริงที่เจอ: บอลลูน spike (Mali 20pt, กว้าง 4.6 in) ต้องทำนายว่า "2 บรรทัด" ให้ตรงกับที่ Google Slides แสดง

## 8. Workflow ใน `SKILL.md` (agent-neutral)

1. **Brief** — ถามไม่เกิน 3 ข้อจาก: สไตล์ · ภาษา · จำนวนหน้า/ผู้ฟัง · โทนสี (ข้อที่ไม่ได้คำตอบ → ค่าเริ่มต้น `paper-manga` / `th` / 6–8 หน้า / สีธีม)
2. **โครง** — แค่หัวข้อ → agent เขียนโครง SCQA; เอกสารเดิม → สรุปเป็นประเด็น; โครงพร้อม → ข้าม แล้วแสดง *รายการหัวข้อทุกหน้า + เลย์เอาต์* ให้ผู้ใช้ยืนยันก่อน
3. **เขียน `deck.json`** — ดู `examples/` ที่ใกล้ที่สุดแล้วตาม `references/deck-schema.md` และ `copy-rules.md`
4. **Build** — `node scripts/build.js deck.json -o <ชื่อ>.pptx`; ถ้า exit 1 แก้ตาม error แล้วรันซ้ำ (สูงสุด 3 รอบ แล้วรายงานผู้ใช้)
5. **ส่งงาน** — แจ้งพาธไฟล์ + วิธีเปิด: Google Slides (อัปโหลดแล้วเปิดได้เลย), PowerPoint (ติดตั้ง 3–4 ฟอนต์ฟรีก่อน — ลิงก์ Google Fonts), Canva (ตรวจฟอนต์หลังนำเข้า)

**หลักให้ใช้ได้ทุก agent**
- ไม่อ้างชื่อเครื่องมือเฉพาะ (Read/Write/MCP); เขียนเป็น "เปิดไฟล์", "รันคำสั่ง"
- frontmatter มีแค่ `name`, `description` (+ `license`, `metadata`) — description มีคำเรียก ไทย+อังกฤษ: "ทำสไลด์", "ทำพรีเซนต์", "สไลด์นำเสนอ", "make slides", "presentation", "pitch deck", ".pptx"
- ถ้า agent รันคำสั่งไม่ได้ (local LLM บางตัว): ให้ส่ง `deck.json` + คำสั่ง build ให้ผู้ใช้รันเอง
- ครั้งแรก: ถ้าไม่มี `node_modules` → `build.js` พิมพ์คำสั่ง `npm ci` ที่ต้องรันแล้วจบด้วย exit 2

## 9. คลังสติกเกอร์ชุดแรก (ลายเส้นหมึก PNG 512px โปร่งใส)

`pin`, `arrow-curve`, `arrow-straight`, `speed-lines`, `burst` (ปัง!), `exclaim`, `question`, `lightbulb`, `check`, `cross`, `sweat-drop`, `star`, `heart`, `sparkle`, `face-happy`, `face-shocked`, `face-thinking`, `face-cool`

วาด SVG เอง (ไม่คัดจาก repo อื่น) → render PNG ด้วย dev script; ธีม `manga-ink` ใช้ชุดเดียวกัน (ขาวดำอยู่แล้ว)

สติกเกอร์ชุดนี้ใช้สื่อ **อารมณ์** เท่านั้น ส่วนภาพที่แทน **ความหมายของหัวข้อ** ใช้ไอคอนใน §9.1

## 9.1 ไอคอนความหมาย + โลโก้เทค (M3b)

**ไอคอน ~80 ชื่อ ชื่อเดียวมี 2 หน้าตา** — deck เขียน `"icon": "warning"` ครั้งเดียว แล้ว build เลือกชุดตาม `decor.iconSet` ของสไตล์
- `assets/icons/color/*.png` — Fluent Emoji แบบ Flat (Microsoft, MIT) ใช้กับ formal / project / academic
- `assets/icons/line/*.png` — Tabler Icons (MIT) เส้นหมึกดำแบบเดียวกับสติกเกอร์ ใช้กับ paper-manga (สีมาจากวงกลมพื้นหลังที่เป็น shape เหมือนเดิม)
- ถ้า Fluent ไม่มีภาพที่ตรงความหมาย (ส่วนใหญ่เป็นแนวเทค เช่น database, api, qr-code) ชุดสีจะใช้ลายเส้นวางบนวงกลมสี highlight แทน เพื่อให้ทุกชื่อมีภาพครบทั้ง 2 ชุด
- `assets/icons/index.json` เก็บ ชื่อ → คีย์เวิร์ดไทย/อังกฤษ + แหล่งที่มาของแต่ละชุด · `node scripts/build.js --list icons` พิมพ์รายการ เพื่อให้ agent ที่ context น้อย (local LLM) ค้นหาได้ (`--list logos` และ `--list stickers` ทำแบบเดียวกัน)
- หมวดและตัวอย่าง (รายการสุดท้ายกำหนดตอนทำ):
  - ปัญหา/เป้าหมาย: warning, target, idea, question, check, cross, flag, rocket, trophy
  - ความปลอดภัย: shield, lock, key, fingerprint, privacy
  - ระบบ/ข้อมูล: database, server, cloud, code, laptop, phone, api, gear, bug, search, link, chart-up, chart-bar
  - AI: robot, brain, chat, magic
  - สื่อสาร: bell, mail, megaphone, message
  - คน: user, team, student, teacher, handshake, volunteer
  - เอกสาร/การศึกษา: document, checklist, book, notebook, sign, folder, calculator, certificate, graduation
  - เวลา/แผน: calendar, clock, hourglass, route, milestone
  - เงิน: money, coin, wallet, receipt
  - สถานที่/อุปกรณ์: map-pin, map, camera, qr-code, upload, download
  - อื่น ๆ: star, thumbs-up, puzzle, tools, leaf, globe, building, gift

**โลโก้เทค ~60 ตัว** — `assets/logos/*.png` จาก theSVG (pin commit `888443e6a9da`) ใช้ variant `default` (สีจริงของแบรนด์) ครอบคลุม frontend / backend / database / devops / AI / เครื่องมือ (เช่น React, Next.js, TypeScript, Tailwind, Python, FastAPI, Node.js, PostgreSQL, MongoDB, Redis, Docker, Nginx, GitHub, Ollama, Hugging Face, Figma, Slack)
- มีตาราง alias ให้จับคู่ชื่อที่คนพิมพ์ เช่น "Next.js" / "nextjs" / "NEXT" → `nextdotjs`
- ฝังเฉพาะไอคอนที่ `license` อยู่ใน whitelist: CC0-1.0, MIT, Apache-2.0, BSD-2/3-Clause, Unlicense, public domain; `assets/logos/index.json` เก็บ slug, ชื่อ, alias, license, url ของทุกตัว และ self-test ตรวจว่าทุกตัวยังอยู่ใน whitelist
- ถ้ามีหลาย slug ให้เลือกตัวที่ใบอนุญาตเปิด เช่น `nextdotjs` (CC0) แทน `nextjs` (brand-use), `tailwind-css` (CC0) แทน `tailwindcss` (brand-use)
- ชื่อที่ theSVG ไม่มีหรือใบอนุญาตไม่ผ่าน (เช่น Typhoon, bge-m3, PostGIS, pgvector) แสดงเป็นป้ายชื่อ หรือผู้ใช้ส่งรูปเองด้วย `{name, image}`
- โลโก้เป็นเครื่องหมายการค้าของเจ้าของ ใช้เพื่อบอกว่าโปรเจกต์ใช้เทคโนโลยีอะไรเท่านั้น (ระบุใน NOTICE.md)

**รูปของผู้ใช้** (`image` ใน focus / showcase / tech-stack) — ตรวจว่าไฟล์มีอยู่จริง เป็น PNG/JPG และไม่เกิน 5 MB; อ่านขนาดภาพจาก header ของไฟล์เพื่อจัดแบบ contain (ไม่เพิ่ม dependency)

**ไม่ฝัง**ภาพจาก irasutoya / flaticon / Canva เพราะเงื่อนไขของเว็บเหล่านั้นไม่อนุญาตให้แจกจ่ายต่อเป็นคลังภาพ ถ้าผู้ใช้อยากใช้ ให้ใส่เองผ่าน `image`

**ดาวน์โหลดตอนทำ M3b** (เฉพาะไฟล์ SVG ที่เลือกไว้ ไม่ติดตั้งทั้งแพ็กเกจ ลงโฟลเดอร์ชั่วคราวก่อน render เป็น PNG):
- Fluent Emoji จาก github.com/microsoft/fluentui-emoji ราว 80 ไฟล์
- Tabler Icons จาก jsDelivr (`@tabler/icons`) ราว 80 ไฟล์
- theSVG จาก GitHub (`public/icons/<slug>/default.svg` ที่ commit `888443e6a9da`) ราว 60 ไฟล์
- รวมราว 220 ไฟล์ ไม่เกิน ~2 MB · ไฟล์ที่ commit คือ PNG + SVG ต้นฉบับ (ในสกิลรวมราว 1.5 MB) · deck ฝังเฉพาะไอคอนที่ใช้จริง

**สไตล์ `academic`** (ตาม Canva ของผู้ใช้):
- พื้นขาว มีวงกลมซ้อนกันสีหลักและเฉดอ่อนกว่าที่มุมซ้ายบนและขวาล่าง วาดเป็น native ellipse จึงเปลี่ยนสีตาม `colors` ได้
- หัวข้อสีหลักตัวหนา เนื้อหาสีเข้ม
- ฟอนต์: หัวข้อ Prompt, เนื้อหา Sarabun (Google Fonts, OFL; วัด `widths` จริงก่อนใช้)
- `decor`: corners "circles", iconSet "color", titleStyle "plain"; ปิดการตกแต่งแนวมังงะทั้งหมด

**กฎข้อความน้อย** (ลงใน `references/copy-rules.md` ตอน M4):
- หน้าเนื้อหามีหัวข้อ + ไม่เกิน 5 ข้อสั้น ๆ
- คำอธิบายยาวย้ายไปไว้ที่ `notes` (โน้ตผู้พูด) ทุกหน้าเนื้อหา
- ทุกหน้าเนื้อหาควรมี icon / image / logo อย่างน้อย 1 ชิ้นที่ตรงกับหัวข้อ

## 9.2 ข้อเสนอ M6 — จากสไลด์ Canva รอบใหม่ของผู้ใช้ (SciU-Regis, 21 หน้า)

สิ่งที่เห็นในสไลด์ (ตรวจ 2026-12-06) เทียบกับสิ่งที่สกิลทำได้ตอนนี้:

| # | ในสไลด์ของผู้ใช้ | สกิลตอนนี้ | ข้อเสนอ |
|---|---|---|---|
| S1 | มุมเป็นแถบเฉียงไล่สีน้ำเงิน (navy → ฟ้า) มุมซ้ายบนเล็ก ขวาล่างใหญ่; ปก/หน้าคั่น/หน้าจบมีกรอบขาวขอบมนอยู่กลาง | `academic` มีแต่วงกลมมุม | ธีมที่ 2 ของ `academic`: `stripes` (มุมเป็น PNG โปร่งใสที่สร้างจาก SVG ของเราเอง + กรอบขอบมนบนปก/section/closing); ธีมเดิมชื่อ `circles` |
| S2 | หัวข้อจัดกลาง ตัวหนามาก สีกรมท่าเข้ม มีบรรทัดรองภาษาอังกฤษเล็ก ๆ ใต้หัวข้อ ("Core Web Application") | หัวข้อชิดซ้าย สีน้ำเงิน | ธีม `stripes` จัดหัวข้อกลาง สี title กรมท่า (`#0B1F66`); ใช้ `subtitle` เดิมเป็นบรรทัดรอง |
| S3 | ปก: บรรทัดรองอยู่ในแถบเม็ดยาสีน้ำเงินตัวขาว; ล่างเป็น 2 คอลัมน์ "จัดทำโดย / อาจารย์ที่ปรึกษา" + ชื่อ | บรรทัดรองตัวธรรมดา, ผู้นำเสนอเป็นบรรทัดเดียวจาก `meta.author` | `meta.people: [{ "role", "name" }]` (1–3 คอลัมน์) + บรรทัดรองแบบเม็ดยาในธีม `stripes` |
| S4 | หน้า "ขอบเขตการนำเสนอ": หัวข้อใหญ่ + รายการเป็นเม็ดยาสีน้ำเงิน 2 คอลัมน์ | ไม่มี | เลย์เอาต์ใหม่ `agenda` (2–12 รายการ, แบ่ง 2 คอลัมน์อัตโนมัติเมื่อเกิน 6) |
| S5 | ปัญหา / ที่มา / วิธีแก้: หัวข้อย่อยมีเลข 4–5 ข้อ แต่ละข้อมีไอคอน ไม่มีกรอบการ์ด; หน้า actor มี 6 คน (รูป + ชื่อ) | `icon-cards` 2–4 ใบ มีกรอบ, ต้องมี heading | `icon-cards` รับ 2–6 ใบ, `numbered`, `body` ไม่บังคับ; ธีม `stripes` ไม่วาดกรอบการ์ด; 5–6 ใบจัดเป็น 3+2 / 3+3 |
| S6 | ขอบเขตโครงงาน 12 ข้อ, วัตถุประสงค์ 5 ข้อ (รายการยาว ไม่มีรูปหรือรูปเล็กใต้รายการ) | `focus` สูงสุด 5 ข้อ ต้องมีรูป | เลย์เอาต์ใหม่ `list`: 3–12 ข้อ มีเลข, เกิน 6 ข้อแบ่ง 2 คอลัมน์, `icon` ไม่บังคับ (วางใต้รายการ) — สำหรับหน้าแบบวิชาการที่ต้องมีครบทุกข้อ |
| S7 | ภาพรวมแผนการพัฒนา: ตาราง Gantt เดือน ก.ค.–ก.พ. ช่องที่ทำงานระบายสีฟ้า | `timeline` เป็นจุดบนเส้น | เลย์เอาต์ใหม่ `plan`: `periods` 3–12 ช่อง + `rows` 1–8 × `{ label, from, to }` (ระบายช่วง) |
| S8 | ตาราง 2 คอลัมน์หัวแถบน้ำเงิน, คำสำคัญในประโยคเป็นสีแดง | `table` ไม่มีการเน้นคำ | การเน้นคำในข้อความทุกช่องด้วย `**คำ**` → ตัวหนาสี accent (ใช้ได้ทุกเลย์เอาต์) |
| S9 | หน้าจบ: "THANK YOU" ใหญ่ + "จัดทำโดย : ชื่อ" ในกรอบขาว | `closing` ต้องมี `steps` 1–3 | `closing` ที่ไม่มี `steps` → ข้อความใหญ่กลางหน้า (`qa`) + `contact` |
| S10 | System Architecture เป็นภาพไดอะแกรม | ใส่รูปได้ผ่าน `showcase` / `focus.image` | เอกสาร: แนะนำให้ทำไดอะแกรมด้วยสกิล `diagram-design` → PNG แล้วใส่เป็นรูป (ไม่เพิ่มโค้ด) |

ไม่ทำ: ฟอนต์น้ำหนัก Black/ExtraBold (pptx ส่งได้แค่ bold; Google Slides ไม่แมปชื่อฟอนต์แยกน้ำหนัก) · ภาพคนแบบ illustration (ไม่มีชุดที่ใบอนุญาตเหมาะ; ใช้ไอคอน `user`/`student`/`team` ที่มี หรือรูปของผู้ใช้)

เกณฑ์ผ่าน: self-test ผ่าน (ทุกเลย์เอาต์ใหม่อยู่ในตัวอย่าง, ข้อความ error ของฟิลด์ใหม่), ตัวอย่าง `academic.th` ทำซ้ำโครง 21 หน้าของผู้ใช้แบบย่อด้วยข้อมูลสมมติ, ตรวจภาพ LibreOffice, ผู้ใช้เปิดใน Google Slides/Canva แล้วผ่าน

## 10. ขั้นตอนทำงาน (Milestones + เกณฑ์ผ่าน)

| M | งาน | เกณฑ์ผ่าน |
|---|---|---|
| **M0** เตรียม | แตก branch `feat/slide-deck-skill` (ไม่ปนกับ `feat/diagram-design-skill`), โครงโฟลเดอร์, `package.json` + lock (`pptxgenjs@3.12.0`), เพิ่ม `node_modules` ใน `IGNORED_NAMES`/`IGNORE_PATTERNS` ของ `scripts/sync_skills.py` | `npm ci` ผ่าน; sync dry-run ไม่คัด node_modules |
| **M1** แกนหลัก | `build.js`: validate + `paper-manga/warm-paper` + 5 เลย์เอาต์เดิม + กฎข้อ 6 + ประมาณความพอดีข้อ 7 + `--self-test` | self-test ผ่าน; ตัวอย่าง th build ได้; **ผู้ใช้เปิดใน Google Slides แล้วไม่ล้น** ← จุดตัดสินใจ |
| **M2** สไตล์+สี+ภาษา | `legal-pad`, `manga-ink`, `formal`, `project`; ระบบ `colors` + contrast; โหมด `en`/`bilingual`; วัดค่า `widths` จริง | ตัวอย่าง 3 ไฟล์ build ผ่าน; ภาพ preview ตรวจด้วยตาครบ 3 สไตล์ |
| **M3** เลย์เอาต์+assets | `stat`, `table`, `timeline`, `section`; สติกเกอร์ 18 ชิ้น; ผิวกระดาษ 3 แบบ × ธีม | ทุกเลย์เอาต์อยู่ในตัวอย่างอย่างน้อย 1 ครั้ง |
| **M3b** ภาพสื่อความหมาย | ไอคอน ~80 ชื่อ × 2 ชุด + `index.json`; โลโก้ ~60 ตัว + alias; `--list icons/logos/stickers`; รูปของผู้ใช้ (ตรวจไฟล์ + contain); สไตล์ `academic`; เลย์เอาต์ `focus`, `icon-cards`, `tech-stack`, `showcase`; ตัวอย่าง `academic.th.deck.json` ที่ใช้โครงเดียวกับสไลด์ความก้าวหน้าของผู้ใช้ (ชื่อคน/รหัสนักศึกษาเป็นข้อมูลสมมติ) | self-test ผ่าน (ทุกไอคอนมีครบ 2 ชุด, ชื่อไอคอน/โลโก้ผิดได้ข้อความแนะนำ, ทุกเลย์เอาต์อยู่ในตัวอย่าง); ผู้ใช้เปิดตัวอย่างใน Google Slides แล้วผ่าน |
| **M4** เอกสารสกิล | `SKILL.md`, `references/*.md`, `NOTICE.md` (ระบุที่มาแนวคิด) | `scripts/validate-skills.ps1` ผ่าน |
| **M5** ทดสอบจริง | prompt 3 ตัวที่ควรเรียก + 1 ตัวที่ไม่ควร (เช่น "แก้ไฟล์ pptx งบประมาณที่มีอยู่") กับ Claude Code + อีก 1 agent (Codex หรือ local LLM); นำเข้า Canva 1 ครั้ง | รายงานผล in-progress: status / what changed / still needs testing / promote-keep-retire |
| **M6** ตามสไลด์รอบใหม่ | S1–S10 จาก §9.2 (ผู้ใช้เลือกครบ) | ตามเกณฑ์ท้าย §9.2 |

## 11. การทดสอบ (`node scripts/build.js --self-test`, exit ≠ 0 เมื่อพัง)

1. JSON ผิด schema (ขาด `layout`, layout ไม่รู้จัก, cards ไม่ครบ 3) → error ชี้ตำแหน่ง `slides[i].field`
2. ข้อความไทยที่ใส่ italic → XML ผลลัพธ์ไม่มี `i="1"` บน run ไทย
3. ทุก run ไทยมี `<a:cs typeface=ฟอนต์ไทย>` และ `lang="th-TH"`
4. ประมาณความพอดี: ข้อความบอลลูน spike ใน Mali → 2 บรรทัด; ข้อความยาวเกิน → error
5. contrast: accent `#FFD84D` เป็นสีตัวอักษรบนพื้นขาว → ถูกสลับเป็นสีพื้น + คำเตือน
6. เว้นวรรคไทย–อังกฤษ: `ใช้Claude` → `ใช้ Claude`
7. build ตัวอย่างทั้ง 3 ไฟล์สำเร็จ

ไม่มี test framework — ใช้ `node:assert` ในไฟล์เดียว (ตามแนวสกิลในโฟลเดอร์ `thai/` ที่ใช้ self-test)

## 12. ความเสี่ยงและกรณีขอบ

| ความเสี่ยง | ผลกระทบ | การรับมือ |
|---|---|---|
| ประมาณความกว้างพลาด (ไทยตัดบรรทัดตามพจนานุกรม ไม่เท่ากัน) | ข้อความล้นใน Slides | เผื่อ 10% + maxLines ต่อช่อง + ตรวจกับ Slides จริงใน M1 |
| Canva ไม่มีฟอนต์บางตัว | ฟอนต์ถูกแทน, เลย์เอาต์ขยับ | ทดสอบใน M5; ระบุใน SKILL.md ว่า Google Slides คือทางที่แนะนำ |
| PowerPoint ไม่มีฟอนต์ในเครื่อง | แสดงฟอนต์อื่น | ขั้นส่งงานบอกลิงก์ติดตั้งฟอนต์; pptxgenjs ฝังฟอนต์ไม่ได้ |
| `npm ci` ต้องมีเน็ตครั้งแรก | ใช้ offline ไม่ได้ | O1: vendor ไฟล์เดียวภายหลัง |
| Local LLM รันคำสั่งไม่ได้/เขียน JSON ผิดบ่อย | build ไม่สำเร็จ | error ระบุวิธีแก้ชัด + ตัวอย่างให้ลอก + ทางเลือกให้ผู้ใช้รันเอง |
| ไฟล์ PNG ใหญ่ | pptx หนัก, Canva จำกัด 1,400 element/300 MB | ผิวกระดาษ ≤ 150 KB/ภาพ, ใช้ภาพพื้นหลังเดียวต่อธีม, สติกเกอร์ ≤ 40 KB |
| ธีม `manga-ink` + สีเอง | ขัดกับความเป็นขาวดำ | `manga-ink` ใช้สีเองเฉพาะไฮไลต์ 1 สี |
| LibreOffice preview ไม่มีฟอนต์ | ภาพ preview ไม่ตรงของจริง | preview เป็นทางเลือกเท่านั้น; ติดตั้งฟอนต์ในเครื่องถ้าต้องการให้ตรง |
| แก้ `sync_skills.py` | กระทบการ sync ทุกสกิล | เปลี่ยนแค่เพิ่มชื่อใน ignore list; รัน sync `--dry-run` ตรวจ |

## 13. Design review (architecture-review)

- **Current shape:** repo มีสกิลแบบ prose + สกิลที่มีสคริปต์ Python stdlib (`diagram-design`, `thai/*`); ยังไม่มีสกิลที่ใช้ Node
- **Pressure points:** (1) dependency Node ใหม่ตัวแรก → sync ต้อง ignore `node_modules`; (2) `build.js` เสี่ยงโตเป็นไฟล์ใหญ่ → แยก `lib/` เมื่อเกิน ~600 บรรทัดเท่านั้น ไม่แยกล่วงหน้า; (3) ข้อมูลฟอนต์ซ้ำกับ `diagram-design` (กฎ Mn = ความกว้างศูนย์) → ยอมซ้ำ เพราะคนละ runtime และสกิลต้องย้ายแยกกันได้
- **Recommended move:** interface เดียวคือ `deck.json → build.js → .pptx`; สไตล์เป็นข้อมูล (JSON) ไม่ใช่โค้ด; เลย์เอาต์เป็นฟังก์ชันที่รับ tokens — เพิ่มสไตล์ไม่ต้องแตะโค้ด
- **Validation:** self-test (ข้อ 11) + ตัวอย่าง 3 ไฟล์เป็น regression suite + ตรวจด้วยตาใน Google Slides ที่ M1

## 14. ที่มาและเครดิต (ใส่ `NOTICE.md`)

แนวคิดจาก: frontend-slides (MIT — fixed stage, density modes, Pin & Paper tokens), sketch-note-ppt (MIT — คอมโพเนนต์ บอลลูน ขีดจำกัดความหนาแน่น), kien-thai (MIT — แนวคิด AI-tells ภาษาไทย), mckinsey-problem-solving-skill (MIT — SCQA/action title), pptx-html-fidelity-audit (Apache-2.0 — ตรวจด้วยเรขาคณิต, ฟอนต์ 3 slot) · dependency: pptxgenjs (MIT) · ภาพ (M3b): Fluent Emoji (Microsoft, MIT), Tabler Icons (MIT), theSVG (repo MIT + ใบอนุญาตรายไอคอนตาม `logos/index.json`; โลโก้เป็นเครื่องหมายการค้าของเจ้าของ ใช้เพื่อระบุเทคโนโลยีเท่านั้น) · **ไม่คัดโค้ดจาก guizang-ppt-skill (AGPL-3.0)** · เขียนโค้ดและ SVG ใหม่ทั้งหมด

## 15. Open items

- **O1** Vendor pptxgenjs เป็นไฟล์เดียว (ต้องอนุญาตให้รัน `npx esbuild`) — ทำหลัง M5 ถ้าต้องการใช้ offline
- **O2** HTML output สำหรับนำเสนอบนเว็บ — นอกขอบเขตเวอร์ชันนี้
- **O3** ดึงสีจากโลโก้อัตโนมัติ — ตอนนี้ agent แปลงคำ/รูปเป็น hex เอง
- **O4** โหมดเอกสารราชการเต็มรูปแบบ (TH Sarabun New, ระยะขอบตามระเบียบ) — `formal` ใช้ Sarabun ไปก่อน

---

# แผน: รองรับ Cursor และ Grok Build ในตัว sync

> Revision note 3 (27 ธ.ค. 2569): `sync full` รอบจริงทำสกิลหาย เพราะตัว sync ลบของเก่าทั้งโฟลเดอร์โดยไม่สำรอง จึงเพิ่มหัวข้อ "กู้ข้อมูลและกันข้อมูลหาย" ท้ายไฟล์ และต้องผ่านก่อนเปิด PR
> Revision note 2: ระหว่างรีวิวพบว่าโฟลเดอร์สกิลที่ไม่มี `SKILL.md` (เหลือแค่ไฟล์ที่ git มองข้าม) ไปทับสกิลที่ติดตั้งไว้ จึงเพิ่มการข้ามและเทสต์
> Revision note 1: หลังรีวิว เพิ่มเงื่อนไขว่าถ้ามีสกิลชุดเก่าในโฟลเดอร์ของ Cursor/Grok ให้อัปเดตแทนการข้าม ไม่งั้นชุดเก่าจะบังชุดใหม่

สถานะ: ส่วน Cursor/Grok เสร็จแล้ว · ส่วนกันข้อมูลหายเสร็จแล้ว merge แล้วใน PR #9 · แยกจาก PR #8 (กฎ WORKLOG)

## Goal
`.\sync` ติดตั้งสกิลให้ Cursor และ Grok Build ได้ และ `.\sync full` ส่งกฎกลางให้ Grok Build ได้ โดยไม่ทำให้สกิลซ้ำ

## ข้อเท็จจริงที่ตรวจแล้ว
| เรื่อง | Cursor 3.36.4 | Grok Build 2.0.25 |
|---|---|---|
| โฟลเดอร์สกิลของตัวเอง | `~/.cursor/skills/` | `~/.grok/skills/` |
| อ่าน `~/.claude/skills/` ด้วย | ใช่ (ปิดได้) | ใช่ (ปิดได้) |
| ค้นโฟลเดอร์ย่อย | ใช่ | ใช่ |
| ชื่อซ้ำกัน | เอกสารไม่ระบุ | ตัวที่ลำดับสูงกว่าชนะ (`.grok` ก่อน `.claude`) |
| `AGENTS.md` ในโปรเจกต์ | อ่าน | อ่าน เมื่อกด trust โฟลเดอร์แล้ว |
| ไฟล์กฎกลางระดับผู้ใช้ | ไม่มี ตั้งใน Customize → Rules เท่านั้น | `~/.grok/rules/*.md` |
| ผลจาก hook ตอนเปิดเซสชันถึงโมเดล | ไม่ยืนยัน | ไม่ถึง |

ที่มา: คู่มือที่ติดตั้งมากับ Grok (`~/.grok/docs/user-guide/08, 10, 12`), docs.grok.com/build/agents-window (cursor.com/docs ส่งต่อมาที่นี่) และ `grok inspect --json`

## Options considered
1. **ไม่แก้โค้ด บอกให้ใช้ `~/.claude/skills` ร่วมกัน** เล็กสุด แต่เครื่องที่ไม่มี Claude Code จะไม่ได้สกิล และกฎกลางไม่ถึง Grok
2. **เพิ่มเป็น provider ปกติ คัดลอกทุกที่** ง่าย แต่ `.\sync all` จะทำให้ Cursor เห็นสกิลซ้ำสองชุด
3. **เพิ่มเป็น provider และข้ามเมื่อเลือก Claude Code ในรอบเดียวกัน** ← เลือก เพราะใช้ได้ทุกเครื่องและไม่ซ้ำ

## Steps
1. `scripts/sync_skills.py`
   - เพิ่ม provider `8` Cursor (`cursor`) และ `9` Grok Build (`grok`, alias `grok-build`)
   - เพิ่มช่อง `reads_claude_skills: bool = False` ใน `ProviderSpec` เป็น `True` เฉพาะสองตัวนี้
   - ใน `sync_skills()`: ถ้า provider นั้นอ่านสกิลของ Claude และ `2` อยู่ใน `provider_keys` และยังไม่มีชุดของตัวเอง ให้ข้าม พร้อม `SyncRecord` แบบ `skipped` ที่บอกเหตุผล ทั้งรอบจริงและ dry-run
   - โหมด `full`: ถ้าเลือก Grok Build ให้คัดลอก `AGENTS.md` ไป `~/.grok/rules/global_agents.md` ใช้โค้ดคัดลอกกฎร่วมกับ Antigravity ไม่เขียนซ้ำ
   - `sync_antigravity_extras` ต้องทำงานเหมือนเดิมทุกอย่าง
2. `tests/test_providers.py` ไฟล์ใหม่ที่ไม่ต้องใช้ PySide6 ใช้ `home_dir=tmp_path` เท่านั้น
3. เอกสาร: `README.md` และ `docs/SYNC_SKILLS_GUIDE.md` (ตาราง provider, จำนวน 7 → 9, หมายเหตุเรื่องข้าม, วิธีใส่กฎใน Cursor เอง, Grok ต้อง trust โฟลเดอร์)

ไม่ทำในรอบนี้: hook ของ Cursor/Grok, เฟส 1 ของ Claude Code, ขึ้นเวอร์ชันหรือออก release

## Risks / edge cases
- เลือกแค่ `cursor` หรือ `grok` ต้องติดตั้งจริง ไม่ข้าม
- ข้ามแล้วต้องไม่สร้างโฟลเดอร์ `~/.cursor/skills` หรือ `~/.grok/skills`
- ข้ามไม่ใช่ความล้มเหลว exit code ต้องเป็น 0
- ข้ามสกิลแล้ว กฎกลางของ Grok ยังต้องถูกเขียนในโหมด full
- dry-run ต้องไม่เขียนอะไรเลย
- หมายเลข provider 1–7 ต้องไม่เปลี่ยน
- GUI วนจาก `PROVIDERS` อยู่แล้ว ต้องเปิดได้และตารางมี 9 คอลัมน์

## Verification (รายการตรวจ)
- [x] `python -m pytest tests/test_providers.py -q` ผ่านโดยไม่มี PySide6
- [x] เทสต์ GUI เดิมผ่านทั้งหมดเมื่อมี PySide6
- [x] `python scripts/sync_skills.py all --dry-run` และ `full --dry-run` จบด้วย 0
- [x] ซิงค์จริงลง home ชั่วคราว แล้วดูไฟล์: เลือกคู่กับ Claude, เลือกเดี่ยว, และโหมด full
- [x] ชี้ Grok ตัวจริงไปที่ `GROK_HOME` ชั่วคราว แล้ว `grok inspect` เห็นสกิลและกฎกลาง
- [x] home จริงของผู้ใช้ไม่ถูกแก้
- [x] ผู้รีวิวอ่าน diff ทั้งหมดเอง ไม่เชื่อรายงานของผู้เขียนอย่างเดียว

## กู้ข้อมูลและกันข้อมูลหาย (Revision 3)

### อะไรหาย และหลักฐาน
| ของที่หาย | รุ่นก่อนหาย | แหล่งกู้ |
|---|---|---|
| `slide-deck` ใน Claude Code | รุ่นมีตัวการ์ตูน 578 ไฟล์ | `feat/slide-deck-characters` |
| `slide-deck` ในอีก 6 เครื่องมือ | รุ่น 520 ไฟล์ | `fix/backfill-slide-deck-productivity` (กู้แล้ว) |
| `productivity/SKILL.md` ทั้ง 7 เครื่องมือ | ตรงกับ git | branch เดียวกัน (กู้แล้ว) |

สกิลร่างวิดีโอ 2 ตัวไม่ได้ติดตั้งใน Claude Code อยู่ก่อนแล้ว จึงไม่นับว่าหาย

### Options considered
1. **ไม่ยอมทับถ้าของติดตั้งมีไฟล์มากกว่า** ปลอดภัย แต่ลบหรือเปลี่ยนชื่อสกิลใน repo แล้วจะซิงค์ไม่ได้อีก
2. **สำรองทั้งโฟลเดอร์ทุกครั้ง** ง่าย แต่เปลืองที่ (`slide-deck` 520 ไฟล์ × 7 ทุกรอบ)
3. **สำรองเฉพาะไฟล์ที่จะหายหรือถูกเขียนทับด้วยเนื้อหาอื่น** ← เลือก กู้ได้ทุกกรณีและเล็ก

### Steps
1. กู้ `slide-deck` ใน `~/.claude/skills` เป็นรุ่น 578 ไฟล์ โดยไม่แตะ `node_modules`
2. ก่อนแทนโฟลเดอร์เดิม คัดลอกไฟล์ที่จะหายหรือเนื้อหาเปลี่ยนไป `~/.skill-agents-backup/<วันเวลา>/<provider>/<skill>/` (อยู่นอกโฟลเดอร์สกิล เพราะบางเครื่องมือค้นโฟลเดอร์ย่อย) ถ้าสำรองไม่สำเร็จห้ามแตะของเดิม
3. ถ้าของติดตั้งมี `SKILL.md` ที่ชั้นบนสุด แต่ต้นทางไม่มี ให้ข้าม (กรณี `productivity`)
4. โหมด full สำรองไฟล์กฎกลางและ agents ที่เนื้อหาต่างก่อนทับด้วย (เจอตอนรีวิวรอบแรก)
5. dry-run บอกจำนวนไฟล์ที่จะถูกสำรอง และไม่เขียนอะไร
6. เทสต์และเอกสาร

### Verification
- [x] ไฟล์ติดตั้งทั้ง 7 เครื่องมือตรงกับ git ทุกไฟล์ และสร้างสไลด์ที่มีตัวการ์ตูนได้
- [x] เทสต์ใหม่พังก่อนแก้และผ่านหลังแก้
- [x] จำลองเหตุการณ์จริงด้วยสำเนาของติดตั้งใน home ชั่วคราว: ไม่มีไฟล์ไหนหายโดยไม่มีสำรอง
- [x] ซิงค์ซ้ำรอบสองโดยไม่มีอะไรเปลี่ยน ต้องไม่สร้างไฟล์สำรอง
- [x] เทสต์ทั้งหมด (รวม GUI) และ dry-run ผ่าน
- [x] home จริงไม่ถูกแก้โดยเทสต์
- [x] CI บน PR ผ่าน

---

# แผน: ปิด PR ที่เหลือ

> Revision note 1 (27 ธ.ค. 2569): ทดสอบกฎ WORKLOG (PR #8) ข้าม session และข้ามเครื่องมือแล้ว พบว่าโมเดลเล็กไม่เขียน log เมื่อ commit งานไปแล้วหรือติดปัญหาก่อนเริ่มแก้ จึงเพิ่มข้อตรวจก่อนจบคำตอบ
>
> Revision note 2 (27 ธ.ค. 2569): merge #7, #5, #1, #4 แล้ว ผู้ใช้ให้พัก #6 ไว้ก่อน และให้ทดสอบกฎ WORKLOG กับหลายโมเดล พร้อมส่งกฎให้ถึงทุกเครื่องมือ (ดูหัวข้อถัดไป)
>
> Revision note 3 (28 ธ.ค. 2569): merge #8 รัน `sync full` จาก `main` และออก release v1.1.0 แล้ว เหลือ #6 ที่พักไว้

ลำดับ: #8 → #7 → #5 → #1 → #6 → #4 → `sync full` จาก `main` → release v1.1.0 (ถามผู้ใช้ก่อน)

- [x] #8 กฎ WORKLOG: ผลทดสอบอยู่ใน `docs/benchmarks/WORKLOG_RULE_BENCHMARK.md`
- [x] #7 ตัวการ์ตูนและฟอนต์ 17 แบบ
- [x] #5 `clarify-intent`: ย้ายไป `skills/clarify-intent/` แล้ว
- [x] #1 `diagram-design`: ย้ายไป `skills/diagram-design/` แล้ว
- [ ] #6 สกิลวิดีโอ: พักไว้ ผู้ใช้ยังทำไม่เสร็จ
- [x] #4 เวอร์ชัน 1.1.0
- [x] `sync full` จาก `main`
- [x] release v1.1.0

## ส่งกฎ WORKLOG ให้ถึงทุกเครื่องมือ (PR #8)

เดิม `sync full` ส่งกฎให้แค่ Antigravity กับ Grok และ Antigravity ทิ้งไฟล์ของเราเงียบ ๆ เพราะไม่มี `trigger:` ที่หัวไฟล์

- Antigravity และ Grok ได้ `AGENTS.md` ทั้งไฟล์ (Antigravity เพิ่มหัว `trigger: always_on`)
- Claude Code และ Cursor ได้เฉพาะหัวข้อ Work log เป็นไฟล์แยก
- Codex, OpenCode, Qwen และ ZCode ได้หัวข้อ Work log ในบล็อกที่มีเครื่องหมาย ข้อความเดิมของผู้ใช้อยู่ครบ
- LM Studio ไม่มีไฟล์กฎกลาง · Gemini CLI ไม่รับบัญชีนี้แล้ว จึงไม่เพิ่ม
- หลังติดตั้งจริง Claude Code, Antigravity และ Grok ทำตามกฎแล้ว (ลองเครื่องมือละ 1 งาน)
- ยังไม่ได้พิสูจน์ในเครื่องนี้: Codex, Cursor, Qwen และ ZCode (ยึดตามเอกสาร)
