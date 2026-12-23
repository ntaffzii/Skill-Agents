---
name: thai-affiliate-video
description: สร้างและตัดต่อวิดีโอขายของ Affiliate แนวตั้ง 9:16 (TikTok Shop / Shopee Video) จากรูปสินค้าจริง ด้วย Nano Banana + Google Flow + Remotion + FFmpeg พร้อมกฎวางข้อความแบบ Minimal Floating (ฟอนต์ Kanit คลีนอ่านง่าย). Trigger on "ทำคลิปขายของ", "ทำคลิป affiliate", "ทำคลิป TikTok Shop", "ทำคลิป Shopee Video", "ตัดต่อคลิปสินค้า 9:16", "เปลี่ยนฉากรูปสินค้า", "product video ad 9:16". Do NOT use for editing directly inside desktop NLEs like Adobe Premiere Pro, DaVinci Resolve, or CapCut (use `nle-video-editing` instead).
---

# Thai Affiliate Video (Draft)

## Overview & One Main Job
แปลง **รูปสินค้าจริง + ข้อมูลสินค้า** ให้เป็นคลิปขายของ Affiliate แนวตั้ง `9:16` (`1080×1920`, `30fps`) พร้อมโพสต์บน TikTok Shop / Shopee Video โดยเน้นงบต่ำ/ฟรี ภาพสมจริง และข้อความ **Minimal Floating** ที่อ่านง่ายไม่บังสินค้า

## Before You Start (Quick Intake)
ถามเฉพาะข้อมูลที่ขาด (ไม่เกิน 2 ข้อ):
1. **รูปสินค้าจริง** (หน้า/หลัง หรือรายละเอียดกลไกฝา/หัวกดจริง)
2. **โหมดเสียง (ให้ผู้ใช้เลือกเองได้ — ค่าเริ่มต้นคือ `edge-tts` ฟรี):**
   - **ค่าเริ่มต้นอัตโนมัติ (Default — ฟรี, ไม่ต้องตั้งค่า):** **`edge-tts`** (`th-TH-NiwatNeural` เสียงชาย / `th-TH-PremwadeeNeural` เสียงหญิง) + ซับสั้น 1–2 บรรทัด — **ให้ผู้ใช้เลือกเองได้ถ้าต้องการเสียงแบบอื่น แต่หากผู้ใช้ไม่ระบุ/ไม่เลือกเลย ให้ใช้ `edge-tts` อัตโนมัติทันที**
   - **ทางเลือกอื่น (เมื่อผู้ใช้เลือกเอง):**
     - **โหมด A — ไม่มีเสียงคน:** แอมเบียนต์จากคลิป + SFX ตัดต่อ + เติมเพลงแพลตฟอร์มตอนโพสต์
     - **โหมด B2 — อัดเสียงเอง / โคลนเสียงตัวเองในเครื่อง (เช่น F5-TTS Thai / OpenJaiTTS):** ใช้เสียงอ้างอิงของผู้ใช้บนเครื่องเอง (ฟรี — ดูแนวทางจูนในหัวข้อ Voice Engine Policy ด้านล่าง)
     - **โหมด B3 — เสียง AI เสียเงิน (เช่น ElevenLabs MCP / Botnoi):** เช็ก `account_get_usage` + `estimate_only: true` และขออนุมัติก่อนเจนจริงทุกครั้ง (แผน Free ของ ElevenLabs ไม่มี Commercial License)

## Workflow (5 Steps)

1. **Research & Fact-Check**
   - บันทึกรูปต้นฉบับไว้ที่ `products/<slug>/raw/`
   - ค้นข้อมูลสินค้าจริง (ขนาด, สเปก/โน้ตกลิ่น, วิธีใช้จริง, ช่วงราคาตลาดไทย)
   - ห้ามแต่งราคาตายตัวหรือเคลมเกินจริง ถ้าผู้ใช้ยังไม่ยืนยันราคาขายปัจจุบัน ให้ใช้ช่วงราคาโดยประมาณหรือ `เช็กราคาโปรในตะกร้า`

2. **Clean 9:16 Product Scenes via Nano Banana (`image-generator`)**
   - **Windows/Subagent note:** copy รูปอ้างอิงออกจาก dot-folder (เช่น `.user_uploaded`) ไปไว้ path ปกติก่อนส่งให้ `image-generator`
   - คงรูปร่าง สี ฝา และข้อความฉลากจริงให้คมชัด 100%
   - สร้าง 3 มุมหลักแนวตั้ง `9:16`:
     - `hero` — วางสินค้าช่วงล่าง เว้นพื้นที่ว่างด้านบนสำหรับ Hook
     - `lifestyle` — ฉากใช้งานจริงที่สื่ออารมณ์จุดขาย
     - `closeup` — โคลสอัพเน้นรายละเอียด เว้นช่วงบน/ล่างสำหรับ CTA
   - เปิดดูภาพทุกใบด้วย `read_file` เพื่อเช็กว่าฉลาก/ตัวหนังสือไม่เพี้ยนก่อนนำไปใช้ต่อ

3. **Real-Motion Prompts for Google Flow (Veo / Omni)**
   - แนะนำโมเดลตามลักษณะช็อต:
     - **`Veo 3.1 - Lite`** (~10 เครดิต/คลิป, ตายตัว 4/6/8 วิ) — ช็อตนิ่ง/ขยับละมุน (แสงเงา, ใบไม้ไหว, slow push-in)
     - **`Omni 1.2 Flash`** (~24 เครดิต+, ยืดหยุ่น 3–15 วิ) — ช็อตมือจับ/หมุนขวด/การเคลื่อนไหวซับซ้อน
   - บังคับระบุใน Prompt ทุกครั้ง:
     - `9:16`, First Frame จากภาพข้อ 2, คงฉลากจริงเป๊ะ
     - **กฎ 1 Action ต่อ 1 ช็อต (สำคัญมาก):** อย่าสั่งหลายกริยาใน 4–5 วิ (เช่น "หมุนฝา + วางฝา + เท + ทา") เพราะ AI จะลัดขั้นตอน (เช่น ฝายังปิดอยู่แต่มีหยดออยล์) — ถ้าต้องการโชว์เปิดขวด/เทใช้จริง ให้เริ่มจากภาพนิ่งที่**เปิดฝาไว้แล้ว**หรือแยกเป็นช็อตสั้นทีละกริยา
     - **กลไกบรรจุภัณฑ์จริง** (เช่น ฝาเกลียวเปิดเท ไม่มีหลอดหยด/หัวสเปรย์/ลูกกลิ้ง)
     - เสียง SFX/ambient เท่านั้น + `NO speech, NO human voices, NO talking, NO text overlays`
   - ให้ผู้ใช้กด Generate เองด้วยโควตาฟรีของ Google Flow แล้วนำ `.mp4` มาวางใน `in/`

4. **Edit & Render in Remotion + FFmpeg**
   - **Windows PowerShell:** เรียก `npm.cmd` / `npx.cmd` และ `.venv\Scripts\python.exe` โดยตรง (หลีกเลี่ยง `.ps1` ที่ติด execution policy)
   - **QA คลิป AI ก่อนตัดต่อ:** ดึงเฟรมต้น/กลาง/ท้ายของคลิป Flow มาดูด้วย `read_file` — หากมีจุดหลุด (เช่น ฝาปิดอยู่แต่มีหยดออยล์) ให้ตัดเอาเฉพาะช่วงที่ใช้ได้หรือซูมครอปเลี่ยงจุดหลุด
   - **บาลานซ์เสียงก่อนประกอบ:**
     - โหมด A (ไม่มีเสียงคน): ปรับแอมเบียนต์แต่ละคลิปให้เสมอกันที่ราว `-20 LUFS`
     - โหมด B (มีเสียงพากย์): ปรับเสียงพากย์ที่ `-14 LUFS` และรองพื้นด้วย **Seamless Non-Repeating Warm Room-Tone** (ห้ามใช้ `-stream_loop` กับคลิป AI สั้น 4 วินาทีเป็นเสียงพื้นหลัง เพราะจะเกิดช่วงเงียบขาดหายและเสียงกระตุกทุกๆ 4 วิ):
       - สร้าง room-tone ต่อเนื่องยาวเท่าคลิป+เผื่อท้ายด้วย FFmpeg `anoisesrc=color=pink` ผ่าน `highpass=f=120, lowpass=f=2400` และ `loudnorm=I=-31:TP=-9:LRA=5` (ได้ระดับ `-30` ถึง `-32 LUFS` ต่อเนื่องตลอดคลิป พร้อม fade-out `22f` ท้ายคลิป)
       - ใส่ SFX เฉพาะจุดสำคัญ **1–2 ครั้งต่อคลิป** เท่านั้น (เช่น เสียงคลิกเบาๆ 1 ครั้ง + เสียงวิ้งช่วงท้าย 1 ครั้ง ที่ `volume: 0.22–0.28` บนไฟล์ SFX ที่ peak-normalize ราว `-5 dB`) — ห้ามใส่เสียง whoosh ซ้ำทุกจุดตัด
       - หากใช้ **ElevenLabs MCP** ให้ดาวน์โหลดไฟล์เสียงจาก signed URL เก็บลงโปรเจกต์ทันที (ลิงก์หมดอายุใน ~2 ชม.) และเช็ก `ffprobe` เพื่อปรับ `atempo`/timing ซับให้ตรงความยาวจริง
   - **กฎความเร็วภาพคลิป AI (`playbackRate ≥ 0.82`):** ห้ามยืดคลิป AI `30fps` ให้ช้ากว่า `0.82x` (ต่ำกว่านั้นจะดูอืด/เฟรมซ้ำไม่สมจริง) — ถ้าเสียงพูดยาวกว่าฟุตเทจรวม ให้กระชับสคริปต์, บีบช่วงเงียบค้างกลางประโยค, หรือเพิ่มช็อต B-roll แทน
   - **กฎกันตัดหางเสียงใน Remotion:** ตั้ง `voiceFrames` เท่ากับความยาวคลิปเต็ม (`durationInFrames`) และต่อ silence ปิดท้าย `0.15s` ในไฟล์เสียงพากย์ เพื่อไม่ให้ `<Sequence>` ตัดพยางค์จบ (`"ครับ"`/`"ค่ะ"`)
   - ซ้อนข้อความตามกฎ **Video-Adaptive Ultra-Minimal Typography & Subtitles** ด้านล่าง

5. **Visual & Audio QA**
   - `ffprobe` ตรวจ `1080×1920`, `duration`, `video` + `audio` streams
   - `ffmpeg -af volumedetect` / `loudnorm=print_format=json` เช็กความดังไม่เบาไปและไม่ clip (peak ไม่เกิน `-1 dB`)
   - ดึงเฟรม PNG ทุกช็อตมาเปิดตรวจด้วย `read_file` ยืนยันว่าข้อความอ่านชัดและไม่บังฉลากสินค้า

## Realistic AI Video Prompt Blueprint (สูตร Prompt สั่ง AI ให้สมจริง ไม่ดู AI)

**โครงสร้าง 6 บล็อก (เรียงตามนี้ทุกช็อต):**
1. **`[Format & Camera Aesthetic]`** — `Vertical 9:16 candid product video, authentic smartphone-camera aesthetic, subtle handheld micro-motion`
2. **`[Product & Label Lock]`** — บรรยายรูปทรง วัสดุ ฝา สี และข้อความฉลากจริง + `completely unchanged and crisp`
3. **`[1 Single Physical Action]`** — **บังคับ 1 กริยาต่อ 1 ช็อต** (เช่น ค่อยๆ push-in, มือหยิบขวดขึ้นเอียงรับแสง, หรือนิ้วแตะหยดออยล์บนข้อมือ) ห้ามสั่งหลายกริยาต่อเนื่องใน 4–5 วิ
4. **`[Natural Light & Micro-Environment]`** — `natural morning window daylight, soft botanical shadows, realistic skin/surface micro-texture` (เลี่ยงคำโฆษณาหลอกตาอย่าง `hyperrealistic`, `8K CGI`, `ultra-glossy`)
5. **`[Realistic Foley/Ambient SFX]`** — เสียงธรรมชาติเบาๆ ที่ตรงกับการกระทำ (เช่น ปลายนิ้วสัมผัสแก้วฝ้า, ผ้าลินินไหว, ลมเบาๆ)
6. **`[Hard Negative Guardrails]`** — ระบุสิ่งที่ไม่มีบนบรรจุภัณฑ์จริง (`no dropper, no pipette, no spray nozzle, no roller`) + ปิดท้ายทุกครั้งด้วย `NO speech, NO human voices, NO talking, NO music, NO text overlays, NO warped labels.`

**กฎจังหวะกล้อง (Natural Camera Motion Mix — สลับนิ่งบ้าง สั่นมือถือบ้าง):**
- **ช็อตโชว์แพ็ก / สินค้า / ช็อตจบ (`Hero`, `Ending`):** ใช้กล้องนิ่งหรือเคลื่อนช้าเนียน (`steady camera, slow smooth push-in or pull-back`) เพื่อให้อ่านฉลากชัดและพักสายตา
- **ช็อตมือจับ / สาธิตการใช้งานจริง / POV (`Hand`, `POV`, `Usage`):** ใช้กล้องถือมือสั่นธรรมชาติ (`organic handheld smartphone micro-shake, subtle natural breathing sway`) เพื่อให้ดูเหมือนคนรีวิวจริง ไม่แข็งแบบ AI/CGI
- **เทคนิคเสริมใน Remotion:** หากคลิปที่เจนได้นิ่งทื่อเกินไปในช็อต POV/Usage สามารถเติม subtle organic handheld sway เบาๆ (`2–4px` smooth drift + `~0.2°` micro-roll, `scale: 1.03` กันขอบดำ) เฉพาะช็อตนั้น เพื่อให้ทั้งคลิปมีจังหวะ **นิ่ง ↔ สั่นธรรมชาติ** สลับกัน

**แม่แบบภาษาอังกฤษ 3 ช็อต (ก๊อปปี้แก้เฉพาะ `[...]`):**

- **Shot 1 — Hero / Establishing (`Veo 3.1 - Lite`, 4–5 วิ)**
  ```text
  Vertical 9:16 candid product video, authentic smartphone-camera aesthetic. Keep the exact [material/shape/color bottle or product] with [cap type] and "[exact label text]" label completely unchanged and crisp. Camera performs one slow, steady push-in toward the product on [surface] while soft natural morning window daylight and gentle leaf shadows subtly drift across the [background wall]. Realistic surface micro-texture, natural depth of field. Subtle ambient foley: soft morning breeze and faint [material] resonance. No [wrong packaging parts]. NO speech, NO human voices, NO talking, NO music, NO text overlays, NO warped labels.
  ```
- **Shot 2 — Human Hand / POV Scale (`Omni 1.2 Flash` หรือ `Veo 3.1 - Lite`, 4–8 วิ · 1 Action)**
  ```text
  Vertical 9:16 candid POV product video, authentic smartphone-camera aesthetic with organic handheld smartphone micro-shake and subtle natural breathing sway. Keep the exact [product description + size] and "[exact label text]" text faithful and unchanged. A natural hand enters gently from the side and performs one smooth action: lifts the compact product off the [surface] and tilts it slightly toward natural morning window light to show real scale and texture. Realistic skin texture and natural shadows. Subtle ambient foley of fingertips brushing [material]. No [wrong packaging parts]. NO speech, NO human voices, NO talking, NO music, NO text overlays, NO warped labels.
  ```
- **Shot 3 — Macro Texture / Usage Close-Up (4–5 วิ · เริ่มจากภาพนิ่งที่เปิดฝาแล้ว หรือครอปเฉพาะผิว/เนื้อสัมผัส)**
  ```text
  Vertical 9:16 macro close-up video, authentic smartphone-camera aesthetic (mostly steady macro with very subtle natural handheld micro-drift). Tight focus strictly on [skin area / application surface] in warm natural window daylight, with the product softly out of focus in the background (already open or cap out of frame; no cap-opening action, no [wrong packaging parts]). A single small amount of [texture description, e.g. clear pale oil / light cream] rests on the skin; fingertips gently pat it in one slow smooth motion. Realistic skin micro-texture, natural specular sheen. Subtle soft skin-and-morning-ambience foley. NO speech, NO human voices, NO talking, NO music, NO text overlays, NO warped labels.
  ```

## Video-Adaptive Ultra-Minimal Typography & Subtitles (บังคับใช้ทุกคลิป)
- **ไม่เน้นข้อความประดับเยอะ:** ห้ามใส่การ์ด/กรอบซ้อนหลายชั้น (ไม่มีการ์ด 3 ชั้น + ป้ายบน + ซับล่างพร้อมกัน) — ปล่อยให้**ภาพเคลื่อนไหว + ซับคำพูด**เล่าเรื่องเป็นหลัก และ**ปรับสี/ตำแหน่ง/เงาตามโทนแสงของแต่ละคลิป**
- **Micro Callout กลางคลิป (2–4 คำลอยคลีนๆ):** ใส่คำสั้นๆ 1 บรรทัด ไม่มีกรอบ ขนาด **`60–66px`** ในแต่ละช็อต (เช่น `กลิ่นแป้งเด็ก · ไม่ฉุน`, `เนื้อออยล์ใส`) เพื่อให้คนดูแบบปิดเสียงจับจุดขายได้ทันทีโดยไม่แย่งสายตากับซับล่าง
- **สีไฮไลท์ตามสินค้า แต่ความอ่านง่ายต้องมาก่อน (Contrast-First Brand-Matched Accent):** สามารถดึงสีไฮไลท์จากสีเด่นบนแพ็กเกจ/ฉลากสินค้าจริงได้ **ห้ามใช้สีอ่อน/พาสเทล/เหลืองสว่างบนพื้นหลังสว่าง หรือสีเข้มบนพื้นหลังมืด** — หากสีแบรนด์ตัดกับพื้นหลังไม่พอ (ตั้งเป้าคอนทราสต์ `≥ 4.5:1`) ให้ปรับเฉดเข้ม/สว่างขึ้น หรือสลับไปใช้สีขาว/เทาเข้มพร้อมเงาบางทันที และตรวจยืนยันด้วยเฟรม PNG ทุกครั้ง
- **ห้ามวาดปุ่ม CTA ปลอมแบบแบนเนอร์/เว็บไซต์:** ปุ่มตะกร้าของแพลตฟอร์มมีอยู่แล้ว การวาดปุ่มหลอกกดไม่ได้ทำให้คลิปดูเหมือน AI — ให้ใช้**เสียงพูดชวนซื้อ** (โหมด B) หรือ**ซับ 1–2 บรรทัดแบบเป็นกลาง** (โหมด A) โดยไม่เจาะจงตำแหน่งตะกร้าซ้าย/ขวา เพื่อรีโพสต์ข้าม TikTok Shop, Shopee Video, Reels, Shorts ได้ทันที
- **ลายน้ำลิขสิทธิ์ (Watermark — เขียนเป็นกลาง ไม่ล็อกชื่อช่อง):** รับพารามิเตอร์ `watermarkText` (เช่น `@<handle>` หรือชื่อแบรนด์) หรือ `watermarkImage` (โลโก้ PNG โปร่งใส) ขนาด **`34–38px`** วางตำแหน่ง**กึ่งกลาง/ข้างตัวสินค้า (`opacity: 0.22–0.28`)** พร้อมเงาบาง เพื่อกันดูดคลิปและกัน crop ขอบออกได้จริง โดยไม่บังฉลากสินค้า
- **ฟอนต์หลัก:** **Kanit** (`@remotion/google-fonts/Kanit`, `weights: ["500", "600", "700"]`, `subsets: ["thai", "latin"]`, `lineHeight: 1.30`) — ทางเลือกหรู/มินิมอล: **Prompt**
- **ซับไทย/คำพูด (โหมด B — Dynamic 1-Line Pop-Up Pill):**
  - แสดงทีละวลี **1 บรรทัด** (`Kanit 46px`, `fontWeight: 600`, `lineHeight: 1.28`, `whiteSpace: "nowrap"`) ตัวขาวบน**พื้นหลังสีดำ/เทาเข้มโปร่ง** (`rgba(24, 24, 28, 0.84)`, `borderRadius: 14px`, `padding: "12px 26px"`) พร้อมแอนิเมชันป๊อปอัปนุ่มๆ (`4f` fade/slide/scale in, `3f` fade out)
  - **ซ่อนอัตโนมัติ** ระหว่างช่วงเว้นหายใจและช่วงท้ายคลิปหลังจบคำสุดท้าย (`~0.08s` หลังพยางค์จบ) เพื่อไม่ให้กล่องซับค้างทับฉากจบ
  - **ห้าม** แบ่งเวลาซับตามสัดส่วนจำนวนตัวอักษร (คลาดเคลื่อนได้ถึง `±0.5–0.7s`) — ให้ใช้สคริปต์กลาง **`scripts/align_captions_auto.py`** ที่แนบมากับสกิลนี้ (`faster-whisper` `word_timestamps=True` บน `float32` numpy audio + phonetic-folded `SequenceMatcher` แบบ `b.size >= 2` + จับช่วงเงียบ RMS/Whisper อัตโนมัติ, รองรับทั้งแบบใส่/ไม่ใส่ `--cues-json`)
  - **รักษาคำพูดจริงให้ครบถ้วน:** อย่าตัดคำจบหรือคำขยายที่มีในเสียงพูดออก (เช่น `"ใช้นาน"`, `"ใส่กระเป๋า"`) โดยคุมความยาวแต่ละวลีให้ไม่เกิน `~30` ตัวอักษรเพื่อให้พอดี 1 บรรทัดเสมอ
- **ห้ามใส่แถบ progress bar ด้านบน** (คงเฟรมให้คลีนเหมือนโฆษณาจริง)
- **Safe Zone 9:16:** `y: 235–1520px`, `left ≥ 80px`, `right ≥ 110px`, ห้ามบังฉลากสินค้า

## Natural Conversational Thai Scriptwriting (ภาษาพูดเหมือนคนจริง)
- **คุมคำลงท้าย "ครับ/ค่ะ" ไม่เกิน 0–1 ครั้งต่อคลิป:** วางเฉพาะประโยคปิดท้าย (หรือตัดออกหมดในโทนเพื่อนเล่า) ไม่ลงท้ายทุกประโยค ใช้คำเชื่อมธรรมชาติแทน เช่น `เลย`, `นะ`, `จริง`, `มาก`, `สุดๆ`
- **ประโยคสั้น จังหวะหายใจจริง:** 1 ท่อนไม่เกิน `10–14` คำ เปิด Hook ด้วย pain point ตรงๆ (`ใครคอมร้อน...`, `ใครชอบกลิ่นสะอาด...`) เลี่ยงภาษาเขียนหรือภาษาแปลแข็งๆ
- **Code-switching (ไทยปนอังกฤษ) ตามที่คนไทยพูดจริง:** ใช้ `CPU`, `10 ml`, `79 W/m-k`, `ซิงก์ทองแดง` ไม่ฝืนแปลไทยทั้งหมด
- **แยกข้อความ TTS กับซับบนจอเมื่อจำเป็น:** ในไฟล์สคริปต์ส่งให้ TTS (`edge-tts`) สามารถเขียนคำอ่านไทยสำหรับตัวเลข/หน่วยที่อ่านเพี้ยนง่าย (เช่น `เจ็ดสิบเก้าวัตต์`) แต่บนซับจอแสดงรูปแบบอ่านไว (`79 W/m-k`)
- **จูนจังหวะเสียงฟรี (`edge-tts`):** ปรับ **`--rate="+2%"` ถึง `"+6%"`** (ค่าเริ่มต้นที่แนะนำคือ **`+4%`**, `--pitch="+2Hz"` หากต้องการโทนสดใสขึ้น) เพื่อให้ความเร็วการพูดเป็นธรรมชาติ (~`18.5–19.6s` สำหรับสคริปต์ 4 ท่อน เข้ากับคัท AI `0.88x–0.94x`) — หลีกเลี่ยง `+12%` ขึ้นไปที่ทำให้ฟังเร่งเกินไป และตัดช่องไฟยาวด้วย FFmpeg `silenceremove` เฉพาะเมื่อจำเป็น

### Voice Engine Policy & Optional Local Voice Cloning Guide
- **นโยบายเลือกเสียง (บังคับ):** ใช้ **`edge-tts` เป็นค่าเริ่มต้นอัตโนมัติ** เสมอ (ฟรี, ใช้งานได้ทันที ไม่ต้องตั้งค่า) — ถาม/แจ้งตัวเลือกให้ผู้ใช้เลือกเองได้ (ไม่มีเสียงคน, อัดเสียงเอง, โคลนเสียงตัวเองในเครื่อง, หรือ AI เสียเงินอย่าง ElevenLabs/Botnoi) และ**หากผู้ใช้ไม่ระบุหรือไม่ได้เลือก ให้ใช้ `edge-tts` อัตโนมัติทันที**
- **แนวทางจูนกรณีผู้ใช้เลือกโคลนเสียงตัวเองในเครื่อง (Optional — เช่น F5-TTS Thai / OpenJaiTTS):**
  - **Phonetic cleanup ก่อนส่งสังเคราะห์:** แทนคำไม้ยมก (`ๆ`) หรือคำซ้ำที่ทำให้โมเดลติดอ่าง (`สุดๆ → ที่สุด`, `สะอาดๆ → สะอาดสดชื่น`, `อ่อนๆ → อ่อนโยน`), ตัดตัวการันต์เงียบ/แก้รูปเขียนให้ตรงเสียงอ่านไทยและวรรณยุกต์จริง (เช่น **`วัตต์ → หวัด`** เสียงเอก `/wat̚˨˩/` เพื่อไม่ให้โมเดลอ่านเป็น `"วัด"` เสียงตรี `/wat̚˦˥/`, และ **`สแตนเลส →  สะแตนเลด`** เว้นวรรคหน้าหนึ่งช่องกันกลืนเสียงควบกล้ำ `สต-`), ใช้ native `speed ≈ 0.95` และเติม trailing pause pad `" . . "` กันโมเดลตัดพยางค์สุดท้าย
  - **ความเป็นส่วนตัวของไฟล์เสียง:** เก็บไฟล์เสียงอ้างอิงและไฟล์เสียงโคลนไว้บนเครื่องผู้ใช้เท่านั้น **ห้าม commit ขึ้น Git repository** (ตั้งกฎ `.gitignore` กันโฟลเดอร์ `my_voice*/`, `voice_ref*/` และไฟล์เสียง/วิดีโอ `.wav/.mp3/.m4a/.flac/.mp4` ไว้เสมอ)
  - **ต่อเสียงแบบ Zero-Tail-Clip ด้วย Python (หลีกเลี่ยง PowerShell Math):**
    - ตัดเฉพาะความเงียบหัวไฟล์ (`atrim=start=...` เก็บ `head_pad ≈ 0.06s`) — **ห้าม** ใช้ `areverse,silenceremove` กับท้ายไฟล์เพราะจะกินพยางค์จบ
    - บีบเฉพาะช่วงเงียบค้างกลางประโยคที่ยาวเกิน `0.28s` (`-46 dB`) ให้เหลือ `0.18s` ด้วย crossfade `10ms` เพื่อให้จังหวะกระชับไม่ขาดตอน
    - คำนวณ `afade` ทศนิยมแท้ `0.015s` ใน Python *(ระวังบั๊ก PowerShell 5.1 ที่ `[math]::Max(0, $float)` ปัดเป็น `Int32` จนตัดท้ายเสียงหาย)*, ต่อ silence ปิดท้าย `0.15s`, และปรับความดังแบบ 2-pass linear `loudnorm`
    - **Tail QA Gate บังคับก่อนเรนเดอร์จริง:** ตรวจ RMS ช่วง `0.5s` ก่อน silence ท้ายคลิปต้อง `> -28 dB` และเช็กด้วย `faster-whisper` (`word_timestamps=True`) บนไฟล์ MP4 ตัวจบว่าคำลงท้าย (`"ครับ"`/`"ค่ะ"`) อยู่ครบ 100%

## Thai Compliance Rules
- **ไม่เคลมเกินจริง:** ระวังสินค้ามี อย. (เครื่องสำอาง/อาหารเสริม) ห้ามการันตีผลลัพธ์ทางการแพทย์หรือสร้างรีวิวปลอม
- **ราคา:** ไม่แต่งราคาตายตัวถ้าผู้ใช้ยังไม่ยืนยัน
- **ป้าย AI & เพลง:** แจ้งผู้ใช้ให้ติดป้าย **AI-generated** เมื่อใช้ฉาก/วิดีโอ/เสียง AI และใช้เพลงจาก Commercial Music Library ของแพลตฟอร์มตอนโพสต์

## Stop Conditions
- **ห้าม** หักเครดิตเสียเงิน (Kling AI / paid API) โดยไม่แสดงค่าที่จะส่งและได้รับอนุมัติจากผู้ใช้ก่อน
- **ห้าม** ข้ามการตรวจเฟรม PNG ด้วยสายตาทั้งหลังสร้างภาพ Nano Banana, หลังได้คลิป Google Flow, และหลังเรนเดอร์ MP4 ตัวจบ
- **ห้าม** แก้ global config หรือ `mcp_config.json` โดยไม่ได้รับอนุญาต

## Trigger Test Cases (Draft Evaluation)
**Should trigger:**
1. "ส่งรูปน้ำหอมจริงให้แล้ว ช่วยทำคลิปขายของ TikTok Shop 9:16 แบบไม่มีเสียงคนให้หน่อย"
2. "ช่วยเปลี่ยนฉากรูปสินค้านี้ด้วย Nano Banana แล้วเขียน Prompt Google Flow พร้อมตัดต่อลง Shopee Video"
3. "ตัดต่อคลิปสินค้า affiliate ฟอนต์ Kanit คลีนๆ ไม่เอาการ์ดรกๆ"

**Should NOT trigger:**
1. "ช่วยแก้ไทม์ไลน์ใน Adobe Premiere Pro 2026 และสร้างไฟล์ XML ส่งเข้าโปรแกรม" *(ใช้ `nle-video-editing` แทน)*

## Output Format
ส่งมอบผลลัพธ์พร้อม:
- ลิงก์ไฟล์ MP4 ตัวจบ + สเปก (`resolution`, `fps`, `duration`, `size`, `LUFS/peak`)
- พรีวิวเฟรม PNG ครบทุกช็อต
- เช็กลิสต์ก่อนโพสต์ (ป้าย AI-generated, เช็กราคาโปร, เพลงแพลตฟอร์ม)

## References & Upstream Repos
สกิลนี้เขียนสร้างขึ้นเองสำหรับงานคลิปขายของไทย 9:16 โดยต่อยอดและทำงานร่วมกับ 4 repo โอเพนซอร์สที่ผ่านการตรวจ security & license แล้ว (ติดตั้งไว้ใน `video-commerce/.agents/skills/`):

| Repo | License | บทบาทที่นำมาใช้ |
|---|---|---|
| [remotion-dev/skills](https://github.com/remotion-dev/skills) (`2d81424`) | No root LICENSE (ตัว Remotion ใช้ฟรีสำหรับบุคคล/องค์กร ≤ 3 คน) | กฎและแนวทางสร้างวิดีโอ/คอมโพซิชันด้วย Remotion |
| [Maartenlouis/remotion-ads](https://github.com/Maartenlouis/remotion-ads) (`8c77946`) | MIT | โครงสร้างโฆษณาและแนวทางเขียน copy (ไม่ใช้ `scripts/` ที่เรียก API เสียเงิน) |
| [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) (`6e452fe`) | MIT | แนวทางใช้ FFmpeg/ffprobe จัดการเสียงและวิดีโอในเครื่อง |
| [iamaanahmad/agents-video-editing-skills](https://github.com/iamaanahmad/agents-video-editing-skills) (`263d96d`) | MIT | แนวทางตัดต่อ vertical shorts, ซับไตเติล, audio mixing และ video QA |

- บันทึกผลตรวจความปลอดภัยและไลเซนส์ฉบับเต็มเก็บไว้ใน `docs/repo-review.md` ของ workspace โปรเจกต์วิดีโอ
