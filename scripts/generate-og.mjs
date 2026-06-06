// Build-time OG image generator. Renders a branded 1200x630 PNG from SVG.
// Run with: node scripts/generate-og.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '../public/og');
mkdirSync(outDir, { recursive: true });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="g1" cx="18%" cy="20%" r="55%">
      <stop offset="0%" stop-color="#007cf0" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#007cf0" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="85%" cy="12%" r="50%">
      <stop offset="0%" stop-color="#00dfd8" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#00dfd8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g3" cx="78%" cy="78%" r="55%">
      <stop offset="0%" stop-color="#ff0080" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ff0080" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g4" cx="30%" cy="88%" r="50%">
      <stop offset="0%" stop-color="#f9cb28" stop-opacity="0.20"/>
      <stop offset="100%" stop-color="#f9cb28" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="#ffffff"/>
  <rect width="1200" height="630" fill="url(#g1)"/>
  <rect width="1200" height="630" fill="url(#g2)"/>
  <rect width="1200" height="630" fill="url(#g3)"/>
  <rect width="1200" height="630" fill="url(#g4)"/>

  <!-- brand mark -->
  <g transform="translate(90, 86)">
    <rect width="64" height="64" rx="15" fill="#171717"/>
    <g transform="translate(14,14)" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 1v5M27 1v5M2 13h32"/>
      <rect x="2" y="5" width="32" height="29" rx="5"/>
      <path d="M11 21l6 6 9-9"/>
    </g>
    <text x="84" y="42" font-family="Geist, Inter, system-ui, sans-serif" font-size="30" font-weight="600" fill="#171717" letter-spacing="-0.5">Get My PTO</text>
  </g>

  <!-- headline -->
  <text x="90" y="320" font-family="Geist, Inter, system-ui, sans-serif" font-size="78" font-weight="600" fill="#171717" letter-spacing="-3">Calculate Your PTO</text>
  <text x="90" y="404" font-family="Geist, Inter, system-ui, sans-serif" font-size="78" font-weight="600" fill="#171717" letter-spacing="-3">in Seconds.</text>

  <!-- subhead -->
  <text x="92" y="470" font-family="Geist, Inter, system-ui, sans-serif" font-size="30" font-weight="400" fill="#4d4d4d" letter-spacing="-0.3">Free calculators for accruals, payouts, vacation balances &amp; PTO planning.</text>

  <!-- chips -->
  <g font-family="Geist Mono, monospace" font-size="20" fill="#4d4d4d">
    <rect x="90" y="520" width="180" height="46" rx="23" fill="#fafafa" stroke="#ebebeb"/>
    <text x="115" y="549">Accrual</text>
    <rect x="286" y="520" width="166" height="46" rx="23" fill="#fafafa" stroke="#ebebeb"/>
    <text x="311" y="549">Payout</text>
    <rect x="468" y="520" width="246" height="46" rx="23" fill="#fafafa" stroke="#ebebeb"/>
    <text x="493" y="549">Hours to Days</text>
  </g>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(resolve(outDir, 'default.png'));
console.log('Wrote public/og/default.png');
