/**
 * Real-world approximate GPS coordinates (WGS84 lat/lng) for Yogyakarta places,
 * used strictly to estimate realistic road distance (km) and driving duration (minutes)
 * when measuring Point A -> Point B on the illustrated map.
 */

export interface GeoPoint {
  lat: number;
  lng: number;
  terrain: 'city' | 'arterial' | 'hills';
}

export const PLACE_GEO: Record<string, GeoPoint> = {
  // Anchor Station (Stasiun Yogyakarta Tugu)
  'anchor-station': { lat: -7.7892, lng: 110.3635, terrain: 'city' },

  // --- Pusat & Heritage ---
  'dest-tugu-jogja': { lat: -7.7829, lng: 110.3671, terrain: 'city' },
  'dest-malioboro': { lat: -7.7928, lng: 110.3658, terrain: 'city' },
  'dest-beringharjo': { lat: -7.7988, lng: 110.3658, terrain: 'city' },
  'dest-vredeburg': { lat: -7.8003, lng: 110.3662, terrain: 'city' },
  'dest-titik-nol': { lat: -7.8014, lng: 110.3648, terrain: 'city' },
  'dest-sonobudoyo': { lat: -7.8024, lng: 110.3639, terrain: 'city' },
  'dest-keraton': { lat: -7.8053, lng: 110.3642, terrain: 'city' },
  'dest-taman-sari': { lat: -7.8099, lng: 110.3592, terrain: 'city' },
  'dest-kampoeng-cyber': { lat: -7.8105, lng: 110.3578, terrain: 'city' },
  'dest-alkid': { lat: -7.8117, lng: 110.3632, terrain: 'city' },
  'dest-prawirotaman': { lat: -7.8186, lng: 110.3714, terrain: 'city' },
  'dest-kotagede': { lat: -7.8286, lng: 110.3982, terrain: 'city' },
  'dest-gembira-loka': { lat: -7.8062, lng: 110.3967, terrain: 'city' },
  'dest-ske': { lat: -7.7676, lng: 110.3539, terrain: 'city' },

  // --- Timur (Prambanan, Sleman Timur & Gunungkidul) ---
  'dest-prambanan': { lat: -7.7520, lng: 110.4915, terrain: 'arterial' },
  'dest-ramayana': { lat: -7.7519, lng: 110.4878, terrain: 'arterial' },
  'dest-sewu-plaosan': { lat: -7.7438, lng: 110.4929, terrain: 'arterial' },
  'dest-ratu-boko': { lat: -7.7705, lng: 110.4894, terrain: 'hills' },
  'dest-tebing-breksi': { lat: -7.7816, lng: 110.5046, terrain: 'hills' },
  'dest-candi-ijo': { lat: -7.7838, lng: 110.5119, terrain: 'hills' },
  'dest-obelix-hills': { lat: -7.7859, lng: 110.5094, terrain: 'hills' },
  'dest-suwatu-riyadi': { lat: -7.7646, lng: 110.4979, terrain: 'hills' },
  'dest-heha-sky': { lat: -7.8496, lng: 110.4783, terrain: 'hills' },
  'dest-bukit-bintang': { lat: -7.8461, lng: 110.4799, terrain: 'hills' },
  'dest-pinus-pengger': { lat: -7.8685, lng: 110.4567, terrain: 'hills' },
  'dest-gua-pindul': { lat: -7.9304, lng: 110.6484, terrain: 'arterial' },
  'dest-sri-gethuk': { lat: -7.9432, lng: 110.4892, terrain: 'hills' },
  'dest-indrayanti': { lat: -8.1506, lng: 110.6126, terrain: 'hills' },
  'dest-pantai-timang': { lat: -8.1763, lng: 110.6626, terrain: 'hills' },
  'dest-drini-sadranan': { lat: -8.1387, lng: 110.5775, terrain: 'hills' },
  'dest-baron-kukup': { lat: -8.1288, lng: 110.5487, terrain: 'hills' },
  'dest-heha-ocean': { lat: -8.1059, lng: 110.4498, terrain: 'hills' },

  // --- Selatan (Bantul, Mangunan & Pesisir) ---
  'dest-parangtritis': { lat: -8.0258, lng: 110.3296, terrain: 'arterial' },
  'dest-parangkusumo': { lat: -8.0226, lng: 110.3218, terrain: 'arterial' },
  'dest-gumuk-pasir': { lat: -8.0185, lng: 110.3193, terrain: 'arterial' },
  'dest-cemara-sewu': { lat: -8.0176, lng: 110.3114, terrain: 'arterial' },
  'dest-pantai-depok': { lat: -8.0143, lng: 110.2952, terrain: 'arterial' },
  'dest-obelix-sea': { lat: -8.0341, lng: 110.3432, terrain: 'hills' },
  'dest-hutan-pinus': { lat: -7.9265, lng: 110.4316, terrain: 'hills' },
  'dest-puncak-becici': { lat: -7.9046, lng: 110.4368, terrain: 'hills' },
  'dest-kebun-buah-mangunan': { lat: -7.9412, lng: 110.4247, terrain: 'hills' },
  'dest-seribu-batu': { lat: -7.9317, lng: 110.4294, terrain: 'hills' },
  'dest-jurang-tembelan': { lat: -7.9401, lng: 110.4291, terrain: 'hills' },
  'dest-kasongan': { lat: -7.8447, lng: 110.3366, terrain: 'arterial' },
  'dest-tembi': { lat: -7.8712, lng: 110.3547, terrain: 'arterial' },

  // --- Utara (Sleman Utara & Lereng Merapi) ---
  'dest-kaliurang': { lat: -7.5964, lng: 110.4292, terrain: 'hills' },
  'dest-merapi': { lat: -7.5835, lng: 110.4485, terrain: 'hills' },
  'dest-ullen-sentalu': { lat: -7.5978, lng: 110.4234, terrain: 'hills' },
  'dest-bhumi-merapi': { lat: -7.6119, lng: 110.4230, terrain: 'hills' },
  'dest-lost-world': { lat: -7.6041, lng: 110.4510, terrain: 'hills' },
  'dest-stonehenge': { lat: -7.6063, lng: 110.4472, terrain: 'hills' },
  'dest-heha-forest': { lat: -7.6152, lng: 110.4244, terrain: 'hills' },
  'dest-ledok-sambi': { lat: -7.6248, lng: 110.4362, terrain: 'hills' },
  'dest-obelix-village': { lat: -7.6746, lng: 110.3917, terrain: 'arterial' },
  'dest-candi-sambisari': { lat: -7.7625, lng: 110.4470, terrain: 'arterial' },
  'dest-gamplong': { lat: -7.8077, lng: 110.2371, terrain: 'arterial' },

  // --- Barat (Kulon Progo & Borobudur) ---
  'dest-borobudur': { lat: -7.6079, lng: 110.2038, terrain: 'arterial' },
  'dest-punthuk-setumbu': { lat: -7.6074, lng: 110.1795, terrain: 'hills' },
  'dest-bukit-rhema': { lat: -7.6054, lng: 110.1847, terrain: 'hills' },
  'dest-kebun-teh-nglinggo': { lat: -7.6498, lng: 110.1436, terrain: 'hills' },
  'dest-kalibiru': { lat: -7.8065, lng: 110.1286, terrain: 'hills' },
  'dest-waduk-sermo': { lat: -7.8239, lng: 110.1192, terrain: 'hills' },
  'dest-kedung-pedut': { lat: -7.7689, lng: 110.1211, terrain: 'hills' },
  'dest-kembang-soka': { lat: -7.7751, lng: 110.1219, terrain: 'hills' },
  'dest-sungai-mudal': { lat: -7.7634, lng: 110.1149, terrain: 'hills' },
  'dest-puncak-suroloyo': { lat: -7.6462, lng: 110.1835, terrain: 'hills' },
  'dest-pantai-glagah': { lat: -7.9136, lng: 110.0725, terrain: 'arterial' },
  'dest-geblek-menoreh': { lat: -7.7568, lng: 110.2041, terrain: 'hills' },

  // --- Hotels ---
  'hotel-neo-malioboro': { lat: -7.7897, lng: 110.3652, terrain: 'city' },
  'hotel-dafam-fortuna': { lat: -7.7931, lng: 110.3638, terrain: 'city' },
  'hotel-khas-malioboro': { lat: -7.7995, lng: 110.3630, terrain: 'city' },
  'hotel-el-malioboro': { lat: -7.7944, lng: 110.3651, terrain: 'city' },
  'hotel-royal-malioboro': { lat: -7.7905, lng: 110.3653, terrain: 'city' },
  'hotel-novotel-suites': { lat: -7.7938, lng: 110.3665, terrain: 'city' },
  'hotel-phoenix': { lat: -7.7825, lng: 110.3687, terrain: 'city' },
  'hotel-tentrem': { lat: -7.7736, lng: 110.3684, terrain: 'city' },
  'hotel-fave-malioboro': { lat: -7.7867, lng: 110.3711, terrain: 'city' },
  'hotel-ibis-styles-malioboro': { lat: -7.7939, lng: 110.3627, terrain: 'city' },
  'hotel-aveta-malioboro': { lat: -7.7924, lng: 110.3657, terrain: 'city' },
  'hotel-greenhost-prawirotaman': { lat: -7.8191, lng: 110.3724, terrain: 'city' },
  'hotel-grand-rohan': { lat: -7.7998, lng: 110.4086, terrain: 'city' },
  'hotel-swissbel-boutique': { lat: -7.7830, lng: 110.3766, terrain: 'city' },
  'hotel-harper-malioboro': { lat: -7.7861, lng: 110.3669, terrain: 'city' },
  'hotel-santika-premiere': { lat: -7.7830, lng: 110.3694, terrain: 'city' },
  'hotel-jambuluwuk-malioboro': { lat: -7.7981, lng: 110.3746, terrain: 'city' },
  'hotel-melia-purosani': { lat: -7.8005, lng: 110.3696, terrain: 'city' },
  'hotel-eastparc': { lat: -7.7829, lng: 110.4090, terrain: 'arterial' },
  'hotel-royal-ambarrukmo': { lat: -7.7822, lng: 110.4024, terrain: 'arterial' },
  'hotel-sheraton-mustika': { lat: -7.7842, lng: 110.4316, terrain: 'arterial' },
  'hotel-heha-ocean-glamping': { lat: -8.1066, lng: 110.4502, terrain: 'hills' },
  'hotel-dkaliurang': { lat: -7.6138, lng: 110.4150, terrain: 'hills' },
  'hotel-griya-persada': { lat: -7.6012, lng: 110.4227, terrain: 'hills' },
  'hotel-alana-jogja': { lat: -7.7351, lng: 110.3792, terrain: 'arterial' },
  'hotel-hyatt-regency': { lat: -7.7410, lng: 110.3746, terrain: 'arterial' },
  'hotel-marriott-jogja': { lat: -7.7595, lng: 110.3991, terrain: 'arterial' },
  'hotel-queen-south': { lat: -8.0279, lng: 110.3358, terrain: 'hills' },
  'hotel-grand-dafam-yia': { lat: -7.8931, lng: 110.0568, terrain: 'arterial' },
  'hotel-manohara-borobudur': { lat: -7.6087, lng: 110.2054, terrain: 'arterial' },
  'hotel-plataran-borobudur': { lat: -7.6143, lng: 110.1973, terrain: 'hills' },

  // --- Dining ---
  'dine-yu-djum': { lat: -7.8047, lng: 110.3668, terrain: 'city' },
  'dine-raminten': { lat: -7.7850, lng: 110.3712, terrain: 'city' },
  'dine-bakmi-mbah-gito': { lat: -7.8139, lng: 110.3917, terrain: 'city' },
  'dine-kopi-klothok': { lat: -7.6824, lng: 110.4227, terrain: 'arterial' },
  'dine-jejamuran': { lat: -7.7073, lng: 110.3646, terrain: 'arterial' },
  'dine-mbah-marto': { lat: -7.8548, lng: 110.3654, terrain: 'arterial' },
  'dine-sate-klathak': { lat: -7.8719, lng: 110.3918, terrain: 'arterial' },
  'dine-kopi-joss': { lat: -7.7889, lng: 110.3650, terrain: 'city' },
  'dine-abhayagiri': { lat: -7.7711, lng: 110.4932, terrain: 'hills' },
  'dine-tempo-gelato': { lat: -7.8189, lng: 110.3718, terrain: 'city' },
  'dine-soto-kadipiro': { lat: -7.7995, lng: 110.3435, terrain: 'city' },
  'dine-gudeg-mbah-lindhu': { lat: -7.7915, lng: 110.3652, terrain: 'city' },
  'dine-gudeg-pawon': { lat: -7.8148, lng: 110.3913, terrain: 'city' },
  'dine-bakmi-pak-pele': { lat: -7.8041, lng: 110.3654, terrain: 'city' },
  'dine-bale-raos': { lat: -7.8065, lng: 110.3626, terrain: 'city' },
  'dine-ayam-suharti': { lat: -7.7998, lng: 110.4055, terrain: 'city' },
  'dine-rama-shinta': { lat: -7.7524, lng: 110.4892, terrain: 'arterial' },
  'dine-kandang-ingkung': { lat: -7.7720, lng: 110.4362, terrain: 'arterial' },
  'dine-sego-abang-gk': { lat: -7.9598, lng: 110.5892, terrain: 'hills' },
  'dine-de-slili': { lat: -8.1489, lng: 110.6061, terrain: 'hills' },
  'dine-bakmi-mbah-mo': { lat: -7.8828, lng: 110.3401, terrain: 'arterial' },
  'dine-mie-lethek-mendes': { lat: -7.8958, lng: 110.3541, terrain: 'arterial' },
  'dine-seafood-depok': { lat: -8.0146, lng: 110.2948, terrain: 'arterial' },
  'dine-waroeng-pohon': { lat: -7.8489, lng: 110.3471, terrain: 'arterial' },
  'dine-sate-ratu': { lat: -7.7436, lng: 110.3886, terrain: 'arterial' },
  'dine-tengkleng-gajah': { lat: -7.7175, lng: 110.4048, terrain: 'arterial' },
  'dine-westlake-resto': { lat: -7.7495, lng: 110.3406, terrain: 'arterial' },
  'dine-kopi-merapi': { lat: -7.6001, lng: 110.4494, terrain: 'hills' },
  'dine-kopi-ampirono': { lat: -7.7466, lng: 110.2072, terrain: 'hills' },
  'dine-geblek-pari': { lat: -7.7478, lng: 110.2134, terrain: 'hills' },
  'dine-tumpeng-menoreh': { lat: -7.6512, lng: 110.1456, terrain: 'hills' },

  // --- Other Cities (Starter reference) ---
  'dest-bdg-gedungsate': { lat: -6.9025, lng: 107.6188, terrain: 'city' },
  'dest-bdg-farmhouse': { lat: -6.8329, lng: 107.6056, terrain: 'hills' },
  'dest-bdg-kawahputih': { lat: -7.1662, lng: 107.4021, terrain: 'hills' },
  'hotel-bdg-ibis': { lat: -6.9254, lng: 107.6365, terrain: 'city' },
  'dest-bali-ulundanu': { lat: -8.2752, lng: 115.1668, terrain: 'hills' },
  'dest-bali-gwk': { lat: -8.8104, lng: 115.1676, terrain: 'arterial' },
  'hotel-bali-nusa': { lat: -8.8005, lng: 115.2292, terrain: 'city' },
  'dest-mlg-bromo': { lat: -7.9425, lng: 112.9530, terrain: 'hills' },
  'hotel-mlg-batu': { lat: -7.8825, lng: 112.5269, terrain: 'hills' },

  // --- Remaining Non-Hotel Stays (Jogja, Bandung, Bali, Malang) ---
  'stay-yk-mangunan-cabin': { lat: -7.92561, lng: 110.4302, terrain: 'hills' },
  'stay-yk-nira-camper': { lat: -7.64012, lng: 110.43977, terrain: 'arterial' },
  'stay-yk-pallatina-glamping': { lat: -7.6021, lng: 110.444, terrain: 'hills' },
  'stay-yk-deloano-glamping': { lat: -7.65367, lng: 110.14786, terrain: 'hills' },
  'stay-yk-radika-paradise': { lat: -8.1502, lng: 110.6133, terrain: 'hills' },
  'stay-yk-kaliurang-cabin': { lat: -7.60041, lng: 110.42699, terrain: 'hills' },
  'stay-yk-sawah-joglo-villa': { lat: -7.72722, lng: 110.38568, terrain: 'arterial' },
  'stay-yk-villa-prawirotaman': { lat: -7.81923, lng: 110.37059, terrain: 'city' },
  'stay-yk-domah-tembi': { lat: -7.87221, lng: 110.35282, terrain: 'arterial' },
  'stay-yk-homestay-prawirotaman': { lat: -7.82105, lng: 110.37035, terrain: 'city' },
  'stay-yk-joglo-kotagede': { lat: -7.818, lng: 110.39694, terrain: 'city' },
  'stay-bdg-bobocabin-rancaupas': { lat: -7.13973, lng: 107.39088, terrain: 'hills' },
  'stay-bdg-bobocabin-cikole': { lat: -6.7841, lng: 107.6479, terrain: 'hills' },
  'stay-bdg-glamping-lakeside': { lat: -7.16344, lng: 107.35477, terrain: 'hills' },
  'stay-bdg-villa-lembang': { lat: -6.82144, lng: 107.62584, terrain: 'hills' },
  'stay-bali-bobocabin-ubud': { lat: -8.4495, lng: 115.2768, terrain: 'hills' },
  'stay-bali-kintamani-glamping': { lat: -8.25109, lng: 115.32942, terrain: 'hills' },
  'stay-bali-villa-ubud': { lat: -8.50823, lng: 115.2631, terrain: 'city' },
  'stay-mlg-bobocabin-coban': { lat: -7.8704, lng: 112.4868, terrain: 'hills' },
  'stay-mlg-lembah-indah-glamping': { lat: -8.00108, lng: 112.49351, terrain: 'hills' },
  'stay-mlg-villa-batu': { lat: -7.87, lng: 112.52833, terrain: 'hills' },

  // --- Bogor: Destinations (verified ArcGIS World Geocoder) ---
  'dest-bgr-kebun-raya': { lat: -6.60254, lng: 106.79874, terrain: 'city' },
  'dest-bgr-istana': { lat: -6.59789, lng: 106.79416, terrain: 'city' },
  'dest-bgr-museum-alam': { lat: -6.6036, lng: 106.7969, terrain: 'city' },
  'dest-bgr-the-jungle': { lat: -6.63453, lng: 106.79517, terrain: 'city' },
  'dest-bgr-devoyage': { lat: -6.63852, lng: 106.79514, terrain: 'city' },
  'dest-bgr-suryakencana': { lat: -6.62007, lng: 106.8145, terrain: 'city' },
  'dest-bgr-taman-safari': { lat: -6.7213, lng: 106.9533, terrain: 'hills' },
  'dest-bgr-cimory-dairyland': { lat: -6.68333, lng: 106.94933, terrain: 'hills' },
  'dest-bgr-nicoles': { lat: -6.65005, lng: 106.89688, terrain: 'hills' },
  'dest-bgr-gunung-mas': { lat: -6.7029, lng: 106.9716, terrain: 'hills' },
  'dest-bgr-matahari': { lat: -6.65241, lng: 106.90987, terrain: 'hills' },
  'dest-bgr-taman-bunga': { lat: -6.7277, lng: 107.0794, terrain: 'hills' },
  'dest-bgr-ranch': { lat: -6.65906, lng: 106.91407, terrain: 'hills' },
  'dest-bgr-jungleland': { lat: -6.5732, lng: 106.8938, terrain: 'arterial' },
  'dest-bgr-curug-bidadari': { lat: -6.6143, lng: 106.9086, terrain: 'hills' },
  'dest-bgr-taman-budaya': { lat: -6.58385, lng: 106.88264, terrain: 'arterial' },
  'dest-bgr-curug-nangka': { lat: -6.66791, lng: 106.72681, terrain: 'hills' },
  'dest-bgr-kuntum-farmfield': { lat: -6.6416, lng: 106.8397, terrain: 'arterial' },
  'dest-bgr-pura-jagatkarta': { lat: -6.6689, lng: 106.73546, terrain: 'hills' },

  // --- Bogor: Hotels & Non-Hotel Stays ---
  'hotel-bgr-royal-safari': { lat: -6.67332, lng: 106.928, terrain: 'hills' },
  'hotel-bgr-safari-lodge': { lat: -6.7144, lng: 106.9474, terrain: 'hills' },
  'hotel-bgr-pesona-alam': { lat: -6.7035, lng: 106.9515, terrain: 'hills' },
  'hotel-bgr-le-eminence': { lat: -6.70849, lng: 107.02296, terrain: 'hills' },
  'hotel-bgr-aston-bnr': { lat: -6.63495, lng: 106.79389, terrain: 'city' },
  'hotel-bgr-1o1-suryakencana': { lat: -6.60778, lng: 106.80233, terrain: 'city' },
  'hotel-bgr-ibis-styles-raya': { lat: -6.60483, lng: 106.83723, terrain: 'arterial' },
  'hotel-bgr-novotel-bogor': { lat: -6.60003, lng: 106.83645, terrain: 'arterial' },
  'hotel-bgr-alana-sentul': { lat: -6.56933, lng: 106.84825, terrain: 'arterial' },
  'hotel-bgr-aston-sentul': { lat: -6.58647, lng: 106.8822, terrain: 'arterial' },
  'stay-bgr-bobocabin-gunungmas': { lat: -6.7061, lng: 106.9691, terrain: 'hills' },
  'stay-bgr-bobocabin-tavia': { lat: -6.7089, lng: 106.85068, terrain: 'hills' },
  'stay-bgr-highland-park': { lat: -6.64323, lng: 106.77165, terrain: 'hills' },
  'stay-bgr-kopi-daong-glamping': { lat: -6.7248, lng: 106.8756, terrain: 'hills' },
  'stay-bgr-cisarua-glamping': { lat: -6.67366, lng: 106.93617, terrain: 'hills' },
  'stay-bgr-jsi-resort': { lat: -6.65955, lng: 106.86688, terrain: 'hills' },
  'stay-bgr-villa-puncak': { lat: -6.6516, lng: 106.914, terrain: 'hills' },
  'stay-bgr-villa-sentul': { lat: -6.60051, lng: 106.89442, terrain: 'hills' },
  'stay-bgr-desalak-resort': { lat: -6.65, lng: 106.7506, terrain: 'hills' },
  'stay-bgr-homestay-kencana': { lat: -6.58891, lng: 106.80178, terrain: 'city' },

  // --- Bogor: Dining ---
  'dine-bgr-soto-mie': { lat: -6.60861, lng: 106.80583, terrain: 'city' },
  'dine-bgr-asinan': { lat: -6.6174, lng: 106.8119, terrain: 'city' },
  'dine-bgr-laksa': { lat: -6.61151, lng: 106.80534, terrain: 'city' },
  'dine-bgr-doclang': { lat: -6.60855, lng: 106.80297, terrain: 'city' },
  'dine-bgr-macaroni': { lat: -6.6162, lng: 106.817, terrain: 'city' },
  'dine-bgr-apple-pie': { lat: -6.58891, lng: 106.80178, terrain: 'city' },
  'dine-bgr-sop-buntut': { lat: -6.58175, lng: 106.79693, terrain: 'city' },
  'dine-bgr-cimory-riverside': { lat: -6.65255, lng: 106.90855, terrain: 'hills' },
  'dine-bgr-bavarian': { lat: -6.6541, lng: 106.8754, terrain: 'hills' },
  'dine-bgr-sate-maranggi': { lat: -6.7218, lng: 107.03281, terrain: 'hills' },
  'dine-bgr-kopi-daong': { lat: -6.7248, lng: 106.8756, terrain: 'hills' },
  'dine-bgr-dsawah': { lat: -6.58343, lng: 106.88804, terrain: 'arterial' },
};

const ZONE_FALLBACK_GEO: Record<string, GeoPoint> = {
  pusat: { lat: -7.798, lng: 110.365, terrain: 'city' },
  timur: { lat: -7.78, lng: 110.50, terrain: 'hills' },
  selatan: { lat: -7.96, lng: 110.36, terrain: 'arterial' },
  utara: { lat: -7.62, lng: 110.42, terrain: 'hills' },
  barat: { lat: -7.74, lng: 110.18, terrain: 'hills' },
};

const KNOWN_CITY_ANCHORS: { match: RegExp; point: GeoPoint }[] = [
  { match: /yogyakarta|jogja/i, point: { lat: -7.7892, lng: 110.3635, terrain: 'city' } },
  { match: /bogor/i, point: { lat: -6.5957, lng: 106.7905, terrain: 'city' } },
  { match: /bandung/i, point: { lat: -6.9175, lng: 107.6191, terrain: 'city' } },
  { match: /jakarta/i, point: { lat: -6.1767, lng: 106.8307, terrain: 'city' } },
  { match: /depok/i, point: { lat: -6.4025, lng: 106.7942, terrain: 'city' } },
  { match: /tangerang/i, point: { lat: -6.1783, lng: 106.6319, terrain: 'city' } },
  { match: /bekasi/i, point: { lat: -6.2383, lng: 106.9756, terrain: 'city' } },
  { match: /malang|batu/i, point: { lat: -7.9773, lng: 112.6368, terrain: 'city' } },
  { match: /surabaya/i, point: { lat: -7.2575, lng: 112.7521, terrain: 'city' } },
  { match: /semarang/i, point: { lat: -6.9667, lng: 110.4167, terrain: 'city' } },
  { match: /solo|surakarta/i, point: { lat: -7.5666, lng: 110.8167, terrain: 'city' } },
  { match: /bali|denpasar/i, point: { lat: -8.6705, lng: 115.2126, terrain: 'city' } },
  { match: /cirebon/i, point: { lat: -6.732, lng: 108.5523, terrain: 'city' } },
  { match: /tasikmalaya/i, point: { lat: -7.3274, lng: 108.2207, terrain: 'city' } },
  { match: /garut/i, point: { lat: -7.2279, lng: 107.9087, terrain: 'hills' } },
];

export function resolveAnchorGeo(cityName: string, anchorLabel: string, isTrain: boolean): GeoPoint | null {
  const source = isTrain ? cityName : (anchorLabel.split('→')[0] || cityName);
  const found = KNOWN_CITY_ANCHORS.find((entry) => entry.match.test(source));
  return found ? found.point : null;
}

export function getGeoPoint(id: string, zone = 'pusat', allowJogjaFallback = true): GeoPoint | null {
  if (id in PLACE_GEO) return PLACE_GEO[id];
  if (allowJogjaFallback && zone in ZONE_FALLBACK_GEO) return ZONE_FALLBACK_GEO[zone];
  return null;
}

function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export interface RouteEstimate {
  distanceKm: number;
  carMinutes: number;
  bikeMinutes: number;
  roadTypeLabel: string;
  googleMapsUrl: string;
}

export function estimateRouteBetween(
  fromId: string,
  fromZone: string,
  toId: string,
  toZone: string,
  opts?: { allowJogjaFallback?: boolean; anchorOverride?: GeoPoint | null },
): RouteEstimate | null {
  const allowFallback = opts?.allowJogjaFallback ?? true;
  const hasOverride = Boolean(opts && 'anchorOverride' in opts);
  const a =
    fromId === 'anchor-station' && hasOverride
      ? opts!.anchorOverride ?? null
      : getGeoPoint(fromId, fromZone, allowFallback);
  const b =
    toId === 'anchor-station' && hasOverride
      ? opts!.anchorOverride ?? null
      : getGeoPoint(toId, toZone, allowFallback);
  if (!a || !b) return null;

  const straightKm = haversineKm(a, b);
  const hasHills = a.terrain === 'hills' || b.terrain === 'hills';
  const bothCity = a.terrain === 'city' && b.terrain === 'city' && straightKm < 6;

  // Winding road factor calibrated to Jogja roads (straight-line -> driving km)
  const winding = bothCity ? 1.24 : hasHills ? 1.42 : 1.3;
  const rawKm = Math.max(0.3, straightKm * winding);
  const distanceKm = Math.round(rawKm * 10) / 10;

  // Realistic average speeds in km/h (accounts for traffic lights, junctions, & slopes)
  const carKmh = bothCity ? 19 : hasHills ? 29 : 34;
  const bikeKmh = bothCity ? 24 : hasHills ? 34 : 40;

  const carMinutes = Math.max(3, Math.round((distanceKm / carKmh) * 60 + (bothCity ? 2 : 4)));
  const bikeMinutes = Math.max(2, Math.round((distanceKm / bikeKmh) * 60 + (bothCity ? 1 : 2)));

  const roadTypeLabel = bothCity
    ? 'Jalur dalam kota'
    : hasHills
      ? 'Jalur perbukitan / pesisir'
      : 'Jalan arteri utama';

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&travelmode=driving`;

  return {
    distanceKm,
    carMinutes,
    bikeMinutes,
    roadTypeLabel,
    googleMapsUrl,
  };
}

export function formatKm(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function formatTravelMin(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} jam` : `${h} jam ${m} mnt`;
}

/** Dynamically register user-added places so Ukur A->B and hover distances work immediately */
export function registerCustomPlaceGeo(id: string, lat: number, lng: number, terrain: GeoPoint['terrain'] = 'arterial') {
  PLACE_GEO[id] = { lat, lng, terrain };
}

/**
 * Parse pasted GPS coordinates or Google Maps URL into { lat, lng }.
 * Supports:
 *  - "-7.7956, 110.3695"
 *  - "-7.7956 110.3695"
 *  - Google Maps URLs containing "@lat,lng", "?q=lat,lng", or "!3dlat!4dlng"
 */
export function parseCoordsInput(raw: string): { lat: number; lng: number } | null {
  const s = (raw || '').trim();
  if (!s) return null;

  const isValid = (lat: number, lng: number) =>
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  // Google Maps !3d<lat>!4d<lng>
  const d3 = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (d3) {
    const lat = Number(d3[1]);
    const lng = Number(d3[2]);
    if (isValid(lat, lng)) return { lat, lng };
  }

  // Google Maps @<lat>,<lng>
  const at = s.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (at) {
    const lat = Number(at[1]);
    const lng = Number(at[2]);
    if (isValid(lat, lng)) return { lat, lng };
  }

  // Direct "lat, lng" or "lat lng" or ?q=lat,lng
  const pair = s.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/);
  if (pair) {
    const lat = Number(pair[1]);
    const lng = Number(pair[2]);
    if (isValid(lat, lng)) return { lat, lng };
  }

  return null;
}

/** Infer nearest Yogyakarta zone automatically from GPS coordinates */
export function inferJogjaZone(lat: number, lng: number): 'pusat' | 'timur' | 'selatan' | 'utara' | 'barat' {
  if (lat <= -7.86 && lng < 110.46) return 'selatan';
  if (lng <= 110.25) return 'barat';
  if (lng >= 110.44) return 'timur';
  if (lat >= -7.73) return 'utara';
  return 'pusat';
}

/**
 * Project real-world GPS (lat, lng) onto the illustrated parchment map coordinate space [8..92, 12..87]
 */
export function projectGeoToMap(
  lat: number,
  lng: number,
  scope: 'populer' | 'pusat' | 'timur' | 'selatan' | 'utara' | 'barat',
): [number, number] {
  const bounds: Record<typeof scope, { latMin: number; latMax: number; lngMin: number; lngMax: number }> = {
    populer: { latMin: -8.19, latMax: -7.56, lngMin: 110.06, lngMax: 110.67 },
    pusat: { latMin: -7.835, latMax: -7.765, lngMin: 110.34, lngMax: 110.415 },
    timur: { latMin: -8.18, latMax: -7.73, lngMin: 110.41, lngMax: 110.68 },
    selatan: { latMin: -8.06, latMax: -7.83, lngMin: 110.27, lngMax: 110.47 },
    utara: { latMin: -7.76, latMax: -7.56, lngMin: 110.33, lngMax: 110.48 },
    barat: { latMin: -7.93, latMax: -7.59, lngMin: 110.05, lngMax: 110.26 },
  };
  const b = bounds[scope];
  const nx = (lng - b.lngMin) / (b.lngMax - b.lngMin);
  const ny = 1 - (lat - b.latMin) / (b.latMax - b.latMin);
  const x = Math.max(8, Math.min(92, 8 + nx * 84));
  const y = Math.max(12, Math.min(86, 12 + ny * 74));
  return [x, y];
}

export interface GeoBounds {
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

export const BOGOR_MAP_BOUNDS: GeoBounds = {
  latMin: -6.742,
  latMax: -6.555,
  lngMin: 106.715,
  lngMax: 107.09,
};

/** Compute honest, slightly padded geographic bounds keeping North up & relative cluster spacing faithful */
export function computeGeoBounds(points: { lat: number; lng: number }[]): GeoBounds | null {
  if (!points.length) return null;
  let latMin = Math.min(...points.map((p) => p.lat));
  let latMax = Math.max(...points.map((p) => p.lat));
  let lngMin = Math.min(...points.map((p) => p.lng));
  let lngMax = Math.max(...points.map((p) => p.lng));

  // Enforce a sensible minimum span so two neighboring places inside one complex stay visibly side-by-side
  const minLatSpan = 0.032;
  const minLngSpan = 0.048;
  const latSpan = Math.max(latMax - latMin, minLatSpan);
  const lngSpan = Math.max(lngMax - lngMin, minLngSpan);
  const midLat = (latMin + latMax) / 2;
  const midLng = (lngMin + lngMax) / 2;

  const padLat = latSpan * 0.28;
  const padLng = lngSpan * 0.28;

  return {
    latMin: midLat - latSpan / 2 - padLat,
    latMax: midLat + latSpan / 2 + padLat,
    lngMin: midLng - lngSpan / 2 - padLng,
    lngMax: midLng + lngSpan / 2 + padLng,
  };
}

export function projectPointToBounds(lat: number, lng: number, b: GeoBounds): [number, number] {
  const nx = (lng - b.lngMin) / (b.lngMax - b.lngMin || 1);
  const ny = 1 - (lat - b.latMin) / (b.latMax - b.latMin || 1);
  return [
    Math.max(10, Math.min(90, 10 + nx * 80)),
    Math.max(14, Math.min(84, 14 + ny * 70)),
  ];
}

/** Place an out-of-area departure anchor (e.g., Rumah Bandung) on the true compass edge of the map */
export function projectAnchorOnEdge(origin: GeoPoint, b: GeoBounds): [number, number] {
  if (
    origin.lat >= b.latMin &&
    origin.lat <= b.latMax &&
    origin.lng >= b.lngMin &&
    origin.lng <= b.lngMax
  ) {
    return projectPointToBounds(origin.lat, origin.lng, b);
  }
  const midLat = (b.latMin + b.latMax) / 2;
  const midLng = (b.lngMin + b.lngMax) / 2;
  const dx = origin.lng - midLng;
  const dy = -(origin.lat - midLat); // south is +y on screen
  const mag = Math.hypot(dx, dy) || 1;
  // Project onto an inner rectangle [11..89, 18..82] along true compass bearing
  const ux = dx / mag;
  const uy = dy / mag;
  const tx = ux !== 0 ? (ux > 0 ? 37 / ux : -37 / ux) : Infinity;
  const ty = uy !== 0 ? (uy > 0 ? 31 / uy : -31 / uy) : Infinity;
  const t = Math.min(tx, ty);
  return [
    Math.max(11, Math.min(89, 50 + ux * t)),
    Math.max(18, Math.min(82, 50 + uy * t)),
  ];
}
