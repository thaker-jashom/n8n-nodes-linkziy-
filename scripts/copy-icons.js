// Copies the svg icons that sit next to each node and credential into dist.
const { copyFileSync, mkdirSync, readdirSync, statSync } = require('node:fs');
const { dirname, join } = require('node:path');

const root = join(__dirname, '..');

function copySvgs(folder) {
  for (const entry of readdirSync(join(root, folder))) {
    const rel = join(folder, entry);
    if (statSync(join(root, rel)).isDirectory()) copySvgs(rel);
    else if (entry.endsWith('.svg')) {
      const to = join(root, 'dist', rel);
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(join(root, rel), to);
    }
  }
}

copySvgs('nodes');
copySvgs('credentials');
