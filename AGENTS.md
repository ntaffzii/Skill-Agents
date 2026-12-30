# AGENTS.md

Project-wide rules for the Antigravity agent.

> **Global Scope Note:** These default mode settings apply strictly to complex projects. If the current workspace is a simple script or scratchpad, disregard the deep-planning requirement and default to fast execution.

## Default Mode Settings

- **New feature / multi-file change / architecture decision**: Always use Planning Mode.
  Apply the `deep-planning` skill before writing any code.
- **Bug fix with unknown root cause**: Planning Mode. Apply `deep-planning`.
- **Bug fix that is an obvious one-line typo or off-by-one**: Fast Mode is fine.
- **Refactor touching more than one file**: Planning Mode.
- **Refactor within a single file, no behavior change**: Fast Mode is fine.
- **Test generation / documentation / formatting**: Fast Mode.

When in doubt, default to Planning Mode. A wasted plan review costs seconds;
an unreviewed multi-file change that goes wrong costs much more.

## Plan continuity (important)

This project has had recurring issues with the agent losing earlier plan context when
the conversation gets long or the user changes direction mid-thread.

Rules:
1. If an Implementation Plan artifact already exists for the current thread/feature,
   **treat new chat instructions as edits to that plan, not as a new task.**
   Update the existing artifact in place. Never silently discard prior plan content.
2. When a plan changes materially, add a one-line "Revision note" at the top of the
   artifact explaining what changed and why, so the human can track drift over time.
3. For any task expected to span multiple sessions, write the approved plan to
   `PLAN.md` at the project root as the source of truth, not just the in-conversation
   artifact. Read `PLAN.md` at the start of every session before proposing new work.

## Work log and sub-agents (all models and tools)

### Sub-agents: ask before big work

Big work has two or more independent parts (for example a price module, a web page and a
report), or is hard enough to need a plan first. A small change with its tests is not big
work: just do it and do not bring this up.

1. **Your first reply to big work is a question, not the work.** You may read files, but
   edit nothing yet. If you can start sub-agents, ask: which model should plan, and which
   should carry out the plan? Offer only models this tool really has (check, never guess)
   and recommend a pair. If there is no question tool or it fails, ask in your reply and
   stop there. Clear instructions are not a reason to skip this. It needs no work log.
2. **Skip the question only if** the user already named the models or said not to ask, or
   you are a sub-agent yourself. If you cannot choose a sub-agent's model here, say so in
   one line and continue with the current model.
3. **After the answer**, one sub-agent plans and others carry out the plan. Check their
   results yourself before you report.

### Work log

`PLAN.md` holds what was approved. `WORKLOG.md` at the project root holds where the
work stands now. The next session, model or tool sees this file, not this chat.

1. **Before starting work**, read `WORKLOG.md` if it exists and is not already in context.
2. **Keep a log when** the work has more than one step, part of it is left for later, or
   it is blocked, even if the change is tiny or nothing was edited. Work that waits for
   a file, a service or another person is blocked, even if its code is already written.
   If the file is missing, create it with the headings below before the first edit
   (for big work: after the model question is answered).
   Never commit it.
   If the project already tracks a `WORKLOG.md`, follow that file's own format instead.
3. **After each step**, verify the result by running it, then update the file before
   moving on.
4. **When an attempt fails**, record what was tried, what happened, and why.
   Never retry an approach listed there unless something relevant has changed.
   After 2 failures of the same approach, change approach or ask the user.
5. **Before ending your reply**, check: is anything unfinished, postponed, blocked or waiting?
   Does the reply say that something is still missing or needed? If either is yes,
   `WORKLOG.md` must exist, and `Next step` must list every step that is left, also the
   ones the user put off to a later session, in enough detail to continue from.
   Committing the code or telling the user does not replace this.
6. **Keep it current and under 80 lines.** Delete what is no longer true. No secrets.
7. **When all the work is done**, move reusable lessons to long-term memory or `docs/`,
   then clear the file. "All the work" includes steps left for a later session: while any
   step is left, keep `WORKLOG.md` and never delete or clear it.

```markdown
## Doing now
## Next step
## Tried and failed (what → result → why)
## Decided
```

## Model routing

This project uses two custom agents (see `.agents/agents/`):
- `architect` — planning, spec-writing, and plan revisions. Runs on a stronger
  reasoning model. Never edits files directly.
- `implementer` — executes approved plans. Runs on a faster/cheaper model.
  Never invents scope beyond what `architect` approved.

Ask which models to use first (see "Sub-agents: ask before big work" above).
Then default to `architect` first for anything matching the Planning Mode rules above.
Only hand off to `implementer` once a plan has been explicitly approved.

## Skills

- Apply `deep-planning` automatically whenever a task matches the Planning Mode
  criteria above, even if the user does not explicitly ask for a plan.
