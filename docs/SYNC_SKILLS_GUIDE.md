# SYNC_SKILLS — คู่มือการใช้คำสั่งซิงค์สกิลและหน้าจอ GUI

คู่มือนี้อธิบายการใช้งาน `sync_skills.py`, คำสั่งทางลัด (`.\sync`, `./sync.sh`), หน้าจอ GUI (`PySide6`), และการดาวน์โหลดจาก **GitHub Releases** ไปใช้บนเครื่องอื่นโดยไม่ต้องติดตั้ง Python

---

## สกิลถูกนำไปวางที่ไหน?

| AI Provider | Global Path |
| :-- | :-- |
| **Antigravity IDE** | `~/.gemini/config/skills/<ชื่อสกิล>/` |
| **Claude Code (CLI)** | `~/.claude/skills/<ชื่อสกิล>/` |
| **OpenCode Interpreter** | `~/.opencode/skills/<ชื่อสกิล>/` |
| **Qwen Code** | `~/.qwen/skills/<ชื่อสกิล>/` |
| **ZCode** | `~/.zcode/skills/<ชื่อสกิล>/` |
| **Codex CLI** | `~/.codex/skills/<ชื่อสกิล>/` |
| **LM Studio** | `~/.lmstudio/skills/<ชื่อสกิล>/` |
| **Cursor** (`cursor`) | `~/.cursor/skills/<ชื่อสกิล>/` |
| **Grok Build** (`grok`, `grok-build`) | `~/.grok/skills/<ชื่อสกิล>/` |

> **ข้ามเพื่อไม่ให้ซ้ำ:** Cursor และ Grok Build อ่าน `~/.claude/skills/` ด้วย ถ้าเลือก Claude Code ในรอบเดียวกัน ระบบจะข้ามการคัดลอกสกิลให้สองตัวนี้ (ขึ้นสถานะ `skipped` ไม่ใช่ความล้มเหลว) ถ้าไม่ได้เลือก Claude Code จะติดตั้งลงโฟลเดอร์ของตัวเอง และถ้าเคยมีชุดของตัวเองอยู่แล้วจะอัปเดตให้ ไม่ปล่อยให้ค้างเป็นรุ่นเก่า

> **โหมด Full Setup:** นอกจากสกิลแล้ว ยังซิงค์ `.agents/agents/*.md` ไปที่ `~/.gemini/config/agents/`, เขียนไฟล์กฎของทุกเครื่องมือที่เลือก และสร้าง `dist/global_cursorrules.md` (เมื่อรันในโฟลเดอร์ repo) Antigravity (`~/.gemini/config/rules/global_agents.md` เขียนทุกครั้งในโหมด full) และ Grok Build (`~/.grok/rules/global_agents.md`) ได้ `AGENTS.md` ทั้งไฟล์ ส่วนเครื่องมืออื่นได้เฉพาะหัวข้อ Work log and sub-agents: Claude Code `~/.claude/rules/skill-agents-work-log.md`, OpenCode `~/.config/opencode/AGENTS.md`, Qwen `~/.qwen/QWEN.md`, ZCode `~/.zcode/AGENTS.md`, Codex `~/.codex/AGENTS.md`, Cursor `~/.cursor/rules/skill-agents-work-log.mdc` (LM Studio ไม่มีไฟล์กฎกลาง) ในไฟล์ที่ใช้ร่วมกับคุณ ระบบแก้เฉพาะบล็อกระหว่าง `<!-- skill-agents:work-log:start -->` กับ `<!-- skill-agents:work-log:end -->` ข้อความเดิมของคุณอยู่ครบ ถ้าไฟล์ไม่ใช่ UTF-8 หรือเครื่องหมายเสีย จะไม่แตะและรายงานว่าล้มเหลว
>
> **กฎกลางของ Cursor:** โหมด full เขียน `~/.cursor/rules/skill-agents-work-log.mdc` ให้ ถ้า Cursor ไม่โหลดไฟล์นี้ ให้คัดลอกเนื้อหา `dist/global_cursorrules.md` ไปวางที่ **Customize → Rules** เอง หรือใช้ `AGENTS.md` ของแต่ละโปรเจกต์
>
> **Grok Build:** `AGENTS.md` ในโปรเจกต์จะถูกโหลดหลังจากกด trust โฟลเดอร์แล้วเท่านั้น

---

## ไฟล์ที่เกี่ยวข้อง

```text
skill-agents/
├── sync.bat                  ← ทางลัด Windows CMD (ตรวจหา Python อัตโนมัติ)
├── sync.ps1                  ← ทางลัด PowerShell (ตรวจหา Python อัตโนมัติ)
├── sync.sh                   ← ทางลัด macOS / Linux
└── scripts/
    ├── sync_skills.py        ← แกนหลัก CLI & Sync Engine (stdlib ล้วน)
    ├── sync_gui.py           ← หน้าจอ Desktop UX & UI (PySide6)
    └── build_release.ps1     ← สคริปต์ build ไฟล์ .exe / .zip สำหรับ Release
```

---

## วิธีใช้งาน

### 1. ดาวน์โหลดจาก GitHub Releases (สำหรับเครื่องอื่นที่ไม่มี Python / ไม่ได้ Clone)

1. ไปที่หน้า **Releases** ของ GitHub repo แล้วดาวน์โหลด `SkillAgentsSync-windows-x64.zip` (แนะนำ) หรือ `SkillAgentsSync.exe`
   - แบบ zip: คลิกขวา **Extract All** ก่อน แล้วเปิด `SkillAgentsSync\SkillAgentsSync.exe` (อย่าเปิดจากในหน้าต่าง zip โดยตรง)
   - แบบ `.exe` ไฟล์เดียว: ต้องแตกไฟล์ภายในตัวเองทุกครั้งที่เปิด ครั้งแรกอาจช้าหลายสิบวินาที
2. ดับเบิลคลิกเปิดโปรแกรม — ตัวแอปจะดึงรายการ `skills/` ล่าสุดจาก GitHub ให้อัตโนมัติ และตรวจจับ AI Apps ที่มีอยู่ในเครื่องให้ก่อน
3. กดเลือก/ค้นหา Skills และ Providers ที่ต้องการ แล้วกดปุ่ม **ติดตั้ง** (มีปุ่ม **จำลองผล (Dry Run)** และปุ่ม **เปิดโฟลเดอร์ปลายทาง** หลังติดตั้งเสร็จ)

---

### 2. เปิดหน้าจอ GUI จากใน Repo (`.\sync ui`)

ต้องติดตั้ง optional dependency `[gui]` ครั้งแรกก่อน:

```powershell
uv pip install --python .\.venv\Scripts\python.exe ".[gui]"
.\sync ui
```

หรือดึงข้อมูลสดจาก GitHub แทนไฟล์ในเครื่อง:

```powershell
.\sync ui --from-github
```

---

### 3. คำสั่ง CLI แบบสั้น (One-word Shortcuts)

```powershell
# ซิงค์ทุก Skill ไปยังทุก Provider (โหมด Skills เท่านั้น — ปลอดภัย)
.\sync all

# ซิงค์ครบชุด: Skills + Antigravity Agents + กฎของทุกเครื่องมือที่เลือก + dist/global_cursorrules.md
.\sync full

# ซิงค์เฉพาะสกิลและระบุ Provider (รองรับหลายตัวคั่นด้วย comma)
.\sync thai antigravity
.\sync trading -p antigravity,claude

# จำลองผลโดยไม่เขียนไฟล์จริง
.\sync all --dry-run

# ดึงไฟล์ล่าสุดจาก GitHub โดยตรง (ใช้ได้แม้ไม่ได้รันจากโฟลเดอร์ repo)
python scripts/sync_skills.py all --from-github
```

บน macOS / Linux:

```bash
chmod +x sync.sh
./sync.sh all
./sync.sh ui
```

---

### 4. เมนู Interactive (3 ขั้นตอน)

เปิด Terminal แล้วพิมพ์ `.\sync` (หรือดับเบิลคลิก `sync.bat`):

1. เลือกโหมด: `[1] เฉพาะ Skills` (แนะนำ) หรือ `[2] ครบชุด Full Setup`
2. เลือก Skill: กด Enter เพื่อเลือกทั้งหมด หรือพิมพ์หมายเลขคั่นด้วย comma (เช่น `1,3`)
3. เลือก AI Provider: ระบบจะแสดงสถานะ `พบในเครื่อง` / `จะสร้างใหม่` ให้เห็นชัดเจน

---

## ไฟล์สำรองก่อนเขียนทับ และวิธีกู้คืน

การซิงค์จะแทนที่โฟลเดอร์สกิลที่ติดตั้งไว้ทั้งโฟลเดอร์ ก่อนแทนที่ โปรแกรมจะคัดลอกเฉพาะไฟล์ที่จะหายหรือเนื้อหาเปลี่ยนไปไว้ที่ `~/.skill-agents-backup/<วันเวลา YYYYmmdd-HHMMSS>/<provider>/<skill>/` (Windows: `%USERPROFILE%\.skill-agents-backup`)

- ต่างกันแค่ CRLF/LF ไม่นับ และถ้าไม่มีอะไรจะหายจะไม่สร้างโฟลเดอร์สำรอง
- `--dry-run` บอกจำนวนไฟล์ที่จะถูกสำรองโดยไม่เขียนอะไร
- ถ้าสำรองไม่สำเร็จ ของเดิมจะไม่ถูกแตะ
- ถ้าต้นทางไม่มี `SKILL.md` ชั้นบนสุดแต่ของที่ติดตั้งมี จะข้ามสกิลนั้น
- โหมด full: ไฟล์ Agents และไฟล์กฎเดิมที่เนื้อหาจะเปลี่ยน จะถูกสำรองไว้ใน `antigravity/agents/` หรือ `<เครื่องมือ>/rules/` ของโฟลเดอร์สำรองเดียวกัน
- ไม่สำรอง `node_modules` (ติดตั้งใหม่ด้วย `npm install`)

วิธีกู้คืน: เปิดโฟลเดอร์ตามวันเวลาที่แสดงใน log แล้วคัดลอกไฟล์กลับไปที่โฟลเดอร์สกิลของเครื่องมือนั้น เช่น

```powershell
Copy-Item -Recurse -Force "$HOME\.skill-agents-backup\<วันเวลา>\claude\<skill>\*" "$HOME\.claude\skills\<skill>\"
```

---

## การ Build และออก GitHub Release

- **Build ในเครื่อง Windows:**
  ```powershell
  uv sync --frozen --extra gui --extra build
  .\scripts\build_release.ps1
  ```
  ผลลัพธ์จะอยู่ที่ `dist/release/SkillAgentsSync.exe` (ไฟล์เดียว), `SkillAgentsSync-windows-x64.zip` (โฟลเดอร์แบบ onedir เปิดเร็วกว่า), และ `SHA256SUMS.txt`
- **รันเทสต์:** `uv sync --frozen --extra gui --extra test` แล้ว `.venv\Scripts\python -m pytest tests -q`
- **ก่อนออกเวอร์ชันใหม่:** แก้เลขเวอร์ชันใน `pyproject.toml` และ `APP_VERSION` ใน `scripts/sync_skills.py` ให้ตรงกัน แล้วรัน `uv lock` (ถ้าสองไฟล์แรกไม่ตรงกัน เทสต์จะไม่ผ่าน)

---

## แก้ปัญหา: โปรแกรมค้างหรือไม่เปิด

| อาการ | สาเหตุที่พบบ่อย | วิธีแก้ |
|---|---|---|
| ดับเบิลคลิก `.exe` แล้วเงียบไปนานก่อนหน้าต่างจะขึ้น | แบบไฟล์เดียวต้องแตกไฟล์ ~100 MB ลง `%TEMP%` ทุกครั้ง และแอนตี้ไวรัสสแกนทุกไฟล์ | ใช้ `SkillAgentsSync-windows-x64.zip` แล้ว Extract ก่อนเปิด |
| Windows ขึ้น SmartScreen หรือบล็อก | ไฟล์ยังไม่มี Code Signing Certificate | กด **More info → Run anyway** หรือคลิกขวาไฟล์ → Properties → Unblock |
| หน้าต่างขึ้นแต่โหลด Skills ไม่ได้ | เน็ตบล็อก GitHub / พร็อกซี / Wi-Fi องค์กรหรือมหาวิทยาลัย | ต่อเน็ตอื่น แล้วกดปุ่มรีเฟรช |
| ติดตั้งแล้วขึ้นข้อความผิดพลาด | ไฟล์ปลายทางถูกโปรแกรมอื่นเปิดค้างอยู่ (เช่น editor) | ปิดโปรแกรมที่ใช้โฟลเดอร์ skill นั้น แล้วลองใหม่ สกิลเดิมจะไม่ถูกลบถ้าคัดลอกไม่สำเร็จ |

ไฟล์ log อยู่ที่ `%LOCALAPPDATA%\SkillAgentsSync\sync.log` และ `crash.log` (ถ้าโปรแกรมดับเอง) — แนบไฟล์นี้เมื่อแจ้งปัญหา
- **ปล่อย Release อัตโนมัติบน GitHub:** สร้างและ push tag ที่ขึ้นต้นด้วย `v` (เช่น `git tag v1.0.0 && git push origin v1.0.0`) เพื่อให้ GitHub Actions (`.github/workflows/release.yml`) build และเผยแพร่บนหน้า Releases ให้อัตโนมัติ
