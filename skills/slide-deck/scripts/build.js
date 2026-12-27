#!/usr/bin/env node
// slide-deck: deck.json -> editable .pptx (PowerPoint / Google Slides / Canva)
//   node scripts/build.js deck.json [-o out.pptx] [--force]
//   node scripts/build.js --self-test
// Exit codes: 0 ok, 1 deck errors (fix deck.json and re-run), 2 setup problem.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let PptxGenJS;
try {
  PptxGenJS = require('pptxgenjs');
} catch {
  console.error(`Missing dependency. Run once, then retry:\n  cd "${ROOT}" && npm ci`);
  process.exit(2);
}

const SLIDE_W = 13.333;
const ASSETS = path.join(ROOT, 'assets');
const TEX = path.join(ASSETS, 'textures');
const STK = path.join(ASSETS, 'stickers');
const STICKERS = fs.readdirSync(STK).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
const CHR = path.join(ASSETS, 'characters');
const CHARACTERS = fs.readdirSync(CHR).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
const CHAR_AT = ['bottom-right', 'bottom-left', 'top-right', 'right'];
const CHAR_FX = { sparkle: 'sparkle', sweat: 'sweat-drop', speed: 'speed-lines', burst: 'burst' };
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const ICONS = readJson(path.join(ASSETS, 'icons', 'index.json')).icons;
const LOGOS = readJson(path.join(ASSETS, 'logos', 'index.json')).logos;
const FONTS = readJson(path.join(ASSETS, 'fonts', 'index.json'));

// Logo lookup by what people type: "Next.js", "nextjs", "Tailwind CSS", "PostgreSQL" ...
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const LOGO_ALIAS = {};
for (const [slug, l] of Object.entries(LOGOS)) {
  for (const k of [slug, slug.replace(/dotjs$/, 'js'), l.title, ...l.aliases.filter((a) => typeof a === 'string')]) LOGO_ALIAS[norm(k)] ??= slug;
}
const logoSlug = (name) => LOGO_ALIAS[norm(name)];

function suggest(q, entries, words) {
  const k = String(q).toLowerCase();
  const near = (w) => w === k || (k.length >= 5 && w.length >= 5 && w.slice(0, 5) === k.slice(0, 5)); // "secure" ~ "security"
  const hits = entries.filter(([n, i]) => n.includes(k) || (k.length > 2 && k.includes(n)) || words(i).toLowerCase().split(/\s+/).some(near)).map(([n]) => n);
  return hits.length ? `did you mean: ${hits.slice(0, 6).join(', ')}?` : '';
}
const iconHint = (q) => suggest(q, Object.entries(ICONS), (i) => `${i.th} ${i.en}`) || 'run "node scripts/build.js --list icons" for names';
const logoHint = (q) => suggest(q, Object.entries(LOGOS), (l) => l.title) || 'run "node scripts/build.js --list logos"; any name without a logo can go in as plain text';

// Pixel size from the file header (PNG IHDR / JPEG SOFn), so images can be fitted without a dependency.
function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

// ---------------------------------------------------------------- text rules
const THAI = /[฀-๿]/;
const MARK = /[ัิ-ฺ็-๎]/; // above/below vowels + tone marks: zero advance width
const hasThai = (s) => THAI.test(s);

// NFC + a space between Thai and Latin/digits ("ใช้Claude" -> "ใช้ Claude").
function tidy(s) {
  return String(s)
    .normalize('NFC')
    .replace(/([฀-๿])((?:\*\*)?)([A-Za-z0-9])/g, '$1 $2$3') // "ใช้**GPS**" -> "ใช้ **GPS**"
    .replace(/([A-Za-z0-9%])((?:\*\*)?)([฀-๿])/g, '$1$2 $3');
}
const plain = (t) => String(t).replace(/\*\*/g, '');

// "**คำ**" marks emphasis (bold, theme emphasis color). Returns pptxgenjs runs, or the string when there is
// nothing to emphasise or the marks are unbalanced (then they stay as typed).
function rich(ctx, t, opts) {
  const parts = t.split('**');
  if (parts.length < 3 || parts.length % 2 === 0) return t;
  return parts.map((x, i) => ({ text: x, options: i % 2 ? { ...opts, bold: true, color: ctx.em } : { ...opts } })).filter((r) => r.text);
}

// pptx lineSpacingMultiple; 1.2 in pptx ~= CSS line-height 1.5 for Thai fonts (measured in Google Slides).
const LINE = { th: { head: 1.0, body: 1.2 }, en: { head: 0.95, body: 1.1 } };
const SINGLE_LINE_EM = 1.3; // one pptx "single" line ~= 1.3 x font size for Thai-capable fonts

function textWidth(text, font, size, widths, caps = 1) { // caps > 1: widen capitals (bold all-caps labels)
  const w = widths[font] || { th: 0.6, lat: 0.5 };
  let em = 0;
  for (const ch of plain(text)) {
    if (MARK.test(ch)) continue;
    em += ch === ' ' ? 0.28 : THAI.test(ch) ? w.th : /[A-Z]/.test(ch) ? w.lat * caps : w.lat;
  }
  return em * size; // points
}

function lineCount(text, font, size, innerPt, widths) {
  // ponytail: average-width estimate + 10% slack; Thai breaks at dictionary word edges, so real wraps vary.
  return text.split('\n').reduce((n, para) => n + Math.max(1, Math.ceil((textWidth(para, font, size, widths) * 1.1) / innerPt)), 0);
}

// Every run goes through here: Thai text is never italic, always lang th-TH, Thai line spacing.
function runOpts(ctx, text, role, size, extra = {}) {
  const th = hasThai(text);
  const o = {
    fontFace: ctx.fonts[role],
    fontSize: size,
    color: ctx.t.ink,
    lang: th ? 'th-TH' : 'en-US',
    lineSpacingMultiple: LINE[th ? 'th' : 'en'][role === 'head' ? 'head' : 'body'],
    ...(role === 'head' && ctx.d && ctx.d.boldHead ? { bold: true } : {}),
    ...extra,
  };
  if (th) {
    o.italic = false;
    delete o.charSpacing;
  }
  return o;
}

// ------------------------------------------------------------------- colors
function lum(hex) {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
const HEX = /^#?[0-9a-fA-F]{6}$/;
const hex = (v) => String(v).replace('#', '').toLowerCase();
const tint = (h, amt) => [0, 2, 4].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) + (255 - parseInt(h.slice(i, i + 2), 16)) * amt).toString(16).padStart(2, '0')).join('');

// Theme tokens + user colors, mapped per style (styles/*.json "colorMap"; a theme may override it).
function resolveTheme(style, themeName, colors = {}, warnings = []) {
  const t = { title: undefined, ...style.themes[themeName] };
  const map = t.colorMap || style.colorMap || {};
  const user = { primary: colors.primary && hex(colors.primary), accent: colors.accent && hex(colors.accent) };
  for (const k of ['primary', 'accent']) if (user[k]) (map[k] || []).forEach((tok) => (t[tok] = user[k]));
  const hl = map.highlight;
  if (hl && user[hl.from]) t.highlight = tint(user[hl.from], hl.tint);
  if (!t.title) t.title = t.ink;
  if (contrast(t.title, t.paper) < 4.5) {
    warnings.push(`deck.colors: #${t.title} is too light for titles on #${t.paper} (${contrast(t.title, t.paper).toFixed(1)}:1); titles use ink instead`);
    t.title = t.ink;
  }
  if (contrast(t.stamp, t.paper) < 3) t.stamp = t.ink;
  return t;
}

// Text color on a fill: theme ink or white, whichever reads better; warn if neither passes WCAG.
function inkOn(ctx, fill, size, where) {
  const ink = ctx.t.ink;
  const best = contrast(ink, fill) >= contrast('ffffff', fill) ? ink : 'ffffff';
  const need = size >= 24 ? 3 : 4.5;
  if (contrast(best, fill) < need) ctx.warnings.push(`${where}: low contrast text on #${fill} (${contrast(best, fill).toFixed(1)}:1, need ${need}:1)`);
  return best;
}

// -------------------------------------------------------------- validation
function validateDeck(deck, styles, base = process.cwd()) {
  const errs = [];
  const str = (o, k, p, req) => {
    if (o[k] === undefined || o[k] === null || o[k] === '') {
      if (req) errs.push(`${p}.${k}: required text is missing`);
      return;
    }
    if (typeof o[k] !== 'string') errs.push(`${p}.${k}: must be a string`);
  };
  const arr = (o, k, p, min, max, req = true) => {
    if (o[k] === undefined) {
      if (req) errs.push(`${p}.${k}: required list is missing (needs ${min === max ? min : `${min}-${max}`} items)`);
      return [];
    }
    if (!Array.isArray(o[k])) return errs.push(`${p}.${k}: must be a list`), [];
    if (o[k].length < min || o[k].length > max) errs.push(`${p}.${k}: needs ${min === max ? `exactly ${min}` : `${min}-${max}`} items (found ${o[k].length})`);
    return o[k];
  };
  const obj = (o, k, p, req = true) => {
    if (o[k] === undefined) return req && errs.push(`${p}.${k}: required object is missing`), null;
    if (typeof o[k] !== 'object' || Array.isArray(o[k])) return errs.push(`${p}.${k}: must be an object`), null;
    return o[k];
  };

  const item = (val, p) => (typeof val !== 'string' || !val) && errs.push(`${p}: must be non-empty text`);
  const sticker = (o, p) => o.sticker !== undefined && !STICKERS.includes(o.sticker) &&
    errs.push(`${p}.sticker: unknown "${o.sticker}" (available: ${STICKERS.join(', ')})`);
  const num = (o, k, p) => (typeof o[k] !== 'number' || !Number.isFinite(o[k]) || o[k] < 0) && errs.push(`${p}.${k}: must be a number ≥ 0`);
  const bool = (o, k, p) => o[k] !== undefined && typeof o[k] !== 'boolean' && errs.push(`${p}.${k}: must be true or false`);
  const icon = (o, p) => o.icon !== undefined && !ICONS[o.icon] && errs.push(`${p}.icon: unknown "${o.icon}" (${iconHint(o.icon)})`);
  // User pictures: path relative to the deck.json folder; PNG/JPG up to 5 MB.
  const image = (val, where) => {
    if (val === undefined) return;
    if (typeof val !== 'string' || !val) return errs.push(`${where}: must be a file path like "images/screen.png"`);
    const f = path.resolve(base, val);
    if (!/\.(png|jpe?g)$/i.test(f)) return errs.push(`${where}: "${val}" must be a .png or .jpg file`);
    if (!fs.existsSync(f)) return errs.push(`${where}: file not found: ${f} (paths are relative to the deck.json folder)`);
    if (fs.statSync(f).size > 5 * 1024 * 1024) return errs.push(`${where}: "${val}" is over 5 MB; resize it (1920 px wide is plenty)`);
    if (!imageSize(f)) errs.push(`${where}: "${val}" is not a readable PNG/JPG`);
  };
  // character: a bundled name, a picture path, or { use, at, h, x, y, flip, effect }; up to 2 per slide.
  const character = (o, p) => {
    if (o.character === undefined) return;
    const list = [].concat(o.character);
    if (!list.length || list.length > 2) errs.push(`${p}.character: use 1 or 2 characters (found ${list.length})`);
    list.forEach((c, i) => {
      const q = Array.isArray(o.character) ? `${p}.character[${i}]` : `${p}.character`;
      const v = typeof c === 'string' ? { use: c } : c;
      if (!v || typeof v !== 'object' || typeof v.use !== 'string' || !v.use) return errs.push(`${q}: must be a character name, a picture path, or { "use": "..." }`);
      if (/[./\\]/.test(v.use)) image(v.use, q);
      else if (!CHARACTERS.includes(v.use)) errs.push(`${q}: unknown "${v.use}" (names are <who>-<pose>, who: ${[...new Set(CHARACTERS.map((n) => n.split('-')[0]))].join(', ')}; pose: ${[...new Set(CHARACTERS.map((n) => n.split('-')[1]))].join(', ')}; or a path like "images/me.png")`);
      if (v.at !== undefined && !CHAR_AT.includes(v.at)) errs.push(`${q}.at: unknown "${v.at}" (available: ${CHAR_AT.join(', ')})`);
      if (v.effect !== undefined && !Object.hasOwn(CHAR_FX, v.effect)) errs.push(`${q}.effect: unknown "${v.effect}" (available: ${Object.keys(CHAR_FX).join(', ')})`);
      ['x', 'y', 'h'].forEach((k) => v[k] !== undefined && num(v, k, q));
      if (v.h === 0 || v.h > 6) errs.push(`${q}.h: must be more than 0 and at most 6 (inches)`);
      bool(v, 'flip', q);
    });
  };
  if (!deck || typeof deck !== 'object') return ['deck: top level must be a JSON object'];
  if (!['th', 'en', 'bilingual'].includes(deck.lang || 'th')) errs.push(`deck.lang: use "th", "en" or "bilingual"`);
  const style = styles[deck.style || 'paper-manga'];
  if (!style) errs.push(`deck.style: unknown "${deck.style}" (available: ${Object.keys(styles).join(', ')})`);
  else if (deck.theme && !style.themes[deck.theme]) errs.push(`deck.theme: unknown "${deck.theme}" for ${style.name} (available: ${Object.keys(style.themes).join(', ')})`);
  if (deck.colors !== undefined) {
    const c = obj(deck, 'colors', 'deck', false);
    if (c) for (const [k, v] of Object.entries(c)) {
      if (!['primary', 'accent'].includes(k)) errs.push(`deck.colors.${k}: unknown key (use "primary" and/or "accent")`);
      else if (!HEX.test(String(v))) errs.push(`deck.colors.${k}: "${v}" is not a hex color like "#1B3A6B"`);
    }
  }
  if (deck.font !== undefined) {
    const f = typeof deck.font === 'string' ? { head: deck.font, body: deck.font } : obj(deck, 'font', 'deck', false);
    if (f) for (const [k, v] of Object.entries(f)) {
      if (!['head', 'body'].includes(k)) errs.push(`deck.font.${k}: unknown key (use "head" and/or "body")`);
      else if (!Object.hasOwn(FONTS, v)) errs.push(`deck.font: unknown "${v}" (available: ${Object.keys(FONTS).join(', ')})`);
      else if (!FONTS[v].th && deck.lang !== 'en') errs.push(`deck.font: "${v}" has no Thai letters; use it only with "lang": "en"`);
    }
  }
  if (deck.meta !== undefined) {
    const m = obj(deck, 'meta', 'deck', false);
    if (m) ['author', 'date'].forEach((k) => str(m, k, 'deck.meta', false));
    if (m && m.people !== undefined) arr(m, 'people', 'deck.meta', 1, 3).forEach((pe, i) => {
      const q = `deck.meta.people[${i}]`;
      if (!pe || typeof pe !== 'object') return errs.push(`${q}: must be an object like { "role": "จัดทำโดย", "name": "..." }`);
      str(pe, 'role', q, true);
      str(pe, 'name', q, true);
    });
  }
  const slides = arr(deck, 'slides', 'deck', 1, 60);
  slides.forEach((s, i) => {
    const p = `slides[${i}]`;
    if (!s || typeof s !== 'object') return errs.push(`${p}: must be an object`);
    ['notes', 'title_en', 'subtitle_en'].forEach((k) => str(s, k, p, false));
    const layout = LAYOUTS[s.layout];
    if (!layout) return errs.push(`${p}.layout: unknown "${s.layout}" (available: ${Object.keys(LAYOUTS).join(', ')})`);
    sticker(s, p);
    icon(s, p);
    character(s, p);
    layout.validate(s, p, { str, arr, obj, item, sticker, num, icon, image, bool, fail: (m) => errs.push(m) });
  });
  return errs;
}

// ------------------------------------------------------------- primitives
// New object per call: pptxgenjs mutates option objects. Spread the result: ...shadow(ctx).
const shadow = (ctx, off) => ((off ?? ctx.d.hardShadow) > 0 ? { shadow: { type: 'outer', color: ctx.t.ink, blur: 0, offset: off ?? ctx.d.hardShadow, angle: 45, opacity: 1 } } : {});
const line = (ctx, w, extra = {}) => ((w ?? ctx.d.border) > 0 ? { color: ctx.t.line || ctx.t.ink, width: w ?? ctx.d.border, ...extra } : { type: 'none' });

// Fit check for a box holding one or more paragraphs; records an actionable error.
function fit(ctx, where, items, box, marginPt) {
  const inner = box.w * 72 - 2 * marginPt;
  let height = 0;
  let reported = false;
  for (const it of items) {
    const font = ctx.fonts[it.role];
    const n = lineCount(it.text, font, it.size, inner - (it.indent || 0), ctx.widths);
    const ls = LINE[hasThai(it.text) ? 'th' : 'en'][it.role === 'head' ? 'head' : 'body'];
    height += n * it.size * SINGLE_LINE_EM * ls + (it.after || 0);
    if (it.maxLines && n > it.maxLines) {
      const chars = [...plain(it.text)].length;
      reported = true;
      ctx.fitErrors.push(`${it.where || where}: too long (est. ${n} lines, max ${it.maxLines}). Shorten to about ${Math.floor((chars * it.maxLines) / n * 0.95)} characters (now ${chars}).`);
    }
  }
  const avail = box.h * 72 - 2 * marginPt;
  if (!reported && height > avail) ctx.fitErrors.push(`${where}: text does not fit its box (est. ${Math.round((height / avail) * 100)}% of the space). Cut about ${Math.ceil((1 - avail / height) * 100)}% of the words or split the slide.`);
}

// Estimated height (inches) of stacked paragraphs; used to place the next block right under short text.
function estH(ctx, parts, wIn, marginPt = 0) {
  const inner = wIn * 72 - 2 * marginPt;
  return parts.reduce((h, pt) => {
    const t = tidy(pt.text);
    const n = Math.min(pt.maxLines || 99, lineCount(t, ctx.fonts[pt.role], pt.size, inner, ctx.widths));
    return h + (n * pt.size * SINGLE_LINE_EM * LINE[hasThai(t) ? 'th' : 'en'][pt.role === 'head' ? 'head' : 'body'] + (pt.after || 0)) / 72;
  }, (2 * marginPt) / 72);
}

function addText(ctx, where, text, role, size, box, extra = {}, maxLines) {
  const t = tidy(text);
  const m = extra.margin ?? 4;
  fit(ctx, where, [{ text: t, role, size, maxLines }], box, m);
  const o = { ...runOpts(ctx, t, role, size, extra), ...extra };
  ctx.s.addText(rich(ctx, t, o), { ...box, margin: m, valign: 'top', ...o });
  return t;
}

// Slide title; decor.titleStyle: marker (half-height highlighter) | underline (thin full rule) | bar (short thick accent bar).
// Bilingual decks may add `en` (title_en) as a muted second line.
function title(ctx, where, text, x, w, en) {
  const size = 38;
  const y = en ? 0.3 : 0.42;
  const t = tidy(text);
  const lineW = Math.min(textWidth(t, ctx.fonts.head, size, ctx.widths) / 72, w);
  const deco = { line: { type: 'none' } };
  if (ctx.d.titleStyle === 'marker') ctx.s.addShape(ctx.p.ShapeType.rect, { x: x - 0.08, y: y + 0.5, w: lineW + 0.25, h: 0.36, fill: { color: ctx.t.highlight }, ...deco });
  const align = ctx.d.titleAlign ? { align: ctx.d.titleAlign } : {};
  addText(ctx, where, t, 'head', size, { x, y, w, h: 0.95 }, { margin: 0, valign: 'middle', color: ctx.t.title, ...align }, 1);
  const below = y + (en ? 1.32 : 1.0);
  if (ctx.d.titleStyle === 'underline') ctx.s.addShape(ctx.p.ShapeType.rect, { x, y: below, w, h: 0.03, fill: { color: ctx.t.title }, ...deco });
  if (ctx.d.titleStyle === 'bar') ctx.s.addShape(ctx.p.ShapeType.rect, { x, y: below, w: 1.1, h: 0.09, fill: { color: ctx.t.accent }, ...deco });
  if (en) addText(ctx, `${where.replace(/\.title$/, '')}.title_en`, en, 'sub', 18, { x, y: y + 0.9, w, h: 0.42 }, { margin: 0, transparency: 30, ...align }, 1);
}

function bubble(ctx, where, text, box, size = 20, maxLines = 2) {
  const t = plain(tidy(text));
  const manga = ctx.d.bubbles;
  const fill = manga ? 'ffffff' : ctx.t.highlight;
  fit(ctx, where, [{ text: t, role: 'sub', size, maxLines }], box, 8);
  ctx.s.addText(t, {
    shape: manga ? ctx.p.ShapeType.wedgeRoundRectCallout : ctx.p.ShapeType.rect, ...box, margin: 8,
    align: manga ? 'center' : 'left', valign: 'middle',
    fill: { color: fill }, line: manga ? line(ctx, 2.5) : { type: 'none' }, ...runOpts(ctx, t, 'sub', size, { color: inkOn(ctx, fill, size, where) }),
  });
}

// Manga sound effect in a starburst; without bursts (formal/project) it becomes bold accent-colored text.
function burst(ctx, where, text, box, size = 26, rotate = -8) {
  const t = plain(tidy(text));
  fit(ctx, where, [{ text: t, role: 'head', size, maxLines: 1 }], { w: ctx.d.bursts ? box.w * 0.62 : box.w, h: box.h }, 0);
  if (!ctx.d.bursts) {
    const color = contrast(ctx.t.accent, ctx.t.card) >= 3 ? ctx.t.accent : ctx.t.title;
    return ctx.s.addText(t, { ...box, margin: 0, align: 'center', valign: 'middle', ...runOpts(ctx, t, 'head', size, { color, bold: true }) });
  }
  ctx.s.addText(t, {
    shape: ctx.p.ShapeType.irregularSeal2, ...box, rotate, margin: 0, align: 'center', valign: 'middle',
    fill: { color: ctx.t.accent }, line: line(ctx, 2.5), ...runOpts(ctx, t, 'head', size, { color: inkOn(ctx, ctx.t.accent, size, where) }),
  });
}

function card(ctx, box, o = {}) {
  ctx.s.addShape(ctx.p.ShapeType.rect, {
    ...box, rotate: ctx.d.rotate ? o.rotate || 0 : 0, fill: { color: o.fill || ctx.t.card },
    line: o.dashed ? line(ctx, Math.min(2, ctx.d.border + 0.5), { dashType: 'dash' }) : line(ctx, o.border && Math.min(o.border, ctx.d.border + 0.5)),
    ...(o.shadow === false ? {} : shadow(ctx)),
  });
}

function tape(ctx, x, y, w = 1.3, rotate = -6) {
  if (!ctx.d.tape) return;
  ctx.s.addShape(ctx.p.ShapeType.rect, { x, y, w, h: 0.36, rotate, fill: { color: ctx.t.accent, transparency: 35 }, line: { type: 'none' } });
}

function pin(ctx, cx, y) {
  if (!ctx.d.pins) return;
  ctx.s.addShape(ctx.p.ShapeType.ellipse, { x: cx - 0.17, y, w: 0.34, h: 0.34, fill: { color: ctx.t.accent }, line: line(ctx, 1.5), ...shadow(ctx, 2) });
}

function sticker(ctx, name, box, rotate = 0) {
  if (!name || !ctx.d.stickers) return;
  ctx.s.addImage({ path: path.join(STK, `${name}.png`), ...box, rotate: ctx.d.rotate ? rotate : 0 });
}

// Cartoon helper(s) drawn on top of the finished slide; same styles as stickers.
function characters(ctx, s, where) {
  if (!s.character) return;
  if (!ctx.d.stickers) return ctx.warnings.push(`${where}.character: not shown in style "${ctx.style.name}" (use paper-manga or project)`);
  for (const c of [].concat(s.character)) {
    const v = typeof c === 'string' ? { use: c } : c;
    const file = /[./\\]/.test(v.use) ? path.resolve(ctx.base, v.use) : path.join(CHR, `${v.use}.png`);
    const size = imageSize(file);
    const at = v.at || 'bottom-right';
    const k = Math.min((v.h || 2.2) / size.h, 5 / size.w); // wide pictures stop at 5in
    const w = size.w * k;
    const h = size.h * k;
    const x = v.x ?? (at === 'bottom-left' ? 0.4 : SLIDE_W - 0.75 - w);
    const y = v.y ?? { 'top-right': 0.35, right: (7.5 - h) / 2 }[at] ?? 6.95 - h;
    if (x + w > SLIDE_W || y + h > 7.5) ctx.warnings.push(`${where}.character: "${v.use}" runs off the slide (x ${x.toFixed(1)}, y ${y.toFixed(1)}, ${w.toFixed(1)} x ${h.toFixed(1)} in)`);
    const fx = CHAR_FX[v.effect];
    const e = h * 0.3;
    if (v.effect === 'burst') sticker(ctx, fx, { x: x + w / 2 - h * 0.6, y: y - h * 0.1, w: h * 1.2, h: h * 1.2 });
    else if (fx) sticker(ctx, fx, { x: x - e * 0.75, y, w: e, h: e });
    ctx.s.addImage({ path: file, x, y, w, h, flipH: !!v.flip, altText: v.use });
  }
}

// Meaning icon: Fluent color art (decor.iconSet "color"), else Tabler line art on a tinted disc.
// Concepts without a good emoji (database, api, qr ...) use the line art in every style.
function icon(ctx, name, box) {
  if (ctx.d.iconSet === 'color' && ICONS[name].color) return ctx.s.addImage({ path: path.join(ASSETS, 'icons', 'color', `${name}.png`), ...box });
  ctx.s.addShape(ctx.p.ShapeType.ellipse, { ...box, fill: { color: ctx.t.highlight }, line: ctx.d.border > 1 ? line(ctx, 2) : { type: 'none' } });
  const pad = box.w * 0.2;
  ctx.s.addImage({ path: path.join(ASSETS, 'icons', 'line', `${name}.png`), x: box.x + pad, y: box.y + pad, w: box.w - 2 * pad, h: box.h - 2 * pad });
}

// The picture slot of a slide or panel: a meaning icon if given, else the mood sticker.
const art = (ctx, o, box, rotate) => (o.icon ? icon(ctx, o.icon, box) : sticker(ctx, o.sticker, box, rotate));

// User image fitted inside box without distortion, on a card so it reads as a document/screenshot.
function picture(ctx, val, box, frame = true) {
  const file = path.resolve(ctx.base, val);
  const { w, h } = imageSize(file);
  const r = Math.min(box.w / w, box.h / h);
  const at = { x: box.x + (box.w - w * r) / 2, y: box.y + (box.h - h * r) / 2, w: w * r, h: h * r };
  if (frame) ctx.s.addShape(ctx.p.ShapeType.rect, { ...at, fill: { color: 'ffffff' }, line: line(ctx, Math.min(ctx.d.border || 0.75, 1.5)), ...shadow(ctx, Math.min(ctx.d.hardShadow, 4)) });
  ctx.s.addImage({ path: file, ...at });
}

// Optional one-line subtitle under a slide title; returns the y where the content starts.
function subhead(ctx, s, p) {
  const bi = ctx.lang === 'bilingual' && s.title_en;
  if (!s.subtitle) return bi ? 2.0 : 1.85;
  const y = bi ? 1.8 : 1.5;
  addText(ctx, `${p}.subtitle`, s.subtitle, 'sub', 20, { x: 0.8, y, w: 11.75, h: 0.5 }, { margin: 0, transparency: 20, ...(ctx.d.titleAlign ? { align: ctx.d.titleAlign } : {}) }, 1);
  return y + 0.65;
}

// decor.corners (academic): "circles" = overlapping discs bleeding off two corners; "stripes" = stacked right
// triangles that read as diagonal bands. Framed slides (cover, section, thank-you) use the other two corners
// and a white rounded frame on top, so only the corners show around it. Shapes, not images: user colors apply.
function corners(ctx) {
  if (ctx.d.corners === 'stripes') {
    const tri = (corner, size) => {
      const flip = { tl: { flipV: true }, tr: { rotate: 180 }, bl: {}, br: { flipH: true } }[corner];
      const B = ctx.t.band;
      const T = ctx.t.title;
      for (const [k, color] of [[1, tint(B, 0.55)], [0.9, ctx.t.paper], [0.84, B], [0.6, T], [0.36, tint(T, 0.15)]]) {
        const d = size * k;
        ctx.s.addShape(ctx.p.ShapeType.rtTriangle, {
          x: corner[1] === 'l' ? 0 : SLIDE_W - d, y: corner[0] === 't' ? 0 : 7.5 - d, w: d, h: d, fill: { color }, line: { type: 'none' }, ...flip,
        });
      }
    };
    if (ctx.framed) {
      tri('tr', 3.6);
      tri('bl', 2.9);
      ctx.s.addShape(ctx.p.ShapeType.roundRect, { x: 0.95, y: 0.75, w: SLIDE_W - 1.9, h: 6.0, rectRadius: 0.3, fill: { color: ctx.t.paper }, line: line(ctx, 1) });
    } else {
      tri('tl', 1.25);
      tri('br', 2.5);
    }
    return;
  }
  const c = (x, y, d, color) => ctx.s.addShape(ctx.p.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color }, line: { type: 'none' } });
  c(-0.25, -0.8, 1.05, tint(ctx.t.band, 0.5));
  c(-1.45, -1.45, 2.2, ctx.t.band);
  c(11.15, 6.5, 1.2, tint(ctx.t.band, 0.5));
  c(11.75, 5.95, 2.6, ctx.t.band);
}

function halftone(ctx, box, rotate = 0) {
  if (!ctx.d.halftone) return;
  ctx.s.addImage({ path: path.join(TEX, 'halftone.png'), ...box, rotate, transparency: 78 });
}

function stamp(ctx, where, text, box) {
  if (!ctx.d.stamp) return;
  const t = tidy(text);
  fit(ctx, where, [{ text: t, role: 'head', size: 22, maxLines: 1 }], { w: box.w * 0.8, h: box.h }, 0);
  ctx.s.addText(t, {
    shape: ctx.p.ShapeType.ellipse, ...box, rotate: 12, margin: 0, align: 'center', valign: 'middle',
    fill: { type: 'none' }, line: { color: ctx.t.stamp, width: 3 }, ...runOpts(ctx, t, 'head', 22, { color: ctx.t.stamp }),
  });
}

function pageNo(ctx, n) {
  const color = ctx.d.corners && !ctx.framed ? inkOn(ctx, ctx.t.band, 14, 'page number') : ctx.t.ink; // sits on the corner art
  ctx.s.addText(String(n), { x: 12.25, y: 6.95, w: 0.8, h: 0.4, margin: 0, align: 'right', ...runOpts(ctx, String(n), 'sub', 14, { color }) });
}

// Paragraph runs (heading + bullets) inside one shape so they rotate together.
function runs(ctx, parts) {
  return parts.flatMap((pt, i) => {
    const t = tidy(pt.text);
    const o = { ...runOpts(ctx, t, pt.role, pt.size, pt.extra), ...(pt.bullet ? { bullet: { indent: 18 } } : {}), paraSpaceAfter: pt.after || 0 };
    const r = rich(ctx, t, o);
    const list = typeof r === 'string' ? [{ text: r, options: o }] : r;
    list[list.length - 1].options.breakLine = i < parts.length - 1;
    return list;
  });
}

function textCard(ctx, where, box, parts, o = {}) {
  const m = o.plain ? 0 : 12;
  const fill = o.plain ? ctx.t.paper : o.fill || ctx.t.card;
  const color = inkOn(ctx, fill, 18, where);
  parts.forEach((pt) => (pt.extra = { color, ...(pt.extra || {}) }));
  fit(ctx, where, parts.map((pt) => ({ ...pt, text: tidy(pt.text), indent: pt.bullet ? 18 : 0 })), box, m);
  const frame = o.plain ? {} : {
    shape: o.round ? ctx.p.ShapeType.roundRect : ctx.p.ShapeType.rect, ...(o.round ? { rectRadius: o.round } : {}),
    rotate: ctx.d.rotate ? o.rotate || 0 : 0, fill: { color: fill },
    line: o.noLine ? { type: 'none' } : o.dashed ? line(ctx, Math.min(2, ctx.d.border + 0.5), { dashType: 'dash' }) : line(ctx),
    ...(o.shadow === false ? {} : shadow(ctx)),
  };
  ctx.s.addText(runs(ctx, parts), { ...box, margin: m, valign: o.valign || 'top', ...(o.align ? { align: o.align } : {}), ...frame });
}

// ------------------------------------------------------------------ layouts
// Each layout: validate(slide, path, v) + render(ctx, slide, path). Units: inches on a 13.333 x 7.5 slide.
const L = (ctx) => (th, en) => (ctx.lang === "th" ? th : ctx.lang === "en" ? en : `${th} · ${en}`);

const LAYOUTS = {
  cover: {
    texture: 'ruled',
    framed: () => true,
    validate(s, p, v) {
      ['title'].forEach((k) => v.str(s, k, p, true));
      ['subtitle', 'bubble', 'sfx', 'stamp'].forEach((k) => v.str(s, k, p, false));
    },
    render(ctx, s, p) {
      // coverPanel "none" (academic): centred title across the slide, no side panel
      const open = ctx.d.coverPanel === 'none';
      const X = 1.45;
      const W = open ? SLIDE_W - 2 * X : 6.6;
      const align = open ? 'center' : undefined;
      const bi = ctx.lang === 'bilingual';
      const muted = { transparency: 30 };
      const people = ctx.meta.people || [];
      if (ctx.framed) return framedCover(ctx, s, p, people);
      if (open && s.icon) icon(ctx, s.icon, { x: SLIDE_W / 2 - 0.6, y: 0.35, w: 1.2, h: 1.2 });
      // Text highlight (not a rect) so the marker follows however each app wraps the title.
      const head = [{ text: s.title, role: 'head', size: 52, maxLines: 2, where: `${p}.title`, after: 4,
        extra: { color: ctx.t.title, ...(ctx.d.titleStyle === 'marker' ? { highlight: ctx.t.highlight } : {}) } }];
      if (bi && s.title_en) head.push({ text: s.title_en, role: 'sub', size: 22, maxLines: 1, where: `${p}.title_en`, extra: muted });
      textCard(ctx, `${p}.title`, { x: X, y: 2.2, w: W, h: 2.45 }, head, { plain: true, align, valign: open ? 'bottom' : 'top' });
      // after the title: PowerPoint paints the marker taller than the text, over whatever is under it
      if (s.bubble) bubble(ctx, `${p}.bubble`, s.bubble, open ? { x: SLIDE_W / 2 - 2.7, y: 1.6, w: 5.4, h: 0.6 } : { x: X, y: 0.7, w: 5.4, h: 1.25 }, open ? 20 : 22, open ? 1 : 2);
      if (s.subtitle) {
        const sub = [{ text: s.subtitle, role: 'body', size: 22, maxLines: 2, where: `${p}.subtitle` }];
        if (bi && s.subtitle_en) sub.push({ text: s.subtitle_en, role: 'body', size: 18, maxLines: 1, where: `${p}.subtitle_en`, extra: muted });
        textCard(ctx, `${p}.subtitle`, { x: X, y: 4.75, w: W, h: 1.35 }, sub, { plain: true, align });
      }
      const meta = [...people.map((pe) => `${pe.role} ${pe.name}`), ctx.meta.author, ctx.meta.date].filter(Boolean).join('  ·  ');
      if (meta) addText(ctx, 'deck.meta', meta, 'sub', 16, { x: X, y: 6.25, w: W, h: 0.55 }, { align }, 1);
      if (open) return;
      if (ctx.d.coverPanel === 'manga') {
        card(ctx, { x: 8.45, y: 1.3, w: 4.1, h: 4.9 }, { rotate: 2, border: 3 });
        halftone(ctx, { x: 8.7, y: 1.55, w: 3.6, h: 4.4 }, 2);
        burst(ctx, `${p}.sfx`, s.sfx || '!', { x: 8.95, y: 2.55, w: 3.1, h: 2.3 }, 36);
        tape(ctx, 9.85, 1.1);
        art(ctx, s, { x: 11.0, y: 4.7, w: 1.4, h: 1.4 }, 8);
        if (s.stamp) stamp(ctx, `${p}.stamp`, s.stamp, { x: 11.55, y: 0.3, w: 1.45, h: 1.45 });
      } else {
        const band = { x: 9.2, y: 0, w: SLIDE_W - 9.2, h: 7.5 };
        ctx.s.addShape(ctx.p.ShapeType.rect, { ...band, fill: { color: ctx.t.band }, line: { type: 'none' } });
        if (s.sfx) addText(ctx, `${p}.sfx`, s.sfx, 'head', 40, { x: 9.5, y: 2.9, w: 3.5, h: 1.6 },
          { margin: 0, align: 'center', valign: 'middle', bold: true, color: inkOn(ctx, ctx.t.band, 40, `${p}.sfx`) }, 2);
        if (s.icon || (s.sticker && ctx.d.stickers)) {
          // white disc keeps ink line art readable on any band color
          ctx.s.addShape(ctx.p.ShapeType.ellipse, { x: 10.45, y: 4.75, w: 1.7, h: 1.7, fill: { color: 'ffffff' }, line: { type: 'none' } });
          art(ctx, s, { x: 10.6, y: 4.9, w: 1.4, h: 1.4 });
        }
      }
    },
  },

  panels3: {
    texture: 'ruled',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.arr(s, 'panels', p, 3, 3).forEach((it, i) => {
        if (!it || typeof it !== 'object') return;
        v.str(it, 'caption', `${p}.panels[${i}]`, true);
        ['bubble', 'sfx'].forEach((k) => v.str(it, k, `${p}.panels[${i}]`, false));
        v.sticker(it, `${p}.panels[${i}]`);
        v.icon(it, `${p}.panels[${i}]`);
      });
    },
    render(ctx, s, p) {
      const X = 1.45;
      title(ctx, `${p}.title`, s.title, X, 11.3, ctx.lang === "bilingual" && s.title_en);
      const gap = 0.3;
      const unit = (11.3 - 2 * gap) / 3.35;
      let x = X;
      s.panels.forEach((it, i) => {
        const w = unit * (i === 2 ? 1.35 : 1);
        const y = 1.7;
        const h = 5.0;
        const q = `${p}.panels[${i}]`;
        card(ctx, { x, y, w, h }, { border: 3 });
        if (i === 2) halftone(ctx, { x: x + w - 2.3, y: y + 0.1, w: 2.2, h: 2.2 });
        if (it.sfx) burst(ctx, `${q}.sfx`, it.sfx, { x: x + 0.12, y: y + 0.12, w: 1.9, h: 1.15 }, 20);
        art(ctx, it, { x: x + w - 1.1, y: y + 0.15, w: 0.95, h: 0.95 }, 6);
        if (it.bubble) bubble(ctx, `${q}.bubble`, it.bubble, { x: x + 0.25, y: y + 1.45, w: w - 0.5, h: 1.5 }, 18, 3);
        textCard(ctx, `${q}.caption`, { x: x + 0.2, y: y + h - 1.55, w: w - 0.4, h: 1.35 },
          [{ text: it.caption, role: 'body', size: 18, maxLines: 3, where: `${q}.caption` }],
          { fill: i === 2 ? ctx.t.highlight : ctx.t.paper, shadow: false });
        x += w + gap;
      });
    },
  },

  cards3: {
    texture: 'dotgrid',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.str(s, 'note', p, false);
      v.arr(s, 'cards', p, 3, 3).forEach((it, i) => {
        if (!it || typeof it !== 'object') return;
        v.str(it, 'heading', `${p}.cards[${i}]`, true);
        v.str(it, 'body', `${p}.cards[${i}]`, true);
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      title(ctx, `${p}.title`, s.title, X, 11.75, ctx.lang === "bilingual" && s.title_en);
      const w = (11.75 - 0.9) / 3;
      const rot = [-2, 1.5, -1];
      s.cards.forEach((it, i) => {
        const x = X + i * (w + 0.45);
        const q = `${p}.cards[${i}]`;
        textCard(ctx, q, { x, y: 2.0, w, h: 3.2 }, [
          { text: it.heading, role: 'sub', size: 24, extra: { bold: true }, maxLines: 2, after: 6, where: `${q}.heading` },
          { text: it.body, role: 'body', size: 18, maxLines: 4, where: `${q}.body` },
        ], { rotate: rot[i] });
        pin(ctx, x + w / 2, 1.85);
      });
      if (s.note) textCard(ctx, `${p}.note`, { x: X, y: 5.75, w: 11.75, h: 0.8 }, [{ text: s.note, role: 'sub', size: 20, maxLines: 1, where: `${p}.note` }], { fill: ctx.t.highlight, shadow: false });
    },
  },

  'before-after': {
    texture: 'graph',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      ['sfx', 'proof'].forEach((k) => v.str(s, k, p, false));
      ['before', 'after'].forEach((k) => {
        const o = v.obj(s, k, p);
        if (!o) return;
        v.str(o, 'heading', `${p}.${k}`, false);
        v.arr(o, 'points', `${p}.${k}`, 1, 3).forEach((pt, i) => v.item(pt, `${p}.${k}.points[${i}]`));
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      const tr = L(ctx);
      title(ctx, `${p}.title`, s.title, X, 11.75, ctx.lang === "bilingual" && s.title_en);
      const col = (o, k, box, opts) => textCard(ctx, `${p}.${k}`, box, [
        { text: o.heading || (k === 'before' ? tr('แบบเดิม', 'Before') : tr('แบบใหม่', 'After')), role: 'sub', size: 22, after: 4, maxLines: 1, where: `${p}.${k}.heading`,
          extra: k === 'before' ? { strike: 'sngStrike', color: ctx.t.stamp } : { bold: true } },
        ...o.points.map((pt, i) => ({ text: pt, role: 'body', size: 18, bullet: true, maxLines: 2, after: 2, where: `${p}.${k}.points[${i}]` })),
      ], opts);
      col(s.before, 'before', { x: X, y: 1.7, w: 6.4, h: 2.2 }, { dashed: true, shadow: false });
      ctx.s.addShape(ctx.p.ShapeType.downArrow, { x: X + 2.9, y: 3.98, w: 0.6, h: 0.42, fill: { color: ctx.t.accent }, line: line(ctx, 1.5) });
      col(s.after, 'after', { x: X, y: 4.5, w: 6.4, h: 2.4 }, {});
      const panel = { x: 7.65, y: 1.7, w: 4.9, h: 5.2 };
      card(ctx, panel, { rotate: 1.5, border: 3 });
      halftone(ctx, { x: 7.95, y: 1.95, w: 4.3, h: 4.7 }, 1.5);
      burst(ctx, `${p}.sfx`, s.sfx || tr('ดีขึ้น!', 'Better!'), { x: 8.4, y: 2.3, w: 3.4, h: 2.4 }, 34, 6);
      art(ctx, s, { x: 11.2, y: 1.85, w: 1.15, h: 1.15 }, 8);
      if (s.proof) textCard(ctx, `${p}.proof`, { x: 8.05, y: 5.3, w: 4.1, h: 1.25 }, [{ text: s.proof, role: 'sub', size: 20, maxLines: 2, where: `${p}.proof` }], { fill: ctx.t.highlight, rotate: -1.5, shadow: false });
    },
  },

  closing: {
    texture: 'dotgrid',
    framed: (s) => !s.steps,
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      ['qa', 'contact'].forEach((k) => v.str(s, k, p, false));
      v.arr(s, 'steps', p, 1, 3, false).forEach((st, i) => v.item(st, `${p}.steps[${i}]`));
    },
    render(ctx, s, p) {
      const X = 0.8;
      const tr = L(ctx);
      if (!s.steps) {
        // thank-you slide: big title, then qa and contact as smaller lines, all centred
        const parts = [{ text: s.title, role: 'head', size: 66, maxLines: 2, after: 8, where: `${p}.title`, extra: { color: ctx.t.title } }];
        if (ctx.lang === 'bilingual' && s.title_en) parts.push({ text: s.title_en, role: 'sub', size: 26, maxLines: 1, after: 6, where: `${p}.title_en`, extra: { transparency: 30 } });
        if (s.qa) parts.push({ text: s.qa, role: 'sub', size: 28, maxLines: 1, after: 6, where: `${p}.qa` });
        if (s.contact) parts.push({ text: s.contact, role: 'body', size: 22, maxLines: 2, where: `${p}.contact` });
        const has = s.icon || (s.sticker && ctx.d.stickers);
        if (has) art(ctx, s, { x: SLIDE_W / 2 - 0.65, y: 1.05, w: 1.3, h: 1.3 });
        const top = has ? 2.45 : 1.15;
        textCard(ctx, `${p}.title`, { x: 1.6, y: top, w: SLIDE_W - 3.2, h: 6.4 - top }, parts, { plain: true, align: 'center', valign: 'middle' });
        return;
      }
      title(ctx, `${p}.title`, s.title, X, 11.75, ctx.lang === "bilingual" && s.title_en);
      s.steps.forEach((st, i) => {
        const y = 1.85 + i * 1.5;
        ctx.s.addText(String(i + 1), {
          shape: ctx.p.ShapeType.ellipse, x: X, y, w: 0.85, h: 0.85, margin: 0, align: 'center', valign: 'middle',
          fill: { color: ctx.t.highlight }, line: line(ctx), ...runOpts(ctx, '1', 'head', 26, { color: inkOn(ctx, ctx.t.highlight, 26, `${p}.steps`) }),
        });
        addText(ctx, `${p}.steps[${i}]`, st, 'body', 22, { x: X + 1.05, y: y - 0.1, w: 6.1, h: 1.1 }, { valign: 'middle' }, 2);
      });
      const parts = [{ text: s.qa || tr('ถาม-ตอบ', 'Q&A'), role: 'head', size: 44, maxLines: 2, after: 10, where: `${p}.qa` }];
      if (s.contact) parts.push({ text: s.contact, role: 'body', size: 18, maxLines: 3, where: `${p}.contact` });
      textCard(ctx, `${p}.qa`, { x: 8.55, y: 2.0, w: 4.0, h: 3.4 }, parts, { fill: ctx.t.highlight, rotate: 2 });
      tape(ctx, 9.9, 1.82, 1.3, -5);
      art(ctx, s, { x: 8.0, y: 5.05, w: 1.2, h: 1.2 }, -8);
    },
  },

  stat: {
    texture: 'graph',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      ['note', 'unit'].forEach((k) => v.str(s, k, p, false));
      if (s.bars === undefined) {
        const o = v.obj(s, 'stat', p); // either "stat" (one big number) or "bars" (2-6 bars)
        if (o) {
          ['value', 'label'].forEach((k) => v.str(o, k, `${p}.stat`, true));
          v.str(o, 'context', `${p}.stat`, false);
        }
      } else {
        v.arr(s, 'bars', p, 2, 6).forEach((b, i) => {
          if (!b || typeof b !== 'object') return;
          v.str(b, 'label', `${p}.bars[${i}]`, true);
          v.num(b, 'value', `${p}.bars[${i}]`);
        });
      }
    },
    render(ctx, s, p) {
      const X = 0.8;
      title(ctx, `${p}.title`, s.title, X, 11.75, ctx.lang === 'bilingual' && s.title_en);
      if (s.stat) {
        textCard(ctx, `${p}.stat`, { x: X, y: 1.95, w: 6.6, h: 3.9 }, [
          { text: s.stat.value, role: 'head', size: 96, maxLines: 1, after: 4, where: `${p}.stat.value`, extra: { color: ctx.t.title, bold: !ctx.d.bursts } },
          { text: s.stat.label, role: 'sub', size: 26, maxLines: 2, where: `${p}.stat.label` },
        ], { rotate: -1.5, valign: 'middle' });
        if (s.stat.context) addText(ctx, `${p}.stat.context`, s.stat.context, 'body', 22, { x: 7.9, y: 2.2, w: 4.6, h: 3.0 }, {}, 5);
        // academic's corner circles fill the bottom-right, so the icon sits under the context text there
        art(ctx, s, ctx.d.corners ? { x: 7.9, y: 5.0, w: 1.3, h: 1.3 } : { x: 11.0, y: 5.2, w: 1.4, h: 1.4 }, 8);
      } else {
        const n = s.bars.length;
        const top = 1.9;
        const rowH = 4.5 / n;
        const barH = Math.min(0.62, rowH * 0.62);
        const labelW = 3.0;
        const bx = X + labelW + 0.2;
        const maxW = 11.75 - labelW - 0.2 - 1.7;
        const max = Math.max(...s.bars.map((b) => b.value)) || 1;
        s.bars.forEach((b, i) => {
          const q = `${p}.bars[${i}]`;
          const y = top + i * rowH + (rowH - barH) / 2;
          const w = Math.max(0.06, (maxW * b.value) / max);
          const lead = b.value === max;
          addText(ctx, `${q}.label`, b.label, 'body', 20, { x: X, y: y - 0.15, w: labelW, h: barH + 0.3 }, { align: 'right', valign: 'middle', margin: 0 }, 1);
          ctx.s.addShape(ctx.p.ShapeType.rect, {
            x: bx, y, w, h: barH, fill: { color: ctx.t.accent, transparency: lead ? 0 : 50 },
            line: ctx.d.border > 1 ? line(ctx, 2) : { type: 'none' }, ...(lead && ctx.d.hardShadow ? shadow(ctx, 3) : {}),
          });
          const label = b.value.toLocaleString('en-US') + (s.unit || '');
          addText(ctx, `${q}.value`, label, 'sub', 20, { x: bx + w + 0.12, y: y - 0.15, w: 1.55, h: barH + 0.3 }, { valign: 'middle', margin: 0, bold: true }, 1);
        });
      }
      if (s.note) addText(ctx, `${p}.note`, s.note, 'body', 18, { x: X, y: 6.45, w: 10.6, h: 0.5 }, { margin: 0 }, 1);
    },
  },

  table: {
    texture: 'graph',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.str(s, 'note', p, false);
      const cols = v.arr(s, 'columns', p, 2, 4);
      cols.forEach((c, i) => v.item(c, `${p}.columns[${i}]`));
      v.arr(s, 'rows', p, 1, 6).forEach((r, i) => {
        if (!Array.isArray(r)) return v.fail(`${p}.rows[${i}]: must be a list of cells`);
        if (r.length !== cols.length) v.fail(`${p}.rows[${i}]: needs ${cols.length} cells, one per column (found ${r.length})`);
        r.forEach((c, j) => v.item(c, `${p}.rows[${i}][${j}]`));
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const cols = s.columns.length;
      const colW = W / cols;
      const size = cols === 4 ? 16 : 18;
      const m = 6;
      const headFill = ctx.d.titleStyle === 'marker' ? ctx.t.highlight : ctx.t.title;
      const border = { type: 'solid', pt: Math.min(ctx.d.border, 1.5), color: ctx.t.line || ctx.t.ink };
      const heights = [];
      const cell = (text, where, fill, role, bold) => {
        const t = tidy(text);
        const n = lineCount(t, ctx.fonts[role], size, colW * 72 - 2 * m, ctx.widths);
        if (n > 2) ctx.fitErrors.push(`${where}: too long for a table cell (est. ${n} lines, max 2). Shorten to about ${Math.floor(([...t].length * 2) / n * 0.95)} characters.`);
        const o = runOpts(ctx, t, role, size, { color: inkOn(ctx, fill, size, where), bold });
        return { n, c: { text: rich(ctx, t, o), options: { ...o, fill: { color: fill }, border, margin: m, valign: 'middle' } } };
      };
      const rows = [s.columns.map((c, j) => cell(c, `${p}.columns[${j}]`, headFill, 'sub', true)),
        ...s.rows.map((r, i) => r.map((c, j) => cell(c, `${p}.rows[${i}][${j}]`, ctx.t.card, 'body', false)))];
      rows.forEach((r) => heights.push(Math.max(0.55, (Math.max(...r.map((x) => x.n)) * size * SINGLE_LINE_EM * LINE.th.body + 2 * m) / 72)));
      const total = heights.reduce((a, b) => a + b, 0);
      if (total > 4.45) ctx.fitErrors.push(`${p}.rows: table too tall (est. ${total.toFixed(1)} in, max 4.45). Remove rows or shorten cells.`);
      ctx.s.addTable(rows.map((r) => r.map((x) => x.c)), { x: X, y: 1.85, w: W, colW: Array(cols).fill(colW), rowH: heights });
      tape(ctx, X - 0.25, 1.68, 1.2, -8);
      if (s.note) addText(ctx, `${p}.note`, s.note, 'body', 18, { x: X, y: 6.45, w: 10.6, h: 0.5 }, { margin: 0 }, 1);
    },
  },

  timeline: {
    texture: 'dotgrid',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.arr(s, 'steps', p, 3, 6).forEach((st, i) => {
        if (!st || typeof st !== 'object') return v.fail(`${p}.steps[${i}]: must be an object with label and text`);
        v.str(st, 'label', `${p}.steps[${i}]`, true);
        v.str(st, 'text', `${p}.steps[${i}]`, true);
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const n = s.steps.length;
      const slot = W / n;
      const maxLines = n > 4 ? 5 : 4;
      const cardH = Math.min(2.7, Math.max(1.2, Math.max(...s.steps.map((st) => estH(ctx, [{ text: st.text, role: 'body', size: 18, maxLines }], slot - 0.2, 12))) + 0.15));
      // group = label (1.15 above line) + card (0.6 below line + cardH); centre it in the 1.85-6.6in band
      const lineY = Math.max(3.0, 1.85 + 1.15 + (4.75 - (1.75 + cardH)) / 2);
      const thick = ctx.d.border > 1 ? 0.06 : 0.03;
      ctx.s.addShape(ctx.p.ShapeType.rect, { x: X, y: lineY - thick / 2, w: W, h: thick, fill: { color: ctx.t.title }, line: { type: 'none' } });
      s.steps.forEach((st, i) => {
        const q = `${p}.steps[${i}]`;
        const cx = X + slot * (i + 0.5);
        addText(ctx, `${q}.label`, st.label, 'sub', 22, { x: cx - slot / 2 + 0.05, y: lineY - 1.15, w: slot - 0.1, h: 0.75 }, { align: 'center', valign: 'bottom', bold: true }, 1);
        const fill = i === n - 1 ? ctx.t.accent : ctx.t.highlight;
        ctx.s.addText(String(i + 1), {
          shape: ctx.p.ShapeType.ellipse, x: cx - 0.3, y: lineY - 0.3, w: 0.6, h: 0.6, margin: 0, align: 'center', valign: 'middle',
          fill: { color: fill }, line: line(ctx), ...runOpts(ctx, '1', 'head', 18, { color: inkOn(ctx, fill, 18, q), bold: true }),
        });
        textCard(ctx, `${q}.text`, { x: cx - slot / 2 + 0.1, y: lineY + 0.6, w: slot - 0.2, h: cardH },
          [{ text: st.text, role: 'body', size: 18, maxLines, where: `${q}.text` }], { rotate: i % 2 ? 1.2 : -1.2 });
      });
    },
  },

  section: {
    texture: 'dotgrid',
    framed: (s) => !s.quote,
    validate(s, p, v) {
      ['kicker', 'subtitle', 'sfx'].forEach((k) => v.str(s, k, p, false));
      if (s.quote !== undefined) {
        const q = v.obj(s, 'quote', p);
        if (q) {
          v.str(q, 'text', `${p}.quote`, true);
          v.str(q, 'by', `${p}.quote`, false);
        }
      } else v.str(s, 'title', p, true); // a section divider needs "title"; a quote slide needs "quote"
    },
    render(ctx, s, p) {
      const X = 1.1;
      const manga = ctx.d.coverPanel === 'manga';
      if (ctx.framed) {
        const parts = [];
        if (s.kicker) parts.push({ text: s.kicker, role: 'sub', size: 24, maxLines: 1, after: 6, where: `${p}.kicker`, extra: { transparency: 25 } });
        parts.push({ text: s.title, role: 'head', size: 60, maxLines: 2, after: 6, where: `${p}.title`, extra: { color: ctx.t.title } });
        if (ctx.lang === 'bilingual' && s.title_en) parts.push({ text: s.title_en, role: 'sub', size: 24, maxLines: 1, after: 6, where: `${p}.title_en`, extra: { transparency: 30 } });
        if (s.subtitle) parts.push({ text: s.subtitle, role: 'body', size: 24, maxLines: 2, where: `${p}.subtitle` });
        if (s.icon) icon(ctx, s.icon, { x: SLIDE_W / 2 - 0.7, y: 1.15, w: 1.4, h: 1.4 });
        const top = s.icon ? 2.65 : 1.15;
        textCard(ctx, `${p}.title`, { x: 1.6, y: top, w: SLIDE_W - 3.2, h: 6.4 - top }, parts, { plain: true, align: 'center', valign: 'middle' });
        return;
      }
      if (!manga && !ctx.d.corners) ctx.s.addShape(ctx.p.ShapeType.rect, { x: 0, y: 0, w: 0.45, h: 7.5, fill: { color: ctx.t.band }, line: { type: 'none' } });
      if (s.quote) {
        const markColor = contrast(ctx.t.accent, ctx.t.paper) >= 3 ? ctx.t.accent : ctx.t.title;
        ctx.s.addText('“', { x: X, y: 0.7, w: 1.8, h: 2.0, margin: 0, ...runOpts(ctx, '“', 'head', 160, { color: markColor }) });
        const qt = [{ text: s.quote.text, role: 'head', size: 36, maxLines: 4, where: `${p}.quote.text`, extra: { color: ctx.t.title } }];
        const qh = Math.min(3.3, estH(ctx, qt, 8.4) + 0.1);
        textCard(ctx, `${p}.quote.text`, { x: X + 0.3, y: 2.45, w: 8.4, h: 3.3 }, qt, { plain: true });
        if (s.quote.by) addText(ctx, `${p}.quote.by`, `— ${s.quote.by}`, 'sub', 22, { x: X + 0.3, y: 2.45 + qh + 0.25, w: 8.4, h: 0.6 }, { margin: 0 }, 1);
      } else {
        if (s.kicker) addText(ctx, `${p}.kicker`, s.kicker, 'sub', 24, { x: X, y: ctx.d.titleStyle === 'marker' ? 1.45 : 1.85, w: 8.4, h: 0.6 }, { margin: 0, transparency: 25 }, 1);
        const head = [{ text: s.title, role: 'head', size: 60, maxLines: 2, after: 4, where: `${p}.title`,
          extra: { color: ctx.t.title, ...(ctx.d.titleStyle === 'marker' ? { highlight: ctx.t.highlight } : {}) } }];
        if (ctx.lang === 'bilingual' && s.title_en) head.push({ text: s.title_en, role: 'sub', size: 24, maxLines: 1, where: `${p}.title_en`, extra: { transparency: 30 } });
        textCard(ctx, `${p}.title`, { x: X, y: 2.5, w: 8.4, h: 2.75 }, head, { plain: true });
        const th = Math.min(2.75, estH(ctx, head, 8.4) + 0.1);
        if (s.subtitle) addText(ctx, `${p}.subtitle`, s.subtitle, 'body', 24, { x: X, y: 2.5 + th + 0.2, w: 8.4, h: 1.1 }, { margin: 0 }, 2);
      }
      if (manga) halftone(ctx, { x: 9.7, y: 3.7, w: 3.6, h: 3.8 });
      if (s.sfx) burst(ctx, `${p}.sfx`, s.sfx, { x: 9.7, y: 1.2, w: 3.2, h: 2.3 }, 32, 8);
      art(ctx, s, { x: 10.3, y: s.sfx ? 3.9 : 2.3, w: 2.2, h: 2.2 }, 8);
    },
  },

  // One big picture that *means* the topic (icon or user image) + title + 2-5 short points.
  focus: {
    texture: 'dotgrid',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      if (s.icon === undefined && s.image === undefined) v.fail(`${p}: needs "icon" (see --list icons) or "image" (path to a PNG/JPG)`);
      v.image(s.image, `${p}.image`);
      v.arr(s, 'points', p, 2, 5).forEach((pt, i) => v.item(pt, `${p}.points[${i}]`));
      v.bool(s, 'numbered', p);
    },
    render(ctx, s, p) {
      const X = 5.75;
      const W = 6.8;
      if (ctx.d.titleAlign === 'center') {
        // title across the top (like every other slide in this look), picture left, points right
        const bi = ctx.lang === 'bilingual' && s.title_en;
        title(ctx, `${p}.title`, s.title, 0.8, 11.75, bi);
        const top = bi ? 2.0 : 1.7;
        if (s.image) picture(ctx, s.image, { x: 0.9, y: top, w: 4.4, h: 6.8 - top });
        else icon(ctx, s.icon, { x: 1.55, y: (top + 6.8) / 2 - 1.5, w: 3.0, h: 3.0 });
        const pts = s.points.map((pt, i) => ({ text: s.numbered ? `${i + 1}. ${pt}` : pt, role: 'body', size: 24, bullet: !s.numbered, maxLines: 2, after: 8, where: `${p}.points[${i}]` }));
        const h = Math.min(6.8 - top, estH(ctx, pts, W) + 0.2);
        textCard(ctx, `${p}.points`, { x: X, y: (top + 6.8) / 2 - h / 2, w: W, h }, pts, { plain: true });
        return;
      }
      if (s.image) picture(ctx, s.image, { x: 0.7, y: 1.0, w: 4.6, h: 5.5 });
      else icon(ctx, s.icon, { x: 1.0, y: 1.85, w: 3.8, h: 3.8 });
      const parts = [{ text: s.title, role: 'head', size: 38, maxLines: 2, after: 8, where: `${p}.title`,
        extra: { color: ctx.t.title, ...(ctx.d.titleStyle === 'marker' ? { highlight: ctx.t.highlight } : {}) } }];
      if (ctx.lang === 'bilingual' && s.title_en) parts.push({ text: s.title_en, role: 'sub', size: 20, maxLines: 1, after: 8, where: `${p}.title_en`, extra: { transparency: 30 } });
      s.points.forEach((pt, i) => parts.push({ text: s.numbered ? `${i + 1}. ${pt}` : pt, role: 'body', size: 24, bullet: !s.numbered, maxLines: 2, after: 8, where: `${p}.points[${i}]` }));
      const h = Math.min(6.0, estH(ctx, parts, W) + 0.25);
      textCard(ctx, `${p}.points`, { x: X, y: Math.max(0.75, 3.75 - h / 2), w: W, h }, parts, { plain: true });
    },
  },

  // 2-6 parts, each with an icon, a heading and an optional short line. Rows: 2-3 = one row, 4 = 2+2,
  // 5 = 3+2, 6 = 3+3; decor.cardless (academic stripes) drops the card boxes and puts heading-only
  // items (problems, people, roles) in one row.
  'icon-cards': {
    texture: 'dotgrid',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.str(s, 'subtitle', p, false);
      v.bool(s, 'numbered', p);
      v.arr(s, 'cards', p, 2, 6).forEach((c, i) => {
        const q = `${p}.cards[${i}]`;
        if (!c || typeof c !== 'object') return v.fail(`${q}: must be an object with icon, heading and body`);
        v.str(c, 'heading', q, true);
        v.str(c, 'body', q, false);
        if (c.icon === undefined) v.fail(`${q}.icon: required (see --list icons)`);
        else v.icon(c, q);
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const top = subhead(ctx, s, p);
      const H = 6.85 - top;
      const n = s.cards.length;
      const rows = ctx.d.cardless && s.cards.every((c) => !c.body) ? [n] : n <= 3 ? [n] : n === 4 ? [2, 2] : [3, n - 3];
      const text = (c, i, maxBody, align = {}) => [
        { text: s.numbered ? `${i + 1}. ${c.heading}` : c.heading, role: 'sub', size: 22, maxLines: 2, after: 4, where: `${p}.cards[${i}].heading`, extra: { bold: true, color: ctx.t.title, ...align } },
        ...(c.body ? [{ text: c.body, role: 'body', size: 18, maxLines: maxBody, where: `${p}.cards[${i}].body`, extra: align }] : []),
      ];
      const gap = rows.length > 1 || ctx.d.cardless ? 0.3 : 0.4;
      const cols = Math.max(...rows);
      const cw = (W - gap * (cols - 1)) / cols;
      const rowX = (k) => X + (W - (k * cw + (k - 1) * gap)) / 2; // a short second row is centred
      if (ctx.d.cardless && rows.length === 1) {
        // open row: numbered items read heading-then-icon (problem 1, 2, 3 ...), others icon-then-heading
        const ch = (H - 0.3 * (rows.length - 1)) / rows.length;
        const is = rows.length > 1 ? 1.05 : n > 4 ? 1.45 : 1.6;
        let i = 0;
        rows.forEach((k, r) => {
          const row = s.cards.slice(i, i + k).map((c, j) => ({ c, i: i + j, parts: text(c, i + j, rows.length > 1 ? 2 : 3, { align: 'center' }) }));
          const th = Math.min(ch - is - 0.15, Math.max(...row.map((it) => estH(ctx, it.parts, cw))) + 0.05);
          const y = top + r * (ch + 0.3) + Math.max(0, (ch - is - 0.15 - th) / 2);
          row.forEach((it, j) => {
            const x = rowX(k) + j * (cw + gap);
            icon(ctx, it.c.icon, { x: x + (cw - is) / 2, y: s.numbered ? y + th + 0.15 : y, w: is, h: is });
            textCard(ctx, `${p}.cards[${it.i}]`, { x, y: s.numbered ? y : y + is + 0.15, w: cw, h: th }, it.parts, { plain: true, align: 'center' });
          });
          i += k;
        });
        return;
      }
      if (rows.length > 1) {
        const ch = Math.min(2.2, (H - 0.3) / 2);
        const is = cols === 2 ? 1.1 : 0.9;
        let i = 0;
        rows.forEach((k, r) => {
          for (let j = 0; j < k; j++, i++) {
            const c = s.cards[i];
            const x = rowX(k) + j * (cw + gap);
            const y = top + r * (ch + 0.3);
            if (!ctx.d.cardless) card(ctx, { x, y, w: cw, h: ch });
            icon(ctx, c.icon, { x: x + 0.25, y: y + (ch - is) / 2, w: is, h: is });
            textCard(ctx, `${p}.cards[${i}]`, { x: x + is + 0.45, y: y + 0.15, w: cw - is - 0.6, h: ch - 0.3 }, text(c, i, 3), { plain: true, valign: 'middle' });
          }
        });
        return;
      }
      const textH = Math.max(...s.cards.map((c, i) => estH(ctx, text(c, i, 4), cw - 0.5)));
      const ch = Math.min(H, Math.max(3.0, 1.85 + textH + 0.3));
      s.cards.forEach((c, i) => {
        const x = X + i * (cw + gap);
        card(ctx, { x, y: top, w: cw, h: ch });
        icon(ctx, c.icon, { x: x + 0.3, y: top + 0.3, w: 1.25, h: 1.25 });
        textCard(ctx, `${p}.cards[${i}]`, { x: x + 0.25, y: top + 1.75, w: cw - 0.5, h: ch - 1.9 }, text(c, i, 4), { plain: true });
      });
    },
  },

  // Talk outline as pills: 2-12 items, one column up to 6, then two.
  agenda: {
    texture: 'dotgrid',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.str(s, 'subtitle', p, false);
      v.bool(s, 'numbered', p);
      v.arr(s, 'items', p, 2, 12).forEach((it, i) => v.item(it, `${p}.items[${i}]`));
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const top = subhead(ctx, s, p);
      const n = s.items.length;
      const cols = n > 6 ? 2 : 1;
      const per = Math.ceil(n / cols);
      const size = 20;
      const h = 0.66;
      const gap = per > 5 ? 0.14 : 0.24;
      const colW = cols === 2 ? 5.4 : 7.4;
      const x0 = X + (W - (cols * colW + (cols - 1) * 0.6)) / 2;
      const y0 = top + Math.max(0, (6.85 - top - (per * h + (per - 1) * gap)) / 2);
      const fill = ctx.t.band || ctx.t.highlight;
      s.items.forEach((it, i) => {
        const q = `${p}.items[${i}]`;
        const t = plain(tidy(s.numbered ? `${i + 1}. ${it}` : it));
        fit(ctx, q, [{ text: t, role: 'sub', size, maxLines: 1 }], { w: colW, h }, 6);
        const w = Math.min(colW, (textWidth(t, ctx.fonts.sub, size, ctx.widths, 1.35) * 1.2) / 72 + 0.6); // bold text, wider capitals
        ctx.s.addText(t, {
          shape: ctx.p.ShapeType.roundRect, rectRadius: h / 2, x: x0 + Math.floor(i / per) * (colW + 0.6), y: y0 + (i % per) * (h + gap), w, h,
          margin: 6, align: 'center', valign: 'middle', fill: { color: fill }, line: ctx.t.band ? { type: 'none' } : line(ctx),
          ...runOpts(ctx, t, 'sub', size, { color: inkOn(ctx, fill, size, q), bold: true }),
        });
      });
    },
  },

  // Longer lists that must be complete (scope, objectives): 3-12 items, numbered by default, 2 columns over 6.
  list: {
    texture: 'ruled',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.str(s, 'subtitle', p, false);
      v.bool(s, 'numbered', p);
      const items = v.arr(s, 'items', p, 3, 12);
      items.forEach((it, i) => v.item(it, `${p}.items[${i}]`));
      if (s.icon !== undefined && items.length > 6) v.fail(`${p}.icon: shown only on lists of up to 6 items (found ${items.length}); remove it or split the list`);
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const top = subhead(ctx, s, p);
      const n = s.items.length;
      const cols = n > 6 ? 2 : 1;
      const size = n > 10 ? 18 : n > 6 ? 20 : 22;
      const num = s.numbered !== false;
      const parts = (arr, off) => arr.map((it, j) => ({ text: num ? `${off + j + 1}. ${it}` : it, role: 'body', size, bullet: !num, maxLines: 2, after: 6, where: `${p}.items[${off + j}]` }));
      const iconH = s.icon ? 1.4 : 0;
      const avail = 6.85 - top - iconH;
      const per = Math.ceil(n / cols);
      const cw = cols === 2 ? (W - 0.5) / 2 : 9.8;
      const groups = cols === 2 ? [parts(s.items.slice(0, per), 0), parts(s.items.slice(per), per)] : [parts(s.items, 0)];
      const h = Math.min(avail, Math.max(...groups.map((g) => estH(ctx, g, cw))) + 0.15);
      const y = top + (avail - h) / 2;
      const x0 = X + (W - (cols * cw + (cols - 1) * 0.5)) / 2;
      groups.forEach((g, k) => textCard(ctx, `${p}.items`, { x: x0 + k * (cw + 0.5), y, w: cw, h }, g, { plain: true }));
      if (s.icon) icon(ctx, s.icon, { x: SLIDE_W / 2 - 0.6, y: y + h + 0.15, w: 1.2, h: 1.2 });
    },
  },

  // Work plan as a Gantt table: periods across, one shaded span per row.
  plan: {
    texture: 'graph',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      ['subtitle', 'note'].forEach((k) => v.str(s, k, p, false));
      const per = v.arr(s, 'periods', p, 3, 12);
      per.forEach((x, i) => v.item(x, `${p}.periods[${i}]`));
      if (new Set(per).size !== per.length) v.fail(`${p}.periods: labels must be unique`);
      v.arr(s, 'rows', p, 1, 8).forEach((r, i) => {
        const q = `${p}.rows[${i}]`;
        if (!r || typeof r !== 'object') return v.fail(`${q}: must be an object with label, from and to`);
        v.str(r, 'label', q, true);
        const at = (k) => (per.includes(r[k]) ? per.indexOf(r[k]) : (v.fail(`${q}.${k}: "${r[k]}" is not one of the periods (${per.join(', ')})`), -1));
        const a = at('from');
        const b = at('to');
        if (a >= 0 && b >= 0 && b < a) v.fail(`${q}: "to" (${r.to}) comes before "from" (${r.from})`);
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const top = subhead(ctx, s, p);
      const k = s.periods.length;
      const labelW = 2.6;
      const cw = (W - labelW) / k;
      const size = k > 9 ? 14 : 16;
      const border = { type: 'solid', pt: 1, color: ctx.t.line || ctx.t.ink };
      const head = ctx.t.title;
      const on = ctx.t.band ? tint(ctx.t.band, 0.35) : ctx.t.accent;
      const cell = (text, fill, where, role = 'body', bold = false) => ({
        text, options: { ...runOpts(ctx, text, role, size, { color: inkOn(ctx, fill, size, where), bold }), fill: { color: fill }, border, margin: 4, valign: 'middle', align: role === 'sub' ? 'center' : 'left' },
      });
      const check = (t, w, max, where) => {
        const nl = lineCount(t, ctx.fonts.body, size, w * 72 - 8, ctx.widths);
        if (nl > max) ctx.fitErrors.push(`${where}: too long for its cell (est. ${nl} lines, max ${max}). Shorten to about ${Math.floor(([...plain(t)].length * max) / nl * 0.95)} characters.`);
      };
      const hdr = [cell(tidy(L(ctx)('งาน', 'Task')), head, `${p}.periods`, 'sub', true),
        ...s.periods.map((x, i) => (check(tidy(x), cw, 1, `${p}.periods[${i}]`), cell(tidy(x), head, `${p}.periods[${i}]`, 'sub', true)))];
      const body = s.rows.map((r, i) => {
        const a = s.periods.indexOf(r.from);
        const b = s.periods.indexOf(r.to);
        check(tidy(r.label), labelW, 2, `${p}.rows[${i}].label`);
        return [cell(tidy(r.label), ctx.t.paper, `${p}.rows[${i}]`), ...s.periods.map((_, j) => cell('', j >= a && j <= b ? on : ctx.t.paper, `${p}.rows[${i}]`))];
      });
      const rh = Math.min(0.75, (6.85 - top - 0.55 - (s.note ? 0.55 : 0)) / s.rows.length);
      ctx.s.addTable([hdr, ...body], { x: X, y: top, w: W, colW: [labelW, ...Array(k).fill(cw)], rowH: [0.55, ...Array(s.rows.length).fill(rh)] });
      if (s.note) addText(ctx, `${p}.note`, s.note, 'body', 18, { x: X, y: 6.45, w: 10.6, h: 0.5 }, { margin: 0 }, 1);
    },
  },

  // Technology logos grouped in columns (Frontend / Backend / ...). Unknown names become name chips.
  'tech-stack': {
    texture: 'graph',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.str(s, 'subtitle', p, false);
      v.arr(s, 'groups', p, 2, 5).forEach((g, i) => {
        const q = `${p}.groups[${i}]`;
        if (!g || typeof g !== 'object') return v.fail(`${q}: must be an object with name and items`);
        v.str(g, 'name', q, true);
        v.arr(g, 'items', q, 1, 6).forEach((it, j) => {
          const r = `${q}.items[${j}]`;
          if (typeof it === 'string') return v.item(it, r);
          if (!it || typeof it !== 'object') return v.fail(`${r}: use a name like "Docker", or {name, logo?, image?}, or {text}`);
          if (it.text !== undefined) return v.str(it, 'text', r, true);
          v.str(it, 'name', r, true);
          if (it.logo !== undefined && !LOGOS[it.logo]) v.fail(`${r}.logo: unknown "${it.logo}" (${logoHint(it.logo)})`);
          v.image(it.image, `${r}.image`);
        });
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const top = subhead(ctx, s, p);
      const n = s.groups.length;
      const gap = 0.25;
      const cw = (W - gap * (n - 1)) / n;
      const h = 6.85 - top;
      s.groups.forEach((g, i) => {
        const q = `${p}.groups[${i}]`;
        const x = X + i * (cw + gap);
        card(ctx, { x, y: top, w: cw, h }, { shadow: false });
        addText(ctx, `${q}.name`, g.name, 'sub', 22, { x: x + 0.1, y: top + 0.12, w: cw - 0.2, h: 0.55 }, { align: 'center', valign: 'middle', bold: true, color: ctx.t.title, margin: 0 }, 1);
        ctx.s.addShape(ctx.p.ShapeType.rect, { x: x + 0.25, y: top + 0.75, w: cw - 0.5, h: 0.025, fill: { color: ctx.t.line || ctx.t.ink }, line: { type: 'none' } });
        const per = g.items.length > 3 ? 2 : 1;
        const tileW = (cw - 0.2) / per;
        const rows = Math.ceil(g.items.length / per);
        const tileH = Math.min(1.35, (h - 1.0) / rows);
        const y0 = top + 0.9 + (h - 1.0 - rows * tileH) / 2; // centre short columns
        g.items.forEach((it, j) => techTile(ctx, `${q}.items[${j}]`, it,
          { x: x + 0.1 + (j % per) * tileW, y: y0 + Math.floor(j / per) * tileH, w: tileW, h: tileH }));
      });
    },
  },

  // Real screenshots / scanned documents: 1-2 columns, each a heading, a short caption and 1-3 images.
  showcase: {
    texture: 'graph',
    validate(s, p, v) {
      v.str(s, 'title', p, true);
      v.str(s, 'subtitle', p, false);
      v.arr(s, 'items', p, 1, 2).forEach((it, i) => {
        const q = `${p}.items[${i}]`;
        if (!it || typeof it !== 'object') return v.fail(`${q}: must be an object with heading and images`);
        v.str(it, 'heading', q, true);
        v.str(it, 'caption', q, false);
        v.arr(it, 'images', q, 1, 3).forEach((im, j) => (im === undefined ? v.fail(`${q}.images[${j}]: missing`) : v.image(im, `${q}.images[${j}]`)));
      });
    },
    render(ctx, s, p) {
      const X = 0.8;
      const W = 11.75;
      title(ctx, `${p}.title`, s.title, X, W, ctx.lang === 'bilingual' && s.title_en);
      const top = subhead(ctx, s, p);
      const n = s.items.length;
      const gap = 0.5;
      const cw = (W - gap * (n - 1)) / n;
      s.items.forEach((it, i) => {
        const q = `${p}.items[${i}]`;
        const x = X + i * (cw + gap);
        const parts = [{ text: it.heading, role: 'sub', size: 24, maxLines: 2, after: 4, where: `${q}.heading`, extra: { bold: true, color: ctx.t.title } }];
        if (it.caption) parts.push({ text: it.caption, role: 'body', size: 18, maxLines: 2, where: `${q}.caption` });
        const th = estH(ctx, parts, cw) + 0.05;
        textCard(ctx, q, { x, y: top, w: cw, h: th }, parts, { plain: true });
        const iy = top + th + 0.25;
        const k = it.images.length;
        const iw = (cw - 0.25 * (k - 1)) / k;
        it.images.forEach((im, j) => picture(ctx, im, { x: x + j * (iw + 0.25), y: iy, w: iw, h: 6.85 - iy }));
      });
    },
  },
};

// Cover inside the white frame (academic stripes): title, subtitle in a pill, then one column per person
// ("จัดทำโดย" / "อาจารย์ที่ปรึกษา"), all centred.
function framedCover(ctx, s, p, people) {
  const X = 1.45;
  const W = SLIDE_W - 2 * X;
  const c = SLIDE_W / 2;
  let y = 1.05;
  if (s.icon) {
    icon(ctx, s.icon, { x: c - 0.45, y, w: 0.9, h: 0.9 });
    y += 1.0;
  }
  if (s.bubble) {
    bubble(ctx, `${p}.bubble`, s.bubble, { x: c - 2.7, y, w: 5.4, h: 0.55 }, 18, 1);
    y += 0.7;
  }
  const head = [{ text: s.title, role: 'head', size: 52, maxLines: 2, after: 4, where: `${p}.title`, extra: { color: ctx.t.title } }];
  if (ctx.lang === 'bilingual' && s.title_en) head.push({ text: s.title_en, role: 'sub', size: 22, maxLines: 1, where: `${p}.title_en`, extra: { transparency: 30 } });
  const tb = Math.max(2.95, y + 1.3);
  textCard(ctx, `${p}.title`, { x: X, y, w: W, h: tb - y }, head, { plain: true, align: 'center', valign: 'bottom' });
  y = tb + 0.15;
  if (s.subtitle) {
    const sub = [{ text: s.subtitle, role: 'sub', size: 22, maxLines: 2, where: `${p}.subtitle` }];
    if (ctx.lang === 'bilingual' && s.subtitle_en) sub.push({ text: s.subtitle_en, role: 'body', size: 18, maxLines: 1, where: `${p}.subtitle_en` });
    const w = Math.min(W - 1, Math.max(...sub.map((pt) => textWidth(tidy(pt.text), ctx.fonts[pt.role], pt.size, ctx.widths))) / 72 * 1.1 + 0.6);
    const h = estH(ctx, sub, w, 12) + 0.05;
    textCard(ctx, `${p}.subtitle`, { x: c - w / 2, y, w, h }, sub,
      ctx.d.pill ? { fill: ctx.t.band, round: 0.22, noLine: true, shadow: false, align: 'center', valign: 'middle' } : { plain: true, align: 'center' });
    y += h;
  }
  if (people.length) {
    const py = Math.max(y + 0.3, 4.6);
    const cw = Math.min(4.4, W / people.length);
    people.forEach((pe, i) => textCard(ctx, `deck.meta.people[${i}]`, { x: c - (cw * people.length) / 2 + i * cw, y: py, w: cw, h: 1.0 }, [
      { text: pe.role, role: 'head', size: 22, maxLines: 1, after: 4, where: `deck.meta.people[${i}].role`, extra: { color: ctx.t.title } },
      { text: pe.name, role: 'body', size: 18, maxLines: 1, where: `deck.meta.people[${i}].name` },
    ], { plain: true, align: 'center' }));
    y = py + 1.0;
  }
  const rest = [ctx.meta.author, ctx.meta.date].filter(Boolean).join('  ·  ');
  if (rest) addText(ctx, 'deck.meta', rest, 'sub', 16, { x: X, y: Math.max(y + 0.05, 5.85), w: W, h: 0.5 }, { align: 'center' }, 1);
}

// One cell of a tech-stack column: logo (bundled or user image) + name, a name chip, or a short note.
function techTile(ctx, where, it, box) {
  const o = typeof it === 'string' ? { name: it } : it;
  if (o.text) return addText(ctx, where, o.text, 'body', 15, box, { align: 'center', valign: 'middle', margin: 2 }, 3);
  const capSize = box.w < 1.2 ? 13 : 14;
  const m = Math.min(box.w - 0.2, box.h - 0.44);
  const mark = { x: box.x + (box.w - m) / 2, y: box.y + 0.06, w: m, h: m };
  const slug = o.logo || logoSlug(o.name);
  if (o.image) picture(ctx, o.image, mark, false);
  else if (slug) ctx.s.addImage({ path: path.join(ASSETS, 'logos', `${slug}.png`), ...mark });
  else {
    if (typeof it === 'string') ctx.warnings.push(`${where}: no logo for "${o.name}", shown as a name chip (write { "name": "${o.name}" } if that is intended, or add "logo": "<slug>" from --list logos)`);
    const t = tidy(o.name);
    const chip = { x: box.x + 0.08, y: box.y + box.h * 0.2, w: box.w - 0.16, h: box.h * 0.55 };
    fit(ctx, `${where}`, [{ text: t, role: 'sub', size: 16, maxLines: 2 }], chip, 4);
    return ctx.s.addText(t, {
      shape: ctx.p.ShapeType.roundRect, rectRadius: 0.12, ...chip, margin: 4, align: 'center', valign: 'middle',
      fill: { color: ctx.t.highlight }, line: { type: 'none' }, ...runOpts(ctx, t, 'sub', 16, { color: inkOn(ctx, ctx.t.highlight, 16, where), bold: true }),
    });
  }
  addText(ctx, `${where}.name`, o.name, 'sub', capSize, { x: box.x, y: box.y + 0.08 + m, w: box.w, h: 0.34 }, { align: 'center', margin: 0 }, 1);
}

// ------------------------------------------------------------------- build
function loadStyles() {
  const dir = path.join(ROOT, 'styles');
  return Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
    const st = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    return [st.name, st];
  }));
}

// base: folder that image paths in deck.json are relative to (the deck.json folder).
function buildDeck(deck, styles, base = process.cwd()) {
  const errors = validateDeck(deck, styles, base);
  if (errors.length) return { errors, fitErrors: [], warnings: [] };
  const style = styles[deck.style || 'paper-manga'];
  const lang = deck.lang || 'th';
  const themeName = deck.theme || style.defaultTheme;
  const p = new PptxGenJS();
  p.layout = 'LAYOUT_WIDE';
  p.title = tidy(deck.title || deck.slides[0].title || 'deck');
  const warnings = [];
  const t = resolveTheme(style, themeName, deck.colors, warnings);
  const own = typeof deck.font === 'string' ? { head: deck.font, body: deck.font } : deck.font || {};
  const ctx = {
    p, lang, style, t, d: { ...style.decor, ...(style.themes[themeName].decor || {}) },
    em: [t.emph, t.accent].find((c) => c && contrast(c, t.paper) >= 4.5) || t.title, // **emphasis** color
    // bilingual uses the Thai fonts: they carry Latin glyphs on one baseline
    fonts: { ...style.fonts[lang === 'en' ? 'en' : 'th'], ...(own.head && { head: own.head, sub: own.head }), ...(own.body && { body: own.body }) },
    widths: { ...FONTS, ...style.widths }, meta: deck.meta || {}, fitErrors: [], warnings, base,
  };
  deck.slides.forEach((s, i) => {
    const layout = LAYOUTS[s.layout];
    ctx.s = p.addSlide();
    // pptxgenjs writes the full file path as alt text when none is given, which leaks the user's folders: keep the file name
    const addImage = ctx.s.addImage.bind(ctx.s);
    ctx.s.addImage = (o) => addImage({ altText: path.basename(o.path), ...o });
    ctx.framed = !!ctx.d.frame && !!layout.framed && layout.framed(s);
    ctx.s.background = ctx.t.texture === false ? { color: ctx.t.paper } : { path: path.join(TEX, `${themeName}-${layout.texture}.png`) };
    if (ctx.d.corners) corners(ctx);
    layout.render(ctx, s, `slides[${i}]`);
    characters(ctx, s, `slides[${i}]`);
    if (i > 0) pageNo(ctx, i + 1);
    if (s.notes) ctx.s.addNotes(tidy(s.notes));
  });
  return { pptx: p, errors: [], fitErrors: ctx.fitErrors, warnings: ctx.warnings, fonts: [...new Set(Object.values(ctx.fonts))] };
}

// Names an agent can use in deck.json, one per line with keywords, so small-context models can grep them.
function list(kind) {
  if (kind === 'icons') for (const [n, i] of Object.entries(ICONS)) console.log(`${n.padEnd(12)} ${i.th} | ${i.en}`);
  else if (kind === 'logos') for (const [slug, l] of Object.entries(LOGOS)) console.log(`${slug.padEnd(14)} ${l.title}`);
  else if (kind === 'stickers') console.log(STICKERS.join('\n'));
  else if (kind === 'characters') console.log(CHARACTERS.join('\n'));
  else if (kind === 'fonts') for (const [n, f] of Object.entries(FONTS)) console.log(`${n.padEnd(20)} ${f.use}`);
  else {
    console.error('Usage: node scripts/build.js --list icons|logos|stickers|characters|fonts');
    return 2;
  }
  return 0;
}

function report(label, list) {
  if (list.length) console.error(`${label} (${list.length}):\n` + list.map((e) => `  - ${e}`).join('\n'));
}

async function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  if (argv[0] === '--list') return list(argv[1]);
  const input = argv.find((a) => !a.startsWith('-') && argv[argv.indexOf(a) - 1] !== '-o');
  if (!input) {
    console.error('Usage: node scripts/build.js deck.json [-o out.pptx] [--force]\n       node scripts/build.js --list icons|logos|stickers|characters|fonts\n       node scripts/build.js --self-test');
    return 2;
  }
  let deck;
  try {
    deck = JSON.parse(fs.readFileSync(input, 'utf8'));
  } catch (e) {
    console.error(`deck: cannot read ${input} as JSON — ${e.message}`);
    return 1;
  }
  const oi = argv.indexOf('-o');
  const out = path.resolve(oi >= 0 ? argv[oi + 1] : input.replace(/\.json$/i, '').replace(/\.deck$/i, '') + '.pptx');
  const res = buildDeck(deck, loadStyles(), path.dirname(path.resolve(input)));
  report('Schema errors — fix deck.json', res.errors);
  report('Text fit errors — shorten the text or split the slide', res.fitErrors);
  report('Warnings', res.warnings);
  if (res.errors.length || (res.fitErrors.length && !argv.includes('--force'))) return 1;
  // pptxgenjs 3.12 applies compression only for outputType STREAM (a Node buffer); writeFile stores uncompressed
  fs.writeFileSync(out, await res.pptx.write({ outputType: 'STREAM', compression: true }));
  console.log(`OK ${deck.slides.length} slides -> ${out}`);
  const gone = require('./install-fonts.js').missing(res.fonts);
  if (gone && gone.length) console.log(`Fonts missing on this computer: ${gone.join(', ')}. PowerPoint can show wrong characters. Install them: node ${path.relative(process.cwd(), path.join(__dirname, 'install-fonts.js'))}`);
  return 0;
}

// --------------------------------------------------------------- self-test
async function selfTest() {
  const assert = require('assert');
  const JSZip = require('jszip');
  const styles = loadStyles();
  const W = styles['paper-manga'].widths;

  // 1. schema errors point at the field
  const bad = validateDeck({ slides: [{ layout: 'nope' }, { layout: 'cards3', title: 'x', cards: [{ heading: 'a', body: 'b' }] }, { title: 'x' }] }, styles);
  assert(bad.some((e) => e.startsWith('slides[0].layout: unknown "nope"')), bad.join('\n'));
  assert(bad.some((e) => e === 'slides[1].cards: needs exactly 3 items (found 1)'), bad.join('\n'));
  assert(bad.some((e) => e.startsWith('slides[2].layout: unknown "undefined"')), bad.join('\n'));
  assert(validateDeck({ lang: 'fr', slides: [{ layout: 'cover', title: 'x' }] }, styles)[0].startsWith('deck.lang'));

  // 2. Thai runs are never italic, English runs may be
  const ctx = { fonts: styles['paper-manga'].fonts.th, t: styles['paper-manga'].themes['warm-paper'] };
  assert.strictEqual(runOpts(ctx, 'ข้อความ', 'body', 18, { italic: true }).italic, false);
  assert.strictEqual(runOpts(ctx, 'text', 'body', 18, { italic: true }).italic, true);
  assert.strictEqual(runOpts(ctx, 'ข้อความ', 'body', 18).lang, 'th-TH');

  // 3. Thai/Latin spacing + NFC
  assert.strictEqual(tidy('ใช้Claude ทำ35%เร็วขึ้น'), 'ใช้ Claude ทำ 35% เร็วขึ้น');
  assert.strictEqual(tidy('ลองใช้ AI ดู'), 'ลองใช้ AI ดู');

  // 4. fit estimate matches what Google Slides showed for the spike deck
  const inner = 4.6 * 72 - 14.4;
  assert.strictEqual(lineCount('เคยไหม? สไลด์แน่นจนไม่มีใครอ่าน!', 'Mali', 20, inner, W), 2);
  assert.strictEqual(lineCount('เคยไหม? สไลด์แน่นจนไม่มีใครอ่าน!', 'IBM Plex Sans Thai', 20, inner, W), 1);
  assert.strictEqual(lineCount('ตัดคำฟุ่มเฟือย เว้นที่ว่าง 35% เพื่อให้สระและวรรณยุกต์ไม่ชนกัน', 'IBM Plex Sans Thai', 20, inner, W), 2);

  // 5. contrast: yellow text on white fails, so text on a yellow fill uses ink
  assert(contrast('ffd84d', 'ffffff') < 3);
  const wctx = { t: ctx.t, warnings: [] };
  assert.strictEqual(inkOn(wctx, 'ffd84d', 18, 'x'), ctx.t.ink);
  assert.strictEqual(inkOn(wctx, '1b3a6b', 18, 'x'), 'ffffff');
  assert.strictEqual(wctx.warnings.length, 0);

  // 6. too-long text is reported, not silently overflowed
  const long = { slides: [{ layout: 'cover', title: 'หัวข้อที่ยาวมากเกินไปจนต้องขึ้นหลายบรรทัดแน่นอนเพราะไม่มีใครเขียนหัวข้อปกยาวขนาดนี้ในชีวิตจริง' }] };
  const lr = buildDeck(long, styles);
  assert(lr.fitErrors.some((e) => e.startsWith('slides[0].title: too long')), lr.fitErrors.join('\n'));

  // 7. user colors map per style; unreadable choices fall back with a warning
  const pm = styles['paper-manga'];
  const w1 = [];
  const t1 = resolveTheme(pm, 'warm-paper', { primary: '#1B3A6B', accent: '#2a9d8f' }, w1);
  assert.deepStrictEqual([t1.title, t1.stamp, t1.accent, t1.highlight, t1.paper], ['1b3a6b', '1b3a6b', '2a9d8f', tint('2a9d8f', 0.55), 'fcf8ee']);
  assert.strictEqual(w1.length, 0);
  const w2 = [];
  assert.strictEqual(resolveTheme(pm, 'warm-paper', { primary: '#FFE066' }, w2).title, pm.themes['warm-paper'].ink);
  assert(w2[0].startsWith('deck.colors: #ffe066 is too light'), w2.join('\n'));
  const t3 = resolveTheme(pm, 'manga-ink', { primary: '#1B3A6B', accent: '#2a9d8f' });
  assert.deepStrictEqual([t3.stamp, t3.accent, t3.highlight], ['111111', 'cfcfcf', tint('2a9d8f', 0.6)]);
  assert.strictEqual(resolveTheme(styles.formal, 'default', { primary: '#7A0019' }).band, '7a0019');
  assert(validateDeck({ colors: { primary: 'navy' }, slides: [{ layout: 'cover', title: 'x' }] }, styles)[0].startsWith('deck.colors.primary'));

  // 8. M3 layouts + stickers validate with pointed messages
  const v8 = validateDeck({ slides: [
    { layout: 'cover', title: 'x', sticker: 'unicorn' },
    { layout: 'table', title: 'x', columns: ['a', 'b'], rows: [['1']] },
    { layout: 'stat', title: 'x' },
    { layout: 'stat', title: 'x', bars: [{ label: 'a', value: -1 }, { label: 'b', value: 2 }] },
    { layout: 'section' },
  ] }, styles);
  for (const want of ['slides[0].sticker: unknown "unicorn"', 'slides[1].rows[0]: needs 2 cells', 'slides[2].stat: required object',
    'slides[3].bars[0].value: must be a number', 'slides[4].title: required']) assert(v8.some((e) => e.startsWith(want)), `missing "${want}" in:\n${v8.join('\n')}`);

  // 8b. characters: bad fields are named, both sources render, other styles only warn
  const chr = (character, style) => ({ style, slides: [{ layout: 'section', title: 'x', character }] });
  for (const [c, want] of [['nobody', '.character: unknown "nobody"'], ['images/nope.png', '.character: file not found'], [[], '.character: use 1 or 2'],
    [{ use: 'junior-aha', at: 'middle' }, '.character.at: unknown'], [{ use: 'junior-aha', effect: 'toString' }, '.character.effect: unknown'], [{ use: 'junior-aha', h: 9 }, '.character.h: must be']]) {
    assert(validateDeck(chr(c), styles)[0]?.startsWith(`slides[0]${want}`), `missing "${want}"`);
  }
  const own = buildDeck(chr(['junior-aha', { use: 'images/volunteer-log.png', effect: 'sparkle', at: 'bottom-left' }]), styles, path.join(ROOT, 'examples'));
  assert.deepStrictEqual([own.errors, own.warnings], [[], []]);
  const media = Object.keys((await JSZip.loadAsync(await own.pptx.write({ outputType: 'nodebuffer' }))).files).filter((f) => /media\/.*image/.test(f));
  assert(media.length >= 3, `character pictures missing: ${media}`);
  assert(buildDeck(chr('junior-aha', 'formal'), styles).warnings[0].includes('not shown in style'));

  // 8c. no local folder path inside the built file
  const zip = await JSZip.loadAsync(await own.pptx.write({ outputType: 'nodebuffer' }));
  for (const f of Object.keys(zip.files).filter((n) => /\.(xml|rels)$/.test(n))) {
    const x = await zip.files[f].async('string');
    assert(![ROOT, ROOT.replace(/\\/g, '/')].some((r) => x.includes(r)), `local path inside ${f}`);
  }

  // 8d. fonts: files and licences are bundled, deck.font is checked and reaches the slides, styles use only bundled fonts
  for (const [n, f] of Object.entries(FONTS)) {
    for (const file of [...f.files, 'OFL.txt']) assert(fs.existsSync(path.join(ASSETS, 'fonts', n.replace(/ /g, ''), file)), `font ${n}: missing ${file}`);
  }
  for (const st of Object.values(styles)) for (const set of Object.values(st.fonts)) for (const n of Object.values(set)) assert(FONTS[n], `${st.name}: font "${n}" is not bundled`);
  const fnt = (font, lang) => ({ lang, font, slides: [{ layout: 'section', title: 'หัวข้อ' }] });
  for (const [f, want] of [['Comic Sans', 'deck.font: unknown "Comic Sans"'], ['Poppins', 'deck.font: "Poppins" has no Thai'], [{ title: 'Kanit' }, 'deck.font.title: unknown key'], [3, 'deck.font']]) {
    assert(validateDeck(fnt(f), styles)[0]?.startsWith(want), `missing "${want}"`);
  }
  assert.deepStrictEqual(validateDeck(fnt('Poppins', 'en'), styles), []);
  assert.deepStrictEqual(buildDeck(fnt({ head: 'Kanit' }), styles).fonts, ['Kanit', 'IBM Plex Sans Thai']);
  assert((await (await JSZip.loadAsync(await buildDeck(fnt('Kanit'), styles).pptx.write({ outputType: 'nodebuffer' }))).file('ppt/slides/slide1.xml').async('string')).includes('<a:cs typeface="Kanit"'));

  // 9. M3b assets: every icon has its PNGs, every bundled logo has an allowed license, names resolve
  for (const [n, i] of Object.entries(ICONS)) {
    assert(fs.existsSync(path.join(ASSETS, 'icons', 'line', `${n}.png`)), `icon ${n}: missing line PNG`);
    assert.strictEqual(fs.existsSync(path.join(ASSETS, 'icons', 'color', `${n}.png`)), Boolean(i.color), `icon ${n}: color PNG must exist exactly when "color" is set`);
  }
  const ALLOW = /^(CC0-1\.0|MIT|Apache-2\.0|BSD-[23]-Clause|Unlicense|PD$|Public domain|CC-BY-[34]\.0$)/;
  for (const [slug, l] of Object.entries(LOGOS)) {
    assert(fs.existsSync(path.join(ASSETS, 'logos', `${slug}.png`)), `logo ${slug}: missing PNG`);
    assert(ALLOW.test(l.license), `logo ${slug}: license "${l.license}" is not allowed for bundling`);
  }
  assert.deepStrictEqual(['Next.js', 'nextjs', 'Tailwind CSS', 'PostgreSQL', 'Node.js', 'Typhoon'].map(logoSlug), ['nextdotjs', 'nextdotjs', 'tailwind-css', 'postgresql', 'nodedotjs', undefined]);
  const exDir = path.join(ROOT, 'examples');
  assert.deepStrictEqual(imageSize(path.join(exDir, 'images', 'volunteer-log.png')), { w: 1000, h: 700 });
  assert.deepStrictEqual(imageSize(path.join(exDir, 'images', 'import-preview.jpg')), { w: 1300, h: 560 });
  const v9 = validateDeck({ slides: [
    { layout: 'focus', title: 'x', icon: 'secure', points: ['a', 'b'] },
    { layout: 'focus', title: 'x', points: ['a', 'b'] },
    { layout: 'icon-cards', title: 'x', cards: [{ heading: 'a' }, { icon: 'bell', heading: 'b' }] },
    { layout: 'tech-stack', title: 'x', groups: [{ name: 'a', items: [{ name: 'X', logo: 'reactjs' }] }, { name: 'b', items: ['Go'] }] },
    { layout: 'showcase', title: 'x', items: [{ heading: 'a', images: ['images/nope.png', 'images/volunteer-log.png'] }] },
  ] }, styles, exDir);
  for (const want of ['slides[0].icon: unknown "secure" (did you mean: shield', 'slides[1]: needs "icon"', 'slides[2].cards[0].icon: required',
    'slides[3].groups[0].items[0].logo: unknown "reactjs" (did you mean: react', 'slides[4].items[0].images[0]: file not found']) assert(v9.some((e) => e.startsWith(want)), `missing "${want}" in:\n${v9.join('\n')}`);
  assert.strictEqual(v9.length, 5, v9.join('\n'));
  const w9 = buildDeck({ style: 'academic', slides: [{ layout: 'tech-stack', title: 'x', groups: [{ name: 'a', items: ['Typhoon', 'Go'] }, { name: 'b', items: [{ name: 'Typhoon' }] }] }] }, styles).warnings;
  assert.deepStrictEqual(w9.map((w) => w.split(':')[0]), ['slides[0].groups[0].items[0]'], w9.join('\n'));

  // 9b. M6: emphasis marks, Thai/Latin spacing across them, new fields and layouts report clear errors
  assert.strictEqual(tidy('ใช้**GPS**ทุกวัน'), 'ใช้ **GPS** ทุกวัน');
  const em = buildDeck({ style: 'academic', slides: [{ layout: 'list', title: 'x', items: ['ก **ข** ค', 'ง', 'จ'] }] }, styles);
  assert.deepStrictEqual([...em.errors, ...em.fitErrors], []);
  const emXml = await JSZip.loadAsync(await em.pptx.write({ outputType: 'STREAM', compression: true })).then((z) => z.file('ppt/slides/slide1.xml').async('string'));
  assert(/<a:rPr[^>]*b="1"[^>]*>\s*<a:solidFill><a:srgbClr val="C62828"\/><\/a:solidFill>.*?<a:t>ข<\/a:t>/is.test(emXml), 'emphasis run must be bold in the emph color');
  const v9b = validateDeck({ meta: { people: [{ role: 'จัดทำโดย' }] }, slides: [
    { layout: 'plan', title: 'x', periods: ['a', 'b', 'c'], rows: [{ label: 'r', from: 'c', to: 'a' }, { label: 'r', from: 'z', to: 'a' }] },
    { layout: 'list', title: 'x', icon: 'target', items: ['1', '2', '3', '4', '5', '6', '7'] },
    { layout: 'agenda', title: 'x', items: ['a'] },
    { layout: 'icon-cards', title: 'x', numbered: 'yes', cards: Array(7).fill({ icon: 'bell', heading: 'h' }) },
  ] }, styles);
  for (const want of ['deck.meta.people[0].name: required', 'slides[0].rows[0]: "to" (a) comes before "from" (c)', 'slides[0].rows[1].from: "z" is not one of the periods',
    'slides[1].icon: shown only on lists of up to 6', 'slides[2].items: needs 2-12 items', 'slides[3].numbered: must be true or false', 'slides[3].cards: needs 2-6 items',
  ]) assert(v9b.some((e) => e.startsWith(want)), `missing "${want}" in:\n${v9b.join('\n')}`);
  assert.strictEqual(v9b.length, 7, v9b.join('\n'));

  // 10. every example builds clean; Thai runs carry lang + Thai font in the cs slot, never italic
  const used = new Set();
  const runs10 = fs.readdirSync(exDir).filter((n) => n.endsWith('.json')).map((f) => [f, JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8'))]);
  const acad = runs10.find(([f]) => f.startsWith('academic'));
  runs10.push([`${acad[0]} (theme circles)`, { ...acad[1], theme: 'circles' }]); // academic's second look
  for (const [f, deck] of runs10) {
    deck.slides.forEach((s) => used.add(s.layout));
    const r = buildDeck(deck, styles, exDir);
    assert.deepStrictEqual([...r.errors, ...r.fitErrors, ...r.warnings], [], `${f}:\n${[...r.errors, ...r.fitErrors, ...r.warnings].join('\n')}`);
    const buf = await r.pptx.write({ outputType: 'STREAM', compression: true });
    // pptxgenjs embeds each image once per slide, so textures repeat; this only catches asset regressions
    assert(buf.length < 550 * 1024, `${f}: ${Math.round(buf.length / 1024)} KB, keep decks under 550 KB`);
    const zip = await JSZip.loadAsync(buf);
    const st = styles[deck.style || 'paper-manga'];
    const thaiFonts = new Set(Object.values(st.fonts.th));
    let all = '';
    for (const name of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
      const xml = await zip.file(name).async('string');
      all += xml;
      for (const rpr of xml.match(/<a:rPr[^>]*lang="th-TH"[^>]*>.*?<\/a:rPr>/g) || []) {
        assert(!/ i="1"/.test(rpr), `${f} ${name}: italic Thai run`);
        const cs = rpr.match(/<a:cs typeface="([^"]+)"/);
        assert(cs && thaiFonts.has(cs[1]), `${f} ${name}: Thai run without Thai cs font: ${rpr.slice(0, 160)}`);
      }
    }
    assert.strictEqual(/outerShdw/.test(all), st.decor.hardShadow > 0, `${f}: shadows must follow decor.hardShadow`);
    if (deck.slides.some((s) => JSON.stringify(s).includes('**'))) assert(!all.includes('**'), `${f}: emphasis marks left in the slides`);
    if (deck.lang === 'en') assert(!/lang="th-TH"/.test(all), `${f}: English deck has Thai-tagged runs`);
    if (deck.lang === 'bilingual') for (const s of deck.slides.filter((x) => x.title_en)) assert(all.includes(s.title_en), `${f}: missing title_en "${s.title_en}"`);
    console.log(`  example ${f}: ${deck.slides.length} slides OK`);
  }
  assert.deepStrictEqual([...used].sort(), Object.keys(LAYOUTS).sort(), 'every layout must appear in at least one example');
  console.log('self-test passed');
  return 0;
}

module.exports = { tidy, textWidth, lineCount, contrast, resolveTheme, validateDeck, buildDeck, imageSize, logoSlug, LAYOUTS };

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => process.exit(code), (e) => {
    console.error(e.stack || e);
    process.exit(2);
  });
}
