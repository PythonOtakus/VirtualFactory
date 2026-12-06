import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const output = path.join(root, "public", "textures", "glass-sky", "color.jpg");
fs.mkdirSync(path.dirname(output), { recursive: true });

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6f98c4"/>
      <stop offset="0.48" stop-color="#a8c8e0"/>
      <stop offset="0.78" stop-color="#d9e6ea"/>
      <stop offset="1" stop-color="#edf0e7"/>
    </linearGradient>
    <filter id="clouds" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="24"/>
    </filter>
    <filter id="haze" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="10"/>
    </filter>
  </defs>
  <rect width="1024" height="512" fill="url(#sky)"/>
  <g filter="url(#clouds)" fill="#ffffff">
    <ellipse cx="190" cy="130" rx="190" ry="42" opacity="0.5"/>
    <ellipse cx="320" cy="106" rx="130" ry="30" opacity="0.38"/>
    <ellipse cx="780" cy="170" rx="220" ry="48" opacity="0.34"/>
    <ellipse cx="870" cy="145" rx="140" ry="28" opacity="0.28"/>
  </g>
  <g filter="url(#haze)" fill="#9caf9a" opacity="0.58">
    <ellipse cx="160" cy="430" rx="210" ry="52"/>
    <ellipse cx="420" cy="438" rx="250" ry="46"/>
    <ellipse cx="720" cy="432" rx="280" ry="56"/>
    <ellipse cx="930" cy="440" rx="180" ry="44"/>
  </g>
  <rect y="466" width="1024" height="46" fill="#8c9d8e" opacity="0.55"/>
</svg>`;

await sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toFile(output);
console.log(JSON.stringify({ output, bytes: fs.statSync(output).size }));
