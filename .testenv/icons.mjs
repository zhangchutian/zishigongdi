// 手绘 SVG 图标库：恐龙 7 只 + 挖掘机/洒水车 + 几个字卡
// 先在这张预览页上迭代，满意了再拷进 web/index.html
const S = (vb, body) => `<svg class="car-svg" viewBox="${vb}">${body}</svg>`;

/* ---------- 恐龙 ---------- */
export const dinoTricera = S('4 18 96 68', `
  <path d="M74 60q10-1 13-8" stroke="#5f8f4e" stroke-width="6" stroke-linecap="round" fill="none"/>
  <ellipse cx="52" cy="64" rx="26" ry="13" fill="#7fb069"/>
  <rect x="34" y="70" width="10" height="16" rx="4" fill="#5f8f4e"/>
  <rect x="47" y="71" width="10" height="16" rx="4" fill="#6b9457"/>
  <rect x="59" y="70" width="10" height="16" rx="4" fill="#5f8f4e"/>
  <rect x="70" y="71" width="10" height="16" rx="4" fill="#6b9457"/>
  <ellipse cx="20" cy="52" rx="16" ry="16" fill="#e08a5f"/>
  <ellipse cx="26" cy="57" rx="12" ry="10" fill="#8ab873"/>
  <path d="M20 47l-4-13" stroke="#f6f1e3" stroke-width="5" stroke-linecap="round"/>
  <path d="M27 45l1-13" stroke="#f6f1e3" stroke-width="5" stroke-linecap="round"/>
  <path d="M13 53l-7-7" stroke="#f6f1e3" stroke-width="5" stroke-linecap="round"/>
  <circle cx="29" cy="55" r="1.8" fill="#3d4a38"/>
`);

export const dinoStego = S('2 18 96 68', `
  <path d="M16 76q0-20 18-25 16-4 28 4 12 8 15 21z" fill="#8aa86b"/>
  <polygon points="27,55 33,37 39,55" fill="#e0a43c"/>
  <polygon points="38,51 45,32 52,51" fill="#e0a43c"/>
  <polygon points="51,50 58,33 65,52" fill="#e0a43c"/>
  <polygon points="62,53 68,40 74,55" fill="#e0a43c"/>
  <ellipse cx="15" cy="65" rx="12" ry="8.5" fill="#9cbb7d"/>
  <path d="M6 68q6 3 12 1" stroke="#7d9b60" stroke-width="1.6" stroke-linecap="round" fill="none"/>
  <circle cx="13" cy="62" r="2" fill="#3d4a38"/>
  <path d="M76 70q12 3 16-2" stroke="#8aa86b" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M88 62l5-5M92 68l6-4" stroke="#f6f1e3" stroke-width="3" stroke-linecap="round"/>
  <rect x="24" y="70" width="10" height="14" rx="4" fill="#6f8d55"/>
  <rect x="38" y="71" width="10" height="14" rx="4" fill="#7d9b60"/>
  <rect x="54" y="71" width="10" height="14" rx="4" fill="#6f8d55"/>
  <rect x="66" y="70" width="10" height="14" rx="4" fill="#7d9b60"/>
`);

export const dinoPtero = S('2 14 96 72', `
  <path d="M50 44L8 30q8 20 26 26z" fill="#a58fd8"/>
  <path d="M50 44l42-14q-8 20-26 26z" fill="#a58fd8"/>
  <path d="M50 44L8 30q16 6 42 14z" fill="#8a74c4"/>
  <path d="M50 44l42-14q-16 6-42 14z" fill="#8a74c4"/>
  <ellipse cx="50" cy="56" rx="9" ry="12" fill="#b9a3e8"/>
  <path d="M44 44l-4-10" stroke="#b9a3e8" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="38" cy="34" rx="8" ry="6" fill="#b9a3e8"/>
  <polygon points="34,36 10,42 34,42" fill="#e3c96a"/>
  <polygon points="41,30 50,20 44,32" fill="#e06a4f"/>
  <circle cx="40" cy="33" r="1.5" fill="#3d4a38"/>
  <path d="M46 68l3 10M53 68l-2 10" stroke="#9a86cf" stroke-width="5" stroke-linecap="round"/>
`);

export const dinoAnky = S('2 26 96 62', `
  <path d="M78 64q10 2 13 7" stroke="#8a6a3f" stroke-width="7" stroke-linecap="round" fill="none"/>
  <circle cx="93" cy="73" r="9" fill="#8a6a3f"/>
  <circle cx="93" cy="64" r="3" fill="#8a6a3f"/><circle cx="100" cy="73" r="3" fill="#8a6a3f"/>
  <circle cx="93" cy="82" r="3" fill="#8a6a3f"/><circle cx="86" cy="73" r="3" fill="#8a6a3f"/>
  <path d="M22 76q2-18 18-23 14-4 26 1 12 5 14 22z" fill="#8a9e6e"/>
  <path d="M34 54l4-7 4 7M48 51l4-8 4 8M62 53l4-7 4 7" fill="#6f8560"/>
  <circle cx="36" cy="62" r="3" fill="#5f7549"/><circle cx="48" cy="59" r="3" fill="#5f7549"/>
  <circle cx="60" cy="59" r="3" fill="#5f7549"/><circle cx="70" cy="62" r="2.8" fill="#5f7549"/>
  <ellipse cx="19" cy="64" rx="10" ry="7.5" fill="#9db184"/>
  <path d="M10 66l6-2 -5 5z" fill="#7d9370"/>
  <circle cx="17" cy="61" r="1.8" fill="#3d4a38"/>
  <rect x="26" y="70" width="9" height="12" rx="4" fill="#6f8560"/>
  <rect x="40" y="71" width="9" height="12" rx="4" fill="#7d9370"/>
  <rect x="56" y="71" width="9" height="12" rx="4" fill="#6f8560"/>
  <rect x="68" y="70" width="9" height="12" rx="4" fill="#7d9370"/>
`);

export const dinoSpino = S('2 16 96 70', `
  <path d="M30 58q6-26 17-27 11-1 17 27z" fill="#d1694a"/>
  <path d="M34 52q5-18 13-19 8-1 13 19" fill="none" stroke="#e88a6a" stroke-width="2"/>
  <ellipse cx="50" cy="64" rx="26" ry="12" fill="#7f9e6a"/>
  <path d="M24 62l-18-2 3 8 16 1z" fill="#7f9e6a"/>
  <path d="M6 66l16 2" stroke="#5e7a52" stroke-width="1.6"/>
  <circle cx="24" cy="58" r="1.6" fill="#3d4a38"/>
  <path d="M74 66q12 2 16-3" stroke="#7f9e6a" stroke-width="6" stroke-linecap="round" fill="none"/>
  <rect x="34" y="70" width="9" height="14" rx="4" fill="#64805a"/>
  <rect x="46" y="71" width="9" height="14" rx="4" fill="#718c66"/>
  <rect x="58" y="71" width="9" height="14" rx="4" fill="#64805a"/>
  <rect x="68" y="70" width="9" height="14" rx="4" fill="#718c66"/>
`);

export const dinoRaptor = S('6 20 90 68', `
  <path d="M56 58q16 4 26-4" stroke="#b7cf7a" stroke-width="8" stroke-linecap="round" fill="none"/>
  <ellipse cx="46" cy="54" rx="15" ry="11" fill="#b7cf7a"/>
  <path d="M40 44q-2-10 6-12l4 10z" fill="#b7cf7a"/>
  <ellipse cx="34" cy="38" rx="10" ry="7" fill="#c6dc8c"/>
  <polygon points="26,40 8,44 26,46" fill="#c6dc8c"/>
  <circle cx="31" cy="36" r="1.8" fill="#3d4a38"/>
  <path d="M39 30l3-7" stroke="#8fae5a" stroke-width="3" stroke-linecap="round"/>
  <path d="M40 56l-4 10" stroke="#a8c46a" stroke-width="4" stroke-linecap="round"/>
  <path d="M52 62l-2 12M59 66l-4 10" stroke="#a8c46a" stroke-width="6" stroke-linecap="round"/>
`);

export const dinoWyvern = S('2 16 96 70', `
  <path d="M50 42L10 28q6 20 24 26z" fill="#f0a05a"/>
  <path d="M50 42l40-14q-6 20-24 26z" fill="#f0a05a"/>
  <path d="M50 42L10 28q16 6 40 14z" fill="#d9803c"/>
  <path d="M50 42l40-14q-16 6-40 14z" fill="#d9803c"/>
  <ellipse cx="50" cy="56" rx="10" ry="12" fill="#d96a4a"/>
  <path d="M46 45l-3-9" stroke="#d96a4a" stroke-width="6" stroke-linecap="round"/>
  <ellipse cx="41" cy="35" rx="7" ry="6" fill="#d96a4a"/>
  <polygon points="44,30 52,20 47,32" fill="#f0c15a"/>
  <circle cx="39" cy="34" r="1.6" fill="#3d4a38"/>
  <path d="M50 66q2 14 10 16 8 2 6-6" stroke="#d96a4a" stroke-width="5" stroke-linecap="round" fill="none"/>
  <polygon points="66,70 72,72 70,64" fill="#f0c15a"/>
`);

/* ---------- 工程车 ---------- */
export const excavator = S('4 24 92 64', `
  <rect x="10" y="68" width="56" height="16" rx="8" fill="#454a52"/>
  <circle cx="22" cy="76" r="4" fill="#6a707a"/><circle cx="36" cy="76" r="4" fill="#6a707a"/>
  <circle cx="50" cy="76" r="4" fill="#6a707a"/>
  <rect x="34" y="56" width="34" height="12" rx="4" fill="#f2c14e"/>
  <rect x="40" y="34" width="26" height="24" rx="6" fill="#e0a43c"/>
  <rect x="45" y="39" width="16" height="12" rx="2" fill="#bfe3f5"/>
  <line x1="53" y1="39" x2="53" y2="51" stroke="#e0a43c" stroke-width="2"/>
  <path d="M66 52l14-13" stroke="#e0a43c" stroke-width="9" stroke-linecap="round"/>
  <path d="M80 39l8 9" stroke="#e0a43c" stroke-width="7" stroke-linecap="round"/>
  <circle cx="80" cy="39" r="4" fill="#c98c2c"/>
  <path d="M85 44l10-2-1 11-9 1z" fill="#8c8f96" stroke="#6f7379" stroke-width="1"/>
  <path d="M87 56l1 3M91 56v3M94 54l-1 3" stroke="#8c8f96" stroke-width="2"/>
`);

export const waterTruck = S('4 26 92 62', `
  <rect x="8" y="62" width="80" height="9" rx="4" fill="#4a4f58"/>
  <rect x="10" y="46" width="23" height="20" rx="5" fill="#f2c14e"/>
  <rect x="14" y="50" width="15" height="9" rx="2" fill="#bfe3f5"/>
  <rect x="32" y="38" width="54" height="28" rx="13" fill="#7fc4e8"/>
  <rect x="32" y="54" width="54" height="5" rx="2.5" fill="#5aa9d1"/>
  <circle cx="25" cy="74" r="7" fill="#454a52"/><circle cx="25" cy="74" r="2.6" fill="#9aa1ab"/>
  <circle cx="70" cy="74" r="7" fill="#454a52"/><circle cx="70" cy="74" r="2.6" fill="#9aa1ab"/>
  <path d="M83 50q7 4 7 11M88 42q9 7 9 19" stroke="#8ed0ee" stroke-width="3.4" stroke-linecap="round" fill="none"/>
`);

/* ---------- 字卡 ---------- */
export const charTable = `<svg class="pic-svg" viewBox="0 0 100 100"><rect x="8" y="30" width="84" height="10" rx="4" fill="#c98b4b"/><rect x="16" y="40" width="9" height="48" rx="3" fill="#a86f39"/><rect x="75" y="40" width="9" height="48" rx="3" fill="#a86f39"/><rect x="20" y="44" width="6" height="40" fill="#b87c42"/><rect x="74" y="44" width="6" height="40" fill="#b87c42"/><rect x="30" y="46" width="40" height="6" rx="2" fill="#e0b07a"/></svg>`;

export const charTail = `<svg class="pic-svg" viewBox="0 0 100 100"><path d="M14 78c26 6 48-2 56-22 4-10 12-16 20-14" fill="none" stroke="#d9915a" stroke-width="12" stroke-linecap="round"/><path d="M76 44c8-2 16 0 20 6-8 2-16 1-20-6z" fill="#b96f3c"/></svg>`;

export const charPeel = `<svg class="pic-svg" viewBox="0 0 100 100">
  <path d="M50 20q9 8 7 20-1 11-10 15-4-9-2-19 1-9 5-16z" fill="#f7d95e"/>
  <path d="M50 20q4 8 3 18-1 9-5 14 4-14 2-32z" fill="#eec93f"/>
  <path d="M45 54q-13 9-16 27 10 0 16-13 3-7 0-14z" fill="#f0cd4a"/>
  <path d="M55 52q13 9 16 27-10 0-16-13-3-7 0-14z" fill="#e3bd38"/>
  <path d="M50 56q-4 13 0 28 4-15 0-28z" fill="#d9b02f"/>
  <path d="M50 20l-2-8" stroke="#8a6a3f" stroke-width="5" stroke-linecap="round"/>
</svg>`;

export const charCannon = `<svg class="pic-svg" viewBox="0 0 100 100">
  <path d="M24 58L72 40l6 12-48 18z" fill="#5b6472"/>
  <path d="M72 40l6 12 8-3-6-12z" fill="#3f4754"/>
  <path d="M24 58l6 12 8-3-6-12z" fill="#8b93a1"/>
  <path d="M22 66l46-17 6 13-46 17z" fill="#8b93a1"/>
  <circle cx="34" cy="78" r="11" fill="#3f4754"/><circle cx="34" cy="78" r="4.2" fill="#b9c0c9"/>
  <circle cx="62" cy="70" r="10" fill="#3f4754"/><circle cx="62" cy="70" r="3.8" fill="#b9c0c9"/>
</svg>`;

export const ALL_ICONS = {
  '三角龙': dinoTricera, '剑龙': dinoStego, '翼龙': dinoPtero, '甲龙': dinoAnky,
  '鳄龙': dinoSpino, '蜥蜴龙': dinoRaptor, '飞龙': dinoWyvern,
  '挖掘机': excavator, '洒水车': waterTruck,
  '桌': charTable, '尾': charTail, '皮': charPeel, '炮': charCannon,
};
