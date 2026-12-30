import fs from 'node:fs';
import {
  CITIES,
  DESTINATIONS,
  DINING_SPOTS,
  HOTELS,
  TRAIN_TICKETS,
  TRANSPORT_OPTIONS,
} from '../server/shared/seedData.js';
import { EXTRA_JOGJA_DESTINATIONS } from '../server/shared/extraJogjaDestinations.js';
import { EXTRA_JOGJA_HOTELS } from '../server/shared/extraJogjaHotels.js';
import { EXTRA_JOGJA_DINING } from '../server/shared/extraJogjaDining.js';
import {
  BOGOR_CITY,
  BOGOR_DESTINATIONS,
  BOGOR_DINING,
  BOGOR_HOTELS,
  BOGOR_TRANSPORT,
} from '../server/shared/bogorCatalog.js';
import { EXTRA_STAYS } from '../server/shared/extraStays.js';

const allCities = [...CITIES, BOGOR_CITY];
const allDests = [...DESTINATIONS, ...EXTRA_JOGJA_DESTINATIONS, ...BOGOR_DESTINATIONS];
const allHotels = [...HOTELS, ...EXTRA_JOGJA_HOTELS, ...BOGOR_HOTELS, ...EXTRA_STAYS];
const allDining = [...DINING_SPOTS, ...EXTRA_JOGJA_DINING, ...BOGOR_DINING];
const allTransport = [...TRANSPORT_OPTIONS, ...BOGOR_TRANSPORT];

fs.mkdirSync('src/data', { recursive: true });
const out = [
  '// Auto-generated standalone browser catalog for Vercel SPA + Supabase Cloud sync.',
  '// Re-run: npx tsx scripts/generate-catalog.ts',
  "import type { City, Destination, DiningSpot, Hotel, TrainTicket, TransportOption } from '../lib/types';",
  '',
  `export const SEED_CITIES: City[] = ${JSON.stringify(allCities)};`,
  '',
  `export const SEED_DESTINATIONS: Destination[] = ${JSON.stringify(allDests)};`,
  '',
  `export const SEED_TRAINS: TrainTicket[] = ${JSON.stringify(TRAIN_TICKETS)};`,
  '',
  `export const SEED_HOTELS: Hotel[] = ${JSON.stringify(allHotels)};`,
  '',
  `export const SEED_DINING: DiningSpot[] = ${JSON.stringify(allDining)};`,
  '',
  `export const SEED_TRANSPORT: TransportOption[] = ${JSON.stringify(allTransport)};`,
  '',
].join('\n');

fs.writeFileSync('src/data/catalogData.ts', out, 'utf8');
console.log(
  `GENERATED: ${allCities.length} cities, ${allDests.length} dests, ${allHotels.length} hotels, ${TRAIN_TICKETS.length} trains, ${allDining.length} dining, ${allTransport.length} transport`,
);
