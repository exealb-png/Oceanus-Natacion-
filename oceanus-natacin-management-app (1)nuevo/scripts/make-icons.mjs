/**
 * Genera los íconos PNG de la PWA de Oceanus Natación a partir de un SVG.
 * Uso: node scripts/make-icons.mjs   (requiere `sharp` instalado)
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

const ROOT = process.cwd();

function waves({ baseY, scale = 1 }) {
  const lines = [
    { y: 0, opacity: 1 },
    { y: 74, opacity: 0.85 },
    { y: 148, opacity: 0.68 },
  ];

  return lines
    .map(
      (line, index) =>
        `<path d="M 80 ${baseY + line.y} q 44 -34 88 0 t 88 0 t 88 0 t 88 0"
           fill="none" stroke="#ffffff" stroke-width="${28 * scale}"
           stroke-linecap="round" opacity="${line.opacity}"
           transform="translate(256 256) scale(${scale}) translate(-256 -256)"
           data-i="${index}" />`,
    )
    .join("\n");
}

function buildSvg({ rounded = true, scale = 1 } = {}) {
  const radius = rounded ? 112 : 0;
  const contentScale = scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0c2b39"/>
      <stop offset="0.5" stop-color="#1f6884"/>
      <stop offset="1" stop-color="#38c6c0"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.3" cy="0.22" r="0.75">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="0" y="0" width="512" height="512" rx="${radius}" fill="url(#bg)"/>
  <rect x="0" y="0" width="512" height="512" rx="${radius}" fill="url(#glow)"/>
  <g>
    ${waves({ baseY: 196, scale: contentScale })}
  </g>
</svg>`;
}

const targets = [
  { file: "public/icons/icon-192.png", size: 192, svg: buildSvg({ rounded: true }) },
  { file: "public/icons/icon-512.png", size: 512, svg: buildSvg({ rounded: true }) },
  {
    file: "public/icons/icon-maskable-512.png",
    size: 512,
    svg: buildSvg({ rounded: false, scale: 0.78 }),
  },
  {
    file: "src/app/apple-icon.png",
    size: 180,
    svg: buildSvg({ rounded: false, scale: 0.86 }),
  },
  { file: "src/app/icon.png", size: 64, svg: buildSvg({ rounded: true }) },
];

for (const target of targets) {
  const output = path.join(ROOT, target.file);
  await mkdir(path.dirname(output), { recursive: true });
  const png = await sharp(Buffer.from(target.svg))
    .resize(target.size, target.size, { fit: "cover" })
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(output, png);
  console.log(`✓ ${target.file} (${target.size}x${target.size}, ${png.length} bytes)`);
}
