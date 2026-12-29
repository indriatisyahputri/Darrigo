import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = path.resolve('public/assets/images');
const USER_AGENT = 'RencanaLiburPlanner/1.0 (https://localhost; family-trip-planner)';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TARGETS = [
  { file: 'candi-prambanan.jpg', queries: ['Prambanan temple', 'Candi Prambanan'], keep: true },
  { file: 'candi-borobudur.jpg', queries: ['Borobudur stupas', 'Candi Borobudur'], keep: true },
  { file: 'keraton-yogyakarta.jpg', queries: ['Kraton Yogyakarta', 'Yogyakarta Kraton Bangsal', 'Palace Yogyakarta'], ban: ['dance', 'dancer', 'gunungan', 'parade'] },
  { file: 'taman-sari.jpg', queries: ['Taman Sari Yogyakarta', 'Water Castle Yogyakarta'], ban: ['map', 'batik'] },
  { file: 'malioboro.jpg', queries: ['Malioboro', 'Jalan Malioboro'], ban: ['map', 'sign', 'bus', 'demonstration', 'protest', 'flood'] },
  { file: 'tebing-breksi.jpg', queries: ['Tebing Breksi', 'Breksi Cliff'], ban: ['portrait', 'selfie'] },
  { file: 'lava-tour-merapi.jpg', queries: ['Merapi jeep', 'Mount Merapi', 'Gunung Merapi'], ban: ['eruption map', 'smoke map', 'ash'] },
  { file: 'gembira-loka.jpg', queries: ['Gembira Loka'], ban: ['logo', 'map', 'ticket', 'sign'] },
  { file: 'heha-ocean-view.jpg', queries: ['HeHa Ocean', 'Pantai Baron', 'Gunungkidul cliff', 'Gunungkidul beach'], ban: ['map'] },
  { file: 'obelix-sea-view.jpg', queries: ['Obelix Sea View', 'Parangtritis sunset', 'Bukit Paralayang Watugupit', 'Pantai Depok'], ban: ['map'] },
  { file: 'pantai-indrayanti.jpg', queries: ['Indrayanti', 'Pulang Syawal', 'Pantai Drini', 'Pantai Krakal'], ban: ['map'] },
  { file: 'pantai-parangtritis.jpg', queries: ['Parangtritis'], ban: ['map', 'trash'] },
  { file: 'hutan-pinus-mangunan.jpg', queries: ['Hutan Pinus Mangunan', 'Mangunan Bantul', 'Pinus Imogiri'], ban: ['map'] },
  { file: 'candi-ratu-boko.jpg', queries: ['Ratu Boko', 'Kraton Ratu Boko'], ban: ['map', 'diagram'] },
  { file: 'ullen-sentalu.jpg', queries: ['Ullen Sentalu', 'Kaliurang'], ban: ['map', 'painting'] },
  { file: 'sindu-kusuma-edupark.jpg', queries: ['Sindu Kusuma', 'Tugu Yogyakarta', 'Alun-alun Yogyakarta'], ban: ['map'] },
  { file: 'sonobudoyo.jpg', queries: ['Sonobudoyo', 'Museum Sonobudoyo'], ban: ['map', 'mask', 'keris'] },
  { file: 'kuliner-gudeg.jpg', queries: ['Gudeg Yogyakarta', 'Gudeg'], ban: ['sign', 'banner', 'menu'] },
  { file: 'kuliner-bakmi.jpg', queries: ['Bakmi Jawa', 'Bakmi goreng'], keep: true },
  { file: 'kuliner-kopi.jpg', queries: ['Kopi joss', 'Angkringan', 'Pisang goreng'], ban: ['sign', 'poster', 'logo'] },
  { file: 'hotel-jogja.jpg', queries: ['Phoenix Hotel Yogyakarta', 'Hotel Tentrem', 'Hyatt Regency Yogyakarta', 'Melia Purosani'], ban: ['dance', 'meeting', 'seminar', 'logo', 'party'] },
  { file: 'hotel-malioboro.jpg', queries: ['Inna Garuda hotel building', 'Grand Inna Malioboro building', 'Malioboro hotel room', 'Luxury hotel bedroom interior'], ban: ['dance', 'dancer', 'anugerah', 'ceremony', 'meeting', 'people', 'stage', 'portrait'] },
  { file: 'bandung-cover.jpg', queries: ['Gedung Sate Bandung'], keep: true },
  { file: 'bali-cover.jpg', queries: ['Ulun Danu Beratan', 'Pura Ulun Danu'], ban: ['map'] },
  { file: 'malang-cover.jpg', queries: ['Mount Bromo sunrise', 'Gunung Bromo'], ban: ['map'] },
];

async function searchCommons(query, banList = []) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: query,
    gsrnamespace: '6',
    gsrlimit: '20',
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '960',
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (res.status === 429) {
    await sleep(2500);
    return null;
  }
  if (!res.ok) return null;
  const data = await res.json();
  const pages = Object.values(data.query?.pages || {});
  const universalBan = ['logo', 'map', 'poster', 'ticket', 'tiket', 'stamp', 'flag', '.svg', 'icon', 'diagram', 'screenshot', 'chart', 'coat_of_arms', 'scan', 'document', 'book', 'newspaper', 'banner'];
  const allBans = [...universalBan, ...banList.map((b) => b.toLowerCase())];

  const good = pages
    .map((p) => {
      const info = p.imageinfo?.[0];
      if (!info) return null;
      const mime = info.mime || '';
      if (mime !== 'image/jpeg' && mime !== 'image/png') return null;
      const w = info.width || 0;
      const h = info.height || 0;
      const ratio = h > 0 ? w / h : 0;
      if (w < 640 || ratio < 1.15 || ratio > 2.1) return null;
      const titleLower = `${p.title || ''} ${(info.extmetadata?.ImageDescription?.value || '').slice(0, 120)}`.toLowerCase();
      if (allBans.some((bad) => titleLower.includes(bad))) return null;
      const isJpg = mime === 'image/jpeg';
      const idealRatio = ratio >= 1.28 && ratio <= 1.68;
      return {
        title: p.title,
        thumbUrl: info.thumburl || info.url,
        fullUrl: info.descriptionurl || info.url,
        license: info.extmetadata?.LicenseShortName?.value || 'Wikimedia Commons',
        artist: (info.extmetadata?.Artist?.value || 'Unknown').replace(/<[^>]+>/g, '').trim().slice(0, 100),
        score: (idealRatio ? 4 : 1) + (isJpg ? 3 : 0) + (w >= 1400 ? 2 : 0) + (w >= 960 ? 1 : 0),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
  return good[0] || null;
}

async function downloadFile(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 18000) throw new Error(`Too small (${buf.length})`);
  await fs.writeFile(dest, buf);
  return buf.length;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const existingProvPath = path.join(OUT_DIR, 'PROVENANCE.md');
  let prevProv = '';
  try {
    prevProv = await fs.readFile(existingProvPath, 'utf8');
  } catch {}
  const prevLines = new Map();
  for (const line of prevProv.split('\n')) {
    const m = line.match(/^- `([^`]+)`/);
    if (m) prevLines.set(m[1], line);
  }

  for (const t of TARGETS) {
    const dest = path.join(OUT_DIR, t.file);
    if (t.keep) {
      try {
        const st = await fs.stat(dest);
        if (st.size > 18000) {
          console.log(`KEEP: ${t.file}`);
          continue;
        }
      } catch {}
    }
    let downloaded = false;
    for (const q of t.queries) {
      await sleep(350);
      const pick = await searchCommons(q, t.ban || []);
      if (!pick) continue;
      try {
        const bytes = await downloadFile(pick.thumbUrl, dest);
        console.log(`OK: ${t.file} (${Math.round(bytes / 1024)} KB) <- ${pick.title}`);
        prevLines.set(
          t.file,
          `- \`${t.file}\` — ${pick.title} | Author: ${pick.artist} | License: ${pick.license} | Source: ${pick.fullUrl}`,
        );
        downloaded = true;
        break;
      } catch (err) {
        console.log(`RETRY(${t.file}): ${err.message}`);
      }
    }
    if (!downloaded) console.log(`MISS: ${t.file}`);
  }

  const lines = [
    '# Image Provenance',
    '',
    'All destination, dining, hotel, and city photographs are authentic open-license images stored locally from Wikimedia Commons.',
    '',
    ...Array.from(prevLines.values()).sort(),
    '',
  ];
  await fs.writeFile(existingProvPath, lines.join('\n'), 'utf8');
  console.log(`\nTotal entries in PROVENANCE.md: ${prevLines.size}`);
}

main();
