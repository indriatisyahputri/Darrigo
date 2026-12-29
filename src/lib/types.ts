export type NavTab =
  | 'overview'
  | 'destinations'
  | 'trains'
  | 'itinerary'
  | 'stay'
  | 'budget'
  | 'pricing';

export interface ZoneMeta {
  id: string;
  label: string;
  desc: string;
  color: string;
}

export interface City {
  id: string;
  name: string;
  province: string;
  code: string;
  stationName: string;
  stationCode: string;
  coverImage: string;
  summary: string;
  zones: ZoneMeta[];
}

export interface Destination {
  id: string;
  cityId: string;
  name: string;
  slug: string;
  zone: string;
  category: string;
  imageUrl: string;
  shortDesc: string;
  description: string;
  address: string;
  openHours: string;
  recommendedDurationMin: number;
  familyScore: number;
  facilities: string[];
  tips: string[];
  htmWeekday: number;
  htmWeekend: number;
  htmChildWeekday: number;
  htmChildWeekend: number;
  htmForeigner: number;
  parkingCar: number;
  pricingUnit: 'per_person' | 'per_jeep_4' | 'free';
  priceNotes: string;
  sourceName: string;
  sourceUrl: string;
  priceStatus: 'verified' | 'estimated' | 'override';
  lastVerifiedAt: string;
  mapX: number;
  mapY: number;
}

export interface TrainTicket {
  id: string;
  originCity: string;
  originStation: string;
  originCode: string;
  destCityId: string;
  destStation: string;
  destCode: string;
  trainName: string;
  trainClass: string;
  departTime: string;
  arriveTime: string;
  durationMin: number;
  priceMin: number;
  priceMax: number;
  defaultPrice: number;
  facilities: string[];
  notes: string;
  sourceName: string;
  sourceUrl: string;
  priceStatus: string;
  lastVerifiedAt: string;
}

export interface Hotel {
  id: string;
  cityId: string;
  name: string;
  stars: number;
  area: string;
  zone: string;
  pricePerNight: number;
  priceRangeLabel: string;
  familyHighlights: string[];
  breakfastIncluded: boolean;
  distanceNote: string;
  imageUrl: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
}

export interface DiningSpot {
  id: string;
  cityId: string;
  name: string;
  zone: string;
  cuisine: string;
  avgPricePerPerson: number;
  priceRangeLabel: string;
  signatureDishes: string[];
  openHours: string;
  familyTips: string;
  imageUrl: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
}

export interface TransportOption {
  id: string;
  cityId: string;
  name: string;
  provider: string;
  unitType: string;
  unitLabel: string;
  defaultPrice: number;
  priceRangeLabel: string;
  includes: string[];
  excludes: string[];
  recommendedFor: string;
  sourceName: string;
  sourceUrl: string;
  lastVerifiedAt: string;
}

export type BudgetCategory = 'kereta' | 'transport' | 'hotel' | 'htm' | 'kuliner' | 'lainnya';

export interface BudgetLine {
  lineKey: string;
  category: BudgetCategory;
  title: string;
  subtitle: string;
  qty: number;
  defaultQty: number;
  unitLabel: string;
  unitPrice: number;
  referenceUnitPrice: number;
  subtotal: number;
  isEdited: boolean;
  isCustom: boolean;
  customItemId?: string;
  sourceName?: string;
  sourceUrl?: string;
  lastVerifiedAt?: string;
  notes: string;
}

export interface ItineraryItem {
  id: string;
  tripId: string;
  dayNumber: number;
  slot: 'pagi' | 'siang' | 'sore' | 'malam';
  sortOrder: number;
  itemType: 'destination' | 'dining' | 'transport' | 'custom';
  refId: string | null;
  title: string;
  zone: string;
  startTime: string;
  durationMin: number;
  estimatedTransportCost: number;
  notes: string;
}

export interface DaySummary {
  dayNumber: number;
  stopsCount: number;
  zones: string[];
  primaryZone: string;
  totalDurationMin: number;
  transportCost: number;
  warnings: string[];
}

export interface Trip {
  id: string;
  title: string;
  cityId: string;
  originCity: string;
  startDate: string;
  daysCount: number;
  nightsCount: number;
  adults: number;
  children: number;
  isWeekendPricing: boolean;
  budgetCap: number;
  outboundTrainId: string | null;
  returnTrainId: string | null;
  hotelId: string | null;
  hotelRooms: number;
  transportOptionId: string | null;
  transportDays: number | null;
  useGocarStation: boolean;
  gocarOriginLabel: string;
  gocarStationPrice: number;
  gocarStationRoundtrip: boolean;
  useTrain: boolean;
  useCarRental: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TripSummary extends Trip {
  cityName: string;
  cityCover: string;
  totalBudget: number;
  itineraryCount: number;
}

export interface HotelNight {
  nightNumber: number;
  hotelId: string;
  rooms: number;
  hotel: Hotel | null;
}

export interface ActualExpense {
  id: string;
  tripId: string;
  stopKey: string | null;
  dayNumber: number;
  category: BudgetCategory;
  title: string;
  amount: number;
  notes: string;
  paidBy: string;
  spentAt: string;
}

export interface TripDetail {
  trip: Trip;
  selectedOutboundTrain: TrainTicket | null;
  selectedReturnTrain: TrainTicket | null;
  selectedHotel: Hotel | null;
  hotelNights: HotelNight[];
  selectedTransport: TransportOption | null;
  itinerary: ItineraryItem[];
  checkedStopKeys: string[];
  actualExpenses: ActualExpense[];
  daySummaries: DaySummary[];
  budgetLines: BudgetLine[];
  budgetSummary: {
    total: number;
    perPerson: number;
    byCategory: Record<BudgetCategory, number>;
    overBudgetAmount: number;
    remainingBudget: number;
    editedCount: number;
  };
  catalogStats: {
    destinationCount: number;
    selectedDestinationCount: number;
    selectedDiningCount: number;
  };
}

export interface PricingItem {
  entityType: 'destination' | 'train' | 'hotel' | 'dining' | 'transport';
  id: string;
  name: string;
  category: string;
  currentPrice: number;
  weekendPrice: number | null;
  unitLabel: string;
  sourceName: string;
  sourceUrl: string;
  priceStatus: string;
  lastVerifiedAt: string;
  notes: string;
}

export interface PriceHistoryEntry {
  id: string;
  entityType: string;
  entityId: string;
  entityName: string;
  fieldName: string;
  oldPrice: number;
  newPrice: number;
  sourceName: string;
  sourceUrl: string;
  checkMode: string;
  note: string;
  createdAt: string;
}

export interface PricingOverview {
  items: PricingItem[];
  history: PriceHistoryEntry[];
  counts: {
    verified: number;
    estimated: number;
    override: number;
  };
}

export interface LiveCheckResult {
  checkedAt: string;
  reachableCount: number;
  totalCount: number;
  note: string;
  checks: {
    name: string;
    url: string;
    reachable: boolean;
    httpStatus: number | null;
    latencyMs: number;
    message: string;
  }[];
}
