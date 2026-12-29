import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../shared/errors.js';
import type { CatalogService } from './catalog.service.js';

const updateDestPriceSchema = z.object({
  htmWeekday: z.number().int().min(0).max(10000000).optional(),
  htmWeekend: z.number().int().min(0).max(10000000).optional(),
  htmChildWeekday: z.number().int().min(0).max(10000000).optional(),
  htmChildWeekend: z.number().int().min(0).max(10000000).optional(),
  parkingCar: z.number().int().min(0).max(500000).optional(),
  note: z.string().max(300).optional(),
  sourceName: z.string().max(120).optional(),
});

export function createCatalogRouter(service: CatalogService): Router {
  const router = Router();

  router.get('/cities', (_req, res) => {
    res.json({ data: service.getCities() });
  });

  router.get('/destinations', (req, res) => {
    const data = service.getDestinations({
      cityId: typeof req.query.cityId === 'string' ? req.query.cityId : undefined,
      zone: typeof req.query.zone === 'string' ? req.query.zone : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    res.json({ data });
  });

  router.get('/destinations/:id', (req, res) => {
    res.json({ data: service.getDestination(req.params.id) });
  });

  router.patch(
    '/destinations/:id/price',
    asyncHandler(async (req, res) => {
      const payload = updateDestPriceSchema.parse(req.body);
      res.json({ data: service.updateDestinationPrice(req.params.id, payload) });
    }),
  );

  router.get('/trains', (req, res) => {
    const data = service.getTrains({
      destCityId: typeof req.query.destCityId === 'string' ? req.query.destCityId : undefined,
      originCity: typeof req.query.originCity === 'string' ? req.query.originCity : undefined,
      trainClass: typeof req.query.trainClass === 'string' ? req.query.trainClass : undefined,
    });
    res.json({ data });
  });

  router.get('/hotels', (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    res.json({ data: service.getHotels(cityId) });
  });

  router.get('/dining', (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    const zone = typeof req.query.zone === 'string' ? req.query.zone : undefined;
    res.json({ data: service.getDining(cityId, zone) });
  });

  router.get('/transport', (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    res.json({ data: service.getTransport(cityId) });
  });

  return router;
}
