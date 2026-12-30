/**
 * Warm hand-illustrated-style miniature SVG landmarks for the parchment map.
 * Styled to match the user's reference illustrated Yogyakarta map: soft espresso outlines,
 * cream stone, terracotta soga roofs, sage foliage, and warm sky/water accents.
 */
export type MapLandmarkArtKind =
  | 'prambanan'
  | 'borobudur'
  | 'keraton'
  | 'taman-sari'
  | 'malioboro'
  | 'zoo'
  | 'cliff'
  | 'merapi'
  | 'beach'
  | 'pine'
  | 'museum'
  | 'ferris'
  | 'gate'
  | 'tugu'
  | 'hotel'
  | 'hotel-grand'
  | 'cabin'
  | 'villa'
  | 'dining'
  | 'coffee'
  | 'gelato'
  | 'satay'
  | 'temple'
  | 'station'
  | 'car'
  | 'home'
  | 'plane';

export function MapLandmarkArt({
  kind,
  className = 'h-12 w-12',
}: {
  kind: MapLandmarkArtKind;
  className?: string;
}) {
  const stroke = '#4a3222';
  switch (kind) {
    case 'prambanan':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="25" ry="5" fill="#d9e3c4" stroke={stroke} strokeWidth="1.2" />
          {/* Side shrines */}
          <path d="M13 48 L15 28 L19 20 L23 28 L25 48 Z" fill="#b79c82" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M39 48 L41 28 L45 20 L49 28 L51 48 Z" fill="#b79c82" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Center tall spire */}
          <path d="M23 48 L25 22 L28 11 L32 4 L36 11 L39 22 L41 48 Z" fill="#c9ae92" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M25 36 H39 M26 28 H38 M27 20 H37 M29 14 H35" stroke={stroke} strokeWidth="1.1" />
          <rect x="29.5" y="38" width="5" height="10" rx="1" fill="#5e412e" />
          <path d="M17 34 H21 M43 34 H47" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'borobudur':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="27" ry="5" fill="#d9e3c4" stroke={stroke} strokeWidth="1.2" />
          <rect x="10" y="40" width="44" height="8" rx="1" fill="#b8a28c" stroke={stroke} strokeWidth="1.3" />
          <rect x="16" y="32" width="32" height="8" rx="1" fill="#c7b29c" stroke={stroke} strokeWidth="1.3" />
          <rect x="22" y="24" width="20" height="8" rx="1" fill="#d4c2ae" stroke={stroke} strokeWidth="1.3" />
          {/* Small stupas */}
          <path d="M15 32 Q18 25 21 32 Z M43 32 Q46 25 49 32 Z" fill="#a89079" stroke={stroke} strokeWidth="1.1" />
          {/* Main stupa */}
          <path d="M25 24 Q25 11 32 9 Q39 11 39 24 Z" fill="#b59d85" stroke={stroke} strokeWidth="1.3" />
          <line x1="32" y1="9" x2="32" y2="4" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M13 44 H51 M19 36 H45" stroke="#7d6650" strokeWidth="1" strokeDasharray="3 2" />
        </svg>
      );
    case 'keraton':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="27" ry="5" fill="#d8e4c5" stroke={stroke} strokeWidth="1.2" />
          <rect x="11" y="32" width="42" height="15" fill="#f7eedc" stroke={stroke} strokeWidth="1.3" />
          {/* Pillars */}
          <line x1="17" y1="32" x2="17" y2="47" stroke="#3e6247" strokeWidth="2.4" />
          <line x1="26" y1="32" x2="26" y2="47" stroke="#b88628" strokeWidth="2" />
          <line x1="38" y1="32" x2="38" y2="47" stroke="#b88628" strokeWidth="2" />
          <line x1="47" y1="32" x2="47" y2="47" stroke="#3e6247" strokeWidth="2.4" />
          <rect x="28" y="37" width="8" height="10" fill="#6b4428" stroke={stroke} strokeWidth="1.1" />
          {/* Joglo Roof */}
          <path d="M6 33 L16 20 L48 20 L58 33 Z" fill="#9a5a2a" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M20 20 L27 9 L37 9 L44 20 Z" fill="#7c421b" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <line x1="26" y1="9" x2="38" y2="9" stroke="#d4aa4d" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'taman-sari':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="8" y="29" width="48" height="20" rx="2" fill="#e8d6b8" stroke={stroke} strokeWidth="1.3" />
          {/* Arched gate */}
          <path d="M20 29 V17 Q32 10 44 17 V29 Z" fill="#d9c09c" stroke={stroke} strokeWidth="1.3" />
          <path d="M27 29 V21 Q32 16 37 21 V29 Z" fill="#7c563a" />
          {/* Pool */}
          <rect x="13" y="34" width="38" height="11" rx="1.5" fill="#89bdd1" stroke={stroke} strokeWidth="1.2" />
          <path d="M18 39 H28 M34 41 H46" stroke="#dff0f5" strokeWidth="1.3" strokeLinecap="round" />
          {/* Little roof accent */}
          <path d="M24 16 L32 8 L40 16 Z" fill="#b3713c" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'malioboro':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="6" y="38" width="52" height="11" rx="2" fill="#e6d3b8" stroke={stroke} strokeWidth="1.2" />
          {/* Shopfronts */}
          <rect x="9" y="20" width="14" height="19" fill="#f6ead4" stroke={stroke} strokeWidth="1.2" />
          <path d="M7 21 L16 14 L25 21 Z" fill="#a85e32" stroke={stroke} strokeWidth="1.2" />
          <rect x="25" y="18" width="15" height="21" fill="#efe0c6" stroke={stroke} strokeWidth="1.2" />
          <path d="M23 19 L32.5 11 L42 19 Z" fill="#6d8259" stroke={stroke} strokeWidth="1.2" />
          <rect x="42" y="21" width="13" height="18" fill="#f6ead4" stroke={stroke} strokeWidth="1.2" />
          <path d="M40 22 L48.5 15 L57 22 Z" fill="#c08d3c" stroke={stroke} strokeWidth="1.2" />
          {/* Street lamp */}
          <line x1="32" y1="45" x2="32" y2="27" stroke={stroke} strokeWidth="1.5" />
          <circle cx="32" cy="26" r="2.8" fill="#f7d277" stroke={stroke} strokeWidth="1" />
          {/* Doors */}
          <rect x="13" y="30" width="6" height="9" fill="#8b5a34" />
          <rect x="46" y="31" width="5" height="8" fill="#8b5a34" />
        </svg>
      );
    case 'zoo':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="26" ry="5" fill="#d8e6c2" stroke={stroke} strokeWidth="1.2" />
          {/* Tree */}
          <rect x="16" y="30" width="4" height="16" fill="#7c5332" stroke={stroke} strokeWidth="1.1" />
          <circle cx="18" cy="25" r="9" fill="#84a868" stroke={stroke} strokeWidth="1.2" />
          <circle cx="48" cy="28" r="8" fill="#9ab876" stroke={stroke} strokeWidth="1.2" />
          <rect x="46" y="34" width="4" height="13" fill="#7c5332" stroke={stroke} strokeWidth="1.1" />
          {/* Giraffe silhouette */}
          <path d="M31 46 V32 L36 16 L39 16 L37 32 V46" fill="#e6b65c" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="27" y="34" width="11" height="6" rx="2" fill="#e6b65c" stroke={stroke} strokeWidth="1.2" />
          <line x1="28" y1="40" x2="28" y2="46" stroke={stroke} strokeWidth="1.4" />
          <circle cx="38" cy="14.5" r="2.2" fill="#e6b65c" stroke={stroke} strokeWidth="1.1" />
          {/* Little pond */}
          <ellipse cx="35" cy="48" rx="8" ry="2.2" fill="#92c2d4" />
        </svg>
      );
    case 'cliff':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="26" ry="4.5" fill="#dce4c7" stroke={stroke} strokeWidth="1.2" />
          <path d="M9 48 L12 20 L28 14 L46 18 L55 30 L56 48 Z" fill="#e5d5bc" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M11 29 L29 25 L50 28 M10 38 L31 35 L55 38" stroke="#b59d7e" strokeWidth="1.3" />
          <path d="M22 48 L27 30 L35 28 L37 48 Z" fill="#cbb496" stroke={stroke} strokeWidth="1.1" />
          {/* Sun */}
          <circle cx="50" cy="12" r="5" fill="#f3cb72" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'merapi':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          {/* Smoke cloud */}
          <ellipse cx="35" cy="9" rx="9" ry="4" fill="#f4eee1" stroke="#b5a38e" strokeWidth="1" />
          <circle cx="32" cy="12" r="4" fill="#f4eee1" stroke="#b5a38e" strokeWidth="1" />
          {/* Volcano */}
          <path d="M6 48 L27 16 H37 L58 48 Z" fill="#8b7d6f" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M6 48 L20 33 L32 39 L44 31 L58 48 Z" fill="#77945e" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          {/* Cute 4x4 Jeep */}
          <rect x="20" y="38" width="22" height="8" rx="1.5" fill="#4f6b47" stroke={stroke} strokeWidth="1.2" />
          <rect x="25" y="33" width="11" height="6" fill="#d9e4d2" stroke={stroke} strokeWidth="1.1" />
          <circle cx="25" cy="46.5" r="3.5" fill="#3a291e" stroke={stroke} strokeWidth="1" />
          <circle cx="37" cy="46.5" r="3.5" fill="#3a291e" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'beach':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          {/* Sun */}
          <circle cx="46" cy="14" r="6" fill="#f3c563" stroke={stroke} strokeWidth="1.1" />
          {/* Ocean */}
          <path d="M6 34 Q20 29 34 34 T58 33 V46 H6 Z" fill="#7fb4c7" stroke={stroke} strokeWidth="1.2" />
          <path d="M12 39 Q20 37 28 39 M34 42 Q44 40 52 42" stroke="#e4f3f7" strokeWidth="1.4" strokeLinecap="round" />
          {/* Sand */}
          <path d="M6 44 Q28 39 58 45 V50 H6 Z" fill="#ecd5a4" stroke={stroke} strokeWidth="1.2" />
          {/* Palm tree */}
          <path d="M17 44 Q15 31 20 20" fill="none" stroke="#855834" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M20 20 Q10 18 8 25 M20 20 Q16 11 26 12 M20 20 Q30 17 31 26" fill="none" stroke="#537d4a" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'pine':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="26" ry="4.5" fill="#d4e0be" stroke={stroke} strokeWidth="1.2" />
          {/* Three layered pine trees */}
          <g>
            <rect x="15" y="38" width="3.5" height="9" fill="#7a5131" />
            <path d="M8 38 L16.75 24 L25.5 38 Z" fill="#4f7448" stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M10 30 L16.75 18 L23.5 30 Z" fill="#638c57" stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
          </g>
          <g>
            <rect x="44" y="38" width="3.5" height="9" fill="#7a5131" />
            <path d="M37 38 L45.75 24 L54.5 38 Z" fill="#4f7448" stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M39 30 L45.75 18 L52.5 30 Z" fill="#638c57" stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
          </g>
          <g>
            <rect x="30" y="36" width="4" height="12" fill="#6b4426" />
            <path d="M21 37 L32 19 L43 37 Z" fill="#3f623c" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M23 28 L32 12 L41 28 Z" fill="#557d4d" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M26 20 L32 7 L38 20 Z" fill="#6c945f" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'museum':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="26" ry="4.5" fill="#e6dcc9" stroke={stroke} strokeWidth="1.2" />
          <rect x="11" y="25" width="42" height="22" fill="#f7f0e2" stroke={stroke} strokeWidth="1.3" />
          <path d="M8 25 L32 12 L56 25 Z" fill="#b36d3b" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Columns */}
          <rect x="16" y="27" width="4" height="18" fill="#dfd2bc" stroke={stroke} strokeWidth="1" />
          <rect x="24" y="27" width="4" height="18" fill="#dfd2bc" stroke={stroke} strokeWidth="1" />
          <rect x="36" y="27" width="4" height="18" fill="#dfd2bc" stroke={stroke} strokeWidth="1" />
          <rect x="44" y="27" width="4" height="18" fill="#dfd2bc" stroke={stroke} strokeWidth="1" />
          <rect x="29" y="34" width="6" height="13" fill="#6b4428" />
        </svg>
      );
    case 'ferris':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <path d="M22 48 L32 25 L42 48" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="24" r="16" fill="none" stroke="#9a5a2a" strokeWidth="2.2" />
          <circle cx="32" cy="24" r="11" fill="none" stroke="#d4aa60" strokeWidth="1" />
          <line x1="32" y1="8" x2="32" y2="40" stroke={stroke} strokeWidth="0.9" />
          <line x1="16" y1="24" x2="48" y2="24" stroke={stroke} strokeWidth="0.9" />
          <line x1="21" y1="13" x2="43" y2="35" stroke={stroke} strokeWidth="0.9" />
          <line x1="43" y1="13" x2="21" y2="35" stroke={stroke} strokeWidth="0.9" />
          <circle cx="32" cy="8" r="2.6" fill="#d97b54" stroke={stroke} strokeWidth="1" />
          <circle cx="48" cy="24" r="2.6" fill="#7c9f6e" stroke={stroke} strokeWidth="1" />
          <circle cx="16" cy="24" r="2.6" fill="#e5b858" stroke={stroke} strokeWidth="1" />
          <circle cx="32" cy="24" r="3" fill="#563522" />
        </svg>
      );
    case 'gate':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="26" ry="4.5" fill="#d8e3c5" stroke={stroke} strokeWidth="1.2" />
          {/* Candi Bentar split gate */}
          <path d="M12 47 V24 L20 12 H26 V47 Z" fill="#bfa387" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M52 47 V24 L44 12 H38 V47 Z" fill="#bfa387" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M12 31 H26 M38 31 H52 M14 23 H26 M38 23 H50" stroke={stroke} strokeWidth="1.1" />
          {/* Warm sunset behind */}
          <circle cx="32" cy="27" r="6" fill="#f0b65c" opacity="0.85" />
        </svg>
      );
    case 'tugu':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="18" ry="4" fill="#d9e3c4" stroke={stroke} strokeWidth="1.2" />
          <rect x="20" y="42" width="24" height="6" fill="#f5efe2" stroke={stroke} strokeWidth="1.2" />
          <rect x="25" y="34" width="14" height="8" fill="#efe6d3" stroke={stroke} strokeWidth="1.2" />
          <path d="M27 34 L30 14 H34 L37 34 Z" fill="#faf6ed" stroke={stroke} strokeWidth="1.2" />
          <path d="M30 14 L32 5 L34 14 Z" fill="#c99c3c" stroke={stroke} strokeWidth="1.1" />
          <rect x="28.5" y="21" width="7" height="3" fill="#c99c3c" />
        </svg>
      );
    case 'hotel':
    case 'hotel-grand':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="25" ry="4.5" fill="#e5d9c3" stroke={stroke} strokeWidth="1.2" />
          <rect
            x="14"
            y={kind === 'hotel-grand' ? '13' : '18'}
            width="36"
            height={kind === 'hotel-grand' ? '34' : '29'}
            rx="1.5"
            fill={kind === 'hotel-grand' ? '#f6ebd8' : '#fcf4e6'}
            stroke={stroke}
            strokeWidth="1.3"
          />
          <path
            d={kind === 'hotel-grand' ? 'M10 14 L32 5 L54 14 Z' : 'M11 19 L32 10 L53 19 Z'}
            fill={kind === 'hotel-grand' ? '#6d4124' : '#9a5a2a'}
            stroke={stroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Windows */}
          {[22, 30, 38].map((x) => (
            <rect key={x} x={x} y={kind === 'hotel-grand' ? '18' : '23'} width="5" height="5" fill="#b4ced6" stroke={stroke} strokeWidth="0.9" />
          ))}
          {[22, 30, 38].map((x) => (
            <rect key={`b-${x}`} x={x} y={kind === 'hotel-grand' ? '27' : '31'} width="5" height="5" fill="#b4ced6" stroke={stroke} strokeWidth="0.9" />
          ))}
          {/* Entrance awning */}
          <rect x="26" y="38" width="12" height="9" fill="#563522" stroke={stroke} strokeWidth="1" />
          <path d="M23 39 H41 L39 36 H25 Z" fill="#c98e46" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="22" ry="4.5" fill="#e5d9c3" stroke={stroke} strokeWidth="1.2" />
          <path d="M18 24 H44 V35 Q44 45 31 45 Q18 45 18 35 Z" fill="#f7eedd" stroke={stroke} strokeWidth="1.4" />
          <path d="M44 27 Q51 27 51 32.5 Q51 38 43 38" fill="none" stroke={stroke} strokeWidth="1.8" />
          <ellipse cx="31" cy="24" rx="13" ry="3.5" fill="#6b3e22" stroke={stroke} strokeWidth="1.2" />
          <path d="M26 17 Q24 12 27 8 M32 16 Q30 11 33 7 M38 17 Q36 12 39 8" fill="none" stroke="#b07b4f" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'gelato':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="18" ry="4" fill="#ecdcc6" stroke={stroke} strokeWidth="1.1" />
          <path d="M24 27 L32 48 L40 27 Z" fill="#d9a15b" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="27" cy="23" r="8" fill="#e5a39e" stroke={stroke} strokeWidth="1.2" />
          <circle cx="37" cy="23" r="8" fill="#9bc28c" stroke={stroke} strokeWidth="1.2" />
          <circle cx="32" cy="15" r="8" fill="#f7e7c6" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'satay':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="43" rx="24" ry="8" fill="#f7eedd" stroke={stroke} strokeWidth="1.3" />
          <ellipse cx="32" cy="41" rx="19" ry="5.5" fill="#e6d3b3" />
          {/* Skewers */}
          {[18, 25, 32].map((y, idx) => (
            <g key={y}>
              <line x1="15" y1={y + 8} x2="49" y2={y - 2} stroke="#a67c52" strokeWidth="1.8" strokeLinecap="round" />
              <ellipse cx={26 + idx * 1.5} cy={y + 4.5} rx="4.2" ry="2.6" fill="#7c421d" stroke={stroke} strokeWidth="1" transform={`rotate(-16 ${26 + idx * 1.5} ${y + 4.5})`} />
              <ellipse cx={35 + idx * 1} cy={y + 1.8} rx="4.2" ry="2.6" fill="#9a5a2a" stroke={stroke} strokeWidth="1" transform={`rotate(-16 ${35 + idx * 1} ${y + 1.8})`} />
            </g>
          ))}
        </svg>
      );
    case 'car':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="25" ry="4.5" fill="#d9e3c4" stroke={stroke} strokeWidth="1.2" />
          {/* Car body */}
          <path
            d="M11 39 L13 28 L22 18 H42 L51 28 L53 39 Z"
            fill="#1f4739"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Windows */}
          <path d="M17 28 L23 21 H31 V28 Z M34 21 H41 L47 28 H34 Z" fill="#dbecf2" stroke={stroke} strokeWidth="1.1" />
          {/* Roof luggage rack */}
          <line x1="23" y1="16" x2="41" y2="16" stroke="#c46b2f" strokeWidth="2.4" strokeLinecap="round" />
          {/* Headlights */}
          <circle cx="15" cy="34" r="2.2" fill="#f7d277" stroke={stroke} strokeWidth="0.9" />
          <circle cx="49" cy="34" r="2.2" fill="#f7d277" stroke={stroke} strokeWidth="0.9" />
          {/* Wheels */}
          <circle cx="21" cy="41" r="5" fill="#2c2119" stroke={stroke} strokeWidth="1.2" />
          <circle cx="21" cy="41" r="2" fill="#e9e7de" />
          <circle cx="43" cy="41" r="5" fill="#2c2119" stroke={stroke} strokeWidth="1.2" />
          <circle cx="43" cy="41" r="2" fill="#e9e7de" />
        </svg>
      );
    case 'home':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="25" ry="4.5" fill="#d9e3c4" stroke={stroke} strokeWidth="1.2" />
          <rect x="16" y="26" width="32" height="21" rx="2" fill="#fcf4e6" stroke={stroke} strokeWidth="1.3" />
          <path d="M10 27 L32 10 L54 27 Z" fill="#c46b2f" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="28" y="34" width="8" height="13" rx="1" fill="#1f4739" stroke={stroke} strokeWidth="1.1" />
          <rect x="20" y="30" width="5" height="5" fill="#b4ced6" stroke={stroke} strokeWidth="0.9" />
          <rect x="39" y="30" width="5" height="5" fill="#b4ced6" stroke={stroke} strokeWidth="0.9" />
        </svg>
      );
    case 'plane':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="24" ry="4" fill="#d9e8f0" stroke={stroke} strokeWidth="1.1" />
          <path
            d="M10 31 L52 17 L55 21 L38 30 L43 40 L37 42 L29 33 L19 37 L17 42 L13 43 L14 35 Z"
            fill="#fcf4e6"
            stroke="#1f4739"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M22 27 L18 16 L23 14 L31 24 Z" fill="#c46b2f" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'cabin':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="26" ry="4.5" fill="#d8e6c2" stroke={stroke} strokeWidth="1.2" />
          {/* Little pine tree beside cabin */}
          <rect x="46" y="37" width="3.5" height="9" fill="#7a5131" />
          <path d="M39 38 L47.7 21 L56.5 38 Z" fill="#4f7448" stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
          {/* Cute A-frame glamping cabin */}
          <path d="M9 47 L26 14 L43 47 Z" fill="#c46b2f" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M14 47 L26 23 L38 47 Z" fill="#f7eedc" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          {/* Warm glowing door/window */}
          <rect x="22" y="35" width="8" height="12" rx="1" fill="#f3c563" stroke={stroke} strokeWidth="1" />
          <circle cx="26" cy="29" r="2.6" fill="#f3c563" stroke={stroke} strokeWidth="0.9" />
        </svg>
      );
    case 'villa':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="26" ry="4.5" fill="#dce6c6" stroke={stroke} strokeWidth="1.2" />
          {/* Small blue private pool */}
          <rect x="13" y="42" width="38" height="6" rx="2" fill="#89bdd1" stroke={stroke} strokeWidth="1" />
          {/* Villa pavilion */}
          <rect x="14" y="26" width="36" height="17" rx="1.5" fill="#fcf4e6" stroke={stroke} strokeWidth="1.3" />
          <path d="M8 27 L24 14 H40 L56 27 Z" fill="#9a5a2a" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="24" y="31" width="16" height="12" fill="#6b4428" stroke={stroke} strokeWidth="1" />
          <line x1="32" y1="31" x2="32" y2="43" stroke="#f7eedc" strokeWidth="1.1" />
        </svg>
      );
    case 'station':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="49" rx="26" ry="4.5" fill="#e5d6be" stroke={stroke} strokeWidth="1.2" />
          {/* Railway track */}
          <line x1="6" y1="45" x2="58" y2="45" stroke="#563522" strokeWidth="2" />
          <line x1="6" y1="49" x2="58" y2="49" stroke="#563522" strokeWidth="1.5" strokeDasharray="4 4" />
          {/* Station building */}
          <rect x="12" y="21" width="40" height="21" rx="1.5" fill="#fcf4e6" stroke={stroke} strokeWidth="1.3" />
          <path d="M9 22 L32 10 L55 22 Z" fill="#563522" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Center clock gable */}
          <circle cx="32" cy="18" r="3.4" fill="#f7eedd" stroke={stroke} strokeWidth="1.1" />
          <path d="M32 18 V16.2 M32 18 L33.4 18.8" stroke={stroke} strokeWidth="1" strokeLinecap="round" />
          {/* Arches */}
          <path d="M18 42 V32 Q21 29 24 32 V42 Z M29 42 V30 Q32 27 35 30 V42 Z M40 42 V32 Q43 29 46 32 V42 Z" fill="#8b5a34" stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'dining':
    default:
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <ellipse cx="32" cy="47" rx="21" ry="4.5" fill="#e5d9c3" stroke={stroke} strokeWidth="1.2" />
          <path d="M13 27 H51 Q50 45 32 45 Q14 45 13 27 Z" fill="#9a5a2a" stroke={stroke} strokeWidth="1.3" />
          <ellipse cx="32" cy="27" rx="19" ry="4.5" fill="#f6ead4" stroke={stroke} strokeWidth="1.2" />
          {/* Rice/noodles mound */}
          <path d="M21 26 Q32 16 43 26 Z" fill="#e6c477" stroke={stroke} strokeWidth="1" />
          {/* Steam */}
          <path d="M26 17 Q24 12 27 8 M34 16 Q32 11 35 7" fill="none" stroke="#9e7450" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function getDestinationArtKind(destId: string, category: string): MapLandmarkArtKind {
  if (destId.includes('tugu')) return 'tugu';
  if (destId.includes('prambanan') || destId.includes('ramayana') || destId.includes('sewu') || destId.includes('sambisari') || destId.includes('candi-ijo')) return 'prambanan';
  if (destId.includes('borobudur') || destId.includes('punthuk') || destId.includes('rhema')) return 'borobudur';
  if (destId.includes('keraton') || destId.includes('kotagede') || destId.includes('tembi') || destId.includes('kasongan') || destId.includes('gamplong')) return 'keraton';
  if (destId.includes('taman-sari') || destId.includes('cyber') || destId.includes('mudal') || destId.includes('kedung') || destId.includes('kembang') || destId.includes('sri-gethuk') || destId.includes('sermo')) return 'taman-sari';
  if (destId.includes('malioboro') || destId.includes('beringharjo') || destId.includes('titik-nol') || destId.includes('prawirotaman')) return 'malioboro';
  if (destId.includes('gembira-loka') || destId.includes('bhumi') || destId.includes('obelix-village') || destId.includes('safari') || destId.includes('kuntum') || destId.includes('ranch') || destId.includes('cimory')) return 'zoo';
  if (destId.includes('the-jungle') || destId.includes('jungleland') || destId.includes('matahari') || destId.includes('devoyage')) return 'ferris';
  if (destId.includes('istana') || destId.includes('jagatkarta')) return 'keraton';
  if (destId.includes('curug')) return 'taman-sari';
  if (destId.includes('suryakencana')) return 'malioboro';
  if (destId.includes('kebun-raya') || destId.includes('gunung-mas') || destId.includes('taman-bunga') || destId.includes('taman-budaya')) return 'pine';
  if (destId.includes('museum-alam')) return 'museum';
  if (destId.includes('breksi') || destId.includes('lost-world') || destId.includes('stonehenge') || destId.includes('kalibiru') || destId.includes('suroloyo') || destId.includes('bintang') || destId.includes('sky') || destId.includes('obelix-hills') || destId.includes('riyadi')) return 'cliff';
  if (destId.includes('ratu-boko')) return 'gate';
  if (destId.includes('merapi') || destId.includes('kaliurang') || destId.includes('pindul')) return 'merapi';
  if (destId.includes('ullen') || destId.includes('sonobudoyo') || destId.includes('vredeburg') || destId.includes('gedungsate')) return 'museum';
  if (destId.includes('ske') || destId.includes('alkid')) return 'ferris';
  if (destId.includes('pinus') || destId.includes('becici') || destId.includes('mangunan') || destId.includes('seribu') || destId.includes('jurang') || destId.includes('forest') || destId.includes('ledok') || destId.includes('nglinggo') || destId.includes('geblek')) return 'pine';
  if (destId.includes('indrayanti') || destId.includes('parang') || destId.includes('drini') || destId.includes('baron') || destId.includes('timang') || destId.includes('cemara') || destId.includes('depok') || destId.includes('glagah') || destId.includes('gumuk') || destId.includes('heha-ocean') || destId.includes('obelix-sea')) {
    return category === 'Pantai' ? 'beach' : 'cliff';
  }
  if (category === 'Pantai') return 'beach';
  if (category === 'Budaya') return 'prambanan';
  if (category === 'Alam') return 'pine';
  if (category === 'Keluarga') return 'zoo';
  return 'museum';
}

export function getLodgingArtKind(stay: { name: string; stars: number; familyHighlights?: string[] }): MapLandmarkArtKind {
  const hay = `${stay.name} ${(stay.familyHighlights || []).join(' ')}`.toLowerCase();
  if (/(glamping|bobocabin|cabin|kabin|bubble|camp|yurt)/.test(hay)) return 'cabin';
  if (/(villa|cottage|bungalow|resort)/.test(hay)) return 'villa';
  return stay.stars >= 5 ? 'hotel-grand' : 'hotel';
}

export function getDiningArtKind(diningId: string): MapLandmarkArtKind {
  if (
    diningId.includes('klothok') ||
    diningId.includes('kopi-joss') ||
    diningId.includes('kopi-merapi') ||
    diningId.includes('kopi-ampirono') ||
    diningId.includes('kopi-daong')
  ) {
    return 'coffee';
  }
  if (diningId.includes('gelato')) return 'gelato';
  if (diningId.includes('klathak') || diningId.includes('sate-ratu') || diningId.includes('maranggi')) return 'satay';
  if (diningId.includes('de-slili')) return 'beach';
  if (diningId.includes('rama-shinta') || diningId.includes('abhayagiri')) return 'prambanan';
  if (diningId.includes('bale-raos')) return 'keraton';
  if (diningId.includes('tumpeng-menoreh')) return 'cliff';
  return 'dining';
}
