// public/icons/icon.svg'den PWA/TWA için PNG ikonları üretir: npm run icons
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../public/icons/', import.meta.url));
const svg = await readFile(dir + 'icon.svg');

const outputs = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-512.png', 512],
];

for (const [name, size] of outputs) {
  await sharp(svg, { density: 300 }).resize(size, size).png().toFile(dir + name);
  console.log('✓', name);
}
