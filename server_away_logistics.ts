import type { Express, Response } from "express";
import { resolveActor, verifyAndConsumeAdProof } from "./server_ads_predictions.ts";
import { findDepartingCamp, isTournamentTravelCovered, resolveWorldLocation } from "./server_camps_tournaments.ts";
import { checkBankSpendingLimit } from "./server_club_bank.ts";

export interface AwayLogisticsServerContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  fx: (id: string) => any;
  pubFx: (f: any) => any;
  isIntraSquad: (f: any) => boolean;
  isFinalMatch: (f: any) => boolean;
  realAt: (f: any) => Date;
  needClub: any;
  fail: (res: Response, msg: string, code?: number) => void;
  uid: () => string;
  compName: (id: string) => string;
  isClubOwned?: (tid: string) => boolean;
  isSecondOrReserveTeam?: (tid: string) => boolean;
  hasLLM?: () => boolean;
  llmJSON?: (sys: string, user: string, opts?: any) => Promise<any>;
  aiCtxRun?: <T>(fn: () => Promise<T>) => Promise<T>;
}

export const AWAY_LOGISTICS_LOCK_BEFORE_MS = 60 * 60 * 1000;

export function getAwayLogisticsLockInfo(ctx: AwayLogisticsServerContext, f: any, nowMs = Date.now(), tid?: string) {
  if (!f || f.status !== "scheduled") {
    const kMs = f ? ctx.realAt(f).getTime() : NaN;
    const kickoffAt = Number.isFinite(kMs) ? kMs : null;
    const lockAt = kickoffAt !== null ? kickoffAt - AWAY_LOGISTICS_LOCK_BEFORE_MS : null;
    return { kickoffAt, lockAt, locked: true, reason: "status" as const, remainingMs: 0, exempt: false };
  }
  const exemptSecondTeam = !!(tid && ctx.isSecondOrReserveTeam?.(tid));
  if (f.noRestrictions || exemptSecondTeam) {
    const kMs = ctx.realAt ? ctx.realAt(f).getTime() : NaN;
    const kickoffAt = Number.isFinite(kMs) ? kMs : null;
    return { kickoffAt, lockAt: null as number | null, locked: false, reason: null, remainingMs: Infinity, exempt: exemptSecondTeam };
  }
  const hasExplicitDate = /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim());
  if (!hasExplicitDate) {
    return { kickoffAt: null as number | null, lockAt: null as number | null, locked: false, reason: null, remainingMs: Infinity, exempt: false };
  }
  const kickoffMs = ctx.realAt(f).getTime();
  if (!Number.isFinite(kickoffMs)) {
    return { kickoffAt: null as number | null, lockAt: null as number | null, locked: false, reason: null, remainingMs: Infinity, exempt: false };
  }
  const lockAt = kickoffMs - AWAY_LOGISTICS_LOCK_BEFORE_MS;
  const remainingMs = Math.max(0, lockAt - nowMs);
  const locked = nowMs >= lockAt;
  return {
    kickoffAt: kickoffMs,
    lockAt,
    locked,
    reason: locked ? ("time" as const) : null,
    remainingMs,
    exempt: false,
  };
}

export type TransportModeId =
  | "local_bus"
  | "local_minivans"
  | "local_camp"
  | "bus"
  | "train_platzkart"
  | "train_coupe"
  | "train_sv"
  | "combo_air_rail"
  | "flight_regular"
  | "flight_comfort"
  | "flight_charter";

export type DelegationTierId = "base" | "extended" | "fan_support" | "vip_board";
export type HotelTierId = "economy_3" | "business_4" | "suburban_sanatorium" | "resort_5";
export type ArrivalWindowId = "matchday" | "minus_1" | "minus_2" | "minus_3";
export type CateringTierId = "hotel_buffet" | "sport_menu" | "club_chef" | "molecular_recovery";
export type MedicalTierId = "standard_kit" | "physio_mobile" | "cryo_lab";
export type AtmosphereTierId = "strict_regime" | "team_dinner" | "media_open" | "family_guests";
export type LocalTransferId = "rented_bus" | "branded_coach" | "escort";
export type TrainingPitchId = "none" | "local_academy" | "rent_pitch";
export type InsuranceTierId = "none" | "backup_plan" | "standby_charter";

export type TripExtraId =
  | "barista_coffee"
  | "acoustic_isolation"
  | "security_guard"
  | "post_match_recovery"
  | "fan_autograph"
  | "psychologist_session";

export interface KitChecklist {
  reserveKit: boolean;
  weatherGear: boolean;
  studsCheck: boolean;
  docsVerified: boolean;
  videoGear: boolean;
  matchBalls: boolean;
}

export interface AwayLogisticsSelection {
  transport: TransportModeId;
  delegation: DelegationTierId;
  hotel: HotelTierId;
  arrival: ArrivalWindowId;
  catering: CateringTierId;
  medical: MedicalTierId;
  atmosphere: AtmosphereTierId;
  localTransfer: LocalTransferId;
  trainingPitch: TrainingPitchId;
  insurance: InsuranceTierId;
  extras: Partial<Record<TripExtraId, boolean>>;
  kitPrep: KitChecklist;
  customNote?: string;
}

export interface TravelIncident {
  id: string;
  title: string;
  description: string;
  fixCost: number;
  fixLabel: string;
  resolved: boolean;
  resolvedAt?: string;
}

export interface AwayLogisticsAiEvaluation {
  signature: string;
  evaluatedBy: "ai" | "fallback";
  energyDelta: number;
  powerMod: number;
  homeEdgeMitigation: number;
  impactSummary: string;
  firstHalfEffect: string;
  secondHalfEffect: string;
  evaluatedAt: string;
}

export interface AwayLogisticsRecord {
  key: string;
  fixtureId: string;
  teamId: string;
  season: string;
  originCity: string;
  destCity: string;
  destStadium: string;
  distKm: number;
  timezoneShiftH: number;
  selection: AwayLogisticsSelection;
  totalCost: number;
  paidAmount: number;
  travelHours: number;
  incident: TravelIncident | null;
  summaryLine: string;
  promptSummary: string;
  aiEvaluation?: AwayLogisticsAiEvaluation | null;
  updatedAt: string;
  confirmedAt: string;
}

const CITY_COORDS: Record<string, { lat: number; lon: number; tz: number; airport: boolean; rail: boolean; droneZone?: boolean; hotelPrefix: string }> = {
  "Москва": { lat: 55.75, lon: 37.62, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Столичный" },
  "Химки": { lat: 55.89, lon: 37.43, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Северные ворота" },
  "Санкт-Петербург": { lat: 59.95, lon: 30.32, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Невский" },
  "Краснодар": { lat: 45.04, lon: 38.97, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Кубанский" },
  "Сочи": { lat: 43.41, lon: 39.96, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Приморский" },
  "Ростов-на-Дону": { lat: 47.22, lon: 39.72, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Донской" },
  "Казань": { lat: 55.79, lon: 49.12, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Кремлёвский" },
  "Нижний Новгород": { lat: 56.33, lon: 44.0, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Волжский" },
  "Самара": { lat: 53.2, lon: 50.15, tz: 4, airport: true, rail: true, droneZone: true, hotelPrefix: "Жигулёвский" },
  "Тольятти": { lat: 53.5, lon: 49.42, tz: 4, airport: true, rail: true, droneZone: true, hotelPrefix: "Автоград" },
  "Оренбург": { lat: 51.77, lon: 55.1, tz: 5, airport: true, rail: true, droneZone: true, hotelPrefix: "Степной" },
  "Грозный": { lat: 43.32, lon: 45.69, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Терек Плаза" },
  "Махачкала": { lat: 42.98, lon: 47.5, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Каспийский" },
  "Калининград": { lat: 54.71, lon: 20.51, tz: 2, airport: true, rail: false, droneZone: false, hotelPrefix: "Балтийский" },
  "Воронеж": { lat: 51.67, lon: 39.18, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Центральный" },
  "Тула": { lat: 54.19, lon: 37.61, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Оружейный" },
  "Екатеринбург": { lat: 56.84, lon: 60.6, tz: 5, airport: true, rail: true, droneZone: false, hotelPrefix: "Уральский" },
  "Уфа": { lat: 54.73, lon: 55.97, tz: 5, airport: true, rail: true, droneZone: true, hotelPrefix: "Агидель" },
  "Челябинск": { lat: 55.16, lon: 61.4, tz: 5, airport: true, rail: true, droneZone: false, hotelPrefix: "Южноуральский" },
  "Красноярск": { lat: 56.01, lon: 92.87, tz: 7, airport: true, rail: true, droneZone: false, hotelPrefix: "Енисейский" },
  "Хабаровск": { lat: 48.48, lon: 135.07, tz: 10, airport: true, rail: true, droneZone: false, hotelPrefix: "Амурский" },
  "Владивосток": { lat: 43.12, lon: 131.89, tz: 10, airport: true, rail: true, droneZone: false, hotelPrefix: "Тихоокеанский" },
  "Новосибирск": { lat: 55.03, lon: 82.92, tz: 7, airport: true, rail: true, droneZone: false, hotelPrefix: "Обской" },
  "Волгоград": { lat: 48.7, lon: 44.51, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Сталинградский" },
  "Ярославль": { lat: 57.63, lon: 39.87, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Золотое Кольцо" },
  "Ульяновск": { lat: 54.32, lon: 48.39, tz: 4, airport: true, rail: true, droneZone: true, hotelPrefix: "Симбирский" },
  "Саратов": { lat: 51.53, lon: 46.03, tz: 4, airport: true, rail: true, droneZone: true, hotelPrefix: "Саратовский" },
  "Тюмень": { lat: 57.15, lon: 65.53, tz: 5, airport: true, rail: true, droneZone: false, hotelPrefix: "Западно-Сибирский" },
  "Пермь": { lat: 58.01, lon: 56.25, tz: 5, airport: true, rail: true, droneZone: false, hotelPrefix: "Камский" },
  "Набережные Челны": { lat: 55.74, lon: 52.4, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Камский" },
  "Нижнекамск": { lat: 55.63, lon: 51.82, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Нефтехим" },
  "Песчанокопское": { lat: 46.2, lon: 41.07, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Степная Чайка" },
  "Новороссийск": { lat: 44.72, lon: 37.77, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Черноморский" },
  "Владикавказ": { lat: 43.02, lon: 44.68, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Аланский" },
  "Томск": { lat: 56.5, lon: 84.97, tz: 7, airport: true, rail: true, droneZone: false, hotelPrefix: "Сибирский" },
  "Омск": { lat: 54.99, lon: 73.37, tz: 6, airport: true, rail: true, droneZone: false, hotelPrefix: "Иртыш" },
  "Белгород": { lat: 50.6, lon: 36.59, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Белогорье" },
  "Курск": { lat: 51.73, lon: 36.19, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Соловьиный" },
  "Брянск": { lat: 53.24, lon: 34.37, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Деснянский" },
  "Иваново": { lat: 57.0, lon: 40.97, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Текстильный" },
  "Кострома": { lat: 57.77, lon: 40.93, tz: 3, airport: false, rail: true, droneZone: false, hotelPrefix: "Волжский" },
  "Муром": { lat: 55.57, lon: 42.04, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Окский" },
  "Киров": { lat: 58.6, lon: 49.66, tz: 3, airport: true, rail: true, droneZone: false, hotelPrefix: "Вятский" },
  "Ижевск": { lat: 56.85, lon: 53.2, tz: 4, airport: true, rail: true, droneZone: true, hotelPrefix: "Удмуртский" },
  "Астрахань": { lat: 46.35, lon: 48.04, tz: 4, airport: true, rail: true, droneZone: true, hotelPrefix: "Волжский" },
  "Нальчик": { lat: 43.48, lon: 43.61, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Эльбрус" },
  "Ставрополь": { lat: 45.04, lon: 41.97, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Кавказский" },
  "Липецк": { lat: 52.61, lon: 39.59, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Липецкий" },
  "Рязань": { lat: 54.62, lon: 39.74, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Есенинский" },
  "Калуга": { lat: 54.51, lon: 36.26, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Космический" },
  "Тверь": { lat: 56.86, lon: 35.91, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Тверской" },
  "Вологда": { lat: 59.22, lon: 39.89, tz: 3, airport: false, rail: true, droneZone: false, hotelPrefix: "Северный" },
  "Череповец": { lat: 59.13, lon: 37.91, tz: 3, airport: true, rail: true, droneZone: false, hotelPrefix: "Шексна" },
  "Пенза": { lat: 53.2, lon: 45.0, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: "Сура" },
  "Тамбов": { lat: 52.72, lon: 41.45, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Цнинский" },
  "Смоленск": { lat: 54.78, lon: 32.04, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Днепровский" },
  "Орёл": { lat: 52.97, lon: 36.07, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Тургеневский" },
  "Владимир": { lat: 56.13, lon: 40.41, tz: 3, airport: false, rail: true, droneZone: true, hotelPrefix: "Княжеский" },
};

function normalizeCityName(raw?: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/^г\.\s*/i.test(s)) return s.replace(/^г\.\s*/i, "").trim();
  return s;
}

function calcHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))));
}

function resolveCityCoords(
  cityRaw: string,
  fallbackTeam?: any,
  countryHint?: string,
  storedGeo?: { lat?: number; lon?: number; tz?: number }
): {
  lat: number;
  lon: number;
  tz: number;
  airport: boolean;
  rail: boolean;
  droneZone?: boolean;
  hotelPrefix: string;
  domestic: boolean;
  country: string;
} {
  const city = normalizeCityName(cityRaw);
  const exact = CITY_COORDS[city];
  if (exact) return { ...exact, domestic: true, country: "Россия" };
  const partialKey = Object.keys(CITY_COORDS).find((k) => city.toLowerCase().includes(k.toLowerCase()));
  if (partialKey) return { ...CITY_COORDS[partialKey], domestic: true, country: "Россия" };

  if (storedGeo && Number.isFinite(Number(storedGeo.lat)) && Number.isFinite(Number(storedGeo.lon))) {
    const world = resolveWorldLocation({ city: city || cityRaw, country: countryHint });
    return {
      lat: Number(storedGeo.lat),
      lon: Number(storedGeo.lon),
      tz: Number.isFinite(Number(storedGeo.tz)) ? Number(storedGeo.tz) : world.tz,
      airport: true,
      rail: world.domestic && world.domesticRail,
      droneZone: world.domestic && Number(storedGeo.lon) < 56,
      hotelPrefix: city ? `Grand ${city}` : "Grand Hotel",
      domestic: world.domestic,
      country: countryHint || world.country,
    };
  }

  if (fallbackTeam && Number.isFinite(Number(fallbackTeam?.lat)) && Number.isFinite(Number(fallbackTeam?.lon)) && (!countryHint || countryHint.toLowerCase() === "россия")) {
    const lon = Number(fallbackTeam.lon);
    const estTz = lon < 26 ? 2 : lon < 45 ? 3 : lon < 53 ? 4 : lon < 68 ? 5 : lon < 82 ? 6 : lon < 98 ? 7 : 9;
    return {
      lat: Number(fallbackTeam.lat),
      lon,
      tz: estTz,
      airport: true,
      rail: city.toLowerCase() !== "калининград",
      droneZone: lon < 56,
      hotelPrefix: city ? `Гранд ${city}` : "Городской",
      domestic: true,
      country: "Россия",
    };
  }

  if (countryHint || city) {
    const world = resolveWorldLocation({ city: city || cityRaw, country: countryHint });
    const knownCountry = Boolean(world.preset || world.isCustomPlace && (countryHint || world.country !== "Зарубежье"));
    if (knownCountry) {
      return {
        lat: world.lat,
        lon: world.lon,
        tz: world.tz,
        airport: true,
        rail: world.domestic && world.domesticRail,
        droneZone: world.domestic && world.lon < 56,
        hotelPrefix: city ? (world.domestic ? `Гранд ${city}` : `Grand ${city}`) : "Grand Hotel",
        domestic: world.domestic,
        country: world.country,
      };
    }
  }

  return { lat: 55.75, lon: 37.62, tz: 3, airport: true, rail: true, droneZone: true, hotelPrefix: city || "Центральный", domestic: true, country: "Россия" };
}

export function isAwayOrTravelFixture(ctx: AwayLogisticsServerContext, f: any, tid: string): {
  needsTravel: boolean;
  role: "away" | "neutral" | "home";
  originCity: string;
  originCountry: string;
  destCity: string;
  destCountry: string;
  destStadium: string;
  distKm: number;
  timezoneShiftH: number;
  destAirport: boolean;
  destRail: boolean;
  originRail: boolean;
  isDomesticRoute: boolean;
  droneZone: boolean;
  hotelPrefix: string;
  originFromCamp: {
    id: string;
    city: string;
    country: string;
    hotelName: string;
    startDate: string;
    endDate: string;
  } | null;
} {
  const db = ctx.getDb();
  const myTeam = ctx.team(tid);
  const homeTeam = ctx.team(f?.home);
  const isNeutral = !!(f?.neutralField || ctx.isFinalMatch(f));
  const fDate = String(f?.gameDate || f?.date || "").slice(0, 10);
  const activeCamp = fDate ? findDepartingCamp(db, tid, fDate, fDate) : null;
  const originFromCamp = activeCamp
    ? {
        id: activeCamp.id,
        city: activeCamp.city,
        country: activeCamp.country,
        hotelName: activeCamp.hotelName,
        startDate: activeCamp.startDate,
        endDate: activeCamp.endDate,
      }
    : null;
  const originCity = activeCamp
    ? (normalizeCityName(activeCamp.city) || normalizeCityName(myTeam?.city) || "Москва")
    : (normalizeCityName(myTeam?.city) || "Москва");

  let destCity = "";
  let destStadium = "";
  let destTeam = homeTeam;

  if (isNeutral) {
    destCity = normalizeCityName(f?.city);
    if (!destCity && f?.stadium) {
      const m = String(f.stadium).match(/г\.\s*([^,)]+)/i);
      if (m) destCity = normalizeCityName(m[1]);
    }
    if (!destCity) destCity = normalizeCityName(homeTeam?.city) || "Москва";
    destStadium = String(f?.stadium || homeTeam?.stadium || `Стадион (${destCity})`);
    destTeam = null;
  } else {
    destCity = normalizeCityName(f?.city) || normalizeCityName(homeTeam?.city) || "Москва";
    destStadium = String(f?.stadium || homeTeam?.stadium || `Стадион (${destCity})`);
  }

  const originMeta = activeCamp
    ? resolveCityCoords(originCity, null, activeCamp.country, { lat: activeCamp.lat, lon: activeCamp.lon, tz: activeCamp.tz })
    : resolveCityCoords(originCity, myTeam);
  const destMeta = resolveCityCoords(destCity, destTeam, f?.country);
  const distKm = Math.max(15, calcHaversineKm(originMeta.lat, originMeta.lon, destMeta.lat, destMeta.lon));
  const timezoneShiftH = Math.abs(destMeta.tz - originMeta.tz);
  const isDomesticRoute = originMeta.domestic && destMeta.domestic;
  const droneZone = !!(destMeta.droneZone || originMeta.droneZone);

  if (f?.noRestrictions) {
    return {
      needsTravel: false,
      role: f?.away === tid ? (isNeutral ? "neutral" : "away") : "home",
      originCity,
      originCountry: originMeta.country,
      destCity,
      destCountry: destMeta.country,
      destStadium,
      distKm: 0,
      timezoneShiftH: 0,
      destAirport: true,
      destRail: true,
      originRail: true,
      isDomesticRoute,
      droneZone: false,
      hotelPrefix: destMeta.hotelPrefix,
      originFromCamp,
    };
  }

  if (ctx.isIntraSquad(f)) {
    return {
      needsTravel: false,
      role: "home",
      originCity,
      originCountry: originMeta.country,
      destCity,
      destCountry: destMeta.country,
      destStadium,
      distKm: 0,
      timezoneShiftH: 0,
      destAirport: true,
      destRail: true,
      originRail: true,
      isDomesticRoute,
      droneZone: false,
      hotelPrefix: destMeta.hotelPrefix,
      originFromCamp,
    };
  }
  const trnCov = isTournamentTravelCovered(db, f, tid);
  if (trnCov.isTournamentFixture && trnCov.covered) {
    return {
      needsTravel: false,
      role: isNeutral ? "neutral" : (f?.away === tid ? "away" : "home"),
      originCity,
      originCountry: originMeta.country,
      destCity,
      destCountry: destMeta.country,
      destStadium,
      distKm: 0,
      timezoneShiftH: 0,
      destAirport: true,
      destRail: true,
      originRail: true,
      isDomesticRoute,
      droneZone: false,
      hotelPrefix: destMeta.hotelPrefix,
      originFromCamp,
    };
  }

  if (f?.away === tid) {
    return {
      needsTravel: true,
      role: isNeutral ? "neutral" : "away",
      originCity,
      originCountry: originMeta.country,
      destCity,
      destCountry: destMeta.country,
      destStadium,
      distKm,
      timezoneShiftH,
      destAirport: destMeta.airport,
      destRail: destMeta.rail,
      originRail: originMeta.rail,
      isDomesticRoute,
      droneZone,
      hotelPrefix: destMeta.hotelPrefix,
      originFromCamp,
    };
  }

  if (f?.home === tid && (isNeutral || activeCamp) && destCity.toLowerCase() !== originCity.toLowerCase() && distKm >= 60) {
    return {
      needsTravel: true,
      role: isNeutral ? "neutral" : "away",
      originCity,
      originCountry: originMeta.country,
      destCity,
      destCountry: destMeta.country,
      destStadium,
      distKm,
      timezoneShiftH,
      destAirport: destMeta.airport,
      destRail: destMeta.rail,
      originRail: originMeta.rail,
      isDomesticRoute,
      droneZone,
      hotelPrefix: destMeta.hotelPrefix,
      originFromCamp,
    };
  }

  return {
    needsTravel: false,
    role: "home",
    originCity,
    originCountry: originMeta.country,
    destCity,
    destCountry: destMeta.country,
    destStadium,
    distKm: 0,
    timezoneShiftH: 0,
    destAirport: true,
    destRail: true,
    originRail: true,
    isDomesticRoute,
    droneZone: false,
    hotelPrefix: destMeta.hotelPrefix,
    originFromCamp,
  };
}

export interface LogisticsOptionCatalog {
  fixtureId: string;
  originCity: string;
  originCountry?: string;
  destCity: string;
  destCountry?: string;
  destStadium: string;
  distKm: number;
  timezoneShiftH: number;
  isSameCity: boolean;
  isEnclave: boolean;
  isInternational?: boolean;
  originFromCamp?: {
    id: string;
    city: string;
    country: string;
    hotelName: string;
    startDate: string;
    endDate: string;
  } | null;
  destAirport: boolean;
  canUseRail: boolean;
  skyStatus: {
    level: "clear" | "caution" | "high";
    headline: string;
    detail: string;
    droneRisk: boolean;
    weatherRisk: boolean;
  };
  scaleFactor: number;
  transportOptions: {
    id: TransportModeId;
    label: string;
    subtitle: string;
    cost: number;
    travelHours: number;
    available: boolean;
    disabledReason?: string;
    modeKind: "road" | "rail" | "air" | "combo";
  }[];
  delegationOptions: {
    id: DelegationTierId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
  hotelOptions: {
    id: HotelTierId;
    label: string;
    subtitle: string;
    baseCost: number;
  }[];
  arrivalOptions: {
    id: ArrivalWindowId;
    label: string;
    subtitle: string;
    hotelMultiplier: number;
    available?: boolean;
  }[];
  cateringOptions: {
    id: CateringTierId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
  medicalOptions: {
    id: MedicalTierId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
  atmosphereOptions: {
    id: AtmosphereTierId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
  localTransferOptions: {
    id: LocalTransferId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
  trainingPitchOptions: {
    id: TrainingPitchId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
  insuranceOptions: {
    id: InsuranceTierId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
  extraOptions: {
    id: TripExtraId;
    label: string;
    subtitle: string;
    cost: number;
  }[];
}

function roundMoney(n: number): number {
  return Math.max(0, Math.round(n / 50) * 50);
}

function stableHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function sanitizeCustomNote(raw: any): string {
  return String(raw || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
}

function computeSkyStatus(f: any, geo: ReturnType<typeof isAwayOrTravelFixture>, isSameCity: boolean): LogisticsOptionCatalog["skyStatus"] {
  if (isSameCity) {
    return {
      level: "clear",
      headline: "Выезд в пределах домашнего региона",
      detail: "Маршрут проходит по городу и ближайшему пригороду наземным транспортом.",
      droneRisk: false,
      weatherRisk: false,
    };
  }

  const wd = f?.weatherDetails || {};
  const condStr = `${wd.condition || ""} ${f?.weather || ""} ${f?.weatherShort || ""}`.toLowerCase();
  const wind = Number(wd.wind || 0);
  const temp = Number(wd.temp ?? 12);
  const badWeather =
    /гроз|ливен|метел|пург|буран|шторм|туман|гололед|мокрый снег/.test(condStr) || wind >= 10 || temp <= -17;

  const h = stableHash(`${f?.id || ""}:${geo.originCity}:${geo.destCity}`);
  const droneRoll = h % 100;
  const droneRisk = geo.droneZone ? droneRoll < 42 : droneRoll < 12;

  if (!geo.destAirport) {
    return {
      level: "high",
      headline: `Аэропорт г. ${geo.destCity} закрыт — авиасообщение через соседний хаб`,
      detail: droneRisk
        ? `Прямых авиарейсов нет, в соседних воздушных узлах возможны ограничения «Ковёр»${badWeather ? " и сложная погода" : ""}. Железнодорожное сообщение работает по расписанию.`
        : `Прилёт в ближайший открытый аэропорт с пересадкой на автобус или экспресс (около 2–3 часов пути)${badWeather ? " при сложной погоде" : ""}. Железнодорожное сообщение действует в обычном режиме.`,
      droneRisk,
      weatherRisk: badWeather,
    };
  }

  if (droneRisk && badWeather) {
    return {
      level: "high",
      headline: "Ограничения воздушного пространства (план «Ковёр») и сложная погода",
      detail: `На маршруте ${geo.originCity} — ${geo.destCity} возможны временные закрытия неба и метеозадержки вылетов. Железнодорожные магистрали функционируют по графику.`,
      droneRisk: true,
      weatherRisk: true,
    };
  }

  if (droneRisk) {
    return {
      level: "caution",
      headline: "В регионе возможен режим «Ковёр»",
      detail: `В аэропортах маршрута (${geo.originCity} / ${geo.destCity}) периодически вводятся временные ограничения вылета. Поезда курсируют по расписанию.`,
      droneRisk: true,
      weatherRisk: false,
    };
  }

  if (badWeather) {
    return {
      level: "caution",
      headline: `Сложные метеоусловия на маршруте (${wd.condition || f?.weatherShort || "ветер/осадки"})`,
      detail: "Ветер или осадки могут влиять на расписание авиарейсов и дорожную обстановку.",
      droneRisk: false,
      weatherRisk: true,
    };
  }

  return {
    level: "clear",
    headline: "Транспортная обстановка на маршруте штатная",
    detail: "Регулярные авиарейсы, чартеры и поезда следуют по расписанию.",
    droneRisk: false,
    weatherRisk: false,
  };
}

export function buildLogisticsCatalog(ctx: AwayLogisticsServerContext, f: any, tid: string): LogisticsOptionCatalog {
  const geo = isAwayOrTravelFixture(ctx, f, tid);
  const myTeam = ctx.team(tid);
  const comp = String(myTeam?.comp || f?.comp || "rpl");
  // Realistic euro pricing at ~105 ₽ = €1; lower/media leagues have smaller delegations (~0.45 factor)
  const scaleFactor = comp === "rpl" || comp === "fnl" ? 1 : 0.45;
  const dist = geo.distKm;
  const isSameCity = dist < 70;
  const isEnclave = geo.destCity === "Калининград" || geo.originCity === "Калининград";
  const isInternational = geo.isDomesticRoute === false;
  const sameForeignCountry =
    isInternational &&
    !!geo.originCountry &&
    !!geo.destCountry &&
    geo.originCountry.trim().toLowerCase() === geo.destCountry.trim().toLowerCase();
  const canUseRail = !isEnclave && !isInternational && geo.destRail && geo.originRail;
  const canComboAirRail = !isSameCity && !isEnclave && !isInternational && dist >= 400 && geo.destRail;
  const canUseBus = !isEnclave && (isInternational ? (sameForeignCountry && dist <= 650) : dist <= 950);
  const busLimitKm = isInternational ? 650 : 950;
  const hp = geo.hotelPrefix || geo.destCity;
  const skyStatus = computeSkyStatus(f, geo, isSameCity);

  const busHours = +(Math.max(1.2, dist / 68)).toFixed(1);
  const trainPlatzHours = +(Math.max(2.3, dist / 60)).toFixed(1);
  const trainCoupeHours = +(Math.max(2.0, dist / 65)).toFixed(1);
  const trainSvHours = +(Math.max(1.8, dist <= 1200 ? dist / 84 : dist / 74)).toFixed(1);
  const flightHours = +(Math.max(1.3, dist / 740 + 2.0)).toFixed(1);
  const comboHours = +(Math.max(2.6, dist / 740 + 3.4)).toFixed(1);
  const charterHours = +(Math.max(1.1, dist / 760 + 0.9)).toFixed(1);

  const regularFlightNotice = !geo.destAirport
    ? `Аэропорт г. ${geo.destCity} закрыт — перелёт до ближайшего открытого хаба и автобус до стадиона.`
    : skyStatus.droneRisk || skyStatus.weatherRisk
      ? "Регулярный рейс с общей регистрацией, зависит от текущей метео- и воздушной обстановки."
      : "Регулярный перелёт (эконом-блок ~30 мест и багаж), стандартное оформление в терминале.";

  // Real-world calibrated prices for ~30 person round-trip delegation (1 € ≈ 105 ₽)
  const busCost = roundMoney((600 + dist * 1.7) * scaleFactor);
  const trainPlatzCost = roundMoney((950 + Math.min(dist, 2000) * 1.0 + Math.max(0, dist - 2000) * 0.45) * scaleFactor);
  const trainCoupeCost = roundMoney((1600 + Math.min(dist, 2000) * 1.7 + Math.max(0, dist - 2000) * 0.75) * scaleFactor);
  const trainSvCost = roundMoney((3200 + Math.min(dist, 2000) * 2.6 + Math.max(0, dist - 2000) * 1.15) * scaleFactor);
  const comboAirRailCost = roundMoney((3600 + dist * 2.9) * scaleFactor);
  const flightRegularCost = roundMoney((2400 + dist * 2.6) * scaleFactor);
  const flightComfortCost = roundMoney((5200 + dist * 4.5) * scaleFactor);
  const flightCharterCost = roundMoney((22000 + dist * 13.5) * scaleFactor);

  const railDisabledReason = isEnclave
    ? "Калининград отделён госграницей — сквозной клубный ж/д выезд без транзитных виз недоступен"
    : isInternational
      ? "Международный выезд — ж/д сообщение РЖД недоступно"
      : "Между городами нет прямого железнодорожного сообщения";

  const busDisabledReason = isEnclave
    ? "Калининград — требуется авиаперелёт"
    : isInternational && !sameForeignCountry
      ? "Межгосударственный маршрут — автобусный выезд недоступен"
      : `Свыше ${busLimitKm} км автобусом запрещено регламентом`;

  const transportOptions: LogisticsOptionCatalog["transportOptions"] = isSameCity
    ? [
        {
          id: "local_bus",
          label: "Клубный автобус с базы",
          subtitle: `Выезд по городу (${dist} км) с клубной базы за 4 часа до игры`,
          cost: roundMoney(450 * scaleFactor),
          travelHours: 1.0,
          available: true,
          modeKind: "road",
        },
        {
          id: "local_minivans",
          label: "Кортеж комфортных минивэнов",
          subtitle: `Индивидуальные бизнес-минивэны (${dist} км) с отдельными креслами и климат-контролем`,
          cost: roundMoney(1100 * scaleFactor),
          travelHours: 0.9,
          available: true,
          modeKind: "road",
        },
        {
          id: "local_camp",
          label: "Заезд в загородный отель-базу",
          subtitle: "Выезд на закрытую загородную резиденцию накануне и доставка на арену",
          cost: roundMoney(2000 * scaleFactor),
          travelHours: 0.8,
          available: true,
          modeKind: "road",
        },
      ]
    : [
        {
          id: "bus",
          label: "Клубный автобус (межгород)",
          subtitle: canUseBus
            ? `~${busHours} ч в пути (${dist} км) по автомобильной трассе с двумя водителями`
            : busDisabledReason,
          cost: busCost,
          travelHours: busHours,
          available: canUseBus,
          disabledReason: canUseBus ? undefined : busDisabledReason,
          modeKind: "road",
        },
        {
          id: "train_platzkart",
          label: "Поезд (выкупленный плацкартный блок)",
          subtitle: canUseRail
            ? `~${trainPlatzHours} ч в пути (${dist} км), бюджетный выезд делегации в отсеках РЖД`
            : railDisabledReason,
          cost: trainPlatzCost,
          travelHours: trainPlatzHours,
          available: canUseRail,
          disabledReason: canUseRail ? undefined : railDisabledReason,
          modeKind: "rail",
        },
        {
          id: "train_coupe",
          label: "Поезд (купейные блоки и штабной вагон)",
          subtitle: canUseRail
            ? `~${trainCoupeHours} ч в пути (${dist} км), выкупленные купе и штабной вагон РЖД`
            : railDisabledReason,
          cost: trainCoupeCost,
          travelHours: trainCoupeHours,
          available: canUseRail,
          disabledReason: canUseRail ? undefined : railDisabledReason,
          modeKind: "rail",
        },
        {
          id: "train_sv",
          label: "Скоростной экспресс / СВ",
          subtitle: canUseRail
            ? `~${trainSvHours} ч в пути (${dist} км), спальные вагоны СВ / скоростной поезд с вагоном-рестораном`
            : railDisabledReason,
          cost: trainSvCost,
          travelHours: trainSvHours,
          available: canUseRail,
          disabledReason: canUseRail ? undefined : railDisabledReason,
          modeKind: "rail",
        },
        {
          id: "combo_air_rail",
          label: "Комбо-маршрут: Авиарейс + Ж/Д экспресс «Ласточка»",
          subtitle: canComboAirRail
            ? `Перелёт до открытого регионального хаба и стыковочный скоростной поезд до г. ${geo.destCity}`
            : isEnclave
              ? "Калининград не связан внутренними ж/д экспрессами"
              : "Доступно для выездов от 400 км с ж/д станцией в городе матча",
          cost: comboAirRailCost,
          travelHours: comboHours,
          available: canComboAirRail,
          disabledReason: isEnclave
            ? "Для Калининграда комбо-маршрут недоступен"
            : dist < 400
              ? "Доступно на маршрутах от 400 км"
              : "В городе прибытия отсутствует ж/д узел",
          modeKind: "combo",
        },
        {
          id: "flight_regular",
          label: "Рейсовый авиаперелёт (эконом-блок)",
          subtitle: `${regularFlightNotice} ~${+(flightHours + (geo.destAirport ? 0 : 2.5)).toFixed(1)} ч.`,
          cost: flightRegularCost,
          travelHours: +(flightHours + (geo.destAirport ? 0 : 2.5)).toFixed(1),
          available: dist >= 280,
          disabledReason: dist < 280 ? "На дистанции до 280 км перелёт не выполняется" : undefined,
          modeKind: "air",
        },
        {
          id: "flight_comfort",
          label: "Прямой рейс (Комфорт / Бизнес-блок)",
          subtitle: "Увеличенный шаг кресел, отдельный чек-ин и приоритетный командный багаж.",
          cost: flightComfortCost,
          travelHours: +(flightHours + (geo.destAirport ? -0.3 : 2.0)).toFixed(1),
          available: dist >= 280,
          disabledReason: dist < 280 ? "На дистанции до 280 км перелёт не выполняется" : undefined,
          modeKind: "air",
        },
        {
          id: "flight_charter",
          label: "Собственный чартерный борт клуба",
          subtitle: "Отдельный борт (SSJ-100 / A320) по расписанию штаба через VIP-терминал.",
          cost: flightCharterCost,
          travelHours: +(charterHours + (geo.destAirport ? 0 : 1.8)).toFixed(1),
          available: dist >= 240,
          disabledReason: dist < 240 ? "Чартер доступен для выездов от 240 км" : undefined,
          modeKind: "air",
        },
      ];

  const delegationOptions: LogisticsOptionCatalog["delegationOptions"] = [
    {
      id: "base",
      label: "Базовая делегация (26 чел.)",
      subtitle: "Заявка на матч, тренерский штаб, врач и начальник команды",
      cost: 0,
    },
    {
      id: "extended",
      label: "Расширенный штаб (34 чел.)",
      subtitle: "Видеоаналитик, реабилитолог, массажисты, пресс-офицер и администратор",
      cost: roundMoney(1300 * scaleFactor),
    },
    {
      id: "fan_support",
      label: "Штаб и субсидия гостевого сектора",
      subtitle: "Расширенный штаб и выкуп квоты билетов + автобусов для выездных болельщиков",
      cost: roundMoney(3500 * scaleFactor),
    },
    {
      id: "vip_board",
      label: "Полный клубный десант (руководство + фанаты)",
      subtitle: "Весь штаб, президент/совет директоров, ветераны клуба и квота гостевого сектора",
      cost: roundMoney(5400 * scaleFactor),
    },
  ];

  const hotelOptions: LogisticsOptionCatalog["hotelOptions"] = [
    {
      id: "economy_3",
      label: `«${hp}» 3★ (Городской стандарт)`,
      subtitle: "Стандартные номера в городской застройке неподалёку от вокзала",
      baseCost: roundMoney(1100 * scaleFactor),
    },
    {
      id: "business_4",
      label: `«${hp} Арена» 4★ (Бизнес-отель)`,
      subtitle: "10–15 минут до стадиона, выделенный этаж и конференц-зал для разборов",
      baseCost: roundMoney(2500 * scaleFactor),
    },
    {
      id: "suburban_sanatorium",
      label: `Загородный спорт-пансионат «${hp} Бор»`,
      subtitle: "Закрытая зелёная территория за городом, лесной воздух и собственный медблок",
      baseCost: roundMoney(3400 * scaleFactor),
    },
    {
      id: "resort_5",
      label: `Резиденция «${hp} Премиум» 5★ SPA`,
      subtitle: "Охраняемое VIP-крыло, бассейн, сауна, массажные кабинеты и лаунж-зона",
      baseCost: roundMoney(5400 * scaleFactor),
    },
  ];

  const arrivalOptions: LogisticsOptionCatalog["arrivalOptions"] = isSameCity
    ? [
        {
          id: "matchday",
          label: "Сбор на арене за 4 часа до игры",
          subtitle: "Без ночёвки в гостинице, выезд в день матча",
          hotelMultiplier: 0.35,
        },
        {
          id: "minus_1",
          label: "Заезд на базу или в отель накануне вечером",
          subtitle: "Общий ужин, ночёвка на месте и утренняя установка",
          hotelMultiplier: 1.0,
        },
      ]
    : [
        {
          id: "matchday",
          label: "Прибытие в день матча утром",
          subtitle: "Приезд утром в день игры (дневное размещение ×0.65)",
          hotelMultiplier: 0.65,
        },
        {
          id: "minus_1",
          label: "Заезд за 1 сутки до матча",
          subtitle: "Прибытие накануне игры с ночёвкой в городе проведения матча",
          hotelMultiplier: 1.0,
        },
        {
          id: "minus_2",
          label: "Ранний заезд за 2 суток",
          subtitle: `Заезд за два дня до игры (дистанция ${dist} км, сдвиг поясов ${geo.timezoneShiftH} ч)`,
          hotelMultiplier: 1.75,
        },
        {
          id: "minus_3",
          label: "Выездной мини-сбор за 3 суток до матча",
          subtitle: `Полноценный 3-дневный цикл на месте проведения игры (${dist} км, сдвиг ${geo.timezoneShiftH} ч)`,
          hotelMultiplier: 2.45,
          available: dist >= 300,
        },
      ];

  const cateringOptions: LogisticsOptionCatalog["cateringOptions"] = [
    {
      id: "hotel_buffet",
      label: "Общий ресторан отеля (стандарт)",
      subtitle: "Шведский стол гостиницы по стандартному меню",
      cost: 0,
    },
    {
      id: "sport_menu",
      label: "Спорт-меню от клубного диетолога",
      subtitle: "Согласованный углеводный рацион, бульоны и график питьевого режима",
      cost: roundMoney(850 * scaleFactor),
    },
    {
      id: "club_chef",
      label: "Выездной шеф-повар клуба и своя вода",
      subtitle: "Приготовление всех блюд поваром команды из привезённых продуктов",
      cost: roundMoney(2100 * scaleFactor),
    },
    {
      id: "molecular_recovery",
      label: "Индивидуальные боксы + нутрициолог",
      subtitle: "Персональное меню под каждого игрока, электролиты, коктейли и ночной рацион",
      cost: roundMoney(3100 * scaleFactor),
    },
  ];

  const medicalOptions: LogisticsOptionCatalog["medicalOptions"] = [
    {
      id: "standard_kit",
      label: "Штатная аптечка врача",
      subtitle: "Базовые медицинские средства и тейпы для поездки",
      cost: 0,
    },
    {
      id: "physio_mobile",
      label: "Массажисты и выездное физио-оборудование",
      subtitle: "Бригада массажистов и мобильные аппараты для восстановления в номерах",
      cost: roundMoney(1400 * scaleFactor),
    },
    {
      id: "cryo_lab",
      label: "Мобильная крио-лаборатория и NormaTec",
      subtitle: "Лимфодренажные сапоги, портативная криоустановка и мониторинг лактата",
      cost: roundMoney(2800 * scaleFactor),
    },
  ];

  const atmosphereOptions: LogisticsOptionCatalog["atmosphereOptions"] = [
    {
      id: "strict_regime",
      label: "Закрытый режим («казарма»)",
      subtitle: "Ранний отбой, минимум контактов и строгая концентрация на тактике",
      cost: 0,
    },
    {
      id: "team_dinner",
      label: "Общий командный ужин накануне игры",
      subtitle: "Неформальный сбор всех игроков и штаба в отдельном зале ресторана",
      cost: roundMoney(850 * scaleFactor),
    },
    {
      id: "media_open",
      label: "Медиа-выезд (съёмка влога и закулисье)",
      subtitle: "Клубный оператор и пресс-служба освещают дорогу, отель и атмосферу команды",
      cost: roundMoney(650 * scaleFactor),
    },
    {
      id: "family_guests",
      label: "Выезд с семьями и жёнами игроков",
      subtitle: "Размещение близких в соседнем блоке отеля и совместное свободное время",
      cost: roundMoney(1700 * scaleFactor),
    },
  ];

  const localTransferOptions: LogisticsOptionCatalog["localTransferOptions"] = [
    {
      id: "rented_bus",
      label: "Арендованный местный автобус",
      subtitle: "Трансфер по городу в общем дорожном потоке",
      cost: roundMoney(450 * scaleFactor),
    },
    {
      id: "branded_coach",
      label: "Перегон клубного лайнера / VIP-шаттлы",
      subtitle: "Привычный командный автобус или бизнес-шаттлы с логотипами клуба",
      cost: roundMoney(1150 * scaleFactor),
    },
    {
      id: "escort",
      label: "Лайнер с экипажем сопровождения ГИБДД",
      subtitle: "Приоритетный проезд от гостиницы к раздевалке арены с патрулём",
      cost: roundMoney(1950 * scaleFactor),
    },
  ];

  const trainingPitchOptions: LogisticsOptionCatalog["trainingPitchOptions"] = [
    {
      id: "none",
      label: "Без выездной тренировки",
      subtitle: "Утренняя прогулка и лёгкая растяжка в расположении отеля",
      cost: 0,
    },
    {
      id: "local_academy",
      label: "Занятие на поле местной академии",
      subtitle: "Аренда тренировочного поля в городе матча на 60 минут",
      cost: roundMoney(850 * scaleFactor),
    },
    {
      id: "rent_pitch",
      label: "Официальная проба газона арены (MD-1)",
      subtitle: "Тренировка накануне матча непосредственно на стадионе проведения игры",
      cost: roundMoney(1900 * scaleFactor),
    },
  ];

  const insuranceOptions: LogisticsOptionCatalog["insuranceOptions"] = [
    {
      id: "none",
      label: "Без резервного маршрута",
      subtitle: "Только основной план передвижения без дублирующей брони",
      cost: 0,
    },
    {
      id: "backup_plan",
      label: "Резервная бронь РЖД / страховка багажа",
      subtitle: "Дублирующие железнодорожные билеты и страховка спортивных баулов",
      cost: roundMoney(1100 * scaleFactor),
    },
    {
      id: "standby_charter",
      label: "Диспетчер 24/7 + дежурный резервный транспорт",
      subtitle: "Закреплённый подменный транспорт/борт на случай закрытия неба и дубль экипировки",
      cost: roundMoney(4200 * scaleFactor),
    },
  ];

  const extraOptions: LogisticsOptionCatalog["extraOptions"] = [
    {
      id: "barista_coffee",
      label: "Выездная кофейная станция",
      subtitle: "Свежемолотый эспрессо, фильтр-кофе и матча-бар для команды перед установкой",
      cost: roundMoney(350 * scaleFactor),
    },
    {
      id: "acoustic_isolation",
      label: "Тихий этаж: шумоизоляция и блэкаут",
      subtitle: "Ортопедические подушки, плотные шторы и звукоизоляция коридора в гостинице",
      cost: roundMoney(750 * scaleFactor),
    },
    {
      id: "security_guard",
      label: "Ночная охрана периметра отеля",
      subtitle: "Частная служба безопасности дежурит у корпуса и выходов всю ночь перед матчем",
      cost: roundMoney(1350 * scaleFactor),
    },
    {
      id: "post_match_recovery",
      label: "Восстановительный буфет в раздевалку",
      subtitle: "Горячие блюда, паста и рекавери-напитки сразу после финального свистка",
      cost: roundMoney(800 * scaleFactor),
    },
    {
      id: "fan_autograph",
      label: "Автограф-сессия с местными детьми",
      subtitle: "25-минутная встреча с юными футболистами и фанатами в холле отеля",
      cost: roundMoney(550 * scaleFactor),
    },
    {
      id: "psychologist_session",
      label: "Спортивный психолог на выезде",
      subtitle: "Индивидуальная и командная ментальная настройка перед игрой",
      cost: roundMoney(950 * scaleFactor),
    },
  ];

  return {
    fixtureId: f.id,
    originCity: geo.originCity,
    originCountry: geo.originCountry,
    destCity: geo.destCity,
    destCountry: geo.destCountry,
    destStadium: geo.destStadium,
    distKm: geo.distKm,
    timezoneShiftH: geo.timezoneShiftH,
    isSameCity,
    isEnclave,
    isInternational,
    originFromCamp: geo.originFromCamp,
    destAirport: geo.destAirport,
    canUseRail,
    skyStatus,
    scaleFactor,
    transportOptions,
    delegationOptions,
    hotelOptions,
    arrivalOptions,
    cateringOptions,
    medicalOptions,
    atmosphereOptions,
    localTransferOptions,
    trainingPitchOptions,
    insuranceOptions,
    extraOptions,
  };
}

export function sanitizeSelection(catalog: LogisticsOptionCatalog, rawSel: Partial<AwayLogisticsSelection> | null | undefined): AwayLogisticsSelection {
  const pickValid = <T extends { id: string; available?: boolean }>(list: T[], val: any, fallbackPref?: string): T => {
    const found = list.find((x) => x.id === val && x.available !== false);
    if (found) return found;
    if (fallbackPref) {
      const pref = list.find((x) => x.id === fallbackPref && x.available !== false);
      if (pref) return pref;
    }
    return list.find((x) => x.available !== false) || list[0];
  };

  const tr = pickValid(catalog.transportOptions, rawSel?.transport, catalog.isSameCity ? "local_bus" : catalog.distKm > 900 ? "flight_regular" : "train_coupe");
  const del = pickValid(catalog.delegationOptions, rawSel?.delegation, "base");
  const hot = pickValid(catalog.hotelOptions, rawSel?.hotel, "business_4");
  const arr = pickValid(catalog.arrivalOptions, rawSel?.arrival, "minus_1");
  const cat = pickValid(catalog.cateringOptions, rawSel?.catering, "sport_menu");
  const med = pickValid(catalog.medicalOptions, rawSel?.medical, "standard_kit");
  const atm = pickValid(catalog.atmosphereOptions, rawSel?.atmosphere, "strict_regime");
  const loc = pickValid(catalog.localTransferOptions, rawSel?.localTransfer, "rented_bus");
  const rawPitch = (rawSel?.trainingPitch as string) === "stadium_recon" ? "rent_pitch" : rawSel?.trainingPitch;
  const trn = pickValid(catalog.trainingPitchOptions, rawPitch, "none");
  const ins = pickValid(catalog.insuranceOptions, rawSel?.insurance, "none");

  const extras: Partial<Record<TripExtraId, boolean>> = {};
  const rawExtras = rawSel?.extras && typeof rawSel.extras === "object" ? rawSel.extras : {};
  for (const ex of catalog.extraOptions) {
    if ((rawExtras as any)[ex.id] === true) extras[ex.id] = true;
  }

  const kp = rawSel?.kitPrep || ({} as any);
  return {
    transport: tr.id as TransportModeId,
    delegation: del.id as DelegationTierId,
    hotel: hot.id as HotelTierId,
    arrival: arr.id as ArrivalWindowId,
    catering: cat.id as CateringTierId,
    medical: med.id as MedicalTierId,
    atmosphere: atm.id as AtmosphereTierId,
    localTransfer: loc.id as LocalTransferId,
    trainingPitch: trn.id as TrainingPitchId,
    insurance: ins.id as InsuranceTierId,
    extras,
    kitPrep: {
      reserveKit: kp.reserveKit !== false,
      weatherGear: kp.weatherGear !== false,
      studsCheck: kp.studsCheck !== false,
      docsVerified: kp.docsVerified !== false,
      videoGear: kp.videoGear !== false,
      matchBalls: kp.matchBalls !== false,
    },
    customNote: sanitizeCustomNote(rawSel?.customNote),
  };
}

function computeInternalIncidentRisk(catalog: LogisticsOptionCatalog, sel: AwayLogisticsSelection): number {
  let trRisk = 5;
  if (sel.transport === "local_bus") trRisk = 5;
  else if (sel.transport === "local_minivans") trRisk = 3;
  else if (sel.transport === "local_camp") trRisk = 2;
  else if (sel.transport === "bus") trRisk = catalog.distKm > 450 ? 20 : 10;
  else if (sel.transport === "train_platzkart") trRisk = catalog.distKm > 1800 ? 12 : 7;
  else if (sel.transport === "train_coupe") trRisk = catalog.distKm > 2500 ? 6 : 3;
  else if (sel.transport === "train_sv") trRisk = catalog.distKm > 2500 ? 4 : 2;
  else if (sel.transport === "combo_air_rail") {
    const skyExtra = catalog.skyStatus.droneRisk || catalog.skyStatus.weatherRisk ? 10 : 0;
    trRisk = 8 + skyExtra;
  } else if (sel.transport === "flight_regular") {
    const skyExtra = !catalog.destAirport ? (catalog.skyStatus.droneRisk || catalog.skyStatus.weatherRisk ? 18 : 10) : (catalog.skyStatus.droneRisk && catalog.skyStatus.weatherRisk ? 22 : catalog.skyStatus.droneRisk ? 14 : catalog.skyStatus.weatherRisk ? 11 : 0);
    trRisk = (catalog.destAirport ? 12 : 20) + skyExtra;
  } else if (sel.transport === "flight_comfort") {
    const skyExtra = !catalog.destAirport ? (catalog.skyStatus.droneRisk || catalog.skyStatus.weatherRisk ? 18 : 10) : (catalog.skyStatus.droneRisk && catalog.skyStatus.weatherRisk ? 22 : catalog.skyStatus.droneRisk ? 14 : catalog.skyStatus.weatherRisk ? 11 : 0);
    trRisk = (catalog.destAirport ? 7 : 13) + Math.round(skyExtra * 0.85);
  } else if (sel.transport === "flight_charter") {
    const skyExtra = !catalog.destAirport ? (catalog.skyStatus.droneRisk || catalog.skyStatus.weatherRisk ? 18 : 10) : (catalog.skyStatus.droneRisk && catalog.skyStatus.weatherRisk ? 22 : catalog.skyStatus.droneRisk ? 14 : catalog.skyStatus.weatherRisk ? 11 : 0);
    trRisk = 2 + Math.round(skyExtra * 0.45);
  }

  let hotRisk = sel.hotel === "economy_3" ? 16 : sel.hotel === "business_4" ? 5 : 2;
  if (sel.extras?.security_guard || sel.extras?.acoustic_isolation) {
    hotRisk = Math.max(1, hotRisk - 6);
  }
  const catRisk = sel.catering === "hotel_buffet" ? 10 : sel.catering === "sport_menu" ? 2 : 0;
  const locRisk = sel.localTransfer === "rented_bus" ? 10 : sel.localTransfer === "branded_coach" ? 4 : 0;
  const atmRisk = sel.atmosphere === "family_guests" ? 5 : sel.atmosphere === "media_open" ? 4 : 0;
  const kp = sel.kitPrep;
  const missingKit = [kp.reserveKit, kp.weatherGear, kp.studsCheck, kp.docsVerified, kp.videoGear, kp.matchBalls].filter((v) => !v).length;

  let raw = trRisk + hotRisk + catRisk + locRisk + atmRisk + missingKit * 5;
  if (sel.insurance === "backup_plan") raw = Math.round(raw * 0.35);
  else if (sel.insurance === "standby_charter") raw = Math.round(raw * 0.1);
  return Math.round(clampNum(raw, 1, 75));
}

export function computeLogisticsPlanMeta(
  catalog: LogisticsOptionCatalog,
  sel: AwayLogisticsSelection,
  existingIncident?: TravelIncident | null,
  weatherStr?: string
): {
  totalCost: number;
  travelHours: number;
  summaryLine: string;
  factualSummary: string;
} {
  const tr = catalog.transportOptions.find((x) => x.id === sel.transport) || catalog.transportOptions[0];
  const del = catalog.delegationOptions.find((x) => x.id === sel.delegation) || catalog.delegationOptions[0];
  const hot = catalog.hotelOptions.find((x) => x.id === sel.hotel) || catalog.hotelOptions[0];
  const arr = catalog.arrivalOptions.find((x) => x.id === sel.arrival) || catalog.arrivalOptions[0];
  const cat = catalog.cateringOptions.find((x) => x.id === sel.catering) || catalog.cateringOptions[0];
  const med = catalog.medicalOptions.find((x) => x.id === sel.medical) || catalog.medicalOptions[0];
  const atm = catalog.atmosphereOptions.find((x) => x.id === sel.atmosphere) || catalog.atmosphereOptions[0];
  const loc = catalog.localTransferOptions.find((x) => x.id === sel.localTransfer) || catalog.localTransferOptions[0];
  const trn = catalog.trainingPitchOptions.find((x) => x.id === sel.trainingPitch) || catalog.trainingPitchOptions[0];
  const ins = catalog.insuranceOptions.find((x) => x.id === sel.insurance) || catalog.insuranceOptions[0];

  const pickedExtras = catalog.extraOptions.filter((ex) => !!sel.extras?.[ex.id]);
  const extrasDirectCost = pickedExtras.reduce((acc, ex) => acc + ex.cost, 0);

  const hotelCost = roundMoney(hot.baseCost * arr.hotelMultiplier);
  const totalCost = roundMoney(
    tr.cost + del.cost + hotelCost + cat.cost + med.cost + atm.cost + loc.cost + trn.cost + ins.cost + extrasDirectCost
  );

  const missingLabels: string[] = [];
  if (!sel.kitPrep.reserveKit) missingLabels.push("резервный комплект формы");
  if (!sel.kitPrep.weatherGear) missingLabels.push("погодная экипировка");
  if (!sel.kitPrep.studsCheck) missingLabels.push("проверка шипов под газон");
  if (!sel.kitPrep.docsVerified) missingLabels.push("документы и допуски делегации");
  if (!sel.kitPrep.videoGear) missingLabels.push("видеооборудование и связь штаба");
  if (!sel.kitPrep.matchBalls) missingLabels.push("мячи и тренировочный инвентарь");

  const fanTag = del.id === "fan_support" ? " · Гостевой сектор" : del.id === "vip_board" ? " · Руководство + фанаты" : "";
  const summaryLine = `${tr.label} · ${hot.label} · ${arr.label}${fanTag}`;

  const incText = existingIncident && !existingIncident.resolved
    ? ` Дорожная накладка (не устранена): ${existingIncident.title} — ${existingIncident.description}`
    : existingIncident && existingIncident.resolved
      ? ` Дорожная накладка («${existingIncident.title}») устранена до игры.`
      : "";
  const kitText = missingLabels.length
    ? ` Не отмечены в чек-листе: ${missingLabels.join(", ")}.`
    : " Чек-лист инвентаря и документов выполнен полностью (6/6).";

  const extrasText = pickedExtras.length
    ? ` Дополнительные опции: ${pickedExtras.map((x) => x.label).join(", ")}.`
    : "";
  const noteText = sel.customNote ? ` Особое поручение руководителя: «${sel.customNote}».` : "";
  const wPart = weatherStr ? ` Погода в день матча: ${weatherStr}.` : "";
  const skyPart = catalog.skyStatus?.headline ? ` Дорожная и воздушная обстановка: ${catalog.skyStatus.headline}.` : "";

  const factualSummary = `Маршрут: ${catalog.originCity} → ${catalog.destCity} (${catalog.distKm} км${catalog.timezoneShiftH ? `, разница часовых поясов ${catalog.timezoneShiftH} ч` : ""}).${wPart}${skyPart} Транспорт: ${tr.label} (~${tr.travelHours} ч). Заезд: ${arr.label}. Проживание: ${hot.label}. Питание: ${cat.label}. Медицина: ${med.label}. Режим и атмосфера: ${atm.label}. Трансфер в городе: ${loc.label}. Поле и разведка: ${trn.label}. Резервный план: ${ins.label}. Делегация: ${del.label}.${extrasText}${noteText}${incText}${kitText}`;

  return {
    totalCost,
    travelHours: tr.travelHours,
    summaryLine,
    factualSummary,
  };
}

function rollTravelIncident(catalog: LogisticsOptionCatalog, sel: AwayLogisticsSelection, riskPercent: number, uid: () => string): TravelIncident | null {
  const roll = Math.random() * 100;
  if (roll >= riskPercent) return null;

  const pool: Omit<TravelIncident, "id" | "resolved">[] = [];
  const isFlight = sel.transport === "flight_regular" || sel.transport === "flight_comfort" || sel.transport === "flight_charter" || sel.transport === "combo_air_rail";
  if (isFlight) {
    if (catalog.skyStatus?.droneRisk) {
      pool.push({
        title: "Закрытие аэропорта — план «Ковёр»",
        description: `В воздушной зоне г. ${catalog.destCity} или аэропорту вылета ввели временные ограничения. Авиарейс задержан или ушёл на запасной аэродром.`,
        fixCost: roundMoney((catalog.canUseRail ? 2400 : 3400) * catalog.scaleFactor),
        fixLabel: catalog.canUseRail
          ? "Экстренно пересадить команду в купе ближайшего поезда и подать автобус на вокзал"
          : "Зафрахтовать резервный борт после снятия ограничений и VIP-трансфер",
      });
    }
    if (catalog.skyStatus?.weatherRisk) {
      pool.push({
        title: "Задержка вылета по метеоусловиям",
        description: `Аэропорт г. ${catalog.destCity} приостановил приём судов по погоде, команда задержалась в терминале на 4.5 часа.`,
        fixCost: roundMoney(2100 * catalog.scaleFactor),
        fixLabel: "Оплатить бизнес-зал с зонами отдыха и ускоренный трансфер до отеля",
      });
    }
    if (sel.transport === "combo_air_rail") {
      pool.push({
        title: "Сбой стыковки между аэропортом и экспрессом",
        description: "Вылет сдвинулся на час, и команда не успевала на запланированный рейс «Ласточки».",
        fixCost: roundMoney(1750 * catalog.scaleFactor),
        fixLabel: "Заказать подачу частного парка микроавтобусов прямо к выходу терминала",
      });
    } else if (sel.transport !== "flight_charter") {
      pool.push({
        title: "Задержка рейса и досмотр спортивного багажа",
        description: `Вылет в г. ${catalog.destCity} сдвинулся на 2.5 часа, команда добралась до отеля поздней ночью.`,
        fixCost: roundMoney(1900 * catalog.scaleFactor),
        fixLabel: "Заказать приоритетную доставку баулов и восстановление в отеле",
      });
    }
  }
  if (sel.transport === "train_platzkart") {
    pool.push({
      title: "Шум в общем вагоне и ночные остановки",
      description: "Соседние пассажиры в плацкартном вагоне и яркий свет на станциях мешали игрокам выспаться в дороге.",
      fixCost: roundMoney(1600 * catalog.scaleFactor),
      fixLabel: "Снять тихие номера дневного отдыха по прибытии и устроить восстановительный сон",
    });
  }
  if (sel.transport === "bus" && catalog.distKm > 300) {
    pool.push({
      title: "Многокилометровый затор на трассе",
      description: `Клубный автобус простоял 3 часа на ремонте трассы по пути в г. ${catalog.destCity}.`,
      fixCost: roundMoney(1650 * catalog.scaleFactor),
      fixLabel: "Арендовать зал ЛФК и восстановительную зону в отеле",
    });
  }
  if (sel.hotel === "economy_3" && !sel.extras?.security_guard && !sel.extras?.acoustic_isolation) {
    pool.push({
      title: "Шумное мероприятие / салют у гостиницы",
      description: "В соседнем зале отеля допоздна проходило мероприятие, нарушившее тихий режим команды.",
      fixCost: roundMoney(2200 * catalog.scaleFactor),
      fixLabel: "Переселить основу в тихое крыло или соседний бизнес-отель",
    });
  }
  if (sel.catering === "hotel_buffet") {
    pool.push({
      title: "Сбой в питании делегации",
      description: "Ужин в общем ресторане отеля подали с задержкой и без привычного спортивного рациона.",
      fixCost: roundMoney(1300 * catalog.scaleFactor),
      fixLabel: "Закупить спортивное питание и заказать отдельный кейтеринг",
    });
  }
  if (sel.localTransfer === "rented_bus") {
    pool.push({
      title: "Пробка на подъезде к стадиону",
      description: "Арендованный автобус попал в затор перед стадионом, время на предматчевую разминку сократилось.",
      fixCost: roundMoney(1450 * catalog.scaleFactor),
      fixLabel: "Согласовать альтернативный подъезд к арене через дежурного инспектора",
    });
  }
  if (sel.atmosphere === "media_open") {
    pool.push({
      title: "Незапланированный ажиотаж в холле отеля",
      description: "После открытого влога у гостиницы собралась толпа блогеров и местных болельщиков.",
      fixCost: roundMoney(1100 * catalog.scaleFactor),
      fixLabel: "Выставить охрану у лифтов и перевести команду на закрытый выход",
    });
  }
  if (!sel.kitPrep.studsCheck || !sel.kitPrep.weatherGear || !sel.kitPrep.videoGear) {
    pool.push({
      title: "Накладка с экипировкой и оборудованием",
      description: "При проверке багажа выяснилось, что часть шипов, утепления или штабной техники осталась на базе.",
      fixCost: roundMoney(1250 * catalog.scaleFactor),
      fixLabel: "Докупить недостающую экипировку и арендовать инвентарь на месте",
    });
  }

  if (!pool.length) {
    pool.push({
      title: "Заминка при заселении и разборе багажа",
      description: "Задержка с расселением в гостинице сдвинула вечернее командное собрание на час.",
      fixCost: roundMoney(1350 * catalog.scaleFactor),
      fixLabel: "Привлечь локального координатора для ускоренного заселения",
    });
  }

  const picked = pool[Math.floor(Math.random() * pool.length)];
  return {
    id: uid(),
    ...picked,
    resolved: false,
  };
}

function buildFactualTeamLogisticsDossier(
  ctx: AwayLogisticsServerContext,
  f: any,
  tid: string,
  geo: ReturnType<typeof isAwayOrTravelFixture>,
  weatherStr?: string
): {
  organized: boolean;
  aiManaged: boolean;
  rec: AwayLogisticsRecord | null;
  signature: string;
  summaryLine: string;
  dossier: string;
} {
  const db = ctx.getDb();
  const key = `${f.id}:${tid}`;
  const rec: AwayLogisticsRecord | null = db?.awayLogistics?.[key] || null;
  const catalog = buildLogisticsCatalog(ctx, f, tid);
  const wStr = String(weatherStr || f?.weather || f?.weatherShort || "").trim();

  if (rec && rec.confirmedAt) {
    const sel = sanitizeSelection(catalog, rec.selection);
    const meta = computeLogisticsPlanMeta(catalog, sel, rec.incident, wStr);
    const incSig = rec.incident ? `${rec.incident.id}:${rec.incident.resolved ? 1 : 0}` : "none";
    const signature = `org:${f.id}:${tid}:${rec.updatedAt || rec.confirmedAt}:${incSig}:${wStr}`;
    return {
      organized: true,
      aiManaged: false,
      rec,
      signature,
      summaryLine: meta.summaryLine,
      dossier: meta.factualSummary,
    };
  }

  const clubOwned = typeof ctx.isClubOwned === "function" ? ctx.isClubOwned(tid) : true;
  if (!clubOwned) {
    const signature = `ai:${f.id}:${tid}:${geo.originCity}:${geo.destCity}:${geo.distKm}:${wStr}`;
    const dossier = `Маршрут: ${geo.originCity} → ${geo.destCity} (${geo.distKm} км${geo.timezoneShiftH ? `, разница поясов ${geo.timezoneShiftH} ч` : ""}).${wStr ? ` Погода на стадионе: ${wStr}.` : ""} Клуб без владельца — штатный выезд клуба организован стандартно под лигу (своевременный выезд, отель 4★, питание, врач).`;
    return {
      organized: true,
      aiManaged: true,
      rec: null,
      signature,
      summaryLine: "Штатный выезд клуба (под управлением ИИ)",
      dossier,
    };
  }

  const signature = `unorg:${f.id}:${tid}:${geo.originCity}:${geo.destCity}:${geo.distKm}:${wStr}`;
  const dossier = `Маршрут: ${geo.originCity} → ${geo.destCity} (${geo.distKm} км${geo.timezoneShiftH ? `, разница поясов ${geo.timezoneShiftH} ч` : ""}).${wStr ? ` Погода на стадионе: ${wStr}.` : ""} Клуб не организовал выездную логистику заранее: команда добиралась экстренным спонтанным способом в последний момент без заранее забронированного транспорта, гостиницы с восстановлением, спецменю и предыгровой подготовки на месте.`;
  return {
    organized: false,
    aiManaged: false,
    rec: null,
    signature,
    summaryLine: "Спонтанный выезд (логистика не была организована заранее)",
    dossier,
  };
}

export const AWAY_LOGISTICS_EVAL_GUIDE = `При оценке выездной логистики в 1-й части учитывай комплексно и живо, без шаблонных правил:
- дистанцию, время в пути, разницу часовых поясов и соответствие окна заезда;
- транспорт (плацкарт, купе, СВ, комбо авиа+поезд, чартер, минивэны, загородная база) и обстановку на маршруте («Ковёр», погода, отсутствие аэропорта, страховка/резерв);
- проживание, питание, медаппаратуру (крио, NormaTec), режим и атмосферу (казарма, командный ужин, медиа-влог, приезд семей);
- трансфер к арене, предматчевую тренировку, доп. сервисы, экипировку, поручение руководства, наличие/устранение дорожных накладок и погоду.`;


function persistLogisticsEvaluation(
  ctx: AwayLogisticsServerContext,
  f: any,
  tid: string,
  info: ReturnType<typeof buildFactualTeamLogisticsDossier>,
  evObj: AwayLogisticsAiEvaluation,
  saveDb = true
) {
  const db = ctx.getDb();
  const key = `${f.id}:${tid}`;
  if (info.rec && db?.awayLogistics?.[key]) {
    db.awayLogistics[key].aiEvaluation = evObj;
    db.awayLogistics[key].promptSummary = info.dossier;
    db.awayLogistics[key].summaryLine = info.summaryLine;
  } else {
    if (!f.logisticsAiEval || typeof f.logisticsAiEval !== "object") f.logisticsAiEval = {};
    f.logisticsAiEval[tid] = evObj;
  }
  if (saveDb) ctx.save();
}

export function saveFixtureLogisticsAiEvalFromMatch(
  ctx: AwayLogisticsServerContext,
  f: any,
  rawEvalBySide: any,
  weatherStr?: string
): Record<"home" | "away", AwayLogisticsAiEvaluation | null> {
  const out: Record<"home" | "away", AwayLogisticsAiEvaluation | null> = { home: null, away: null };
  if (!f || !f.id) return out;
  const db = ctx.getDb();
  const sides: Array<"home" | "away"> = ["home", "away"];
  const travelSides = sides.filter((s) => {
    const tid = f[s];
    return Boolean(tid) && isAwayOrTravelFixture(ctx, f, tid).needsTravel;
  });
  if (!travelSides.length) return out;

  const looksLikeDirectEvalObj =
    rawEvalBySide &&
    typeof rawEvalBySide === "object" &&
    !Array.isArray(rawEvalBySide) &&
    !rawEvalBySide.home &&
    !rawEvalBySide.away &&
    (rawEvalBySide.impactSummary !== undefined ||
      rawEvalBySide.firstHalfEffect !== undefined ||
      rawEvalBySide.secondHalfEffect !== undefined ||
      rawEvalBySide.energyDelta !== undefined ||
      rawEvalBySide.powerMod !== undefined);

  let changed = false;
  for (const side of travelSides) {
    const tid = f[side];
    const geo = isAwayOrTravelFixture(ctx, f, tid);
    if (!geo.needsTravel) continue;
    const info = buildFactualTeamLogisticsDossier(ctx, f, tid, geo, weatherStr);
    const key = `${f.id}:${tid}`;
    const cached: AwayLogisticsAiEvaluation | null = info.rec
      ? (info.rec.aiEvaluation || null)
      : (f.logisticsAiEval?.[tid] || null);

    const raw =
      rawEvalBySide?.[side] ||
      rawEvalBySide?.[tid] ||
      (travelSides.length === 1 && looksLikeDirectEvalObj ? rawEvalBySide : null);

    if (raw && typeof raw === "object") {
      const energyDelta = Math.round(clampNum(Number(raw.energyDelta ?? 0) || 0, -12, 5));
      const powerMod = +clampNum(Number(raw.powerMod ?? 0) || 0, -0.55, 0.38).toFixed(2);
      const homeEdgeMitigation = +clampNum(Number(raw.homeEdgeMitigation ?? 0) || 0, 0, 0.1).toFixed(2);
      const impactSummary =
        String(raw.impactSummary || raw.summary || "").trim() ||
        "Команда завершила выезд и подошла к игре в соответствии с графиком поездки.";
      const firstHalfEffect =
        String(raw.firstHalfEffect || raw.first_half_effect || "").trim() || "Штатный вход в игру";
      const secondHalfEffect =
        String(raw.secondHalfEffect || raw.second_half_effect || "").trim() ||
        "Стандартная выносливость по ходу второго тайма";

      const evObj: AwayLogisticsAiEvaluation = {
        signature: info.signature,
        evaluatedBy: "ai",
        energyDelta,
        powerMod,
        homeEdgeMitigation,
        impactSummary,
        firstHalfEffect,
        secondHalfEffect,
        evaluatedAt: new Date().toISOString(),
      };
      persistLogisticsEvaluation(ctx, f, tid, info, evObj, false);
      changed = true;
      out[side] = evObj;
      continue;
    }

    if (cached && cached.signature === info.signature && cached.evaluatedBy === "ai") {
      out[side] = cached;
      continue;
    }

    out[side] = cached && cached.signature === info.signature && cached.evaluatedBy === "ai" ? cached : null;
  }

  if (changed) ctx.save();
  return out;
}

export async function ensureFixtureLogisticsAiImpact(
  ctx: AwayLogisticsServerContext,
  f: any,
  weatherStr?: string
): Promise<void> {
  if (!f || !f.id) return;
  const db = ctx.getDb();
  const tids = [f.home, f.away].filter((tid, i, arr) => Boolean(tid) && arr.indexOf(tid) === i);
  let changed = false;
  for (const tid of tids) {
    const geo = isAwayOrTravelFixture(ctx, f, tid);
    if (!geo.needsTravel) continue;
    const info = buildFactualTeamLogisticsDossier(ctx, f, tid, geo, weatherStr);
    const key = `${f.id}:${tid}`;
    if (info.rec && db?.awayLogistics?.[key]) {
      if (db.awayLogistics[key].promptSummary !== info.dossier || db.awayLogistics[key].summaryLine !== info.summaryLine) {
        db.awayLogistics[key].promptSummary = info.dossier;
        db.awayLogistics[key].summaryLine = info.summaryLine;
        changed = true;
      }
    }
  }
  if (changed) ctx.save();
}

/**
 * Used by computePlayerFatigue, computeLightMatchProfile, buildCtx, and buildUser in server.ts.
 */
export function getAwayLogisticsMatchImpact(
  ctx: AwayLogisticsServerContext,
  f: any,
  tid: string
): {
  isAwayTravel: boolean;
  organized: boolean;
  aiEvaluated: boolean;
  distKm: number;
  destCity: string;
  energyDelta: number;
  powerMod: number;
  homeEdgeMitigation: number;
  impactSummary: string;
  firstHalfEffect: string;
  secondHalfEffect: string;
  summaryLine: string;
  dossier: string;
  promptSummary: string;
} {
  const empty = {
    isAwayTravel: false,
    organized: false,
    aiEvaluated: false,
    distKm: 0,
    destCity: "",
    energyDelta: 0,
    powerMod: 0,
    homeEdgeMitigation: 0,
    impactSummary: "",
    firstHalfEffect: "",
    secondHalfEffect: "",
    summaryLine: "",
    dossier: "",
    promptSummary: "",
  };
  if (!f || !f.id || !tid) return empty;
  const geo = isAwayOrTravelFixture(ctx, f, tid);
  if (!geo.needsTravel) return empty;

  const info = buildFactualTeamLogisticsDossier(ctx, f, tid, geo);
  const ev: AwayLogisticsAiEvaluation | null = info.rec
    ? (info.rec.aiEvaluation || null)
    : (f.logisticsAiEval?.[tid] || null);

  const hasEv = !!(ev && ev.signature);
  const aiEvaluated = !!(ev && ev.evaluatedBy === "ai");

  const aiVerdictPart = hasEv
    ? ` Вердикт по выезду из 1-го тайма: ${ev!.impactSummary} (1-й тайм: ${ev!.firstHalfEffect}; 2-й тайм: ${ev!.secondHalfEffect}).`
    : "";

  return {
    isAwayTravel: true,
    organized: info.organized,
    aiEvaluated,
    distKm: geo.distKm,
    destCity: geo.destCity,
    energyDelta: hasEv ? Number(ev!.energyDelta || 0) : 0,
    powerMod: hasEv ? Number(ev!.powerMod || 0) : 0,
    homeEdgeMitigation: hasEv ? Number(ev!.homeEdgeMitigation || 0) : 0,
    impactSummary: ev?.impactSummary || "",
    firstHalfEffect: ev?.firstHalfEffect || "",
    secondHalfEffect: ev?.secondHalfEffect || "",
    summaryLine: info.summaryLine,
    dossier: info.dossier,
    promptSummary: `${info.dossier}${aiVerdictPart}`,
  };
}

export function getClubAwayFixturesSummary(ctx: AwayLogisticsServerContext, tid: string) {
  const db = ctx.getDb();
  if (!db.awayLogistics || typeof db.awayLogistics !== "object") db.awayLogistics = {};
  const curS = ctx.S();
  const upcomingAway = (db.fixtures || [])
    .filter((f: any) => (!f.season || f.season === curS) && f.status === "scheduled" && (f.home === tid || f.away === tid))
    .sort((a: any, b: any) => ctx.realAt(a).getTime() - ctx.realAt(b).getTime() || `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .map((f: any) => {
      const geo = isAwayOrTravelFixture(ctx, f, tid);
      if (!geo.needsTravel) return null;
      const key = `${f.id}:${tid}`;
      const rec: AwayLogisticsRecord | null = db.awayLogistics[key] || null;
      const oppId = f.home === tid ? f.away : f.home;
      const compRaw = String(f.comp || "");
      const compStageLow = String(f.cupStage || "").toLowerCase();
      const compLblLow = String(f.label || "").toLowerCase();
      const tdKey = compRaw === "cup"
        ? ((f.cupPath === "rpl_group" || f.cupPath === "rpl_playoff" || f.cupPath === "superfinal" || compStageLow === "superfinal" || compStageLow.startsWith("rpl_") || compLblLow.includes("путь рпл") || compLblLow.includes("пути рпл") || (!f.cupPath && !f.cupStage && Number(f.round) >= 1 && Number(f.round) <= 6)) ? "cup_rpl" : "cup_regions")
        : (compRaw === "playoff_rpl_fnl" ? "playoff" : compRaw);
      const clubOwned = typeof ctx.isClubOwned === "function" ? ctx.isClubOwned(tid) : true;
      const tdForComp =
        clubOwned &&
        db.settings?.techDefeat === true &&
        compRaw !== "friendly_match" &&
        (!Array.isArray(db.settings?.techDefeatComps) ||
          db.settings.techDefeatComps.includes(tdKey) ||
          (compRaw === "cup" && db.settings.techDefeatComps.includes("cup")));
      const lockInfo = getAwayLogisticsLockInfo(ctx, f, Date.now(), tid);
      return {
        fixtureId: f.id,
        role: geo.role,
        organized: !!(rec && rec.confirmedAt),
        aiManaged: !clubOwned,
        distKm: geo.distKm,
        destCity: geo.destCity,
        destStadium: geo.destStadium,
        oppName: ctx.tn(oppId),
        summaryLine: rec?.summaryLine || (!clubOwned ? "Выезд обеспечивает ИИ (клуб без владельца — без ТП)" : (tdForComp ? "Выезд не организован — неявка, ТН 0:3 и штраф КДК" : "Выезд не организован (для этой лиги Авто-ТН выключен)")),
        aiSummary: rec?.aiEvaluation?.impactSummary || "",
        hasUnresolvedIncident: !!(rec?.incident && !rec.incident.resolved),
        hasRealSchedule: lockInfo.kickoffAt !== null,
        logisticsLockAt: lockInfo.lockAt,
        logisticsLocked: lockInfo.locked,
        logisticsLockExempt: !!lockInfo.exempt,
      };
    })
    .filter(Boolean);

  const clubOwned = typeof ctx.isClubOwned === "function" ? ctx.isClubOwned(tid) : true;
  const byFixtureId: Record<string, any> = {};
  let unplannedCount = 0;
  for (const item of upcomingAway as any[]) {
    byFixtureId[item.fixtureId] = item;
    if (clubOwned && !item.organized) unplannedCount++;
  }
  return { unplannedCount, byFixtureId };
}

export function getAllClubAwaySummaries(ctx: AwayLogisticsServerContext): Map<string, { unplannedCount: number; byFixtureId: Record<string, any> }> {
  const db = ctx.getDb();
  if (!db.awayLogistics || typeof db.awayLogistics !== "object") db.awayLogistics = {};
  const curS = ctx.S();
  const out = new Map<string, { unplannedCount: number; byFixtureId: Record<string, any> }>();
  const ensureSlot = (tid: string) => {
    let slot = out.get(tid);
    if (!slot) {
      slot = { unplannedCount: 0, byFixtureId: {} };
      out.set(tid, slot);
    }
    return slot;
  };
  for (const f of db.fixtures || []) {
    if (!f || (f.season && f.season !== curS) || f.status !== "scheduled") continue;
    for (const tid of [f.home, f.away]) {
      if (!tid) continue;
      const geo = isAwayOrTravelFixture(ctx, f, tid);
      if (!geo.needsTravel) continue;
      const key = `${f.id}:${tid}`;
      const rec: AwayLogisticsRecord | null = db.awayLogistics[key] || null;
      const organized = !!(rec && rec.confirmedAt);
      const clubOwned = typeof ctx.isClubOwned === "function" ? ctx.isClubOwned(tid) : true;
      const slot = ensureSlot(tid);
      slot.byFixtureId[f.id] = { fixtureId: f.id, organized };
      if (clubOwned && !organized) slot.unplannedCount++;
    }
  }
  return out;
}

function sanitizeClientRecord(rec: AwayLogisticsRecord | null) {
  if (!rec) return null;
  return {
    key: rec.key,
    fixtureId: rec.fixtureId,
    teamId: rec.teamId,
    season: rec.season,
    originCity: rec.originCity,
    destCity: rec.destCity,
    destStadium: rec.destStadium,
    distKm: rec.distKm,
    timezoneShiftH: rec.timezoneShiftH,
    selection: rec.selection,
    totalCost: rec.totalCost,
    paidAmount: rec.paidAmount,
    travelHours: rec.travelHours,
    incident: rec.incident
      ? {
          id: rec.incident.id,
          title: rec.incident.title,
          description: rec.incident.description,
          fixCost: rec.incident.fixCost,
          fixLabel: rec.incident.fixLabel,
          resolved: !!rec.incident.resolved,
          resolvedAt: rec.incident.resolvedAt,
        }
      : null,
    summaryLine: rec.summaryLine,
    aiEvaluation: rec.aiEvaluation
      ? {
          evaluatedBy: rec.aiEvaluation.evaluatedBy,
          impactSummary: rec.aiEvaluation.impactSummary,
          firstHalfEffect: rec.aiEvaluation.firstHalfEffect,
          secondHalfEffect: rec.aiEvaluation.secondHalfEffect,
          evaluatedAt: rec.aiEvaluation.evaluatedAt,
        }
      : null,
    updatedAt: rec.updatedAt,
    confirmedAt: rec.confirmedAt,
  };
}

export function registerAwayLogisticsRoutes(app: Express, ctx: AwayLogisticsServerContext) {
  app.get("/api/club/logistics", ctx.needClub, (req: any, res: Response) => {
    const db = ctx.getDb();
    if (!db.awayLogistics || typeof db.awayLogistics !== "object") db.awayLogistics = {};
    const tid = req.tid;
    const t = ctx.team(tid);
    if (!t) return ctx.fail(res, "Клуб не найден", 404);

    const curS = ctx.S();
    const myUpcoming = (db.fixtures || [])
      .filter((f: any) => (!f.season || f.season === curS) && f.status === "scheduled" && (f.home === tid || f.away === tid))
      .sort((a: any, b: any) => ctx.realAt(a).getTime() - ctx.realAt(b).getTime() || `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

    const trips = myUpcoming
      .map((f: any) => {
        const geo = isAwayOrTravelFixture(ctx, f, tid);
        if (!geo.needsTravel) return null;
        const catalog = buildLogisticsCatalog(ctx, f, tid);
        const key = `${f.id}:${tid}`;
        const savedRaw: AwayLogisticsRecord | null = db.awayLogistics[key] || null;
        const oppId = f.home === tid ? f.away : f.home;
        const defaultSelection = sanitizeSelection(catalog, savedRaw?.selection || {});
        const meta = computeLogisticsPlanMeta(catalog, defaultSelection, savedRaw?.incident || null);

        const lockInfo = getAwayLogisticsLockInfo(ctx, f, Date.now(), tid);
        return {
          fixture: {
            ...ctx.pubFx(f),
            oppId,
            oppName: ctx.tn(oppId),
            oppLogo: ctx.teamLogo(oppId),
            compName: ctx.compName(f.comp),
            logisticsLockAt: lockInfo.lockAt,
            logisticsLocked: lockInfo.locked,
            logisticsLockExempt: !!lockInfo.exempt,
          },
          role: geo.role,
          catalog,
          organized: !!(savedRaw && savedRaw.confirmedAt),
          logisticsLockAt: lockInfo.lockAt,
          logisticsLocked: lockInfo.locked,
          logisticsLockExempt: !!lockInfo.exempt,
          saved: sanitizeClientRecord(
            savedRaw
              ? { ...savedRaw, selection: sanitizeSelection(catalog, savedRaw.selection) }
              : null
          ),
          defaultSelection,
          preview: {
            totalCost: savedRaw ? savedRaw.totalCost : meta.totalCost,
            travelHours: savedRaw ? savedRaw.travelHours : meta.travelHours,
            summaryLine: savedRaw ? savedRaw.summaryLine : meta.summaryLine,
          },
        };
      })
      .filter(Boolean);

    const recentLogs = Object.values(db.awayLogistics || {})
      .filter((r: any) => r && r.teamId === tid)
      .sort((a: any, b: any) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
      .slice(0, 10)
      .map((r: any) => sanitizeClientRecord(r));

    res.json({
      team: {
        id: t.id,
        name: t.name,
        city: normalizeCityName(t.city) || "Москва",
        stadium: t.stadium || "",
        budget: Number(t.budget || 0),
        formattedBudget:
          Number(t.budget || 0) < 0
            ? "-€" + Math.abs(Math.round(Number(t.budget || 0))).toLocaleString("ru-RU")
            : "€" + Math.round(Number(t.budget || 0)).toLocaleString("ru-RU"),
      },
      trips,
      unplannedCount: trips.filter((x: any) => !x.organized).length,
      recentLogs,
    });
  });

  app.post("/api/club/logistics/save", ctx.needClub, (req: any, res: Response) => {
    const db = ctx.getDb();
    if (!db.awayLogistics || typeof db.awayLogistics !== "object") db.awayLogistics = {};
    const tid = req.tid;
    const t = ctx.team(tid);
    if (!t) return ctx.fail(res, "Клуб не найден", 404);

    const fixtureId = String(req.body?.fixtureId || "").trim();
    const f = ctx.fx(fixtureId);
    if (!f) return ctx.fail(res, "Матч не найден", 404);
    if (f.status !== "scheduled") return ctx.fail(res, "Матч уже начался или завершён — изменить выезд нельзя", 400);
    if (getAwayLogisticsLockInfo(ctx, f, Date.now(), tid).locked) {
      return ctx.fail(res, "До начала матча осталось менее 1 часа — оформить или изменить выездную логистику уже нельзя", 400);
    }

    const geo = isAwayOrTravelFixture(ctx, f, tid);
    if (!geo.needsTravel) return ctx.fail(res, "Этот матч проходит дома — организация выезда не требуется", 400);

    const catalog = buildLogisticsCatalog(ctx, f, tid);
    const sel = sanitizeSelection(catalog, req.body?.selection || {});
    const key = `${f.id}:${tid}`;
    const prevRec: AwayLogisticsRecord | undefined = db.awayLogistics[key];
    const prevPaid = Number(prevRec?.paidAmount || 0);
    const prevNote = sanitizeCustomNote(prevRec?.selection?.customNote);
    if (sel.customNote && sel.customNote !== prevNote) {
      const actor = resolveActor(req);
      const adCheck = verifyAndConsumeAdProof(
        req.body?.adProof,
        "logistics_note",
        actor.actorKey,
        true,
        req.me?.role
      );
      if (!adCheck.ok) {
        return ctx.fail(res, adCheck.error, 400);
      }
    }

    let incident: TravelIncident | null = prevRec?.incident || null;
    const baseMeta = computeLogisticsPlanMeta(catalog, sel, incident);

    const deltaCost = baseMeta.totalCost - prevPaid;
    const curBudget = Number(t.budget || 0);
    if (deltaCost > 0 && curBudget < deltaCost) {
      return ctx.fail(
        res,
        `Недостаточно средств на выезд! Требуется доплата €${deltaCost.toLocaleString("ru-RU")}, а на балансе клуба €${Math.round(curBudget).toLocaleString("ru-RU")}. Выберите другой вариант транспорта или размещения.`,
        400
      );
    }
    if (deltaCost > 0 && req.me?.role !== "admin") {
      const lim = checkBankSpendingLimit(db, tid, "logistics", baseMeta.totalCost);
      if (!lim.ok) {
        return ctx.fail(res, (lim as { ok: false; error: string }).error, 400);
      }
    }

    if (!prevRec) {
      const internalRisk = computeInternalIncidentRisk(catalog, sel);
      incident = rollTravelIncident(catalog, sel, internalRisk, ctx.uid);
    } else if (incident && !incident.resolved) {
      if (
        sel.insurance === "standby_charter" ||
        sel.insurance === "backup_plan" ||
        (sel.transport === "flight_charter" && sel.hotel === "resort_5")
      ) {
        incident = {
          ...incident,
          resolved: true,
          resolvedAt: new Date().toISOString(),
        };
      }
    }

    const finalMeta = computeLogisticsPlanMeta(catalog, sel, incident);
    const nowIso = new Date().toISOString();

    if (deltaCost !== 0) {
      const prevBudget = Number(t.budget || 0);
      t.budget = prevBudget - deltaCost;
      if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
      const oppName = ctx.tn(f.home === tid ? f.away : f.home);
      db.budgetHistory.push({
        id: ctx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: -deltaCost,
        prevBudget,
        newBudget: t.budget,
        type: "away_logistics",
        typeLabel: deltaCost > 0 ? "Выездная логистика" : "Корректировка выезда (возврат)",
        description:
          deltaCost > 0
            ? `Организация выезда в г. ${geo.destCity} на матч против «${oppName}» (${finalMeta.summaryLine}): -€${deltaCost.toLocaleString("ru-RU")}`
            : `Корректировка сметы выезда в г. ${geo.destCity} против «${oppName}»: +€${Math.abs(deltaCost).toLocaleString("ru-RU")}`,
        date: nowIso,
      });
    }

    const rec: AwayLogisticsRecord = {
      key,
      fixtureId: f.id,
      teamId: tid,
      season: f.season || ctx.S(),
      originCity: geo.originCity,
      destCity: geo.destCity,
      destStadium: geo.destStadium,
      distKm: geo.distKm,
      timezoneShiftH: geo.timezoneShiftH,
      selection: sel,
      totalCost: finalMeta.totalCost,
      paidAmount: baseMeta.totalCost,
      travelHours: finalMeta.travelHours,
      incident,
      summaryLine: finalMeta.summaryLine,
      promptSummary: finalMeta.factualSummary,
      aiEvaluation: null,
      updatedAt: nowIso,
      confirmedAt: prevRec?.confirmedAt || nowIso,
    };

    db.awayLogistics[key] = rec;
    ctx.save();

    res.json({
      ok: true,
      record: sanitizeClientRecord(rec),
      deltaCost,
      budget: t.budget,
      formattedBudget:
        Number(t.budget || 0) < 0
          ? "-€" + Math.abs(Math.round(Number(t.budget || 0))).toLocaleString("ru-RU")
          : "€" + Math.round(Number(t.budget || 0)).toLocaleString("ru-RU"),
      message: incident && !incident.resolved
        ? `Выезд организован, но возникла дорожная накладка: «${incident.title}». Её можно устранить до закрытия окна выезда.`
        : `Выездная логистика в г. ${geo.destCity} утверждена.`,
    });
  });

  app.post("/api/club/logistics/resolve-incident", ctx.needClub, (req: any, res: Response) => {
    const db = ctx.getDb();
    if (!db.awayLogistics || typeof db.awayLogistics !== "object") db.awayLogistics = {};
    const tid = req.tid;
    const t = ctx.team(tid);
    if (!t) return ctx.fail(res, "Клуб не найден", 404);

    const fixtureId = String(req.body?.fixtureId || "").trim();
    const f = ctx.fx(fixtureId);
    if (!f) return ctx.fail(res, "Матч не найден", 404);
    if (f.status !== "scheduled") return ctx.fail(res, "Матч уже начался или завершён", 400);
    if (getAwayLogisticsLockInfo(ctx, f, Date.now(), tid).locked) {
      return ctx.fail(res, "До начала матча осталось менее 1 часа — устранить дорожную накладку уже нельзя", 400);
    }

    const key = `${f.id}:${tid}`;
    const rec: AwayLogisticsRecord | undefined = db.awayLogistics[key];
    if (!rec || !rec.incident || rec.incident.resolved) {
      return ctx.fail(res, "Активных дорожных накладок не найдено", 400);
    }

    const fixCost = Number(rec.incident.fixCost || 0);
    const curBudget = Number(t.budget || 0);
    if (fixCost > 0 && curBudget < fixCost) {
      return ctx.fail(res, `Недостаточно средств для устранения накладки (€${fixCost.toLocaleString("ru-RU")})`, 400);
    }

    const nowIso = new Date().toISOString();
    if (fixCost > 0) {
      const prevBudget = curBudget;
      t.budget = prevBudget - fixCost;
      if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
      db.budgetHistory.push({
        id: ctx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: -fixCost,
        prevBudget,
        newBudget: t.budget,
        type: "away_logistics",
        typeLabel: "Экстренная логистика выезда",
        description: `Устранение накладки в г. ${rec.destCity} («${rec.incident.title}»): -€${fixCost.toLocaleString("ru-RU")}`,
        date: nowIso,
      });
    }

    rec.incident = {
      ...rec.incident,
      resolved: true,
      resolvedAt: nowIso,
    };
    const catalog = buildLogisticsCatalog(ctx, f, tid);
    const meta = computeLogisticsPlanMeta(catalog, sanitizeSelection(catalog, rec.selection), rec.incident);
    rec.summaryLine = meta.summaryLine;
    rec.promptSummary = meta.factualSummary;
    rec.aiEvaluation = null;
    rec.updatedAt = nowIso;

    db.awayLogistics[key] = rec;
    ctx.save();

    res.json({
      ok: true,
      record: sanitizeClientRecord(rec),
      budget: t.budget,
      formattedBudget:
        Number(t.budget || 0) < 0
          ? "-€" + Math.abs(Math.round(Number(t.budget || 0))).toLocaleString("ru-RU")
          : "€" + Math.round(Number(t.budget || 0)).toLocaleString("ru-RU"),
      message: `Дорожная накладка «${rec.incident.title}» устранена.`,
    });
  });
}
