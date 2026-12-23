import type { Express, Response } from "express";
import { checkBankSpendingLimit } from "./server_club_bank.ts";

export type CampSeasonType = "winter" | "summer";
export type CampTransportMode =
  | "club_bus"
  | "train_coupe"
  | "train_sv"
  | "flight_regular"
  | "flight_business"
  | "flight_charter";
export type CampHotelTier = "sport_3" | "business_4" | "resort_5" | "elite_villa";
export type CampPitchTier = "standard_pitch" | "pro_complex" | "elite_center";
export type CampCateringTier = "sport_buffet" | "club_chef";
export type CampMedicalTier = "standard_med" | "physio_pro" | "cryo_altitude";
export type CampFocusId = "fitness" | "tactics" | "recovery" | "acclimatization" | "custom";

const CAMP_FOCUS_LABELS: Record<CampFocusId, string> = {
  fitness: "Фундамент физики и выносливости",
  tactics: "Тактика, прессинг и игровые связки",
  recovery: "Восстановление и реабилитация",
  acclimatization: "Акклиматизация / среднегорье",
  custom: "Своё направление",
};

export interface CampDestinationPreset {
  id: string;
  country: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  tz: number;
  climateNote: string;
  recommendedSeasons: CampSeasonType[];
  priceIndex: number; // 0.85 .. 1.55
  domesticRail?: boolean;
  hotels: {
    sport_3: string;
    business_4: string;
    resort_5: string;
    elite_villa: string;
  };
  pitchComplex: string;
  altitudeM?: number;
}

export interface TrainingCampRecord {
  id: string;
  teamId: string;
  season: string;
  campType: CampSeasonType;
  title: string;
  country: string;
  city: string;
  region: string;
  isCustomPlace: boolean;
  lat: number;
  lon: number;
  tz: number;
  originCity: string;
  distKm: number;
  timezoneShiftH: number;
  startDate: string;
  endDate: string;
  nights: number;
  transport: CampTransportMode;
  hotelTier: CampHotelTier;
  hotelName: string;
  pitchTier: CampPitchTier;
  cateringTier: CampCateringTier;
  medicalTier: CampMedicalTier;
  focus: CampFocusId;
  customFocus?: string;
  focusLabel?: string;
  playerIds: string[];
  excludedPlayers: { id: string; reason: string }[];
  staffCount: number;
  totalPeople: number;
  breakdown: {
    transportCost: number;
    hotelCost: number;
    pitchCost: number;
    cateringCost: number;
    medicalCost: number;
    localTransferCost: number;
  };
  totalCost: number;
  paidAmount: number;
  status: "planned" | "active" | "completed" | "cancelled";
  note?: string;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  refundedAmount?: number;
}

export type TournamentInviteStatus = "pending" | "accepted" | "declined";
export type TournamentFormatType =
  | "round_robin_1"
  | "round_robin_2"
  | "league_final"
  | "groups_playoff"
  | "knockout"
  | "swiss";
export type TournamentTieBreakerMode =
  | "none"
  | "penalties_bonus"
  | "extra_then_penalties"
  | "penalties";
export type TournamentMatchDuration = "2x45" | "2x40" | "2x35" | "2x30" | "3x30";
export type TournamentVarMode = "auto" | "on" | "off";

export interface TournamentFormatConfig {
  groupCount: number;
  groupLegs: 1 | 2;
  advancePerGroup: 1 | 2;
  playoffLegs: 1 | 2;
  finalSingleLeg: boolean;
  thirdPlaceMatch: boolean;
  swissRounds: number;
  swissPlayoffTop: 0 | 4 | 8;
  tieBreaker: TournamentTieBreakerMode;
  matchDuration: TournamentMatchDuration;
  varMode: TournamentVarMode;
}

export const TOURNAMENT_FORMATS: {
  id: TournamentFormatType;
  title: string;
  shortTitle: string;
  minTeams: number;
  desc: string;
}[] = [
  {
    id: "round_robin_1",
    title: "Круговой турнир (1 круг)",
    shortTitle: "1 круг",
    minTeams: 2,
    desc: "Каждый с каждым по 1 разу на нейтральном или домашнем поле. Победитель определяется по таблице.",
  },
  {
    id: "round_robin_2",
    title: "Круговой турнир (2 круга)",
    shortTitle: "2 круга",
    minTeams: 2,
    desc: "Двухкруговой мини-чемпионат: каждый соперник играет дважды со сменой хозяев.",
  },
  {
    id: "league_final",
    title: "Гладкий этап + Финал",
    shortTitle: "Лига + Финал",
    minTeams: 3,
    desc: "Сначала все играют 1 круг в общей таблице, затем 1-е и 2-е места разыгрывают Финал (и опц. матч за 3-е место).",
  },
  {
    id: "groups_playoff",
    title: "Группы + Плей-офф",
    shortTitle: "Группы + ПО",
    minTeams: 4,
    desc: "Разбиение на 2–4 группы, круговой этап внутри групп и автоматический выход лучших команд в плей-офф.",
  },
  {
    id: "knockout",
    title: "Плей-офф на выбывание",
    shortTitle: "На вылет",
    minTeams: 2,
    desc: "Классическая кубковая сетка на выбывание с раундами из 1 или 2 матчей и финалом.",
  },
  {
    id: "swiss",
    title: "Швейцарская система",
    shortTitle: "Швейцарка",
    minTeams: 4,
    desc: "Динамические туры (пары подбираются по текущим очкам без повторов) и опциональный плей-офф Топ-4/Топ-8.",
  },
];

export type TournamentTravelMode =
  | "from_camp"
  | "club_bus"
  | "train_coupe"
  | "train_sv"
  | "flight_regular"
  | "flight_business"
  | "flight_charter";

export interface TournamentInvitationRecord {
  teamId: string;
  status: TournamentInviteStatus;
  invitedAt: string;
  respondedAt: string | null;
  declineReason?: string;
  autoAccepted?: boolean;
  autoDeclined?: boolean;
  travelPlan: {
    mode: TournamentTravelMode;
    hotelTier: CampHotelTier | "camp_hotel";
    hotelName: string;
    squadPlayerIds: string[];
    staffCount: number;
    linkedCampId: string | null;
    departingCampId?: string | null;
    originCity: string;
    originCountry?: string;
    destCity: string;
    destCountry: string;
    distKm: number;
    nights: number;
    breakdown: {
      transportCost: number;
      hotelCost: number;
      localLogisticsCost: number;
    };
    totalCost: number;
    paidAmount: number;
    bookedAt: string;
  } | null;
}

export interface CampsTournamentsContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  getCurrentGameDate: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  player: (id: string) => any;
  rosterOf: (tid: string) => any[];
  squadOf: (tid: string) => any[];
  isAvail: (p: any, date: string, comp?: any, forTid?: any) => boolean;
  unavailText: (p: any, date: string, comp?: any, forTid?: any) => string;
  getStaffForTeam: (tid: string) => any[];
  isClubOwned: (tid: string) => boolean;
  assignReferee: (fxObj: any) => void;
  assignFixtureWeather?: (fxObj: any) => void;
  addDays: (iso: string, delta: number) => string;
  shuffle: <T>(arr: T[], rnd?: () => number) => T[];
  needClub: any;
  admin: any;
  fail: (res: Response, msg: string, code?: number) => void;
  uid: () => string;
  esc: (s: any) => string;
  cleanTxt: (s: any, max?: number) => string;
  compName: (id: string) => string;
  getSeasonBreakState?: () => any;
  invalidateAgg?: () => void;
  onFixturesScheduleChanged?: (fixtureIds: string[]) => void;
  deleteMatch?: (id: string) => void;
  notifyTournamentInviteTg?: (trn: any, teamIds: string[]) => number;
}

export const CAMP_DESTINATIONS: CampDestinationPreset[] = [
  // Турция и Средиземноморье
  {
    id: "tr_belek",
    country: "Турция",
    city: "Белек",
    region: "Турция · Анталийское побережье",
    lat: 36.86,
    lon: 31.05,
    tz: 3,
    climateNote: "Мягкая зима +14…+18 °C, идеальный газон, более 50 футбольных полей FIFA",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 1.0,
    hotels: {
      sport_3: "Fanatic Tour Sport Base 3*",
      business_4: "Titanic Deluxe Sports Wing 4*",
      resort_5: "Regnum Carya Golf & Spa Resort 5*",
      elite_villa: "Maxx Royal Belek Golf Resort (Villas)",
    },
    pitchComplex: "Gloria Sports Arena / Cornelia Pitch Complex",
  },
  {
    id: "tr_antalya",
    country: "Турция",
    city: "Анталья",
    region: "Турция · Средиземное море",
    lat: 36.89,
    lon: 30.71,
    tz: 3,
    climateNote: "Тёплый приморский климат, широкий выбор спарринг-партнёров из РПЛ и Европы",
    recommendedSeasons: ["winter"],
    priceIndex: 0.95,
    hotels: {
      sport_3: "Miracle Sport Hotel 3*",
      business_4: "Limak Lara De Luxe 4*",
      resort_5: "Titanic Mardan Palace 5*",
      elite_villa: "Cullinan Belek Private Wing 5*",
    },
    pitchComplex: "Antalya Football Center",
  },
  {
    id: "tr_side",
    country: "Турция",
    city: "Сиде",
    region: "Турция · Анталийское побережье",
    lat: 36.77,
    lon: 31.39,
    tz: 3,
    climateNote: "Спокойная курортная зона для изолированной работы над физикой",
    recommendedSeasons: ["winter"],
    priceIndex: 0.9,
    hotels: {
      sport_3: "Emirhan Sport Base 3*",
      business_4: "Arslan Zeki Demirci Hotel 4*",
      resort_5: "Sueno Hotels Beach Side 5*",
      elite_villa: "Barut Hemera Private Suites 5*",
    },
    pitchComplex: "Arslan Zeki Demirci Spor Kompleksi",
  },
  {
    id: "cy_ayia_napa",
    country: "Кипр",
    city: "Айя-Напа",
    region: "Европа · Восточное Средиземноморье",
    lat: 34.99,
    lon: 34.0,
    tz: 2,
    climateNote: "Солнечная зима +16…+19 °C, 12 муниципальных натуральных полей",
    recommendedSeasons: ["winter"],
    priceIndex: 0.98,
    hotels: {
      sport_3: "Napa Plaza Sport 3*",
      business_4: "Adams Beach Hotel 4*",
      resort_5: "Grecian Bay Hotel 5*",
      elite_villa: "Alion Beach Executive Wing 5*",
    },
    pitchComplex: "Ayia Napa Municipality Football Fields",
  },
  // ОАЭ и Катар
  {
    id: "ae_abu_dhabi",
    country: "ОАЭ",
    city: "Абу-Даби",
    region: "Ближний Восток · Персидский залив",
    lat: 24.45,
    lon: 54.38,
    tz: 4,
    climateNote: "Сухое зимнее тепло +22…+25 °C, инфраструктура мирового уровня и зимние кубки",
    recommendedSeasons: ["winter"],
    priceIndex: 1.32,
    hotels: {
      sport_3: "Aloft Abu Dhabi Sport 3*",
      business_4: "Erth Abu Dhabi Resort 4*",
      resort_5: "Emirates Palace Mandarin Oriental 5*",
      elite_villa: "Saadiyat Rotana Private Villas 5*",
    },
    pitchComplex: "Zayed Sports City / Al Nahyan Complex",
  },
  {
    id: "ae_dubai",
    country: "ОАЭ",
    city: "Дубай",
    region: "Ближний Восток · Персидский залив",
    lat: 25.2,
    lon: 55.27,
    tz: 4,
    climateNote: "Топ-комплексы Jebel Ali и Nad Al Sheba, частые спарринги с европейскими клубами",
    recommendedSeasons: ["winter"],
    priceIndex: 1.38,
    hotels: {
      sport_3: "JA Lake View Sport 3*",
      business_4: "JA Beach Hotel 4*",
      resort_5: "JA Palm Tree Court 5*",
      elite_villa: "Bulgari Resort / Nad Al Sheba Complex",
    },
    pitchComplex: "JA Sports Centre & Nad Al Sheba Complex",
  },
  {
    id: "qa_doha",
    country: "Катар",
    city: "Доха",
    region: "Ближний Восток · Катар",
    lat: 25.29,
    lon: 51.53,
    tz: 3,
    climateNote: "Академия Aspire с климат-контролем и спортивной клиникой Aspetar",
    recommendedSeasons: ["winter"],
    priceIndex: 1.42,
    hotels: {
      sport_3: "Torch Doha Athlete Wing 4*",
      business_4: "Al Aziziyah Boutique Hotel 4*",
      resort_5: "The Torch Doha / Marsa Malaz Kempinski 5*",
      elite_villa: "Al Messila Luxury Resort & Spa 5*",
    },
    pitchComplex: "Aspire Zone & Aspetar Sports Complex",
  },
  // Испания и Португалия
  {
    id: "es_marbella",
    country: "Испания",
    city: "Марбелья",
    region: "Западная Европа · Коста-дель-Соль",
    lat: 36.51,
    lon: -4.88,
    tz: 1,
    climateNote: "Эталонные поля Marbella Football Center, мягкий климат и топ-спарринги",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 1.25,
    hotels: {
      sport_3: "H10 Andalucía Plaza 3*",
      business_4: "Meliá Marbella Banús 4*",
      resort_5: "The Westin La Quinta Golf Resort 5*",
      elite_villa: "Puente Romano Beach Resort 5*",
    },
    pitchComplex: "Marbella Football Center",
  },
  {
    id: "es_la_manga",
    country: "Испания",
    city: "Ла-Манга",
    region: "Западная Европа · Мурсия",
    lat: 37.64,
    lon: -0.71,
    tz: 1,
    climateNote: "Закрытый футбольный кластер на 8 полей вдали от городской суеты",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 1.15,
    hotels: {
      sport_3: "Las Lomas Village 3*",
      business_4: "Grand Hyatt La Manga Club 4*",
      resort_5: "Príncipe Felipe La Manga Resort 5*",
      elite_villa: "La Manga Private Team Residence",
    },
    pitchComplex: "La Manga Club Football Centre",
  },
  {
    id: "pt_algarve",
    country: "Португалия",
    city: "Фару",
    region: "Западная Европа · Алгарве",
    lat: 37.02,
    lon: -7.93,
    tz: 0,
    climateNote: "Атлантический бриз, турнир Atlantic Cup и идеальные газоны Quinta do Lago",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 1.18,
    hotels: {
      sport_3: "Browns Sports Resort 3*",
      business_4: "The Magnolia Hotel 4*",
      resort_5: "Conrad Algarve / Pine Cliffs 5*",
      elite_villa: "Wyndham Grand Algarve Residence 5*",
    },
    pitchComplex: "The Campus Quinta do Lago",
  },
  // Альпы и Европа (лето)
  {
    id: "at_seefeld",
    country: "Австрия",
    city: "Зеефельд",
    region: "Центральная Европа · Тирольские Альпы",
    lat: 47.33,
    lon: 11.19,
    tz: 1,
    altitudeM: 1180,
    climateNote: "Летнее среднегорье (1180 м), прохлада +18…+22 °C и сильные спарринги",
    recommendedSeasons: ["summer"],
    priceIndex: 1.28,
    hotels: {
      sport_3: "Alpenpark Sport Resort 3*",
      business_4: "Kaltschmid Familotel & Sport 4*",
      resort_5: "Astoria Resort Seefeld 5*",
      elite_villa: "Interalpen-Hotel Tyrol 5*",
    },
    pitchComplex: "Seefeld Arena & Mösern Training Pitch",
  },
  {
    id: "at_bad_tatzmannsdorf",
    country: "Австрия",
    city: "Бад-Тацмансдорф",
    region: "Центральная Европа · Бургенланд",
    lat: 47.33,
    lon: 16.23,
    tz: 1,
    climateNote: "Классическая летняя база клубов РПЛ и сборных в Австрии",
    recommendedSeasons: ["summer"],
    priceIndex: 1.22,
    hotels: {
      sport_3: "Sportcampus Burgenland 3*",
      business_4: "Reduce Hotel Vital 4*",
      resort_5: "AVITA Resort Bad Tatzmannsdorf 5*",
      elite_villa: "Reiters Supreme 5*",
    },
    pitchComplex: "Fussballarena Bad Tatzmannsdorf",
  },
  {
    id: "ch_bad_ragaz",
    country: "Швейцария",
    city: "Бад-Рагац",
    region: "Центральная Европа · Швейцарские Альпы",
    lat: 47.0,
    lon: 9.5,
    tz: 1,
    altitudeM: 520,
    climateNote: "Элитный термально-восстановительный комплекс в предгорьях Альп",
    recommendedSeasons: ["summer"],
    priceIndex: 1.5,
    hotels: {
      sport_3: "Sorell Hotel Tamina 3*",
      business_4: "Schloss Ragaz Sport 4*",
      resort_5: "Grand Resort Bad Ragaz 5*",
      elite_villa: "Grand Resort Spa Suites 5*",
    },
    pitchComplex: "Sportanlage Ri-Au",
  },
  {
    id: "it_pinzolo",
    country: "Италия",
    city: "Пинцоло",
    region: "Южная Европа · Доломитовые Альпы",
    lat: 46.16,
    lon: 10.76,
    tz: 1,
    altitudeM: 800,
    climateNote: "Горный воздух, идеальное восстановление и итальянская тактическая школа",
    recommendedSeasons: ["summer"],
    priceIndex: 1.2,
    hotels: {
      sport_3: "Olympic Regina 3*",
      business_4: "Hotel Corona Wellness 4*",
      resort_5: "Lefay Resort & SPA Dolomiti 5*",
      elite_villa: "Alpen Suite Hotel Madonna di Campiglio 5*",
    },
    pitchComplex: "Stadio Pineta Pinzolo",
  },
  {
    id: "rs_stara_pazova",
    country: "Сербия",
    city: "Стара-Пазова",
    region: "Восточная Европа · Белградская агломерация",
    lat: 44.98,
    lon: 20.16,
    tz: 1,
    climateNote: "Национальный центр ФСС Сербии — удобный безвизовый хаб рядом с Белградом",
    recommendedSeasons: ["summer", "winter"],
    priceIndex: 0.88,
    hotels: {
      sport_3: "Srbija Sport House 3*",
      business_4: "Fudbalski Centar FSS Hotel 4*",
      resort_5: "Hyatt Regency Belgrade 5*",
      elite_villa: "St. Regis Belgrade Executive 5*",
    },
    pitchComplex: "Sportski Centar FSS Stara Pazova",
  },
  // Россия и СНГ
  {
    id: "ru_sochi",
    country: "Россия",
    city: "Сочи",
    region: "Россия · Черноморское побережье",
    lat: 43.59,
    lon: 39.72,
    tz: 3,
    domesticRail: true,
    climateNote: "Российские субтропики (+9…+14 °C зимой), база «Спутник» и олимпийские поля",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 0.92,
    hotels: {
      sport_3: "Спорткомплекс «Юность» / Мацеста 3*",
      business_4: "Radisson Blu Resort & Congress 4*",
      resort_5: "Swissôtel Resort Сочи Камелия 5*",
      elite_villa: "Rodina Grand Hotel & SPA 5*",
    },
    pitchComplex: "Поля ФТ «Сириус» и спортбаза «Спутник»",
  },
  {
    id: "ru_kislovodsk",
    country: "Россия",
    city: "Кисловодск",
    region: "Россия · Кавказские Минеральные Воды",
    lat: 43.91,
    lon: 42.72,
    tz: 3,
    altitudeM: 900,
    domesticRail: true,
    climateNote: "Среднегорье 900–1200 м (база «Юг-Спорт») для закладки выносливости",
    recommendedSeasons: ["summer", "winter"],
    priceIndex: 0.82,
    hotels: {
      sport_3: "ФГБУ «Юг-Спорт» (корпус) 3*",
      business_4: "Plaza Spa Hotel Kislovodsk 4*",
      resort_5: "MayrVeda / Источник 5*",
      elite_villa: "Резиденция «Олимпийские вершины»",
    },
    pitchComplex: "ФГБУ «Юг-Спорт» (верхнее и нижнее поля)",
  },
  {
    id: "ru_novogorsk",
    country: "Россия",
    city: "Москва",
    region: "Россия · Подмосковье (Новогорск)",
    lat: 55.89,
    lon: 37.34,
    tz: 3,
    domesticRail: true,
    climateNote: "УТЦ «Новогорск» — крытый манеж, поля с подогревом и научный центр",
    recommendedSeasons: ["summer", "winter"],
    priceIndex: 0.9,
    hotels: {
      sport_3: "УТЦ «Новогорск» (жилой блок) 3*",
      business_4: "Novogorsk Kurkino Park 4*",
      resort_5: "Four Seasons / Barvikha Luxury 5*",
      elite_villa: "Закрытый кампус УТЦ «Новогорск»",
    },
    pitchComplex: "Манеж и тренировочные поля УТЦ «Новогорск»",
  },
  {
    id: "ru_krasnodar",
    country: "Россия",
    city: "Краснодар",
    region: "Россия · Кубань",
    lat: 45.04,
    lon: 38.98,
    tz: 3,
    domesticRail: true,
    climateNote: "Мягкое южное межсезонье и передовая инфраструктура юга России",
    recommendedSeasons: ["summer", "winter"],
    priceIndex: 0.86,
    hotels: {
      sport_3: "Спорт-резиденция «Четук» 3*",
      business_4: "Crowne Plaza Krasnodar 4*",
      resort_5: "Marriott Krasnodar 5*",
      elite_villa: "Закрытая тренировочная база",
    },
    pitchComplex: "Южный тренировочный центр (12 полей)",
  },
  {
    id: "am_yerevan",
    country: "Армения",
    city: "Ереван",
    region: "Кавказ · Армения",
    lat: 40.18,
    lon: 44.51,
    tz: 4,
    altitudeM: 1000,
    climateNote: "Среднегорье, академия ФФА в Аване и удобный перелёт",
    recommendedSeasons: ["summer"],
    priceIndex: 0.85,
    hotels: {
      sport_3: "FFA Technical Centre Academy 3*",
      business_4: "Radisson Blu Yerevan 4*",
      resort_5: "The Alexander Luxury Collection 5*",
      elite_villa: "Tsaghkadzor Mountain Residence",
    },
    pitchComplex: "Технический центр ФФА (Аван)",
  },
  {
    id: "uz_tashkent",
    country: "Узбекистан",
    city: "Ташкент",
    region: "Центральная Азия · Узбекистан",
    lat: 41.3,
    lon: 69.24,
    tz: 5,
    climateNote: "Солнечное межсезонье, поля Бунёдкора и Пахтакора",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 0.86,
    hotels: {
      sport_3: "Dustlik Sport Base 3*",
      business_4: "Lotte City Hotel Tashkent 4*",
      resort_5: "Hilton Tashkent City 5*",
      elite_villa: "InterContinental Tashkent 5*",
    },
    pitchComplex: "Стадион и поля Академии «Бунёдкор»",
  },
  // Дальние мировые локации
  {
    id: "jp_tokyo",
    country: "Япония",
    city: "Токио",
    region: "Восточная Азия · Япония",
    lat: 35.68,
    lon: 139.69,
    tz: 9,
    climateNote: "Международное турне и сборы в центре JFA, высокая дисциплина и спарринги J-League",
    recommendedSeasons: ["summer", "winter"],
    priceIndex: 1.4,
    hotels: {
      sport_3: "JFA Dream Field Dormitory 3*",
      business_4: "Prince Hotel Makuhari 4*",
      resort_5: "Palace Hotel Tokyo 5*",
      elite_villa: "Aman Tokyo Executive Wing 5*",
    },
    pitchComplex: "Prince Takamado Memorial JFA YUME Field",
  },
  {
    id: "jp_okinawa",
    country: "Япония",
    city: "Окинава",
    region: "Восточная Азия · Тихоокеанский остров",
    lat: 26.21,
    lon: 127.68,
    tz: 9,
    climateNote: "Тёплый зимний лагерь (+19 °C), где готовятся клубы J1 и сборной Японии",
    recommendedSeasons: ["winter"],
    priceIndex: 1.35,
    hotels: {
      sport_3: "Okinawa Sports Park Hotel 3*",
      business_4: "Okinawa Harborview 4*",
      resort_5: "Halekulani Okinawa 5*",
      elite_villa: "The Busena Terrace Villas 5*",
    },
    pitchComplex: "Okinawa Comprehensive Athletic Park",
  },
  {
    id: "us_orlando",
    country: "США",
    city: "Орландо",
    region: "Северная Америка · Флорида",
    lat: 28.54,
    lon: -81.38,
    tz: -5,
    climateNote: "ESPN Wide World of Sports, зимний Florida Cup и отличная медицина",
    recommendedSeasons: ["winter"],
    priceIndex: 1.44,
    hotels: {
      sport_3: "ChampionsGate Sport Lodge 3*",
      business_4: "Omni Orlando Resort 4*",
      resort_5: "Four Seasons Resort Orlando 5*",
      elite_villa: "Ritz-Carlton Orlando Grande Lakes 5*",
    },
    pitchComplex: "ESPN Wide World of Sports Complex",
  },
  {
    id: "br_rio",
    country: "Бразилия",
    city: "Рио-де-Жанейро",
    region: "Южная Америка · Бразилия",
    lat: -22.91,
    lon: -43.17,
    tz: -3,
    climateNote: "Бразильские спарринги, база Granja Comary в предгорьях под Рио",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 1.22,
    hotels: {
      sport_3: "Teresópolis Sport Lodge 3*",
      business_4: "Windsor Barra Hotel 4*",
      resort_5: "Fairmont Rio de Janeiro Copacabana 5*",
      elite_villa: "Belmond Copacabana Palace 5*",
    },
    pitchComplex: "Centro de Treinamento Granja Comary",
  },
  {
    id: "za_capetown",
    country: "ЮАР",
    city: "Кейптаун",
    region: "Африка · Южная Африка",
    lat: -33.92,
    lon: 18.42,
    tz: 2,
    climateNote: "Солнечное южное лето в январе–феврале (+25 °C) почти без сдвига часовых поясов!",
    recommendedSeasons: ["winter"],
    priceIndex: 1.12,
    hotels: {
      sport_3: "Newlands Sports Lodge 3*",
      business_4: "Southern Sun Waterfront 4*",
      resort_5: "One&Only Cape Town 5*",
      elite_villa: "Belmond Mount Nelson 5*",
    },
    pitchComplex: "Cape Town Sports Science Institute",
  },
  {
    id: "au_sydney",
    country: "Австралия",
    city: "Сидней",
    region: "Океания · Австралия",
    lat: -33.87,
    lon: 151.21,
    tz: 10,
    climateNote: "Дальний выездной сбор и матчи с клубами A-League",
    recommendedSeasons: ["winter", "summer"],
    priceIndex: 1.42,
    hotels: {
      sport_3: "Olympic Park Lodge 3*",
      business_4: "Pullman Sydney Olympic Park 4*",
      resort_5: "Park Hyatt Sydney 5*",
      elite_villa: "Crown Towers Sydney 5*",
    },
    pitchComplex: "Valentine Sports Park",
  },
];

const COUNTRY_GEO_FALLBACKS: Record<string, { lat: number; lon: number; tz: number; region: string; priceIndex: number; domestic?: boolean }> = {
  "россия": { lat: 55.75, lon: 37.62, tz: 3, region: "Россия", priceIndex: 0.9, domestic: true },
  "турция": { lat: 36.89, lon: 30.71, tz: 3, region: "Турция", priceIndex: 0.98 },
  "оаэ": { lat: 24.45, lon: 54.38, tz: 4, region: "Ближний Восток", priceIndex: 1.35 },
  "катар": { lat: 25.29, lon: 51.53, tz: 3, region: "Ближний Восток", priceIndex: 1.42 },
  "саудовская аравия": { lat: 24.71, lon: 46.67, tz: 3, region: "Ближний Восток", priceIndex: 1.35 },
  "испания": { lat: 36.72, lon: -4.42, tz: 1, region: "Западная Европа", priceIndex: 1.22 },
  "португалия": { lat: 38.72, lon: -9.14, tz: 0, region: "Западная Европа", priceIndex: 1.18 },
  "италия": { lat: 43.77, lon: 11.26, tz: 1, region: "Южная Европа", priceIndex: 1.22 },
  "франция": { lat: 43.71, lon: 7.26, tz: 1, region: "Западная Европа", priceIndex: 1.32 },
  "германия": { lat: 48.14, lon: 11.58, tz: 1, region: "Центральная Европа", priceIndex: 1.28 },
  "австрия": { lat: 47.26, lon: 11.4, tz: 1, region: "Центральная Европа", priceIndex: 1.25 },
  "швейцария": { lat: 47.0, lon: 9.5, tz: 1, region: "Центральная Европа", priceIndex: 1.48 },
  "англия": { lat: 51.51, lon: -0.13, tz: 0, region: "Западная Европа", priceIndex: 1.45 },
  "великобритания": { lat: 51.51, lon: -0.13, tz: 0, region: "Западная Европа", priceIndex: 1.45 },
  "кипр": { lat: 34.99, lon: 33.62, tz: 2, region: "Средиземноморье", priceIndex: 1.0 },
  "греция": { lat: 40.64, lon: 22.94, tz: 2, region: "Южная Европа", priceIndex: 1.02 },
  "сербия": { lat: 44.82, lon: 20.46, tz: 1, region: "Восточная Европа", priceIndex: 0.88 },
  "беларусь": { lat: 53.9, lon: 27.56, tz: 3, region: "СНГ", priceIndex: 0.85 },
  "белоруссия": { lat: 53.9, lon: 27.56, tz: 3, region: "СНГ", priceIndex: 0.85 },
  "казахстан": { lat: 43.24, lon: 76.95, tz: 5, region: "СНГ", priceIndex: 0.88 },
  "армения": { lat: 40.18, lon: 44.51, tz: 4, region: "Кавказ", priceIndex: 0.85 },
  "грузия": { lat: 41.72, lon: 44.78, tz: 4, region: "Кавказ", priceIndex: 0.9 },
  "азербайджан": { lat: 40.41, lon: 49.87, tz: 4, region: "Кавказ", priceIndex: 0.92 },
  "узбекистан": { lat: 41.3, lon: 69.24, tz: 5, region: "Центральная Азия", priceIndex: 0.86 },
  "египет": { lat: 27.91, lon: 34.33, tz: 2, region: "Африка", priceIndex: 0.95 },
  "марокко": { lat: 33.57, lon: -7.59, tz: 1, region: "Африка", priceIndex: 1.05 },
  "юар": { lat: -33.92, lon: 18.42, tz: 2, region: "Африка", priceIndex: 1.12 },
  "япония": { lat: 35.68, lon: 139.69, tz: 9, region: "Восточная Азия", priceIndex: 1.4 },
  "китай": { lat: 31.23, lon: 121.47, tz: 8, region: "Восточная Азия", priceIndex: 1.25 },
  "южная корея": { lat: 37.57, lon: 126.98, tz: 9, region: "Восточная Азия", priceIndex: 1.32 },
  "таиланд": { lat: 13.76, lon: 100.5, tz: 7, region: "Юго-Восточная Азия", priceIndex: 0.98 },
  "сша": { lat: 28.54, lon: -81.38, tz: -5, region: "Северная Америка", priceIndex: 1.44 },
  "мексика": { lat: 19.43, lon: -99.13, tz: -6, region: "Северная Америка", priceIndex: 1.15 },
  "бразилия": { lat: -22.91, lon: -43.17, tz: -3, region: "Южная Америка", priceIndex: 1.22 },
  "аргентина": { lat: -34.6, lon: -58.38, tz: -3, region: "Южная Америка", priceIndex: 1.16 },
  "австралия": { lat: -33.87, lon: 151.21, tz: 10, region: "Океания", priceIndex: 1.42 },
};

const REGION_MACRO_FALLBACKS: Record<string, { lat: number; lon: number; tz: number; priceIndex: number; domestic?: boolean }> = {
  "россия и снг": { lat: 55.75, lon: 37.62, tz: 3, priceIndex: 0.9, domestic: true },
  "европа": { lat: 46.5, lon: 11.3, tz: 1, priceIndex: 1.22 },
  "ближний восток": { lat: 25.2, lon: 54.0, tz: 4, priceIndex: 1.32 },
  "азия": { lat: 34.0, lon: 118.0, tz: 8, priceIndex: 1.22 },
  "северная америка": { lat: 33.7, lon: -84.4, tz: -5, priceIndex: 1.38 },
  "южная америка": { lat: -23.5, lon: -46.6, tz: -3, priceIndex: 1.18 },
  "африка": { lat: -1.3, lon: 28.0, tz: 2, priceIndex: 1.08 },
  "океания": { lat: -33.87, lon: 151.21, tz: 10, priceIndex: 1.4 },
};

const HOME_CITY_COORDS: Record<string, { lat: number; lon: number; tz: number }> = {
  "москва": { lat: 55.75, lon: 37.62, tz: 3 },
  "химки": { lat: 55.9, lon: 37.43, tz: 3 },
  "санкт-петербург": { lat: 59.93, lon: 30.34, tz: 3 },
  "краснодар": { lat: 45.04, lon: 38.98, tz: 3 },
  "ростов-на-дону": { lat: 47.23, lon: 39.7, tz: 3 },
  "сочи": { lat: 43.59, lon: 39.72, tz: 3 },
  "казань": { lat: 55.8, lon: 49.12, tz: 3 },
  "самара": { lat: 53.2, lon: 50.15, tz: 4 },
  "тольятти": { lat: 53.51, lon: 49.42, tz: 4 },
  "нижний новгород": { lat: 56.33, lon: 44.0, tz: 3 },
  "калининград": { lat: 54.71, lon: 20.51, tz: 2 },
  "грозный": { lat: 43.32, lon: 45.69, tz: 3 },
  "махачкала": { lat: 42.98, lon: 47.5, tz: 3 },
  "оренбург": { lat: 51.77, lon: 55.1, tz: 5 },
  "воронеж": { lat: 51.67, lon: 39.18, tz: 3 },
  "екатеринбург": { lat: 56.84, lon: 60.6, tz: 5 },
  "тула": { lat: 54.19, lon: 37.61, tz: 3 },
  "волгоград": { lat: 48.7, lon: 44.51, tz: 3 },
  "ярославль": { lat: 57.63, lon: 39.87, tz: 3 },
  "красноярск": { lat: 56.01, lon: 92.87, tz: 7 },
  "хабаровск": { lat: 48.48, lon: 135.07, tz: 10 },
  "новосибирск": { lat: 55.03, lon: 82.92, tz: 7 },
  "уфа": { lat: 54.73, lon: 55.97, tz: 5 },
  "челябинск": { lat: 55.16, lon: 61.4, tz: 5 },
  "пермь": { lat: 58.01, lon: 56.25, tz: 5 },
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))));
}

function daysDiff(aIso: string, bIso: string): number {
  const a = Date.parse(`${aIso}T00:00:00Z`);
  const b = Date.parse(`${bIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

export function resolveHomeGeo(teamObj: any): { city: string; lat: number; lon: number; tz: number } {
  const rawCity = String(teamObj?.city || "Москва").replace(/^г\.\s*/i, "").trim() || "Москва";
  const key = rawCity.toLowerCase();
  const known = HOME_CITY_COORDS[key] || Object.entries(HOME_CITY_COORDS).find(([k]) => key.includes(k))?.[1];
  if (known) return { city: rawCity, ...known };
  if (Number.isFinite(Number(teamObj?.lat)) && Number.isFinite(Number(teamObj?.lon))) {
    const lon = Number(teamObj.lon);
    const tz = lon < 26 ? 2 : lon < 45 ? 3 : lon < 53 ? 4 : lon < 68 ? 5 : lon < 82 ? 6 : lon < 98 ? 7 : 9;
    return { city: rawCity, lat: Number(teamObj.lat), lon, tz };
  }
  return { city: rawCity, lat: 55.75, lon: 37.62, tz: 3 };
}

export function resolveWorldLocation(input: {
  presetId?: string;
  country?: string;
  city?: string;
  regionHint?: string;
}): {
  preset: CampDestinationPreset | null;
  country: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  tz: number;
  priceIndex: number;
  domestic: boolean;
  domesticRail: boolean;
  isCustomPlace: boolean;
} {
  const pid = String(input.presetId || "").trim();
  if (pid) {
    const found = CAMP_DESTINATIONS.find((d) => d.id === pid);
    if (found) {
      return {
        preset: found,
        country: found.country,
        city: found.city,
        region: found.region,
        lat: found.lat,
        lon: found.lon,
        tz: found.tz,
        priceIndex: found.priceIndex,
        domestic: found.country.toLowerCase() === "россия",
        domesticRail: !!found.domesticRail,
        isCustomPlace: false,
      };
    }
  }
  let cityRaw = String(input.city || "").trim();
  let countryRaw = String(input.country || "").trim();
  if (!countryRaw && cityRaw.includes(",")) {
    const parts = cityRaw.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const firstIsCountry = !!COUNTRY_GEO_FALLBACKS[parts[0].toLowerCase()] ||
        Object.keys(COUNTRY_GEO_FALLBACKS).some((k) => parts[0].toLowerCase().includes(k));
      if (firstIsCountry) {
        countryRaw = parts[0];
        cityRaw = parts.slice(1).join(", ");
      } else {
        countryRaw = parts[parts.length - 1];
        cityRaw = parts.slice(0, -1).join(", ");
      }
    }
  }
  const byCity = cityRaw
    ? CAMP_DESTINATIONS.find(
        (d) =>
          d.city.toLowerCase() === cityRaw.toLowerCase() &&
          (!countryRaw || d.country.toLowerCase() === countryRaw.toLowerCase())
      )
    : undefined;
  if (byCity) {
    return {
      preset: byCity,
      country: byCity.country,
      city: byCity.city,
      region: byCity.region,
      lat: byCity.lat,
      lon: byCity.lon,
      tz: byCity.tz,
      priceIndex: byCity.priceIndex,
      domestic: byCity.country.toLowerCase() === "россия",
      domesticRail: !!byCity.domesticRail,
      isCustomPlace: false,
    };
  }
  const cLower = (countryRaw || cityRaw).toLowerCase();
  const cKnown =
    COUNTRY_GEO_FALLBACKS[cLower] ||
    Object.entries(COUNTRY_GEO_FALLBACKS).find(([k]) => cLower.includes(k))?.[1];
  const rLower = String(input.regionHint || "").toLowerCase();
  const rKnown =
    REGION_MACRO_FALLBACKS[rLower] ||
    Object.entries(REGION_MACRO_FALLBACKS).find(([k]) => rLower.includes(k))?.[1];
  const homeMatch = cityRaw ? HOME_CITY_COORDS[cityRaw.toLowerCase()] : undefined;

  const base = homeMatch
    ? { lat: homeMatch.lat, lon: homeMatch.lon, tz: homeMatch.tz, region: "Россия", priceIndex: 0.9, domestic: true }
    : cKnown ||
      (rKnown
        ? { ...rKnown, region: input.regionHint || "Зарубежье" }
        : { lat: 41.0, lon: 29.0, tz: 3, region: input.regionHint || "Международное направление", priceIndex: 1.15, domestic: false });

  // Deterministic gentle coordinate spread for custom cities in the same country so distances feel real
  let lat = base.lat;
  let lon = base.lon;
  if (!homeMatch && cityRaw) {
    let hash = 0;
    for (let i = 0; i < cityRaw.length; i++) hash = (hash * 31 + cityRaw.charCodeAt(i)) | 0;
    lat = Number((base.lat + ((Math.abs(hash) % 50) - 25) * 0.06).toFixed(2));
    lon = Number((base.lon + ((Math.abs(hash >> 4) % 50) - 25) * 0.08).toFixed(2));
  }
  const cityMatchedCountry = !countryRaw && !!cKnown && !homeMatch;
  const finalCountry = countryRaw || (homeMatch ? "Россия" : cityMatchedCountry ? cityRaw : "Зарубежье");
  const domestic = !!base.domestic || finalCountry.toLowerCase() === "россия";
  return {
    preset: null,
    country: finalCountry,
    city: cityRaw || finalCountry,
    region: base.region,
    lat,
    lon,
    tz: base.tz,
    priceIndex: base.priceIndex,
    domestic,
    domesticRail: domestic && !cityRaw.toLowerCase().includes("калининград"),
    isCustomPlace: true,
  };
}

export function ensureCampsDb(db: any) {
  if (!Array.isArray(db.trainingCamps)) db.trainingCamps = [];
  if (!Array.isArray(db.tournaments)) db.tournaments = [];
  for (const trn of db.tournaments) {
    if (!trn || typeof trn !== "object") continue;
    if (!trn.invitations || typeof trn.invitations !== "object") {
      trn.invitations = {};
      for (const tid of Array.isArray(trn.teamIds) ? trn.teamIds : []) {
        trn.invitations[tid] = {
          teamId: tid,
          status: "accepted",
          invitedAt: trn.createdAt || new Date().toISOString(),
          respondedAt: trn.createdAt || new Date().toISOString(),
          autoAccepted: true,
          travelPlan: null,
        };
      }
    }
    if (!trn.status) {
      const hasFixtures = (db.fixtures || []).some((f: any) => f.comp === trn.compId);
      trn.status = hasFixtures ? "scheduled" : "inviting";
    }
    if (!trn.endDate && trn.startDate) {
      const count = Math.max(2, (trn.teamIds || []).length);
      const rounds = count % 2 === 0 ? count - 1 : count;
      const interval = Math.max(1, Number(trn.matchIntervalDays || 3));
      const d = Date.parse(`${trn.startDate}T00:00:00Z`);
      if (Number.isFinite(d)) {
        trn.endDate = new Date(d + rounds * interval * 86400000).toISOString().slice(0, 10);
      }
    }
  }
}

export function getHotelOptionsForLocation(loc: ReturnType<typeof resolveWorldLocation>) {
  const mult = loc.priceIndex || 1.0;
  const presets = loc.preset?.hotels;
  const city = loc.city;
  return [
    {
      id: "sport_3" as CampHotelTier,
      title: "3* Спортивная база / Эконом-отель",
      hotelName: presets?.sport_3 || `Sport Base ${city} 3*`,
      perPersonNight: Math.round(115 * mult),
      desc: "Базовые 2-местные номера, зал ОФП, стандартное восстановление.",
    },
    {
      id: "business_4" as CampHotelTier,
      title: "4* Бизнес-отель у спортцентра",
      hotelName: presets?.business_4 || `${city} Sports Park Hotel 4*`,
      perPersonNight: Math.round(195 * mult),
      desc: "Комфортные номера, спа-зона, отдельные конференц-залы для теории.",
    },
    {
      id: "resort_5" as CampHotelTier,
      title: "5* Курортный отель с полями",
      hotelName: presets?.resort_5 || `Grand Resort ${city} 5*`,
      perPersonNight: Math.round(360 * mult),
      desc: "Поля на территории отеля, собственный пляж/парк, криосауна и бассейн.",
    },
    {
      id: "elite_villa" as CampHotelTier,
      title: "5* Люкс / Закрытая резиденция",
      hotelName: presets?.elite_villa || `Private Team Residence ${city} 5*`,
      perPersonNight: Math.round(580 * mult),
      desc: "Полная приватность делегации, VIP-виллы, индивидуальные комнаты восстановления.",
    },
  ];
}

export function getCampTransportOptions(
  distKm: number,
  domestic: boolean,
  domesticRail: boolean,
  peopleCount: number,
  originDomestic = true,
  originDomesticRail = true,
  originCountry = "Россия",
  destCountry = "Россия"
) {
  const ppl = Math.max(1, peopleCount);
  const items: {
    id: CampTransportMode;
    title: string;
    available: boolean;
    reason?: string;
    totalCost: number;
    perPersonCost: number;
    desc: string;
  }[] = [];

  const sameCountry =
    (originDomestic && domestic) ||
    (!!originCountry && !!destCountry && originCountry.trim().toLowerCase() === destCountry.trim().toLowerCase());

  // Club bus (only internal/domestic routes up to 900km)
  const busAvail = sameCountry && distKm <= 900;
  const busCost = distKm <= 60 ? 800 : Math.round(1800 + distKm * 6.5);
  items.push({
    id: "club_bus",
    title: "Клубный автобус (туда-обратно)",
    available: busAvail,
    reason: busAvail
      ? undefined
      : !sameCountry
        ? "Доступен для внутренних маршрутов в пределах одной страны"
        : "Доступен для внутренних маршрутов до 900 км",
    totalCost: busCost,
    perPersonCost: Math.round(busCost / ppl),
    desc: "Собственный комфортабельный лайнер клуба без затрат на авиабилеты.",
  });

  // Train (Russian Railways only when both origin and destination are in Russia with rail access)
  const bothRussia = originDomestic && domestic;
  const railAvail = bothRussia && originDomesticRail && domesticRail && distKm <= 2400 && distKm > 80;
  const railReason = !bothRussia
    ? "Международный маршрут — ж/д сообщение РЖД недоступно"
    : "Доступно по ж/д маршрутам России до 2400 км";
  const coupePer = Math.round(160 + distKm * 0.14);
  const svPer = Math.round(310 + distKm * 0.26);
  items.push({
    id: "train_coupe",
    title: "Ж/д купе РЖД (туда-обратно)",
    available: railAvail,
    reason: railAvail ? undefined : railReason,
    totalCost: coupePer * ppl,
    perPersonCost: coupePer,
    desc: "Выкуп целых купейных вагонов для команды и багажа.",
  });
  items.push({
    id: "train_sv",
    title: "Фирменный поезд СВ / Сапсан",
    available: railAvail,
    reason: railAvail ? undefined : railReason,
    totalCost: svPer * ppl,
    perPersonCost: svPer,
    desc: "Повышенный комфорт, тишина в дороге и минимум усталости.",
  });

  // Regular flights (always available anywhere on Earth!)
  const baseAirRoundTrip =
    distKm < 1200
      ? 390 + Math.round(distKm * 0.12)
      : distKm < 3800
        ? 540 + Math.round(distKm * 0.11)
        : distKm < 7500
          ? 980 + Math.round(distKm * 0.1)
          : 1550 + Math.round(distKm * 0.095);

  items.push({
    id: "flight_regular",
    title: "Регулярный авиарейс (эконом + багаж)",
    available: true,
    totalCost: baseAirRoundTrip * ppl,
    perPersonCost: baseAirRoundTrip,
    desc: `Перелёт туда-обратно (~${distKm.toLocaleString("ru-RU")} км) с оплатой спортивного инвентаря.`,
  });

  const bizAirRoundTrip = Math.round(baseAirRoundTrip * 2.15);
  items.push({
    id: "flight_business",
    title: "Авиарейс комфорт / бизнес-блок",
    available: true,
    totalCost: bizAirRoundTrip * ppl,
    perPersonCost: bizAirRoundTrip,
    desc: "Раскладные кресла для основы, приоритетная посадка и питание на борту.",
  });

  // Charter flight (flat aircraft round-trip cost by distance!)
  const charterCost =
    distKm < 1500
      ? Math.round(34000 + distKm * 18)
      : distKm < 4000
        ? Math.round(48000 + distKm * 17)
        : distKm < 8000
          ? Math.round(85000 + distKm * 16)
          : Math.round(135000 + distKm * 14);
  items.push({
    id: "flight_charter",
    title: "Отдельный клубный чартер (туда-обратно)",
    available: true,
    totalCost: charterCost,
    perPersonCost: Math.round(charterCost / ppl),
    desc: "Вылет строго по расписанию штаба, ноль пересадок и максимум свежести.",
  });

  return items;
}

export function quoteTrainingCamp(
  ctx: CampsTournamentsContext,
  tid: string,
  rawBody: any
) {
  const t = ctx.team(tid);
  if (!t) throw new Error("Клуб не найден");
  const home = resolveHomeGeo(t);
  const loc = resolveWorldLocation({
    presetId: rawBody?.presetId,
    country: rawBody?.country,
    city: rawBody?.city,
    regionHint: rawBody?.regionHint,
  });
  if (!loc.preset && !String(rawBody?.city || "").trim() && !String(rawBody?.country || "").trim()) {
    throw new Error("Выберите место сборов из каталога или укажите страну и город");
  }

  const startDate = String(rawBody?.startDate || "").trim();
  const endDate = String(rawBody?.endDate || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    throw new Error("Укажите корректные даты начала и окончания сборов");
  }
  const nights = daysDiff(startDate, endDate);
  if (nights < 3 || nights > 35) {
    throw new Error("Длительность одного сбора должна быть от 3 до 35 ночей");
  }

  const roster = ctx.rosterOf(tid);
  const rosterSet = new Set(roster.map((p: any) => p.id));
  let playerIds = Array.isArray(rawBody?.playerIds)
    ? [...new Set(rawBody.playerIds.map((x: any) => String(x)).filter((id: string) => rosterSet.has(id)))]
    : roster.map((p: any) => p.id);
  if (roster.length > 0 && !playerIds.length) {
    throw new Error("Выберите хотя бы одного игрока, который отправится на сборы");
  }

  const actualStaff = ctx.getStaffForTeam(tid).length;
  const minStaff = Math.max(6, actualStaff + 1);
  const staffCount = Math.min(20, Math.max(minStaff, Number(rawBody?.staffCount || minStaff)));
  const totalPeople = (roster.length > 0 ? playerIds.length : 18) + staffCount;

  const distKm = Math.max(25, haversineKm(home.lat, home.lon, loc.lat, loc.lon));
  const timezoneShiftH = Math.abs((loc.tz || 3) - (home.tz || 3));

  const transportOpts = getCampTransportOptions(
    distKm,
    loc.domestic,
    loc.domesticRail,
    totalPeople,
    true,
    !home.city.toLowerCase().includes("калининград"),
    "Россия",
    loc.country
  );
  let transportMode = String(rawBody?.transport || "flight_regular") as CampTransportMode;
  let selectedTransport = transportOpts.find((x) => x.id === transportMode && x.available);
  if (!selectedTransport) {
    selectedTransport = transportOpts.find((x) => x.id === "flight_regular")!;
    transportMode = selectedTransport.id;
  }

  const hotelOpts = getHotelOptionsForLocation(loc);
  const hotelTier = (hotelOpts.some((h) => h.id === rawBody?.hotelTier) ? rawBody.hotelTier : "business_4") as CampHotelTier;
  const hotelOpt = hotelOpts.find((h) => h.id === hotelTier)!;
  const customHotelName = ctx.cleanTxt(rawBody?.hotelName || "", 80);
  const hotelName = customHotelName || hotelOpt.hotelName;

  const pitchTier: CampPitchTier = ["standard_pitch", "pro_complex", "elite_center"].includes(rawBody?.pitchTier)
    ? rawBody.pitchTier
    : "pro_complex";
  const cateringTier: CampCateringTier = ["sport_buffet", "club_chef"].includes(rawBody?.cateringTier)
    ? rawBody.cateringTier
    : "sport_buffet";
  const medicalTier: CampMedicalTier = ["standard_med", "physio_pro", "cryo_altitude"].includes(rawBody?.medicalTier)
    ? rawBody.medicalTier
    : "physio_pro";
  const presetFocusList: CampFocusId[] = ["fitness", "tactics", "recovery", "acclimatization"];
  const rawFocus = String(rawBody?.focus || "").trim();
  const rawCustomFocus = ctx.cleanTxt(rawBody?.customFocus || "", 90);
  let focus: CampFocusId = "fitness";
  let customFocus = "";
  if (rawFocus === "custom") {
    focus = "custom";
    customFocus = rawCustomFocus;
  } else if (presetFocusList.includes(rawFocus as CampFocusId)) {
    focus = rawFocus as CampFocusId;
  } else if (rawFocus) {
    focus = "custom";
    customFocus = ctx.cleanTxt(rawFocus, 90);
  }
  const focusLabel = focus === "custom" ? (customFocus || CAMP_FOCUS_LABELS.custom) : CAMP_FOCUS_LABELS[focus];
  const campType: CampSeasonType = rawBody?.campType === "summer" ? "summer" : "winter";

  const pitchDailyRate =
    pitchTier === "standard_pitch"
      ? Math.round(1600 * loc.priceIndex)
      : pitchTier === "pro_complex"
        ? Math.round(3200 * loc.priceIndex)
        : Math.round(5400 * loc.priceIndex);
  const cateringPerPersonDay = cateringTier === "club_chef" ? Math.round(125 * loc.priceIndex) : Math.round(65 * loc.priceIndex);
  const medicalCost =
    medicalTier === "standard_med"
      ? 3500
      : medicalTier === "physio_pro"
        ? 12000
        : 26000;
  const localTransferCost = Math.round((900 + nights * 380) * loc.priceIndex);

  const transportCost = selectedTransport.totalCost;
  const hotelCost = hotelOpt.perPersonNight * nights * totalPeople;
  const pitchCost = pitchDailyRate * nights;
  const cateringCost = cateringPerPersonDay * nights * totalPeople;
  const totalCost = transportCost + hotelCost + pitchCost + cateringCost + medicalCost + localTransferCost;

  const excludedMap = new Map<string, string>();
  if (Array.isArray(rawBody?.excludedPlayers)) {
    for (const item of rawBody.excludedPlayers) {
      if (item?.id) excludedMap.set(String(item.id), ctx.cleanTxt(item.reason || "", 80));
    }
  }
  const takenSet = new Set(playerIds);
  const excludedPlayers = roster
    .filter((p: any) => !takenSet.has(p.id))
    .map((p: any) => ({
      id: p.id,
      reason: excludedMap.get(p.id) || (ctx.isAvail(p, startDate, null, tid) ? "Оставлен на базе / в резерве" : ctx.unavailText(p, startDate, null, tid) || "Реабилитация на базе"),
    }));

  return {
    campType,
    country: loc.country,
    city: loc.city,
    region: loc.region,
    isCustomPlace: loc.isCustomPlace,
    lat: loc.lat,
    lon: loc.lon,
    tz: loc.tz,
    originCity: home.city,
    distKm,
    timezoneShiftH,
    startDate,
    endDate,
    nights,
    transport: transportMode,
    transportOptions: transportOpts,
    hotelTier,
    hotelName,
    hotelOptions: hotelOpts,
    pitchTier,
    cateringTier,
    medicalTier,
    focus,
    customFocus,
    focusLabel,
    playerIds,
    excludedPlayers,
    staffCount,
    totalPeople,
    breakdown: {
      transportCost,
      hotelCost,
      pitchCost,
      cateringCost,
      medicalCost,
      localTransferCost,
    },
    totalCost,
    perPlayerAvg: Math.round(totalCost / Math.max(1, playerIds.length)),
  };
}

export function findDepartingCamp(
  db: any,
  tid: string,
  startDate: string,
  endDate: string
): TrainingCampRecord | null {
  ensureCampsDb(db);
  if (!tid || !startDate) return null;
  const end = endDate || startDate;
  const overlapping = (db.trainingCamps as TrainingCampRecord[]).filter(
    (c) => c && c.teamId === tid && c.status !== "cancelled" && c.startDate <= end && c.endDate >= startDate
  );
  if (!overlapping.length) return null;
  overlapping.sort((a, b) => {
    const aCov = a.startDate <= startDate && a.endDate >= startDate ? 1 : 0;
    const bCov = b.startDate <= startDate && b.endDate >= startDate ? 1 : 0;
    if (aCov !== bCov) return bCov - aCov;
    return Math.abs(daysDiff(a.startDate, startDate)) - Math.abs(daysDiff(b.startDate, startDate));
  });
  return overlapping[0];
}

export function quoteTournamentTravel(
  ctx: CampsTournamentsContext,
  trn: any,
  tid: string,
  rawBody: any
) {
  const db = ctx.getDb();
  ensureCampsDb(db);
  const t = ctx.team(tid);
  if (!t) throw new Error("Клуб не найден");
  const home = resolveHomeGeo(t);
  const loc = resolveWorldLocation({
    country: trn.country,
    city: trn.city,
  });

  const startDate = String(trn.startDate || "").trim();
  const endDate = String(trn.endDate || startDate).trim();
  const nights = Math.max(2, daysDiff(startDate, endDate) + 1);

  // Use club's current location (active/overlapping training camp) as travel origin if one exists during tournament dates
  const departingCamp = findDepartingCamp(db, tid, startDate, endDate);
  const campOriginLoc = departingCamp
    ? resolveWorldLocation({ country: departingCamp.country, city: departingCamp.city })
    : null;
  const originGeo = departingCamp && campOriginLoc
    ? {
        city: departingCamp.city || campOriginLoc.city,
        country: departingCamp.country || campOriginLoc.country,
        lat: Number.isFinite(Number(departingCamp.lat)) ? Number(departingCamp.lat) : campOriginLoc.lat,
        lon: Number.isFinite(Number(departingCamp.lon)) ? Number(departingCamp.lon) : campOriginLoc.lon,
        tz: Number.isFinite(Number(departingCamp.tz)) ? Number(departingCamp.tz) : campOriginLoc.tz,
        domestic: campOriginLoc.domestic,
        domesticRail: campOriginLoc.domesticRail,
      }
    : {
        city: home.city,
        country: "Россия",
        lat: home.lat,
        lon: home.lon,
        tz: home.tz,
        domestic: true,
        domesticRail: !home.city.toLowerCase().includes("калининград"),
      };

  const distKm = Math.max(15, haversineKm(originGeo.lat, originGeo.lon, loc.lat, loc.lon));

  const roster = ctx.rosterOf(tid);
  const rosterSet = new Set(roster.map((p: any) => p.id));
  let squadPlayerIds = Array.isArray(rawBody?.squadPlayerIds)
    ? [...new Set(rawBody.squadPlayerIds.map((x: any) => String(x)).filter((id: string) => rosterSet.has(id)))]
    : roster.filter((p: any) => ctx.isAvail(p, startDate, trn.compId, tid)).slice(0, 25).map((p: any) => p.id);
  if (!squadPlayerIds.length) {
    squadPlayerIds = roster.slice(0, Math.min(20, roster.length)).map((p: any) => p.id);
  }
  const actualStaff = ctx.getStaffForTeam(tid).length;
  const staffCount = Math.min(18, Math.max(Math.max(6, actualStaff + 1), Number(rawBody?.staffCount || actualStaff + 3)));
  const totalPeople = (roster.length > 0 ? squadPlayerIds.length : 18) + staffCount;

  // Check if club already has an overlapping camp near the tournament city (<= 85 km)
  const overlappingCamp = (db.trainingCamps as TrainingCampRecord[]).find((c) => {
    if (!c || c.teamId !== tid || c.status === "cancelled") return false;
    const overlap = c.startDate <= endDate && c.endDate >= startDate;
    if (!overlap) return false;
    const d = haversineKm(c.lat, c.lon, loc.lat, loc.lon);
    return d <= 85 || c.city.toLowerCase() === loc.city.toLowerCase();
  });

  const transportOpts = getCampTransportOptions(
    distKm,
    loc.domestic,
    loc.domesticRail,
    totalPeople,
    originGeo.domestic,
    originGeo.domesticRail,
    originGeo.country,
    loc.country
  );
  const campTransferOption = overlappingCamp
    ? {
        id: "from_camp" as TournamentTravelMode,
        title: `Выезд с текущих сборов (${overlappingCamp.city})`,
        available: true,
        totalCost: Math.round(2400 + nights * 450),
        perPersonCost: Math.round((2400 + nights * 450) / Math.max(1, totalPeople)),
        desc: `Клуб уже базируется на сборах в г. ${overlappingCamp.city} (${overlappingCamp.startDate} — ${overlappingCamp.endDate}): оплачивается только местный турнирный трансфер и взнос.`,
      }
    : null;

  let mode = String(rawBody?.mode || (campTransferOption ? "from_camp" : "flight_regular")) as TournamentTravelMode;
  let transportCost = 0;
  let hotelTier: CampHotelTier | "camp_hotel" = "business_4";
  let hotelName = "";
  let hotelCost = 0;
  let localLogisticsCost = Math.round((1400 + nights * 450) * loc.priceIndex);
  let linkedCampId: string | null = null;

  const hotelOpts = getHotelOptionsForLocation(loc);

  if (mode === "from_camp" && campTransferOption && overlappingCamp) {
    transportCost = campTransferOption.totalCost;
    hotelTier = "camp_hotel";
    hotelName = `${overlappingCamp.hotelName} (база сборов)`;
    hotelCost = 0;
    localLogisticsCost = Math.round(1800 + nights * 350);
    linkedCampId = overlappingCamp.id;
  } else {
    let selectedTr = transportOpts.find((x) => x.id === mode && x.available);
    if (!selectedTr) {
      selectedTr = transportOpts.find((x) => x.id === "flight_regular")!;
      mode = selectedTr.id;
    }
    transportCost = selectedTr.totalCost;
    const reqHotel = String(rawBody?.hotelTier || "business_4") as CampHotelTier;
    const hOpt = hotelOpts.find((h) => h.id === reqHotel) || hotelOpts[1];
    hotelTier = hOpt.id;
    hotelName = ctx.cleanTxt(rawBody?.hotelName || "", 80) || hOpt.hotelName;
    hotelCost = hOpt.perPersonNight * nights * totalPeople;
  }

  const totalCost = transportCost + hotelCost + localLogisticsCost;

  return {
    mode,
    hotelTier,
    hotelName,
    squadPlayerIds,
    staffCount,
    totalPeople,
    linkedCampId,
    overlappingCamp: overlappingCamp
      ? {
          id: overlappingCamp.id,
          city: overlappingCamp.city,
          country: overlappingCamp.country,
          hotelName: overlappingCamp.hotelName,
          startDate: overlappingCamp.startDate,
          endDate: overlappingCamp.endDate,
          playerCount: overlappingCamp.playerIds.length,
        }
      : null,
    departingCamp: departingCamp
      ? {
          id: departingCamp.id,
          city: departingCamp.city,
          country: departingCamp.country,
          hotelName: departingCamp.hotelName,
          startDate: departingCamp.startDate,
          endDate: departingCamp.endDate,
          isNearby: !!overlappingCamp && overlappingCamp.id === departingCamp.id,
        }
      : null,
    originCity: originGeo.city,
    originCountry: originGeo.country,
    destCity: loc.city,
    destCountry: loc.country,
    distKm,
    nights,
    transportOptions: [...(campTransferOption ? [campTransferOption] : []), ...transportOpts],
    hotelOptions: hotelOpts,
    breakdown: {
      transportCost,
      hotelCost,
      localLogisticsCost,
    },
    totalCost,
  };
}

export function getPlayerCampMatchBonus(db: any, tid: string, pid: string, matchDate: string): {
  onCamp: boolean;
  energyBonus: number;
  recoveryBoost: number;
  summary: string;
} {
  ensureCampsDb(db);
  if (!tid || !pid || !matchDate) return { onCamp: false, energyBonus: 0, recoveryBoost: 0, summary: "" };
  const relevant = (db.trainingCamps as TrainingCampRecord[])
    .filter((c) => {
      if (!c || c.teamId !== tid || c.status === "cancelled") return false;
      if (!Array.isArray(c.playerIds) || !c.playerIds.includes(pid)) return false;
      // Active right now or completed within last 65 days
      if (c.startDate <= matchDate && c.endDate >= matchDate) return true;
      const sinceEnd = daysDiff(c.endDate, matchDate);
      return sinceEnd >= 0 && sinceEnd <= 65;
    })
    .sort((a, b) => b.endDate.localeCompare(a.endDate));

  if (!relevant.length) return { onCamp: false, energyBonus: 0, recoveryBoost: 0, summary: "" };
  const c = relevant[0];
  let bonus = 4;
  let rec = 0.6;
  if (c.focus === "fitness" || c.focus === "acclimatization" || c.focus === "custom") {
    bonus += 3;
    rec += 0.5;
  } else if (c.focus === "recovery") {
    bonus += 4;
    rec += 0.7;
  }
  if (c.medicalTier === "cryo_altitude") {
    bonus += 3;
    rec += 0.5;
  } else if (c.medicalTier === "physio_pro") {
    bonus += 1;
    rec += 0.3;
  }
  if (c.hotelTier === "resort_5" || c.hotelTier === "elite_villa") bonus += 1;

  // Decay gently after camp ends
  const sinceEnd = Math.max(0, daysDiff(c.endDate, matchDate));
  const decay = sinceEnd <= 14 ? 1 : sinceEnd <= 35 ? 0.75 : 0.45;
  const energyBonus = Math.round(bonus * decay);
  const recoveryBoost = Number((rec * decay).toFixed(2));
  const fLabel = c.customFocus ? ` (${c.customFocus})` : "";
  return {
    onCamp: true,
    energyBonus,
    recoveryBoost,
    summary: `Прошёл сборы в г. ${c.city}${fLabel} (${c.startDate}–${c.endDate})`,
  };
}

export function isTournamentTravelCovered(db: any, fixture: any, tid: string): {
  isTournamentFixture: boolean;
  covered: boolean;
  summary: string;
} {
  const comp = String(fixture?.comp || "");
  if (!comp.startsWith("tournament_")) {
    return { isTournamentFixture: false, covered: false, summary: "" };
  }
  ensureCampsDb(db);
  const trn = (db.tournaments || []).find((x: any) => x.compId === comp);
  const inv = trn?.invitations?.[tid];
  if (inv && inv.status === "accepted" && inv.travelPlan) {
    return {
      isTournamentFixture: true,
      covered: true,
      summary: `Выезд на турнир «${trn.name}» в г. ${trn.city} оплачен (${inv.travelPlan.hotelName})`,
    };
  }
  // Even if auto-accepted by admin without explicit travel plan, check overlapping camp
  const fDate = String(fixture?.date || fixture?.gameDate || "");
  if (trn && fDate) {
    const loc = resolveWorldLocation({ country: trn.country, city: trn.city });
    const camp = (db.trainingCamps as TrainingCampRecord[]).find(
      (c) =>
        c &&
        c.teamId === tid &&
        c.status !== "cancelled" &&
        c.startDate <= fDate &&
        c.endDate >= fDate &&
        (c.city.toLowerCase() === loc.city.toLowerCase() || haversineKm(c.lat, c.lon, loc.lat, loc.lon) <= 85)
    );
    if (camp) {
      return {
        isTournamentFixture: true,
        covered: true,
        summary: `Команда находится на сборах в г. ${camp.city} (${camp.hotelName})`,
      };
    }
  }
  return { isTournamentFixture: true, covered: false, summary: "" };
}

function updateCampStatuses(db: any, gameDate: string) {
  ensureCampsDb(db);
  for (const c of db.trainingCamps as TrainingCampRecord[]) {
    if (!c || c.status === "cancelled") continue;
    if (gameDate && c.endDate < gameDate) c.status = "completed";
    else if (gameDate && c.startDate <= gameDate && c.endDate >= gameDate) c.status = "active";
    else c.status = "planned";
  }
}

export function normalizeTournamentFormatConfig(
  rawFormatType: any,
  rawConfig: any = {},
  teamCount = 4
): { formatType: TournamentFormatType; formatTitle: string; formatConfig: TournamentFormatConfig } {
  const validFormats = new Set<TournamentFormatType>([
    "round_robin_1",
    "round_robin_2",
    "league_final",
    "groups_playoff",
    "knockout",
    "swiss",
  ]);
  const formatType: TournamentFormatType = validFormats.has(rawFormatType)
    ? rawFormatType
    : "round_robin_1";
  const formatDef = TOURNAMENT_FORMATS.find((f) => f.id === formatType)!;

  const cfgObj = rawConfig && typeof rawConfig === "object" ? rawConfig : {};
  const rawGC = Math.min(4, Math.max(2, Math.round(Number(cfgObj.groupCount || 2))));
  const maxPossibleGroups = Math.max(1, Math.floor(Math.max(2, teamCount) / 2));
  const groupCount = formatType === "groups_playoff" ? Math.min(rawGC, maxPossibleGroups) : rawGC;
  const groupLegs: 1 | 2 = Number(cfgObj.groupLegs) === 2 ? 2 : 1;
  const advancePerGroup: 1 | 2 = Number(cfgObj.advancePerGroup) === 1 ? 1 : 2;
  const playoffLegs: 1 | 2 = Number(cfgObj.playoffLegs) === 2 ? 2 : 1;
  const finalSingleLeg = cfgObj.finalSingleLeg !== false;
  const thirdPlaceMatch = !!cfgObj.thirdPlaceMatch;
  const swissRounds = Math.min(7, Math.max(2, Math.round(Number(cfgObj.swissRounds || Math.min(5, Math.max(3, teamCount - 1))))));
  const sptNum = Number(cfgObj.swissPlayoffTop || 0);
  const swissPlayoffTop: 0 | 4 | 8 = sptNum === 8 ? 8 : sptNum === 4 ? 4 : 0;
  const tbRaw = String(cfgObj.tieBreaker || "none");
  const tieBreaker: TournamentTieBreakerMode = ["none", "penalties_bonus", "extra_then_penalties", "penalties"].includes(tbRaw)
    ? (tbRaw as TournamentTieBreakerMode)
    : "none";
  const durRaw = String(cfgObj.matchDuration || "2x45");
  const matchDuration: TournamentMatchDuration = ["2x45", "2x40", "2x35", "2x30", "3x30"].includes(durRaw)
    ? (durRaw as TournamentMatchDuration)
    : "2x45";
  const varRaw = String(cfgObj.varMode || "auto");
  const varMode: TournamentVarMode = ["auto", "on", "off"].includes(varRaw) ? (varRaw as TournamentVarMode) : "auto";

  return {
    formatType,
    formatTitle: formatDef.title,
    formatConfig: {
      groupCount,
      groupLegs,
      advancePerGroup,
      playoffLegs,
      finalSingleLeg,
      thirdPlaceMatch,
      swissRounds,
      swissPlayoffTop,
      tieBreaker,
      matchDuration,
      varMode,
    },
  };
}

export function estimateTournamentTotalRounds(
  formatType: TournamentFormatType,
  cfg: TournamentFormatConfig,
  teamCount: number
): number {
  const n = Math.max(2, teamCount);
  const baseRr = n % 2 === 0 ? n - 1 : n;
  if (formatType === "round_robin_1") return baseRr;
  if (formatType === "round_robin_2") return baseRr * 2;
  if (formatType === "league_final") return baseRr + 1;
  if (formatType === "groups_playoff") {
    const gc = Math.max(1, Math.min(cfg.groupCount, Math.floor(n / 2)));
    const perG = Math.ceil(n / gc);
    const gRounds = (perG % 2 === 0 ? perG - 1 : perG) * cfg.groupLegs;
    const qTeams = Math.min(n, gc * cfg.advancePerGroup);
    const poRounds = qTeams > 4 ? 3 : qTeams > 2 ? 2 : 1;
    return gRounds + poRounds * (cfg.playoffLegs === 2 ? 2 : 1);
  }
  if (formatType === "knockout") {
    const poRounds = Math.max(1, Math.ceil(Math.log2(n)));
    return (poRounds - 1) * cfg.playoffLegs + (cfg.finalSingleLeg ? 1 : cfg.playoffLegs);
  }
  if (formatType === "swiss") {
    const po = cfg.swissPlayoffTop === 8 ? 3 : cfg.swissPlayoffTop === 4 ? 2 : 0;
    return cfg.swissRounds + po;
  }
  return baseRr;
}

function resolveMatchDurationSpec(dur: TournamentMatchDuration) {
  const map: Record<TournamentMatchDuration, { periodsCount: number; periodMinutes: number; totalMinutes: number; isCustom: boolean }> = {
    "2x45": { periodsCount: 2, periodMinutes: 45, totalMinutes: 90, isCustom: false },
    "2x40": { periodsCount: 2, periodMinutes: 40, totalMinutes: 80, isCustom: true },
    "2x35": { periodsCount: 2, periodMinutes: 35, totalMinutes: 70, isCustom: true },
    "2x30": { periodsCount: 2, periodMinutes: 30, totalMinutes: 60, isCustom: true },
    "3x30": { periodsCount: 3, periodMinutes: 30, totalMinutes: 90, isCustom: true },
  };
  return map[dur] || map["2x45"];
}

function buildTournamentFixtureRuleFields(
  trn: any,
  stageKind: "group" | "league" | "swiss" | "playoff" | "final" | "third_place",
  leg: 1 | 2 = 1,
  totalLegs: 1 | 2 = 1
) {
  const { formatConfig: cfg } = normalizeTournamentFormatConfig(trn.formatType, trn.formatConfig, (trn.teamIds || []).length || 4);
  const mf = resolveMatchDurationSpec(cfg.matchDuration);
  const isKnockout = stageKind === "playoff" || stageKind === "final" || stageKind === "third_place";

  let tbMode = "none";
  if (isKnockout) {
    if (totalLegs === 2 && leg === 1) {
      tbMode = "none";
    } else {
      tbMode = cfg.tieBreaker === "extra_then_penalties" ? "extra_then_penalties" : "penalties";
    }
  } else {
    if (cfg.tieBreaker === "penalties_bonus" || cfg.tieBreaker === "penalties") {
      tbMode = "penalties";
    } else if (cfg.tieBreaker === "extra_then_penalties") {
      tbMode = "extra_then_penalties";
    } else {
      tbMode = "none";
    }
  }

  const out: any = {
    matchFormat: mf,
    tieBreakerRule: {
      mode: tbMode,
      hasExtraTime: tbMode === "extra_then_penalties",
      hasShootout: tbMode === "extra_then_penalties" || tbMode === "penalties",
      alwaysShootout: false,
      extraPeriodsCount: 2,
      extraPeriodMinutes: 15,
      goldenGoal: false,
      shootoutKicks: 5,
      isCustom: tbMode !== "none",
    },
  };
  out.varEnabled = cfg.varMode !== "off";
  return out;
}

function createTournamentFixture(
  ctx: CampsTournamentsContext,
  trn: any,
  opts: {
    round: number;
    date: string;
    slot: number;
    home: string;
    away: string;
    label: string;
    cupStage: string;
    stageKind: "group" | "league" | "swiss" | "playoff" | "final" | "third_place";
    groupId?: string;
    playoffTieId?: string;
    playoffLeg?: 1 | 2;
    totalLegs?: 1 | 2;
    tournamentPlayoff?: boolean;
  }
) {
  const rules = buildTournamentFixtureRuleFields(trn, opts.stageKind, opts.playoffLeg || 1, opts.totalLegs || 1);
  const times = ["13:30", "16:30", "19:30", "21:00"];
  const rOverride = trn.roundRealDates?.[String(opts.round)] || trn.roundRealDates?.[opts.round] || null;
  const resolvedRealDate = rOverride?.realDate || opts.date;
  const resolvedRealTime = rOverride?.realTime || times[opts.slot % times.length];
  const fxObj: any = {
    id: ctx.uid(),
    season: ctx.S(),
    comp: trn.compId,
    round: opts.round,
    date: opts.date,
    gameDate: opts.date,
    realDate: resolvedRealDate,
    time: times[opts.slot % times.length],
    realTime: resolvedRealTime,
    home: opts.home,
    away: opts.away,
    status: "scheduled",
    hg: null,
    ag: null,
    pos: 0,
    neutralField: true,
    country: trn.country,
    city: trn.city,
    stadium: trn.stadium || `${trn.city} Арена`,
    tournamentName: trn.name,
    pauseType: trn.pauseType,
    venue: `${trn.city}, ${trn.country}`,
    label: opts.label,
    cupStage: opts.cupStage,
    ...(rOverride?.realDate || rOverride?.realTime ? { manualSchedule: true } : {}),
    ...(rOverride?.postponed ? { postponed: true, origRealDate: opts.date } : {}),
    ...(opts.groupId ? { groupId: opts.groupId } : {}),
    ...(opts.playoffTieId ? { playoffTieId: opts.playoffTieId } : {}),
    ...(opts.playoffLeg ? { playoffLeg: opts.playoffLeg } : {}),
    ...(opts.tournamentPlayoff ? { tournamentPlayoff: true } : {}),
    ...rules,
  };
  ctx.assignReferee(fxObj);
  ctx.assignFixtureWeather?.(fxObj);
  return fxObj;
}

function buildRoundRobinPairs(ids: string[], legs: 1 | 2, shuffleFn: <T>(arr: T[], rnd?: () => number) => T[]): [string, string][][] {
  const arr: (string | null)[] = shuffleFn([...ids], Math.random);
  if (arr.length % 2) arr.push(null);
  const n = arr.length;
  const leg1Rounds: [string, string][][] = [];
  for (let k = 0; k < n - 1; k++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a && b) {
        const base: [string, string] = k % 2 ? [b, a] : [a, b];
        pairs.push(Math.random() < 0.5 ? [base[1], base[0]] : base);
      }
    }
    leg1Rounds.push(shuffleFn(pairs, Math.random));
    arr.splice(1, 0, arr.pop()!);
  }
  const rounds = shuffleFn(leg1Rounds, Math.random);
  if (legs === 2) {
    const leg2Rounds = rounds.map((pairs) => pairs.map(([h, a]): [string, string] => [a, h]));
    return [...rounds, ...leg2Rounds];
  }
  return rounds;
}

function knockoutStageMeta(tieCount: number): { cupStage: string; label: string } {
  if (tieCount === 1) return { cupStage: "final", label: "Финал" };
  if (tieCount === 2) return { cupStage: "sf", label: "1/2 финала" };
  if (tieCount <= 4) return { cupStage: "qf", label: "1/4 финала" };
  if (tieCount <= 8) return { cupStage: "r16", label: "1/8 финала" };
  return { cupStage: "r32", label: "1/16 финала" };
}

export function computeTournamentStandings(
  ctx: CampsTournamentsContext,
  trn: any,
  teamIdsSubset?: string[],
  groupIdFilter?: string,
  beforeDate?: string
) {
  const db = ctx.getDb();
  const { formatType, formatConfig } = normalizeTournamentFormatConfig(
    trn.formatType,
    trn.formatConfig,
    (trn.teamIds || []).length || 4
  );
  const shootoutBonus = formatConfig.tieBreaker === "penalties_bonus";
  const isSwiss = formatType === "swiss";

  const idSet = new Set<string>(teamIdsSubset || trn.teamIds || []);
  const allFx = (db.fixtures || []).filter(
    (f: any) => f && f.comp === trn.compId && f.season === ctx.S() && (!beforeDate || f.date < beforeDate)
  );
  const tableFx = allFx.filter((f: any) => {
    const st = String(f.cupStage || "");
    if (groupIdFilter) return st === "group" && f.groupId === groupIdFilter;
    if (st && !["league", "group", "swiss"].includes(st)) return false;
    return true;
  });

  if (!teamIdsSubset) {
    tableFx.forEach((f: any) => {
      if (f.home) idSet.add(f.home);
      if (f.away) idSet.add(f.away);
    });
  }

  const R: Record<string, any> = {};
  for (const tid of idSet) {
    R[tid] = {
      id: tid,
      name: ctx.tn(tid),
      logo: ctx.teamLogo(tid),
      p: 0,
      w: 0,
      wp: 0,
      d: 0,
      lp: 0,
      l: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      byes: 0,
      form: [] as string[],
    };
  }

  if (isSwiss && trn.swissByes && typeof trn.swissByes === "object") {
    for (const [tid, cntRaw] of Object.entries(trn.swissByes)) {
      const cnt = Number(cntRaw || 0);
      if (R[tid] && cnt > 0) {
        R[tid].byes = cnt;
        R[tid].pts += cnt * 3;
      }
    }
  }

  const doneFx = tableFx
    .filter((f: any) => f.status === "done")
    .sort((a: any, b: any) => ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || "")));

  for (const f of doneFx) {
    if (f.tech?.both) {
      for (const tid of [f.home, f.away]) {
        const r = R[tid];
        if (r) {
          r.p++;
          r.l++;
          r.form.push("П");
        }
      }
      continue;
    }
    const hg = Number(f.hg ?? 0);
    const ag = Number(f.ag ?? 0);
    for (const [tid, side, gf, ga] of [
      [f.home, "home", hg, ag],
      [f.away, "away", ag, hg],
    ] as [string, "home" | "away", number, number][]) {
      const r = R[tid];
      if (!r) continue;
      r.p++;
      r.gf += gf;
      r.ga += ga;
      if (gf > ga) {
        r.w++;
        r.pts += 3;
        r.form.push("В");
      } else if (gf === ga) {
        if (shootoutBonus && f.pen?.winner) {
          if (f.pen.winner === side) {
            r.wp++;
            r.pts += 2;
            r.form.push("Вп");
          } else {
            r.lp++;
            r.pts += 1;
            r.form.push("Пп");
          }
        } else {
          r.d++;
          r.pts += 1;
          r.form.push("Н");
        }
      } else {
        r.l++;
        r.form.push("П");
      }
    }
  }

  const rows = Object.values(R).sort(
    (a: any, b: any) =>
      b.pts - a.pts ||
      b.w + b.wp - (a.w + a.wp) ||
      b.gf - b.ga - (a.gf - a.ga) ||
      b.gf - a.gf ||
      a.name.localeCompare(b.name)
  );
  rows.forEach((r: any, idx: number) => {
    r.pos = idx + 1;
    r.gd = r.gf - r.ga;
    r.form = r.form.slice(-5).join("");
    if (formatType === "groups_playoff" && idx < formatConfig.advancePerGroup) {
      r.zone = "zone-ch";
      r.zoneLabel = "Выход в плей-офф";
    } else if (formatType === "league_final" && idx < 2) {
      r.zone = "zone-ch";
      r.zoneLabel = "Финал";
    } else if (formatType === "league_final" && formatConfig.thirdPlaceMatch && idx < 4) {
      r.zone = "zone-el";
      r.zoneLabel = "Матч за 3-е место";
    } else if (formatType === "swiss" && formatConfig.swissPlayoffTop > 0 && idx < formatConfig.swissPlayoffTop) {
      r.zone = "zone-ch";
      r.zoneLabel = `Плей-офф Топ-${formatConfig.swissPlayoffTop}`;
    } else if ((formatType === "round_robin_1" || formatType === "round_robin_2") && idx === 0) {
      r.zone = "zone-ch";
      r.zoneLabel = "Лидер";
    }
  });
  return rows;
}

export function computeTournamentGroupTables(ctx: CampsTournamentsContext, trn: any) {
  const { formatType, formatConfig } = normalizeTournamentFormatConfig(
    trn.formatType,
    trn.formatConfig,
    (trn.teamIds || []).length || 4
  );
  if (formatType !== "groups_playoff" || !Array.isArray(trn.groups) || !trn.groups.length) {
    return [];
  }
  return trn.groups.map((g: any) => ({
    id: g.id,
    name: g.name,
    rows: computeTournamentStandings(ctx, trn, g.teamIds || [], g.id),
    advanceCount: formatConfig.advancePerGroup,
  }));
}

function resolveFixtureOrTieOutcome(fixtures: any[], tieFixtures: any[]): { winner: string | null; loser: string | null } {
  if (!tieFixtures.length || tieFixtures.some((f) => f.status !== "done")) {
    return { winner: null, loser: null };
  }
  if (tieFixtures.length === 1) {
    const f = tieFixtures[0];
    if (f.tech?.winner === "home") return { winner: f.home, loser: f.away };
    if (f.tech?.winner === "away") return { winner: f.away, loser: f.home };
    const hg = Number(f.hg ?? 0);
    const ag = Number(f.ag ?? 0);
    if (hg > ag) return { winner: f.home, loser: f.away };
    if (ag > hg) return { winner: f.away, loser: f.home };
    if (f.pen?.winner === "home") return { winner: f.home, loser: f.away };
    if (f.pen?.winner === "away") return { winner: f.away, loser: f.home };
    return { winner: f.home, loser: f.away };
  }

  const ordered = tieFixtures.slice().sort((a, b) => Number(a.playoffLeg || 1) - Number(b.playoffLeg || 1));
  const f1 = ordered[0];
  const f2 = ordered[ordered.length - 1];
  const teamA = f1.home;
  const teamB = f1.away;
  let gA = 0;
  let gB = 0;
  for (const fxItem of ordered) {
    if (fxItem.home === teamA) {
      gA += Number(fxItem.hg ?? 0);
      gB += Number(fxItem.ag ?? 0);
    } else {
      gB += Number(fxItem.hg ?? 0);
      gA += Number(fxItem.ag ?? 0);
    }
  }
  if (f2.tech?.winner === "home") return { winner: f2.home, loser: f2.away };
  if (f2.tech?.winner === "away") return { winner: f2.away, loser: f2.home };
  if (gA > gB) return { winner: teamA, loser: teamB };
  if (gB > gA) return { winner: teamB, loser: teamA };
  if (f2.pen?.winner === "home") return { winner: f2.home, loser: f2.away };
  if (f2.pen?.winner === "away") return { winner: f2.away, loser: f2.home };
  return { winner: teamA, loser: teamB };
}

function finalizeTournamentAndPayPrizes(
  ctx: CampsTournamentsContext,
  trn: any,
  championId: string | null,
  runnerUpId: string | null,
  thirdPlaceId: string | null
) {
  const db = ctx.getDb();
  trn.status = "finished";
  trn.championId = championId || null;
  trn.runnerUpId = runnerUpId || null;
  trn.thirdPlaceId = thirdPlaceId || null;
  if (trn.prizesPaid) return;

  const pool = Math.max(0, Number(trn.prizePool || 0));
  trn.prizesPaid = true;
  if (pool <= 0) return;

  const payouts: { tid: string | null; share: number; place: string }[] = thirdPlaceId
    ? [
        { tid: championId, share: 0.5, place: "1-е место (Чемпион)" },
        { tid: runnerUpId, share: 0.3, place: "2-е место (Финалист)" },
        { tid: thirdPlaceId, share: 0.2, place: "3-е место" },
      ]
    : [
        { tid: championId, share: 0.65, place: "1-е место (Победитель)" },
        { tid: runnerUpId, share: 0.35, place: "2-е место" },
      ];

  const nowIso = new Date().toISOString();
  if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];

  for (const p of payouts) {
    if (!p.tid) continue;
    const t = ctx.team(p.tid);
    const amount = Math.round(pool * p.share);
    if (!t || amount <= 0) continue;
    const prevBudget = Number(t.budget || 0);
    t.budget = prevBudget + amount;
    db.budgetHistory.push({
      id: ctx.uid(),
      teamId: t.id,
      teamName: t.name,
      amount,
      prevBudget,
      newBudget: t.budget,
      type: "tournament_prize",
      typeLabel: `Призовые: ${trn.name}`,
      description: `${p.place} на турнире «${trn.name}»: +€${amount.toLocaleString("ru-RU")}`,
      date: nowIso,
    });
    pushClubNotification(db, ctx.uid, t.id, {
      type: "tournament_prize",
      subtype: "prize_paid",
      title: `Призовые турнира «${trn.name}»`,
      message: `Команда заняла ${p.place} на турнире «${trn.name}» и получила +€${amount.toLocaleString("ru-RU")}.`,
      amount,
      formattedAmount: `+€${amount.toLocaleString("ru-RU")}`,
    });
  }
}

function spawnKnockoutRoundMatches(
  ctx: CampsTournamentsContext,
  trn: any,
  opts: {
    pairs: [string, string][];
    roundNum: number;
    startDate: string;
    cupStage: string;
    stageLabel: string;
    totalLegs: 1 | 2;
    intervalDays: number;
  }
) {
  const db = ctx.getDb();
  const created: any[] = [];
  const isFinal = opts.cupStage === "final" || opts.cupStage === "third_place";
  const legs = isFinal && trn.formatConfig?.finalSingleLeg !== false ? 1 : opts.totalLegs;

  opts.pairs.forEach(([home, away], idx) => {
    const tieId = `trntie_${trn.id}_${opts.cupStage}_${opts.roundNum}_${idx + 1}`;
    const legLabelBase = opts.pairs.length > 1 ? `${opts.stageLabel} · Матч ${idx + 1}` : opts.stageLabel;
    if (legs === 2) {
      const f1 = createTournamentFixture(ctx, trn, {
        round: opts.roundNum,
        date: opts.startDate,
        slot: idx,
        home,
        away,
        label: `${legLabelBase} (1-й матч)`,
        cupStage: opts.cupStage,
        stageKind: opts.cupStage === "final" ? "final" : opts.cupStage === "third_place" ? "third_place" : "playoff",
        playoffTieId: tieId,
        playoffLeg: 1,
        totalLegs: 2,
        tournamentPlayoff: true,
      });
      const f2Date = ctx.addDays(opts.startDate, opts.intervalDays);
      const f2 = createTournamentFixture(ctx, trn, {
        round: opts.roundNum + 1,
        date: f2Date,
        slot: idx,
        home: away,
        away: home,
        label: `${legLabelBase} (Ответный матч)`,
        cupStage: opts.cupStage,
        stageKind: opts.cupStage === "final" ? "final" : opts.cupStage === "third_place" ? "third_place" : "playoff",
        playoffTieId: tieId,
        playoffLeg: 2,
        totalLegs: 2,
        tournamentPlayoff: true,
      });
      db.fixtures.push(f1, f2);
      created.push(f1, f2);
    } else {
      const f = createTournamentFixture(ctx, trn, {
        round: opts.roundNum,
        date: opts.startDate,
        slot: idx,
        home,
        away,
        label: legLabelBase,
        cupStage: opts.cupStage,
        stageKind: opts.cupStage === "final" ? "final" : opts.cupStage === "third_place" ? "third_place" : "playoff",
        playoffTieId: tieId,
        playoffLeg: 1,
        totalLegs: 1,
        tournamentPlayoff: true,
      });
      db.fixtures.push(f);
      created.push(f);
    }
  });
  return created.length;
}

function generateSwissNextRound(ctx: CampsTournamentsContext, trn: any, nextRound: number, roundDate: string): number {
  const db = ctx.getDb();
  const existingFx = (db.fixtures || []).filter(
    (f: any) => f && f.comp === trn.compId && f.season === ctx.S() && f.cupStage === "swiss"
  );
  if (existingFx.some((f: any) => Number(f.round) === nextRound)) return 0;

  const standings = computeTournamentStandings(ctx, trn, trn.teamIds || []);
  let orderedIds = standings.map((r: any) => r.id);
  if (nextRound === 1 && !existingFx.length) {
    orderedIds = ctx.shuffle([...orderedIds], Math.random);
  }

  // Track already-played pairings so Swiss avoids repeats whenever mathematically possible
  const playedPairs = new Set<string>();
  for (const f of existingFx) {
    playedPairs.add([f.home, f.away].sort().join("|"));
  }

  let working = [...orderedIds];
  trn.swissByes ||= {};
  if (working.length % 2 === 1) {
    // Pick lowest-ranked team that has fewest byes
    const byeCandidate = working
      .slice()
      .reverse()
      .sort((a, b) => Number(trn.swissByes[a] || 0) - Number(trn.swissByes[b] || 0))[0];
    if (byeCandidate) {
      trn.swissByes[byeCandidate] = Number(trn.swissByes[byeCandidate] || 0) + 1;
      working = working.filter((id) => id !== byeCandidate);
    }
  }

  const pairRecursive = (rem: string[], allowRepeats: boolean): [string, string][] | null => {
    if (!rem.length) return [];
    const first = rem[0];
    for (let i = 1; i < rem.length; i++) {
      const cand = rem[i];
      const key = [first, cand].sort().join("|");
      if (!allowRepeats && playedPairs.has(key)) continue;
      const rest = rem.slice(1, i).concat(rem.slice(i + 1));
      const sub = pairRecursive(rest, allowRepeats);
      if (sub) return [[first, cand], ...sub];
    }
    return null;
  };

  const pairs = pairRecursive(working, false) || pairRecursive(working, true) || [];
  let created = 0;
  pairs.forEach(([h, a], idx) => {
    const swap = (nextRound + idx) % 2 === 1;
    const fxObj = createTournamentFixture(ctx, trn, {
      round: nextRound,
      date: roundDate,
      slot: idx,
      home: swap ? a : h,
      away: swap ? h : a,
      label: `Швейцарский этап · ${nextRound}-й тур`,
      cupStage: "swiss",
      stageKind: "swiss",
    });
    db.fixtures.push(fxObj);
    created++;
  });
  return created;
}

export function advanceSeasonalTournament(ctx: CampsTournamentsContext, compId: string) {
  const db = ctx.getDb();
  ensureCampsDb(db);
  const trn = (db.tournaments || []).find((x: any) => x && (x.compId === compId || "tournament_" + x.id === compId));
  if (!trn || trn.status === "finished") return;

  const { formatType, formatConfig: cfg } = normalizeTournamentFormatConfig(
    trn.formatType,
    trn.formatConfig,
    (trn.teamIds || []).length || 4
  );
  const interval = Math.max(1, Number(trn.matchIntervalDays || 3));
  const fxList = (db.fixtures || []).filter((f: any) => f && f.comp === trn.compId && f.season === ctx.S());
  if (!fxList.length) return;

  const maxDate = (list: any[]) =>
    list.map((f) => String(f.date || "")).filter(Boolean).sort().pop() || trn.startDate;
  const maxRound = (list: any[]) =>
    list.reduce((m, f) => Math.max(m, Number(f.round || 0)), 0);

  if (formatType === "round_robin_1" || formatType === "round_robin_2") {
    if (fxList.every((f: any) => f.status === "done")) {
      const tb = computeTournamentStandings(ctx, trn);
      finalizeTournamentAndPayPrizes(ctx, trn, tb[0]?.id || null, tb[1]?.id || null, tb[2]?.id || null);
      ctx.save();
    }
    return;
  }

  if (formatType === "league_final") {
    const leagueFx = fxList.filter((f: any) => !f.cupStage || f.cupStage === "league");
    if (!leagueFx.length || leagueFx.some((f: any) => f.status !== "done")) return;
    let finalFx = fxList.filter((f: any) => f.cupStage === "final");
    let thirdFx = fxList.filter((f: any) => f.cupStage === "third_place");
    if (!finalFx.length) {
      const tb = computeTournamentStandings(ctx, trn);
      const nextDate = ctx.addDays(maxDate(leagueFx), interval);
      const nextR = maxRound(leagueFx) + 1;
      if (tb.length >= 2) {
        spawnKnockoutRoundMatches(ctx, trn, {
          pairs: [[tb[0].id, tb[1].id]],
          roundNum: nextR,
          startDate: nextDate,
          cupStage: "final",
          stageLabel: "Финал",
          totalLegs: 1,
          intervalDays: interval,
        });
      }
      if (cfg.thirdPlaceMatch && tb.length >= 4) {
        spawnKnockoutRoundMatches(ctx, trn, {
          pairs: [[tb[2].id, tb[3].id]],
          roundNum: nextR,
          startDate: nextDate,
          cupStage: "third_place",
          stageLabel: "Матч за 3-е место",
          totalLegs: 1,
          intervalDays: interval,
        });
      }
      ctx.save();
      return;
    }
    if (finalFx.every((f: any) => f.status === "done") && (!thirdFx.length || thirdFx.every((f: any) => f.status === "done"))) {
      const fRes = resolveFixtureOrTieOutcome(fxList, finalFx);
      const tRes = thirdFx.length ? resolveFixtureOrTieOutcome(fxList, thirdFx) : { winner: null };
      finalizeTournamentAndPayPrizes(ctx, trn, fRes.winner, fRes.loser, tRes.winner);
      ctx.save();
    }
    return;
  }

  const advancePlayoffStages = (
    poList: any[],
    seedPairsOrQualified: string[] | null,
    baseRoundStart: number,
    baseDateStart: string,
    byesList: string[] = []
  ) => {
    const stageOrder = ["r32", "r16", "qf", "sf", "final"];
    const presentStages = stageOrder.filter((s) => poList.some((f: any) => f.cupStage === s));

    // Spawn initial playoff stage if none exists yet
    if (!presentStages.length && seedPairsOrQualified && seedPairsOrQualified.length >= 2) {
      const pairs: [string, string][] = [];
      for (let i = 0; i + 1 < seedPairsOrQualified.length; i += 2) {
        pairs.push([seedPairsOrQualified[i], seedPairsOrQualified[i + 1]]);
      }
      const meta = knockoutStageMeta(pairs.length + Math.floor(byesList.length / 2));
      spawnKnockoutRoundMatches(ctx, trn, {
        pairs,
        roundNum: baseRoundStart,
        startDate: baseDateStart,
        cupStage: meta.cupStage,
        stageLabel: meta.label,
        totalLegs: cfg.playoffLegs,
        intervalDays: interval,
      });
      ctx.save();
      return;
    }

    if (!presentStages.length) return;
    const latestStage = presentStages[presentStages.length - 1];
    const latestFx = poList.filter((f: any) => f.cupStage === latestStage);
    const thirdFx = poList.filter((f: any) => f.cupStage === "third_place");

    if (latestStage === "final") {
      if (latestFx.every((f: any) => f.status === "done") && (!thirdFx.length || thirdFx.every((f: any) => f.status === "done"))) {
        const fRes = resolveFixtureOrTieOutcome(poList, latestFx);
        let thirdWinner: string | null = null;
        if (thirdFx.length) {
          thirdWinner = resolveFixtureOrTieOutcome(poList, thirdFx).winner;
        } else {
          const sfFx = poList.filter((f: any) => f.cupStage === "sf");
          if (sfFx.length) {
            const tbAll = computeTournamentStandings(ctx, trn);
            const sfLosers = [...new Set(sfFx.map((f: any) => f.playoffTieId))]
              .map((tid) => resolveFixtureOrTieOutcome(poList, sfFx.filter((x: any) => x.playoffTieId === tid)).loser)
              .filter(Boolean) as string[];
            sfLosers.sort((a, b) => (tbAll.find((r: any) => r.id === a)?.pos || 99) - (tbAll.find((r: any) => r.id === b)?.pos || 99));
            thirdWinner = sfLosers[0] || null;
          }
        }
        finalizeTournamentAndPayPrizes(ctx, trn, fRes.winner, fRes.loser, thirdWinner);
        ctx.save();
      }
      return;
    }

    if (latestFx.some((f: any) => f.status !== "done")) return;

    const tieIds = [...new Set(latestFx.map((f: any) => f.playoffTieId))];
    const winners: string[] = [];
    const losers: string[] = [];
    for (const tid of tieIds) {
      const tieFx = latestFx.filter((f: any) => f.playoffTieId === tid);
      const res = resolveFixtureOrTieOutcome(latestFx, tieFx);
      if (res.winner) winners.push(res.winner);
      if (res.loser) losers.push(res.loser);
    }

    const roundParticipants = presentStages.length === 1 && byesList.length ? [...byesList, ...winners] : winners;
    if (roundParticipants.length < 2) {
      if (roundParticipants.length === 1) {
        finalizeTournamentAndPayPrizes(ctx, trn, roundParticipants[0], losers[0] || null, null);
        ctx.save();
      }
      return;
    }

    const nextPairs: [string, string][] = [];
    for (let i = 0; i + 1 < roundParticipants.length; i += 2) {
      nextPairs.push([roundParticipants[i], roundParticipants[i + 1]]);
    }
    const nextMeta = knockoutStageMeta(nextPairs.length);
    const nextDate = ctx.addDays(maxDate(latestFx), interval);
    const nextR = maxRound(latestFx) + 1;

    spawnKnockoutRoundMatches(ctx, trn, {
      pairs: nextPairs,
      roundNum: nextR,
      startDate: nextDate,
      cupStage: nextMeta.cupStage,
      stageLabel: nextMeta.label,
      totalLegs: cfg.playoffLegs,
      intervalDays: interval,
    });

    if (nextMeta.cupStage === "final" && cfg.thirdPlaceMatch && losers.length >= 2 && !thirdFx.length) {
      spawnKnockoutRoundMatches(ctx, trn, {
        pairs: [[losers[0], losers[1]]],
        roundNum: nextR,
        startDate: nextDate,
        cupStage: "third_place",
        stageLabel: "Матч за 3-е место",
        totalLegs: 1,
        intervalDays: interval,
      });
    }
    ctx.save();
  };

  if (formatType === "groups_playoff") {
    const groupFx = fxList.filter((f: any) => f.cupStage === "group");
    if (!groupFx.length || groupFx.some((f: any) => f.status !== "done")) return;
    const poFx = fxList.filter((f: any) => ["r32", "r16", "qf", "sf", "final", "third_place"].includes(String(f.cupStage || "")));
    if (!poFx.length) {
      const gTables = computeTournamentGroupTables(ctx, trn);
      let seededPairsFlat: string[] = [];
      if (gTables.length === 2 && cfg.advancePerGroup === 2 && gTables[0].rows.length >= 2 && gTables[1].rows.length >= 2) {
        // 1A vs 2B, 1B vs 2A
        seededPairsFlat = [gTables[0].rows[0].id, gTables[1].rows[1].id, gTables[1].rows[0].id, gTables[0].rows[1].id];
      } else if (gTables.length === 4 && cfg.advancePerGroup === 2 && gTables.every((g: any) => g.rows.length >= 2)) {
        // 1A vs 2B, 1C vs 2D, 1B vs 2A, 1D vs 2C
        seededPairsFlat = [
          gTables[0].rows[0].id, gTables[1].rows[1].id,
          gTables[2].rows[0].id, gTables[3].rows[1].id,
          gTables[1].rows[0].id, gTables[0].rows[1].id,
          gTables[3].rows[0].id, gTables[2].rows[1].id,
        ];
      } else {
        const direct: any[] = [];
        const extras: any[] = [];
        gTables.forEach((g: any) => {
          g.rows.forEach((r: any, idx: number) => {
            if (idx < cfg.advancePerGroup) direct.push({ ...r, gIdx: idx });
            else extras.push(r);
          });
        });
        let targetCount = direct.length;
        if (targetCount === 3) targetCount = 4;
        else if (targetCount > 4 && targetCount < 8) targetCount = 8;
        if (targetCount > direct.length) {
          extras.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
          direct.push(...extras.slice(0, targetCount - direct.length));
        }
        const nQ = direct.length;
        for (let i = 0; i < Math.floor(nQ / 2); i++) {
          seededPairsFlat.push(direct[i].id, direct[nQ - 1 - i].id);
        }
      }
      advancePlayoffStages([], seededPairsFlat, maxRound(groupFx) + 1, ctx.addDays(maxDate(groupFx), interval));
      return;
    }
    advancePlayoffStages(poFx, null, maxRound(poFx) + 1, ctx.addDays(maxDate(poFx), interval));
    return;
  }

  if (formatType === "knockout") {
    const byes = Array.isArray(trn.knockoutByes) ? trn.knockoutByes : [];
    advancePlayoffStages(fxList, null, maxRound(fxList) + 1, ctx.addDays(maxDate(fxList), interval), byes);
    return;
  }

  if (formatType === "swiss") {
    const swissFx = fxList.filter((f: any) => f.cupStage === "swiss");
    const poFx = fxList.filter((f: any) => ["r32", "r16", "qf", "sf", "final", "third_place"].includes(String(f.cupStage || "")));
    if (poFx.length) {
      advancePlayoffStages(poFx, null, maxRound(poFx) + 1, ctx.addDays(maxDate(poFx), interval));
      return;
    }
    if (!swissFx.length || swissFx.some((f: any) => f.status !== "done")) return;
    const curRound = maxRound(swissFx);
    if (curRound < cfg.swissRounds) {
      generateSwissNextRound(ctx, trn, curRound + 1, ctx.addDays(maxDate(swissFx), interval));
      ctx.save();
      return;
    }
    const tb = computeTournamentStandings(ctx, trn);
    if (cfg.swissPlayoffTop > 0 && tb.length >= 2) {
      const topN = Math.min(cfg.swissPlayoffTop, tb.length >= 8 ? 8 : tb.length >= 4 ? 4 : 2);
      const sliced = tb.slice(0, topN);
      const seededFlat: string[] = [];
      for (let i = 0; i < Math.floor(sliced.length / 2); i++) {
        seededFlat.push(sliced[i].id, sliced[sliced.length - 1 - i].id);
      }
      advancePlayoffStages([], seededFlat, curRound + 1, ctx.addDays(maxDate(swissFx), interval));
      return;
    }
    finalizeTournamentAndPayPrizes(ctx, trn, tb[0]?.id || null, tb[1]?.id || null, tb[2]?.id || null);
    ctx.save();
  }
}

export function parseMskDateTimeToMs(mskStr: any): number | null {
  const s = String(mskStr || "").trim();
  if (!s) return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || "00"}+03:00`);
  const ms = dt.getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function processExpiredTournamentInvites(ctx: CampsTournamentsContext): number {
  const db = ctx.getDb();
  ensureCampsDb(db);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  let closedTournaments = 0;
  let declinedTotal = 0;

  for (const trn of db.tournaments || []) {
    if (!trn || !trn.invitesCloseAtMs || trn.invitesClosedProcessed) continue;
    const closeMs = Number(trn.invitesCloseAtMs);
    if (!Number.isFinite(closeMs) || now < closeMs) continue;

    let changedThis = 0;
    for (const inv of Object.values(trn.invitations || {}) as any[]) {
      if (inv && inv.status === "pending") {
        inv.status = "declined";
        inv.respondedAt = nowIso;
        inv.autoDeclined = true;
        inv.declineReason = "Заявка закрыта автоматически (срок по МСК истёк)";
        changedThis++;
        declinedTotal++;
        pushClubNotification(db, ctx.uid, inv.teamId, {
          type: "tournament_invite",
          subtype: "invite_expired",
          title: `Приём заявок на «${trn.name}» закрыт`,
          message: `Время приёма заявок на турнир «${trn.name}» (${trn.invitesCloseAtMsk || ""} МСК) истекло — приглашение автоматически отклонено.`,
        });
      }
    }
    trn.invitesClosedProcessed = true;
    trn.invitesClosedAt = nowIso;
    trn.teamIds = Object.values(trn.invitations || {})
      .filter((x: any) => x && x.status === "accepted" && ctx.team(x.teamId))
      .map((x: any) => x.teamId);
    closedTournaments++;
    if (changedThis > 0) {
      trn.lastAutoCloseCount = changedThis;
    }
  }

  if (closedTournaments > 0 || declinedTotal > 0) {
    ctx.save();
  }
  return declinedTotal;
}

export function getTournamentExpectedTotalMatches(trn: any): number {
  const acceptedCount = Math.max(
    (trn.teamIds || []).length,
    Object.values(trn.invitations || {}).filter((x: any) => x?.status === "accepted").length
  );
  const invitedCount = Math.max(acceptedCount, Object.keys(trn.invitations || {}).length, 2);
  const n = trn.status === "inviting" ? invitedCount : Math.max(2, acceptedCount || invitedCount);
  const { formatType, formatConfig: cfg } = normalizeTournamentFormatConfig(trn.formatType, trn.formatConfig, n);

  if (formatType === "round_robin_1") return (n * (n - 1)) / 2;
  if (formatType === "round_robin_2") return n * (n - 1);
  if (formatType === "league_final") return (n * (n - 1)) / 2 + 1 + (cfg.thirdPlaceMatch && n >= 4 ? 1 : 0);
  if (formatType === "groups_playoff") {
    const gc = Math.max(1, Math.min(cfg.groupCount, Math.floor(n / 2)));
    const base = Math.floor(n / gc);
    const rem = n % gc;
    let groupMatches = 0;
    for (let i = 0; i < gc; i++) {
      const gn = base + (i < rem ? 1 : 0);
      groupMatches += ((gn * (gn - 1)) / 2) * cfg.groupLegs;
    }
    const qTeams = Math.min(n, gc * cfg.advancePerGroup);
    const poTies = Math.max(0, qTeams - 1);
    const finalMatches = 1 + (cfg.thirdPlaceMatch && qTeams >= 4 ? 1 : 0);
    const nonFinalTies = Math.max(0, poTies - 1);
    return groupMatches + nonFinalTies * cfg.playoffLegs + finalMatches;
  }
  if (formatType === "knockout") {
    const nonFinalTies = Math.max(0, n - 2);
    const finalMatches = (n >= 2 ? 1 : 0) + (cfg.thirdPlaceMatch && n >= 4 ? 1 : 0);
    return nonFinalTies * cfg.playoffLegs + finalMatches;
  }
  if (formatType === "swiss") {
    const perRound = Math.floor(n / 2);
    let poMatches = 0;
    if (cfg.swissPlayoffTop > 0 && n >= 4) {
      const topN = Math.min(cfg.swissPlayoffTop, n >= 8 ? 8 : 4);
      const nonFinalTies = Math.max(0, topN - 2);
      const finalMatches = 1 + (cfg.thirdPlaceMatch ? 1 : 0);
      poMatches = nonFinalTies * cfg.playoffLegs + finalMatches;
    }
    return cfg.swissRounds * perRound + poMatches;
  }
  return 0;
}

export function buildTournamentSchedulePlan(ctx: CampsTournamentsContext, trn: any, rawFxList?: any[]) {
  const db = ctx.getDb();
  const allFx = (
    Array.isArray(rawFxList)
      ? rawFxList
      : (db.fixtures || []).filter((f: any) => f && f.comp === trn.compId && f.season === ctx.S())
  ).slice();

  const teamCount = Math.max(
    2,
    (trn.teamIds || []).length ||
      Object.values(trn.invitations || {}).filter((x: any) => x?.status === "accepted").length ||
      Object.keys(trn.invitations || {}).length ||
      4
  );
  const { formatType, formatConfig: cfg } = normalizeTournamentFormatConfig(trn.formatType, trn.formatConfig, teamCount);
  const interval = Math.max(1, Number(trn.matchIntervalDays || 3));
  const roundOverrides = trn.roundRealDates || {};

  const roundMap = new Map<number, any[]>();
  for (const f of allFx) {
    const r = Math.max(1, Number(f.round || 1));
    if (!roundMap.has(r)) roundMap.set(r, []);
    roundMap.get(r)!.push(f);
  }

  const getRoundMeta = (rNum: number, defaultGameDate: string, stageHint: string, titleHint: string, expectedMatchesCount: number, drawNote = "") => {
    const fixtures = (roundMap.get(rNum) || []).slice().sort((a: any, b: any) =>
      String(a.realTime || a.time || "").localeCompare(String(b.realTime || b.time || "")) || String(a.id).localeCompare(String(b.id))
    );
    const ov = roundOverrides[String(rNum)] || roundOverrides[rNum] || null;
    const firstFx = fixtures.find((f: any) => f.status !== "done") || fixtures[0] || null;
    const gameDate = firstFx?.gameDate || firstFx?.date || defaultGameDate;
    const realDate = ov?.realDate || firstFx?.realDate || gameDate;
    const realTime = ov?.realTime || firstFx?.realTime || firstFx?.time || "";
    const postponed = !!(ov?.postponed || fixtures.some((f: any) => f.postponed));
    const doneCount = fixtures.filter((f: any) => f.status === "done").length;
    const liveCount = fixtures.filter((f: any) => f.status === "live").length;
    const status =
      fixtures.length > 0 && doneCount === fixtures.length
        ? "done"
        : liveCount > 0
          ? "live"
          : fixtures.length > 0
            ? "scheduled"
            : "pending_draw";
    return {
      round: rNum,
      title: fixtures[0]?.label ? (formatType === "groups_playoff" && fixtures[0]?.cupStage === "group" ? `${rNum}-й тур (групповой этап)` : titleHint || fixtures[0].label) : titleHint,
      cupStage: fixtures[0]?.cupStage || stageHint,
      gameDate,
      realDate,
      realTime,
      postponed,
      expectedMatchesCount: fixtures.length || expectedMatchesCount,
      fixturesCount: fixtures.length,
      doneCount,
      status,
      isPendingDraw: fixtures.length === 0,
      drawNote,
      fixtureIds: fixtures.map((f: any) => f.id),
    };
  };

  const rounds: any[] = [];
  if (formatType === "swiss") {
    const perRound = Math.max(1, Math.floor(teamCount / 2));
    for (let r = 1; r <= cfg.swissRounds; r++) {
      const defDate = ctx.addDays(trn.startDate, (r - 1) * interval);
      rounds.push(
        getRoundMeta(
          r,
          defDate,
          "swiss",
          `Швейцарский этап · ${r}-й тур`,
          perRound,
          r === 1
            ? "Сформируйте расписание, чтобы определить пары 1-го тура"
            : `Пары ${r}-го тура сформируются автоматически после завершения ${r - 1}-го тура по текущей таблице (без повторов)`
        )
      );
    }
    if (cfg.swissPlayoffTop > 0 && teamCount >= 4) {
      const topN = Math.min(cfg.swissPlayoffTop, teamCount >= 8 ? 8 : 4);
      let nextR = cfg.swissRounds + 1;
      const stages = topN === 8 ? ["qf", "sf", "final"] : ["sf", "final"];
      const stageLabels: Record<string, string> = { qf: "1/4 финала", sf: "1/2 финала", final: "Финал" };
      const stageMatches: Record<string, number> = { qf: 4, sf: 2, final: cfg.thirdPlaceMatch ? 2 : 1 };
      for (const st of stages) {
        const legs = st === "final" && cfg.finalSingleLeg ? 1 : cfg.playoffLegs;
        for (let leg = 1; leg <= legs; leg++) {
          const defDate = ctx.addDays(trn.startDate, (nextR - 1) * interval);
          const lbl = legs === 2 ? `${stageLabels[st]} · ${leg}-й матч` : stageLabels[st];
          rounds.push(
            getRoundMeta(
              nextR,
              defDate,
              st,
              lbl,
              stageMatches[st],
              `Этап плей-офф для Топ-${topN} команд по итогам швейцарского этапа`
            )
          );
          nextR++;
        }
      }
    }
    return rounds;
  }

  // Other formats: include all generated rounds sorted numerically + upcoming dynamic playoff/final stages
  const maxSpawned = allFx.reduce((m: number, f: any) => Math.max(m, Number(f.round || 0)), 0);
  const estTotal = estimateTournamentTotalRounds(formatType, cfg, teamCount);
  const totalToShow = Math.max(maxSpawned, trn.status === "scheduled" || trn.status === "inviting" ? estTotal : maxSpawned);

  for (let r = 1; r <= totalToShow; r++) {
    const defDate = ctx.addDays(trn.startDate, (r - 1) * interval);
    let titleHint = `${r}-й тур`;
    let stageHint = "league";
    let drawNote = "";
    let expCount = Math.max(1, Math.floor(teamCount / 2));

    if (formatType === "league_final" && r > (teamCount % 2 === 0 ? teamCount - 1 : teamCount)) {
      titleHint = cfg.thirdPlaceMatch ? "Финал и матч за 3-е место" : "Финал";
      stageHint = "final";
      expCount = cfg.thirdPlaceMatch && teamCount >= 4 ? 2 : 1;
      drawNote = "Финалисты определятся автоматически по итогам гладкого этапа";
    } else if (formatType === "knockout") {
      stageHint = "playoff";
      titleHint = r === totalToShow ? (cfg.thirdPlaceMatch ? "Финал и матч за 3-е место" : "Финал") : `Раунд плей-офф ${r}`;
      drawNote = "Участники следующего раунда определятся после завершения предыдущей стадии";
    } else if (formatType === "groups_playoff") {
      const gc = Math.max(1, Math.min(cfg.groupCount, Math.floor(teamCount / 2)));
      const perG = Math.ceil(teamCount / gc);
      const gRounds = (perG % 2 === 0 ? perG - 1 : perG) * cfg.groupLegs;
      if (r <= gRounds) {
        stageHint = "group";
        titleHint = `Групповой этап · ${r}-й тур`;
      } else {
        stageHint = r === totalToShow ? "final" : "playoff";
        titleHint = r === totalToShow ? (cfg.thirdPlaceMatch ? "Финал и матч за 3-е место" : "Финал") : `Плей-офф · раунд ${r - gRounds}`;
        drawNote = "Сетка плей-офф сформируется автоматически после завершения группового этапа";
      }
    }

    rounds.push(getRoundMeta(r, defDate, stageHint, titleHint, expCount, drawNote));
  }

  return rounds;
}

function packMissingRoundRobinMatches(
  ctx: CampsTournamentsContext,
  trn: any,
  pairings: [string, string][],
  opts: {
    startRound: number;
    startDate: string;
    interval: number;
    cupStage: string;
    stageKind: "group" | "league";
    groupId?: string;
    groupName?: string;
  }
): number {
  const db = ctx.getDb();
  if (!pairings.length) return 0;

  const remaining = ctx.shuffle([...pairings], Math.random);
  const roundsBuilt: [string, string][][] = [];

  while (remaining.length) {
    const usedInRound = new Set<string>();
    const roundPairs: [string, string][] = [];
    for (let i = 0; i < remaining.length; ) {
      const [h, a] = remaining[i];
      if (!usedInRound.has(h) && !usedInRound.has(a)) {
        roundPairs.push([h, a]);
        usedInRound.add(h);
        usedInRound.add(a);
        remaining.splice(i, 1);
      } else {
        i++;
      }
    }
    if (!roundPairs.length && remaining.length) {
      roundPairs.push(remaining.shift()!);
    }
    roundsBuilt.push(roundPairs);
  }

  let created = 0;
  roundsBuilt.forEach((pairs, idx) => {
    const roundNum = opts.startRound + idx;
    const matchDate = ctx.addDays(opts.startDate, idx * opts.interval);
    pairs.forEach(([home, away], slot) => {
      const label = opts.groupName ? `${opts.groupName} · ${roundNum}-й тур` : `${roundNum}-й тур`;
      const fxObj = createTournamentFixture(ctx, trn, {
        round: roundNum,
        date: matchDate,
        slot,
        home,
        away,
        label,
        cupStage: opts.cupStage,
        stageKind: opts.stageKind,
        groupId: opts.groupId,
      });
      db.fixtures.push(fxObj);
      created++;
    });
  });
  return created;
}

export function adaptTournamentScheduleAfterMembershipChange(ctx: CampsTournamentsContext, trn: any): {
  adapted: boolean;
  mode: string;
  matchesCreated: number;
} {
  const db = ctx.getDb();
  ensureCampsDb(db);
  if (!trn || trn.status !== "scheduled") {
    return { adapted: false, mode: "not_scheduled", matchesCreated: 0 };
  }

  const acceptedIds = Object.values(trn.invitations || {})
    .filter((x: any) => x && x.status === "accepted" && ctx.team(x.teamId))
    .map((x: any) => x.teamId);
  trn.teamIds = acceptedIds;
  const acceptedSet = new Set<string>(acceptedIds);

  const { formatType, formatConfig: cfg } = normalizeTournamentFormatConfig(
    trn.formatType,
    trn.formatConfig,
    acceptedIds.length || 2
  );
  const fmtMeta = TOURNAMENT_FORMATS.find((f) => f.id === formatType)!;

  const allFx = (db.fixtures || []).filter((f: any) => f && f.comp === trn.compId && f.season === ctx.S());
  const nonScheduledFx = allFx.filter((f: any) => f.status !== "scheduled");

  if (acceptedIds.length < fmtMeta.minTeams) {
    db.fixtures = (db.fixtures || []).filter((f: any) => !(f.comp === trn.compId && f.season === ctx.S() && f.status === "scheduled"));
    if (!nonScheduledFx.length) trn.status = "inviting";
    ctx.invalidateAgg?.();
    ctx.save();
    return { adapted: true, mode: "below_min_teams", matchesCreated: 0 };
  }

  // Case 1: Nothing has started or finished yet -> cleanest possible full schedule rebuild (preserving roundRealDates!)
  if (nonScheduledFx.length === 0) {
    const matchesCreated = generateTournamentSchedule(ctx, trn);
    trn.scheduleAdaptedAt = new Date().toISOString();
    ctx.invalidateAgg?.();
    ctx.save();
    return { adapted: true, mode: "full_rebuild", matchesCreated };
  }

  // Case 2: Tournament already has done / live / generating matches -> keep them and adapt remaining scheduled matches
  const interval = Math.max(1, Number(trn.matchIntervalDays || 3));
  const maxDate = (list: any[]) =>
    list.map((f) => String(f.date || "")).filter(Boolean).sort().pop() || trn.startDate;
  const maxRound = (list: any[]) =>
    list.reduce((m, f) => Math.max(m, Number(f.round || 0)), 0);

  let created = 0;

  if (formatType === "round_robin_1" || formatType === "round_robin_2" || formatType === "league_final") {
    const legs: 1 | 2 = formatType === "round_robin_2" ? 2 : 1;
    // Remove unstarted scheduled league/final fixtures and rebuild missing pairings cleanly
    db.fixtures = (db.fixtures || []).filter(
      (f: any) => !(f.comp === trn.compId && f.season === ctx.S() && f.status === "scheduled")
    );
    const keptLeagueFx = nonScheduledFx.filter((f: any) => !f.cupStage || f.cupStage === "league");
    const doneCountByOrdered = new Map<string, number>();
    const doneCountByUnordered = new Map<string, number>();
    for (const f of keptLeagueFx) {
      if (!acceptedSet.has(f.home) || !acceptedSet.has(f.away)) continue;
      const ok = `${f.home}|${f.away}`;
      const uk = [f.home, f.away].sort().join("|");
      doneCountByOrdered.set(ok, (doneCountByOrdered.get(ok) || 0) + 1);
      doneCountByUnordered.set(uk, (doneCountByUnordered.get(uk) || 0) + 1);
    }

    const needed: [string, string][] = [];
    for (let i = 0; i < acceptedIds.length; i++) {
      for (let j = i + 1; j < acceptedIds.length; j++) {
        const a = acceptedIds[i];
        const b = acceptedIds[j];
        if (legs === 1) {
          const uk = [a, b].sort().join("|");
          if ((doneCountByUnordered.get(uk) || 0) < 1) {
            needed.push(Math.random() < 0.5 ? [a, b] : [b, a]);
          }
        } else {
          if ((doneCountByOrdered.get(`${a}|${b}`) || 0) < 1) needed.push([a, b]);
          if ((doneCountByOrdered.get(`${b}|${a}`) || 0) < 1) needed.push([b, a]);
        }
      }
    }

    const startRound = maxRound(keptLeagueFx) + 1;
    const startDate = keptLeagueFx.length ? ctx.addDays(maxDate(keptLeagueFx), interval) : trn.startDate;
    created = packMissingRoundRobinMatches(ctx, trn, needed, {
      startRound,
      startDate,
      interval,
      cupStage: "league",
      stageKind: "league",
    });
  } else if (formatType === "groups_playoff") {
    const poStarted = nonScheduledFx.some((f: any) => ["r32", "r16", "qf", "sf", "final", "third_place"].includes(String(f.cupStage || "")));
    if (poStarted) {
      db.fixtures = (db.fixtures || []).filter(
        (f: any) => !(f.comp === trn.compId && f.season === ctx.S() && f.status === "scheduled" && (!acceptedSet.has(f.home) || !acceptedSet.has(f.away)))
      );
    } else {
      if (!Array.isArray(trn.groups) || !trn.groups.length) {
        const gc = Math.max(1, Math.min(cfg.groupCount, Math.floor(acceptedIds.length / 2)));
        const groupLetters = ["A", "B", "C", "D"];
        trn.groups = Array.from({ length: gc }, (_, idx) => ({
          id: groupLetters[idx] || String(idx + 1),
          name: `Группа ${groupLetters[idx] || idx + 1}`,
          teamIds: [],
        }));
      }
      // Clean removed teams from groups and assign new teams to smallest group
      const inAnyGroup = new Set<string>();
      for (const g of trn.groups) {
        g.teamIds = (g.teamIds || []).filter((id: string) => acceptedSet.has(id));
        g.teamIds.forEach((id: string) => inAnyGroup.add(id));
      }
      for (const tid of acceptedIds) {
        if (!inAnyGroup.has(tid)) {
          const targetGroup = trn.groups.slice().sort((a: any, b: any) => (a.teamIds?.length || 0) - (b.teamIds?.length || 0))[0];
          if (targetGroup) {
            targetGroup.teamIds.push(tid);
            inAnyGroup.add(tid);
          }
        }
      }

      db.fixtures = (db.fixtures || []).filter(
        (f: any) => !(f.comp === trn.compId && f.season === ctx.S() && f.status === "scheduled" && f.cupStage === "group")
      );

      for (const g of trn.groups) {
        const keptGroupFx = nonScheduledFx.filter((f: any) => f.cupStage === "group" && f.groupId === g.id);
        const doneByOrdered = new Map<string, number>();
        const doneByUnordered = new Map<string, number>();
        for (const f of keptGroupFx) {
          if (!acceptedSet.has(f.home) || !acceptedSet.has(f.away)) continue;
          doneByOrdered.set(`${f.home}|${f.away}`, (doneByOrdered.get(`${f.home}|${f.away}`) || 0) + 1);
          const uk = [f.home, f.away].sort().join("|");
          doneByUnordered.set(uk, (doneByUnordered.get(uk) || 0) + 1);
        }
        const needed: [string, string][] = [];
        const gIds: string[] = g.teamIds || [];
        for (let i = 0; i < gIds.length; i++) {
          for (let j = i + 1; j < gIds.length; j++) {
            const a = gIds[i];
            const b = gIds[j];
            if (cfg.groupLegs === 1) {
              if ((doneByUnordered.get([a, b].sort().join("|")) || 0) < 1) {
                needed.push(Math.random() < 0.5 ? [a, b] : [b, a]);
              }
            } else {
              if ((doneByOrdered.get(`${a}|${b}`) || 0) < 1) needed.push([a, b]);
              if ((doneByOrdered.get(`${b}|${a}`) || 0) < 1) needed.push([b, a]);
            }
          }
        }
        const startRound = maxRound(keptGroupFx) + 1;
        const startDate = keptGroupFx.length ? ctx.addDays(maxDate(keptGroupFx), interval) : trn.startDate;
        created += packMissingRoundRobinMatches(ctx, trn, needed, {
          startRound,
          startDate,
          interval,
          cupStage: "group",
          stageKind: "group",
          groupId: g.id,
          groupName: g.name,
        });
      }
    }
  } else if (formatType === "swiss") {
    // Remove scheduled fixtures involving removed teams
    db.fixtures = (db.fixtures || []).filter(
      (f: any) => !(f.comp === trn.compId && f.season === ctx.S() && f.status === "scheduled" && (!acceptedSet.has(f.home) || !acceptedSet.has(f.away)))
    );
    const swissFx = (db.fixtures || []).filter((f: any) => f && f.comp === trn.compId && f.season === ctx.S() && f.cupStage === "swiss");
    const poFx = (db.fixtures || []).filter((f: any) => f && f.comp === trn.compId && f.season === ctx.S() && ["r32", "r16", "qf", "sf", "final", "third_place"].includes(String(f.cupStage || "")));
    if (!poFx.length && swissFx.length) {
      const curRound = maxRound(swissFx);
      const curRoundFx = swissFx.filter((f: any) => Number(f.round) === curRound);
      const anyCurStarted = curRoundFx.some((f: any) => f.status !== "scheduled");

      if (!anyCurStarted) {
        // Undo any bye from curRound before re-pairing curRound
        const hadMatchInCur = new Set<string>();
        curRoundFx.forEach((f: any) => {
          hadMatchInCur.add(f.home);
          hadMatchInCur.add(f.away);
        });
        if (trn.swissByes) {
          for (const [tid, cnt] of Object.entries(trn.swissByes)) {
            if (Number(cnt) > 0 && !hadMatchInCur.has(tid)) {
              trn.swissByes[tid] = Math.max(0, Number(cnt) - 1);
            }
          }
        }
        const roundDate = curRoundFx[0]?.date || ctx.addDays(trn.startDate, (curRound - 1) * interval);
        db.fixtures = (db.fixtures || []).filter(
          (f: any) => !(f.comp === trn.compId && f.season === ctx.S() && f.cupStage === "swiss" && Number(f.round) === curRound && f.status === "scheduled")
        );
        created += generateSwissNextRound(ctx, trn, curRound, roundDate);
      } else {
        // Current round already partly started: pair any idle newly accepted team against a bye team (or another idle team)
        const activeInCur = new Set<string>();
        curRoundFx.forEach((f: any) => {
          activeInCur.add(f.home);
          activeInCur.add(f.away);
        });
        const idleAccepted = acceptedIds.filter((id) => !activeInCur.has(id));
        if (idleAccepted.length >= 2) {
          const roundDate = curRoundFx[0]?.date || ctx.addDays(trn.startDate, (curRound - 1) * interval);
          for (let i = 0; i + 1 < idleAccepted.length; i += 2) {
            const h = idleAccepted[i];
            const a = idleAccepted[i + 1];
            if (trn.swissByes?.[h] > 0) trn.swissByes[h]--;
            if (trn.swissByes?.[a] > 0) trn.swissByes[a]--;
            const fxObj = createTournamentFixture(ctx, trn, {
              round: curRound,
              date: roundDate,
              slot: curRoundFx.length + i,
              home: h,
              away: a,
              label: `Швейцарский этап · ${curRound}-й тур`,
              cupStage: "swiss",
              stageKind: "swiss",
            });
            db.fixtures.push(fxObj);
            created++;
          }
        }
      }
    }
  } else if (formatType === "knockout") {
    db.fixtures = (db.fixtures || []).filter(
      (f: any) => !(f.comp === trn.compId && f.season === ctx.S() && f.status === "scheduled" && (!acceptedSet.has(f.home) || !acceptedSet.has(f.away)))
    );
    const curFx = (db.fixtures || []).filter((f: any) => f && f.comp === trn.compId && f.season === ctx.S());
    const minRound = curFx.reduce((m: number, f: any) => Math.min(m, Number(f.round || 1)), 99);
    const r1Fx = curFx.filter((f: any) => Number(f.round) === (minRound === 99 ? 1 : minRound));
    const inCurBracket = new Set<string>([...(trn.knockoutByes || [])]);
    curFx.forEach((f: any) => {
      inCurBracket.add(f.home);
      inCurBracket.add(f.away);
    });
    trn.knockoutByes = (trn.knockoutByes || []).filter((id: string) => acceptedSet.has(id));
    const unassigned = acceptedIds.filter((id) => !inCurBracket.has(id));
    for (const tid of unassigned) {
      if (trn.knockoutByes.length > 0) {
        const opp = trn.knockoutByes.shift()!;
        const stageCode = r1Fx[0]?.cupStage || "qf";
        const stageLbl = r1Fx[0]?.label?.split(" · ")[0] || "Плей-офф";
        created += spawnKnockoutRoundMatches(ctx, trn, {
          pairs: [[opp, tid]],
          roundNum: minRound === 99 ? 1 : minRound,
          startDate: r1Fx[0]?.date || trn.startDate,
          cupStage: stageCode,
          stageLabel: stageLbl,
          totalLegs: cfg.playoffLegs,
          intervalDays: interval,
        });
      } else {
        trn.knockoutByes.push(tid);
      }
    }
  }

  trn.scheduleAdaptedAt = new Date().toISOString();
  ctx.invalidateAgg?.();
  ctx.save();
  advanceSeasonalTournament(ctx, trn.compId);
  return { adapted: true, mode: "incremental_adapt", matchesCreated: created };
}

export function generateTournamentSchedule(
  ctx: CampsTournamentsContext,
  trn: any,
  opts?: { resetDone?: boolean; resetRoundDates?: boolean }
) {
  const db = ctx.getDb();
  const acceptedIds = Object.values(trn.invitations || {})
    .filter((x: any) => x && x.status === "accepted" && ctx.team(x.teamId))
    .map((x: any) => x.teamId);
  trn.teamIds = acceptedIds;

  const { formatType, formatTitle, formatConfig: cfg } = normalizeTournamentFormatConfig(
    trn.formatType,
    trn.formatConfig,
    acceptedIds.length
  );
  trn.formatType = formatType;
  trn.formatTitle = formatTitle;
  trn.formatConfig = cfg;

  const formatMeta = TOURNAMENT_FORMATS.find((f) => f.id === formatType)!;
  if (acceptedIds.length < formatMeta.minTeams) {
    throw new Error(`Для формата «${formatMeta.title}» нужно минимум ${formatMeta.minTeams} подтвердившие участие команды`);
  }

  const resetDone = !!opts?.resetDone;
  const toRemove: any[] = [];
  db.fixtures = (db.fixtures || []).filter((f: any) => {
    const matchComp = f && f.comp === trn.compId;
    const shouldDrop = matchComp && (resetDone || f.status === "scheduled");
    if (shouldDrop) {
      toRemove.push(f);
      return false;
    }
    return true;
  });
  for (const rf of toRemove) {
    if (rf?.id) ctx.deleteMatch?.(rf.id);
  }
  if (opts?.resetRoundDates) {
    trn.roundRealDates = {};
  }
  trn.championId = null;
  trn.runnerUpId = null;
  trn.thirdPlaceId = null;
  trn.prizesPaid = false;
  trn.groups = [];
  trn.knockoutByes = [];
  trn.swissByes = {};
  trn.scheduleAdaptedAt = null;

  const interval = Math.max(1, Number(trn.matchIntervalDays || 3));
  let createdCount = 0;

  if (formatType === "round_robin_1" || formatType === "round_robin_2" || formatType === "league_final") {
    const legs: 1 | 2 = formatType === "round_robin_2" ? 2 : 1;
    const rounds = buildRoundRobinPairs(acceptedIds, legs, ctx.shuffle);
    rounds.forEach((pairs, rIdx) => {
      const matchDate = ctx.addDays(trn.startDate, rIdx * interval);
      pairs.forEach(([home, away], slot) => {
        const fxObj = createTournamentFixture(ctx, trn, {
          round: rIdx + 1,
          date: matchDate,
          slot,
          home,
          away,
          label: `${rIdx + 1}-й тур`,
          cupStage: "league",
          stageKind: "league",
        });
        db.fixtures.push(fxObj);
        createdCount++;
      });
    });
  } else if (formatType === "groups_playoff") {
    const gc = Math.max(1, Math.min(cfg.groupCount, Math.floor(acceptedIds.length / 2)));
    const shuffled = ctx.shuffle([...acceptedIds], Math.random);
    const groupLetters = ["A", "B", "C", "D"];
    const groups: { id: string; name: string; teamIds: string[] }[] = Array.from({ length: gc }, (_, idx) => ({
      id: groupLetters[idx] || String(idx + 1),
      name: `Группа ${groupLetters[idx] || idx + 1}`,
      teamIds: [],
    }));
    shuffled.forEach((tid, idx) => {
      groups[idx % gc].teamIds.push(tid);
    });
    trn.groups = groups;

    groups.forEach((g) => {
      const gRounds = buildRoundRobinPairs(g.teamIds, cfg.groupLegs, ctx.shuffle);
      gRounds.forEach((pairs, rIdx) => {
        const matchDate = ctx.addDays(trn.startDate, rIdx * interval);
        pairs.forEach(([home, away], slot) => {
          const fxObj = createTournamentFixture(ctx, trn, {
            round: rIdx + 1,
            date: matchDate,
            slot,
            home,
            away,
            label: `${g.name} · ${rIdx + 1}-й тур`,
            cupStage: "group",
            stageKind: "group",
            groupId: g.id,
          });
          db.fixtures.push(fxObj);
          createdCount++;
        });
      });
    });
  } else if (formatType === "knockout") {
    const shuffled = ctx.shuffle([...acceptedIds], Math.random);
    let bracketSize = 2;
    while (bracketSize < shuffled.length) bracketSize *= 2;
    const byeCount = bracketSize - shuffled.length;
    const byes = shuffled.slice(0, byeCount);
    const active = shuffled.slice(byeCount);
    trn.knockoutByes = byes;

    const pairs: [string, string][] = [];
    for (let i = 0; i + 1 < active.length; i += 2) {
      pairs.push([active[i], active[i + 1]]);
    }
    const meta = knockoutStageMeta(bracketSize / 2);
    createdCount += spawnKnockoutRoundMatches(ctx, trn, {
      pairs,
      roundNum: 1,
      startDate: trn.startDate,
      cupStage: meta.cupStage,
      stageLabel: meta.label,
      totalLegs: cfg.playoffLegs,
      intervalDays: interval,
    });
  } else if (formatType === "swiss") {
    createdCount += generateSwissNextRound(ctx, trn, 1, trn.startDate);
  }

  trn.status = "scheduled";
  return createdCount;
}

function pushClubNotification(db: any, uid: () => string, teamId: string, payload: {
  type: string;
  subtype: string;
  title: string;
  message: string;
  amount?: number;
  formattedAmount?: string;
  meta?: any;
}) {
  if (!Array.isArray(db.clubNotifications)) db.clubNotifications = [];
  db.clubNotifications.unshift({
    id: uid(),
    teamId,
    type: payload.type,
    subtype: payload.subtype,
    title: payload.title,
    message: payload.message,
    amount: payload.amount ?? 0,
    formattedAmount: payload.formattedAmount || "",
    meta: payload.meta || null,
    createdAt: Date.now(),
    date: new Date().toISOString(),
    read: false,
  });
  if (db.clubNotifications.length > 500) db.clubNotifications.length = 500;
}

export function getClubCampsSummary(ctx: CampsTournamentsContext, tid: string) {
  const db = ctx.getDb();
  ensureCampsDb(db);
  const gDate = ctx.getCurrentGameDate();
  updateCampStatuses(db, gDate);
  const camps = (db.trainingCamps as TrainingCampRecord[])
    .filter((c) => c && c.teamId === tid && c.status !== "cancelled")
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const pendingInvites = (db.tournaments || []).filter((trn: any) => {
    const inv = trn?.invitations?.[tid];
    return inv && inv.status === "pending";
  });
  const activeCamp = camps.find((c) => c.status === "active") || null;
  const plannedCount = camps.filter((c) => c.status === "planned").length;
  return {
    campsCount: camps.length,
    plannedCount,
    activeCampCity: activeCamp?.city || null,
    pendingInvitesCount: pendingInvites.length,
  };
}

let _inviteSweepTimer: ReturnType<typeof setInterval> | null = null;

export function startCampsInviteSweep(ctx: CampsTournamentsContext) {
  if (_inviteSweepTimer) return;
  _inviteSweepTimer = setInterval(() => {
    try {
      processExpiredTournamentInvites(ctx);
    } catch {
      // non-fatal background sweep
    }
  }, 15000);
  _inviteSweepTimer.unref?.();
}

export function stopCampsInviteSweep() {
  if (_inviteSweepTimer) {
    clearInterval(_inviteSweepTimer);
    _inviteSweepTimer = null;
  }
}

export function registerCampsAndTournamentsRoutes(app: Express, ctx: CampsTournamentsContext) {

  // Club: full camps & tournament invitations hub
  app.get("/api/club/camps", ctx.needClub, (req: any, res: Response) => {
    processExpiredTournamentInvites(ctx);
    const db = ctx.getDb();
    ensureCampsDb(db);
    const tid = req.tid;
    const t = ctx.team(tid);
    if (!t) return ctx.fail(res, "Клуб не найден", 404);
    const gDate = ctx.getCurrentGameDate();
    updateCampStatuses(db, gDate);

    const roster = ctx.rosterOf(tid);
    const squadIds = new Set(ctx.squadOf(tid).map((p: any) => p.id));
    const camps = (db.trainingCamps as TrainingCampRecord[])
      .filter((c) => c && c.teamId === tid)
      .sort((a, b) => {
        if (a.status === "cancelled" && b.status !== "cancelled") return 1;
        if (a.status !== "cancelled" && b.status === "cancelled") return -1;
        return b.startDate.localeCompare(a.startDate);
      });

    const teamTournaments = (db.tournaments || [])
      .filter((trn: any) => trn?.invitations?.[tid] || (trn?.teamIds || []).includes(tid))
      .map((trn: any) => {
        const inv: TournamentInvitationRecord = trn.invitations?.[tid] || {
          teamId: tid,
          status: "accepted",
          invitedAt: trn.createdAt,
          respondedAt: trn.createdAt,
          travelPlan: null,
        };
        const previewQuote = quoteTournamentTravel(ctx, trn, tid, {});
        const confirmedTeams = Object.values(trn.invitations || {})
          .filter((x: any) => x?.status === "accepted")
          .map((x: any) => ({ id: x.teamId, name: ctx.tn(x.teamId), logo: ctx.teamLogo(x.teamId) }));
        const pendingTeamsCount = Object.values(trn.invitations || {}).filter((x: any) => x?.status === "pending").length;
        const declinedTeamsCount = Object.values(trn.invitations || {}).filter((x: any) => x?.status === "declined").length;
        const normFmt = normalizeTournamentFormatConfig(trn.formatType, trn.formatConfig, (trn.teamIds || []).length || 2);
        return {
          id: trn.id,
          compId: trn.compId,
          name: trn.name,
          pauseType: trn.pauseType,
          formatType: normFmt.formatType,
          formatTitle: normFmt.formatTitle,
          formatConfig: normFmt.formatConfig,
          country: trn.country,
          city: trn.city,
          stadium: trn.stadium || `${trn.city} Арена`,
          startDate: trn.startDate,
          endDate: trn.endDate || trn.startDate,
          prizePool: Number(trn.prizePool || 0),
          description: trn.description || "",
          status: trn.status || "inviting",
          invitesCloseAtMsk: trn.invitesCloseAtMsk || null,
          invitesCloseAtMs: trn.invitesCloseAtMs || null,
          invitesClosedProcessed: !!trn.invitesClosedProcessed,
          invitation: inv,
          previewTravel: {
            originCity: previewQuote.originCity,
            originCountry: previewQuote.originCountry,
            distKm: previewQuote.distKm,
            nights: previewQuote.nights,
            minCost: Math.min(...previewQuote.transportOptions.filter((o) => o.available).map((o) => o.totalCost)) + (previewQuote.overlappingCamp ? 0 : previewQuote.hotelOptions[0].perPersonNight * previewQuote.nights * previewQuote.totalPeople),
            defaultCost: previewQuote.totalCost,
            overlappingCamp: previewQuote.overlappingCamp,
            departingCamp: previewQuote.departingCamp,
          },
          confirmedTeams,
          pendingTeamsCount,
          declinedTeamsCount,
          rosterAvail: Object.fromEntries(
            roster.map((p: any) => [
              p.id,
              {
                available: ctx.isAvail(p, trn.startDate, trn.compId, tid),
                unavailText: ctx.unavailText(p, trn.startDate, trn.compId, tid) || "",
              },
            ])
          ),
        };
      });

    const home = resolveHomeGeo(t);
    res.json({
      team: {
        id: t.id,
        name: t.name,
        city: home.city,
        budget: Number(t.budget || 0),
        formattedBudget:
          Number(t.budget || 0) < 0
            ? "-€" + Math.abs(Math.round(Number(t.budget || 0))).toLocaleString("ru-RU")
            : "€" + Math.round(Number(t.budget || 0)).toLocaleString("ru-RU"),
      },
      gameDate: gDate,
      season: ctx.S(),
      staffCount: Math.max(6, ctx.getStaffForTeam(tid).length + 1),
      destinations: CAMP_DESTINATIONS,
      roster: roster.map((p: any) => ({
        id: p.id,
        name: p.name,
        pos: p.pos || "ЦП",
        age: p.age || null,
        number: p.number || p.num || null,
        inRegistration: squadIds.has(p.id),
        available: ctx.isAvail(p, gDate, null, tid),
        unavailText: ctx.unavailText(p, gDate, null, tid) || "",
      })),
      camps,
      tournaments: teamTournaments,
      internationalBreaks: db.internationalBreaks || [],
      seasonBreak: ctx.getSeasonBreakState ? ctx.getSeasonBreakState() : null,
    });
  });

  // Club: live price quote for a camp anywhere on Earth
  app.post("/api/club/camps/quote", ctx.needClub, (req: any, res: Response) => {
    try {
      const q = quoteTrainingCamp(ctx, req.tid, req.body || {});
      res.json({ ok: 1, quote: q });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка расчёта стоимости сборов", 400);
    }
  });

  // Club: book a winter or summer training camp
  app.post("/api/club/camps/book", ctx.needClub, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureCampsDb(db);
      const tid = req.tid;
      const t = ctx.team(tid);
      if (!t) return ctx.fail(res, "Клуб не найден", 404);

      const q = quoteTrainingCamp(ctx, tid, req.body || {});
      if (q.focus === "custom" && !q.customFocus) {
        return ctx.fail(res, "Напишите своё направление сборов (например: Отработка стандартов и прессинга)", 400);
      }
      const gDate = ctx.getCurrentGameDate();

      // Prevent overlapping non-cancelled camps for the same team (multiple sequential camps are encouraged!)
      const overlap = (db.trainingCamps as TrainingCampRecord[]).find(
        (c) =>
          c &&
          c.teamId === tid &&
          c.status !== "cancelled" &&
          c.startDate <= q.endDate &&
          c.endDate >= q.startDate
      );
      if (overlap) {
        return ctx.fail(
          res,
          `Даты пересекаются с уже забронированным сбором в г. ${overlap.city} (${overlap.startDate} — ${overlap.endDate}). Назначьте следующий сбор до или после этих дат.`,
          400
        );
      }

      if (req.me?.role !== "admin") {
        const limCheck = checkBankSpendingLimit(db, tid, "logistics", q.totalCost);
        if (!limCheck.ok) return ctx.fail(res, limCheck.error, 400);
      }
      const curBudget = Number(t.budget || 0);
      if (curBudget < q.totalCost) {
        return ctx.fail(
          res,
          `Недостаточно средств для оплаты сборов! Стоимость: €${q.totalCost.toLocaleString("ru-RU")}, а на балансе клуба €${Math.round(curBudget).toLocaleString("ru-RU")}. Выберите более доступный отель, транспорт или сократите делегацию.`,
          400
        );
      }

      const nowIso = new Date().toISOString();
      const prevBudget = curBudget;
      t.budget = prevBudget - q.totalCost;
      const seasonLabel = q.campType === "winter" ? "Зимние сборы" : "Летние сборы";
      const title =
        ctx.cleanTxt(req.body?.title || "", 90) || `${seasonLabel}: ${q.city} (${q.country})`;

      const camp: TrainingCampRecord = {
        id: "camp_" + ctx.uid(),
        teamId: tid,
        season: ctx.S(),
        campType: q.campType,
        title,
        country: q.country,
        city: q.city,
        region: q.region,
        isCustomPlace: q.isCustomPlace,
        lat: q.lat,
        lon: q.lon,
        tz: q.tz,
        originCity: q.originCity,
        distKm: q.distKm,
        timezoneShiftH: q.timezoneShiftH,
        startDate: q.startDate,
        endDate: q.endDate,
        nights: q.nights,
        transport: q.transport,
        hotelTier: q.hotelTier,
        hotelName: q.hotelName,
        pitchTier: q.pitchTier,
        cateringTier: q.cateringTier,
        medicalTier: q.medicalTier,
        focus: q.focus,
        customFocus: q.customFocus || undefined,
        focusLabel: q.focusLabel,
        playerIds: q.playerIds,
        excludedPlayers: q.excludedPlayers,
        staffCount: q.staffCount,
        totalPeople: q.totalPeople,
        breakdown: q.breakdown,
        totalCost: q.totalCost,
        paidAmount: q.totalCost,
        status: q.endDate < gDate ? "completed" : q.startDate <= gDate ? "active" : "planned",
        note: ctx.cleanTxt(req.body?.note || "", 200) || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.trainingCamps.push(camp);
      if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
      db.budgetHistory.push({
        id: ctx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: -q.totalCost,
        prevBudget,
        newBudget: t.budget,
        type: "training_camp",
        typeLabel: seasonLabel,
        description: `${seasonLabel} в г. ${q.city} (${q.country}), ${q.nights} ноч. (${q.startDate}—${q.endDate}), отель «${q.hotelName}», направление: «${q.focusLabel}», состав ${q.playerIds.length} игр. + ${q.staffCount} шт.: -€${q.totalCost.toLocaleString("ru-RU")}`,
        date: nowIso,
      });

      pushClubNotification(db, ctx.uid, tid, {
        type: "training_camp",
        subtype: "camp_booked",
        title: `${seasonLabel} забронированы: ${q.city}`,
        message: `Клуб оформил сбор в г. ${q.city} (${q.country}) с ${q.startDate} по ${q.endDate} в отеле «${q.hotelName}». В делегации ${q.playerIds.length} игроков. Списано €${q.totalCost.toLocaleString("ru-RU")}.`,
        amount: -q.totalCost,
        formattedAmount: `-€${q.totalCost.toLocaleString("ru-RU")}`,
      });

      ctx.save();
      res.json({ ok: 1, camp, budget: t.budget });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Не удалось оформить сборы", 400);
    }
  });

  // Club: update selected players for a planned/active camp (adjusting cost delta)
  app.post("/api/club/camps/:id/squad", ctx.needClub, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureCampsDb(db);
      const tid = req.tid;
      const t = ctx.team(tid);
      const camp = (db.trainingCamps as TrainingCampRecord[]).find(
        (c) => c && c.id === req.params.id && c.teamId === tid
      );
      if (!camp) return ctx.fail(res, "Сбор не найден", 404);
      if (camp.status === "cancelled" || camp.status === "completed") {
        return ctx.fail(res, "Нельзя менять состав завершённого или отменённого сбора", 400);
      }

      const q = quoteTrainingCamp(ctx, tid, {
        ...camp,
        playerIds: req.body?.playerIds,
        excludedPlayers: req.body?.excludedPlayers,
      });
      const deltaCost = q.totalCost - Number(camp.paidAmount || camp.totalCost || 0);
      if (deltaCost > 0 && req.me?.role !== "admin") {
        const limCheck = checkBankSpendingLimit(db, tid, "logistics", q.totalCost);
        if (!limCheck.ok) return ctx.fail(res, limCheck.error, 400);
      }
      const curBudget = Number(t.budget || 0);
      if (deltaCost > 0 && curBudget < deltaCost) {
        return ctx.fail(
          res,
          `Для расширения списка игроков требуется доплата €${deltaCost.toLocaleString("ru-RU")}, на балансе €${Math.round(curBudget).toLocaleString("ru-RU")}.`,
          400
        );
      }

      // If removing players, refund 85% of per-person difference (airline/hotel change fee 15%)
      const budgetDelta = deltaCost > 0 ? -deltaCost : Math.round(Math.abs(deltaCost) * 0.85);
      const nowIso = new Date().toISOString();
      if (budgetDelta !== 0) {
        const prevBudget = curBudget;
        t.budget = prevBudget + budgetDelta;
        if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
        db.budgetHistory.push({
          id: ctx.uid(),
          teamId: t.id,
          teamName: t.name,
          amount: budgetDelta,
          prevBudget,
          newBudget: t.budget,
          type: "training_camp",
          typeLabel: budgetDelta < 0 ? "Доплата за состав сборов" : "Возврат за изменение состава сборов",
          description: `Обновление списка игроков на сборе в г. ${camp.city} (${q.playerIds.length} игр.): ${budgetDelta < 0 ? `-€${Math.abs(budgetDelta).toLocaleString("ru-RU")}` : `+€${budgetDelta.toLocaleString("ru-RU")}`}`,
          date: nowIso,
        });
      }

      camp.playerIds = q.playerIds;
      camp.excludedPlayers = q.excludedPlayers;
      camp.totalPeople = q.totalPeople;
      camp.breakdown = q.breakdown;
      camp.totalCost = q.totalCost;
      camp.paidAmount = Math.max(0, Number(camp.paidAmount || 0) - budgetDelta);
      camp.updatedAt = nowIso;

      ctx.save();
      res.json({ ok: 1, camp, budget: t.budget, budgetDelta });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка обновления состава сборов", 400);
    }
  });

  // Club: cancel a planned camp with realistic partial/full refund
  app.post("/api/club/camps/:id/cancel", ctx.needClub, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    const tid = req.tid;
    const t = ctx.team(tid);
    const camp = (db.trainingCamps as TrainingCampRecord[]).find(
      (c) => c && c.id === req.params.id && c.teamId === tid
    );
    if (!camp) return ctx.fail(res, "Сбор не найден", 404);
    if (camp.status === "cancelled") return ctx.fail(res, "Сбор уже отменён", 400);
    if (camp.status === "completed") return ctx.fail(res, "Завершённый сбор нельзя отменить", 400);

    const gDate = ctx.getCurrentGameDate();
    const daysToStart = daysDiff(gDate, camp.startDate);
    const refundPct = daysToStart >= 10 ? 1.0 : daysToStart >= 3 ? 0.75 : daysToStart >= 1 ? 0.5 : 0.25;
    const refund = Math.round(Number(camp.paidAmount || camp.totalCost || 0) * refundPct);
    const nowIso = new Date().toISOString();

    if (refund > 0) {
      const prevBudget = Number(t.budget || 0);
      t.budget = prevBudget + refund;
      if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
      db.budgetHistory.push({
        id: ctx.uid(),
        teamId: t.id,
        teamName: t.name,
        amount: refund,
        prevBudget,
        newBudget: t.budget,
        type: "training_camp",
        typeLabel: "Отмена сборов (возврат)",
        description: `Отмена сборов в г. ${camp.city} (${Math.round(refundPct * 100)}% возврат): +€${refund.toLocaleString("ru-RU")}`,
        date: nowIso,
      });
    }

    camp.status = "cancelled";
    camp.cancelledAt = nowIso;
    camp.refundedAmount = refund;
    camp.updatedAt = nowIso;
    ctx.save();
    res.json({ ok: 1, camp, refund, refundPct: Math.round(refundPct * 100), budget: t.budget });
  });

  // Club: quote travel cost to an invited tournament
  app.post("/api/club/tournaments/:id/quote-travel", ctx.needClub, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureCampsDb(db);
      const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
      if (!trn) return ctx.fail(res, "Турнир не найден", 404);
      const quote = quoteTournamentTravel(ctx, trn, req.tid, req.body || {});
      res.json({ ok: 1, quote });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка расчёта выезда на турнир", 400);
    }
  });

  // Club: accept tournament invitation & pay for travel
  app.post("/api/club/tournaments/:id/accept", ctx.needClub, (req: any, res: Response) => {
    try {
      processExpiredTournamentInvites(ctx);
      const db = ctx.getDb();
      ensureCampsDb(db);
      const tid = req.tid;
      const t = ctx.team(tid);
      const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
      if (!trn) return ctx.fail(res, "Турнир не найден", 404);
      if (trn.status === "finished") return ctx.fail(res, "Турнир уже завершён", 400);

      const inv: TournamentInvitationRecord | undefined = trn.invitations?.[tid];
      if (!inv) {
        return ctx.fail(res, "Ваш клуб не приглашён на этот турнир", 403);
      }
      if (
        inv.status !== "accepted" &&
        trn.invitesCloseAtMs &&
        Date.now() >= Number(trn.invitesCloseAtMs)
      ) {
        return ctx.fail(
          res,
          `Срок приёма заявок по МСК (${trn.invitesCloseAtMsk || ""}) уже истёк — заявка закрыта`,
          400
        );
      }
      const wasAcceptedBefore = inv.status === "accepted";

      const q = quoteTournamentTravel(ctx, trn, tid, req.body || {});
      const prevPaid = Number(inv.travelPlan?.paidAmount || 0);
      const deltaCost = q.totalCost - prevPaid;
      if (deltaCost > 0 && req.me?.role !== "admin") {
        const limCheck = checkBankSpendingLimit(db, tid, "logistics", q.totalCost);
        if (!limCheck.ok) return ctx.fail(res, limCheck.error, 400);
      }
      const curBudget = Number(t.budget || 0);
      if (deltaCost > 0 && curBudget < deltaCost) {
        return ctx.fail(
          res,
          `Недостаточно средств на выезд на турнир! Требуется €${deltaCost.toLocaleString("ru-RU")}, а на балансе клуба €${Math.round(curBudget).toLocaleString("ru-RU")}. Выберите более экономичный перелёт или отель.`,
          400
        );
      }

      const nowIso = new Date().toISOString();
      if (deltaCost !== 0) {
        const prevBudget = curBudget;
        t.budget = prevBudget - deltaCost;
        if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
        db.budgetHistory.push({
          id: ctx.uid(),
          teamId: t.id,
          teamName: t.name,
          amount: -deltaCost,
          prevBudget,
          newBudget: t.budget,
          type: "tournament_travel",
          typeLabel: deltaCost > 0 ? "Выезд на турнир" : "Корректировка выезда на турнир",
          description:
            deltaCost > 0
              ? `Подтверждение участия и оплата выезда на турнир «${trn.name}» в г. ${trn.city} (${trn.country}), ${q.hotelName}: -€${deltaCost.toLocaleString("ru-RU")}`
              : `Корректировка стоимости выезда на турнир «${trn.name}»: +€${Math.abs(deltaCost).toLocaleString("ru-RU")}`,
          date: nowIso,
        });
      }

      inv.status = "accepted";
      inv.respondedAt = nowIso;
      inv.declineReason = undefined;
      inv.autoDeclined = false;
      inv.travelPlan = {
        mode: q.mode,
        hotelTier: q.hotelTier,
        hotelName: q.hotelName,
        squadPlayerIds: q.squadPlayerIds,
        staffCount: q.staffCount,
        linkedCampId: q.linkedCampId,
        departingCampId: q.departingCamp?.id || null,
        originCity: q.originCity,
        originCountry: q.originCountry,
        destCity: q.destCity,
        destCountry: q.destCountry,
        distKm: q.distKm,
        nights: q.nights,
        breakdown: q.breakdown,
        totalCost: q.totalCost,
        paidAmount: q.totalCost,
        bookedAt: inv.travelPlan?.bookedAt || nowIso,
      };
      trn.teamIds = Object.values(trn.invitations)
        .filter((x: any) => x?.status === "accepted")
        .map((x: any) => x.teamId);

      let scheduleAdapted = false;
      let adaptResult: any = null;
      if (!wasAcceptedBefore && trn.status === "scheduled") {
        adaptResult = adaptTournamentScheduleAfterMembershipChange(ctx, trn);
        scheduleAdapted = !!adaptResult?.adapted;
      }

      pushClubNotification(db, ctx.uid, tid, {
        type: "tournament_invite",
        subtype: "tournament_accepted",
        title: `Участие в турнире «${trn.name}» подтверждено`,
        message: `Клуб принял приглашение на турнир в г. ${trn.city} (${trn.startDate}—${trn.endDate}). Оформлен выезд (${q.hotelName}), списано €${deltaCost.toLocaleString("ru-RU")}.${scheduleAdapted ? " Расписание турнира автоматически перестроено с учётом вашего клуба." : ""}`,
        amount: -deltaCost,
        formattedAmount: deltaCost > 0 ? `-€${deltaCost.toLocaleString("ru-RU")}` : "€0",
      });

      ctx.save();
      res.json({ ok: 1, tournament: trn, invitation: inv, budget: t.budget, scheduleAdapted, adaptResult });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка подтверждения участия в турнире", 400);
    }
  });

  // Club: decline tournament invitation
  app.post("/api/club/tournaments/:id/decline", ctx.needClub, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    const tid = req.tid;
    const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
    if (!trn) return ctx.fail(res, "Турнир не найден", 404);
    const inv: TournamentInvitationRecord | undefined = trn.invitations?.[tid];
    if (!inv) return ctx.fail(res, "Приглашение не найдено", 404);
    if (trn.status === "scheduled" && (db.fixtures || []).some((f: any) => f.comp === trn.compId && (f.home === tid || f.away === tid))) {
      return ctx.fail(res, "Расписание турнира уже сформировано с вашим участием — обратитесь к администратору", 400);
    }

    const nowIso = new Date().toISOString();
    inv.status = "declined";
    inv.respondedAt = nowIso;
    inv.declineReason = ctx.cleanTxt(req.body?.reason || "Иной план подготовки", 140);
    trn.teamIds = Object.values(trn.invitations)
      .filter((x: any) => x?.status === "accepted")
      .map((x: any) => x.teamId);

    ctx.save();
    res.json({ ok: 1, invitation: inv });
  });

  // Admin: generate or regenerate schedule for accepted teams
  app.post("/api/admin/tournament/:id/generate", ctx.admin, (req: any, res: Response) => {
    try {
      processExpiredTournamentInvites(ctx);
      const db = ctx.getDb();
      ensureCampsDb(db);
      const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
      if (!trn) return ctx.fail(res, "Турнир не найден", 404);
      if (req.body?.formatType) {
        const norm = normalizeTournamentFormatConfig(req.body.formatType, req.body.formatConfig, (trn.teamIds || []).length || 2);
        trn.formatType = norm.formatType;
        trn.formatTitle = norm.formatTitle;
        trn.formatConfig = norm.formatConfig;
      }
      const count = generateTournamentSchedule(ctx, trn, {
        resetDone: req.body?.resetDone !== false,
        resetRoundDates: !!req.body?.resetRoundDates,
      });
      ctx.invalidateAgg?.();
      ctx.save();
      res.json({ ok: 1, tournament: trn, matchesCreated: count });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка генерации расписания турнира", 400);
    }
  });

  // Admin: manually advance next playoff/swiss stage if needed
  app.post("/api/admin/tournament/:id/advance", ctx.admin, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureCampsDb(db);
      const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
      if (!trn) return ctx.fail(res, "Турнир не найден", 404);
      advanceSeasonalTournament(ctx, trn.compId);
      ctx.invalidateAgg?.();
      ctx.save();
      res.json({ ok: 1, tournament: trn });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка перехода к следующему этапу", 400);
    }
  });

  // Admin: quickly shift tournament round (or all rounds) real MSK date / time
  app.post("/api/admin/tournament/:id/round-schedule", ctx.admin, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureCampsDb(db);
      const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
      if (!trn) return ctx.fail(res, "Турнир не найден", 404);

      const roundRaw = req.body?.round;
      const realDate = req.body?.realDate ? String(req.body.realDate).trim() : "";
      const shiftDays = req.body?.shiftDays !== undefined && req.body?.shiftDays !== null && req.body?.shiftDays !== "" ? Number(req.body.shiftDays) : null;
      const realTimeRaw = req.body?.realTime ? String(req.body.realTime).trim() : "";
      const hasPostponedFlag = req.body?.postponed !== undefined;
      const postponedFlag = !!req.body?.postponed;

      if (realDate && !/^\d{4}-\d{2}-\d{2}$/.test(realDate)) {
        return ctx.fail(res, "Укажите корректную реальную дату (ГГГГ-ММ-ДД)", 400);
      }
      let normalizedTime = "";
      if (realTimeRaw) {
        if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(realTimeRaw)) {
          return ctx.fail(res, "Укажите время МСК в формате ЧЧ:ММ", 400);
        }
        const [hh, mm] = realTimeRaw.split(":");
        normalizedTime = `${hh.padStart(2, "0")}:${mm}`;
      }
      if (!realDate && shiftDays === null && !normalizedTime && !hasPostponedFlag) {
        return ctx.fail(res, "Укажите новую дату, сдвиг в днях или время тура", 400);
      }

      trn.roundRealDates ||= {};
      const plan = buildTournamentSchedulePlan(ctx, trn);
      const allRoundNums = plan.map((r: any) => Number(r.round));
      const targetRounds: number[] =
        roundRaw === "all"
          ? allRoundNums
          : [Number(roundRaw)].filter((n) => Number.isFinite(n) && n >= 1);

      if (!targetRounds.length) {
        return ctx.fail(res, "Не указан тур турнира для переноса", 400);
      }

      const changedIds: string[] = [];
      let updatedFixtures = 0;

      for (const rNum of targetRounds) {
        const planRow = plan.find((x: any) => Number(x.round) === rNum);
        const curOv = trn.roundRealDates[String(rNum)] || {};
        const currentRealDate = curOv.realDate || planRow?.realDate || trn.startDate;
        const nextRealDate =
          shiftDays !== null && Number.isFinite(shiftDays)
            ? ctx.addDays(currentRealDate, Math.round(shiftDays))
            : realDate || currentRealDate;

        const nextOv: any = {
          ...curOv,
          realDate: nextRealDate,
        };
        if (normalizedTime) nextOv.realTime = normalizedTime;
        if (hasPostponedFlag) nextOv.postponed = postponedFlag;
        trn.roundRealDates[String(rNum)] = nextOv;

        const roundFx = (db.fixtures || []).filter(
          (f: any) => f && f.comp === trn.compId && f.season === ctx.S() && Number(f.round) === rNum && f.status !== "done"
        );
        for (const f of roundFx) {
          const prevDate = f.realDate || f.date;
          if (!f.realTime && f.time) f.realTime = f.time;
          f.realDate = nextRealDate;
          if (normalizedTime) f.realTime = normalizedTime;
          f.manualSchedule = true;
          if (hasPostponedFlag) {
            f.postponed = postponedFlag;
            if (f.postponed) {
              f.postponedAt = Date.now();
              if (!f.origRealDate) f.origRealDate = prevDate;
            } else {
              delete f.postponedAt;
            }
          }
          f.noAuto = false;
          f.err = "";
          f.autoRetries = 0;
          f.autoRetryAt = 0;
          changedIds.push(f.id);
          updatedFixtures++;
        }
      }

      ctx.invalidateAgg?.();
      ctx.save();
      if (changedIds.length) ctx.onFixturesScheduleChanged?.(changedIds);
      res.json({
        ok: 1,
        updatedRounds: targetRounds,
        updatedFixtures,
        roundRealDates: trn.roundRealDates,
        scheduleRounds: buildTournamentSchedulePlan(ctx, trn),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка переноса тура турнира", 400);
    }
  });

  // Admin: set/clear MSK auto-close deadline for pending invites, or force-close pending now
  app.post("/api/admin/tournament/:id/invite-deadline", ctx.admin, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
    if (!trn) return ctx.fail(res, "Турнир не найден", 404);

    if (req.body?.closeNow) {
      const nowIso = new Date().toISOString();
      let closedCount = 0;
      for (const inv of Object.values(trn.invitations || {}) as any[]) {
        if (inv && inv.status === "pending") {
          inv.status = "declined";
          inv.respondedAt = nowIso;
          inv.autoDeclined = true;
          inv.declineReason = "Заявки закрыты администратором";
          closedCount++;
          pushClubNotification(db, ctx.uid, inv.teamId, {
            type: "tournament_invite",
            subtype: "invite_expired",
            title: `Приём заявок на «${trn.name}» закрыт`,
            message: `Администратор закрыл приём заявок на турнир «${trn.name}» — ожидающее приглашение отклонено.`,
          });
        }
      }
      trn.invitesClosedProcessed = true;
      trn.invitesClosedAt = nowIso;
      trn.teamIds = Object.values(trn.invitations || {})
        .filter((x: any) => x?.status === "accepted" && ctx.team(x.teamId))
        .map((x: any) => x.teamId);
      ctx.save();
      return res.json({ ok: 1, closedCount, tournament: trn });
    }

    const rawMsk = String(req.body?.invitesCloseAtMsk || "").trim();
    if (!rawMsk) {
      trn.invitesCloseAtMsk = null;
      trn.invitesCloseAtMs = null;
      trn.invitesClosedProcessed = false;
      ctx.save();
      return res.json({ ok: 1, tournament: trn });
    }

    const ms = parseMskDateTimeToMs(rawMsk);
    if (!ms) {
      return ctx.fail(res, "Укажите корректную дату и время закрытия заявок по МСК", 400);
    }
    trn.invitesCloseAtMsk = rawMsk.replace(" ", "T").slice(0, 16);
    trn.invitesCloseAtMs = ms;
    trn.invitesClosedProcessed = false;
    processExpiredTournamentInvites(ctx);
    ctx.save();
    res.json({ ok: 1, tournament: trn });
  });

  // Admin: invite more clubs to an existing tournament
  app.post("/api/admin/tournament/:id/invite", ctx.admin, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
    if (!trn) return ctx.fail(res, "Турнир не найден", 404);
    const ids = Array.isArray(req.body?.teamIds) ? req.body.teamIds.filter((id: string) => ctx.team(id)) : [];
    const autoAcceptUnowned = req.body?.autoAcceptUnowned !== false;
    const nowIso = new Date().toISOString();
    let added = 0;
    let addedAccepted = 0;
    const invitedPendingIds: string[] = [];
    for (const tid of ids) {
      if (trn.invitations[tid]) continue;
      const owned = ctx.isClubOwned(tid);
      const auto = autoAcceptUnowned && !owned;
      trn.invitations[tid] = {
        teamId: tid,
        status: auto ? "accepted" : "pending",
        invitedAt: nowIso,
        respondedAt: auto ? nowIso : null,
        autoAccepted: auto,
        travelPlan: null,
      };
      if (auto) addedAccepted++;
      if (!auto) {
        invitedPendingIds.push(tid);
        pushClubNotification(db, ctx.uid, tid, {
          type: "tournament_invite",
          subtype: "invited",
          title: `Приглашение на ${trn.pauseType === "winter" ? "зимний" : "летний"} турнир «${trn.name}»`,
          message: `Администрация пригласила клуб на турнир в г. ${trn.city} (${trn.country}), ${trn.startDate}—${trn.endDate}. Вы можете принять участие (с оплатой дороги) или отказаться в разделе «Сборы и турниры».`,
        });
      }
      added++;
    }
    trn.teamIds = Object.values(trn.invitations)
      .filter((x: any) => x?.status === "accepted")
      .map((x: any) => x.teamId);
    let adaptResult: any = null;
    if (addedAccepted > 0 && trn.status === "scheduled") {
      adaptResult = adaptTournamentScheduleAfterMembershipChange(ctx, trn);
    }
    const tgInvitedCount = ctx.notifyTournamentInviteTg?.(trn, invitedPendingIds) || 0;
    ctx.save();
    res.json({ ok: 1, added, adaptResult, tgInvitedCount, tournament: trn });
  });

  // Admin: resend tournament invitation DMs in Telegram bot to all pending clubs
  app.post("/api/admin/tournament/:id/remind-invites", ctx.admin, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
    if (!trn) return ctx.fail(res, "Турнир не найден", 404);
    const pendingIds = Object.values(trn.invitations || {})
      .filter((x: any) => x?.status === "pending" && ctx.team(x.teamId))
      .map((x: any) => String(x.teamId));
    if (!pendingIds.length) {
      return ctx.fail(res, "Нет клубов в статусе ожидания ответа", 400);
    }
    const tgInvitedCount = ctx.notifyTournamentInviteTg?.(trn, pendingIds) || 0;
    ctx.save();
    res.json({ ok: 1, pendingCount: pendingIds.length, tgInvitedCount });
  });

  // Admin: override a club's invitation status (or remove from tournament)
  app.post("/api/admin/tournament/:id/member-status", ctx.admin, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    const trn = (db.tournaments || []).find((x: any) => x.id === req.params.id);
    if (!trn) return ctx.fail(res, "Турнир не найден", 404);
    const tid = String(req.body?.teamId || "");
    const status = String(req.body?.status || "");
    const t = ctx.team(tid);
    if (!t) return ctx.fail(res, "Клуб не найден", 404);

    const prevInv = trn.invitations?.[tid];
    const hasPlayedMatches = (db.fixtures || []).some(
      (f: any) => f && f.comp === trn.compId && f.season === ctx.S() && f.status !== "scheduled" && (f.home === tid || f.away === tid)
    );
    const maybeRefundTravel = () => {
      const paid = Number(prevInv?.travelPlan?.paidAmount || 0);
      if (paid > 0 && !hasPlayedMatches) {
        const prevBudget = Number(t.budget || 0);
        t.budget = prevBudget + paid;
        if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
        db.budgetHistory.push({
          id: ctx.uid(),
          teamId: t.id,
          teamName: t.name,
          amount: paid,
          prevBudget,
          newBudget: t.budget,
          type: "tournament_travel",
          typeLabel: "Возврат за выезд на турнир",
          description: `Возврат стоимости выезда после исключения/смены статуса на турнире «${trn.name}»: +€${paid.toLocaleString("ru-RU")}`,
          date: new Date().toISOString(),
        });
        if (prevInv) prevInv.travelPlan = null;
      }
    };

    if (status === "remove") {
      maybeRefundTravel();
      delete trn.invitations[tid];
    } else if (["pending", "accepted", "declined"].includes(status)) {
      if (status !== "accepted") {
        maybeRefundTravel();
      }
      const prev = prevInv || { teamId: tid, invitedAt: new Date().toISOString(), travelPlan: null };
      trn.invitations[tid] = {
        ...prev,
        status: status as TournamentInviteStatus,
        respondedAt: status === "pending" ? null : new Date().toISOString(),
        autoAccepted: status === "accepted" ? prev.autoAccepted ?? true : prev.autoAccepted,
        autoDeclined: false,
        ...(status === "accepted" ? { declineReason: undefined } : {}),
      };
    } else {
      return ctx.fail(res, "Некорректный статус", 400);
    }

    trn.teamIds = Object.values(trn.invitations)
      .filter((x: any) => x?.status === "accepted")
      .map((x: any) => x.teamId);

    let tgInvitedCount = 0;
    if (status === "pending" && prevInv?.status !== "pending") {
      pushClubNotification(db, ctx.uid, tid, {
        type: "tournament_invite",
        subtype: "invited",
        title: `Приглашение на ${trn.pauseType === "winter" ? "зимний" : "летний"} турнир «${trn.name}»`,
        message: `Администрация отправила приглашение вашему клубу на турнир в г. ${trn.city} (${trn.country}), ${trn.startDate}—${trn.endDate}. Вы можете принять участие или отказаться в разделе «Сборы и турниры».`,
      });
      tgInvitedCount = ctx.notifyTournamentInviteTg?.(trn, [tid]) || 0;
    }

    let adaptResult: any = null;
    if (trn.status === "scheduled" && req.body?.adaptSchedule !== false) {
      adaptResult = adaptTournamentScheduleAfterMembershipChange(ctx, trn);
    }

    ctx.save();
    res.json({ ok: 1, adaptResult, tgInvitedCount, tournament: trn });
  });

  // Admin: overview of all clubs' camps
  app.get("/api/admin/camps", ctx.admin, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    updateCampStatuses(db, ctx.getCurrentGameDate());
    const camps = (db.trainingCamps as TrainingCampRecord[])
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({
        ...c,
        teamName: ctx.tn(c.teamId),
        teamLogo: ctx.teamLogo(c.teamId),
      }));
    res.json({ camps });
  });

  app.delete("/api/admin/camps/:id", ctx.admin, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureCampsDb(db);
    const idx = (db.trainingCamps as TrainingCampRecord[]).findIndex((c) => c && c.id === req.params.id);
    if (idx < 0) return ctx.fail(res, "Сбор не найден", 404);
    const camp = db.trainingCamps[idx];
    if (camp.status !== "cancelled" && camp.status !== "completed" && Number(camp.paidAmount || 0) > 0) {
      const t = ctx.team(camp.teamId);
      if (t) {
        t.budget = Number(t.budget || 0) + Number(camp.paidAmount || 0);
      }
    }
    db.trainingCamps.splice(idx, 1);
    ctx.save();
    res.json({ ok: 1 });
  });
}
