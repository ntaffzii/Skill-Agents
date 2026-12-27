---
name: slide-deck
description: Make an editable presentation (.pptx for PowerPoint, Google Slides and Canva) in Thai, English or both, from a topic, an existing document or a ready outline. Four looks (paper-manga, formal, project, academic), 16 layouts, meaning icons, tech logos and the user's own screenshots; the agent writes deck.json and a script builds the file. Use for "ทำสไลด์", "ทำพรีเซนต์", "สไลด์นำเสนอ", "นำเสนอความก้าวหน้า", "สไลด์โปรเจกต์จบ", "make slides", "presentation", "pitch deck", "slide deck", and new .pptx files. Not for editing an existing .pptx, charts from spreadsheets, or posters.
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

If the build prints `Missing dependency` and exits with code 2, run the command it prints and build again. If you cannot run commands at all, see "Agents that cannot run commands" below.

## Workflow

### 1. Brief — ask for missing preferences before outlining

Check what the user already gave in their prompt or attached docs, then **ask only for the missing items** in one compact round (use `ask_question` if your environment supports it, with recommended options marked; otherwise ask a short numbered list in chat). Never invent missing content or silently guess style/theme/colors/topics when a user is available to reply.

| Intake item | Ask the user about | Default (only in batch / non-interactive runs) |
|---|---|---|
| 1. Style & Theme | Purpose, audience, and look (`academic`: `stripes`/`circles`, `formal`, `project`, `paper-manga`: `warm-paper`/`legal-pad`/`manga-ink`) | the style whose "Use for" matches; `paper-manga` only when unknown |
| 2. Colors | Use style defaults, or custom `primary` + `accent` (hex or color words) | the style's own colors |
| 3. Topics, Length & Language | What topics/sections must be covered, preferred order/emphasis, target slide count, and `th` / `en` / `bilingual` | 6–8 slides in the user's message language; Situation → Complication → Resolution → next step |
| 4. Visuals | User-supplied screenshots/files, `diagram-design` exports, or icons/logos only; on `paper-manga`, also cartoon characters: 8 bundled ones (show `references/characters.png`), a new one made for the user, their own picture files, or none | icons/logos matching each slide's meaning |
| 5. Numbers & Metrics | Which numbers to highlight (comparisons, cited formulas/rules, system/AI benchmarks, or qualitative only) | **omit internal dev counts** (tests, pages, tables, FRs, LOC); keep only comparisons, cited formulas/rules, or benchmarks with test conditions if present |

Only if no user can answer (an automated/batch run), apply the defaults above, drop slides lacking content, and list your assumptions at the top of your reply.

| Style | Use for | Look |
|---|---|---|
| `academic` | progress reports, thesis/senior project, class presentations, faculty talks | white, centred navy titles, blue diagonal stripes in the corners and a white frame on the cover (theme `stripes`, default); or blue corner circles with left titles (theme `circles`) |
| `formal` | management reports, government or office meetings | white, one navy band, thin rules, no decoration |
| `project` | product demos, hackathons, startup pitches | light grey, orange accent, hard shadows |
| `paper-manga` | teaching, workshops, fun internal talks | paper texture, manga panels, speech bubbles, stickers; themes `warm-paper` / `legal-pad` / `manga-ink` |

Custom colors: `primary` recolors titles and bands, `accent` recolors highlights. With two brand colors, the darker one is `primary` and the brighter one `accent`; with one, set only `primary` and keep the style's accent. Turn color words into a mid-to-dark hex ("dark green" → `#1B5E20`, "deep teal" → `#0F5C63`); the build warns if a color is too light for titles. On `paper-manga` only the accents change; the paper stays.

### 2. Outline — get a yes before writing JSON

- **Topic only**: write the story as Situation → Complication → Resolution → next step.
- **Existing document or notes**: pull out the points that matter to this audience; drop the rest.
- **Ready outline**, or a topic with the points to cover: keep the user's points and order; add only a cover and a closing.

Show the user one line per slide: number, layout, and the title written as the takeaway (see `references/copy-rules.md`). If a slide uses `stat` or highlights key numbers, state the exact metric and its basis on that outline line so the user can drop or change it before `deck.json` is written. Wait for approval or edits.

Pick layouts by what the slide must do:

| The slide needs to… | Layout |
|---|---|
| open the talk | `cover` |
| show one problem / goal / idea with 2–5 short points | `focus` (big icon or picture) |
| list what the talk covers | `agenda` |
| show 2–6 parts, problems, features or user roles, each with an icon | `icon-cards` (`numbered: true` for problem 1, 2, 3…; or `cards3` for exactly 3 text cards) |
| list everything in scope or every objective (6–12 items) | `list` |
| tell a 3-beat story or 3 pain points | `panels3` |
| list the technologies used | `tech-stack` |
| show real screenshots or scanned documents | `showcase` |
| compare old vs new | `before-after` |
| make one number hit, or compare 2–6 numbers | `stat` |
| show structured data | `table` |
| show phases or a schedule | `timeline` |
| show a month-by-month work plan (Gantt) | `plan` |
| start a new part, or quote a user | `section` |
| end with next steps and Q&A, or just "thank you" | `closing` (leave out `steps` for a thank-you slide) |

Every content slide whose layout has a picture slot should carry one picture that *means* the topic: an `icon`, a logo in `tech-stack`, or the user's `image` (`cards3`, `table` and `timeline` have none). Find names with:

```
node <skill>/scripts/build.js --list icons
node <skill>/scripts/build.js --list logos
```

On `paper-manga` and `project`, a slide with free space can also carry a cartoon `character` (bundled, or the user's own picture; see "Characters" in `references/deck-schema.md`).

Each icon line has Thai and English keywords, so you can search it (e.g. for "ความปลอดภัย" → `shield`).

An architecture or flow diagram is a picture, not a layout: draw it with a diagram tool (the `diagram-design` skill if installed), export a PNG next to the deck, and use it as `focus.image` or in `showcase`.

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
- **PowerPoint**: the deck's fonts must be installed, or PowerPoint can show wrong characters ("ว้าว!" becomes "ว้าวA"). When the build prints `Fonts missing on this computer`, ask the user, then run `node <skill>/scripts/install-fonts.js` (bundled files, current user only, no admin). Anyone else who opens the deck in PowerPoint needs the fonts too; otherwise send them a PDF;
- **Canva**: import the `.pptx`, then check fonts on the first slide;
- that the speaker notes hold what to say on each slide.

| Style | Fonts (Google Fonts, free) |
|---|---|
| academic | Prompt, Sarabun · English decks: Poppins, IBM Plex Sans |
| formal | Sarabun · English: IBM Plex Sans |
| project | Anuphan · English: Space Grotesk, IBM Plex Sans |
| paper-manga | Sriracha, Mali, IBM Plex Sans Thai · English: Patrick Hand, IBM Plex Sans |

Any style can use another bundled font with `"font"` in `deck.json` (Kanit, Mitr, Noto Sans Thai, Chakra Petch, Bai Jamjuree, Itim, Noto Serif Thai and more: `--list fonts`).

## Rules

- Write only `deck.json`. Layout, Thai line breaks, no-italic Thai, `th-TH` language tags, font slots and contrast are handled by the build.
- Never invent facts or numbers. If the user wants an illustration, label it as made up in the slide note or speaker notes.
- Never put internal engineering counts (unit test counts, DB table counts, page counts, FR/UC counts, LOC) onto slides unless the user explicitly asks for them; prefer comparisons, cited formulas/rules, or benchmark results with conditions (see `references/copy-rules.md`).
- Use the user's real names, dates and organisation only where they gave them.
- Images must be files the user supplied or created for this deck. Do not download images from the web into a deck.
- Logos identify technologies the project actually uses; do not add logos for decoration.

## Agents that cannot run commands

Write `deck.json`, then give the user the two commands from Setup and step 4 to run themselves, and ask them to paste back any error lines so you can fix the JSON.

## Files

- `scripts/build.js` — builder, `--list`, `--self-test`
- `references/deck-schema.md` — deck and common fields, styles, colors, images, errors
- `references/layouts.md` — all 16 layouts with fields, text budgets and snippets
- `references/copy-rules.md` — Thai and English slide copy, speaker notes
- `styles/` — one JSON per look (fonts, colors, decoration); read by the build, not edited per deck
- `examples/` — one complete deck per style
- `assets/` — textures, stickers, characters, icons (`icons/index.json`), logos (`logos/index.json`)
- `scripts/install-fonts.js` — installs the fonts in `assets/fonts/` for the current user (`--check` only reports)
- `scripts/make_character.py` — draws a new cartoon character from a short recipe (Python)
- `references/characters.png` — picture sheet of the bundled characters
- `scripts/dev/` — maintainer scripts that fetch and render assets (not needed to make decks)
- `NOTICE.md` — credits and asset licenses
