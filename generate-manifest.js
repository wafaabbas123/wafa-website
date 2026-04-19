// generate-manifest.js  — runs during Netlify build (plain Node, no deps)
const fs   = require('fs');
const path = require('path');

const COLLECTIONS = ['articles', 'opinions', 'news'];

// ── Minimal YAML scalar parser (covers string/number/bool/date) ──
function parseYamlScalar(v) {
  v = v.trim().replace(/^["']|["']$/g, '');
  if (v === 'true')  return true;
  if (v === 'false') return false;
  if (!isNaN(v) && v !== '') return Number(v);
  return v;
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim();
    if (key) data[key] = parseYamlScalar(val);
  }
  return data;
}

COLLECTIONS.forEach(col => {
  const dir = path.join('content', col);
  if (!fs.existsSync(dir)) { fs.mkdirSync(dir, { recursive: true }); return; }

  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md'));
  const items = files.map(f => {
    const raw  = fs.readFileSync(path.join(dir, f), 'utf8');
    const data = parseFrontmatter(raw);
    return { slug: f.replace(/\.md$/, ''), ...data };
  });

  items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  fs.writeFileSync(
    path.join(dir, 'index.json'),
    JSON.stringify(items, null, 2)
  );
  console.log(`✓ ${col}: ${items.length} items → index.json`);
});