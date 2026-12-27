# แผน: รองรับ Cursor และ Grok Build ในตัว sync

> Revision note: หลังรีวิว เพิ่มเงื่อนไขว่าถ้ามีสกิลชุดเก่าในโฟลเดอร์ของ Cursor/Grok ให้อัปเดตแทนการข้าม ไม่งั้นชุดเก่าจะบังชุดใหม่

สถานะ: เขียนและรีวิวแล้ว รอ merge (27 ธ.ค. 2569) · branch `feat/cursor-grok-support` · แยกจาก PR #8 (กฎ WORKLOG)
> Revision note: ระหว่างรีวิวพบว่าโฟลเดอร์สกิลที่ไม่มี `SKILL.md` (เหลือแค่ไฟล์ที่ git มองข้าม) ไปทับสกิลที่ติดตั้งไว้ จึงเพิ่มการข้ามและเทสต์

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
