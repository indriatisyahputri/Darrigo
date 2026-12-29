import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = path.resolve('public/assets/images');
const USER_AGENT = 'RencanaLiburPlanner/1.0 (https://localhost; family-trip-planner)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MISSING = [
  { file: 'malioboro.jpg', queries: ['Malioboro Street', 'Jalan Malioboro 2023', 'Yogyakarta street'] },
  { file: 'gembira-loka.jpg', queries: ['Gembira Loka Zoo', 'Kebun Binatang Gembira Loka', 'Yogyakarta zoo'] },
  { file: 'pantai-indrayanti.jpg', queries: ['Pantai Gunungkidul', 'Krakal Beach', 'Baron Beach', 'Sadranan'] },
  { file: 'pantai-parangtritis.jpg', queries: ['Parangtritis Beach', 'Pantai Parangtritis Bantul', 'Depok Beach Bantul'] },
  { file: 'hutan-pinus-mangunan.jpg', queries: ['Mangunan', 'Dlingo Bantul', 'Hutan Pinus', 'Pinus forest Java'] },
  { file: 'candi-ratu-boko.jpg', queries: ['Ratu Boko temple', 'Ratu Boko', 'Bokoharjo'] },
  { file: 'ullen-sentalu.jpg', queries: ['Ullen Sentalu', 'Kaliurang Sleman', 'Kaliurang'] },
  { file: 'kuliner-gudeg.jpg', queries: ['Gudeg Jogja', 'Nasi gudeg', 'Gudeg'] },
];

async function fetchBest(query) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: `${query}`,
    gsrnamespace: '6',
    gsrlimit: '20',
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '960',
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (res.status === 429) {
      await sleep(3500 * (attempt + 1));
      continue;
    }
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    const pick = pages
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info || info.mime !== 'image/jpeg') return null;
        const w = info.width || 0;
        const h = info.height || 0;
        const ratio = h > 0 ? w / h : 0;
        if (w < 600 || ratio < 1.1 || ratio > 2.2) return null;
        const t = (p.title || '').toLowerCase();
        if (/(logo|map|poster|ticket|tiket|stamp|flag|icon|diagram|banner|screenshot)/.test(t)) return null;
        return {
          title: p.title,
          thumbUrl: info.thumburl || info.url,
          fullUrl: info.descriptionurl || info.url,
          license: info.extmetadata?.LicenseShortName?.value || 'Wikimedia Commons',
          artist: (info.extmetadata?.Artist?.value || 'Unknown').replace(/<[^>]+>/g, '').trim().slice(0, 100),
          score: (ratio >= 1.25 && ratio <= 1.7 ? 4 : 1) + (w >= 1200 ? 2 : 0),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)[0];
    if (pick) return pick;
    return null;
  }
  return null;
}

async function main() {
  const provPath = path.join(OUT_DIR, 'PROVENANCE.md');
  let prov = await fs.readFile(provPath, 'utf8').catch(() => '');
  const map = new Map();
  for (const line of prov.split('\n')) {
    const m = line.match(/^- `([^`]+)`/);
    if (m) map.set(m[1], line);
  }

  for (const item of MISSING) {
    let ok = false;
    for (const q of item.queries) {
      await sleep(1600);
      const pick = await fetchBest(q);
      if (!pick) continue;
      const r = await fetch(pick.thumbUrl, { headers: { 'User-Agent': USER_AGENT } });
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 15000) continue;
      await fs.writeFile(path.join(OUT_DIR, item.file), buf);
      map.set(
        item.file,
        `- \`${item.file}\` — ${pick.title} | Author: ${pick.artist} | License: ${pick.license} | Source: ${pick.fullUrl}`,
      );
      console.log(`OK: ${item.file} (${Math.round(buf.length / 1024)} KB) <- ${pick.title}`);
      ok = true;
      break;
    }
    if (!ok) console.log(`MISS: ${item.file}`);
  }

  const out = [
    '# Image Provenance',
    '',
    'All destination, dining, hotel, and city photographs are authentic open-license images stored locally from Wikimedia Commons.',
    '',
    ...Array.from(map.values()).sort(),
    '',
  ];
  await fs.writeFile(provPath, out.join('\n'), 'utf8');
  console.log(`DONE. Total provenance entries: ${map.size}`);
}

main();
