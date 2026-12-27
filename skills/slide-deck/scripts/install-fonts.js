#!/usr/bin/env node
// Installs the bundled fonts (assets/fonts) for the current user; no admin rights needed.
// Usage: node scripts/install-fonts.js [--check] ["Kanit" "Mali" ...]   (no names = all fonts)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const DIR = path.join(__dirname, '..', 'assets', 'fonts');
const FONTS = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
const WIN = process.platform === 'win32';
const USER_DIR = process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Fonts') : path.join(os.homedir(), '.local', 'share', 'fonts');
const filesOf = (family) => FONTS[family].files.map((f) => path.join(DIR, family.replace(/ /g, ''), f));

// Families from the list that this computer does not have. null = could not tell.
function missing(families) {
  if (WIN) {
    const key = 'Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts';
    const out = ['HKLM', 'HKCU'].map((h) => spawnSync('reg', ['query', `${h}\\${key}`], { encoding: 'utf8' }).stdout || '').join('\n');
    if (!out.trim()) return null;
    return families.filter((f) => !new RegExp(`^\\s*${f}( Regular)? \\((TrueType|OpenType)\\)`, 'im').test(out));
  }
  const fc = spawnSync('fc-list', [':', 'family'], { encoding: 'utf8' }).stdout || '';
  return families.filter((f) => !fc.split(/[\n,]/).some((n) => n.trim() === f) && !fs.existsSync(path.join(USER_DIR, FONTS[f].files[0])));
}

function install(families) {
  const files = families.flatMap(filesOf);
  if (WIN) {
    // The Windows Fonts folder registers the file and tells running apps, for this user only.
    const ps = `$f=(New-Object -ComObject Shell.Application).Namespace(0x14); ${files.map((f) => `$f.CopyHere('${f.replace(/'/g, "''")}', 0x14)`).join('; ')}`;
    spawnSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'inherit' });
    return;
  }
  fs.mkdirSync(USER_DIR, { recursive: true });
  files.forEach((f) => fs.copyFileSync(f, path.join(USER_DIR, path.basename(f))));
  if (process.platform === 'linux') spawnSync('fc-cache', ['-f', USER_DIR]);
}

function main(argv) {
  const names = argv.filter((a) => a !== '--check');
  const bad = names.filter((n) => !Object.hasOwn(FONTS, n));
  if (bad.length) {
    console.error(`Unknown font: ${bad.join(', ')} (available: ${Object.keys(FONTS).join(', ')})`);
    return 1;
  }
  const wanted = names.length ? names : Object.keys(FONTS);
  const todo = missing(wanted) || wanted;
  console.log(todo.length ? `Missing: ${todo.join(', ')}` : `All ${wanted.length} fonts are installed.`);
  if (!todo.length || argv.includes('--check')) return todo.length ? 1 : 0;
  install(todo);
  const left = missing(todo) || [];
  if (left.length) {
    console.error(`Not installed: ${left.join(', ')}. Open the files in ${DIR} and click Install.`);
    return 1;
  }
  console.log(`Installed ${todo.length} fonts. Restart PowerPoint if it is open.`);
  return 0;
}

module.exports = { missing };
if (require.main === module) process.exit(main(process.argv.slice(2)));
