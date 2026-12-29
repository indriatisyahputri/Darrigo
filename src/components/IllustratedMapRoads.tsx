/**
 * Detailed illustrated parchment road networks for Yogyakarta across all 6 map scopes
 * (Area Kota, Populer/Seluruh Jogja, Timur, Selatan, Utara, Barat), plus subtle water & rail lines.
 */

interface IllustratedMapRoadsProps {
  isJogja: boolean;
  mapScope: 'populer' | 'pusat' | 'timur' | 'selatan' | 'utara' | 'barat';
}

function Road({
  d,
  width = 16,
  outline = '#c4c0b0',
  fill = '#fffdf7',
}: {
  d: string;
  width?: number;
  outline?: string;
  fill?: string;
}) {
  return (
    <g>
      <path d={d} stroke={outline} strokeWidth={width + 4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={fill} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function RoadLabel({
  x,
  y,
  rotate = 0,
  children,
  color = '#3c4e46',
  size = 10.5,
}: {
  x: number;
  y: number;
  rotate?: number;
  children: string;
  color?: string;
  size?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontSize={size}
      fontWeight="700"
      textAnchor="middle"
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      style={{ paintOrder: 'stroke', stroke: '#f5f2e8', strokeWidth: 3, strokeLinejoin: 'round' }}
    >
      {children}
    </text>
  );
}

export function IllustratedMapRoads({ isJogja, mapScope }: IllustratedMapRoadsProps) {
  return (
    <svg
      viewBox="0 0 1000 620"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="1000" height="620" fill="#f5f2e8" />

      {/* ------- AREA KOTA (PUSAT & HERITAGE) — Specific Named Streets ------- */}
      {isJogja && mapScope === 'pusat' && (
        <g>
          {/* Soft city block parcels */}
          <polygon points="155,75 405,100 385,240 130,210" fill="#edeae1" />
          <polygon points="425,105 705,135 680,275 400,245" fill="#e7eed4" />
          <polygon points="725,138 960,165 935,320 700,285" fill="#dce6c6" />
          <polygon points="115,240 375,272 348,405 90,368" fill="#ece9df" />
          <polygon points="398,278 670,310 645,452 372,418" fill="#dfe8cb" />
          <polygon points="695,315 960,350 935,530 665,492" fill="#ebe8df" />
          <polygon points="88,395 340,432 316,590 68,548" fill="#f3e8d4" />
          <polygon points="365,440 638,478 618,605 340,590" fill="#e5edd1" />

          {/* Alun-Alun Utara & Alun-Alun Kidul green squares */}
          <rect x="445" y="318" width="90" height="46" rx="8" fill="#cfe0b6" stroke="#a6bb8a" strokeWidth="1.5" />
          <text x="490" y="345" textAnchor="middle" fill="#466039" fontSize="9.5" fontWeight="800">
            Alun-Alun Utara
          </text>
          <rect x="422" y="476" width="84" height="42" rx="8" fill="#cfe0b6" stroke="#a6bb8a" strokeWidth="1.5" />
          <text x="464" y="501" textAnchor="middle" fill="#466039" fontSize="9.5" fontWeight="800">
            Alun-Alun Kidul
          </text>

          {/* Kali Code soft blue river winding north-south */}
          <path
            d="M 555 -10 Q 535 120 580 230 T 625 460 T 650 640"
            stroke="#b5d1dc"
            strokeWidth="16"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 555 -10 Q 535 120 580 230 T 625 460 T 650 640"
            stroke="#d9edf4"
            strokeWidth="10"
            fill="none"
            strokeLinecap="round"
          />
          <RoadLabel x={604} y={190} rotate={76} color="#456c7a" size={9.5}>
            Kali Code
          </RoadLabel>

          {/* Secondary heritage alleys */}
          <Road d="M 155 478 L 930 585" width={9} outline="#d4d0c2" />
          <Road d="M 280 20 L 235 615" width={10} outline="#d4d0c2" />
          <Road d="M 615 40 L 560 615" width={11} outline="#d4d0c2" />
          <Road d="M 855 85 L 795 615" width={11} outline="#d4d0c2" />
          <Road d="M 245 450 L 380 472 L 420 545" width={8} outline="#d4d0c2" />

          {/* Main Jogja arterial streets */}
          <Road d="M 185 15 L 118 615" width={18} />
          <Road d="M 412 18 L 350 615" width={17} />
          <Road d="M 718 35 L 650 615" width={18} />
          <Road d="M 35 105 L 975 215" width={19} />
          <Road d="M 28 242 L 970 368" width={20} />
          <Road d="M 20 388 L 965 522" width={18} />
          <Road d="M 155 118 L 285 132 L 265 270" width={15} />

          {/* Roundabout Titik Nol Km */}
          <circle cx="385" cy="292" r="24" fill="#c4c0b0" />
          <circle cx="385" cy="292" r="19" fill="#fffdf7" />
          <circle cx="385" cy="292" r="7" fill="#d9e4c5" stroke="#a6bb8a" strokeWidth="1.5" />
          <RoadLabel x={385} y={328} color="#1f4739" size={9.5}>
            Titik Nol Km
          </RoadLabel>

          {/* Railway track: Stasiun Tugu -> East to Lempuyangan */}
          <g>
            <path d="M 92 25 L 78 190 L 65 405 L 55 615" stroke="#5a6660" strokeWidth="7" fill="none" strokeDasharray="3 10" />
            <path d="M 92 25 L 78 190 L 65 405 L 55 615" stroke="#5a6660" strokeWidth="1.8" fill="none" />
            <path d="M 86 225 Q 400 228 975 232" stroke="#7d6857" strokeWidth="6" fill="none" strokeDasharray="3 11" />
            <path d="M 86 225 Q 400 228 975 232" stroke="#7d6857" strokeWidth="1.6" fill="none" />
          </g>

          {/* Specific Jogja Street Names */}
          <RoadLabel x={165} y={138} rotate={-84}>Jl. Margo Utomo</RoadLabel>
          <RoadLabel x={252} y={168} rotate={7}>Jl. Malioboro</RoadLabel>
          <RoadLabel x={535} y={166} rotate={6.5}>Jl. Jend. Sudirman</RoadLabel>
          <RoadLabel x={825} y={199} rotate={6.5}>Jl. Laksda Adisucipto</RoadLabel>
          <RoadLabel x={208} y={266} rotate={7.5}>Jl. K.H. Ahmad Dahlan</RoadLabel>
          <RoadLabel x={520} y={308} rotate={7.5}>Jl. Panembahan Senopati</RoadLabel>
          <RoadLabel x={820} y={348} rotate={7.5}>Jl. Kusumanegara</RoadLabel>
          <RoadLabel x={378} y={420} rotate={-84}>Jl. Brigjen Katamso</RoadLabel>
          <RoadLabel x={682} y={415} rotate={-84}>Jl. Tamansiswa</RoadLabel>
          <RoadLabel x={525} y={554} rotate={7.5}>Jl. Prawirotaman</RoadLabel>
          <RoadLabel x={198} y={532} rotate={7.5}>Jl. Bantul / Wates</RoadLabel>
          <RoadLabel x={805} y={230} color="#5a6660" size={8.8}>Rel KA → Lempuyangan</RoadLabel>
        </g>
      )}

      {/* ------- POPULER / SELURUH JOGJA — Complete Regional Arterial Map ------- */}
      {isJogja && mapScope === 'populer' && (
        <g>
          {/* Regional Zone Shading */}
          <ellipse cx="520" cy="108" rx="240" ry="88" fill="#e2ebd0" stroke="#c3cfa9" strokeWidth="2" strokeDasharray="8 6" />
          <ellipse cx="145" cy="165" rx="120" ry="96" fill="#efe2cc" stroke="#d0be9e" strokeWidth="2" strokeDasharray="8 6" />
          <ellipse cx="450" cy="285" rx="195" ry="135" fill="#eceae0" stroke="#c4c0b0" strokeWidth="2" />
          <ellipse cx="795" cy="255" rx="160" ry="128" fill="#f1e7db" stroke="#d6b38f" strokeWidth="2" strokeDasharray="8 6" />
          <ellipse cx="640" cy="432" rx="165" ry="58" fill="#e3ebd2" stroke="#c1cea7" strokeWidth="2" strokeDasharray="8 6" />

          {/* Gunung Merapi soft peak contour */}
          <g opacity="0.72">
            <path d="M 498 84 L 522 44 L 548 84 Z" fill="#cfd6c2" stroke="#9aa689" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M 515 56 L 522 44 L 529 56 L 524 53 L 520 56 Z" fill="#f8f4ec" />
            <text x="522" y="96" textAnchor="middle" fill="#4c6440" fontSize="9.5" fontWeight="800">Gn. Merapi</text>
          </g>

          {/* Major Rivers: Kali Progo (west) & Kali Opak (east) */}
          <path d="M 275 40 Q 250 180 265 320 T 175 505" stroke="#bcd5de" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M 675 95 Q 685 215 635 340 T 520 505" stroke="#c6dce3" strokeWidth="7" fill="none" strokeLinecap="round" />
          <RoadLabel x={256} y={248} rotate={85} color="#476e7c" size={9}>Kali Progo</RoadLabel>

          {/* Samudra Hindia shoreline */}
          <path
            d="M 0 512 Q 240 480 500 505 T 1000 495 L 1000 620 L 0 620 Z"
            fill="#c9dfe6"
            stroke="#90b3be"
            strokeWidth="3"
          />
          <path
            d="M 80 545 Q 160 535 240 545 M 400 560 Q 500 548 600 560 M 720 550 Q 810 538 900 550"
            stroke="#eaf5f8"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />

          {/* Secondary connector roads */}
          <Road d="M 145 135 Q 250 115 395 150" width={9} outline="#d4d0c2" />
          <Road d="M 595 95 Q 690 135 765 190" width={9} outline="#d4d0c2" />
          <Road d="M 520 355 Q 585 405 660 425" width={10} outline="#d4d0c2" />
          <Road d="M 760 280 Q 755 375 845 485" width={10} outline="#d4d0c2" />
          <Road d="M 110 250 Q 150 380 220 495" width={9} outline="#d4d0c2" />

          {/* Ring Road Jogja */}
          <ellipse cx="412" cy="278" rx="95" ry="62" fill="none" stroke="#c4c0b0" strokeWidth="14" />
          <ellipse cx="412" cy="278" rx="95" ry="62" fill="none" stroke="#fffdf7" strokeWidth="10" />

          {/* Major Named Arterial Corridors */}
          <Road d="M 115 110 Q 250 185 375 262" width={13} /> {/* Jl. Magelang */}
          <Road d="M 480 90 Q 450 165 425 225" width={12} /> {/* Jl. Kaliurang */}
          <Road d="M 380 265 Q 580 228 770 175 L 945 150" width={14} /> {/* Jl. Jogja - Solo */}
          <Road d="M 40 278 Q 200 285 322 278" width={12} /> {/* Jl. Wates */}
          <Road d="M 498 292 Q 675 345 940 388" width={13} /> {/* Jl. Wonosari */}
          <Road d="M 382 335 Q 320 425 225 505" width={13} /> {/* Jl. Parangtritis */}
          <Road d="M 455 335 Q 515 415 650 432" width={11} /> {/* Jl. Imogiri */}
          <Road d="M 80 500 Q 380 488 640 502 T 965 492" width={11} /> {/* JJLS Selatan */}

          {/* Railway Line YK -> LPN -> Prambanan -> Klaten */}
          <path d="M 15 282 Q 210 275 385 265 Q 585 232 955 156" stroke="#5a6660" strokeWidth="5.5" fill="none" strokeDasharray="3 10" />
          <path d="M 15 282 Q 210 275 385 265 Q 585 232 955 156" stroke="#5a6660" strokeWidth="1.5" fill="none" />

          {/* Road & Zone Labels */}
          <RoadLabel x={520} y={24} color="#4c6440" size={11.5}>ZONA UTARA · MERAPI &amp; KALIURANG</RoadLabel>
          <RoadLabel x={145} y={56} color="#6b4d2e" size={11}>BARAT · BOROBUDUR</RoadLabel>
          <RoadLabel x={455} y={162} color="#1f4739" size={10.5}>PUSAT &amp; HERITAGE</RoadLabel>
          <RoadLabel x={795} y={116} color="#9a4f1c" size={11}>TIMUR · PRAMBANAN</RoadLabel>
          <RoadLabel x={500} y={596} color="#3a6170" size={12}>SAMUDRA HINDIA · PESISIR SELATAN</RoadLabel>

          <RoadLabel x={255} y={180} rotate={30} size={9.5}>Jl. Magelang</RoadLabel>
          <RoadLabel x={455} y={142} rotate={-67} size={9.2}>Jl. Kaliurang</RoadLabel>
          <RoadLabel x={645} y={208} rotate={-14} size={9.5}>Jl. Jogja–Solo</RoadLabel>
          <RoadLabel x={165} y={272} size={9.5}>Jl. Wates</RoadLabel>
          <RoadLabel x={708} y={356} rotate={13} size={9.5}>Jl. Wonosari</RoadLabel>
          <RoadLabel x={295} y={425} rotate={-52} size={9.5}>Jl. Parangtritis</RoadLabel>
          <RoadLabel x={552} y={415} rotate={24} size={9}>Jl. Imogiri</RoadLabel>
          <RoadLabel x={515} y={492} size={8.8}>JJLS (Jalur Lintas Selatan)</RoadLabel>
          <RoadLabel x={412} y={214} size={8.2}>Ring Road</RoadLabel>
        </g>
      )}

      {/* ------- ZONA TIMUR (PRAMBANAN, SLEMAN TIMUR & GUNUNGKIDUL) ------- */}
      {isJogja && mapScope === 'timur' && (
        <g>
          <ellipse cx="500" cy="240" rx="440" ry="180" fill="#f2e9de" stroke="#d6b38f" strokeWidth="2" strokeDasharray="8 6" />
          <path d="M 0 515 Q 320 490 660 512 T 1000 498 L 1000 620 L 0 620 Z" fill="#c9dfe6" stroke="#90b3be" strokeWidth="2.5" />
          <Road d="M 20 185 L 980 155" width={17} /> {/* Jl. Jogja - Solo */}
          <Road d="M 330 175 L 395 495" width={13} /> {/* Prambanan - Piyungan - Gunungkidul */}
          <Road d="M 40 315 Q 430 330 970 365" width={15} /> {/* Jl. Wonosari */}
          <Road d="M 655 340 L 620 505" width={12} /> {/* Jalur Pantai Selatan */}
          <Road d="M 110 495 Q 500 482 945 495" width={11} /> {/* JJLS */}
          <path d="M 20 198 L 980 168" stroke="#5a6660" strokeWidth="5" fill="none" strokeDasharray="3 10" />
          <RoadLabel x={250} y={175}>Jl. Jogja–Solo</RoadLabel>
          <RoadLabel x={378} y={265} rotate={82}>Jl. Prambanan–Piyungan</RoadLabel>
          <RoadLabel x={535} y={328}>Jl. Wonosari (Piyungan–Pathuk)</RoadLabel>
          <RoadLabel x={648} y={425} rotate={-84}>Jl. Baron / Indrayanti</RoadLabel>
          <RoadLabel x={495} y={482}>JJLS Pesisir Gunungkidul</RoadLabel>
          <RoadLabel x={500} y={575} color="#3a6170" size={12}>SAMUDRA HINDIA</RoadLabel>
        </g>
      )}

      {/* ------- ZONA SELATAN (BANTUL, MANGUNAN & PESISIR) ------- */}
      {isJogja && mapScope === 'selatan' && (
        <g>
          <ellipse cx="520" cy="245" rx="430" ry="185" fill="#e6eed4" stroke="#c1cea7" strokeWidth="2" strokeDasharray="8 6" />
          <path d="M 0 515 Q 250 485 520 510 T 1000 500 L 1000 620 L 0 620 Z" fill="#c9dfe6" stroke="#90b3be" strokeWidth="2.5" />
          <path d="M 455 10 Q 430 245 470 508" stroke="#bcd5de" strokeWidth="11" fill="none" strokeLinecap="round" />
          <Road d="M 200 20 L 165 505" width={14} /> {/* Jl. Bantul */}
          <Road d="M 380 20 L 340 505" width={17} /> {/* Jl. Parangtritis */}
          <Road d="M 545 20 L 615 385" width={13} /> {/* Jl. Imogiri Barat */}
          <Road d="M 650 35 L 820 350" width={13} /> {/* Jl. Imogiri - Mangunan */}
          <Road d="M 85 500 Q 500 488 945 496" width={12} /> {/* JJLS */}
          <Road d="M 225 225 L 785 215" width={11} outline="#d4d0c2" />
          <RoadLabel x={346} y={248} rotate={-86}>Jl. Parangtritis</RoadLabel>
          <RoadLabel x={174} y={260} rotate={-86}>Jl. Bantul</RoadLabel>
          <RoadLabel x={580} y={195} rotate={78}>Jl. Imogiri Barat</RoadLabel>
          <RoadLabel x={735} y={180} rotate={62}>Jalur Mangunan–Dlingo</RoadLabel>
          <RoadLabel x={520} y={488}>JJLS · Parangkusumo – Depok</RoadLabel>
          <RoadLabel x={468} y={365} rotate={84} color="#476e7c" size={9.5}>Kali Opak</RoadLabel>
          <RoadLabel x={500} y={576} color="#3a6170" size={12}>SAMUDRA HINDIA</RoadLabel>
        </g>
      )}

      {/* ------- ZONA UTARA (KALIURANG & LERENG MERAPI) ------- */}
      {isJogja && mapScope === 'utara' && (
        <g>
          <ellipse cx="500" cy="145" rx="410" ry="120" fill="#dfe9cb" stroke="#b9c89f" strokeWidth="2" strokeDasharray="8 6" />
          <ellipse cx="500" cy="360" rx="430" ry="155" fill="#edf1df" stroke="#c7d1b4" strokeWidth="2" />
          <path d="M 465 92 L 500 28 L 535 92 Z" fill="#cfd6c2" stroke="#9aa689" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M 488 48 L 500 28 L 512 48 L 503 44 L 497 48 Z" fill="#f8f4ec" />
          <RoadLabel x={500} y={110} color="#4c6440" size={10.5}>Puncak Gn. Merapi</RoadLabel>
          <Road d="M 55 505 L 950 495" width={17} /> {/* Ring Road Utara */}
          <Road d="M 215 110 L 145 555" width={14} /> {/* Jl. Magelang */}
          <Road d="M 380 140 L 340 555" width={14} /> {/* Jl. Palagan */}
          <Road d="M 555 110 L 520 555" width={17} /> {/* Jl. Kaliurang */}
          <Road d="M 650 165 L 785 505" width={13} /> {/* Jl. Cangkringan */}
          <Road d="M 235 280 Q 500 265 815 290" width={12} outline="#d4d0c2" /> {/* Jalur Pakem - Turi */}
          <RoadLabel x={540} y={325} rotate={-86}>Jl. Kaliurang</RoadLabel>
          <RoadLabel x={356} y={335} rotate={-86}>Jl. Palagan</RoadLabel>
          <RoadLabel x={174} y={310} rotate={-81}>Jl. Magelang</RoadLabel>
          <RoadLabel x={735} y={365} rotate={69}>Jl. Pakem–Cangkringan</RoadLabel>
          <RoadLabel x={500} y={488}>Ring Road Utara</RoadLabel>
        </g>
      )}

      {/* ------- ZONA BARAT (KULON PROGO & BOROBUDUR) ------- */}
      {isJogja && mapScope === 'barat' && (
        <g>
          <ellipse cx="320" cy="240" rx="260" ry="185" fill="#ede1cc" stroke="#ceb898" strokeWidth="2" strokeDasharray="8 6" />
          <ellipse cx="705" cy="275" rx="245" ry="165" fill="#e5ecd4" stroke="#c3cfa9" strokeWidth="2" strokeDasharray="8 6" />
          {/* Waduk Sermo lake patch */}
          <path d="M 255 370 Q 305 348 338 380 Q 315 418 260 402 Z" fill="#b7d5df" stroke="#85adb9" strokeWidth="1.5" />
          <RoadLabel x={296} y={388} color="#3a6170" size={9}>Waduk Sermo</RoadLabel>
          {/* Kali Progo */}
          <path d="M 790 20 Q 755 240 735 510" stroke="#bcd5de" strokeWidth="12" fill="none" strokeLinecap="round" />
          <RoadLabel x={755} y={248} rotate={-85} color="#476e7c" size={9.5}>Kali Progo</RoadLabel>
          {/* Coastline Glagah */}
          <path d="M 0 520 Q 450 495 1000 518 L 1000 620 L 0 620 Z" fill="#c9dfe6" stroke="#90b3be" strokeWidth="2.5" />
          <Road d="M 940 85 Q 720 120 535 165" width={15} /> {/* Jl. Magelang - Borobudur */}
          <Road d="M 950 280 Q 670 305 340 315" width={14} /> {/* Jl. Godean / Nanggulan */}
          <Road d="M 950 415 Q 520 430 70 435" width={16} /> {/* Jl. Wates */}
          <Road d="M 520 165 Q 345 255 290 420" width={12} /> {/* Jalur Menoreh - Kalibiru */}
          <Road d="M 65 505 Q 500 495 950 508" width={11} /> {/* Jalur Daendels / Pantai Glagah */}
          <RoadLabel x={745} y={118} rotate={-11}>Jl. Magelang → Borobudur</RoadLabel>
          <RoadLabel x={645} y={295}>Jl. Godean–Nanggulan</RoadLabel>
          <RoadLabel x={530} y={422}>Jl. Wates (Sentolo–Kulon Progo)</RoadLabel>
          <RoadLabel x={375} y={262} rotate={-36}>Jalur Perbukitan Menoreh</RoadLabel>
          <RoadLabel x={500} y={500}>Jalur Pantai Glagah / Daendels</RoadLabel>
        </g>
      )}

      {/* ------- OTHER CITIES (Warm illustrated scenic canvas for custom/other cities) ------- */}
      {!isJogja && (
        <g>
          {/* Soft green highlands & city parks */}
          <ellipse cx="500" cy="305" rx="430" ry="230" fill="#eaefe0" stroke="#c3cfa9" strokeWidth="2" strokeDasharray="8 6" />
          <ellipse cx="260" cy="210" rx="165" ry="95" fill="#dfe9cb" opacity="0.7" />
          <ellipse cx="755" cy="405" rx="185" ry="105" fill="#dfe9cb" opacity="0.7" />
          {/* Gentle river ribbon */}
          <path
            d="M 110 560 Q 320 440 520 410 T 920 185"
            stroke="#bfd7e0"
            strokeWidth="12"
            fill="none"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path
            d="M 110 560 Q 320 440 520 410 T 920 185"
            stroke="#dceef4"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* Main curved travel corridor */}
          <Road d="M 90 318 Q 330 250 510 295 T 915 280" width={16} />
          <Road d="M 505 80 Q 495 290 520 540" width={12} outline="#d4d0c2" />
          <Road d="M 275 110 Q 420 265 730 500" width={9} outline="#d4d0c2" />
        </g>
      )}

      {/* Compass Rose */}
      <g transform="translate(925, 68)">
        <circle cx="0" cy="0" r="34" fill="#fffdf8" fillOpacity="0.9" stroke="#c6c1b1" strokeWidth="1.5" />
        <path d="M0 -24 L6 -6 L0 0 L-6 -6 Z" fill="#1f4739" />
        <path d="M0 24 L6 6 L0 0 L-6 6 Z" fill="#b39a7d" />
        <path d="M-24 0 L-6 6 L0 0 L-6 -6 Z" fill="#b39a7d" />
        <path d="M24 0 L6 6 L0 0 L6 -6 Z" fill="#c46b2f" />
        <text x="0" y="-26" textAnchor="middle" fill="#1f4739" fontSize="10" fontWeight="800">U</text>
        <text x="0" y="34" textAnchor="middle" fill="#5a6b63" fontSize="9" fontWeight="700">S</text>
        <text x="29" y="3" textAnchor="start" fill="#5a6b63" fontSize="9" fontWeight="700">T</text>
        <text x="-29" y="3" textAnchor="end" fill="#5a6b63" fontSize="9" fontWeight="700">B</text>
      </g>
    </svg>
  );
}
