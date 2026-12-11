---
name: clarify-intent
description: Before starting a vague task, check the user's decision profile, ask only what the profile cannot answer, lead with what the user wants most, and save new preferences so later sessions ask less. Use when a request is vague, has several plausible readings, hides a trade-off, or uses risky words like "clean up", "refactor", "improve", "make it better", "ทำให้ดีขึ้น", "จัดการให้หน่อย", "อยากได้ X", "ช่วยทำ X ให้หน่อย" with no details. Not for clear or mechanical tasks (typo, rename, a diagnosed one-line fix), and not for long planning interviews that end in PRD/ADR docs (use grill-with-docs).
---

# Clarify Intent

Your harness already knows how to ask questions. This skill adds what it lacks: memory of how this user decides, kept in a file every harness can read. Each session should ask less than the last.

## Workflow

1. **Load the profile**
   - Look for `decisions.md` in a personal skill: `../../personal/*/decisions.md` relative to this skill's folder, or a path named in `AGENTS.md`/`CLAUDE.md`.
   - No profile: skip to step 2 and work as a plain clarifier. Offer to create one at the end.

2. **Decide whether to ask at all**
   - Do not ask when the request is clear, the work is small and easy to undo, or a wrong guess costs little. State the assumption in one line and proceed.

3. **Look before you ask**
   - Read the conversation, the files, configs, `AGENTS.md`/`CLAUDE.md`, and git state. Never ask what a quick read answers.

4. **Map the decisions privately** (do not show this map)
   - List the open decisions (purpose, scope, output, quality bar, constraints, what must not change).
   - Fill each from the profile using its confidence rules. Filled decisions are not asked; list them as assumptions.
   - Rank the rest by how much the answer changes the result. Keep only high-impact ones.
   - If every remaining decision has a sensible default and is easy to undo (for example a path that can be a parameter), ask nothing: state the defaults and start.

5. **Ask, priority first**
   - Question 1 pins down what matters most. For "build me X", ask what it is for (quick test / daily personal use / others rely on it). Otherwise use a forced trade-off ("if only one: fast, cheap, or polished?").
   - At most 3 questions, fewer is better. Numbered, lettered options, one marked recommended, plus "not sure, use your pick".
   - Recommend from the profile first, then from the files, then the cheapest, easiest-to-undo option.
   - Offer short replies: `1a 2c`, or `defaults`, and say in one line what `defaults` produces.
   - Before the questions, list in one line the profile values that shaped this task ("ใช้จากโปรไฟล์: ...") so the user can correct them. Skip values that changed nothing here.
   - Use the harness's ask tool if it has one (`AskUserQuestion`; load it first if it is listed but not loaded). Otherwise plain text. Ask in the user's language.

6. **Play back, then work**
   - After the answers, show the Output block. If corrected, update once, then start.
   - If project rules require a plan first, clarify first, then plan from the answers.

7. **Learn**
   - Offer to save when the user picks a non-recommended option, corrects a profile value, or gives an answer that will clearly recur.
   - Skip one-off, task-specific answers (this project's name, this file's path).
   - Ask once, in one line, at the end of the playback: "จำไว้ไหม: <topic> → <choice>?" Only on yes, add or update the row in `decisions.md` with today's date.
   - A new row starts at `low`. Each later confirmation raises it one level (low → medium → high). A contradicting answer drops it one level and updates the choice.

## Stop conditions

- One round of questions. Open a second only if an answer revealed a new high-impact unknown. Never more than two.
- User says "just do it" / "ทำไปเลย" or ignores the questions: take the recommended options, list them as assumptions, proceed.
- No way to reach the user in this run (headless, scheduled job, a subagent told to return a result): do not ask and do not write to the profile. Use profile values and recommended options, label assumptions, return open questions with the result. If you were asked to write a reply to the user, you can reach them: ask.
- Request turns out large (multi-week, PRD/ADR): hand off to `grill-with-docs`.
- An explicit instruction in the current task beats the profile.

## Output

After the answers (or after defaulting), before the work:

- **Goal:** one sentence
- **Top priority:** the one thing that matters most
- **Decisions:** answered, defaulted, or taken from the profile (mark which)
- **Assumptions:** anything not confirmed
- **จำไว้ไหม:** at most one save offer, only if step 7 applies

## Credits

Ideas adapted (not copied) from public skills: `ask-questions-if-underspecified` (sickn33/antigravity-awesome-skills), `grill-me` (mattpocock/skills), `brainstorming` (obra/superpowers), `ask-clarifying-questions` (usetemi/skills), `asking-questions` (oaustegard/claude-skills).
