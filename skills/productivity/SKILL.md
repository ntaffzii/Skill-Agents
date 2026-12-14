---
name: productivity
description: Route to the right productivity skill in skills/productivity/ — automation design, planning interviews with docs, session handoffs, inbox and meeting triage, Markdown reports, and prompt improvement. Use when the user asks to write a Markdown report, design a scheduled automation, hand off work between sessions, triage email/chat/meetings, grill requirements into docs, or improve a prompt. For presentations or .pptx slide decks, use ../slide-deck/SKILL.md instead.
---

# Productivity Skills

Use this skill to pick the right skill in `skills/productivity/`. Open only the skill that matches the request; do not load all of them.

## Skills in this category

| Skill | Use when | Output |
|---|---|---|
| [automation-design](automation-design/SKILL.md) | Designing scheduled jobs, recurring reports, reminders, or monitors | Automation spec and schedule |
| [grill-with-docs](grill-with-docs/SKILL.md) | Interviewing requirements before execution and writing durable project docs/PRDs/ADRs | Decision notes or PRD/ADR |
| [handoff](handoff/SKILL.md) | Summarizing current progress and open tasks for another agent or future session | Compact handoff document |
| [inbox-meeting-triage](inbox-meeting-triage/SKILL.md) | Triaging email, Slack/Discord, calendar events, or meetings into action items | Daily plan, prep notes, or draft replies |
| [markdown-report](markdown-report/SKILL.md) | Writing clean Markdown reports, RCA writeups, research briefs, or decision records | Structured Markdown deliverable |
| [prompt-improvement](prompt-improvement/SKILL.md) | Rewriting, scoring, clarifying, or optimizing vague or risky prompts | Executable prompt |

## Routing

- Need a `.pptx` presentation or slide deck → route to [../slide-deck/SKILL.md](../slide-deck/SKILL.md).
- Need a structured Markdown summary, brief, or RCA → `markdown-report`.
- Need to hand off work to a new conversation/agent → `handoff`.
- Need to turn a vague idea into decisions/PRD before coding → `grill-with-docs`.
- Need to optimize or rewrite a prompt → `prompt-improvement`.
- Need to summarize messages/calendar into tasks or meeting prep → `inbox-meeting-triage`.
- Need to design a recurring background job → `automation-design`.

## Rules

- This skill only routes. Follow the selected sub-skill's own `SKILL.md` for execution.
- Keep drafts/replies read-only or draft-only unless the user explicitly asks to send or mutate external systems.
- If no skill here fits, say so and continue with normal judgment instead of forcing a match.
