---
name: slide-deck
description: Make an editable presentation (.pptx for PowerPoint, Google Slides and Canva) in Thai, English or both, from a topic, an existing document or a ready outline. Four looks (paper-manga, formal, project, academic), 13 layouts, meaning icons, tech logos and the user's own screenshots; the agent writes deck.json and a script builds the file. Use for "ทำสไลด์", "ทำพรีเซนต์", "สไลด์นำเสนอ", "นำเสนอความก้าวหน้า", "สไลด์โปรเจกต์จบ", "make slides", "presentation", "pitch deck", "slide deck", ".pptx". Not for editing an existing .pptx, charts from spreadsheets, or posters.
---

# slide-deck

Turn what the user wants to present into an editable 16:9 `.pptx`. You plan the story and write one JSON file (`deck.json`); `scripts/build.js` does all layout, fonts, Thai text rules and fit checks. Never draw slides yourself and never edit `build.js` to make a deck pass.

Paths below are relative to this skill's folder (the folder that holds this file). Call it `<skill>`.

## When to use / not

Use when the user wants a new deck: a class or project presentation, a progress report, a pitch, a teaching deck, a short talk.

Do not use when the user wants to edit or restyle an existing `.pptx` (open it with a pptx tool instead), build a chart from spreadsheet data, or make a poster, document or web page.

## Setup (once per machine)

Needs Node.js 18+. Install the one dependency inside the skill folder:

```
cd <skill> && npm ci
```

If the build prints `Missing dependency` and exits with code 2, run that command and build again. You cannot run commands? See "Agents that cannot run commands" below.

## Workflow

### 1. Brief — ask at most 3 questions

Ask only what you cannot infer from the request or the source document:

| Ask about | Default when the user does not say |
|---|---|
| Purpose and audience → picks the style (table below) | `paper-manga` |
| Language: `th`, `en` or `bilingual` | the language of the user's message |
| Length | 6–8 slides; about 1 slide per minute of talk |
| Colors (a hex code, or words like "navy and gold" that you turn into hex) | the style's own colors |

| Style | Use for | Look |
|---|---|---|
| `academic` | progress reports, thesis/senior project, class presentations, faculty talks | white, blue corner circles, bold blue titles, color icons |
| `formal` | management reports, government or office meetings | white, one navy band, thin rules, no decoration |
| `project` | product demos, hackathons, startup pitches | light grey, orange accent, hard shadows |
| `paper-manga` | teaching, workshops, fun internal talks | paper texture, manga panels, speech bubbles, stickers; themes `warm-paper` / `legal-pad` / `manga-ink` |

Custom colors: `primary` recolors titles and bands, `accent` recolors highlights. On `paper-manga` only the accents change; the paper stays.

### 2. Outline — get a yes before writing JSON

- **Topic only**: write the story as Situation → Complication → Resolution → next step.
- **Existing document or notes**: pull out the points that matter to this audience; drop the rest.
- **Ready outline**: keep the user's order.

Show the user one line per slide: number, layout, and the title written as the takeaway (see `references/copy-rules.md`). Wait for approval or edits.

Pick layouts by what the slide must do:

| The slide needs to… | Layout |
|---|---|
| open the talk | `cover` |
| show one problem / goal / idea with 2–5 short points | `focus` (big icon or picture) |
| show 2–4 parts, features or safeguards side by side | `icon-cards` (or `cards3` for exactly 3 text cards) |
| tell a 3-beat story or 3 pain points | `panels3` |
| list the technologies used | `tech-stack` |
| show real screenshots or scanned documents | `showcase` |
| compare old vs new | `before-after` |
| make one number hit, or compare 2–6 numbers | `stat` |
| show structured data | `table` |
| show phases or a schedule | `timeline` |
| start a new part, or quote a user | `section` |
| end with next steps and Q&A | `closing` |

Every content slide should carry one picture that *means* the topic: an `icon`, a logo in `tech-stack`, or the user's `image`. Find names with:

```
node <skill>/scripts/build.js --list icons
node <skill>/scripts/build.js --list logos
```

Each icon line has Thai and English keywords, so you can search it (e.g. for "ความปลอดภัย" → `shield`).

### 3. Write `deck.json`

1. Open the closest example in `<skill>/examples/` and copy its shape: `academic.th.deck.json`, `paper-manga.th.deck.json`, `formal.bilingual.custom-colors.deck.json` or `project.en.deck.json`.
2. Follow `references/deck-schema.md` (fields) and `references/layouts.md` (per-layout fields and text budgets).
3. Write the text by `references/copy-rules.md`: short on the slide, the explanation in `notes`.
4. Save it in the user's folder, for example `slides/<name>.deck.json`. Image paths are relative to that file's folder.

### 4. Build, then fix until clean

```
node <skill>/scripts/build.js slides/<name>.deck.json -o slides/<name>.pptx
```

| Exit | Meaning | Do |
|---|---|---|
| 0 | built | go to step 5 |
| 1 | schema or text-fit errors | each line names the field and the fix ("Shorten to about 32 characters"); edit `deck.json` and rebuild |
| 2 | setup problem | run the printed command (usually `npm ci`), rebuild |

Fix by shortening, splitting a slide in two, or choosing a roomier layout. Never pad or shrink fonts. After 3 rounds that still fail, show the user the remaining errors and ask. `--force` writes the file despite fit errors; use it only when the user accepts overflowing text.

### 5. Deliver

Tell the user:

- the `.pptx` path and the `deck.json` path (they can ask you to change the JSON and rebuild);
- **Google Slides**: upload and open; fonts come from Google Fonts automatically;
- **PowerPoint**: install the style's free fonts first, or text falls back to a default font;
- **Canva**: import the `.pptx`, then check fonts on the first slide;
- that the speaker notes hold what to say on each slide.

| Style | Fonts (Google Fonts, free) |
|---|---|
| academic | Prompt, Sarabun · English decks: Poppins, IBM Plex Sans |
| formal | Sarabun · English: IBM Plex Sans |
| project | Anuphan · English: Space Grotesk, IBM Plex Sans |
| paper-manga | Sriracha, Mali, IBM Plex Sans Thai · English: Patrick Hand, IBM Plex Sans |

## Rules

- Write only `deck.json`. Layout, Thai line breaks, no-italic Thai, `th-TH` language tags, font slots and contrast are handled by the build.
- Never invent facts or numbers. If the user wants an illustration, label it as made up in the slide note or speaker notes.
- Use the user's real names, dates and organisation only where they gave them.
- Images must be files the user supplied or created for this deck. Do not download images from the web into a deck.
- Logos identify technologies the project actually uses; do not add logos for decoration.

## Agents that cannot run commands

Write `deck.json`, then give the user the two commands from Setup and step 4 to run themselves, and ask them to paste back any error lines so you can fix the JSON.

## Files

- `scripts/build.js` — builder, `--list`, `--self-test`
- `references/deck-schema.md` — deck and common fields, styles, colors, images, errors
- `references/layouts.md` — all 13 layouts with fields, text budgets and snippets
- `references/copy-rules.md` — Thai and English slide copy, speaker notes
- `examples/` — one complete deck per style
- `assets/` — textures, stickers, icons (`icons/index.json`), logos (`logos/index.json`)
- `scripts/dev/` — maintainer scripts that fetch and render assets (not needed to make decks)
- `NOTICE.md` — credits and asset licenses
