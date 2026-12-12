// All artwork is drawn in code as inline SVG: the flooded-vault backdrop, the
// lantern-keeper, every enemy silhouette and every card illustration. No image
// files, no fonts, no network — gradients, paths and glow filters only.

let uid = 0;
const gid = (p) => `${p}${++uid}`;

// ---------------------------------------------------------------- backdrop
// Layered drowned-cathedral arches, hanging chains, god-rays and a waterline
// with reflections. `tint` shifts the palette (map / combat / boss / title).
export function backdrop(tint = 'teal') {
  const palettes = {
    teal: { deep: '#04141d', mid: '#0a2e3d', glow: '#ffb347', ray: '#ffd9a0', water: '#06222e' },
    map: { deep: '#0a1020', mid: '#16263f', glow: '#ffc46b', ray: '#ffe3b3', water: '#0c1a2c' },
    boss: { deep: '#160a14', mid: '#33162b', glow: '#ff7a59', ray: '#ffb59d', water: '#1d0d1c' },
    title: { deep: '#03101a', mid: '#0b3040', glow: '#ffb347', ray: '#ffe0ae', water: '#05202c' },
  };
  const p = palettes[tint] ?? palettes.teal;
  const g = gid('bg');
  const arch = (x, w, h, fill, op) =>
    `<path d="M ${x} 720 L ${x} ${720 - h + w / 2} Q ${x + w / 2} ${720 - h - w / 2} ${x + w} ${720 - h + w / 2} L ${x + w} 720 Z" fill="${fill}" opacity="${op}"/>`;
  const pillar = (x, w, fill, op) =>
    `<rect x="${x}" y="90" width="${w}" height="630" fill="${fill}" opacity="${op}"/><rect x="${x - 6}" y="80" width="${w + 12}" height="26" rx="4" fill="${fill}" opacity="${op}"/>`;
  let chains = '';
  for (const [x, len] of [[150, 150], [330, 210], [640, 120], [950, 190], [1130, 140]]) {
    chains += `<line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="#0d2733" stroke-width="5" stroke-dasharray="7 6"/>` +
      `<circle cx="${x}" cy="${len + 12}" r="11" fill="none" stroke="#12384a" stroke-width="5"/>`;
  }
  let motes = '';
  for (let i = 0; i < 42; i++) {
    const x = (i * 173) % 1280, y = (i * 97) % 560, r = 1 + (i % 3);
    motes += `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.ray}" opacity="${0.12 + (i % 5) * 0.05}"/>`;
  }
  return `<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="${g}v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.mid}"/><stop offset="0.55" stop-color="${p.deep}"/><stop offset="1" stop-color="#01070b"/>
    </linearGradient>
    <radialGradient id="${g}glow" cx="0.5" cy="0.34" r="0.55">
      <stop offset="0" stop-color="${p.glow}" stop-opacity="0.34"/><stop offset="0.5" stop-color="${p.glow}" stop-opacity="0.10"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${g}ray" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.ray}" stop-opacity="0.20"/><stop offset="1" stop-color="${p.ray}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#${g}v)"/>
  ${arch(60, 300, 560, '#0e3547', 0.55)}${arch(470, 340, 620, '#0e3547', 0.45)}${arch(920, 300, 560, '#0e3547', 0.55)}
  ${arch(180, 220, 470, '#08222f', 0.8)}${arch(880, 220, 470, '#08222f', 0.8)}
  <polygon points="520,0 700,0 860,600 430,600" fill="url(#${g}ray)"/>
  <polygon points="180,0 300,0 430,560 90,560" fill="url(#${g}ray)" opacity="0.6"/>
  ${pillar(38, 46, '#051a24', 0.95)}${pillar(1196, 46, '#051a24', 0.95)}${pillar(392, 30, '#06202c', 0.75)}${pillar(858, 30, '#06202c', 0.75)}
  ${chains}
  <rect width="1280" height="720" fill="url(#${g}glow)"/>
  ${motes}
  <rect y="612" width="1280" height="108" fill="${p.water}" opacity="0.88"/>
  <path d="M0 612 Q 160 602 320 612 T 640 612 T 960 612 T 1280 612 L1280 624 Q 1120 634 960 624 T 640 624 T 320 624 T 0 624 Z" fill="${p.glow}" opacity="0.14"/>
  <ellipse cx="640" cy="648" rx="430" ry="20" fill="${p.glow}" opacity="0.10"/>
</svg>`;
}

// ---------------------------------------------------------------- hero
export function heroArt() {
  const g = gid('hero');
  return `<svg viewBox="0 0 220 280" class="sprite" aria-hidden="true">
  <defs>
    <radialGradient id="${g}lamp" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff3c4"/><stop offset="0.35" stop-color="#ffb347"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${g}cloak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2e5f73"/><stop offset="0.6" stop-color="#173c4c"/><stop offset="1" stop-color="#0a2230"/>
    </linearGradient>
  </defs>
  <ellipse cx="110" cy="262" rx="74" ry="13" fill="#000" opacity="0.45"/>
  <circle cx="168" cy="128" r="66" fill="url(#${g}lamp)" opacity="0.85"/>
  <path d="M110 34 C74 34 58 66 60 104 L46 252 Q110 268 174 252 L160 104 C162 66 146 34 110 34Z" fill="url(#${g}cloak)"/>
  <path d="M110 34 C84 34 68 56 66 88 Q110 70 154 88 C152 56 136 34 110 34Z" fill="#0d2a38"/>
  <ellipse cx="110" cy="86" rx="30" ry="34" fill="#07161f"/>
  <circle cx="99" cy="84" r="4.5" fill="#ffd9a0"/><circle cx="121" cy="84" r="4.5" fill="#ffd9a0"/>
  <path d="M84 118 Q110 132 136 118 L142 210 Q110 224 78 210Z" fill="#12384a" opacity="0.85"/>
  <path d="M110 128 L110 216" stroke="#ffb347" stroke-width="3" opacity="0.55"/>
  <circle cx="110" cy="150" r="7" fill="none" stroke="#ffb347" stroke-width="3"/>
  <path d="M148 128 Q168 118 168 104" fill="none" stroke="#d8b98a" stroke-width="6" stroke-linecap="round"/>
  <g>
    <line x1="168" y1="104" x2="168" y2="116" stroke="#8a6a3b" stroke-width="4"/>
    <rect x="150" y="116" width="36" height="46" rx="7" fill="#2a1c0e" stroke="#c9973f" stroke-width="3"/>
    <rect x="157" y="123" width="22" height="32" rx="5" fill="#ffcf7d"/>
    <path d="M168 130 Q176 142 168 152 Q160 142 168 130Z" fill="#fff6d8"/>
    <rect x="146" y="110" width="44" height="8" rx="3" fill="#c9973f"/>
  </g>
  <path d="M52 240 Q80 228 104 240 T156 240" fill="none" stroke="#4cc3ff" stroke-width="3" opacity="0.35"/>
</svg>`;
}

// ---------------------------------------------------------------- enemies
// One silhouette painter per creature: dark bodies, rim light, glowing eyes.
const ENEMY_PAINTERS = {
  husk: (g) => `<path d="M110 60 C80 60 66 92 70 130 L58 250 Q110 264 162 250 L150 130 C154 92 140 60 110 60Z" fill="url(#${g}b)"/>
    <circle cx="110" cy="52" r="30" fill="#12303d"/><ellipse cx="110" cy="58" rx="20" ry="16" fill="#07161f"/>
    <circle cx="101" cy="56" r="4" fill="#9be15d"/><circle cx="119" cy="56" r="4" fill="#9be15d"/>
    <path d="M64 140 Q30 180 40 226 M156 140 Q190 180 180 226" stroke="#12303d" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M78 170 Q110 186 142 170 M76 205 Q110 220 144 205" stroke="#2e6b4f" stroke-width="6" fill="none" opacity="0.8"/>`,
  eel: (g) => `<path d="M40 230 Q60 130 130 118 Q196 108 186 62 Q178 28 140 34" fill="none" stroke="url(#${g}b)" stroke-width="34" stroke-linecap="round"/>
    <path d="M40 230 Q60 130 130 118" fill="none" stroke="#1d5a6e" stroke-width="10" opacity="0.7"/>
    <circle cx="142" cy="38" r="24" fill="#0e3547"/><path d="M158 30 L196 44 L158 56Z" fill="#0e3547"/>
    <circle cx="150" cy="34" r="5" fill="#ffd23c"/><circle cx="196" cy="96" r="17" fill="#ffb347" opacity="0.9"/>
    <path d="M160 58 Q186 74 196 92" stroke="#8a6a3b" stroke-width="5" fill="none"/>
    <path d="M96 128 L78 96 M120 120 L110 84" stroke="#2e8aa8" stroke-width="7" stroke-linecap="round"/>`,
  ringer: (g) => `<path d="M110 92 C78 92 64 122 68 156 L56 252 Q110 266 164 252 L152 156 C156 122 142 92 110 92Z" fill="url(#${g}b)"/>
    <path d="M82 96 Q110 62 138 96 L132 128 Q110 140 88 128Z" fill="#0d2733"/>
    <ellipse cx="110" cy="104" rx="19" ry="21" fill="#cfd8dc"/>
    <circle cx="102" cy="100" r="3.8" fill="#10161c"/><circle cx="118" cy="100" r="3.8" fill="#10161c"/>
    <ellipse cx="110" cy="116" rx="5" ry="7" fill="#10161c"/>
    <path d="M150 140 Q190 150 192 96" stroke="#1a2e3a" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path d="M192 44 Q214 44 216 74 L222 92 L162 92 L168 74 Q170 44 192 44Z" fill="#c9973f"/>
    <rect x="158" y="92" width="68" height="8" rx="3" fill="#8a6a3b"/>
    <circle cx="192" cy="108" r="7" fill="#ffd23c"/>
    <path d="M66 150 Q34 182 44 224" stroke="#1a2e3a" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path d="M84 176 Q110 190 136 176" stroke="#c9973f" stroke-width="5" fill="none"/>`,
  crab: (g) => `<ellipse cx="110" cy="176" rx="82" ry="56" fill="url(#${g}b)"/>
    <path d="M44 150 Q110 104 176 150 Q110 132 44 150Z" fill="#2e8aa8" opacity="0.8"/>
    <circle cx="44" cy="104" r="34" fill="#16404f"/><circle cx="176" cy="104" r="34" fill="#16404f"/>
    <path d="M44 104 L18 72 M44 104 L70 70 M176 104 L150 70 M176 104 L202 72" stroke="#16404f" stroke-width="15" stroke-linecap="round"/>
    <line x1="92" y1="132" x2="86" y2="104" stroke="#16404f" stroke-width="8"/><line x1="128" y1="132" x2="134" y2="104" stroke="#16404f" stroke-width="8"/>
    <circle cx="86" cy="100" r="7" fill="#ffd23c"/><circle cx="134" cy="100" r="7" fill="#ffd23c"/>
    <path d="M52 216 L24 248 M84 228 L66 258 M136 228 L154 258 M168 216 L196 248" stroke="#12303d" stroke-width="11" stroke-linecap="round"/>
    <path d="M78 176 L98 158 L116 180 L136 160" stroke="#bfe9ff" stroke-width="4" fill="none" opacity="0.75"/>`,
  waif: (g) => `<path d="M110 70 C82 70 68 100 72 136 L60 246 Q84 232 98 248 Q112 232 126 248 Q142 232 160 246 L148 136 C152 100 138 70 110 70Z" fill="url(#${g}b)"/>
    <circle cx="110" cy="58" r="28" fill="#cfd8dc"/><path d="M82 58 Q84 22 110 22 Q136 22 138 58 Q124 40 110 44 Q96 40 82 58Z" fill="#263238"/>
    <circle cx="100" cy="60" r="4" fill="#10161c"/><circle cx="120" cy="60" r="4" fill="#10161c"/>
    <ellipse cx="110" cy="78" rx="7" ry="10" fill="#10161c"/>
    <path d="M70 140 Q38 168 46 208 M150 140 Q182 168 174 208" stroke="#90a4ae" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M86 120 Q110 132 134 120" stroke="#ffb347" stroke-width="4" fill="none"/>`,
  warden: (g) => `<path d="M110 76 C76 76 60 110 64 150 L52 254 Q110 268 168 254 L156 150 C160 110 144 76 110 76Z" fill="url(#${g}b)"/>
    <path d="M78 66 Q110 34 142 66 L138 104 Q110 118 82 104Z" fill="#37474f"/>
    <rect x="88" y="78" width="44" height="9" rx="4" fill="#ffd23c"/>
    <path d="M60 128 L24 118 L30 196 L62 210Z" fill="#263238" stroke="#c9973f" stroke-width="4"/>
    <line x1="172" y1="40" x2="172" y2="252" stroke="#8a6a3b" stroke-width="7"/>
    <path d="M172 40 Q206 62 172 96 Q196 66 172 40Z" fill="#b0bec5"/>
    <circle cx="110" cy="150" r="13" fill="none" stroke="#c9973f" stroke-width="5"/>
    <path d="M110 163 L110 190 M110 182 L124 182" stroke="#c9973f" stroke-width="5"/>`,
  squid: (g) => `<path d="M110 30 C66 30 48 84 56 128 Q110 150 164 128 C172 84 154 30 110 30Z" fill="url(#${g}b)"/>
    <circle cx="86" cy="104" r="11" fill="#e8f6ff"/><circle cx="134" cy="104" r="11" fill="#e8f6ff"/>
    <circle cx="86" cy="104" r="5.5" fill="#10161c"/><circle cx="134" cy="104" r="5.5" fill="#10161c"/>
    <path d="M64 138 Q46 196 66 240 M92 146 Q84 204 100 248 M128 146 Q136 204 120 248 M156 138 Q174 196 154 240" stroke="#4a2c5a" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M76 58 Q110 42 144 58" stroke="#b388ff" stroke-width="6" fill="none" opacity="0.8"/>
    <circle cx="110" cy="76" r="6" fill="#b388ff"/>`,
  knight: (g) => `<path d="M110 84 C78 84 64 116 68 152 L56 252 Q110 266 164 252 L152 152 C156 116 142 84 110 84Z" fill="url(#${g}b)"/>
    <path d="M84 40 Q110 22 136 40 L132 92 Q110 104 88 92Z" fill="#eceff1"/>
    <path d="M110 14 Q120 30 110 42 Q100 30 110 14Z" fill="#ffb347"/>
    <rect x="92" y="62" width="36" height="8" rx="4" fill="#263238"/>
    <path d="M88 92 Q92 122 84 140 M132 92 Q128 122 136 140" stroke="#eceff1" stroke-width="9" fill="none"/>
    <line x1="168" y1="96" x2="196" y2="196" stroke="#cfd8dc" stroke-width="9" stroke-linecap="round"/>
    <path d="M156 150 L186 138" stroke="#8a6a3b" stroke-width="8" stroke-linecap="round"/>
    <circle cx="110" cy="168" r="12" fill="#ffb347" opacity="0.9"/>`,
  abbess: (g) => `<path d="M110 66 C70 66 52 108 58 154 L44 258 Q110 274 176 258 L162 154 C168 108 150 66 110 66Z" fill="url(#${g}b)"/>
    <path d="M64 84 Q110 30 156 84 L146 130 Q110 112 74 130Z" fill="#1c1030"/>
    <ellipse cx="110" cy="96" rx="24" ry="28" fill="#d7ccc8"/>
    <circle cx="100" cy="92" r="4" fill="#1c1030"/><circle cx="120" cy="92" r="4" fill="#1c1030"/>
    <path d="M100 114 Q110 120 120 114" stroke="#1c1030" stroke-width="3.5" fill="none"/>
    <path d="M58 150 Q20 190 34 232 M162 150 Q200 190 186 232" stroke="#2a1a45" stroke-width="17" fill="none" stroke-linecap="round"/>
    <circle cx="34" cy="240" r="16" fill="#8a6a3b"/><circle cx="34" cy="240" r="8" fill="#ffb347"/>
    <path d="M110 140 L110 206 M90 164 L130 164" stroke="#c9973f" stroke-width="6"/>`,
  engine: (g) => `<rect x="46" y="96" width="128" height="128" rx="18" fill="url(#${g}b)"/>
    <rect x="66" y="52" width="88" height="58" rx="12" fill="#263238"/>
    <circle cx="110" cy="160" r="34" fill="#10161c" stroke="#c9973f" stroke-width="6"/>
    <circle cx="110" cy="160" r="16" fill="#ff7a1a"/><circle cx="110" cy="160" r="7" fill="#fff3c4"/>
    <rect x="82" y="70" width="56" height="12" rx="6" fill="#ff5252"/>
    <path d="M46 130 L14 170 M174 130 L206 170" stroke="#37474f" stroke-width="22" stroke-linecap="round"/>
    <circle cx="14" cy="178" r="17" fill="#455a64"/><circle cx="206" cy="178" r="17" fill="#455a64"/>
    <path d="M70 224 L58 258 M150 224 L162 258" stroke="#263238" stroke-width="18" stroke-linecap="round"/>
    <path d="M60 96 Q52 60 76 40 M160 96 Q168 60 144 40" stroke="#90a4ae" stroke-width="7" fill="none" opacity="0.7"/>`,
  mirror: (g) => `<path d="M110 84 C78 84 64 116 68 152 L56 252 Q110 266 164 252 L152 152 C156 116 142 84 110 84Z" fill="url(#${g}b)"/>
    <ellipse cx="110" cy="66" rx="34" ry="42" fill="#bfe9ff" stroke="#c9973f" stroke-width="6"/>
    <ellipse cx="110" cy="72" rx="22" ry="28" fill="#7fb8cc"/>
    <circle cx="101" cy="68" r="4" fill="#ffd9a0"/><circle cx="119" cy="68" r="4" fill="#ffd9a0"/>
    <path d="M88 40 L104 66 L94 92 M128 44 L116 74" stroke="#e8f6ff" stroke-width="3" fill="none"/>
    <path d="M64 150 Q34 186 44 226 M156 150 Q186 186 176 226" stroke="#12384a" stroke-width="15" fill="none" stroke-linecap="round"/>
    <circle cx="176" cy="234" r="13" fill="#2a1c0e" stroke="#c9973f" stroke-width="3"/><rect x="169" y="226" width="14" height="16" rx="3" fill="#ffcf7d"/>`,
  heart: (g) => `<path d="M110 246 C40 190 30 118 62 76 C88 42 110 66 110 88 C110 66 132 42 158 76 C190 118 180 190 110 246Z" fill="url(#${g}b)"/>
    <path d="M110 88 Q96 40 66 22 M110 88 Q124 40 154 22 M110 88 L110 30" stroke="#5a1f2e" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="110" cy="140" r="34" fill="#ff7a1a" opacity="0.92"/><circle cx="110" cy="140" r="19" fill="#ffd23c"/><circle cx="110" cy="140" r="8" fill="#fff6d8"/>
    <path d="M64 104 Q86 128 82 164 M156 104 Q134 128 138 164" stroke="#ff9d7a" stroke-width="6" fill="none" opacity="0.85"/>
    <path d="M110 196 L110 232 M88 208 Q110 220 132 208" stroke="#7a2438" stroke-width="7" fill="none"/>
    <circle cx="66" cy="70" r="6" fill="#ffb59d"/><circle cx="154" cy="70" r="6" fill="#ffb59d"/>`,
};

export function enemyArt(kind, scale = 1) {
  const g = gid('en');
  const paint = ENEMY_PAINTERS[kind] ?? ENEMY_PAINTERS.husk;
  const hues = {
    husk: ['#1d4a3a', '#0c2a20'], eel: ['#175a6e', '#0a2e3d'], ringer: ['#2a4250', '#12242f'],
    crab: ['#1d5a6e', '#0c3040'], waif: ['#5a6b74', '#2c3a42'], warden: ['#33454f', '#16242c'],
    squid: ['#5a3570', '#2c183e'], knight: ['#6b5a3a', '#382c16'], abbess: ['#3a2560', '#1a0f30'],
    engine: ['#455a64', '#1e2a30'], mirror: ['#24506a', '#102a3a'], heart: ['#8a2a3e', '#40101e'],
  };
  const [top, bottom] = hues[kind] ?? hues.husk;
  return `<svg viewBox="0 0 220 280" class="sprite" style="transform:scale(${scale})" aria-hidden="true">
  <defs><linearGradient id="${g}b" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
  </linearGradient></defs>
  <ellipse cx="110" cy="262" rx="76" ry="13" fill="#000" opacity="0.5"/>
  ${paint(g)}
</svg>`;
}

// ---------------------------------------------------------------- card art
// Each illustration is a small scene: gradient sky/water, a horizon silhouette
// and one bold emblem. Keys match the `art` field in data.js.
const CARD_SCENES = {
  flame: ['#3a1408', '#ff8a3c', '<path d="M50 8 Q66 30 58 48 Q50 60 42 48 Q34 30 50 8Z" fill="#ffb347"/><path d="M50 26 Q58 38 53 48 Q50 53 47 48 Q42 38 50 26Z" fill="#fff3c4"/>'],
  shield: ['#0a2436', '#4cc3ff', '<path d="M50 8 L74 16 L74 38 Q74 56 50 64 Q26 56 26 38 L26 16Z" fill="#1d5a7a" stroke="#bfe9ff" stroke-width="3"/><path d="M50 16 L50 56 M34 26 L66 26" stroke="#bfe9ff" stroke-width="3"/>'],
  wave: ['#06222e', '#4cc3ff', '<path d="M6 44 Q24 26 42 44 T78 44 T104 44 L104 70 L6 70Z" fill="#175a7a"/><path d="M6 34 Q24 18 42 34 T78 34" fill="none" stroke="#bfe9ff" stroke-width="4"/><circle cx="78" cy="16" r="8" fill="#ffd9a0"/>'],
  arc: ['#2a0f1e', '#ff7a59', '<path d="M14 58 Q50 4 88 52" fill="none" stroke="#ffb347" stroke-width="7" stroke-linecap="round"/><path d="M22 62 Q50 22 80 56" fill="none" stroke="#fff3c4" stroke-width="3" stroke-linecap="round"/>'],
  twin: ['#2a1408', '#ffb347', '<path d="M36 14 Q46 30 40 44 Q36 50 32 44 Q26 30 36 14Z" fill="#ff8a3c"/><path d="M64 14 Q74 30 68 44 Q64 50 60 44 Q54 30 64 14Z" fill="#ffb347"/><rect x="28" y="50" width="16" height="12" fill="#8a6a3b"/><rect x="56" y="50" width="16" height="12" fill="#8a6a3b"/>'],
  shard: ['#0a2e3d', '#bfe9ff', '<path d="M50 4 L64 44 L50 66 L36 44Z" fill="#9fd8f2" opacity="0.92"/><path d="M50 4 L50 66 M36 44 L64 44" stroke="#e8f6ff" stroke-width="2.5"/>'],
  hook: ['#0a2436', '#ffd9a0', '<path d="M50 4 L50 40 Q50 58 66 58 Q80 58 78 44" fill="none" stroke="#d8b98a" stroke-width="6" stroke-linecap="round"/><path d="M78 44 L68 34 M78 44 L88 36" stroke="#d8b98a" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="8" r="6" fill="none" stroke="#d8b98a" stroke-width="4"/>'],
  salt: ['#1c2a1a', '#b6e34c', '<circle cx="38" cy="34" r="16" fill="#2e5a2e"/><circle cx="64" cy="28" r="12" fill="#3a6e3a"/><circle cx="56" cy="48" r="13" fill="#244a24"/><circle cx="38" cy="30" r="4" fill="#e8ffd8"/><circle cx="64" cy="24" r="3" fill="#e8ffd8"/>'],
  door: ['#241a0e', '#c9973f', '<rect x="30" y="6" width="40" height="60" rx="4" fill="#5a3d1e" stroke="#c9973f" stroke-width="3"/><path d="M30 24 L70 24 M30 46 L70 46" stroke="#2a1c0e" stroke-width="5"/><circle cx="62" cy="36" r="4.5" fill="#ffd23c"/>'],
  eye: ['#101a2e', '#b388ff', '<path d="M10 36 Q50 6 90 36 Q50 66 10 36Z" fill="#1c2a45" stroke="#b388ff" stroke-width="3"/><circle cx="50" cy="36" r="13" fill="#b388ff"/><circle cx="50" cy="36" r="6" fill="#10161c"/><circle cx="54" cy="32" r="2.5" fill="#fff"/>'],
  oil: ['#14100a', '#ffb347', '<ellipse cx="50" cy="50" rx="38" ry="13" fill="#2a1c0e"/><ellipse cx="50" cy="48" rx="26" ry="8" fill="#4a2c10"/><path d="M50 8 Q58 22 54 32 Q50 38 46 32 Q42 22 50 8Z" fill="#ffb347"/>'],
  bandage: ['#2a1a1a', '#ff9d9d', '<rect x="18" y="26" width="64" height="20" rx="10" transform="rotate(-18 50 36)" fill="#e8d8c8"/><path d="M42 30 L58 42 M58 30 L42 42" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/>'],
  bell: ['#241a0e', '#ffd23c', '<path d="M50 8 Q72 8 74 34 L80 52 L20 52 L26 34 Q28 8 50 8Z" fill="#c9973f"/><rect x="16" y="52" width="68" height="7" rx="3" fill="#8a6a3b"/><circle cx="50" cy="64" r="6" fill="#ffd23c"/><path d="M12 26 Q6 40 12 54 M88 26 Q94 40 88 54" stroke="#ffd9a0" stroke-width="3.5" fill="none"/>'],
  chain: ['#161c22', '#b0bec5', '<circle cx="34" cy="24" r="13" fill="none" stroke="#90a4ae" stroke-width="6"/><circle cx="56" cy="40" r="13" fill="none" stroke="#b0bec5" stroke-width="6"/><circle cx="76" cy="56" r="11" fill="none" stroke="#90a4ae" stroke-width="6"/>'],
  lantern: ['#2a1408', '#ffb347', '<rect x="34" y="18" width="32" height="42" rx="6" fill="#2a1c0e" stroke="#c9973f" stroke-width="3"/><rect x="41" y="25" width="18" height="28" rx="4" fill="#ffcf7d"/><path d="M50 30 Q57 40 50 48 Q43 40 50 30Z" fill="#fff6d8"/><rect x="30" y="12" width="40" height="8" rx="3" fill="#c9973f"/><path d="M14 62 Q50 50 86 62" stroke="#ff8a3c" stroke-width="4" fill="none"/>'],
  lance: ['#0a2436', '#bfe9ff', '<path d="M14 62 L72 12 L88 8 L80 24 L26 68Z" fill="#9fd8f2"/><path d="M72 12 L26 68" stroke="#e8f6ff" stroke-width="3"/>'],
  bloom: ['#14260f', '#b6e34c', '<path d="M50 66 L50 40" stroke="#3a6e3a" stroke-width="5"/><circle cx="50" cy="26" r="9" fill="#b6e34c"/><circle cx="34" cy="34" r="8" fill="#8ac34c"/><circle cx="66" cy="34" r="8" fill="#8ac34c"/><circle cx="50" cy="26" r="4" fill="#2a1c0e"/>'],
  wall: ['#0a2436', '#4cc3ff', '<path d="M12 66 L12 30 Q30 14 50 30 Q70 14 88 30 L88 66Z" fill="#175a7a"/><path d="M12 44 Q30 32 50 44 Q70 32 88 44" fill="none" stroke="#bfe9ff" stroke-width="4"/>'],
  breath: ['#0a2e2a', '#7be0a3', '<circle cx="36" cy="44" r="13" fill="none" stroke="#7be0a3" stroke-width="4"/><circle cx="60" cy="30" r="9" fill="none" stroke="#b8f2d0" stroke-width="3.5"/><circle cx="76" cy="48" r="6" fill="none" stroke="#7be0a3" stroke-width="3"/>'],
  drop: ['#2a0a12', '#ff5252', '<path d="M50 6 Q70 34 62 52 Q50 64 38 52 Q30 34 50 6Z" fill="#c0392b"/><path d="M42 40 Q40 50 48 54" stroke="#ffb3ab" stroke-width="4" fill="none" stroke-linecap="round"/>'],
  rosary: ['#1c1030', '#b388ff', '<circle cx="50" cy="32" r="22" fill="none" stroke="#8a6a3b" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round"/><path d="M50 54 L50 68 M42 60 L58 60" stroke="#c9973f" stroke-width="5" stroke-linecap="round"/>'],
  stance: ['#241a0e', '#ffd23c', '<path d="M50 8 L58 30 L82 32 L64 46 L70 68 L50 55 L30 68 L36 46 L18 32 L42 30Z" fill="#ffd23c"/>'],
  verse: ['#14202e', '#ffd9a0', '<path d="M24 14 Q37 8 50 14 L50 58 Q37 52 24 58Z" fill="#e8d8b8"/><path d="M76 14 Q63 8 50 14 L50 58 Q63 52 76 58Z" fill="#d8c8a8"/><path d="M30 24 L44 21 M30 34 L44 31 M56 21 L70 24 M56 31 L70 34" stroke="#8a6a3b" stroke-width="3"/>'],
  coin: ['#241a0e', '#ffd23c', '<circle cx="50" cy="36" r="24" fill="#c9973f"/><circle cx="50" cy="36" r="18" fill="#ffd23c"/><path d="M50 24 L50 48 M42 30 Q50 24 58 30 Q50 38 42 42 Q50 48 58 42" stroke="#8a6a3b" stroke-width="3.5" fill="none"/>'],
  sun: ['#2a1408', '#ffb347', '<circle cx="50" cy="36" r="17" fill="#ffd23c"/><circle cx="50" cy="36" r="10" fill="#fff3c4"/><path d="M50 6 L50 14 M50 58 L50 66 M20 36 L28 36 M72 36 L80 36 M29 15 L35 21 M65 51 L71 57 M71 15 L65 21 M35 51 L29 57" stroke="#ffb347" stroke-width="5" stroke-linecap="round"/>'],
  gate: ['#0a2436', '#4cc3ff', '<path d="M22 66 L22 18 Q50 4 78 18 L78 66" fill="none" stroke="#8a6a3b" stroke-width="7"/><path d="M34 66 L34 26 M50 66 L50 20 M66 66 L66 26" stroke="#4cc3ff" stroke-width="5"/>'],
};

export function cardArt(key) {
  const [sky, accent, emblem] = CARD_SCENES[key] ?? CARD_SCENES.flame;
  const g = gid('ca');
  return `<svg viewBox="0 0 100 72" class="card-art-svg" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="#04141d"/>
  </linearGradient></defs>
  <rect width="100" height="72" fill="url(#${g})"/>
  <path d="M0 72 L0 52 Q18 40 30 52 L30 72Z M70 72 L70 48 Q84 38 100 50 L100 72Z" fill="#03101a" opacity="0.85"/>
  <circle cx="50" cy="36" r="30" fill="${accent}" opacity="0.14"/>
  ${emblem}
  <rect y="64" width="100" height="8" fill="${accent}" opacity="0.18"/>
</svg>`;
}

// Small node icons for the descent map.
export const NODE_ICONS = {
  battle: '⚔', elite: '♛', rest: '🔥', shop: '⚖', event: '?', treasure: '✦', boss: '♥', start: '🏮',
};
export const NODE_NAMES = {
  battle: 'Flooded Hall', elite: 'Elite', rest: 'Rest Shrine', shop: 'Tally Market',
  event: 'Strange Room', treasure: 'Sunken Cache', boss: 'Heart of the Drownlight', start: 'The Descent',
};
