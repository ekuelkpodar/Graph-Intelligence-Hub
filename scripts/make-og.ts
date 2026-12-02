/** One-off: render public/og-default.png (1200×630) from an SVG. Run: npx tsx scripts/make-og.ts */
import sharp from 'sharp';
import { join } from 'node:path';
import { SITE_NAME } from '../site.config';

const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#22c55e'];
const cx = 930, cy = 315, r = 170;
const nodes = colors.map((c, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 3;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), c };
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#0b1120"/>
${nodes.map((n) => `<line x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="#334155" stroke-width="6"/>`).join('')}
${nodes.map((n, i) => { const m = nodes[(i + 1) % 6]; return `<line x1="${n.x}" y1="${n.y}" x2="${m.x}" y2="${m.y}" stroke="#1e293b" stroke-width="4"/>`; }).join('')}
<circle cx="${cx}" cy="${cy}" r="54" fill="#f8fafc"/>
${nodes.map((n) => `<circle cx="${n.x}" cy="${n.y}" r="42" fill="${n.c}"/>`).join('')}
<text x="80" y="270" font-family="Helvetica, Arial, sans-serif" font-size="68" font-weight="700" fill="#f8fafc">${SITE_NAME.split(' ').slice(0, 2).join(' ')}</text>
<text x="80" y="350" font-family="Helvetica, Arial, sans-serif" font-size="68" font-weight="700" fill="#f8fafc">${SITE_NAME.split(' ').slice(2).join(' ')}</text>
<text x="80" y="420" font-family="Helvetica, Arial, sans-serif" font-size="28" fill="#94a3b8">Graph technology, as a knowledge graph.</text>
</svg>`;
await sharp(Buffer.from(svg)).png().toFile(join(import.meta.dirname, '../public/og-default.png'));
console.log('wrote public/og-default.png');
