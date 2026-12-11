# Boomz Decision Profile

How Boomz usually decides. Read by `clarify-intent` to skip questions and pick recommended options.
Writing style rules live in `SKILL.md`; this file holds decision defaults only.

## Confidence

- **high**: use without asking; state it as an assumption.
- **medium**: use without asking if the choice is easy to undo; otherwise make it the recommended option.
- **low**: ask.
- Not confirmed for 90 days: drop one level (high → medium → low).

## Rules

- Never store secrets, tokens, passwords, or sensitive personal data here.
- Add or change a row only after Boomz says yes to a one-line "จำไว้ไหม?" prompt.
- An explicit instruction in the current task always beats this file.

## Decisions

| Topic | Usual choice | Confidence | Source | Last confirmed |
|---|---|---|---|---|
| Clarify: questions vs accuracy | Fewer questions; accept some misses | high | told directly | 2026-12-11 |
| Clarify: saving learned preferences | Ask one line before saving | high | told directly | 2026-12-11 |
| OS / shell | Windows 11, PowerShell | high | environment | 2026-12-11 |
| Solution size | Simplest working version first; extend later | medium | uses ponytail mode | 2026-12-11 |
| Reply language | Thai; English for code, keys, frontmatter | high | boomz-preferences | 2026-12-11 |
