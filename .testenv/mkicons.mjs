import fs from 'node:fs';
import { ALL_ICONS } from './icons.mjs';

const cells = Object.entries(ALL_ICONS).map(([name, svg]) => `
  <div class="cell"><div class="box">${svg}</div><div class="name">${name}</div></div>`).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;background:#ffe9c9;font-family:"Microsoft YaHei",sans-serif;padding:20px}
  .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
  .cell{background:#fff8ee;border-radius:18px;padding:10px;text-align:center;box-shadow:0 3px 0 #e8d5b5}
  .box{height:110px;display:flex;align-items:center;justify-content:center}
  .box svg{width:86px;height:86px}
  .name{font-size:16px;color:#8a6a3f;margin-top:4px}
</style></head><body><div class="grid">${cells}</div></body></html>`;

fs.writeFileSync('.testenv/icons.html', html);
console.log('written', Object.keys(ALL_ICONS).length, 'icons');
