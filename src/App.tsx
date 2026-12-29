import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Cloud,
  CloudOff,
  Compass,
  KeyRound,
  LogOut,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  TrainFront,
  Wallet,
} from 'lucide-react';
import { api, setApiHouseholdId } from './lib/api';
import { RL_REALTIME_TABLES, resolveHouseholdForUser, supabase, type HouseholdInfo } from './lib/supabase';
import type {
  BudgetCategory,
  BudgetLine,
  City,
  Destination,
  DiningSpot,
  Hotel,
  LiveCheckResult,
  PricingOverview,
  TrainTicket,
  TransportOption,
  TripDetail,
  TripSummary,
} from './lib/types';
import { formatRp } from './lib/format';
import { IllustratedTripMap, type MapPinItem } from './components/IllustratedTripMap';
import { StepBudgetSummary, StepSetup, StepTransport } from './components/WizardSteps';
import { StepSchedule } from './components/StepSchedule';
import { StepFinalMap } from './components/StepFinalMap';
import { SimplePriceModal } from './components/SimplePriceModal';
import { CreateTripModal } from './components/CreateTripModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { PinLoginGate } from './components/PinLoginGate';
import { ChangePinModal } from './components/ChangePinModal';

const STEPS = [
  { id: 1, label: 'Rencana', short: '1. Rencana', icon: Compass },
  { id: 2, label: 'Transport', short: '2. Transport', icon: TrainFront },
  { id: 3, label: 'Peta Pilihan', short: '3. Peta Pilihan', icon: MapPin },
  { id: 4, label: 'Total Budget', short: '4. Total Budget', icon: Wallet },
  { id: 5, label: 'Jadwal Rute', short: '5. Jadwal Rute', icon: CalendarClock },
  { id: 6, label: 'Peta Akhir', short: '6. Peta Akhir', icon: MapIcon },
];

export default function App() {
  const [step, setStep] = useState(1);
  const [cities, setCities] = useState<City[]>([]);
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [tripDetail, setTripDetail] = useState<TripDetail | null>(null);

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [trains, setTrains] = useState<TrainTicket[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [diningSpots, setDiningSpots] = useState<DiningSpot[]>([]);
  const [transportOptions, setTransportOptions] = useState<TransportOption[]>([]);
  const [pricingOverview, setPricingOverview] = useState<PricingOverview | null>(null);
  const [liveCheck, setLiveCheck] = useState<LiveCheckResult | null>(null);
  const [checkingLive, setCheckingLive] = useState(false);

  const [showPriceModal, setShowPriceModal] = useState(false);
  const [showCreateTrip, setShowCreateTrip] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TripSummary | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showChangePin, setShowChangePin] = useState(false);
  const [activeDay, setActiveDay] = useState(1);
  const [activeNight, setActiveNight] = useState(1);
  const [quickEditItem, setQuickEditItem] = useState<{ item: MapPinItem; mode: 'destinations' | 'hotels' | 'dining'; price: number } | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [household, setHousehold] = useState<HouseholdInfo | null>(null);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'offline'>('synced');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeTripIdRef = useRef<string | null>(null);
  activeTripIdRef.current = tripDetail?.trip.id ?? null;

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2800);
  }, []);

  const loadCityCatalog = useCallback(async (cityId: string) => {
    const [dests, trs, htls, din, trp, prc] = await Promise.all([
      api.getDestinations({ cityId }),
      api.getTrains({ destCityId: cityId }),
      api.getHotels(cityId),
      api.getDining(cityId),
      api.getTransport(cityId),
      api.getPricingOverview(cityId),
    ]);
    setDestinations(dests);
    setTrains(trs);
    setHotels(htls);
    setDiningSpots(din);
    setTransportOptions(trp);
    setPricingOverview(prc);
  }, []);

  const refreshTripsList = useCallback(async () => {
    const list = await api.listTrips();
    setTrips(list);
    return list;
  }, []);

  const loadTrip = useCallback(
    async (tripId: string) => {
      const detail = await api.getTrip(tripId);
      setTripDetail(detail);
      await loadCityCatalog(detail.trip.cityId);
    },
    [loadCityCatalog],
  );

  const bootstrapAuthenticatedApp = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: sessData } = await supabase.auth.getSession();
      const user = sessData?.session?.user;
      if (!user) {
        setApiHouseholdId(null);
        setHousehold(null);
        setAuthReady(true);
        setLoading(false);
        return;
      }

      const info = await resolveHouseholdForUser(user.id);
      setApiHouseholdId(info.householdId);
      setHousehold(info);
      setAuthReady(true);

      const [cityList, tripList] = await Promise.all([api.getCities(), api.listTrips()]);
      setCities(cityList);
      setTrips(tripList);
      if (tripList.length > 0) {
        await loadTrip(tripList[0].id);
      } else {
        const created = await api.createTrip({
          title: 'Rencana 1 — Tour Jogja Keluarga',
          cityId: 'yogyakarta',
          originCity: 'Jakarta',
          startDate: '2027-01-14',
          daysCount: 4,
          nightsCount: 3,
          adults: 2,
          children: 2,
          isWeekendPricing: false,
          budgetCap: 14000000,
        });
        setTripDetail(created);
        await refreshTripsList();
        await loadCityCatalog(created.trip.cityId);
      }
      setSyncStatus(navigator.onLine ? 'synced' : 'offline');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal terhubung ke Supabase Cloud.');
    } finally {
      setAuthReady(true);
      setLoading(false);
    }
  }, [loadTrip, refreshTripsList, loadCityCatalog]);

  useEffect(() => {
    void bootstrapAuthenticatedApp();
    const onOnline = () => setSyncStatus('synced');
    const onOffline = () => setSyncStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [bootstrapAuthenticatedApp]);

  // Real-time cloud sync across iPhone 11, iPhone 11 Pro, & Laptop
  useEffect(() => {
    if (!household?.householdId) return;
    let pullTimer: ReturnType<typeof setTimeout> | null = null;
    const channel = supabase.channel(`rl-sync-${household.householdId}`);

    RL_REALTIME_TABLES.forEach((table) => {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `household_id=eq.${household.householdId}` },
        () => {
          if (pullTimer) clearTimeout(pullTimer);
          pullTimer = setTimeout(async () => {
            try {
              const list = await api.listTrips();
              setTrips(list);
              const curId = activeTripIdRef.current || list[0]?.id;
              if (curId) {
                const detail = await api.getTrip(curId);
                setTripDetail(detail);
                await loadCityCatalog(detail.trip.cityId);
              }
              setSyncStatus('synced');
            } catch {
              // keep current UI state silently on flaky mobile signal
            }
          }, 350);
        },
      );
    });

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') setSyncStatus('synced');
    });

    return () => {
      if (pullTimer) clearTimeout(pullTimer);
      void supabase.removeChannel(channel);
    };
  }, [household?.householdId, loadCityCatalog]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setApiHouseholdId(null);
    setHousehold(null);
    setTripDetail(null);
    setTrips([]);
  };

  const syncAfterMutation = useCallback(
    async (updated: TripDetail, msg?: string) => {
      setSyncStatus('syncing');
      setTripDetail(updated);
      await refreshTripsList();
      setSyncStatus(navigator.onLine ? 'synced' : 'offline');
      if (msg) notify(msg);
    },
    [refreshTripsList, notify],
  );

  const handleUpdateTrip = async (patch: Record<string, unknown>, msg?: string) => {
    if (!tripDetail) return;
    const updated = await api.updateTrip(tripDetail.trip.id, patch);
    await syncAfterMutation(updated, msg);
  };

  // Toggle destination on the illustrated map for the currently active Day (Hari 1, Hari 2, dst.)
  const handleToggleDestination = async (destId: string) => {
    if (!tripDetail) return;
    const boundedDay = Math.max(1, Math.min(tripDetail.trip.daysCount, activeDay));
    const existing = tripDetail.itinerary.find((i) => i.itemType === 'destination' && i.refId === destId);
    if (existing) {
      if (existing.dayNumber === boundedDay) {
        const updated = await api.deleteItineraryItem(tripDetail.trip.id, existing.id);
        await syncAfterMutation(updated, `${existing.title} dihapus dari Hari ${boundedDay}.`);
      } else {
        const updated = await api.updateItineraryItem(tripDetail.trip.id, existing.id, { dayNumber: boundedDay });
        await syncAfterMutation(updated, `${existing.title} dipindahkan ke Hari ${boundedDay}.`);
      }
      return;
    }
    const dest = destinations.find((d) => d.id === destId);
    if (!dest) return;
    const slot = dest.category === 'Belanja' || dest.id.includes('ratu-boko') ? 'sore' : 'pagi';
    const updated = await api.addItineraryItem(tripDetail.trip.id, {
      dayNumber: boundedDay,
      slot,
      itemType: 'destination',
      refId: dest.id,
      estimatedTransportCost: dest.zone === 'pusat' ? 25000 : 0,
    });
    await syncAfterMutation(updated, `${dest.name} masuk ke Hari ${boundedDay}.`);
  };

  // Toggle hotel on the illustrated map for the currently selected night!
  // Supports staying at different hotels per night OR the same hotel across multiple nights.
  const handleToggleHotel = async (hotelId: string) => {
    if (!tripDetail) return;
    const h = hotels.find((x) => x.id === hotelId);
    const boundedNight = Math.max(1, Math.min(Math.max(1, tripDetail.trip.nightsCount), activeNight));
    const currentForNight = tripDetail.hotelNights.find((hn) => hn.nightNumber === boundedNight);

    if (currentForNight?.hotelId === hotelId) {
      const updated = await api.setHotelForNight(tripDetail.trip.id, {
        nightNumber: boundedNight,
        hotelId: null,
      });
      await syncAfterMutation(updated, `${h?.name || 'Hotel'} dibatalkan dari Malam ${boundedNight}.`);
    } else {
      const updated = await api.setHotelForNight(tripDetail.trip.id, {
        nightNumber: boundedNight,
        hotelId,
        rooms: tripDetail.trip.hotelRooms,
      });
      await syncAfterMutation(updated, `${h?.name || 'Hotel'} dipilih untuk Malam ${boundedNight}.`);
    }
  };

  // Toggle dining spot on the illustrated map for the currently active Day
  const handleToggleDining = async (diningId: string) => {
    if (!tripDetail) return;
    const boundedDay = Math.max(1, Math.min(tripDetail.trip.daysCount, activeDay));
    const existing = tripDetail.itinerary.find((i) => i.itemType === 'dining' && i.refId === diningId);
    if (existing) {
      if (existing.dayNumber === boundedDay) {
        const updated = await api.deleteItineraryItem(tripDetail.trip.id, existing.id);
        await syncAfterMutation(updated, `${existing.title} dihapus dari Hari ${boundedDay}.`);
      } else {
        const updated = await api.updateItineraryItem(tripDetail.trip.id, existing.id, { dayNumber: boundedDay });
        await syncAfterMutation(updated, `${existing.title} dipindahkan ke Hari ${boundedDay}.`);
      }
      return;
    }
    const spot = diningSpots.find((d) => d.id === diningId);
    if (!spot) return;
    const updated = await api.addItineraryItem(tripDetail.trip.id, {
      dayNumber: boundedDay,
      slot: spot.id.includes('klothok') ? 'pagi' : spot.id.includes('bakmi') || spot.id.includes('joss') ? 'malam' : 'siang',
      itemType: 'dining',
      refId: spot.id,
      estimatedTransportCost: spot.zone === 'pusat' ? 20000 : 0,
    });
    await syncAfterMutation(updated, `${spot.name} masuk ke Hari ${boundedDay}.`);
  };

  // Cancel any linked line straight from the Budget Summary step!
  const handleCancelLinkedBudgetLine = async (line: BudgetLine) => {
    if (!tripDetail) return;
    if (line.lineKey === 'transport-gocar-station') {
      await handleUpdateTrip({ useGocarStation: false }, 'GoCar stasiun dibatalkan.');
    } else if (line.lineKey.startsWith('train-out:') || line.lineKey.startsWith('train-ret:')) {
      await handleUpdateTrip(
        line.lineKey.startsWith('train-out:') ? { outboundTrainId: null } : { returnTrainId: null },
        `${line.title} dibatalkan.`,
      );
    } else if (line.lineKey.startsWith('transport-pkg:')) {
      await handleUpdateTrip({ useCarRental: false }, 'Sewa mobil dibatalkan.');
    } else if (line.lineKey.startsWith('hotel:')) {
      const hId = line.lineKey.split(':')[1];
      const updated = await api.removeHotelFromTrip(tripDetail.trip.id, hId);
      await syncAfterMutation(updated, `${line.title} dibatalkan.`);
    } else if (line.lineKey.startsWith('htm-adult:') || line.lineKey.startsWith('htm-child:') || line.lineKey.startsWith('htm:')) {
      const destId = line.lineKey.split(':')[1];
      const stop = tripDetail.itinerary.find((i) => i.itemType === 'destination' && i.refId === destId);
      if (stop) {
        const updated = await api.deleteItineraryItem(tripDetail.trip.id, stop.id);
        await syncAfterMutation(updated, `${stop.title} dibatalkan dari rencana.`);
      }
    } else if (line.lineKey.startsWith('dining:')) {
      const diningId = line.lineKey.split(':')[1];
      const stop = tripDetail.itinerary.find((i) => i.itemType === 'dining' && i.refId === diningId);
      if (stop) {
        const updated = await api.deleteItineraryItem(tripDetail.trip.id, stop.id);
        await syncAfterMutation(updated, `${stop.title} dibatalkan dari rencana.`);
      }
    } else {
      await api.saveBudgetOverride(tripDetail.trip.id, { lineKey: line.lineKey, overrideUnitPrice: 0 });
      const refreshed = await api.getTrip(tripDetail.trip.id);
      await syncAfterMutation(refreshed, `${line.title} di-nolkan.`);
    }
  };

  const handleUpdateCatalogPrice = async (payload: {
    entityType: 'destination' | 'train' | 'hotel' | 'dining' | 'transport';
    id: string;
    newPrice: number;
    weekendPrice?: number;
  }) => {
    await api.updateCatalogPrice(payload);
    if (tripDetail) {
      await loadCityCatalog(tripDetail.trip.cityId);
      const refreshed = await api.getTrip(tripDetail.trip.id);
      await syncAfterMutation(refreshed, 'Harga terbaru disimpan & total dihitung ulang.');
    }
  };

  const handleRunLiveCheck = async () => {
    setCheckingLive(true);
    try {
      const res = await api.runLiveCheck();
      setLiveCheck(res);
      if (tripDetail) {
        setPricingOverview(await api.getPricingOverview(tripDetail.trip.cityId));
      }
      notify(`Cek selesai: ${res.reachableCount}/${res.totalCount} portal resmi aktif.`);
    } finally {
      setCheckingLive(false);
    }
  };

  const handleToggleCheckin = async (stopKey: string, checked: boolean) => {
    if (!tripDetail) return;
    const updated = await api.setStopChecked(tripDetail.trip.id, { stopKey, checked });
    setTripDetail(updated);
    notify(checked ? 'Ditandai sudah sampai!' : 'Tanda sudah sampai dibatalkan.');
  };

  if (!authReady || (household && loading)) {
    return (
      <div className="ios-safe-top ios-safe-bottom flex min-h-[100dvh] items-center justify-center bg-[#f4ece0] p-6">
        <div className="w-full max-w-sm rounded-xl border border-[#d8c7ae] bg-[#fffcf7] p-6 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#d8c7ae] border-t-[#563522]" />
          <p className="mt-3 text-sm font-semibold text-[#543d2d]">Menghubungkan ke cloud keluarga...</p>
        </div>
      </div>
    );
  }

  if (!household) {
    return <PinLoginGate onAuthenticated={bootstrapAuthenticatedApp} />;
  }

  if (error || !tripDetail) {
    return (
      <div className="ios-safe-top ios-safe-bottom flex min-h-[100dvh] items-center justify-center bg-[#f4ece0] p-6">
        <div className="w-full max-w-md rounded-xl border border-[#d8c7ae] bg-[#fffcf7] p-6">
          <h1 className="text-lg font-extrabold text-[#2b1b12]">Belum Bisa Memuat Aplikasi</h1>
          <p className="mt-2 text-sm text-[#6b5847]">{error || 'Belum ada rencana tersimpan.'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void bootstrapAuthenticatedApp()}
              className="cursor-pointer rounded bg-[#563522] px-4 py-2 text-sm font-bold text-white"
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={() => setShowChangePin(true)}
              className="cursor-pointer rounded border border-[#8e6749] bg-[#462a1a] p-1.5 text-[#f5e7d3] hover:bg-[#3b2214]"
              title="Ganti PIN Keluarga"
              aria-label="Ganti PIN Keluarga"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="cursor-pointer rounded border border-[#d8c7ae] px-4 py-2 text-sm font-bold text-[#563522]"
            >
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeCity = cities.find((c) => c.id === tripDetail.trip.cityId) || cities[0];
  const selectedDestIds = new Set(
    tripDetail.itinerary.filter((i) => i.itemType === 'destination' && i.refId).map((i) => i.refId as string),
  );
  const selectedHotelIds = new Set(tripDetail.hotelNights.map((hn) => hn.hotelId));
  const selectedDiningIds = new Set(
    tripDetail.itinerary.filter((i) => i.itemType === 'dining' && i.refId).map((i) => i.refId as string),
  );

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#f4ece0] text-[#2b1b12]">
      {/* Simple Warm Brown Top Bar (iPhone 11 / 11 Pro notch safe) */}
      <header className="ios-safe-top-header sticky top-0 z-30 border-b border-[#c9b495] bg-[#563522] text-[#fffcf7] shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src="/apple-touch-icon.png?v=2"
              alt="Darrigo"
              className="h-8 w-8 shrink-0 rounded-lg shadow-sm ring-1 ring-[#cbb492]/60 sm:h-9 sm:w-9"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold leading-tight sm:text-base">
                Darrigo · {tripDetail.trip.title}
              </p>
              <div className="flex items-center gap-1.5 text-[10px] text-[#e8d5bd] sm:text-[11px]">
                <span className="truncate">
                  {activeCity?.name} · {tripDetail.trip.daysCount}H{tripDetail.trip.nightsCount}M
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className="inline-flex shrink-0 items-center gap-1 font-semibold"
                  title={syncStatus === 'synced' ? 'Tersinkron real-time ke Supabase Cloud' : syncStatus === 'syncing' ? 'Menyimpan...' : 'Offline'}
                >
                  {syncStatus === 'offline' ? (
                    <CloudOff className="h-3 w-3 text-[#d8c7ae]" />
                  ) : (
                    <Cloud className={`h-3 w-3 ${syncStatus === 'synced' ? 'text-[#a3d49b]' : 'text-[#f3d1a1]'}`} />
                  )}
                  <span className="hidden sm:inline">
                    {syncStatus === 'synced' ? 'Tersinkron' : syncStatus === 'syncing' ? 'Menyimpan...' : 'Offline'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowPriceModal(true)}
              className="hidden cursor-pointer items-center gap-1.5 rounded border border-[#8e6749] bg-[#462a1a] px-3 py-1.5 text-xs font-semibold text-[#f5e7d3] hover:bg-[#3b2214] md:inline-flex"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Update Harga
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="num-tabular cursor-pointer rounded bg-[#faf3e3] px-2.5 py-1.5 text-[11px] font-extrabold text-[#4e3220] hover:bg-white sm:px-3 sm:text-sm"
            >
              {formatRp(tripDetail.budgetSummary.total)}
            </button>
            <button
              type="button"
              onClick={() => setShowChangePin(true)}
              className="cursor-pointer rounded border border-[#8e6749] bg-[#462a1a] p-1.5 text-[#f5e7d3] hover:bg-[#3b2214]"
              title="Ganti PIN Keluarga"
              aria-label="Ganti PIN Keluarga"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="cursor-pointer rounded border border-[#8e6749] bg-[#462a1a] p-1.5 text-[#f5e7d3] hover:bg-[#3b2214]"
              title={`Keluar (${household.displayName})`}
              aria-label={`Keluar dari akun ${household.displayName}`}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Horizontal 6-Step Progress Bar (thumb-scrollable on iPhone 11 / 11 Pro) */}
        <div className="border-t border-[#6e472f] bg-[#ebe0cf]">
          <div className="hide-scrollbar ios-scroll mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2.5 py-1.5 sm:px-3 sm:py-2">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const active = step === s.id;
              const passed = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#563522] text-[#fffcf7] shadow-sm'
                      : passed
                        ? 'bg-[#e6efe2] text-[#3e6247] hover:bg-[#d8e6d1]'
                        : 'text-[#543d2d] hover:bg-[#dfd0b8]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{s.short}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Centered Step Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 pb-32 sm:px-4 sm:py-6 sm:pb-24">
        {step === 1 && (
          <StepSetup
            trips={trips}
            cities={cities}
            tripDetail={tripDetail}
            onSelectTrip={loadTrip}
            onOpenNewTrip={() => setShowCreateTrip(true)}
            onDeleteTrip={setDeleteTarget}
            onRequestReset={() => setShowResetConfirm(true)}
            onUpdateTrip={handleUpdateTrip}
          />
        )}

        {step === 2 && (
          <StepTransport
            tripDetail={tripDetail}
            trains={trains}
            transportOptions={transportOptions}
            onUpdateTrip={handleUpdateTrip}
            onUpdateTrainPrice={(id, newPrice) =>
              handleUpdateCatalogPrice({ entityType: 'train', id, newPrice })
            }
          />
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[#2b1b12] sm:text-xl">
                Peta Pilihan — Wisata, Hotel &amp; Makan
              </h2>
              <span className="text-xs text-[#6b5847]">
                Hover ikon untuk lihat harga &amp; fasilitas · klik untuk pilih/pindah
              </span>
            </div>
            <IllustratedTripMap
              initialLayer="all"
              cityName={activeCity?.name || 'Yogyakarta'}
              stationLabel={activeCity?.stationName || 'Stasiun Tugu (YK)'}
              isWeekend={tripDetail.trip.isWeekendPricing}
              destinations={destinations}
              hotels={hotels}
              diningSpots={diningSpots}
              selectedDestIds={selectedDestIds}
              selectedHotelIds={selectedHotelIds}
              selectedDiningIds={selectedDiningIds}
              hotelNights={tripDetail.hotelNights}
              itinerary={tripDetail.itinerary}
              daysCount={tripDetail.trip.daysCount}
              nightsCount={tripDetail.trip.nightsCount}
              hotelRooms={tripDetail.trip.hotelRooms}
              onChangeHotelRooms={(rooms) =>
                handleUpdateTrip({ hotelRooms: rooms }, `Jumlah kamar diubah menjadi ${rooms}.`)
              }
              activeDay={Math.min(activeDay, Math.max(1, tripDetail.trip.daysCount))}
              activeNight={Math.min(activeNight, Math.max(1, tripDetail.trip.nightsCount))}
              onChangeActiveDay={setActiveDay}
              onChangeActiveNight={setActiveNight}
              onMoveStopDay={async (itemId, newDay) => {
                const updated = await api.updateItineraryItem(tripDetail.trip.id, itemId, { dayNumber: newDay });
                await syncAfterMutation(updated, `Dipindahkan ke Hari ${newDay}.`);
              }}
              onApplyHotelAllNights={async (hId) => {
                const updated = await api.setHotelForAllNights(tripDetail.trip.id, {
                  hotelId: hId,
                  rooms: tripDetail.trip.hotelRooms,
                });
                const h = hotels.find((x) => x.id === hId);
                await syncAfterMutation(updated, `${h?.name || 'Hotel'} dipakai untuk semua ${tripDetail.trip.nightsCount} malam.`);
              }}
              onClearNight={async (night) => {
                const updated = await api.setHotelForNight(tripDetail.trip.id, {
                  nightNumber: night,
                  hotelId: null,
                });
                await syncAfterMutation(updated, `Hotel Malam ${night} dikosongkan.`);
              }}
              outboundTrain={tripDetail.selectedOutboundTrain}
              onToggleDestination={handleToggleDestination}
              onToggleHotel={handleToggleHotel}
              onToggleDining={handleToggleDining}
              onEditItem={(item) => {
                if (item.layer === 'destinations' && item.rawDest) {
                  setQuickEditItem({
                    item,
                    mode: 'destinations',
                    price: tripDetail.trip.isWeekendPricing ? item.rawDest.htmWeekend : item.rawDest.htmWeekday,
                  });
                } else if (item.layer === 'hotels' && item.rawHotel) {
                  setQuickEditItem({ item, mode: 'hotels', price: item.rawHotel.pricePerNight });
                } else if (item.layer === 'dining' && item.rawDining) {
                  setQuickEditItem({ item, mode: 'dining', price: item.rawDining.avgPricePerPerson });
                }
              }}
            />
          </div>
        )}

        {step === 4 && (
          <StepBudgetSummary
            tripDetail={tripDetail}
            destinations={destinations}
            diningSpots={diningSpots}
            onJumpStep={setStep}
            onRequestReset={() => setShowResetConfirm(true)}
            onSaveOverride={async (lineKey, unitPrice, qty) => {
              const updated = await api.saveBudgetOverride(tripDetail.trip.id, {
                lineKey,
                overrideUnitPrice: unitPrice,
                overrideQty: qty,
              });
              await syncAfterMutation(updated, 'Harga berhasil diubah.');
            }}
            onResetOverride={async (lineKey) => {
              const updated = await api.resetBudgetOverride(tripDetail.trip.id, lineKey);
              await syncAfterMutation(updated, 'Dikembalikan ke estimasi awal.');
            }}
            onAddCustom={async (payload: {
              category: BudgetCategory;
              title: string;
              qty: number;
              unitLabel: string;
              unitPrice: number;
            }) => {
              const updated = await api.addCustomBudgetItem(tripDetail.trip.id, payload);
              await syncAfterMutation(updated, 'Pengeluaran baru ditambahkan.');
            }}
            onUpdateCustom={async (id, patch) => {
              const updated = await api.updateCustomBudgetItem(tripDetail.trip.id, id, patch);
              await syncAfterMutation(updated, 'Pengeluaran diperbarui.');
            }}
            onDeleteCustom={async (id) => {
              const updated = await api.deleteCustomBudgetItem(tripDetail.trip.id, id);
              await syncAfterMutation(updated, 'Pengeluaran dihapus.');
            }}
            onCancelLinkedItem={handleCancelLinkedBudgetLine}
          />
        )}

        {step === 5 && (
          <StepSchedule
            tripDetail={tripDetail}
            destinations={destinations}
            diningSpots={diningSpots}
            onJumpStep={setStep}
            onUpdateStop={async (itemId, patch) => {
              const updated = await api.updateItineraryItem(tripDetail.trip.id, itemId, patch);
              await syncAfterMutation(updated, 'Jadwal & estimasi budget diperbarui otomatis.');
            }}
            onMoveStop={async (dayNumber, itemId, dir) => {
              const isEditable = (i: typeof tripDetail.itinerary[number]) =>
                !(i.itemType === 'custom' && /tiba di stasiun|check-in|gocar ke stasiun/i.test(i.title));
              const dayItems = tripDetail.itinerary
                .filter((i) => i.dayNumber === dayNumber)
                .sort((a, b) => a.sortOrder - b.sortOrder);
              const idx = dayItems.findIndex((i) => i.id === itemId);
              if (idx < 0) return;
              let swapIdx = idx + dir;
              while (swapIdx >= 0 && swapIdx < dayItems.length && !isEditable(dayItems[swapIdx])) {
                swapIdx += dir;
              }
              if (swapIdx < 0 || swapIdx >= dayItems.length) return;
              const copy = [...dayItems];
              const tmp = copy[idx];
              copy[idx] = copy[swapIdx];
              copy[swapIdx] = tmp;
              const updated = await api.reorderDay(
                tripDetail.trip.id,
                dayNumber,
                copy.map((x) => x.id),
              );
              await syncAfterMutation(updated, 'Urutan jadwal diperbarui.');
            }}
            onDeleteStop={async (itemId) => {
              const updated = await api.deleteItineraryItem(tripDetail.trip.id, itemId);
              await syncAfterMutation(updated, 'Agenda dihapus & budget dihitung ulang.');
            }}
            onToggleCheckin={handleToggleCheckin}
          />
        )}

        {step === 6 && (
          <StepFinalMap
            tripDetail={tripDetail}
            cityName={activeCity?.name || 'Yogyakarta'}
            stationLabel={activeCity?.stationName || 'Stasiun Tugu (YK)'}
            destinations={destinations}
            hotels={hotels}
            diningSpots={diningSpots}
            onToggleCheckin={handleToggleCheckin}
            onJumpStep={setStep}
          />
        )}
      </main>

      {/* Simple Sticky Bottom Wizard Footer (calibrated for iPhone Home Indicator) */}
      <footer className="ios-safe-bottom-nav fixed bottom-0 left-0 right-0 z-30 border-t border-[#c9b495] bg-[#fffcf7]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3.5 pt-2.5 sm:px-4 sm:py-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#c9b495] bg-[#fffcf7] px-3.5 py-2 text-xs font-bold text-[#563522] hover:bg-[#f0e4d4] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali
          </button>

          <div className="hidden text-center sm:block">
            <p className="text-[11px] text-[#725947]">
              Langkah {step} dari {STEPS.length} · Pilihan tersimpan otomatis
            </p>
            <p className="num-tabular text-xs font-extrabold text-[#563522]">
              Total Sementara: {formatRp(tripDetail.budgetSummary.total)}
            </p>
          </div>

          {step < 6 ? (
            <button
              type="button"
              onClick={() => {
                setStep((s) => Math.min(6, s + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-[#563522] px-4 py-2 text-xs font-bold text-white hover:bg-[#3f2617] sm:text-sm"
            >
              Lanjut: {STEPS[step].label} <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowPriceModal(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-[#3e6247] px-4 py-2 text-xs font-bold text-white hover:bg-[#2f4d36] sm:text-sm"
            >
              <RefreshCw className="h-4 w-4" /> Cek Update Harga
            </button>
          )}
        </div>
      </footer>

      {/* Quick Inline Price Edit Modal from Map Tray */}
      {quickEditItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1b12]/45 p-4"
          onClick={() => setQuickEditItem(null)}
        >
          <div
            className="w-full max-w-sm rounded-lg border-2 border-[#bca483] bg-[#fffcf7] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold text-[#2b1b12]">Ubah Harga: {quickEditItem.item.label}</h3>
            <label className="mt-3 block">
              <span className="mb-1 block text-xs text-[#6b5847]">Tarif Baru (Rp)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={quickEditItem.price}
                onChange={(e) =>
                  setQuickEditItem({ ...quickEditItem, price: Math.max(0, Number(e.target.value) || 0) })
                }
                className="num-tabular w-full rounded border border-[#563522] bg-white px-3 py-2 text-sm font-bold"
              />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickEditItem(null)}
                className="cursor-pointer rounded border border-[#d8c7ae] px-3 py-1.5 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleUpdateCatalogPrice({
                    entityType:
                      quickEditItem.mode === 'destinations'
                        ? 'destination'
                        : quickEditItem.mode === 'hotels'
                          ? 'hotel'
                          : 'dining',
                    id: quickEditItem.item.id,
                    newPrice: quickEditItem.price,
                  });
                  setQuickEditItem(null);
                }}
                className="cursor-pointer rounded bg-[#563522] px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Price Updates Modal */}
      <SimplePriceModal
        open={showPriceModal}
        overview={pricingOverview}
        liveCheck={liveCheck}
        checking={checkingLive}
        onClose={() => setShowPriceModal(false)}
        onRunCheck={handleRunLiveCheck}
        onUpdatePrice={handleUpdateCatalogPrice}
      />

      {/* Create Trip Modal */}
      <CreateTripModal
        open={showCreateTrip}
        cities={cities}
        nextNumber={trips.length + 1}
        onClose={() => setShowCreateTrip(false)}
        onCreate={async (payload) => {
          const created = await api.createTrip(payload);
          await refreshTripsList();
          setTripDetail(created);
          await loadCityCatalog(created.trip.cityId);
          setStep(2);
          notify(`Rencana "${created.trip.title}" dibuat.`);
        }}
      />

      {/* Confirm Delete Trip */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Rencana Liburan?"
        description={
          deleteTarget
            ? `Rencana "${deleteTarget.title}" akan dihapus permanen beserta seluruh pilihannya.`
            : ''
        }
        confirmLabel="Ya, Hapus"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await api.deleteTrip(deleteTarget.id);
          const next = await refreshTripsList();
          setDeleteTarget(null);
          if (next.length > 0) await loadTrip(next[0].id);
          notify('Rencana dihapus.');
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Confirm Reset Selections */}
      <ConfirmDialog
        open={showResetConfirm}
        title="Reset Semua Pilihan?"
        description="Semua pilihan destinasi, tiket kereta, hotel, tempat makan, GoCar, sewa mobil, dan biaya tambahan pada rencana ini akan dikosongkan agar Anda bisa mengisi dari awal. Katalog harga referensi tetap aman."
        confirmLabel="Ya, Reset ke Nol"
        onConfirm={async () => {
          const updated = await api.resetTrip(tripDetail.trip.id);
          await syncAfterMutation(updated, 'Semua pilihan direset — silakan isi dari awal.');
          setShowResetConfirm(false);
          setStep(1);
        }}
        onCancel={() => setShowResetConfirm(false)}
      />

      {/* Change Family PIN Modal (shared with Elfoody pin-auth) */}
      <ChangePinModal
        open={showChangePin}
        role={household.role}
        currentProfileKey={household.role === 'owner' ? 'istri' : 'suami'}
        onClose={() => setShowChangePin(false)}
        onSuccess={(msg) => notify(msg)}
      />

      {/* Warm Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-5 z-50 rounded-md border border-[#9a5a2a] bg-[#2b1b12] px-4 py-2.5 text-xs font-semibold text-[#fffcf7] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
