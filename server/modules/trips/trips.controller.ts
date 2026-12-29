import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../shared/errors.js';
import type { TripsService } from './trips.service.js';

const createTripSchema = z.object({
  title: z.string().min(2).max(120),
  cityId: z.string().min(2).max(40),
  originCity: z.string().min(2).max(60).default('Jakarta'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  daysCount: z.number().int().min(1).max(14),
  nightsCount: z.number().int().min(0).max(13),
  adults: z.number().int().min(1).max(30),
  children: z.number().int().min(0).max(20),
  isWeekendPricing: z.boolean().default(false),
  budgetCap: z.number().int().min(0).max(500000000).default(15000000),
  notes: z.string().max(500).optional(),
  seedStarterItinerary: z.boolean().optional(),
});

const updateTripSchema = z.object({
  title: z.string().min(2).max(120).optional(),
  originCity: z.string().min(2).max(60).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  daysCount: z.number().int().min(1).max(14).optional(),
  nightsCount: z.number().int().min(0).max(13).optional(),
  adults: z.number().int().min(1).max(30).optional(),
  children: z.number().int().min(0).max(20).optional(),
  isWeekendPricing: z.boolean().optional(),
  budgetCap: z.number().int().min(0).max(500000000).optional(),
  outboundTrainId: z.string().nullable().optional(),
  returnTrainId: z.string().nullable().optional(),
  hotelId: z.string().nullable().optional(),
  hotelRooms: z.number().int().min(1).max(15).optional(),
  transportOptionId: z.string().nullable().optional(),
  transportDays: z.number().int().min(1).max(30).nullable().optional(),
  useGocarStation: z.boolean().optional(),
  gocarOriginLabel: z.string().max(100).optional(),
  gocarStationPrice: z.number().int().min(0).max(5000000).optional(),
  gocarStationRoundtrip: z.boolean().optional(),
  useTrain: z.boolean().optional(),
  useCarRental: z.boolean().optional(),
  notes: z.string().max(600).optional(),
});

const addItinSchema = z.object({
  dayNumber: z.number().int().min(1).max(14),
  slot: z.enum(['pagi', 'siang', 'sore', 'malam']).default('pagi'),
  itemType: z.enum(['destination', 'dining', 'transport', 'custom']),
  refId: z.string().nullable().optional(),
  title: z.string().max(150).optional(),
  zone: z.string().max(40).optional(),
  startTime: z.string().max(10).optional(),
  durationMin: z.number().int().min(10).max(720).optional(),
  estimatedTransportCost: z.number().int().min(0).max(10000000).optional(),
  notes: z.string().max(400).optional(),
});

const updateItinSchema = z.object({
  dayNumber: z.number().int().min(1).max(14).optional(),
  slot: z.enum(['pagi', 'siang', 'sore', 'malam']).optional(),
  sortOrder: z.number().int().min(0).max(100).optional(),
  title: z.string().min(1).max(150).optional(),
  zone: z.string().max(40).optional(),
  startTime: z.string().max(10).optional(),
  durationMin: z.number().int().min(10).max(720).optional(),
  estimatedTransportCost: z.number().int().min(0).max(10000000).optional(),
  notes: z.string().max(400).optional(),
});

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

const overrideSchema = z.object({
  lineKey: z.string().min(1).max(120),
  overrideUnitPrice: z.number().int().min(0).max(100000000).nullable().optional(),
  overrideQty: z.number().min(0).max(1000).nullable().optional(),
  notes: z.string().max(300).optional(),
});

const customBudgetSchema = z.object({
  category: z.enum(['kereta', 'transport', 'hotel', 'htm', 'kuliner', 'lainnya']),
  title: z.string().min(2).max(140),
  qty: z.number().min(0.1).max(1000),
  unitLabel: z.string().min(1).max(30).default('paket'),
  unitPrice: z.number().int().min(0).max(100000000),
  notes: z.string().max(300).optional(),
});

const updateCustomBudgetSchema = customBudgetSchema.partial();

export function createTripsRouter(service: TripsService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ data: service.listTripsSummary() });
  });

  router.get('/:id', (req, res) => {
    res.json({ data: service.getTripDetail(req.params.id) });
  });

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const payload = createTripSchema.parse(req.body);
      res.status(201).json({ data: service.createTrip(payload) });
    }),
  );

  router.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const payload = updateTripSchema.parse(req.body);
      res.json({ data: service.updateTrip(req.params.id, payload) });
    }),
  );

  router.delete('/:id', (req, res) => {
    service.deleteTrip(req.params.id);
    res.status(204).send();
  });

  router.post('/:id/reset', (req, res) => {
    res.json({ data: service.resetTripSelections(req.params.id) });
  });

  // Multi-hotel per night endpoints
  router.put(
    '/:id/hotels/night',
    asyncHandler(async (req, res) => {
      const payload = z
        .object({
          nightNumber: z.number().int().min(1).max(14),
          hotelId: z.string().nullable(),
          rooms: z.number().int().min(1).max(15).optional(),
        })
        .parse(req.body);
      res.json({ data: service.setHotelForNight(req.params.id, payload.nightNumber, payload.hotelId, payload.rooms) });
    }),
  );

  router.put(
    '/:id/hotels/all',
    asyncHandler(async (req, res) => {
      const payload = z
        .object({
          hotelId: z.string().nullable(),
          rooms: z.number().int().min(1).max(15).optional(),
        })
        .parse(req.body);
      res.json({ data: service.setHotelForAllNights(req.params.id, payload.hotelId, payload.rooms) });
    }),
  );

  router.delete('/:id/hotels/:hotelId', (req, res) => {
    res.json({ data: service.clearHotelFromTrip(req.params.id, req.params.hotelId) });
  });

  // Itinerary endpoints
  router.post(
    '/:id/itinerary',
    asyncHandler(async (req, res) => {
      const payload = addItinSchema.parse(req.body);
      res.status(201).json({ data: service.addItineraryItem(req.params.id, payload) });
    }),
  );

  router.patch(
    '/:id/itinerary/:itemId',
    asyncHandler(async (req, res) => {
      const payload = updateItinSchema.parse(req.body);
      res.json({ data: service.updateItineraryItem(req.params.id, req.params.itemId, payload) });
    }),
  );

  router.post(
    '/:id/itinerary/days/:dayNumber/reorder',
    asyncHandler(async (req, res) => {
      const payload = reorderSchema.parse(req.body);
      const dayNumber = Math.max(1, Number(req.params.dayNumber) || 1);
      res.json({ data: service.reorderDay(req.params.id, dayNumber, payload.orderedIds) });
    }),
  );

  router.delete('/:id/itinerary/:itemId', (req, res) => {
    res.json({ data: service.deleteItineraryItem(req.params.id, req.params.itemId) });
  });

  // Schedule check-in ("Sudah sampai") persistence
  router.put(
    '/:id/checkins',
    asyncHandler(async (req, res) => {
      const payload = z
        .object({
          stopKey: z.string().min(1).max(160),
          checked: z.boolean(),
        })
        .parse(req.body);
      res.json({ data: service.setStopChecked(req.params.id, payload.stopKey, payload.checked) });
    }),
  );

  // Budget overrides & custom lines
  router.put(
    '/:id/budget/override',
    asyncHandler(async (req, res) => {
      const payload = overrideSchema.parse(req.body);
      res.json({
        data: service.upsertBudgetOverride(req.params.id, payload.lineKey, {
          overrideUnitPrice: payload.overrideUnitPrice,
          overrideQty: payload.overrideQty,
          notes: payload.notes,
        }),
      });
    }),
  );

  router.delete('/:id/budget/override', (req, res) => {
    const lineKey = typeof req.query.lineKey === 'string' ? req.query.lineKey : '';
    res.json({ data: service.deleteBudgetOverride(req.params.id, lineKey) });
  });

  router.post(
    '/:id/budget/custom',
    asyncHandler(async (req, res) => {
      const payload = customBudgetSchema.parse(req.body);
      res.status(201).json({ data: service.addCustomBudgetItem(req.params.id, payload) });
    }),
  );

  router.patch(
    '/:id/budget/custom/:itemId',
    asyncHandler(async (req, res) => {
      const payload = updateCustomBudgetSchema.parse(req.body);
      res.json({ data: service.updateCustomBudgetItem(req.params.id, req.params.itemId, payload) });
    }),
  );

  router.delete('/:id/budget/custom/:itemId', (req, res) => {
    res.json({ data: service.deleteCustomBudgetItem(req.params.id, req.params.itemId) });
  });

  return router;
}
