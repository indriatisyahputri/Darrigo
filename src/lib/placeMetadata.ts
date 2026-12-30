/**
 * Smart metadata auto-fill for searched/custom places (estimated ticket price, opening hours,
 * family-friendly facilities, tips, and matching local category photo).
 * Always clearly marked as "Estimasi otomatis" so users know they can edit any value anytime.
 */

export type PlaceKind = 'destination' | 'hotel' | 'dining';

export interface PlaceAutoMeta {
  estimatedPrice: number;
  openHours: string;
  facilities: string[];
  tips: string[];
  imageUrl: string;
  shortDesc: string;
  matchedKnown: boolean;
}

interface KnownPlaceRule {
  match: RegExp;
  kind: PlaceKind;
  estimatedPrice: number;
  openHours: string;
  facilities: string[];
  tips: string[];
  imageUrl: string;
  shortDesc: string;
}

const KNOWN_RULES: KnownPlaceRule[] = [
  {
    match: /sea\s*world/i,
    kind: 'destination',
    estimatedPrice: 95000,
    openHours: '09.00 – 16.30 WIB',
    facilities: ['Terowongan Akuarium Raksasa', 'Touch Pool Anak', 'Full AC', 'Toilet & Nursery', 'Mushola', 'Food Court'],
    tips: ['Belum termasuk tiket gerbang masuk Ancol (±Rp30.000/org + mobil Rp35.000).', 'Cek jadwal feeding show agar anak makin senang.'],
    imageUrl: '/assets/images/gembira-loka.jpg',
    shortDesc: 'Akuarium wisata keluarga terbesar di kawasan Ancol (estimasi HTM 2025–2026).',
  },
  {
    match: /jakarta\s*aquarium/i,
    kind: 'destination',
    estimatedPrice: 160000,
    openHours: '10.00 – 21.00 WIB',
    facilities: ['Full AC (dalam Neo Soho Mall)', 'Akuarium Indoor', 'Animal Encounter', 'Stroller Friendly', 'Toilet & Nursery', 'Food Court'],
    tips: ['Weekend & libur nasional biasanya ±Rp200.000–Rp225.000.', 'Nyaman untuk liburan anti-hujan dan anti-panas bersama balita.'],
    imageUrl: '/assets/images/gembira-loka.jpg',
    shortDesc: 'Akuarium indoor di dalam Neo Soho Mall, Jakarta Barat (estimasi 2025–2026).',
  },
  {
    match: /dufan|dunia\s*fantasi/i,
    kind: 'destination',
    estimatedPrice: 275000,
    openHours: '10.00 – 17.00 WIB',
    facilities: ['Wahana Anak & Keluarga', 'Dunia Kartun', 'Toilet & Mushola', 'Food Court', 'Parkir Luas Ancol'],
    tips: ['Belum termasuk tiket gerbang Ancol; sering ada promo bundling online.', 'Pakai sepatu nyaman & bawa topi/sunscreen.'],
    imageUrl: '/assets/images/bogor/waterpark.jpg',
    shortDesc: 'Theme park ikonik di Ancol dengan puluhan wahana keluarga.',
  },
  {
    match: /ragunan/i,
    kind: 'destination',
    estimatedPrice: 4000,
    openHours: '07.00 – 16.00 WIB (Senin Tutup)',
    facilities: ['Parkir Luas', 'Pusat Primata Schmutzer', 'Sewa Sepeda & Shuttle', 'Toilet & Mushola', 'Area Piknik Rindang'],
    tips: ['Tiket masuk sangat hemat memakai kartu JakCard (bisa dibeli di loket).', 'Tutup setiap hari Senin untuk libur satwa.'],
    imageUrl: '/assets/images/bogor/taman-safari.jpg',
    shortDesc: 'Kebun binatang rindang luas di Jakarta Selatan (estimasi tarif DKI).',
  },
  {
    match: /kidzania/i,
    kind: 'destination',
    estimatedPrice: 250000,
    openHours: '09.00 – 19.00 WIB',
    facilities: ['Full AC (Pacific Place)', 'Wahana Profesi Anak', 'Ruang Tunggu Orang Tua', 'Toilet & Nursery', 'Mushola'],
    tips: ['Harga tiket anak umumnya lebih tinggi dibanding pendamping dewasa (±Rp185.000).', 'Datang di sesi awal agar antrean wahana favorit lebih singkat.'],
    imageUrl: '/assets/images/sindu-kusuma-edupark.jpg',
    shortDesc: 'Edutainment kota profesi indoor ramah anak di Pacific Place, Jaksel.',
  },
  {
    match: /taman\s*mini|tmii/i,
    kind: 'destination',
    estimatedPrice: 25000,
    openHours: '06.00 – 20.00 WIB',
    facilities: ['Anjungan Nusantara', 'Shuttle Listrik Gratis', 'Kereta Gantung', 'Museum & Taman Burung', 'Parkir Luas', 'Toilet & Mushola'],
    tips: ['Tiket orang ±Rp25.000 (kendaraan mobil ±Rp35.000 terpisah).', 'Gunakan shuttle listrik internal untuk berkeliling tanpa lelah.'],
    imageUrl: '/assets/images/bogor/kebun-raya-bogor.jpg',
    shortDesc: 'Taman wisata budaya & museum Indonesia seluas 150 ha di Jakarta Timur.',
  },
  {
    match: /moja\s*museum/i,
    kind: 'destination',
    estimatedPrice: 125000,
    openHours: '11.00 – 19.30 WIB',
    facilities: ['Full AC (Area GBK)', 'Spot Foto Interaktif', 'Arena Roller Skate / Painting', 'Toilet', 'Parkir GBK'],
    tips: ['Tersedia sesi RoJA (roller skate) & MoPAINT; bawa kaus kaki sendiri bila perlu.'],
    imageUrl: '/assets/images/sonobudoyo.jpg',
    shortDesc: 'Museum seni interaktif & arena roller skate estetik di Jakarta.',
  },
  {
    match: /playtopia/i,
    kind: 'destination',
    estimatedPrice: 120000,
    openHours: '10.00 – 21.00 WIB',
    facilities: ['Indoor Playground AC', 'Perosotan & Trampolin', 'Loker & Area Duduk', 'Toilet Mall', 'Mushola Mall'],
    tips: ['Umumnya tiket sudah mencakup 1 anak + 1 pendamping; wajib memakai kaus kaki anti-selip.'],
    imageUrl: '/assets/images/sindu-kusuma-edupark.jpg',
    shortDesc: 'Taman bermain indoor modern ramah anak & balita di dalam mall.',
  },
  {
    match: /m\s*bloc|taman\s*literasi/i,
    kind: 'destination',
    estimatedPrice: 0,
    openHours: '10.00 – 22.00 WIB',
    facilities: ['Dekat MRT Blok M', 'Deretan Kafe & Resto', 'Taman / Plaza Terbuka', 'Toilet & Mushola'],
    tips: ['Gratis masuk kawasan — biaya hanya untuk makan, kopi, atau belanja.'],
    imageUrl: '/assets/images/malioboro.jpg',
    shortDesc: 'Ruang kreatif & taman kota estetik ramah keluarga di Blok M, Jaksel.',
  },
  {
    match: /pondok\s*indah\s*mall|gandaria\s*city|kota\s*kasablanka|grand\s*indonesia|central\s*park|senayan\s*city|plaza\s*blok\s*m|pacific\s*place/i,
    kind: 'destination',
    estimatedPrice: 0,
    openHours: '10.00 – 22.00 WIB',
    facilities: ['Full AC & Parkir Indoor', 'Toilet & Nursery Room', 'Mushola', 'Food Court & Resto Keluarga', 'Stroller Friendly'],
    tips: ['Gratis masuk kawasan mall; biaya hanya parkir & belanja/kuliner.'],
    imageUrl: '/assets/images/malioboro.jpg',
    shortDesc: 'Pusat perbelanjaan & kuliner ramah keluarga (gratis masuk).',
  },
  {
    match: /monas|monumen\s*nasional/i,
    kind: 'destination',
    estimatedPrice: 15000,
    openHours: '08.00 – 16.00 WIB (Senin Tutup)',
    facilities: ['Taman Luas & Kereta Wisata', 'Museum Diorama', 'Parkir IRTI', 'Toilet & Mushola'],
    tips: ['Area taman luar gratis; naik ke puncak cawan ±Rp15.000 dewasa / Rp8.000 anak.'],
    imageUrl: '/assets/images/places/tugu-yogyakarta.jpg',
    shortDesc: 'Ikon bersejarah Jakarta lengkap dengan museum sejarah & taman kota.',
  },
  {
    match: /trans\s*studio/i,
    kind: 'destination',
    estimatedPrice: 200000,
    openHours: '10.00 – 17.00 WIB',
    facilities: ['Full Indoor AC', 'Wahana Keluarga', 'Pertunjukan Live', 'Toilet & Nursery', 'Mushola', 'Food Court'],
    tips: ['Tarif weekend biasanya ±Rp275.000–Rp300.000; cek promo tiket online.'],
    imageUrl: '/assets/images/bogor/waterpark.jpg',
    shortDesc: 'Taman hiburan indoor ber-AC penuh untuk keluarga.',
  },
  {
    match: /jatim\s*park/i,
    kind: 'destination',
    estimatedPrice: 130000,
    openHours: '08.30 – 16.30 WIB',
    facilities: ['Wahana Edukasi & Bermain', 'Parkir Luas', 'Food Court', 'Mushola', 'Toilet & Nursery'],
    tips: ['Cek apakah ada paket terusan Museum Satwa / Eco Green Park.'],
    imageUrl: '/assets/images/sindu-kusuma-edupark.jpg',
    shortDesc: 'Taman wisata edukasi & wahana keluarga favorit di Kota Batu.',
  },
  {
    match: /museum\s*angkut/i,
    kind: 'destination',
    estimatedPrice: 100000,
    openHours: '12.00 – 20.00 WIB',
    facilities: ['Galeri Mobil & Zona Tematik', 'Spot Foto Keluarga', 'Food Court Pasar Apung', 'Toilet & Mushola', 'Parkir Luas'],
    tips: ['Datang sore hari agar suasana lampu malam zona Eropa & Broadway makin cantik.'],
    imageUrl: '/assets/images/sonobudoyo.jpg',
    shortDesc: 'Museum transportasi tematik unik di Kota Batu, Jawa Timur.',
  },
  {
    match: /kopi\s*daong/i,
    kind: 'dining',
    estimatedPrice: 60000,
    openHours: '09.00 – 21.00 WIB',
    facilities: ['Area Hutan Pinus Sejuk', 'Spot Foto Keluarga', 'Area Duduk Outdoor Luas', 'Mushola & Toilet', 'Parkir'],
    tips: ['Bawa jaket tipis karena udara Pancawati cukup dingin saat sore.'],
    imageUrl: '/assets/images/kuliner-kopi.jpg',
    shortDesc: 'Kafe & resto di tengah hutan pinus sejuk Pancawati, Bogor.',
  },
  {
    match: /botanica\s*sanctuary/i,
    kind: 'hotel',
    estimatedPrice: 1850000,
    openHours: 'Check-in 14.00 · Check-out 12.00 WIB',
    facilities: ['Balkon View Pegunungan', 'Kolam Renang & Jacuzzi Hangat', 'Ramah Keluarga & Aktivitas Anak', 'Spa & Gym', 'Restoran & Kafe', 'Parkir'],
    tips: ['Weekday ±Rp1,4–2,2 jt / mlm; weekend/libur ±Rp2,5–4 jt+.', 'Pastikan paket kamar termasuk sarapan (sarapan terpisah ±Rp275–325 rb/dewasa).'],
    imageUrl: '/assets/images/places/hotel-pool-resort.jpg',
    shortDesc: 'Hotel & resort bintang 5 berlatar pegunungan Cisarua dekat Taman Safari.',
  },
  {
    match: /bobocabin/i,
    kind: 'hotel',
    estimatedPrice: 720000,
    openHours: 'Check-in 14.00 · Check-out 12.00 WIB',
    facilities: ['Smart Cabin & Smart Window', 'Kamar Mandi Dalam', 'AC/Pemanas', 'Area Api Unggun / BBQ', 'Parkir'],
    tips: ['Harga sangat bervariasi antara weekday dan weekend — sesuaikan dengan aplikasi Bobobox.'],
    imageUrl: '/assets/images/places/lodging-cabin.jpg',
    shortDesc: 'Smart cabin modern di tengah alam (estimasi tarif per malam).',
  },
];

export function inferPlaceAutoMeta(name: string, kind: PlaceKind, categoryHint = ''): PlaceAutoMeta {
  const hay = `${name} ${categoryHint}`.toLowerCase();

  for (const rule of KNOWN_RULES) {
    if (rule.match.test(name) || rule.match.test(hay)) {
      return {
        estimatedPrice: rule.estimatedPrice,
        openHours: rule.openHours,
        facilities: rule.facilities,
        tips: rule.tips,
        imageUrl: rule.imageUrl,
        shortDesc: rule.shortDesc,
        matchedKnown: true,
      };
    }
  }

  // Category-aware defaults (honest estimates — always editable by user!)
  if (kind === 'hotel') {
    if (/(glamping|camp|yurt|bubble|cabin|kabin)/.test(hay)) {
      return {
        estimatedPrice: 680000,
        openHours: 'Check-in 14.00 · Check-out 12.00 WIB',
        facilities: ['Tenda / Kabin Nyaman', 'Area Api Unggun / Outdoor', 'Parkir', 'Toilet / Kamar Mandi'],
        tips: ['Cek tarif terbaru & fasilitas sarapan langsung di tautan Google Maps / OTA.'],
        imageUrl: '/assets/images/places/lodging-camping.jpg',
        shortDesc: 'Estimasi penginapan alam / glamping (bisa diubah sesuai harga asli).',
        matchedKnown: false,
      };
    }
    if (/(villa|cottage|bungalow|resort)/.test(hay)) {
      return {
        estimatedPrice: 1200000,
        openHours: 'Check-in 14.00 · Check-out 12.00 WIB',
        facilities: ['Villa / Kamar Keluarga', 'Area Taman / Kolam (cek di Maps)', 'Parkir Mobil', 'WiFi'],
        tips: ['Sesuaikan harga per malam dengan jumlah kamar atau sewa 1 villa utuh.'],
        imageUrl: '/assets/images/places/hotel-pool-resort.jpg',
        shortDesc: 'Estimasi villa / resort keluarga (bisa diubah sesuai harga asli).',
        matchedKnown: false,
      };
    }
    if (/(homestay|guesthouse|guest house|joglo)/.test(hay)) {
      return {
        estimatedPrice: 380000,
        openHours: 'Check-in 14.00 · Check-out 12.00 WIB',
        facilities: ['Kamar Keluarga Hemat', 'AC & WiFi', 'Area Parkir', 'Dekat Kuliner Lokal'],
        tips: ['Pastikan kebijakan sarapan & kapasitas kasur di Google Maps / aplikasi pemesanan.'],
        imageUrl: '/assets/images/places/hotel-room-modern.jpg',
        shortDesc: 'Estimasi homestay / guesthouse ramah keluarga.',
        matchedKnown: false,
      };
    }
    return {
      estimatedPrice: 650000,
      openHours: 'Check-in 14.00 · Check-out 12.00 WIB',
      facilities: ['Kamar AC & WiFi', 'Kamar Mandi Dalam', 'Parkir Tamu', 'Resepsionis 24 Jam'],
      tips: ['Sesuaikan tarif per malam & cek ketersediaan sarapan di Google Maps.'],
      imageUrl: '/assets/images/places/hotel-room-modern.jpg',
      shortDesc: 'Estimasi hotel / penginapan keluarga (dapat diedit bebas).',
      matchedKnown: false,
    };
  }

  if (kind === 'dining') {
    if (/(kopi|coffee|cafe|kafe|bakery|gelato|ice cream|dessert)/.test(hay)) {
      return {
        estimatedPrice: 50000,
        openHours: '09.00 – 21.00 WIB',
        facilities: ['Area Duduk Nyaman', 'Menu Kopi & Camilan', 'Toilet', 'Parkir'],
        tips: ['Cek menu favorit & jam ramai di Google Maps sebelum datang.'],
        imageUrl: '/assets/images/kuliner-kopi.jpg',
        shortDesc: 'Estimasi kafe / kedai kopi (per orang, dapat diedit).',
        matchedKnown: false,
      };
    }
    return {
      estimatedPrice: 45000,
      openHours: '09.00 – 21.00 WIB',
      facilities: ['Area Makan Keluarga', 'Toilet', 'Parkir', 'Pilihan Menu Ramah Anak'],
      tips: ['Tarif rata-rata per orang (bisa disesuaikan di menu budget).'],
      imageUrl: '/assets/images/places/soto-ayam.jpg',
      shortDesc: 'Estimasi kuliner / tempat makan keluarga (per orang, dapat diedit).',
      matchedKnown: false,
    };
  }

  // Destination defaults by subcategory
  if (/(zoo|safari|aquarium|farm|satwa|hewan)/.test(hay)) {
    return {
      estimatedPrice: 65000,
      openHours: '08.00 – 17.00 WIB',
      facilities: ['Area Parkir Luas', 'Toilet & Mushola', 'Kantin / Food Court', 'Ramah Anak & Keluarga'],
      tips: ['Cek tarif weekend/weekday & promo online di Google Maps.'],
      imageUrl: '/assets/images/bogor/taman-safari.jpg',
      shortDesc: 'Estimasi wisata satwa / edukasi keluarga (bisa diedit).',
      matchedKnown: false,
    };
  }
  if (/(waterpark|water park|kolam|play|theme|wahana|kid)/.test(hay)) {
    return {
      estimatedPrice: 85000,
      openHours: '09.00 – 17.00 WIB',
      facilities: ['Wahana Anak & Keluarga', 'Toilet & Ruang Ganti', 'Mushola', 'Food Court', 'Parkir'],
      tips: ['Bawa baju ganti / kaus kaki bila wahana indoor; cek promo tiket online.'],
      imageUrl: '/assets/images/bogor/waterpark.jpg',
      shortDesc: 'Estimasi wahana bermain / waterpark keluarga (bisa diedit).',
      matchedKnown: false,
    };
  }
  if (/(pantai|beach)/.test(hay)) {
    return {
      estimatedPrice: 15000,
      openHours: '07.00 – 18.00 WIB',
      facilities: ['Parkir', 'Toilet & Kamar Bilas', 'Warung Makan / Gazebo', 'Mushola'],
      tips: ['Utamakan keselamatan anak dari ombak & bawa pakaian ganti.'],
      imageUrl: '/assets/images/places/pantai-drini.jpg',
      shortDesc: 'Estimasi retribusi wisata pantai (bisa diedit).',
      matchedKnown: false,
    };
  }
  if (/(curug|waterfall|air terjun)/.test(hay)) {
    return {
      estimatedPrice: 20000,
      openHours: '07.00 – 17.00 WIB',
      facilities: ['Parkir', 'Toilet', 'Warung / Gazebo', 'Area Alam Sejuk'],
      tips: ['Pakai sandal/sepatu anti-licin & bawa baju ganti.'],
      imageUrl: '/assets/images/places/air-terjun.jpg',
      shortDesc: 'Estimasi tiket wisata air terjun (bisa diedit).',
      matchedKnown: false,
    };
  }
  if (/(museum|galeri|gallery|sejarah|edukasi|monumen)/.test(hay)) {
    return {
      estimatedPrice: 20000,
      openHours: '08.30 – 16.00 WIB',
      facilities: ['Ruang Pameran Edukasi', 'Toilet', 'Mushola', 'Area Parkir'],
      tips: ['Beberapa museum tutup setiap Senin — pastikan jadwal buka di Google Maps.'],
      imageUrl: '/assets/images/sonobudoyo.jpg',
      shortDesc: 'Estimasi tiket museum / wisata edukasi (bisa diedit).',
      matchedKnown: false,
    };
  }
  if (/(mall|plaza|square|market|pasar|belanja|shopping)/.test(hay)) {
    return {
      estimatedPrice: 0,
      openHours: '10.00 – 22.00 WIB',
      facilities: ['Full AC & Parkir Indoor', 'Toilet & Nursery', 'Mushola', 'Food Court & Resto', 'Stroller Friendly'],
      tips: ['Gratis masuk kawasan — biaya hanya parkir dan belanja/kuliner pribadi.'],
      imageUrl: '/assets/images/malioboro.jpg',
      shortDesc: 'Pusat belanja / kuliner keluarga (gratis masuk).',
      matchedKnown: false,
    };
  }
  if (/(taman|park|hutan|kebun|alam|bukit|gunung)/.test(hay)) {
    return {
      estimatedPrice: 15000,
      openHours: '07.00 – 17.30 WIB',
      facilities: ['Area Hijau & Udara Segar', 'Toilet', 'Mushola', 'Parkir', 'Warung Lokal'],
      tips: ['Datang pagi atau sore hari untuk cuaca paling sejuk dan nyaman.'],
      imageUrl: '/assets/images/bogor/kebun-raya-bogor.jpg',
      shortDesc: 'Estimasi tiket wisata taman / alam terbuka (bisa diedit).',
      matchedKnown: false,
    };
  }

  return {
    estimatedPrice: 25000,
    openHours: '08.00 – 17.00 WIB',
    facilities: ['Area Parkir', 'Toilet Umum', 'Mushola', 'Akses Ramah Keluarga'],
    tips: ['Cek foto, ulasan, dan harga tiket terbaru di tautan Google Maps.'],
    imageUrl: '/assets/images/places/perbukitan-menoreh.jpg',
    shortDesc: 'Estimasi wisata keluarga (tarif & jam buka bisa diedit kapan saja).',
    matchedKnown: false,
  };
}
