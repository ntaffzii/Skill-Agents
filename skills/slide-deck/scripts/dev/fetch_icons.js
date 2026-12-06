// Dev-only: download the SVG sources listed in assets/icons/index.json and assets/logos/index.json
// into assets/{icons,logos}/src/. Pinned commits/versions come from the index files. Skips files
// that already exist, so re-running only fetches new entries. Then run render_assets.py.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

async function get(url, out) {
  if (fs.existsSync(out)) return 'skip';
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const svg = await r.text();
  if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(svg)) throw new Error(`not an SVG: ${url}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, svg);
  return 'new';
}

async function main() {
  const icons = read('assets/icons/index.json');
  const logos = read('assets/logos/index.json');
  const jobs = [];
  const fluent = `https://raw.githubusercontent.com/${icons.sources.color.repo}/${icons.sources.color.commit}/`;
  const tabler = `https://cdn.jsdelivr.net/npm/${icons.sources.line.npm}/icons/outline/`;
  for (const [name, i] of Object.entries(icons.icons)) {
    if (i.color) jobs.push([fluent + encodeURI(i.color), path.join(ROOT, 'assets/icons/src/color', `${name}.svg`)]);
    jobs.push([`${tabler}${i.line}.svg`, path.join(ROOT, 'assets/icons/src/line', `${name}.svg`)]);
  }
  const thesvg = `https://raw.githubusercontent.com/${logos.source.repo}/${logos.source.commit}/public/icons/`;
  for (const slug of Object.keys(logos.logos)) {
    jobs.push([`${thesvg}${slug}/${logos.logos[slug].variant || logos.source.variant}.svg`, path.join(ROOT, 'assets/logos/src', `${slug}.svg`)]);
  }
  const fails = [];
  const count = { new: 0, skip: 0 };
  for (let k = 0; k < jobs.length; k += 8) {
    const res = await Promise.allSettled(jobs.slice(k, k + 8).map(([u, o]) => get(u, o)));
    res.forEach((r) => (r.status === 'fulfilled' ? count[r.value]++ : fails.push(r.reason.message)));
  }
  console.log(`fetched ${count.new}, already had ${count.skip}, failed ${fails.length}`);
  if (fails.length) {
    console.log(fails.join('\n'));
    process.exit(1);
  }
}

main();
