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

const allDests = [...DESTINATIONS, ...EXTRA_JOGJA_DESTINATIONS];
const allHotels = [...HOTELS, ...EXTRA_JOGJA_HOTELS];
const allDining = [...DINING_SPOTS, ...EXTRA_JOGJA_DINING];

fs.mkdirSync('src/data', { recursive: true });
const out = [
  '// Auto-generated standalone browser catalog for Vercel SPA + Supabase Cloud sync.',
  '// Re-run: npx tsx scripts/generate-catalog.ts',
  "import type { City, Destination, DiningSpot, Hotel, TrainTicket, TransportOption } from '../lib/types';",
  '',
  `export const SEED_CITIES: City[] = ${JSON.stringify(CITIES)};`,
  '',
  `export const SEED_DESTINATIONS: Destination[] = ${JSON.stringify(allDests)};`,
  '',
  `export const SEED_TRAINS: TrainTicket[] = ${JSON.stringify(TRAIN_TICKETS)};`,
  '',
  `export const SEED_HOTELS: Hotel[] = ${JSON.stringify(allHotels)};`,
  '',
  `export const SEED_DINING: DiningSpot[] = ${JSON.stringify(allDining)};`,
  '',
  `export const SEED_TRANSPORT: TransportOption[] = ${JSON.stringify(TRANSPORT_OPTIONS)};`,
  '',
].join('\n');

fs.writeFileSync('src/data/catalogData.ts', out, 'utf8');
console.log(
  `GENERATED: ${allDests.length} dests, ${allHotels.length} hotels, ${TRAIN_TICKETS.length} trains, ${allDining.length} dining, ${TRANSPORT_OPTIONS.length} transport`,
);
