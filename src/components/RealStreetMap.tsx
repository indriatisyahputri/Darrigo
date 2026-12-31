import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-react';

export type StreetPinKind = 'station' | 'destination' | 'hotel' | 'dining';

export interface StreetMapPin {
  id: string;
  kind: StreetPinKind;
  label: string;
  lat: number;
  lng: number;
  selected?: boolean;
  checked?: boolean;
  active?: boolean;
  badgeText?: string; // e.g., "1", "H1", "M1", "A", "B"
  badgeColor?: string;
  subTag?: string; // e.g. "Rp95 rb"
  artKind?: string;
}

export interface StreetMapSegment {
  id: string;
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  color: string;
  dashed?: boolean;
  label?: string;
  weight?: number;
}

interface RealStreetMapProps {
  pins: StreetMapPin[];
  segments?: StreetMapSegment[];
  fitKey: string;
  heightClass?: string;
  fallbackCenter?: [number, number];
  fallbackZoom?: number;
  alwaysShowLabels?: boolean;
  onPinClick: (id: string) => void;
  onPinHover?: (id: string | null) => void;
  onMapClick?: () => void;
}

const osrmCache = new Map<string, [number, number][]>();

async function fetchOsrmRoadPath(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  signal: AbortSignal,
): Promise<[number, number][] | null> {
  const key = `${from.lat.toFixed(4)},${from.lng.toFixed(4)}->${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
  if (osrmCache.has(key)) return osrmCache.get(key)!;
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = await res.json();
    const coords = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return null;
    const path = coords.map((pt: [number, number]) => [pt[1], pt[0]] as [number, number]);
    osrmCache.set(key, path);
    return path;
  } catch {
    return null;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pinIconSvg(kind: StreetPinKind, artKind?: string): string {
  if (kind === 'hotel') {
    if (artKind === 'cabin') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M12 3 3 20h18L12 3z"/><path d="M12 11v9"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>';
  }
  if (kind === 'dining') {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>';
  }
  if (kind === 'station') {
    if (artKind === 'car') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>';
    }
    if (artKind === 'plane') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="M9 15h6"/><path d="M7 19l-2 3"/><path d="M17 19l2 3"/><rect width="16" height="16" x="4" y="3" rx="2"/></svg>';
  }
  // destination
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
}

function createPinIcon(pin: StreetMapPin, showLabel: boolean): L.DivIcon {
  const palette =
    pin.checked
      ? { bg: '#2b6e52', ring: '#ffffff', pillBg: '#2b6e52', pillText: '#ffffff', pillBorder: '#1f533d' }
      : pin.kind === 'station'
        ? { bg: '#172620', ring: '#ffffff', pillBg: '#172620', pillText: '#fffdf8', pillBorder: '#172620' }
        : pin.kind === 'hotel'
          ? { bg: '#926b17', ring: '#fffdf8', pillBg: '#f9f1de', pillText: '#5a410b', pillBorder: '#cbb06c' }
          : pin.kind === 'dining'
            ? { bg: '#c46b2f', ring: '#fffdf8', pillBg: '#faeee3', pillText: '#9a4f1c', pillBorder: '#d6a67e' }
            : { bg: '#1f4739', ring: '#fffdf8', pillBg: '#fffdf8', pillText: '#172620', pillBorder: '#9fb0a5' };

  const activeStyle = pin.active
    ? 'transform:scale(1.16);box-shadow:0 0 0 4px rgba(31,71,57,0.3),0 6px 14px rgba(0,0,0,0.24);'
    : pin.selected
      ? 'box-shadow:0 0 0 3px rgba(43,110,82,0.35),0 4px 10px rgba(0,0,0,0.22);'
      : 'box-shadow:0 3px 9px rgba(0,0,0,0.22);';

  const size = showLabel || pin.active || pin.selected || pin.checked || pin.kind === 'station' ? 32 : 26;
  const iconW = showLabel ? 124 : size + 10;
  const iconH = showLabel ? size + 28 : size + 10;
  const anchorX = Math.round(iconW / 2);
  const anchorY = Math.round(size / 2 + 5);

  const topLeftBadge = pin.badgeText
    ? `<span style="position:absolute;left:-7px;top:-7px;min-width:19px;height:19px;padding:0 4px;border-radius:9999px;background:${pin.badgeColor || '#1f4739'};color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fffdf8;box-shadow:0 1px 4px rgba(0,0,0,0.25);white-space:nowrap;">${escapeHtml(pin.badgeText)}</span>`
    : '';

  const checkBadge =
    pin.selected || pin.checked
      ? `<span style="position:absolute;right:-6px;top:-6px;width:17px;height:17px;border-radius:9999px;background:#2b6e52;color:#fff;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #fffdf8;box-shadow:0 1px 4px rgba(0,0,0,0.25);">✓</span>`
      : '';

  const pillHtml = showLabel
    ? `<div class="darrigo-pin-pill" style="pointer-events:auto;margin-top:2px;max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:9999px;padding:1px 6px;font-size:9.5px;font-weight:800;line-height:1.3;background:${palette.pillBg};color:${palette.pillText};border:1px solid ${palette.pillBorder};box-shadow:0 2px 6px rgba(0,0,0,0.16);">${escapeHtml(pin.label)}</div>`
    : '';

  const html = `
    <div class="darrigo-street-pin" role="button" tabindex="0" style="width:${iconW}px;height:${iconH}px;padding-top:5px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;pointer-events:none;cursor:pointer;">
      <div class="darrigo-pin-circle" style="pointer-events:auto;position:relative;width:${size}px;height:${size}px;flex-shrink:0;border-radius:9999px;background:${palette.bg};color:#fff;border:2.5px solid ${palette.ring};display:flex;align-items:center;justify-content:center;transition:transform 140ms ease;${activeStyle}">
        ${pinIconSvg(pin.kind, pin.artKind)}
        ${topLeftBadge}
        ${checkBadge}
      </div>
      ${pillHtml}
    </div>
  `;

  return L.divIcon({
    html,
    className: 'darrigo-div-icon',
    iconSize: [iconW, iconH],
    iconAnchor: [anchorX, anchorY],
  });
}

export function RealStreetMap({
  pins,
  segments = [],
  fitKey,
  heightClass = 'h-[480px] sm:h-[560px]',
  fallbackCenter = [-6.65, 106.92],
  fallbackZoom = 12,
  alwaysShowLabels = false,
  onPinClick,
  onPinHover,
  onMapClick,
}: RealStreetMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const linesLayerRef = useRef<L.LayerGroup | null>(null);
  const lastFitKeyRef = useRef<string>('');
  const lastPinClickAtRef = useRef<number>(0);
  const zoomRef = useRef<number>(fallbackZoom);
  const pinsRef = useRef<StreetMapPin[]>(pins);
  const alwaysShowLabelsRef = useRef<boolean>(alwaysShowLabels);
  const renderMarkersRef = useRef<() => void>(() => {});
  const onPinClickRef = useRef(onPinClick);
  const onPinHoverRef = useRef(onPinHover);
  const onMapClickRef = useRef(onMapClick);

  pinsRef.current = pins;
  alwaysShowLabelsRef.current = alwaysShowLabels;
  onPinClickRef.current = onPinClick;
  onPinHoverRef.current = onPinHover;
  onMapClickRef.current = onMapClick;

  // Exclude distant inter-city anchor from initial auto-fit when city stops exist (so Bogor stays nicely zoomed!)
  const fitPoints = useMemo(() => {
    const nonStation = pins.filter((p) => p.kind !== 'station');
    if (nonStation.length >= 2) {
      const lats = nonStation.map((p) => p.lat);
      const lngs = nonStation.map((p) => p.lng);
      const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
      const midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
      const station = pins.find((p) => p.kind === 'station');
      if (station && Math.hypot(station.lat - midLat, station.lng - midLng) < 0.25) {
        return pins;
      }
      return nonStation;
    }
    return pins;
  }, [pins]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: fallbackCenter,
      zoom: fallbackZoom,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false,
    });

    // Esri World Street Map: free, zero API key, warm cream/green Google-Maps-style roads & ZERO noisy shop/bank POIs!
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18,
      attribution: 'Tiles &copy; Esri &mdash; Esri, TomTom, Garmin, USGS',
    }).addTo(map);

    map.attributionControl.setPrefix('');

    const linesLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);

    const drawMarkers = () => {
      const group = markersLayerRef.current;
      if (!group) return;
      group.clearLayers();
      const allPins = pinsRef.current;
      const forceAll = alwaysShowLabelsRef.current || zoomRef.current >= 14 || allPins.length <= 12;

      // Smart screen-space collision detection: always show priority pins + as many place names
      // as fit cleanly on mobile/desktop without overlapping pills!
      const isPriority = (p: StreetMapPin) =>
        Boolean(p.active || p.selected || p.checked || p.badgeText || p.kind === 'station');
      const sorted = [...allPins].sort((a, b) => Number(isPriority(b)) - Number(isPriority(a)));
      const labelBoxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
      const showLabelIds = new Set<string>();

      sorted.forEach((pin) => {
        if (forceAll || isPriority(pin)) {
          showLabelIds.add(pin.id);
          const pt = map.latLngToContainerPoint([pin.lat, pin.lng]);
          labelBoxes.push({ x1: pt.x - 54, y1: pt.y - 16, x2: pt.x + 54, y2: pt.y + 34 });
          return;
        }
        const pt = map.latLngToContainerPoint([pin.lat, pin.lng]);
        const box = { x1: pt.x - 52, y1: pt.y - 14, x2: pt.x + 52, y2: pt.y + 32 };
        const overlaps = labelBoxes.some(
          (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2),
        );
        if (!overlaps) {
          showLabelIds.add(pin.id);
          labelBoxes.push(box);
        }
      });

      allPins.forEach((pin) => {
        const showLabel = showLabelIds.has(pin.id);
        const marker = L.marker([pin.lat, pin.lng], {
          icon: createPinIcon(pin, showLabel),
          zIndexOffset: pin.active
            ? 1000
            : pin.checked || pin.selected
              ? 600
              : showLabel
                ? 300
                : pin.kind === 'station'
                  ? 400
                  : 100,
        });
        marker.on('click', (e) => {
          lastPinClickAtRef.current = Date.now();
          L.DomEvent.stopPropagation(e);
          onPinClickRef.current(pin.id);
        });
        marker.on('mouseover', () => {
          onPinHoverRef.current?.(pin.id);
        });
        marker.on('mouseout', () => {
          onPinHoverRef.current?.(null);
        });
        marker.addTo(group);
      });
    };

    renderMarkersRef.current = drawMarkers;

    map.on('zoomend', () => {
      zoomRef.current = map.getZoom();
      drawMarkers();
    });

    map.on('click', (e) => {
      const target = e.originalEvent?.target as HTMLElement | null;
      if (Date.now() - lastPinClickAtRef.current < 260) return;
      if (target?.closest?.('.darrigo-street-pin')) return;
      onMapClickRef.current?.();
    });

    mapRef.current = map;
    linesLayerRef.current = linesLayer;
    markersLayerRef.current = markersLayer;
    zoomRef.current = map.getZoom();

    // Force resize once layout settles (important on iOS Safari flex/tab transitions)
    const t = setTimeout(() => map.invalidateSize(), 180);

    return () => {
      clearTimeout(t);
      map.remove();
      mapRef.current = null;
      linesLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  const recenterToPins = (animate = true) => {
    const map = mapRef.current;
    if (!map) return;
    if (fitPoints.length === 0) {
      map.setView(fallbackCenter, fallbackZoom, { animate });
      return;
    }
    if (fitPoints.length === 1) {
      map.setView([fitPoints[0].lat, fitPoints[0].lng], 14, { animate });
      return;
    }
    const bounds = L.latLngBounds(fitPoints.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, {
      paddingTopLeft: [48, 56],
      paddingBottomRight: [48, 48],
      maxZoom: 15,
      animate,
    });
  };

  // Auto-fit when context key changes (city / zone / day / layer)
  useEffect(() => {
    if (!mapRef.current) return;
    if (lastFitKeyRef.current !== fitKey) {
      lastFitKeyRef.current = fitKey;
      recenterToPins(false);
    }
  }, [fitKey, fitPoints]);

  // Render markers cleanly using smart screen-space collision decluttering
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    zoomRef.current = map.getZoom();
    renderMarkersRef.current();
  }, [pins, alwaysShowLabels]);

  // Render real road polylines (OSRM driving geometry with graceful straight dashed fallback)
  useEffect(() => {
    const group = linesLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!segments.length) return;

    const ctrl = new AbortController();
    const drawn = new Map<string, L.Polyline>();

    // Draw instant fallback lines first so routes show immediately with zero flicker
    segments.forEach((seg) => {
      const line = L.polyline(
        [
          [seg.from.lat, seg.from.lng],
          [seg.to.lat, seg.to.lng],
        ],
        {
          color: seg.color,
          weight: seg.weight ?? 4,
          opacity: 0.72,
          dashArray: seg.dashed ? '8 7' : undefined,
          lineCap: 'round',
          lineJoin: 'round',
        },
      ).addTo(group);
      drawn.set(seg.id, line);

      if (seg.label) {
        const midLat = (seg.from.lat + seg.to.lat) / 2;
        const midLng = (seg.from.lng + seg.to.lng) / 2;
        L.marker([midLat, midLng], {
          interactive: false,
          zIndexOffset: 800,
          icon: L.divIcon({
            className: 'darrigo-div-icon',
            iconSize: [0, 0],
            html: `<div style="transform:translate(-50%,-50%);white-space:nowrap;border-radius:9999px;background:#1f4739;color:#fff;padding:2px 9px;font-size:10.5px;font-weight:800;border:2px solid #fffdf8;box-shadow:0 3px 10px rgba(0,0,0,0.22);">${escapeHtml(seg.label)}</div>`,
          }),
        }).addTo(group);
      }
    });

    // Upgrade each segment to true road-following geometry from OSRM
    segments.forEach(async (seg) => {
      const path = await fetchOsrmRoadPath(seg.from, seg.to, ctrl.signal);
      if (ctrl.signal.aborted || !path) return;
      const line = drawn.get(seg.id);
      if (line) {
        line.setLatLngs(path);
        line.setStyle({ opacity: 0.88 });
      }
    });

    return () => {
      ctrl.abort();
    };
  }, [segments]);

  return (
    <div className="relative isolate z-0 overflow-hidden rounded-[22px] border-2 border-[#adbab0] bg-[#efe9da] shadow-[0_8px_24px_rgba(31,71,57,0.08)]">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      <button
        type="button"
        onClick={() => recenterToPins(true)}
        className="absolute right-3 top-3 z-[400] inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#9fb0a5] bg-[#fffdf8]/95 px-2.5 py-1.5 text-[11px] font-extrabold text-[#1f4739] shadow-md backdrop-blur-[2px] hover:bg-[#e7f1ec]"
        title="Pusatkan peta ke semua titik"
      >
        <LocateFixed className="h-3.5 w-3.5" />
        <span>Fit Titik</span>
      </button>
    </div>
  );
}
