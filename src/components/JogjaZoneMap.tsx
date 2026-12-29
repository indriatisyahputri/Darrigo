import type { Destination, ItineraryItem, ZoneMeta } from '../lib/types';

interface JogjaZoneMapProps {
  cityName: string;
  stationCode: string;
  zones: ZoneMeta[];
  destinations: Destination[];
  itinerary: ItineraryItem[];
  activeDay: number | 'all';
  onSelectDay: (day: number | 'all') => void;
  onSelectDestination: (dest: Destination) => void;
  daysCount: number;
}

const DAY_COLORS = ['#0e5a50', '#a95a0c', '#1e4d7b', '#6b4c35', '#7a2f4b', '#2b6b59'];

export function JogjaZoneMap({
  cityName,
  stationCode,
  zones,
  destinations,
  itinerary,
  activeDay,
  onSelectDay,
  onSelectDestination,
  daysCount,
}: JogjaZoneMapProps) {
  const destMap = new Map(destinations.map((d) => [d.id, d]));

  const visibleDays =
    activeDay === 'all'
      ? Array.from({ length: daysCount }, (_, i) => i + 1)
      : [activeDay];

  const scheduledDestIds = new Set(
    itinerary
      .filter((i) => i.itemType === 'destination' && i.refId && (activeDay === 'all' || i.dayNumber === activeDay))
      .map((i) => i.refId as string),
  );

  // Build route polylines per visible day
  const routeLines = visibleDays.map((day) => {
    const pts = itinerary
      .filter((i) => i.dayNumber === day && i.itemType === 'destination' && i.refId && destMap.has(i.refId))
      .map((i) => {
        const d = destMap.get(i.refId!)!;
        return { x: d.mapX, y: d.mapY, name: d.name, id: d.id };
      });
    return { day, color: DAY_COLORS[(day - 1) % DAY_COLORS.length], pts };
  });

  const isJogja = cityName.toLowerCase().includes('yogya');

  return (
    <div className="border border-[#dce1dd] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce1dd] px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-[#132623]">Peta Rute Zona {cityName}</h3>
          <p className="text-xs text-[#5a6c68]">
            Klik titik lokasi untuk melihat HTM, fasilitas &amp; foto — rute dikelompokkan per zona agar tidak bolak-balik.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDay('all')}
            className={`cursor-pointer px-2.5 py-1 text-xs font-medium transition-colors ${
              activeDay === 'all'
                ? 'bg-[#132623] text-white'
                : 'border border-[#dce1dd] bg-white text-[#435551] hover:bg-[#f5f6f4]'
            }`}
          >
            Semua Hari
          </button>
          {Array.from({ length: daysCount }, (_, i) => i + 1).map((d) => {
            const active = activeDay === d;
            const color = DAY_COLORS[(d - 1) % DAY_COLORS.length];
            return (
              <button
                key={d}
                type="button"
                onClick={() => onSelectDay(d)}
                className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium transition-colors ${
                  active ? 'text-white' : 'border border-[#dce1dd] bg-white text-[#435551] hover:bg-[#f5f6f4]'
                }`}
                style={active ? { backgroundColor: color } : undefined}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? '#fff' : color }}
                />
                Hari {d}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative bg-[#eef2ee] p-3">
        <svg
          viewBox="0 0 100 100"
          className="h-[290px] w-full select-none bg-[#f8faf7] sm:h-[330px]"
          role="img"
          aria-label={`Skema peta rute wisata zona ${cityName}`}
        >
          {/* Subtle cartographic grid */}
          <defs>
            <pattern id="mapGrid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e3e8e2" strokeWidth="0.25" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="100" height="100" fill="url(#mapGrid)" />

          {/* Stylized regional rings for Jogja */}
          {isJogja && (
            <g opacity="0.85">
              {/* North Merapi slope */}
              <ellipse cx="50" cy="17" rx="18" ry="12" fill="#e4ece9" stroke="#bfd0cb" strokeWidth="0.35" strokeDasharray="1.2 1" />
              <text x="50" y="9" textAnchor="middle" fill="#46635c" fontSize="2.5" fontWeight="600" letterSpacing="0.25">
                UTARA · MERAPI
              </text>

              {/* West Borobudur */}
              <ellipse cx="18" cy="28" rx="13" ry="11" fill="#ede8e1" stroke="#cfc5b6" strokeWidth="0.35" strokeDasharray="1.2 1" />
              <text x="18" y="42" textAnchor="middle" fill="#6b563f" fontSize="2.3" fontWeight="600">
                BARAT · BOROBUDUR
              </text>

              {/* Center City */}
              <ellipse cx="47" cy="49" rx="14" ry="13" fill="#dfece9" stroke="#9ec0b8" strokeWidth="0.4" />
              <text x="47" y="65.5" textAnchor="middle" fill="#0e5a50" fontSize="2.4" fontWeight="700">
                PUSAT KOTA
              </text>

              {/* East Prambanan */}
              <ellipse cx="76" cy="46" rx="13" ry="12" fill="#f7eddf" stroke="#dfc197" strokeWidth="0.35" strokeDasharray="1.2 1" />
              <text x="76" y="61" textAnchor="middle" fill="#8f4707" fontSize="2.3" fontWeight="600">
                TIMUR · PRAMBANAN
              </text>

              {/* South Coastline */}
              <path
                d="M 8 88 Q 30 82 50 86 T 94 84 L 94 100 L 8 100 Z"
                fill="#d8e7eb"
                stroke="#8eb0b9"
                strokeWidth="0.45"
              />
              <ellipse cx="58" cy="78" rx="28" ry="11" fill="#e5efe9" fillOpacity="0.55" stroke="#abc4b9" strokeWidth="0.3" strokeDasharray="1.2 1" />
              <text x="58" y="95.5" textAnchor="middle" fill="#315d68" fontSize="2.4" fontWeight="600" letterSpacing="0.3">
                SAMUDRA HINDIA · PESISIR SELATAN
              </text>

              {/* Station anchor node */}
              <rect x="44" y="42.5" width="6.5" height="3.2" rx="0.6" fill="#132623" />
              <text x="47.25" y="44.8" textAnchor="middle" fill="#ffffff" fontSize="2.1" fontWeight="700">
                YK
              </text>
            </g>
          )}

          {!isJogja && (
            <text x="50" y="94" textAnchor="middle" fill="#5a6c68" fontSize="2.6" fontWeight="600">
              STASIUN / HUB UTAMA ({stationCode})
            </text>
          )}

          {/* Day Route Lines */}
          {routeLines.map(
            (rl) =>
              rl.pts.length >= 2 && (
                <polyline
                  key={rl.day}
                  points={rl.pts.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke={rl.color}
                  strokeWidth="0.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="1.6 0.9"
                  opacity="0.9"
                />
              ),
          )}

          {/* Destination Pins */}
          {destinations.map((d) => {
            const isScheduled = scheduledDestIds.has(d.id);
            const firstMatch = itinerary.find(
              (i) => i.itemType === 'destination' && i.refId === d.id && (activeDay === 'all' || i.dayNumber === activeDay),
            );
            const pinColor = firstMatch
              ? DAY_COLORS[(firstMatch.dayNumber - 1) % DAY_COLORS.length]
              : '#7d8c87';
            const shortName = d.name.length > 20 ? d.name.slice(0, 18) + '…' : d.name;

            return (
              <g
                key={d.id}
                onClick={() => onSelectDestination(d)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDestination(d);
                  }
                }}
              >
                <title>{`${d.name} (${d.zone})`}</title>
                {isScheduled && (
                  <circle cx={d.mapX} cy={d.mapY} r="3.4" fill={pinColor} fillOpacity="0.18" />
                )}
                <circle
                  cx={d.mapX}
                  cy={d.mapY}
                  r={isScheduled ? 2.1 : 1.5}
                  fill={isScheduled ? pinColor : '#ffffff'}
                  stroke={isScheduled ? '#ffffff' : '#5f6f6a'}
                  strokeWidth="0.55"
                />
                {firstMatch && (
                  <text
                    x={d.mapX}
                    y={d.mapY + 0.7}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="1.6"
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {firstMatch.dayNumber}
                  </text>
                )}
                <text
                  x={d.mapX}
                  y={d.mapY - 3.1}
                  textAnchor="middle"
                  fill={isScheduled ? '#132623' : '#5a6c68'}
                  fontSize={isScheduled ? '2.2' : '1.9'}
                  fontWeight={isScheduled ? '700' : '500'}
                  pointerEvents="none"
                  style={{ paintOrder: 'stroke', stroke: '#f8faf7', strokeWidth: 0.75 }}
                >
                  {shortName}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Zone legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#dce1dd] px-4 py-2.5 text-xs text-[#435551]">
        {zones.map((z) => (
          <div key={z.id} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: z.color }} />
            <span className="font-medium text-[#132623]">{z.label}</span>
          </div>
        ))}
        <span className="ml-auto text-[11px] text-[#5a6c68]">
          Titik putih = belum masuk jadwal · Titik bernomor = nomor hari
        </span>
      </div>
    </div>
  );
}
