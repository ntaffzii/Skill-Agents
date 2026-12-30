---
name: nle-video-editing
description: วางแผนและสั่งตัดต่อจริงในโปรแกรมตัดต่อเดสก์ท็อป (เน้น Adobe Premiere Pro 2026, รองรับแนวทาง DaVinci Resolve และ CapCut) ทั้งแบบสร้างไฟล์ Interchange (XML/EDL/SRT) และแบบต่อ MCP bridge อย่างปลอดภัย. Trigger on "ตัดต่อใน Premiere Pro", "แก้ไทม์ไลน์ Premiere", "สร้าง XML เข้า Premiere", "ต่อ MCP Premiere Pro", "ตัดต่อใน DaVinci Resolve", "ตัดต่อใน CapCut", "export timeline to Premiere", "desktop video editor". Do NOT use for automated Remotion/FFmpeg 9:16 affiliate ads without a desktop editor (use `thai-affiliate-video` instead).
---

# NLE Video Editing (Draft)

## Overview & One Main Job
วางแผน เตรียมไฟล์ไทม์ไลน์ และเชื่อมต่อเพื่อ**ตัดต่อจริงในโปรแกรมตัดต่อเดสก์ท็อป** (เน้น **Adobe Premiere Pro 2026** และรองรับแนวทางสำหรับ DaVinci Resolve / CapCut) โดยเน้นความปลอดภัยของโปรเจกต์ต้นฉบับและตรวจสอบได้ทุกขั้น

## Pre-Flight Check
ก่อนเสนอทางแก้ ให้ตรวจในเครื่องจริงเสมอ (อย่าเดา):
1. มีโปรแกรมตัดต่อไหนติดตั้งอยู่บ้างและเวอร์ชันอะไร (`C:\Program Files\Adobe`, `Blackmagic Design`, `CapCut`)
2. มีไฟล์ `.prproj` ต้นฉบับ, ฟุตเทจ, สคริปต์, หรือไฟล์ซับ `.srt` อยู่ที่ไหน
3. มี MCP bridge สำหรับโปรแกรมนั้นเชื่อมต่ออยู่ในระบบแล้วหรือยัง

## 3 Integration Pathways (เลือกจากปลอดภัยสุดก่อน)

| เส้นทาง | วิธีทำงาน | ความปลอดภัย / ข้อจำกัด |
|---|---|---|
| **Path 1: Interchange Files** *(แนะนำสุด)* | สร้าง **Final Cut Pro XML (`.xml`) / EDL / CSV Markers / SRT** (หรือผ่าน `auto-editor --export premiere`) ให้ผู้ใช้ Import เข้า Premiere Pro 2026 ตรงๆ | **ปลอดภัย 100%**, ไม่ต้องลงปลั๊กอิน, ไม่เสี่ยง API พังเมื่ออัปเดตเวอร์ชัน |
| **Path 2: Premiere Pro MCP Bridge** | ต่อ MCP server ชุมชน (เช่น `leancoderkavy/premiere-pro-mcp`) คู่กับ CEP/UXP panel เพื่อสั่งงานไทม์ไลน์ใน Premiere Pro | ต้อง**รีวิวโค้ด**และตรวจว่ารองรับ **Premiere Pro 2026** ก่อนติดตั้ง; ทดสอบบนโปรเจกต์สำเนาเท่านั้น |
| **Path 3: DaVinci Resolve / CapCut** | DaVinci Resolve Scripting API (ผ่าน MCP ชุมชน) หรือ CapCut ผ่าน `VectCutAPI` (เขียน `draft_content.json`) | Resolve external scripting มักต้องรุ่น **Studio (เสียเงิน)**; CapCut ไม่เป็นทางการ อัปเดตแอปแล้วพังได้ |

## Workflow (5 Steps)

1. **Pre-Flight Check**
   - ตรวจโปรแกรม/เวอร์ชัน, ฟุตเทจต้นฉบับ (ความละเอียด, fps, sample rate) และยืนยันเป้าหมาย export (เช่น 9:16 1080×1920 หรือ 16:9 1920×1080)
2. **Backup Original Project (บังคับ)**
   - ถ้ามีไฟล์โปรเจกต์อยู่แล้ว ให้สำรองเป็น `<name>_backup_YYYYMMDD.prproj` ก่อนแตะต้องหรือส่งคำสั่งแก้ไขทุกครั้ง
3. **Choose Pathway (Path 1 → 2 → 3)**
   - ถ้าผู้ใช้แค่ต้องการ rough cut / ตัดเงียบ / วางซับ / วางมาร์กเกอร์ → เลือก **Path 1 (XML/SRT)** ก่อนเสมอ
   - ถ้าผู้ใช้ต้องการให้ AI คุมหน้าต่าง Premiere Pro แบบสดๆ → ผ่านเกณฑ์ Path 2: โคลน repo มารีวิวความปลอดภัย → เช็ก compatibility กับเวอร์ชัน 2026 → ขออนุมัติติดตั้ง panel และลงทะเบียน MCP
4. **Execute Edit / Generate Timeline**
   - รักษาความละเอียดและ fps ต้นฉบับให้ตรงกับ sequence, แยก track ชัดเจน (V1 ฟุตเทจหลัก, V2 B-roll/overlay, A1 เสียงพูด, A2 SFX/ambient, A3 เพลง)
   - สำหรับ **Path 1**: ตรวจให้ path ของสื่อใน XML ถูกต้องและไม่พังเมื่อ Import บน Windows
5. **Verification**
   - ตรวจรายการไฟล์/ความยาว/frame rate/audio sample rate (`48 kHz`) และเช็ก sync เสียง-ซับ
   - ถ้าผู้ใช้เปิดในโปรแกรมแล้ว ให้สรุปขั้นตอนเช็กสั้นๆ (offline media, transition, loudness `-14 LUFS`, export preset H.264)

## Stop Conditions
- **ห้าม** แก้ไขไฟล์ `.prproj` ต้นฉบับโดยไม่มีไฟล์ backup
- **ห้าม** ติดตั้งหรือรัน MCP bridge / CEP panel จาก repo ชุมชนโดยไม่รีวิวโค้ดและได้รับอนุมัติจากผู้ใช้
- **ห้าม** แก้ไข global `mcp_config.json` โดยไม่ได้รับอนุญาต
- **ห้าม** ลบหรือเขียนทับไฟล์ฟุตเทจต้นฉบับของผู้ใช้

## Trigger Test Cases (Draft Evaluation)
**Should trigger:**
1. "ช่วยเตรียมไฟล์ XML และ SRT จากฟุตเทจชุดนี้เอาไปตัดต่อต่อใน Adobe Premiere Pro 2026"
2. "ช่วยวางแผนต่อ MCP เข้า Premiere Pro 2026 ให้ AI ช่วยตัด rough cut ในโปรแกรม"
3. "ตัดต่อคลิปใน DaVinci Resolve หรือ CapCut ทำได้ไหม ต้องใช้อะไรบ้าง"

**Should NOT trigger:**
1. "ส่งรูปสินค้าจริงมาแล้ว ช่วยทำคลิปขายของ TikTok Shop 9:16 พร้อมซับ Kanit ด้วย Remotion" *(ใช้ `thai-affiliate-video` แทน)*

## Output Format
สรุปส่งมอบด้วย:
- โปรแกรม/เวอร์ชันที่ตรวจพบ และ Pathway ที่เลือกใช้ (Path 1 / 2 / 3)
- ไฟล์ที่สร้าง (เช่น `.xml`, `.srt`, markers หรือไฟล์สำรอง `_backup_*.prproj`)
- ขั้นตอนนำเข้า/ตรวจสอบในโปรแกรม และคำเตือนความเสี่ยง (ถ้าใช้ community MCP / CapCut)

## References & Upstream Repos
สกิลนี้เขียนสร้างขึ้นเองเพื่อวางขั้นตอนเชื่อมต่อโปรแกรมตัดต่อเดสก์ท็อปอย่างปลอดภัย โดยอ้างอิงเครื่องมือและ repo ชุมชนดังนี้:

| Repo | License | บทบาทที่อ้างอิง |
|---|---|---|
| [WyattBlue/auto-editor](https://github.com/WyattBlue/auto-editor) | Unlicense / Public Domain | Path 1: ใช้ `--export premiere` สร้างไฟล์ XML ไทม์ไลน์เข้า Premiere Pro |
| [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) (`6e452fe`) | MIT | ตรวจสเปกและปรับมาตรฐานไฟล์สื่อในเครื่องก่อนนำเข้า NLE |
| [leancoderkavy/premiere-pro-mcp](https://github.com/leancoderkavy/premiere-pro-mcp) | ตรวจก่อนใช้งาน | Path 2: อ้างอิงแนวทาง MCP bridge (ต้องรีวิวโค้ดและเช็ก compatibility กับ Premiere Pro 2026 ก่อนติดตั้ง) |

- บันทึกผลตรวจความปลอดภัยและไลเซนส์ฉบับเต็มเก็บไว้ใน `docs/repo-review.md` ของ workspace โปรเจกต์วิดีโอ
