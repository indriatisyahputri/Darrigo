import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';
import { z } from 'zod';
import { CatalogRepository } from '../catalog/catalog.repository.js';
import { asyncHandler } from '../../shared/errors.js';

const manualPriceUpdateSchema = z.object({
  entityType: z.enum(['destination', 'train', 'hotel', 'dining', 'transport']),
  id: z.string().min(1),
  newPrice: z.number().int().min(0).max(100000000),
  weekendPrice: z.number().int().min(0).max(100000000).optional(),
  note: z.string().max(300).optional(),
  sourceName: z.string().max(120).optional(),
});

interface PriceHistoryRow {
  id: string;
  entity_type: string;
  entity_id: string;
  entity_name: string;
  field_name: string;
  old_price: number;
  new_price: number;
  source_name: string;
  source_url: string;
  check_mode: string;
  note: string;
  created_at: string;
}

export class PricingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly catalogRepo: CatalogRepository,
  ) {}

  getOverview(cityId?: string) {
    const destinations = this.catalogRepo.listDestinations({ cityId }).map((d) => ({
      entityType: 'destination' as const,
      id: d.id,
      name: d.name,
      category: d.category,
      currentPrice: d.htm_weekday,
      weekendPrice: d.htm_weekend,
      unitLabel: d.pricing_unit === 'per_jeep_4' ? 'per jeep (4 org)' : d.pricing_unit === 'free' ? 'gratis' : 'per orang',
      sourceName: d.source_name,
      sourceUrl: d.source_url,
      priceStatus: d.price_status,
      lastVerifiedAt: d.last_verified_at,
      notes: d.price_notes,
    }));

    const trains = this.catalogRepo.listTrains({ destCityId: cityId }).map((t) => ({
      entityType: 'train' as const,
      id: t.id,
      name: `${t.train_name} (${t.train_class}) · ${t.origin_code}→${t.dest_code}`,
      category: `KA ${t.origin_city}`,
      currentPrice: t.default_price,
      weekendPrice: t.price_max,
      unitLabel: 'per kursi',
      sourceName: t.source_name,
      sourceUrl: t.source_url,
      priceStatus: t.price_status,
      lastVerifiedAt: t.last_verified_at,
      notes: `Rentang tarif: Rp${t.price_min.toLocaleString('id-ID')} – Rp${t.price_max.toLocaleString('id-ID')}`,
    }));

    const hotels = this.catalogRepo.listHotels(cityId).map((h) => ({
      entityType: 'hotel' as const,
      id: h.id,
      name: h.name,
      category: `Hotel ★${h.stars}`,
      currentPrice: h.price_per_night,
      weekendPrice: null,
      unitLabel: 'per malam',
      sourceName: h.source_name,
      sourceUrl: h.source_url,
      priceStatus: 'estimated',
      lastVerifiedAt: h.last_verified_at,
      notes: h.price_range_label,
    }));

    const transport = this.catalogRepo.listTransport(cityId).map((tr) => ({
      entityType: 'transport' as const,
      id: tr.id,
      name: tr.name,
      category: tr.provider,
      currentPrice: tr.default_price,
      weekendPrice: null,
      unitLabel: tr.unit_label,
      sourceName: tr.source_name,
      sourceUrl: tr.source_url,
      priceStatus: 'estimated',
      lastVerifiedAt: tr.last_verified_at,
      notes: tr.price_range_label,
    }));

    const dining = this.catalogRepo.listDining(cityId).map((dn) => ({
      entityType: 'dining' as const,
      id: dn.id,
      name: dn.name,
      category: 'Kuliner',
      currentPrice: dn.avg_price_per_person,
      weekendPrice: null,
      unitLabel: 'per orang',
      sourceName: dn.source_name,
      sourceUrl: dn.source_url,
      priceStatus: 'estimated',
      lastVerifiedAt: dn.last_verified_at,
      notes: dn.price_range_label,
    }));

    const history = (
      this.db.prepare('SELECT * FROM price_history ORDER BY created_at DESC LIMIT 40').all() as unknown as PriceHistoryRow[]
    ).map((h) => ({
      id: h.id,
      entityType: h.entity_type,
      entityId: h.entity_id,
      entityName: h.entity_name,
      fieldName: h.field_name,
      oldPrice: h.old_price,
      newPrice: h.new_price,
      sourceName: h.source_name,
      sourceUrl: h.source_url,
      checkMode: h.check_mode,
      note: h.note,
      createdAt: h.created_at,
    }));

    return {
      items: [...destinations, ...trains, ...hotels, ...transport, ...dining],
      history,
      counts: {
        verified: destinations.filter((x) => x.priceStatus === 'verified').length + trains.filter((x) => x.priceStatus === 'verified').length,
        estimated: destinations.filter((x) => x.priceStatus === 'estimated').length + trains.filter((x) => x.priceStatus === 'estimated').length + hotels.length + transport.length + dining.length,
        override: destinations.filter((x) => x.priceStatus === 'override').length + trains.filter((x) => x.priceStatus === 'override').length,
      },
    };
  }

  updatePrice(payload: z.infer<typeof manualPriceUpdateSchema>) {
    this.catalogRepo.updateEntityPrice(
      payload.entityType,
      payload.id,
      payload.newPrice,
      payload.note,
      payload.sourceName,
      payload.weekendPrice,
    );
    return this.getOverview();
  }

  /**
   * Honest live source reachability check against official public portals.
   * Does not fabricate fake scraped prices when portals require JS/login/API keys.
   */
  async runLiveSourceCheck() {
    const portals = [
      { name: 'InJourney Destination (Prambanan/Borobudur/Ratu Boko)', url: 'https://ticket.injourneydestination.id/' },
      { name: 'Gembira Loka Zoo Official', url: 'https://gembiralokazoo.com/' },
      { name: 'Museum Ullen Sentalu Official', url: 'https://ullensentalu.com/' },
      { name: 'PT KAI Booking Portal', url: 'https://booking.kai.id/' },
      { name: 'Visiting Jogja (Dispar DIY)', url: 'https://visitingjogja.jogjaprov.go.id/' },
    ];

    const checks = await Promise.all(
      portals.map(async (p) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const started = Date.now();
        try {
          const res = await fetch(p.url, {
            method: 'GET',
            signal: controller.signal,
            headers: { 'User-Agent': 'RencanaLiburPlanner/1.0' },
          });
          clearTimeout(timer);
          return {
            name: p.name,
            url: p.url,
            reachable: res.ok || res.status < 500,
            httpStatus: res.status,
            latencyMs: Date.now() - started,
            message: res.ok
              ? 'Portal resmi aktif & bisa dibuka. Cek tarif terbaru bila ada promo musim libur, lalu perbarui manual bila berubah.'
              : `Portal merespons HTTP ${res.status} (perlu dibuka langsung di browser untuk cek harga live).`,
          };
        } catch (err) {
          clearTimeout(timer);
          return {
            name: p.name,
            url: p.url,
            reachable: false,
            httpStatus: null,
            latencyMs: Date.now() - started,
            message: err instanceof Error && err.name === 'AbortError'
              ? 'Timeout koneksi (>5 detik). Tarif referensi tersimpan tetap dipakai.'
              : 'Tidak dapat dijangkau otomatis (akses dibatasi atau offline). Tarif tersimpan tetap aman.',
          };
        }
      }),
    );

    const now = new Date().toISOString();
    const reachableCount = checks.filter((c) => c.reachable).length;
    this.db.prepare(`
      INSERT INTO price_history (
        id, entity_type, entity_id, entity_name, field_name, old_price, new_price,
        source_name, source_url, check_mode, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `ph-${crypto.randomUUID().slice(0, 8)}`,
      'system',
      'portal-check',
      'Pemeriksaan Portal Sumber Resmi',
      'reachability',
      0,
      reachableCount,
      'Live Source Checker',
      'https://visitingjogja.jogjaprov.go.id/',
      'live_check',
      `${reachableCount}/${checks.length} portal resmi aktif. Catatan: API booking privat KAI/Gojek/OTA tidak terhubung sehingga harga tidak ditimpa otomatis tanpa verifikasi.`,
      now,
    );

    return {
      checkedAt: now,
      reachableCount,
      totalCount: checks.length,
      checks,
      note: 'Karena situs tiket resmi (KAI, InJourney, Traveloka, Gojek) memakai proteksi dinamis/tanpa API publik gratis, aplikasi memverifikasi status ketersediaan portal secara jujur tanpa mengarang angka otomatis. Anda bisa langsung klik tautan sumber & perbarui harga di tabel dengan riwayat tercatat.',
    };
  }
}

export function createPricingRouter(service: PricingService): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    res.json({ data: service.getOverview(cityId) });
  });

  router.patch(
    '/item',
    asyncHandler(async (req, res) => {
      const payload = manualPriceUpdateSchema.parse(req.body);
      res.json({ data: service.updatePrice(payload) });
    }),
  );

  router.post(
    '/check',
    asyncHandler(async (_req, res) => {
      const result = await service.runLiveSourceCheck();
      res.json({ data: result });
    }),
  );

  return router;
}
