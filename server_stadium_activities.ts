import crypto from "crypto";
import type { Express, Request, Response } from "express";
import {
  checkCommunityTaskReadyToExecute,
  consumeCommunityTaskCredit,
  creditCommunityTaskAd,
  getCommunityTaskQuotaSummary,
  resolveActor,
} from "./server_ads_predictions.ts";
import { checkBankSpendingLimit } from "./server_club_bank.ts";

export const RUB_PER_EUR = 105;

export type ShowActivityId =
  | "star_concert"
  | "banners_tifo"
  | "lights_pyro"
  | "fanzone_legends"
  | "free_scarves";

export type FanOutreachId =
  | "social_appeal"
  | "bring_friend"
  | "open_training"
  | "fan_buses";

export interface ShowActivityCatalogItem {
  id: ShowActivityId;
  title: string;
  shortTitle: string;
  icon: string;
  description: string;
  baseCostRub: number;
  crowdMood: string;
}

export interface FanOutreachCatalogItem {
  id: FanOutreachId;
  title: string;
  shortTitle: string;
  icon: string;
  description: string;
  baseCostRub: number;
}

export const SHOW_ACTIVITY_CATALOG: ShowActivityCatalogItem[] = [
  {
    id: "star_concert",
    title: "Выступление звезды перед матчем",
    shortTitle: "Выступление звезды",
    icon: "🎤",
    description: "Концерт известного артиста или группы на арене перед стартовым свистком: сцена у поля, живой звук и разогрев трибун.",
    baseCostRub: 2_200_000,
    crowdMood: "праздничный предматчевый концерт хедлайнера",
  },
  {
    id: "banners_tifo",
    title: "Плакаты, баннеры и модульное тифо",
    shortTitle: "Плакаты и баннеры",
    icon: "🚩",
    description: "Оформление трибун растяжками, клубными плакатами и большим перформансом на выход команд.",
    baseCostRub: 220_000,
    crowdMood: "красочные плакаты и баннеры на фанатских секторах",
  },
  {
    id: "lights_pyro",
    title: "Световое шоу и огни на стадионе",
    shortTitle: "Свет и огни",
    icon: "🎆",
    description: "Гаснут прожекторы, горят огни и лазеры, огненные фонтаны у кромки поля перед выходом команд.",
    baseCostRub: 650_000,
    crowdMood: "яркие огни, лазеры и световое шоу перед стартовым свистком",
  },
  {
    id: "fanzone_legends",
    title: "Фан-зона и автографы легенд",
    shortTitle: "Фан-зона",
    icon: "⚽",
    description: "Большая площадь перед стадионом с конкурсами, фотозоной и встречей с ветеранами клуба.",
    baseCostRub: 280_000,
    crowdMood: "многолюдная фан-зона и праздничный гул ещё за час до игры",
  },
  {
    id: "free_scarves",
    title: "Раздача шарфов и флажков трибунам",
    shortTitle: "Шарфы и флажки",
    icon: "🧣",
    description: "Памятные шарфы и флажки в цветах клуба на сиденьях для создания сплошного визуального моря.",
    baseCostRub: 450_000,
    crowdMood: "сплошное море клубных шарфов и флажков на всех ярусах",
  },
];

export const FAN_OUTREACH_CATALOG: FanOutreachCatalogItem[] = [
  {
    id: "social_appeal",
    title: "Призыв капитана и тренера: «Все на трибуны!»",
    shortTitle: "Призыв к болельщикам",
    icon: "📣",
    description: "Публичное видеообращение игроков и штаба с приглашением поддержать команду живьём.",
    baseCostRub: 0,
  },
  {
    id: "bring_friend",
    title: "Акция «Приведи друга» и семейный сектор",
    shortTitle: "Приведи друга",
    icon: "👨‍👩‍👧",
    description: "Семейные и студенческие промо-приглашения для увеличения живой аудитории на трибунах.",
    baseCostRub: 60_000,
  },
  {
    id: "open_training",
    title: "Открытая тренировка и общение с людьми",
    shortTitle: "Открытая тренировка",
    icon: "🤝",
    description: "Прямой контакт футболистов с жителями города, селфи-зона и билеты прямо из рук игроков.",
    baseCostRub: 50_000,
  },
  {
    id: "fan_buses",
    title: "Бесплатные фан-автобусы / фан-экспресс",
    shortTitle: "Фан-автобусы",
    icon: "🚌",
    description: "Трансфер из районов города для домашних игр или организованные автобусы на гостевой выезд.",
    baseCostRub: 240_000,
  },
];

export const PRESET_ARTISTS: string[] = [
  "Симфонический рок-оркестр и хор",
  "Баста — разогрев перед матчем",
  "Звери — живой сет на бровке",
  "DJ-сет и барабанное шоу",
  "Группа «Кино» (трибьют) / классика стадиона",
  "Местная поп-рок группа",
];

export interface StadiumCreativePreviewRecord {
  role: "home" | "away";
  headline: string;
  verdictBadge: string;
  productionFitNote: string;
  fanReactions: string[];
  producerTip: string;
  source: "ai" | "fallback";
  evaluatedAt: string;
}

export interface StadiumMatchPlanRecord {
  fixtureId: string;
  season: string;
  comp: string;
  homeTeamId: string;
  awayTeamId: string;
  // Home configuration
  homeTicketPriceRub: number;
  homeQuotaChoicePct: number; // Friendly: 0..50 chosen by home club; RPL fixed 7; FNL/Cup fixed 10
  showActivities: ShowActivityId[];
  starArtistName: string;
  bannerText: string;
  homeOutreach: FanOutreachId[];
  homeAppealText: string;
  // User-authored Creative Workshop fields (home)
  customShowTitle?: string;
  customShowText?: string;
  customShowBudgetRub?: number;
  customOutreachText?: string;
  customOutreachBudgetRub?: number;
  creativePreviewHome?: StadiumCreativePreviewRecord | null;
  homeUpdatedAt?: string | null;
  homeConfiguredByClub?: boolean;
  // Away configuration
  awayPaymentGuarantee: boolean;
  awayBuyoutPct: number; // 0..100 (% of effective away quota bought out by away club)
  awayResalePriceRub: number; // Resale price to own away fans in RUB (0 .. homeTicketPriceRub)
  awayOutreach: FanOutreachId[];
  awayAppealText: string;
  // User-authored Creative Workshop fields (away)
  customAwayPlanText?: string;
  customAwayBudgetRub?: number;
  creativePreviewAway?: StadiumCreativePreviewRecord | null;
  awayUpdatedAt?: string | null;
  awayConfiguredByClub?: boolean;
  // League mandatory Match of the Tour enforcement flag
  autoActivatedMotShow?: boolean;
  rewardedKeys?: string[];
  aiEval?: StadiumAiEvalRecord | null;
  settled?: boolean;
  settledAt?: string | null;
  settlement?: SettledAttendanceSummary | null;
}

export interface StadiumAiEvalRecord {
  totalAttendance: number;
  awayFans: number;
  homeFans: number;
  atmosphereSummary: string;
  homeCrowdNote?: string;
  awayCrowdNote?: string;
  homeFanDelta?: number | null;
  awayFanDelta?: number | null;
  source: "ai" | "fallback";
  evaluatedAt: string;
}

export interface QuotaRuleResolution {
  ruleCode: "rpl_fixed_7" | "mandatory_10" | "neutral_50" | "standard_10" | "friendly_custom";
  ruleLabel: string;
  ruleExplanation: string;
  compCategory: "rpl" | "fnl" | "cup" | "other";
  homeQuotaOptions: number[];
  homeRequestedAwayQuotaPct: number;
  awayPaymentGuarantee: boolean;
  effectiveAwayQuotaPct: number;
  effectiveHomeQuotaPct: number;
  awayQuotaLockedReason: string | null;
}

export interface SeasonTicketCampaignRecord {
  key: string;
  teamId: string;
  season: string;
  comp: string;
  capacity: number;
  homeQuotaSeats: number;
  quotaPct: number;
  maxQuotaSeats: number;
  priceRub: number;
  fairPassAnchorRub: number;
  includeCup: boolean;
  homeLeagueMatchesCount: number;
  soldCount: number;
  grossRevenueRub: number;
  grossRevenueEur: number;
  demandSummary: string;
  audienceNote?: string;
  evalSource?: "ai" | "fallback";
  status?: "pending" | "evaluated";
  freeMatchTickets?: boolean;
  launched: boolean;
  launchedAt: string;
  evaluatedAt?: string;
}

export interface MatchdayAttendanceForecast {
  capacity: number;
  homeQuotaSeats: number;
  awayQuotaSeats: number;
  homeFans: number;
  awayFans: number;
  totalAttendance: number;
  fillPct: number;
  homeTicketPriceRub: number;
  fairAnchorRub: number;
  awayResalePriceRub: number;
  awayBuyoutPct: number;
  awayBoughtSeats: number;
  awayBoughtSoldSeats: number;
  awayDirectSoldSeats: number;
  seasonPassHolders: number;
  seasonPassAttendees: number;
  walkUpHomeFans: number;
  homeGateRevenueRub: number;
  homeBaseOrgCostRub: number;
  homeShowCostRub: number;
  homeOutreachCostRub: number;
  homeNetRub: number;
  homeNetEur: number;
  awayBuyoutGrossRub: number;
  awayResaleRecoupRub: number;
  awayOutreachCostRub: number;
  awayNetRub: number;
  awayNetEur: number;
  showCount: number;
  outreachCountHome: number;
  outreachCountAway: number;
  isMatchOfTheTour: boolean;
  motCompliant: boolean;
  motMissingCount: number;
  homeSupportScore: number; // 0..100
  awaySupportScore: number; // 0..100
  atmosphereLabel: string;
  priceFairnessLabel: string;
  quotaRule: QuotaRuleResolution;
}

export interface SettledAttendanceSummary extends MatchdayAttendanceForecast {
  showHighlights: string;
  showItems: Array<{ id: ShowActivityId; title: string; icon: string }>;
  homeAppealText: string;
  awayAppealText: string;
  starArtistName: string;
  bannerText: string;
  customShowTitle?: string;
  customShowText?: string;
  customShowBudgetRub?: number;
  customOutreachText?: string;
  customOutreachBudgetRub?: number;
  customAwayPlanText?: string;
  customAwayBudgetRub?: number;
  settledAt: string;
  recordBroken: boolean;
}

export type CommunityCategoryId =
  | "orphanage_visit"
  | "hospital_visit"
  | "school_lesson"
  | "yard_clinic"
  | "inclusive_sport"
  | "charity_aid"
  | "city_ecology"
  | "blood_donor"
  | "custom_community";

export interface CommunityActivityCatalogItem {
  id: CommunityCategoryId;
  title: string;
  shortTitle: string;
  icon: string;
  description: string;
  defaultVenueHint: string;
  recommendedAidRub: number;
  baseWeight: number;
}

export const COMMUNITY_ACTIVITY_CATALOG: CommunityActivityCatalogItem[] = [
  {
    id: "orphanage_visit",
    title: "Визит в детский дом или школу-интернат",
    shortTitle: "Детский дом",
    icon: "🏠",
    description: "В обычный будний день игроки и тренеры приезжают к воспитанникам: мини-матч, живое общение, мячи и клубная форма в подарок.",
    defaultVenueHint: "Детский дом №2 / Школа-интернат",
    recommendedAidRub: 80_000,
    baseWeight: 5.2,
  },
  {
    id: "hospital_visit",
    title: "Посещение детской больницы или центра реабилитации",
    shortTitle: "Детская больница",
    icon: "🏥",
    description: "Поддержка юных пациентов в будний день: тёплые беседы, автографы и передача книг, настольных игр или инвентаря.",
    defaultVenueHint: "Городская детская больница",
    recommendedAidRub: 70_000,
    baseWeight: 5.0,
  },
  {
    id: "school_lesson",
    title: "Открытый урок футбола в обычной школе",
    shortTitle: "Урок в школе",
    icon: "🎒",
    description: "Футболисты приходят на школьный урок физкультуры в будни: разминка, эстафеты и разговор о спорте без камер и билетов.",
    defaultVenueHint: "Средняя школа №14",
    recommendedAidRub: 25_000,
    baseWeight: 4.5,
  },
  {
    id: "yard_clinic",
    title: "Тренировка на дворовой коробке с детьми района",
    shortTitle: "Дворовая коробка",
    icon: "⚽",
    description: "Вечерний выезд в жилой квартал: игра 5×5 с местными ребятами и советы от игроков основы.",
    defaultVenueHint: "Дворовая площадка района",
    recommendedAidRub: 0,
    baseWeight: 4.4,
  },
  {
    id: "inclusive_sport",
    title: "Занятие с адаптивной и инклюзивной командой",
    shortTitle: "Инклюзивный спорт",
    icon: "🤝",
    description: "Совместная тренировка и поддержка секции для детей с ОВЗ, команды незрячих или паралимпийского клуба города.",
    defaultVenueHint: "Центр адаптивного спорта",
    recommendedAidRub: 45_000,
    baseWeight: 5.1,
  },
  {
    id: "charity_aid",
    title: "Адресная помощь семьям, ветеранам или приюту",
    shortTitle: "Социальная помощь",
    icon: "🧺",
    description: "Покупка и личная доставка продуктов, тёплых вещей, помощи ветеранам труда или городскому приюту для животных.",
    defaultVenueHint: "Социальный центр / Приют города",
    recommendedAidRub: 90_000,
    baseWeight: 4.7,
  },
  {
    id: "city_ecology",
    title: "Городской субботник и высадка деревьев с жителями",
    shortTitle: "Субботник в городе",
    icon: "🌳",
    description: "Будничная уборка парка или высадка аллеи вместе с жителями микрорайона и волонтёрами.",
    defaultVenueHint: "Городской сквер / Парк",
    recommendedAidRub: 20_000,
    baseWeight: 4.2,
  },
  {
    id: "blood_donor",
    title: "Донорский день и социально-медицинская акция",
    shortTitle: "Донорская акция",
    icon: "❤️",
    description: "Игроки, тренеры и сотрудники клуба сдают кровь на городской станции переливания или поддерживают врачей.",
    defaultVenueHint: "Станция переливания крови",
    recommendedAidRub: 0,
    baseWeight: 4.6,
  },
  {
    id: "custom_community",
    title: "Своя инициатива для общества вне поля",
    shortTitle: "Своя инициатива",
    icon: "✍️",
    description: "Любая искренняя внеигровая работа клуба в городе или области: выезд в сельский спортзал, встреча с рабочими, помощь библиотеке.",
    defaultVenueHint: "Общественная площадка города",
    recommendedAidRub: 0,
    baseWeight: 4.3,
  },
];

export type CommunityMediaMode = "quiet" | "moderate" | "pr_cameras";
export type CommunityEffortLevel = "deep" | "brief" | "proxy";
export type CommunitySincerityTier = "heartfelt" | "ordinary" | "formal" | "showoff";
export type CommunityTrend = "rising" | "steady" | "decaying" | "falling";

export interface CommunityActivityParticipant {
  id: string;
  name: string;
  pos?: string;
}

export interface CommunityCityRequestRecord {
  id: string;
  categoryId: CommunityCategoryId;
  title: string;
  requester: string;
  venueName: string;
  story: string;
  urgencyLabel: string;
  prefersQuiet: boolean;
  isPrTrap: boolean;
  recommendedAidRub: number;
  completed: boolean;
}

export interface CommunityPromiseRecord {
  id: string;
  teamId: string;
  venueName: string;
  categoryId: CommunityCategoryId;
  categoryTitle: string;
  title: string;
  createdDate: string;
  dueDate: string;
  status: "active" | "fulfilled" | "broken";
  fulfilledActivityId?: string;
  fulfilledDate?: string;
  penaltyPoints: number;
  createdAt: string;
}

export interface CommunityDilemmaOptionEval {
  sincerityDelta: number;
  createPromiseText?: string | null;
  promiseDays?: number;
  proxyFix?: boolean;
  mediaOverride?: CommunityMediaMode;
  effortOverride?: CommunityEffortLevel;
  prCashIn?: boolean;
}

export interface CommunityDilemmaOptionRecord {
  id: string;
  label: string;
  subtext: string;
  extraAidRub?: number;
  promiseText?: string | null;
  _eval: CommunityDilemmaOptionEval;
}

export interface CommunityPendingVisitRecord {
  id: string;
  teamId: string;
  season: string;
  requestId?: string | null;
  promiseIdToFulfill?: string | null;
  isPrTrap?: boolean;
  prefersQuiet?: boolean;
  categoryId: CommunityCategoryId;
  categoryTitle: string;
  icon: string;
  activityDate: string;
  weekdayIndex: number;
  weekdayLabel: string;
  weekdayShort: string;
  dayKind: "ordinary_weekday" | "weekend_off" | "matchday";
  dayKindLabel: string;
  dayMultiplier: number;
  venueName: string;
  description: string;
  participants: CommunityActivityParticipant[];
  includeCoach: boolean;
  coachName: string;
  mediaMode: CommunityMediaMode;
  effortLevel: CommunityEffortLevel;
  aidRub: number;
  aidEur: number;
  plannedPromiseText?: string;
  plannedPromiseDays?: number;
  dilemmaKind: string;
  sceneTitle: string;
  sceneText: string;
  scenePromptHint?: string;
  sceneSource?: "ai" | "fallback";
  options: CommunityDilemmaOptionRecord[];
  createdAt: string;
}

export interface CommunityActivityRecord {
  id: string;
  teamId: string;
  season: string;
  requestId?: string | null;
  promiseIdFulfilled?: string | null;
  promiseIdCreated?: string | null;
  categoryId: CommunityCategoryId;
  categoryTitle: string;
  icon: string;
  activityDate: string;
  weekdayIndex: number;
  weekdayLabel: string;
  weekdayShort: string;
  dayKind: "ordinary_weekday" | "weekend_off" | "matchday";
  dayKindLabel: string;
  dayMultiplier: number;
  venueName: string;
  description: string;
  userResolution?: string;
  participants: CommunityActivityParticipant[];
  includeCoach: boolean;
  coachName: string;
  mediaMode?: CommunityMediaMode;
  effortLevel?: CommunityEffortLevel;
  sincerityScore?: number;
  sincerityTier?: CommunitySincerityTier;
  sinceritySummary?: string;
  dilemmaChoiceLabel?: string;
  aidRub: number;
  aidEur: number;
  deltaPoints: number;
  reactionText: string;
  evalSource: "ai" | "fallback";
  createdAt: string;
}

export interface ClubFanRatingRecord {
  teamId: string;
  fanPoints: number; // dynamic off-field Peoples Rating 10..100 (starts at 35, decays on inactivity/show-off/broken promises)
  adminFanOffset?: number;
  totalActions: number;
  sincereActions: number;
  showoffActions: number;
  avgSincerity: number;
  weekdayActions: number;
  weekendOffActions: number;
  matchdayPrActions: number;
  orphanageAndHospitalActions: number;
  schoolAndYardActions: number;
  cityAndInclusiveActions: number;
  uniqueCategories: string[];
  playersParticipatedTotal: number;
  coachParticipatedCount: number;
  totalAidRub: number;
  daysSinceLastAction: number;
  decayPoints: number;
  brokenPromisesPenalty: number;
  brokenPromisesCount: number;
  activePromisesCount: number;
  fulfilledPromisesCount: number;
  trend: CommunityTrend;
  trendLabel: string;
  decayNote: string;
  recentLogs: Array<{
    at: string;
    activityDate?: string;
    weekdayLabel?: string;
    dayKind?: string;
    label: string;
    delta: number;
    categoryId?: string;
    venueName?: string;
    reactionText?: string;
    sincerityScore?: number;
    sincerityTier?: CommunitySincerityTier;
    sinceritySummary?: string;
    participantsCount?: number;
  }>;
  updatedAt: string;
}

export interface StadiumActivitiesServerContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  fx: (id: string) => any;
  pubFx: (f: any, compact?: boolean) => any;
  isIntraSquad: (f: any) => boolean;
  isFinalMatch: (f: any) => boolean;
  realAt: (f: any) => Date;
  needClub: any;
  admin: any;
  fail: (res: Response, msg: string, status?: number) => void;
  uid: () => string;
  compName: (id: string) => string;
  isClubOwned: (id: string) => boolean;
  findStadiumForTeam: (t: any) => any;
  findStadiumById: (id: string) => any;
  resolveFixtureStadiumId: (f: any) => string | null;
  getMatchOfTheTourInfo: (f: any) => { isMatchOfTheTour: boolean; reason: string; manual: boolean | null };
  table: (comp: string, date?: string) => any[];
  getCurrentGameDate?: () => string;
  getCoachForTeam?: (tid: string) => any;
  playersOfTeam?: (tid: string) => any[];
  hasLLM?: () => boolean;
  llmJSON?: (sys: string, user: string, opts?: any) => Promise<any>;
  aiCtxRun?: <T>(fn: () => Promise<T>) => Promise<T>;
}

function resolveClubCoachName(ctx: StadiumActivitiesServerContext, teamObj: any): string {
  if (!teamObj || !teamObj.id) return "";
  if (teamObj.coachVacant) return "";
  const db = ctx.getDb();
  const cFromCtx = ctx.getCoachForTeam ? ctx.getCoachForTeam(teamObj.id) : null;
  if (cFromCtx && cFromCtx.name && !String(cFromCtx.id || "").startsWith("none_") && !/ваканс|не назначен/i.test(String(cFromCtx.name))) {
    return String(cFromCtx.name).trim();
  }
  const fromStaff = Array.isArray(db?.staff)
    ? db.staff.find((s: any) => s && s.teamId === teamObj.id && s.role === "head" && s.name)
    : null;
  if (fromStaff && !/ваканс|не назначен/i.test(String(fromStaff.name))) {
    return String(fromStaff.name).trim();
  }
  return String(teamObj.coach?.name || "").trim();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function fmtNumRu(n: number): string {
  return Math.round(Number(n || 0)).toLocaleString("ru-RU");
}

export function fmtRub(n: number): string {
  const v = Math.round(Number(n || 0));
  return v < 0 ? `-${Math.abs(v).toLocaleString("ru-RU")} ₽` : `${v.toLocaleString("ru-RU")} ₽`;
}

export function rubToEur(rub: number): number {
  return Math.round(Number(rub || 0) / RUB_PER_EUR);
}

export function ensureStadiumActivitiesDb(db: any): void {
  if (!db) return;
  if (!db.stadiumMatchPlans || typeof db.stadiumMatchPlans !== "object" || Array.isArray(db.stadiumMatchPlans)) {
    db.stadiumMatchPlans = {};
  }
  if (!db.clubFanRatings || typeof db.clubFanRatings !== "object" || Array.isArray(db.clubFanRatings)) {
    db.clubFanRatings = {};
  }
  if (!db.clubSeasonTickets || typeof db.clubSeasonTickets !== "object" || Array.isArray(db.clubSeasonTickets)) {
    db.clubSeasonTickets = {};
  }
  if (!Array.isArray(db.communityActivities)) {
    db.communityActivities = [];
  }
  if (!Array.isArray(db.communityPromises)) {
    db.communityPromises = [];
  }
  if (!db.communityPendingVisits || typeof db.communityPendingVisits !== "object" || Array.isArray(db.communityPendingVisits)) {
    db.communityPendingVisits = {};
  }
  if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
  if (!Array.isArray(db.clubNotifications)) db.clubNotifications = [];
}

function seededRandFromStr(seed: string): number {
  const h = crypto.createHash("sha256").update(seed).digest();
  const num = h.readUInt32BE(0);
  return num / 4294967296;
}

export function getCompScaleFactor(comp?: string, homeComp?: string): number {
  const c = String(comp || homeComp || "rpl").toLowerCase();
  if (c === "rpl" || c === "supercup") return 1.0;
  if (c === "cup") return 0.72;
  if (c === "fnl") return 0.44;
  if (c === "2la_gold" || c === "2la_silver") return 0.25;
  return 0.16;
}

export function getDefaultTicketPriceRub(comp?: string, homeComp?: string): number {
  const c = String(comp || homeComp || "rpl").toLowerCase();
  if (c === "supercup") return 2000;
  if (c === "rpl") return 1400;
  if (c === "cup") return 800;
  if (c === "fnl") return 500;
  if (c === "2la_gold" || c === "2la_silver") return 400;
  if (c === "media" || c === "media_div2") return 500;
  return 350;
}

/**
 * Mandatory base matchday organization payment (stadium maintenance, security/stewards,
 * utilities, turnstiles, medical & pitch prep). Calibrated > 105 RUB (1 EUR) per seat
 * so dumping tickets at ~1 EUR ALWAYS produces a realistic financial loss even at 100% fill.
 */
export function getBaseMatchOrgCostRub(comp?: string, homeComp?: string, capacity = 15000): number {
  const cap = Math.max(500, Math.round(Number(capacity || 15000)));
  const c = String(comp || homeComp || "rpl").toLowerCase();
  let fixed = 120_000;
  let perSeat = 112;
  if (c === "supercup") {
    fixed = 2_200_000;
    perSeat = 150;
  } else if (c === "rpl") {
    fixed = 1_800_000;
    perSeat = 145;
  } else if (c === "cup") {
    fixed = 900_000;
    perSeat = 125;
  } else if (c === "fnl") {
    fixed = 450_000;
    perSeat = 118;
  } else if (c === "2la_gold" || c === "2la_silver") {
    fixed = 120_000;
    perSeat = 112;
  } else {
    fixed = 120_000;
    perSeat = 112;
  }
  return Math.round((fixed + cap * perSeat) / 1000) * 1000;
}

export function getActivityCostRub(item: ShowActivityCatalogItem | FanOutreachCatalogItem, comp?: string, homeComp?: string): number {
  if (!item.baseCostRub) return 0;
  const scale = getCompScaleFactor(comp, homeComp);
  return Math.round((item.baseCostRub * scale) / 1000) * 1000;
}

export function getFixtureEditLockInfo(ctx: StadiumActivitiesServerContext, f: any, nowMs = Date.now()) {
  if (!f || (f.status && f.status !== "scheduled")) {
    return { locked: true, reason: "Матч уже начался или завершён" };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim())) {
    return { locked: false, reason: "" };
  }
  const kickoffAt = ctx.realAt(f).getTime();
  const lockAt = kickoffAt - 10 * 60 * 1000;
  if (nowMs >= lockAt) {
    return { locked: true, reason: "До начала матча осталось менее 10 минут — правки билетов и шоу закрыты" };
  }
  return { locked: false, reason: "" };
}

export function resolveFixtureQuotaRule(
  ctx: StadiumActivitiesServerContext,
  f: any,
  plan?: Partial<StadiumMatchPlanRecord> | null
): QuotaRuleResolution {
  const isNeutral = !!(f?.neutralField || ctx.isFinalMatch(f));
  const comp = String(f?.comp || "rpl").toLowerCase();

  if (isNeutral) {
    return {
      ruleCode: "neutral_50",
      ruleLabel: "Нейтральное поле / Финал: квота 50% на 50%",
      ruleExplanation: "На нейтральной арене сектора болельщиков делятся поровну между обеими командами.",
      compCategory: comp === "cup" ? "cup" : comp === "fnl" ? "fnl" : comp === "rpl" ? "rpl" : "other",
      homeQuotaOptions: [10],
      homeRequestedAwayQuotaPct: 50,
      awayPaymentGuarantee: false,
      effectiveAwayQuotaPct: 50,
      effectiveHomeQuotaPct: 50,
      awayQuotaLockedReason: "Финал / нейтральный стадион",
    };
  }

  if (comp === "friendly") {
    const rawPct = plan?.homeQuotaChoicePct ?? 10;
    const effAway = clamp(Math.round(Number.isFinite(Number(rawPct)) ? Number(rawPct) : 10), 0, 50);
    return {
      ruleCode: "friendly_custom",
      ruleLabel: `Товарищеский матч: квоту гостей выдаёт клуб-хозяин (${effAway}%)`,
      ruleExplanation: "На товарищеских играх размер гостевой квоты (от 0% до 50%) устанавливает сам принимающий клуб.",
      compCategory: "other",
      homeQuotaOptions: [0, 5, 10, 15, 25, 50],
      homeRequestedAwayQuotaPct: effAway,
      awayPaymentGuarantee: false,
      effectiveAwayQuotaPct: effAway,
      effectiveHomeQuotaPct: 100 - effAway,
      awayQuotaLockedReason: null,
    };
  }

  if (comp === "rpl") {
    return {
      ruleCode: "rpl_fixed_7",
      ruleLabel: "РПЛ: фиксированная квота для гостей — 7%",
      ruleExplanation: "В Российской Премьер-Лиге квота гостевых болельщиков всегда составляет 7% от вместимости стадиона (93% — домашние трибуны).",
      compCategory: "rpl",
      homeQuotaOptions: [7],
      homeRequestedAwayQuotaPct: 7,
      awayPaymentGuarantee: false,
      effectiveAwayQuotaPct: 7,
      effectiveHomeQuotaPct: 93,
      awayQuotaLockedReason: "Регламент РПЛ (7%)",
    };
  }

  if (comp === "fnl" || comp === "cup") {
    const label =
      comp === "fnl"
        ? "ФНЛ: фиксированная квота для гостей — 10%"
        : "Кубок России: фиксированная квота для гостей — 10%";
    return {
      ruleCode: "mandatory_10",
      ruleLabel: label,
      ruleExplanation:
        "В первенстве ФНЛ и Кубке России гостевая квота всегда составляет 10% вместимости арены (90% — домашние трибуны).",
      compCategory: comp as "fnl" | "cup",
      homeQuotaOptions: [10],
      homeRequestedAwayQuotaPct: 10,
      awayPaymentGuarantee: false,
      effectiveAwayQuotaPct: 10,
      effectiveHomeQuotaPct: 90,
      awayQuotaLockedReason: comp === "fnl" ? "Регламент ФНЛ (10%)" : "Регламент Кубка России (10%)",
    };
  }

  return {
    ruleCode: "standard_10",
    ruleLabel: "Гостевая квота — 10%",
    ruleExplanation: "Стандартное распределение трибун: 10% мест выделяется гостевым болельщикам и 90% — домашним.",
    compCategory: "other",
    homeQuotaOptions: [10],
    homeRequestedAwayQuotaPct: 10,
    awayPaymentGuarantee: false,
    effectiveAwayQuotaPct: 10,
    effectiveHomeQuotaPct: 90,
    awayQuotaLockedReason: "Стандартная квота (10%)",
  };
}

export function resolveFixtureCapacity(ctx: StadiumActivitiesServerContext, f: any): number {
  const stId = ctx.resolveFixtureStadiumId(f);
  const stRec = stId ? ctx.findStadiumById(stId) : null;
  if (stRec?.capacity && Number(stRec.capacity) > 0) return Math.round(Number(stRec.capacity));
  const ht = f?.home ? ctx.team(f.home) : null;
  const hSt = ht ? ctx.findStadiumForTeam(ht) : null;
  if (hSt?.capacity && Number(hSt.capacity) > 0) return Math.round(Number(hSt.capacity));
  const c = String(f?.comp || ht?.comp || "rpl").toLowerCase();
  if (c === "rpl" || c === "supercup") return 22000;
  if (c === "fnl" || c === "cup") return 11000;
  return 4500;
}

const BASE_COMMUNITY_START = 35;

const WEEKDAY_NAMES_RU = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
const WEEKDAY_SHORT_RU = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

function diffDaysIso(laterIso: string, earlierIso: string): number {
  const m1 = String(laterIso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const m2 = String(earlierIso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m1 || !m2) return 0;
  const t1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
  const t2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
  return Math.round((t1 - t2) / 86400000);
}

function getEffectiveCommunityDate(ctx: StadiumActivitiesServerContext): string {
  const iso = ctx.getCurrentGameDate ? ctx.getCurrentGameDate() : new Date().toISOString().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) ? String(iso) : new Date().toISOString().slice(0, 10);
}

function getSeasonBaselineDateForClub(ctx: StadiumActivitiesServerContext, teamId: string, currentGameDate: string): string {
  const db = ctx.getDb();
  const curSeason = String(ctx.S());
  const fxList = (db?.fixtures || []).filter(
    (f: any) =>
      f &&
      !f.tech &&
      !ctx.isIntraSquad(f) &&
      (!f.season || String(f.season) === curSeason)
  );
  const clubDone = fxList
    .filter((f: any) => (f.home === teamId || f.away === teamId) && (f.status === "done" || f.status === "live"))
    .map((f: any) => String(f.gameDate || f.date || "").slice(0, 10))
    .filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (clubDone.length > 0) return clubDone[0];

  const allSeasonDates = fxList
    .map((f: any) => String(f.gameDate || f.date || "").slice(0, 10))
    .filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (allSeasonDates.length > 0) return allSeasonDates[0];
  return currentGameDate;
}

export function classifyCommunityDate(ctx: StadiumActivitiesServerContext, teamId: string, rawDate: string) {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(String(rawDate || "").trim())
    ? String(rawDate).trim()
    : getEffectiveCommunityDate(ctx);
  const [yr, mo, dy] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(yr, mo - 1, dy));
  const weekdayIndex = dt.getUTCDay();
  const weekdayLabel = WEEKDAY_NAMES_RU[weekdayIndex] || "Будний день";
  const weekdayShort = WEEKDAY_SHORT_RU[weekdayIndex] || "—";
  const isWeekday = weekdayIndex >= 1 && weekdayIndex <= 5;

  const db = ctx.getDb();
  const matchOnDay = (db?.fixtures || []).find((f: any) => {
    if (!f || f.tech || ctx.isIntraSquad(f)) return false;
    if (f.home !== teamId && f.away !== teamId) return false;
    const gd = String(f.gameDate || f.date || "").slice(0, 10);
    const rd = String(f.realDate || "").slice(0, 10);
    return gd === iso || rd === iso;
  });

  const isClubMatchday = !!matchOnDay;
  let dayKind: "ordinary_weekday" | "weekend_off" | "matchday" = "ordinary_weekday";
  let dayKindLabel = "Обычный будний день вне поля";
  let dayMultiplier = 1.35;

  if (isClubMatchday) {
    dayKind = "matchday";
    dayKindLabel = "День матча клуба (околоматчевая активность)";
    dayMultiplier = 0.4;
  } else if (!isWeekday) {
    dayKind = "weekend_off";
    dayKindLabel = "Выходной день без матча";
    dayMultiplier = 0.95;
  }

  return {
    dateStr: iso,
    weekdayIndex,
    weekdayLabel,
    weekdayShort,
    isWeekday,
    isClubMatchday,
    matchLabel: matchOnDay ? `${ctx.tn(matchOnDay.home)} — ${ctx.tn(matchOnDay.away)}` : null,
    dayKind,
    dayKindLabel,
    dayMultiplier,
  };
}

function getEffectiveSincerity(a: CommunityActivityRecord): { score: number; tier: CommunitySincerityTier } {
  const score =
    typeof a.sincerityScore === "number" && Number.isFinite(a.sincerityScore)
      ? clamp(Math.round(a.sincerityScore), 0, 100)
      : a.dayKind === "matchday"
        ? 42
        : 74;
  const tier: CommunitySincerityTier =
    a.sincerityTier ||
    (score >= 72 ? "heartfelt" : score >= 45 ? "ordinary" : score >= 25 ? "formal" : "showoff");
  return { score, tier };
}

interface FanRatingPrecomputed {
  currentGameDate: string;
  defaultBaseline: string;
  clubMinDoneDate: Map<string, string>;
  actsByTeam: Map<string, CommunityActivityRecord[]>;
  promisesByTeam: Map<string, CommunityPromiseRecord[]>;
}

function buildFanRatingPrecomputed(ctx: StadiumActivitiesServerContext): FanRatingPrecomputed {
  const db = ctx.getDb();
  const curSeason = String(ctx.S());
  const currentGameDate = getEffectiveCommunityDate(ctx);
  let defaultBaseline = "";
  const clubMinDoneDate = new Map<string, string>();
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;

  for (const f of db?.fixtures || []) {
    if (!f || f.tech || ctx.isIntraSquad(f)) continue;
    if (f.season && String(f.season) !== curSeason) continue;
    const d = String(f.gameDate || f.date || "").slice(0, 10);
    if (!dateRe.test(d)) continue;
    if (!defaultBaseline || d < defaultBaseline) defaultBaseline = d;
    if (f.status === "done" || f.status === "live") {
      if (f.home) {
        const prev = clubMinDoneDate.get(f.home);
        if (!prev || d < prev) clubMinDoneDate.set(f.home, d);
      }
      if (f.away) {
        const prev = clubMinDoneDate.get(f.away);
        if (!prev || d < prev) clubMinDoneDate.set(f.away, d);
      }
    }
  }
  if (!defaultBaseline) defaultBaseline = currentGameDate;

  const actsByTeam = new Map<string, CommunityActivityRecord[]>();
  for (const a of db?.communityActivities || []) {
    if (!a || !a.teamId) continue;
    let list = actsByTeam.get(a.teamId);
    if (!list) {
      list = [];
      actsByTeam.set(a.teamId, list);
    }
    list.push(a);
  }
  for (const list of actsByTeam.values()) {
    list.sort(
      (a, b) =>
        String(b.activityDate || "").localeCompare(String(a.activityDate || "")) ||
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );
  }

  const promisesByTeam = new Map<string, CommunityPromiseRecord[]>();
  for (const p of db?.communityPromises || []) {
    if (!p || !p.teamId) continue;
    let list = promisesByTeam.get(p.teamId);
    if (!list) {
      list = [];
      promisesByTeam.set(p.teamId, list);
    }
    list.push(p);
  }

  return { currentGameDate, defaultBaseline, clubMinDoneDate, actsByTeam, promisesByTeam };
}

export function ensureClubFanRating(
  ctx: StadiumActivitiesServerContext,
  teamId: string,
  precomputed?: FanRatingPrecomputed
): ClubFanRatingRecord {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const existing = db.clubFanRatings[teamId];
  const currentGameDate = precomputed ? precomputed.currentGameDate : getEffectiveCommunityDate(ctx);
  const acts: CommunityActivityRecord[] = precomputed
    ? (precomputed.actsByTeam.get(teamId) || [])
    : (db.communityActivities || [])
        .filter((a: any) => a && a.teamId === teamId)
        .sort(
          (a: any, b: any) =>
            String(b.activityDate || "").localeCompare(String(a.activityDate || "")) ||
            String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        );

  // Sync overdue active promises -> broken
  const teamPromises: CommunityPromiseRecord[] = precomputed
    ? (precomputed.promisesByTeam.get(teamId) || [])
    : (db.communityPromises || []).filter((p: any) => p && p.teamId === teamId);
  let brokenPromisesPenalty = 0;
  let brokenPromisesCount = 0;
  let activePromisesCount = 0;
  let fulfilledPromisesCount = 0;
  for (const p of teamPromises) {
    if (p.status === "active" && p.dueDate && currentGameDate > p.dueDate) {
      p.status = "broken";
      p.penaltyPoints = p.penaltyPoints || 4.8;
    }
    if (p.status === "broken") {
      brokenPromisesCount += 1;
      brokenPromisesPenalty += Number(p.penaltyPoints || 4.8);
    } else if (p.status === "active") {
      activePromisesCount += 1;
    } else if (p.status === "fulfilled") {
      fulfilledPromisesCount += 1;
    }
  }

  const rec: ClubFanRatingRecord = {
    teamId,
    fanPoints: BASE_COMMUNITY_START,
    totalActions: acts.length,
    sincereActions: 0,
    showoffActions: 0,
    avgSincerity: 0,
    weekdayActions: 0,
    weekendOffActions: 0,
    matchdayPrActions: 0,
    orphanageAndHospitalActions: 0,
    schoolAndYardActions: 0,
    cityAndInclusiveActions: 0,
    uniqueCategories: [],
    playersParticipatedTotal: 0,
    coachParticipatedCount: 0,
    totalAidRub: 0,
    daysSinceLastAction: 0,
    decayPoints: 0,
    brokenPromisesPenalty: +brokenPromisesPenalty.toFixed(1),
    brokenPromisesCount,
    activePromisesCount,
    fulfilledPromisesCount,
    trend: "steady",
    trendLabel: "Без изменений",
    decayNote: "",
    recentLogs: [],
    updatedAt: existing?.updatedAt || new Date().toISOString(),
  };

  const catSet = new Set<string>();
  let earned = 0;
  let sinceritySum = 0;
  let lastSincereDate = "";

  for (const a of acts) {
    const { score: sinScore, tier: sinTier } = getEffectiveSincerity(a);
    sinceritySum += sinScore;
    earned += Number(a.deltaPoints || 0);

    const isGenuine = sinScore >= 45;
    if (isGenuine) {
      rec.sincereActions += 1;
      if (!lastSincereDate || String(a.activityDate || "") > lastSincereDate) {
        lastSincereDate = String(a.activityDate || "");
      }
    } else if (sinTier === "showoff" || sinTier === "formal") {
      rec.showoffActions += 1;
    }

    // Only non-showoff acts contribute to community pillars
    if (sinScore >= 40) {
      if (a.dayKind === "ordinary_weekday") rec.weekdayActions += 1;
      else if (a.dayKind === "weekend_off") rec.weekendOffActions += 1;
      else rec.matchdayPrActions += 1;

      if (a.categoryId === "orphanage_visit" || a.categoryId === "hospital_visit") {
        rec.orphanageAndHospitalActions += 1;
      } else if (a.categoryId === "school_lesson" || a.categoryId === "yard_clinic") {
        rec.schoolAndYardActions += 1;
      } else {
        rec.cityAndInclusiveActions += 1;
      }
      if (a.categoryId) catSet.add(a.categoryId);
      rec.playersParticipatedTotal += Array.isArray(a.participants) ? a.participants.length : 0;
      if (a.includeCoach) rec.coachParticipatedCount += 1;
    }
    rec.totalAidRub += Math.max(0, Number(a.aidRub || 0));
  }

  rec.uniqueCategories = Array.from(catSet);
  rec.avgSincerity = acts.length > 0 ? Math.round(sinceritySum / acts.length) : 0;

  // Compute inactivity decay strictly from last genuine community work (show-off stunts do NOT reset the clock)
  let daysSince = 0;
  if (lastSincereDate) {
    daysSince = Math.max(0, diffDaysIso(currentGameDate, lastSincereDate));
  } else {
    const seasonRef = precomputed
      ? (precomputed.clubMinDoneDate.get(teamId) || precomputed.defaultBaseline)
      : getSeasonBaselineDateForClub(ctx, teamId, currentGameDate);
    daysSince = Math.max(0, diffDaysIso(currentGameDate, seasonRef));
  }
  rec.daysSinceLastAction = daysSince;

  const graceDays = lastSincereDate ? 6 : 7;
  const overdueDays = Math.max(0, daysSince - graceDays);
  const rawDecay =
    overdueDays <= 0
      ? 0
      : lastSincereDate
        ? overdueDays <= 8
          ? overdueDays * 0.45
          : 8 * 0.45 + (overdueDays - 8) * 0.72
        : overdueDays <= 10
          ? overdueDays * 0.32
          : 10 * 0.32 + (overdueDays - 10) * 0.5;
  rec.decayPoints = +Math.min(45, rawDecay).toFixed(1);

  const adminFanOffset = Number.isFinite(Number(existing?.adminFanOffset)) ? Number(existing.adminFanOffset) : 0;
  if (adminFanOffset !== 0) {
    rec.adminFanOffset = +adminFanOffset.toFixed(1);
  }
  rec.fanPoints = +clamp(BASE_COMMUNITY_START + earned - rec.decayPoints - brokenPromisesPenalty + adminFanOffset, 10, 100).toFixed(1);

  const lastAct = acts[0] || null;
  const lastDelta = lastAct ? Number(lastAct.deltaPoints || 0) : 0;
  if (rec.decayPoints >= 2.0 && (!lastSincereDate || daysSince >= 10)) {
    rec.trend = "decaying";
    rec.trendLabel = "Снижается";
    rec.decayNote =
      acts.length === 0
        ? `С начала сезона прошло ${daysSince} дн. без городских событий.`
        : `Прошло ${daysSince} дн. с прошлой встречи с горожанами.`;
  } else if (brokenPromisesCount > 0 && (!lastAct || lastDelta <= 0)) {
    rec.trend = "falling";
    rec.trendLabel = "Снижается (сорвано обещание)";
    rec.decayNote = "Невыполненные обещания подрывают репутацию в городе.";
  } else if (lastAct && lastDelta < 0) {
    rec.trend = "falling";
    rec.trendLabel = "Снижается";
    rec.decayNote = "Последний визит оставил у горожан прохладное впечатление.";
  } else if (lastAct && lastDelta >= 1.5 && daysSince <= 6) {
    rec.trend = "rising";
    rec.trendLabel = "Растёт";
    rec.decayNote = "В городе тепло обсуждают недавний визит команды.";
  } else if (rec.decayPoints > 0) {
    rec.trend = "decaying";
    rec.trendLabel = "Постепенно утихает";
    rec.decayNote = `Прошло ${daysSince} дн. с последней встречи в городе.`;
  } else {
    rec.trend = "steady";
    rec.trendLabel = "Ровно";
    rec.decayNote = daysSince <= 6 ? "Недавний визит ещё свеж в памяти горожан." : "";
  }

  rec.recentLogs = acts.slice(0, 20).map((a) => {
    const eff = getEffectiveSincerity(a);
    return {
      at: a.createdAt,
      activityDate: a.activityDate,
      weekdayLabel: a.weekdayLabel,
      dayKind: a.dayKind,
      label: `${a.icon} ${a.categoryTitle}${a.venueName ? ` — ${a.venueName}` : ""} (${a.weekdayShort}, ${a.activityDate})`,
      delta: +Number(a.deltaPoints || 0).toFixed(1),
      categoryId: a.categoryId,
      venueName: a.venueName,
      reactionText: a.reactionText,
      sincerityScore: eff.score,
      sincerityTier: eff.tier,
      sinceritySummary: a.sinceritySummary || "",
      participantsCount: (a.participants?.length || 0) + (a.includeCoach ? 1 : 0),
    };
  });
  if (acts.length > 0 && acts[0]?.createdAt) {
    rec.updatedAt = acts[0].createdAt;
  }

  db.clubFanRatings[teamId] = rec;
  return rec;
}

export function getOrBuildDefaultPlan(
  ctx: StadiumActivitiesServerContext,
  f: any,
  opts?: { persist?: boolean; autoEnforceMot?: boolean }
): StadiumMatchPlanRecord {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const existing: StadiumMatchPlanRecord | undefined = db.stadiumMatchPlans[f.id];
  const comp = String(f.comp || "rpl").toLowerCase();
  const hTeam = ctx.team(f.home);
  const aTeam = ctx.team(f.away);
  const hComp = String(hTeam?.comp || comp).toLowerCase();
  const defPrice = getDefaultTicketPriceRub(comp, hComp);

  let plan: StadiumMatchPlanRecord = existing
    ? {
        ...existing,
        showActivities: Array.isArray(existing.showActivities) ? existing.showActivities.slice() : [],
        homeOutreach: Array.isArray(existing.homeOutreach) ? existing.homeOutreach.slice() : [],
        awayOutreach: Array.isArray(existing.awayOutreach) ? existing.awayOutreach.slice() : [],
      }
    : {
        fixtureId: f.id,
        season: String(f.season || ctx.S()),
        comp,
        homeTeamId: f.home,
        awayTeamId: f.away,
        homeTicketPriceRub: defPrice,
        homeQuotaChoicePct: comp === "fnl" || comp === "cup" ? 10 : 7,
        showActivities: [],
        starArtistName: "",
        bannerText: "",
        homeOutreach: [],
        homeAppealText: "",
        customShowTitle: "",
        customShowText: "",
        customShowBudgetRub: 0,
        customOutreachText: "",
        customOutreachBudgetRub: 0,
        creativePreviewHome: null,
        homeConfiguredByClub: false,
        awayPaymentGuarantee: false,
        awayBuyoutPct: 0,
        awayResalePriceRub: defPrice,
        awayOutreach: [],
        awayAppealText: "",
        customAwayPlanText: "",
        customAwayBudgetRub: 0,
        creativePreviewAway: null,
        awayConfiguredByClub: false,
        autoActivatedMotShow: false,
        settled: false,
      };

  // For AI-managed (unowned) clubs, populate smart realistic pre-match stadium behavior before simulation/preview
  const hOwned = ctx.isClubOwned(f.home);
  const aOwned = ctx.isClubOwned(f.away);
  const motInfo = ctx.getMatchOfTheTourInfo(f);
  const dbRef = db;
  const isDerby = !!dbRef.derbies?.find(
    (d: any) => (d.a === f.home && d.b === f.away) || (d.a === f.away && d.b === f.home)
  );

  if (!plan.homeConfiguredByClub && !hOwned && !plan.settled) {
    const r = seededRandFromStr(`ai_home:${f.id}:${f.home}`);
    if (motInfo.isMatchOfTheTour || isDerby || ctx.isFinalMatch(f)) {
      if (!plan.showActivities.includes("banners_tifo")) plan.showActivities.push("banners_tifo");
      if (!plan.showActivities.includes("lights_pyro")) plan.showActivities.push("lights_pyro");
      if ((motInfo.isMatchOfTheTour || ctx.isFinalMatch(f)) && !plan.showActivities.includes("star_concert")) {
        plan.showActivities.push("star_concert");
        if (!plan.starArtistName) {
          plan.starArtistName = PRESET_ARTISTS[Math.floor(r * PRESET_ARTISTS.length)] || PRESET_ARTISTS[0];
        }
      }
      if (!plan.homeOutreach.includes("social_appeal")) plan.homeOutreach.push("social_appeal");
    } else if (r > 0.55) {
      if (!plan.showActivities.includes("banners_tifo")) plan.showActivities.push("banners_tifo");
      if (r > 0.78 && !plan.showActivities.includes("lights_pyro")) plan.showActivities.push("lights_pyro");
      if (!plan.homeOutreach.includes("social_appeal")) plan.homeOutreach.push("social_appeal");
    }
    if (!existing) {
      const priceFactor = r < 0.35 ? 0.9 : r > 0.75 ? 1.15 : 1.0;
      plan.homeTicketPriceRub = Math.max(150, Math.round((defPrice * priceFactor) / 50) * 50);
      plan.awayResalePriceRub = plan.homeTicketPriceRub;
    }
  }

  if (!plan.awayConfiguredByClub && !aOwned && !plan.settled && (isDerby || motInfo.isMatchOfTheTour || ctx.isFinalMatch(f))) {
    const rAway = seededRandFromStr(`ai_away:${f.id}:${f.away}`);
    if (rAway > 0.4 && plan.awayBuyoutPct === 0) {
      plan.awayBuyoutPct = 100;
      plan.awayPaymentGuarantee = false;
      plan.awayResalePriceRub = Math.round((plan.homeTicketPriceRub * 0.5) / 50) * 50;
      if (!plan.awayOutreach.includes("fan_buses")) plan.awayOutreach.push("fan_buses");
    }
  }

  // Enforce fixed league quotas; friendly matches keep club-chosen 0..50% quota
  if (comp === "friendly" && !(f?.neutralField || ctx.isFinalMatch(f))) {
    const rawPct = plan.homeQuotaChoicePct ?? 10;
    plan.homeQuotaChoicePct = clamp(Math.round(Number.isFinite(Number(rawPct)) ? Number(rawPct) : 10), 0, 50);
  } else {
    plan.homeQuotaChoicePct = comp === "rpl" ? 7 : 10;
  }
  plan.awayPaymentGuarantee = false;
  plan.customShowBudgetRub = clamp(Math.round(Number(plan.customShowBudgetRub || 0)), 0, 25_000_000);
  plan.customOutreachBudgetRub = clamp(Math.round(Number(plan.customOutreachBudgetRub || 0)), 0, 10_000_000);
  plan.customAwayBudgetRub = clamp(Math.round(Number(plan.customAwayBudgetRub || 0)), 0, 10_000_000);

  // Mandatory "Матч тура" activities rule!
  // Satisfied by either user-authored custom show program OR legacy show activities; if skipped before kickoff, auto-enforce base package.
  const hasCustomMotShow = String(plan.customShowText || "").trim().length >= 18 &&
    (Number(plan.customShowBudgetRub || 0) >= 150_000 || plan.showActivities.length >= 1 || String(plan.customOutreachText || "").trim().length >= 15);
  if (opts?.autoEnforceMot && motInfo.isMatchOfTheTour && !hasCustomMotShow) {
    const currentActCount = plan.showActivities.length + (plan.homeOutreach.length > 0 ? 1 : 0);
    if (plan.showActivities.length < 2 || currentActCount < 2) {
      if (!plan.showActivities.includes("banners_tifo")) plan.showActivities.push("banners_tifo");
      if (!plan.showActivities.includes("lights_pyro")) plan.showActivities.push("lights_pyro");
      if ((comp === "rpl" || comp === "cup" || comp === "supercup") && !plan.showActivities.includes("star_concert")) {
        plan.showActivities.push("star_concert");
        if (!plan.starArtistName) {
          const rMot = seededRandFromStr(`mot_artist:${f.id}`);
          plan.starArtistName = PRESET_ARTISTS[Math.floor(rMot * PRESET_ARTISTS.length)] || PRESET_ARTISTS[0];
        }
      }
      if (!plan.homeOutreach.includes("social_appeal")) {
        plan.homeOutreach.push("social_appeal");
      }
      plan.autoActivatedMotShow = true;
    }
  }

  // Allow full club-set average ticket price 1..100000 RUB (~0.01..952 EUR) and resale price <= homeTicketPriceRub
  plan.homeTicketPriceRub = clamp(Math.round(Number(plan.homeTicketPriceRub ?? defPrice)), 1, 100_000);
  if (plan.awayBuyoutPct > 0) {
    plan.awayResalePriceRub = clamp(Math.round(Number(plan.awayResalePriceRub ?? plan.homeTicketPriceRub)), 0, plan.homeTicketPriceRub);
  } else {
    plan.awayResalePriceRub = plan.homeTicketPriceRub;
  }

  if (opts?.persist) {
    db.stadiumMatchPlans[f.id] = plan;
  }
  return plan;
}

export function getTeamHomeScheduleCounts(ctx: StadiumActivitiesServerContext, teamId: string, season?: string) {
  const db = ctx.getDb();
  const curSeason = String(season || ctx.S());
  const teamObj = ctx.team(teamId);
  const comp = String(teamObj?.comp || "rpl").toLowerCase();
  const homeLeagueFixtures = (db.fixtures || []).filter(
    (fx: any) =>
      fx &&
      !fx.tech &&
      !ctx.isIntraSquad(fx) &&
      fx.home === teamId &&
      String(fx.comp || "").toLowerCase() === comp &&
      (!fx.season || String(fx.season) === curSeason)
  );
  const homeCupFixtures = (db.fixtures || []).filter(
    (fx: any) =>
      fx &&
      !fx.tech &&
      !ctx.isIntraSquad(fx) &&
      !fx.neutralField &&
      !ctx.isFinalMatch(fx) &&
      fx.home === teamId &&
      String(fx.comp || "").toLowerCase() === "cup" &&
      (!fx.season || String(fx.season) === curSeason)
  );
  const fallbackLeagueTotal = comp === "rpl" ? 15 : comp === "fnl" ? 17 : 10;
  const totalHomeLeague = homeLeagueFixtures.length > 0 ? homeLeagueFixtures.length : fallbackLeagueTotal;
  const remainingHomeLeague = homeLeagueFixtures.length > 0
    ? homeLeagueFixtures.filter((fx: any) => fx.status === "scheduled").length
    : fallbackLeagueTotal;
  const remainingHomeCup = homeCupFixtures.filter((fx: any) => fx.status === "scheduled").length;
  return {
    comp,
    season: curSeason,
    totalHomeLeague,
    remainingHomeLeague,
    remainingHomeCup,
  };
}

export function isSeasonTicketEvaluated(campaign: SeasonTicketCampaignRecord | null | undefined): boolean {
  if (!campaign || !campaign.launched) return false;
  if (campaign.status === "pending") return false;
  if (campaign.status === "evaluated") return true;
  return Number(campaign.soldCount || 0) > 0;
}

export function getClubSeasonTicketCampaign(
  ctx: StadiumActivitiesServerContext,
  teamId: string,
  season?: string
): SeasonTicketCampaignRecord | null {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const s = String(season || ctx.S());
  const key = `${s}:${teamId}`;
  const rec = db.clubSeasonTickets[key] || null;
  return rec && rec.launched ? rec : null;
}

export function doesSeasonTicketCoverFixture(campaign: SeasonTicketCampaignRecord | null, f: any, isFinal: boolean): boolean {
  if (!isSeasonTicketEvaluated(campaign) || !campaign || campaign.soldCount <= 0 || !f) return false;
  if (f.home !== campaign.teamId) return false;
  if (f.neutralField || isFinal) return false;
  if (f.season && String(f.season) !== String(campaign.season)) return false;
  const fxComp = String(f.comp || "").toLowerCase();
  const campComp = String(campaign.comp || "").toLowerCase();
  if (fxComp === campComp) return true;
  if (campaign.includeCup && fxComp === "cup") return true;
  return false;
}

export function getRplSeasonWindowInfo(ctx: StadiumActivitiesServerContext, season?: string, nowMs = Date.now()) {
  const db = ctx.getDb();
  const curSeason = String(season || ctx.S());
  const rplFixtures = (db.fixtures || [])
    .filter(
      (fx: any) =>
        fx &&
        !fx.tech &&
        !ctx.isIntraSquad(fx) &&
        String(fx.comp || "").toLowerCase() === "rpl" &&
        (!fx.season || String(fx.season) === curSeason)
    )
    .sort((a: any, b: any) => {
      const ta = ctx.realAt(a).getTime();
      const tb = ctx.realAt(b).getTime();
      if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb;
      return Number(a.round || 999) - Number(b.round || 999);
    });

  const firstFx = rplFixtures[0] || null;
  const anyStartedOrDone = rplFixtures.some((fx: any) => fx.status && fx.status !== "scheduled");
  const hasValidDate = firstFx && /^\d{4}-\d{2}-\d{2}$/.test(String(firstFx.realDate || "").trim());
  const firstKickoffMs = firstFx && hasValidDate ? ctx.realAt(firstFx).getTime() : NaN;
  const firstKickoffPassed = Number.isFinite(firstKickoffMs) ? nowMs >= firstKickoffMs : false;
  const rplWindowClosed = anyStartedOrDone || firstKickoffPassed;

  const firstRplLabel = firstFx ? `${ctx.tn(firstFx.home)} — ${ctx.tn(firstFx.away)}` : "";
  const firstRplDate = firstFx ? String(firstFx.realDate || firstFx.date || "") : "";
  const firstRplTime = firstFx ? String(firstFx.realTime || firstFx.time || "") : "";

  let reason = "";
  if (anyStartedOrDone) {
    reason = `Настройка сезонных абонементов закрыта: первый матч РПЛ сезона ${curSeason} уже начался или сыгран.`;
  } else if (firstKickoffPassed) {
    reason = `Настройка сезонных абонементов закрыта: время начала первого матча РПЛ сезона ${curSeason} уже наступило.`;
  }

  return {
    rplWindowClosed,
    reason,
    firstRplLabel,
    firstRplDate,
    firstRplTime,
    firstRplRound: firstFx ? Number(firstFx.round || 1) : 1,
    totalRplFixtures: rplFixtures.length,
  };
}

export function getClubSeasonTicketState(ctx: StadiumActivitiesServerContext, teamId: string) {
  const teamObj = ctx.team(teamId);
  if (!teamObj) return null;
  const sched = getTeamHomeScheduleCounts(ctx, teamId);
  const st = ctx.findStadiumForTeam(teamObj);
  const capacity = Math.max(500, Math.round(Number(st?.capacity || (sched.comp === "rpl" ? 22000 : sched.comp === "fnl" ? 11000 : 4500))));
  const awayPct = sched.comp === "rpl" ? 7 : 10;
  const homeQuotaSeats = Math.max(100, capacity - Math.max(40, Math.round(capacity * (awayPct / 100))));
  const fairSinglePriceRub = getDefaultTicketPriceRub(sched.comp, sched.comp);
  const matchesForAnchor = Math.max(1, sched.remainingHomeLeague > 0 ? sched.remainingHomeLeague : sched.totalHomeLeague);
  const fairPassAnchorRub = Math.max(300, Math.round((fairSinglePriceRub * matchesForAnchor * 0.72) / 100) * 100);
  const baseOrgPerMatchRub = getBaseMatchOrgCostRub(sched.comp, sched.comp, capacity);
  const activeCampaign = getClubSeasonTicketCampaign(ctx, teamId, sched.season);
  const rplWin = getRplSeasonWindowInfo(ctx, sched.season);
  const evaluated = isSeasonTicketEvaluated(activeCampaign);
  const status: "open" | "pending" | "evaluated" = activeCampaign ? (evaluated ? "evaluated" : "pending") : "open";

  return {
    teamId,
    season: sched.season,
    comp: sched.comp,
    capacity,
    homeQuotaSeats,
    maxAllowedQuotaPct: 55,
    totalHomeLeagueMatches: sched.totalHomeLeague,
    remainingHomeLeagueMatches: sched.remainingHomeLeague,
    remainingHomeCupMatches: sched.remainingHomeCup,
    fairSinglePriceRub,
    fairPassAnchorRub,
    baseOrgPerMatchRub,
    launched: !!activeCampaign,
    evaluated,
    status,
    canLaunch: !activeCampaign && !rplWin.rplWindowClosed,
    rplWindowClosed: rplWin.rplWindowClosed,
    rplWindowReason: rplWin.reason,
    firstRplMatchLabel: rplWin.firstRplLabel,
    firstRplMatchDate: rplWin.firstRplDate,
    firstRplMatchTime: rplWin.firstRplTime,
    onePerSeasonLimit: true,
    freeMatchdayTickets: true,
    campaign: activeCampaign,
  };
}

export function getAdminSeasonTicketsOverview(ctx: StadiumActivitiesServerContext, season?: string) {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const curSeason = String(season || ctx.S());
  const rplWin = getRplSeasonWindowInfo(ctx, curSeason);

  const items = (Object.values(db.clubSeasonTickets || {}) as SeasonTicketCampaignRecord[])
    .filter((c) => c && c.launched && String(c.season || "") === curSeason)
    .map((c) => {
      const tObj = ctx.team(c.teamId);
      const stObj = tObj ? ctx.findStadiumForTeam(tObj) : null;
      const evaluated = isSeasonTicketEvaluated(c);
      const itemStatus: "pending" | "evaluated" = evaluated ? "evaluated" : "pending";
      return {
        ...c,
        status: itemStatus,
        isEvaluated: evaluated,
        teamName: tObj?.name || c.teamId,
        teamLogo: ctx.teamLogo(c.teamId),
        compName: ctx.compName(c.comp || tObj?.comp || "rpl"),
        stadiumName: stObj?.name || tObj?.stadium || "Домашняя арена",
      };
    })
    .sort((a, b) => {
      if (a.isEvaluated !== b.isEvaluated) return a.isEvaluated ? 1 : -1;
      if (b.soldCount !== a.soldCount) return b.soldCount - a.soldCount;
      return String(a.teamName).localeCompare(String(b.teamName), "ru");
    });

  const pendingCount = items.filter((x) => !x.isEvaluated).length;
  const evaluatedCount = items.filter((x) => x.isEvaluated).length;
  const totalSoldCount = items.reduce((s, x) => s + (x.isEvaluated ? Number(x.soldCount || 0) : 0), 0);
  const totalGrossRevenueRub = items.reduce((s, x) => s + (x.isEvaluated ? Number(x.grossRevenueRub || 0) : 0), 0);

  return {
    season: curSeason,
    pendingCount,
    evaluatedCount,
    totalSubmitted: items.length,
    totalSoldCount,
    totalGrossRevenueRub,
    totalGrossRevenueEur: rubToEur(totalGrossRevenueRub),
    rplWindowClosed: rplWin.rplWindowClosed,
    firstRplMatchLabel: rplWin.firstRplLabel,
    firstRplMatchDate: rplWin.firstRplDate,
    firstRplMatchTime: rplWin.firstRplTime,
    items,
  };
}

export async function evaluateSeasonTicketDemand(
  ctx: StadiumActivitiesServerContext,
  teamId: string,
  params: { priceRub: number; quotaPct: number; includeCup: boolean; fairPassAnchorRub?: number; homeLeagueMatchesCount?: number }
) {
  const state = getClubSeasonTicketState(ctx, teamId);
  if (!state) return null;
  const teamObj = ctx.team(teamId);
  const st = ctx.findStadiumForTeam(teamObj);
  const quotaPct = clamp(Math.round(Number(params.quotaPct ?? 25)), 5, state.maxAllowedQuotaPct || 55);
  const maxQuotaSeats = Math.max(10, Math.round(state.homeQuotaSeats * (quotaPct / 100)));
  const baseAnchor = Number(params.fairPassAnchorRub || state.fairPassAnchorRub || 15000);
  const cupBoostAnchor = params.includeCup && state.remainingHomeCupMatches > 0 ? 1.12 : 1.0;
  const effectiveAnchor = Math.max(200, baseAnchor * cupBoostAnchor);
  const priceRub = clamp(Math.round(Number(params.priceRub || effectiveAnchor)), 1, 500_000);
  const ratio = priceRub / effectiveAnchor;

  // Loyalty base from league tier + People's Rating (community goodwill) + cup bonus
  const fan = ensureClubFanRating(ctx, teamId);
  const communityBoost = clamp((Number(fan?.fanPoints || 35) - 35) / 180, 0, 0.22);
  const compBaseFill =
    state.comp === "rpl" ? 0.68 : state.comp === "fnl" ? 0.48 : state.comp === "2la_gold" || state.comp === "2la_silver" ? 0.34 : 0.42;
  const cupBonus = params.includeCup ? 0.08 : 0;

  let demandSummary = "";
  let audienceNote = "";

  if (!ctx.hasLLM?.() || !ctx.llmJSON || !ctx.aiCtxRun) {
    throw Object.assign(new Error("ИИ сейчас недоступен: не настроены ключи нейросети, расчёт спроса на абонементы временно невозможен."), {
      status: 503,
      noLLM: true
    });
  }

  let soldCount = 0;
  const evalSource: "ai" = "ai";
  let aiSuccess = false;

  const standRows = ctx.table(state.comp);
  const tablePos = Array.isArray(standRows) ? standRows.findIndex((r: any) => r?.id === teamId || r?.teamId === teamId) + 1 : 0;
  const teamPlayers = (ctx.playersOfTeam?.(teamId) || [])
    .slice()
    .sort((a: any, b: any) => Number(b?.ovr || b?.rating || 0) - Number(a?.ovr || a?.rating || 0))
    .slice(0, 4)
    .map((p: any) => `${p.name} (${Math.round(Number(p.ovr || p.rating || 70))})`);
  const homeMatchesCnt = Math.max(1, state.remainingHomeLeagueMatches || state.totalHomeLeagueMatches);

  const sys =
    "Ты коммерческий директор и аналитик посещаемости российского футбольного клуба. Твоя задача — реалистично рассчитать, сколько человек купили сезонный абонемент перед первым матчем РПЛ. Правила мира: абонемент настраивается 1 раз за сезон до старта РПЛ; те, кто купил абонемент, обычно приходят на домашние матчи с явкой 88–95% (кто-то может заболеть, не успеть по делам или пропустить не самый яркий матч), а билеты на домашние игры для них бесплатные (0 ₽).";

  const user = JSON.stringify({
    club: {
      name: teamObj?.name || teamId,
      city: teamObj?.city || "",
      league: ctx.compName(state.comp),
      season: state.season,
      stadium: st?.name || teamObj?.stadium || "Домашняя арена",
      capacity: state.capacity,
      homeQuotaSeats: state.homeQuotaSeats,
      teamRating: Math.round(Number(teamObj?.ovr || teamObj?.rating || 72)),
      clubReputation: Math.round(Number(teamObj?.reputation || 65)),
      tablePosition: tablePos > 0 ? tablePos : null,
      peoplesRating: Math.round(Number(fan?.fanPoints || 35)),
      peoplesRatingTrend: fan?.trendLabel || "",
      keyPlayers: teamPlayers,
      favoritePlayerFace: (() => {
        const rawFav = ctx.getDb?.()?.clubFavoritePlayers?.[teamId];
        const list = Array.isArray(rawFav?.items) ? rawFav.items : (rawFav?.playerName ? [rawFav] : []);
        const names = list.map((x: any) => x?.playerName).filter(Boolean);
        return names.length
          ? `${names.join(", ")} (лицо клуба и любимчик гендиректора)`
          : null;
      })(),
    },
    offer: {
      priceRub,
      priceEur: rubToEur(priceRub),
      perMatchEquivalentRub: Math.round(priceRub / homeMatchesCnt),
      fairSeasonAnchorRub: Math.round(effectiveAnchor),
      fairSingleTicketRub: state.fairSinglePriceRub,
      priceToMarketRatio: Number(ratio.toFixed(2)),
      quotaPct,
      maxQuotaSeats,
      homeLeagueMatchesCount: homeMatchesCnt,
      includeCup: !!params.includeCup,
      remainingHomeCupMatches: state.remainingHomeCupMatches,
    },
    guidance: [
      "Если цена символическая (до 15% от ориентира, например ~1 € / 105 ₽), квоту раскупают почти полностью (92–100% от maxQuotaSeats).",
      "Если цена ниже ориентира на 20–50%, спрос высокий (65–95% от квоты в зависимости от популярности клуба и Народного рейтинга).",
      "Если цена около рыночного ориентира, продаётся реалистичная доля квоты (35–75% с учётом города, рейтинга клуба, состава и включения Кубка).",
      "Если цена сильно завышена (в 2–4 раза выше ориентира), покупают мало (5–25% от квоты). При заградительной цене (в 5+ раз выше ориентира) покупают буквально единицы (1–6 чел.).",
      "Обычно на домашние матчи приходят 88–95% владельцев абонементов (часть может пропустить игру из-за болезни, срочных планов или невысокого интереса к конкретному сопернику), билеты на каждый матч для них бесплатные (0 ₽).",
    ],
    instruction:
      'Верни строго JSON: {"soldCount": целое от 1 до ' +
      maxQuotaSeats +
      ', "demandSummary": "2–3 живых предложения на русском языке о том, сколько болельщиков купили абонемент, как город и фанаты отреагировали на цену и квоту", "audienceNote": "1 короткая фраза о составе и верности владельцев абонементов"}',
  });

  const aiRes = await ctx.aiCtxRun(() =>
    ctx.llmJSON!(sys, user, { json: true, task: "season_tickets", temp: 0.58, max: 650 })
  );

  if (aiRes && typeof aiRes === "object") {
    const rawSold = Number(aiRes.soldCount ?? aiRes.sold_count ?? aiRes.buyers ?? aiRes.count);
    if (Number.isFinite(rawSold) && rawSold >= 0) {
      let calibrated = clamp(Math.round(rawSold), 1, maxQuotaSeats);
      if (ratio <= 0.15) {
        calibrated = clamp(calibrated, Math.round(maxQuotaSeats * 0.9), maxQuotaSeats);
      } else if (ratio > 5.0) {
        calibrated = clamp(calibrated, 1, Math.min(maxQuotaSeats, 8));
      }
      soldCount = calibrated;
      aiSuccess = true;
    }
    const aiSummary = String(aiRes.demandSummary ?? aiRes.demand_summary ?? aiRes.summary ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 360);
    if (aiSummary.length >= 16) {
      demandSummary = aiSummary;
    }
    const aiAudience = String(aiRes.audienceNote ?? aiRes.audience_note ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 180);
    if (aiAudience.length >= 8) {
      audienceNote = aiAudience;
    }
  }

  if (!aiSuccess || demandSummary.length < 16) {
    throw Object.assign(new Error("ИИ сейчас недоступен: не удалось получить осмысленный расчёт спроса на абонементы."), {
      status: 503
    });
  }

  const grossRevenueRub = soldCount * priceRub;

  return {
    maxQuotaSeats,
    soldCount,
    grossRevenueRub,
    grossRevenueEur: rubToEur(grossRevenueRub),
    demandSummary,
    audienceNote,
    evalSource,
  };
}

/**
 * Realistic price-elasticity bounds for walk-up single-ticket spectators.
 * Very high ticket prices (e.g. 5x..30x above fair anchor) collapse walk-up buyers to literally 2..15 people.
 */
export function computePriceDemandBounds(
  priceRub: number,
  fairAnchorRub: number,
  walkUpHomeMaxSeats: number,
  awayQuotaSeats: number,
  awayBoughtSeats: number,
  awayResalePriceRub: number
) {
  const anchor = Math.max(100, Number(fairAnchorRub || 1000));
  const ratio = Math.max(0.01, Number(priceRub || anchor) / anchor);

  let maxWalkUpHome = walkUpHomeMaxSeats;
  let minWalkUpHome = 0;

  if (ratio <= 0.35) {
    // Ultra-cheap / 1 EUR dumping -> almost full arena of eager fans
    minWalkUpHome = Math.round(walkUpHomeMaxSeats * 0.78);
    maxWalkUpHome = walkUpHomeMaxSeats;
  } else if (ratio <= 0.75) {
    minWalkUpHome = Math.round(walkUpHomeMaxSeats * 0.45);
    maxWalkUpHome = walkUpHomeMaxSeats;
  } else if (ratio <= 1.35) {
    maxWalkUpHome = walkUpHomeMaxSeats;
  } else if (ratio < 8.5) {
    const capFrac = clamp(Math.pow(1.35 / ratio, 2.35), 0.002, 1);
    maxWalkUpHome = Math.max(2, Math.round(walkUpHomeMaxSeats * capFrac));
  } else {
    // Extremely high price -> literally a couple of people ("пару человек")
    maxWalkUpHome = clamp(Math.round(14 * Math.pow(8.5 / ratio, 1.3)), 2, 14);
  }

  // Direct away fans also refuse absurd ticket prices (unless away club bought out & subsidized resale)
  const rawAwayDirectLeft = Math.max(0, awayQuotaSeats - awayBoughtSeats);
  let maxAwayDirect = rawAwayDirectLeft;
  if (rawAwayDirectLeft <= 0) {
    maxAwayDirect = 0;
  } else if (ratio >= 8.5) {
    maxAwayDirect = clamp(Math.round(3 * Math.pow(8.5 / ratio, 1.2)), 0, Math.min(2, rawAwayDirectLeft));
  } else if (ratio > 1.35) {
    const awayFrac = clamp(Math.pow(1.35 / ratio, 2.35), 0.005, 1);
    maxAwayDirect = Math.min(rawAwayDirectLeft, Math.max(1, Math.round(rawAwayDirectLeft * awayFrac)));
  }

  let maxAwayBoughtTurnout = awayBoughtSeats;
  if (awayBoughtSeats > 0) {
    const awayResaleRatio = awayResalePriceRub / anchor;
    if (awayResaleRatio >= 8.5) {
      maxAwayBoughtTurnout = Math.min(awayBoughtSeats, 2);
    } else if (awayResaleRatio > 1.45) {
      maxAwayBoughtTurnout = Math.max(1, Math.round(awayBoughtSeats * clamp(Math.pow(1.45 / awayResaleRatio, 2.1), 0.01, 1)));
    }
  }

  return {
    ratio,
    minWalkUpHome: Math.min(minWalkUpHome, maxWalkUpHome),
    maxWalkUpHome,
    maxAwayDirect,
    maxAwayTotal: Math.min(awayQuotaSeats, maxAwayBoughtTurnout + maxAwayDirect),
  };
}

export function computePreMatchPlanCosts(
  ctx: StadiumActivitiesServerContext,
  f: any,
  planInput?: StadiumMatchPlanRecord | null
) {
  const plan = planInput || getOrBuildDefaultPlan(ctx, f);
  const comp = String(f?.comp || "rpl").toLowerCase();
  const hTeam = ctx.team(f.home);
  const aTeam = ctx.team(f.away);
  const hComp = String(hTeam?.comp || comp).toLowerCase();
  const aComp = String(aTeam?.comp || comp).toLowerCase();
  const capacity = resolveFixtureCapacity(ctx, f);
  const quotaRule = resolveFixtureQuotaRule(ctx, f, plan);
  const motInfo = ctx.getMatchOfTheTourInfo(f);
  const isNeutral = !!(f?.neutralField || ctx.isFinalMatch(f));

  const awayQuotaSeats = isNeutral
    ? Math.floor(capacity * 0.5)
    : quotaRule.effectiveAwayQuotaPct <= 0
      ? 0
      : Math.max(40, Math.round(capacity * (quotaRule.effectiveAwayQuotaPct / 100)));
  const homeQuotaSeats = Math.max(100, capacity - awayQuotaSeats);

  const fairAnchor = getDefaultTicketPriceRub(comp, hComp);
  const price = clamp(Math.round(Number(plan.homeTicketPriceRub ?? fairAnchor)), 1, 100_000);
  const priceRatio = price / Math.max(100, fairAnchor);

  let priceFairnessLabel = "Рыночная цена";
  if (priceRatio <= 0.16) priceFairnessLabel = "Убыточный демпинг (ниже себестоимости)";
  else if (priceRatio <= 0.65) priceFairnessLabel = "Очень доступная цена";
  else if (priceRatio <= 0.9) priceFairnessLabel = "Дружелюбная цена";
  else if (priceRatio <= 1.2) priceFairnessLabel = "Стандартная цена";
  else if (priceRatio <= 1.75) priceFairnessLabel = "Повышенная цена";
  else if (priceRatio <= 3.5) priceFairnessLabel = "Завышенная цена";
  else if (priceRatio <= 8.0) priceFairnessLabel = "Очень высокая (низкий спрос)";
  else priceFairnessLabel = "Заградительная цена (придут единицы)";

  const homeBaseOrgCostRub = getBaseMatchOrgCostRub(comp, hComp, capacity);

  const stCamp = getClubSeasonTicketCampaign(ctx, f.home, f.season || ctx.S());
  const stApplies = doesSeasonTicketCoverFixture(stCamp, f, ctx.isFinalMatch(f));
  const seasonPassHolders = stApplies && stCamp ? Math.min(homeQuotaSeats, stCamp.soldCount) : 0;

  let legacyShowCostRub = 0;
  for (const actId of plan.showActivities || []) {
    const item = SHOW_ACTIVITY_CATALOG.find((x) => x.id === actId);
    if (item) legacyShowCostRub += getActivityCostRub(item, comp, hComp);
  }
  const customShowBudgetRub = clamp(Math.round(Number(plan.customShowBudgetRub || 0)), 0, 25_000_000);
  const homeShowCostRub = legacyShowCostRub + customShowBudgetRub;

  let legacyHomeOutreachCostRub = 0;
  for (const oId of plan.homeOutreach || []) {
    const item = FAN_OUTREACH_CATALOG.find((x) => x.id === oId);
    if (item) legacyHomeOutreachCostRub += getActivityCostRub(item, comp, hComp);
  }
  const customOutreachBudgetRub = clamp(Math.round(Number(plan.customOutreachBudgetRub || 0)), 0, 10_000_000);
  const homeOutreachCostRub = legacyHomeOutreachCostRub + customOutreachBudgetRub;

  let legacyAwayOutreachCostRub = 0;
  for (const oId of plan.awayOutreach || []) {
    const item = FAN_OUTREACH_CATALOG.find((x) => x.id === oId);
    if (item) legacyAwayOutreachCostRub += getActivityCostRub(item, comp, aComp);
  }
  const customAwayBudgetRub = clamp(Math.round(Number(plan.customAwayBudgetRub || 0)), 0, 10_000_000);
  const awayOutreachCostRub = legacyAwayOutreachCostRub + customAwayBudgetRub;

  const awayBuyoutPct = awayQuotaSeats > 0 ? clamp(Math.round(Number(plan.awayBuyoutPct || 0)), 0, 100) : 0;
  const awayBoughtSeats = Math.round(awayQuotaSeats * (awayBuyoutPct / 100));
  const awayResale = awayBoughtSeats > 0 ? clamp(Math.round(Number(plan.awayResalePriceRub ?? price)), 0, price) : price;
  const awayBuyoutGrossRub = awayBoughtSeats * price;

  const hasCustomShow = String(plan.customShowText || "").trim().length >= 18;
  const hasCustomOut = String(plan.customOutreachText || "").trim().length >= 15;
  const hasCustomAway = String(plan.customAwayPlanText || "").trim().length >= 15;

  const activeShowCount = (plan.showActivities || []).length + (hasCustomShow ? 1 : 0);
  const outreachCountHome = (plan.homeOutreach || []).length + (hasCustomOut ? 1 : 0);
  const outreachCountAway = (plan.awayOutreach || []).length + (hasCustomAway ? 1 : 0);

  const motCompliant =
    !motInfo.isMatchOfTheTour ||
    (hasCustomShow && (customShowBudgetRub >= 150_000 || (plan.showActivities || []).length >= 1 || hasCustomOut)) ||
    (plan.showActivities || []).length >= 2 ||
    ((plan.showActivities || []).length >= 1 && outreachCountHome >= 1);
  const motMissingCount = motInfo.isMatchOfTheTour ? (motCompliant ? 0 : Math.max(1, 2 - activeShowCount)) : 0;

  return {
    capacity,
    homeQuotaSeats,
    awayQuotaSeats,
    homeTicketPriceRub: price,
    fairAnchorRub: fairAnchor,
    awayResalePriceRub: awayResale,
    awayBuyoutPct,
    awayBoughtSeats,
    seasonPassHolders,
    homeBaseOrgCostRub,
    homeShowCostRub,
    homeOutreachCostRub,
    awayBuyoutGrossRub,
    awayOutreachCostRub,
    showCount: activeShowCount,
    outreachCountHome,
    outreachCountAway,
    isMatchOfTheTour: motInfo.isMatchOfTheTour,
    motCompliant,
    motMissingCount,
    priceFairnessLabel,
    quotaRule,
  };
}

function estimateSeasonPassTurnout(ctx: StadiumActivitiesServerContext, f: any, seasonPassHolders: number, isMatchOfTour: boolean): number {
  if (seasonPassHolders <= 0) return 0;
  const db = ctx.getDb();
  const dv = db?.derbies?.find(
    (d: any) => (d.a === f.home && d.b === f.away) || (d.a === f.away && d.b === f.home)
  );
  const isDerby = !!(dv && !dv.principled);
  const r = seededRandFromStr(`st_turnout:${f.id}:${f.home}`);
  // Обычно приходят 88–95% владельцев (кто-то может заболеть, иметь срочные планы или пропустить рядовой матч)
  const baseRate = isMatchOfTour || isDerby || ctx.isFinalMatch(f)
    ? 0.92 + r * 0.03   // 92%–95% на топ-матчах / дерби
    : 0.88 + r * 0.04;  // 88%–92% на рядовых матчах
  const rate = clamp(baseRate, 0.88, 0.95);
  return clamp(Math.round(seasonPassHolders * rate), 1, Math.round(seasonPassHolders));
}

export function previewMatchdayAttendance(
  ctx: StadiumActivitiesServerContext,
  f: any,
  planInput?: StadiumMatchPlanRecord | null
): MatchdayAttendanceForecast {
  const plan = planInput || getOrBuildDefaultPlan(ctx, f);
  const base = computePreMatchPlanCosts(ctx, f, plan);
  const evalRec = plan.aiEval || null;

  const seasonPassAttendees = Math.min(
    base.homeQuotaSeats,
    estimateSeasonPassTurnout(ctx, f, base.seasonPassHolders, base.isMatchOfTheTour)
  );
  const homeFans = evalRec
    ? Math.max(seasonPassAttendees, clamp(evalRec.homeFans, 0, base.homeQuotaSeats))
    : seasonPassAttendees;
  const awayFans = evalRec ? clamp(evalRec.awayFans, 0, base.awayQuotaSeats) : 0;
  const totalAttendance = homeFans + awayFans;
  const fillPct = base.capacity > 0 ? Math.min(100, Math.round((totalAttendance / base.capacity) * 100)) : 0;

  const walkUpHomeFans = Math.max(0, homeFans - seasonPassAttendees);

  const awayBoughtSoldSeats = Math.min(awayFans, base.awayBoughtSeats);
  const awayDirectSoldSeats = Math.max(0, awayFans - base.awayBoughtSeats);
  // Владельцы абонементов заходят бесплатно (0 ₽), платят только покупатели разовых билетов и гостевой сектор
  const homeGateRevenueRub =
    walkUpHomeFans * base.homeTicketPriceRub +
    base.awayBoughtSeats * base.homeTicketPriceRub +
    awayDirectSoldSeats * base.homeTicketPriceRub;

  const homeNetRub = homeGateRevenueRub - base.homeBaseOrgCostRub - base.homeShowCostRub - base.homeOutreachCostRub;
  const awayResaleRecoupRub = awayBoughtSoldSeats * base.awayResalePriceRub;
  const awayNetRub = awayResaleRecoupRub - base.awayBuyoutGrossRub - base.awayOutreachCostRub;

  return {
    capacity: base.capacity,
    homeQuotaSeats: base.homeQuotaSeats,
    awayQuotaSeats: base.awayQuotaSeats,
    homeFans,
    awayFans,
    totalAttendance,
    fillPct,
    homeTicketPriceRub: base.homeTicketPriceRub,
    fairAnchorRub: base.fairAnchorRub,
    awayResalePriceRub: base.awayResalePriceRub,
    awayBuyoutPct: base.awayBuyoutPct,
    awayBoughtSeats: base.awayBoughtSeats,
    awayBoughtSoldSeats,
    awayDirectSoldSeats,
    seasonPassHolders: base.seasonPassHolders,
    seasonPassAttendees,
    walkUpHomeFans,
    homeGateRevenueRub,
    homeBaseOrgCostRub: base.homeBaseOrgCostRub,
    homeShowCostRub: base.homeShowCostRub,
    homeOutreachCostRub: base.homeOutreachCostRub,
    homeNetRub,
    homeNetEur: rubToEur(homeNetRub),
    awayBuyoutGrossRub: base.awayBuyoutGrossRub,
    awayResaleRecoupRub,
    awayOutreachCostRub: base.awayOutreachCostRub,
    awayNetRub,
    awayNetEur: rubToEur(awayNetRub),
    showCount: base.showCount,
    outreachCountHome: base.outreachCountHome,
    outreachCountAway: base.outreachCountAway,
    isMatchOfTheTour: base.isMatchOfTheTour,
    motCompliant: base.motCompliant,
    motMissingCount: base.motMissingCount,
    homeSupportScore: 0,
    awaySupportScore: 0,
    atmosphereLabel: evalRec?.atmosphereSummary || "Посещаемость и атмосферу определит симуляция матча",
    priceFairnessLabel: base.priceFairnessLabel,
    quotaRule: base.quotaRule,
  };
}

export function saveFixtureStadiumAiEvalFromMatch(
  ctx: StadiumActivitiesServerContext,
  f: any,
  rawEval: any
): StadiumAiEvalRecord | null {
  if (!f || ctx.isIntraSquad(f) || !rawEval || typeof rawEval !== "object") return null;
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const plan = getOrBuildDefaultPlan(ctx, f, { persist: true, autoEnforceMot: true });
  const base = computePreMatchPlanCosts(ctx, f, plan);

  const rawTotal = Number(rawEval.totalAttendance ?? rawEval.total_attendance ?? rawEval.attendance);
  const rawAway = Number(rawEval.awayFans ?? rawEval.away_fans ?? rawEval.awayAttendance);
  if (!Number.isFinite(rawTotal) || rawTotal < 0) return null;

  const seasonPassAttendees = Math.min(
    base.homeQuotaSeats,
    estimateSeasonPassTurnout(ctx, f, base.seasonPassHolders, base.isMatchOfTheTour)
  );
  const walkUpSeatsLeft = Math.max(0, base.homeQuotaSeats - seasonPassAttendees);
  const bounds = computePriceDemandBounds(
    base.homeTicketPriceRub,
    base.fairAnchorRub,
    walkUpSeatsLeft,
    base.awayQuotaSeats,
    base.awayBoughtSeats,
    base.awayResalePriceRub
  );

  const clampedTotal = clamp(Math.round(rawTotal), 0, base.capacity);
  const rawAwayVal = Number.isFinite(rawAway) && rawAway >= 0
    ? Math.round(rawAway)
    : Math.round(Math.min(base.awayQuotaSeats, clampedTotal * 0.06));
  const awayFans = clamp(rawAwayVal, 0, Math.min(base.awayQuotaSeats, bounds.maxAwayTotal, clampedTotal));

  const rawHomeVal = Math.max(0, clampedTotal - awayFans);
  // Enforce walk-up price elasticity while preserving already-paid season-ticket turnout
  const walkUpRaw = Math.max(0, rawHomeVal - seasonPassAttendees);
  const walkUpClamped = clamp(walkUpRaw, bounds.minWalkUpHome, bounds.maxWalkUpHome);
  const homeFans = clamp(seasonPassAttendees + walkUpClamped, 0, base.homeQuotaSeats);
  const totalAttendance = homeFans + awayFans;

  const cleanText = (v: any, maxLen = 240) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, maxLen);

  const rec: StadiumAiEvalRecord = {
    totalAttendance,
    awayFans,
    homeFans,
    atmosphereSummary: cleanText(rawEval.atmosphereSummary ?? rawEval.atmosphere_summary ?? rawEval.atmosphere, 260),
    homeCrowdNote: cleanText(rawEval.homeCrowdNote ?? rawEval.home_crowd_note, 180) || undefined,
    awayCrowdNote: cleanText(rawEval.awayCrowdNote ?? rawEval.away_crowd_note, 180) || undefined,
    homeFanDelta: null,
    awayFanDelta: null,
    source: "ai",
    evaluatedAt: new Date().toISOString(),
  };

  plan.aiEval = rec;
  db.stadiumMatchPlans[f.id] = plan;
  return rec;
}

export function buildStadiumMatchImpact(ctx: StadiumActivitiesServerContext, f: any) {
  if (!f || ctx.isIntraSquad(f)) return null;
  const plan = getOrBuildDefaultPlan(ctx, f, { persist: true, autoEnforceMot: true });
  const base = computePreMatchPlanCosts(ctx, f, plan);
  const db = ctx.getDb();
  const showItems = (plan.showActivities || [])
    .map((id) => SHOW_ACTIVITY_CATALOG.find((x) => x.id === id))
    .filter(Boolean) as ShowActivityCatalogItem[];

  const showParts: string[] = [];
  const customShowTitle = String(plan.customShowTitle || "").trim();
  const customShowText = String(plan.customShowText || "").trim();
  if (customShowTitle || customShowText) {
    if (customShowTitle && customShowText) showParts.push(`«${customShowTitle}» — ${customShowText}`);
    else showParts.push(customShowTitle || customShowText);
  }
  for (const item of showItems) {
    if (item.id === "star_concert") {
      const art = (plan.starArtistName || "").trim() || "приглашённый хэдлайнер";
      showParts.push(`выступление звезды перед матчем (${art})`);
    } else if (item.id === "banners_tifo") {
      const bt = (plan.bannerText || "").trim();
      showParts.push(bt ? `баннеры и плакаты на трибунах («${bt}»)` : "большие баннеры, плакаты и перформанс на трибунах");
    } else if (item.id === "lights_pyro") {
      showParts.push("горят огни, лазерное и световое шоу перед стартовым свистком");
    } else {
      showParts.push(item.shortTitle.toLowerCase());
    }
  }

  const homeOutreachItems = (plan.homeOutreach || [])
    .map((id) => FAN_OUTREACH_CATALOG.find((x) => x.id === id))
    .filter(Boolean) as FanOutreachCatalogItem[];
  const awayOutreachItems = (plan.awayOutreach || [])
    .map((id) => FAN_OUTREACH_CATALOG.find((x) => x.id === id))
    .filter(Boolean) as FanOutreachCatalogItem[];

  const customOutreachText = String(plan.customOutreachText || "").trim();
  const customAwayPlanText = String(plan.customAwayPlanText || "").trim();

  const homeOutreachLabels = [
    ...(customOutreachText ? [customOutreachText] : []),
    ...homeOutreachItems.map((x) => x.shortTitle),
  ];
  const awayOutreachLabels = [
    ...(customAwayPlanText ? [customAwayPlanText] : []),
    ...awayOutreachItems.map((x) => x.shortTitle),
  ];

  const stId = ctx.resolveFixtureStadiumId(f);
  const stRec = stId ? ctx.findStadiumById(stId) : null;
  const arenaName = stRec?.name || f.stadium || ctx.team(f.home)?.stadium || "Стадион";
  const roofLabel = String(stRec?.roof || "").trim();
  const dv = db.derbies?.find(
    (d: any) => (d.a === f.home && d.b === f.away) || (d.a === f.away && d.b === f.home)
  );
  const aiEval = plan.aiEval || null;

  return {
    arenaName,
    roofLabel,
    capacity: base.capacity,
    homeQuotaSeats: base.homeQuotaSeats,
    awayQuotaSeats: base.awayQuotaSeats,
    effectiveHomeQuotaPct: base.quotaRule.effectiveHomeQuotaPct,
    effectiveAwayQuotaPct: base.quotaRule.effectiveAwayQuotaPct,
    quotaLabel: base.quotaRule.ruleLabel,
    homeTicketPriceRub: base.homeTicketPriceRub,
    fairAnchorRub: base.fairAnchorRub,
    priceFairnessLabel: base.priceFairnessLabel,
    homeBaseOrgCostRub: base.homeBaseOrgCostRub,
    seasonPassHolders: base.seasonPassHolders,
    seasonPassExpectedAttendees: Math.min(
      base.homeQuotaSeats,
      estimateSeasonPassTurnout(ctx, f, base.seasonPassHolders, base.isMatchOfTheTour)
    ),
    awayBuyoutPct: base.awayBuyoutPct,
    awayBoughtSeats: base.awayBoughtSeats,
    awayResalePriceRub: base.awayResalePriceRub,
    showHighlights: showParts.join("; "),
    showItems: showItems.map((x) => ({ id: x.id, title: x.shortTitle, icon: x.icon })),
    starArtistName: (plan.starArtistName || "").trim(),
    bannerText: (plan.bannerText || "").trim(),
    customShowTitle,
    customShowText,
    customShowBudgetRub: clamp(Math.round(Number(plan.customShowBudgetRub || 0)), 0, 25_000_000),
    customOutreachText,
    customOutreachBudgetRub: clamp(Math.round(Number(plan.customOutreachBudgetRub || 0)), 0, 10_000_000),
    customAwayPlanText,
    customAwayBudgetRub: clamp(Math.round(Number(plan.customAwayBudgetRub || 0)), 0, 10_000_000),
    homeOutreachLabels,
    awayOutreachLabels,
    homeAppealText: (plan.homeAppealText || "").trim(),
    awayAppealText: (plan.awayAppealText || "").trim(),
    isMatchOfTheTour: base.isMatchOfTheTour,
    motCompliant: base.motCompliant,
    isDerby: !!(dv && !dv.principled),
    isRivalry: !!(dv && dv.principled),
    autoActivatedMotShow: !!plan.autoActivatedMotShow,
    // Present only after Part 1 / match AI evaluation has run:
    aiEval,
    totalAttendance: aiEval?.totalAttendance ?? null,
    homeFans: aiEval?.homeFans ?? null,
    awayFans: aiEval?.awayFans ?? null,
    fillPct: aiEval && base.capacity > 0 ? Math.min(100, Math.round((aiEval.totalAttendance / base.capacity) * 100)) : null,
    atmosphereLabel: aiEval?.atmosphereSummary ?? null,
  };
}

export function settleMatchdayStadium(
  ctx: StadiumActivitiesServerContext,
  f: any,
  m?: any
): SettledAttendanceSummary | null {
  if (!f || ctx.isIntraSquad(f) || f.tech) return null;
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const existingPlan: StadiumMatchPlanRecord | undefined = db.stadiumMatchPlans[f.id];
  if (existingPlan?.settled && existingPlan.settlement) {
    if (!f.attendance) f.attendance = existingPlan.settlement;
    return existingPlan.settlement;
  }

  const plan = getOrBuildDefaultPlan(ctx, f, { persist: true, autoEnforceMot: true });
  const base = computePreMatchPlanCosts(ctx, f, plan);

  // Pull AI evaluation strictly from match ctx or saved plan; never invent offline attendance numbers
  if (!plan.aiEval && m?.ctx?.stadiumAiEval) {
    saveFixtureStadiumAiEvalFromMatch(ctx, f, m.ctx.stadiumAiEval);
  }
  if (!plan.aiEval) {
    return null;
  }
  const evalRec: StadiumAiEvalRecord = plan.aiEval;

  const seasonPassAttendees = Math.min(
    base.homeQuotaSeats,
    estimateSeasonPassTurnout(ctx, f, base.seasonPassHolders, base.isMatchOfTheTour)
  );
  const homeFans = Math.max(seasonPassAttendees, clamp(evalRec.homeFans, 0, base.homeQuotaSeats));
  const awayFans = clamp(evalRec.awayFans, 0, base.awayQuotaSeats);
  const totalAttendance = homeFans + awayFans;
  const fillPct = base.capacity > 0 ? Math.min(100, Math.round((totalAttendance / base.capacity) * 100)) : 0;

  const walkUpHomeFans = Math.max(0, homeFans - seasonPassAttendees);

  const awayBoughtSoldSeats = Math.min(awayFans, base.awayBoughtSeats);
  const awayDirectSoldSeats = Math.max(0, awayFans - base.awayBoughtSeats);
  // Владельцы абонементов заходят на домашний матч бесплатно (0 ₽)
  const homeGateRevenueRub =
    walkUpHomeFans * base.homeTicketPriceRub +
    base.awayBoughtSeats * base.homeTicketPriceRub +
    awayDirectSoldSeats * base.homeTicketPriceRub;
  const homeNetRub = homeGateRevenueRub - base.homeBaseOrgCostRub - base.homeShowCostRub - base.homeOutreachCostRub;
  const awayResaleRecoupRub = awayBoughtSoldSeats * base.awayResalePriceRub;
  const awayNetRub = awayResaleRecoupRub - base.awayBuyoutGrossRub - base.awayOutreachCostRub;

  const showItems = (plan.showActivities || [])
    .map((id) => SHOW_ACTIVITY_CATALOG.find((x) => x.id === id))
    .filter(Boolean) as ShowActivityCatalogItem[];

  const showParts: string[] = [];
  const customShowTitle = String(plan.customShowTitle || "").trim();
  const customShowText = String(plan.customShowText || "").trim();
  if (customShowTitle || customShowText) {
    showParts.push(customShowTitle || customShowText.slice(0, 90));
  }
  for (const item of showItems) {
    if (item.id === "star_concert") {
      showParts.push((plan.starArtistName || "").trim() ? `🎤 ${plan.starArtistName.trim()}` : "🎤 Выступление звезды");
    } else if (item.id === "lights_pyro") {
      showParts.push("🎆 Огни и световое шоу");
    } else if (item.id === "banners_tifo") {
      showParts.push((plan.bannerText || "").trim() ? `🚩 Плакаты «${plan.bannerText.trim()}»` : "🚩 Плакаты и баннеры");
    } else {
      showParts.push(`${item.icon} ${item.shortTitle}`);
    }
  }
  const showHighlights = showParts.join(" · ");

  // Update stadium attendance record if broken
  let recordBroken = false;
  const stId = ctx.resolveFixtureStadiumId(f);
  const stRec = stId ? ctx.findStadiumById(stId) : null;
  if (stRec && totalAttendance > Number(stRec.recordAttendance || 0)) {
    stRec.recordAttendance = totalAttendance;
    recordBroken = true;
  }

  const settledAt = new Date().toISOString();
  const settlement: SettledAttendanceSummary = {
    capacity: base.capacity,
    homeQuotaSeats: base.homeQuotaSeats,
    awayQuotaSeats: base.awayQuotaSeats,
    homeFans,
    awayFans,
    totalAttendance,
    fillPct,
    homeTicketPriceRub: base.homeTicketPriceRub,
    fairAnchorRub: base.fairAnchorRub,
    awayResalePriceRub: base.awayResalePriceRub,
    awayBuyoutPct: base.awayBuyoutPct,
    awayBoughtSeats: base.awayBoughtSeats,
    awayBoughtSoldSeats,
    awayDirectSoldSeats,
    seasonPassHolders: base.seasonPassHolders,
    seasonPassAttendees,
    walkUpHomeFans,
    homeGateRevenueRub,
    homeBaseOrgCostRub: base.homeBaseOrgCostRub,
    homeShowCostRub: base.homeShowCostRub,
    homeOutreachCostRub: base.homeOutreachCostRub,
    homeNetRub,
    homeNetEur: rubToEur(homeNetRub),
    awayBuyoutGrossRub: base.awayBuyoutGrossRub,
    awayResaleRecoupRub,
    awayOutreachCostRub: base.awayOutreachCostRub,
    awayNetRub,
    awayNetEur: rubToEur(awayNetRub),
    showCount: base.showCount,
    outreachCountHome: base.outreachCountHome,
    outreachCountAway: base.outreachCountAway,
    isMatchOfTheTour: base.isMatchOfTheTour,
    motCompliant: base.motCompliant,
    motMissingCount: base.motMissingCount,
    homeSupportScore: 0,
    awaySupportScore: 0,
    atmosphereLabel: evalRec.atmosphereSummary,
    priceFairnessLabel: base.priceFairnessLabel,
    quotaRule: base.quotaRule,
    showHighlights,
    showItems: showItems.map((x) => ({ id: x.id, title: x.shortTitle, icon: x.icon })),
    homeAppealText: (plan.homeAppealText || "").trim(),
    awayAppealText: (plan.awayAppealText || "").trim(),
    starArtistName: (plan.starArtistName || "").trim(),
    bannerText: (plan.bannerText || "").trim(),
    customShowTitle,
    customShowText,
    customShowBudgetRub: clamp(Math.round(Number(plan.customShowBudgetRub || 0)), 0, 25_000_000),
    customOutreachText: String(plan.customOutreachText || "").trim(),
    customOutreachBudgetRub: clamp(Math.round(Number(plan.customOutreachBudgetRub || 0)), 0, 10_000_000),
    customAwayPlanText: String(plan.customAwayPlanText || "").trim(),
    customAwayBudgetRub: clamp(Math.round(Number(plan.customAwayBudgetRub || 0)), 0, 10_000_000),
    settledAt,
    recordBroken,
  };

  plan.settled = true;
  plan.settledAt = settledAt;
  plan.settlement = settlement;
  db.stadiumMatchPlans[f.id] = plan;

  f.attendance = {
    total: settlement.totalAttendance,
    capacity: settlement.capacity,
    pct: settlement.fillPct,
    homeFans: settlement.homeFans,
    awayFans: settlement.awayFans,
    seasonPassHolders: settlement.seasonPassHolders,
    seasonPassAttendees: settlement.seasonPassAttendees,
    walkUpHomeFans: settlement.walkUpHomeFans,
    ticketPriceRub: settlement.homeTicketPriceRub,
    awayResalePriceRub: settlement.awayResalePriceRub,
    awayQuotaPct: settlement.quotaRule.effectiveAwayQuotaPct,
    awayBuyoutPct: settlement.awayBuyoutPct,
    homeBaseOrgCostRub: settlement.homeBaseOrgCostRub,
    homeGateRevenueRub: settlement.homeGateRevenueRub,
    homeNetRub: settlement.homeNetRub,
    homeNetEur: settlement.homeNetEur,
    showHighlights: settlement.showHighlights,
    showItems: settlement.showItems,
    atmosphereLabel: settlement.atmosphereLabel,
    homeCrowdNote: evalRec.homeCrowdNote || "",
    awayCrowdNote: evalRec.awayCrowdNote || "",
    evalSource: evalRec.source,
    isMatchOfTheTour: settlement.isMatchOfTheTour,
    recordBroken,
  };
  if (m && typeof m === "object") {
    m.attendance = f.attendance;
  }

  // Settle club budgets (EUR conversion at 105 RUB = 1 EUR)
  const hTeam = ctx.team(f.home);
  const aTeam = ctx.team(f.away);
  const hName = ctx.tn(f.home);
  const aName = ctx.tn(f.away);

  if (hTeam) {
    const oldH = Math.round(Number(hTeam.budget || 0));
    const deltaH = settlement.homeNetEur;
    const newH = oldH + deltaH;
    hTeam.budget = newH;
    const matchDateStr = String(f.realDate || f.date || settledAt.slice(0, 10));
    const extraShowCost = settlement.homeShowCostRub + settlement.homeOutreachCostRub;
    db.budgetHistory.push({
      id: ctx.uid(),
      teamId: hTeam.id,
      type: "stadium_matchday",
      typeLabel: "Билеты и организация матча",
      amount: deltaH,
      oldBudget: oldH,
      newBudget: newH,
      description: `Матч ${hName} — ${aName}: ${fmtNumRu(settlement.totalAttendance)} зрит. (${settlement.fillPct}%${settlement.seasonPassAttendees > 0 ? `, аб. ${fmtNumRu(settlement.seasonPassAttendees)}` : ""}), разовые сборы ${fmtRub(settlement.homeGateRevenueRub)}, баз. орг. −${fmtRub(settlement.homeBaseOrgCostRub)}${extraShowCost > 0 ? `, шоу/акции −${fmtRub(extraShowCost)}` : ""}`,
      date: matchDateStr,
      timestamp: settledAt,
      season: String(f.season || ctx.S()),
    });
  }

  if (aTeam && (settlement.awayBoughtSeats > 0 || settlement.awayOutreachCostRub > 0)) {
    const oldA = Math.round(Number(aTeam.budget || 0));
    const deltaA = settlement.awayNetEur;
    const newA = oldA + deltaA;
    aTeam.budget = newA;
    const matchDateStr = String(f.realDate || f.date || settledAt.slice(0, 10));
    db.budgetHistory.push({
      id: ctx.uid(),
      teamId: aTeam.id,
      type: "stadium_away_tickets",
      typeLabel: "Выкуп гостевых билетов",
      amount: deltaA,
      oldBudget: oldA,
      newBudget: newA,
      description: `Выезд ${hName} — ${aName}: гостевых бол. ${fmtNumRu(settlement.awayFans)}, выкуп ${fmtNumRu(settlement.awayBoughtSeats)} билетов (${fmtRub(settlement.awayBuyoutGrossRub)}), продажа фанатам по ${fmtRub(settlement.awayResalePriceRub)}`,
      date: matchDateStr,
      timestamp: settledAt,
      season: String(f.season || ctx.S()),
    });
  }

  // NOTE: "Народный рейтинг" is NOT affected by matchday spectator attendance, ticket prices, or stadium shows.
  // Matchday settlement only updates stadium attendance, club ticket revenue, and stadium records.
  return settlement;
}

export function getClubFanRatingSummary(ctx: StadiumActivitiesServerContext, teamId: string) {
  const board = getPeoplesRatingLeaderboard(ctx);
  const idx = board.findIndex((x: any) => x.teamId === teamId);
  const row = idx >= 0 ? board[idx] : null;
  const rec = ensureClubFanRating(ctx, teamId);
  return {
    rank: idx >= 0 ? idx + 1 : null,
    totalClubs: board.length,
    score: row?.score ?? Math.round(rec.fanPoints),
    trend: rec.trend,
    trendLabel: rec.trendLabel,
    decayNote: rec.decayNote,
    decayPoints: rec.decayPoints,
    brokenPromisesPenalty: rec.brokenPromisesPenalty,
    daysSinceLastAction: rec.daysSinceLastAction,
    pillars: row?.pillars || {
      weekdayWork: 0,
      socialCare: 0,
      playerPresence: 0,
      cityImpact: 0,
    },
    stats: row?.stats || {
      totalActions: rec.totalActions,
      sincereActions: rec.sincereActions,
      showoffActions: rec.showoffActions,
      avgSincerity: rec.avgSincerity,
      weekdayActions: rec.weekdayActions,
      weekendOffActions: rec.weekendOffActions,
      matchdayPrActions: rec.matchdayPrActions,
      orphanageAndHospitalActions: rec.orphanageAndHospitalActions,
      schoolAndYardActions: rec.schoolAndYardActions,
      cityAndInclusiveActions: rec.cityAndInclusiveActions,
      uniqueCategoriesCount: rec.uniqueCategories.length,
      playersParticipatedTotal: rec.playersParticipatedTotal,
      coachParticipatedCount: rec.coachParticipatedCount,
      totalAidRub: rec.totalAidRub,
      daysSinceLastAction: rec.daysSinceLastAction,
      decayPoints: rec.decayPoints,
      brokenPromisesCount: rec.brokenPromisesCount,
      activePromisesCount: rec.activePromisesCount,
      fulfilledPromisesCount: rec.fulfilledPromisesCount,
      lastActivity: null,
    },
    recentLogs: (rec.recentLogs || []).slice(0, 10),
  };
}

export function getAllClubFanRatingSummaries(ctx: StadiumActivitiesServerContext): Map<string, any> {
  const board = getPeoplesRatingLeaderboard(ctx);
  const out = new Map<string, any>();
  board.forEach((row: any, idx: number) => {
    out.set(row.teamId, {
      rank: idx + 1,
      totalClubs: board.length,
      score: row.score ?? Math.round(Number(row.fanPoints || BASE_COMMUNITY_START)),
      trend: row.trend,
      trendLabel: row.trendLabel,
      decayNote: row.decayNote,
      decayPoints: row.decayPoints,
      brokenPromisesPenalty: row.brokenPromisesPenalty,
      daysSinceLastAction: row.stats?.daysSinceLastAction ?? 0,
      pillars: row.pillars,
      stats: row.stats,
      recentLogs: row.recentLogs || [],
    });
  });
  return out;
}

export function getPeoplesRatingLeaderboard(ctx: StadiumActivitiesServerContext) {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const compMap = new Map<string, string>((db.comps || []).map((c: any) => [c.id, c.name]));
  const precomp = buildFanRatingPrecomputed(ctx);

  const rows = (db.teams || [])
    .filter((t: any) => t && t.id && t.comp !== "national" && t.comp !== "national_u21" && t.comp !== "europe")
    .map((t: any) => {
      const rec = ensureClubFanRating(ctx, t.id, precomp);
      const acts: CommunityActivityRecord[] = precomp.actsByTeam.get(t.id) || [];

      // 4 pillars computed strictly from genuine off-field community work, modulated by freshness (inactivity fades pillars!)
      const freshnessFactor =
        rec.daysSinceLastAction <= 7
          ? 1.0
          : clamp(1.0 - (rec.daysSinceLastAction - 7) * 0.025, 0.25, 1.0);

      const rawWeekday = Math.min(
        35,
        Math.round(rec.weekdayActions * 6.5 + rec.weekendOffActions * 3.5 + rec.matchdayPrActions * 0.6)
      );
      const rawSocial = Math.min(
        30,
        Math.round(
          rec.uniqueCategories.length * 4.2 +
            rec.orphanageAndHospitalActions * 4.5 +
            (rec.schoolAndYardActions + rec.cityAndInclusiveActions) * 2.5
        )
      );
      const rawPlayers = Math.min(
        20,
        Math.round(rec.playersParticipatedTotal * 1.4 + rec.coachParticipatedCount * 3.5)
      );
      const rawCity = Math.min(
        15,
        Math.round(Math.min(10, rec.sincereActions * 1.8) + Math.min(5, rec.fulfilledPromisesCount * 2.0 + rec.totalAidRub / 120_000))
      );

      const weekdayWork = Math.round(rawWeekday * freshnessFactor);
      const socialCare = Math.round(rawSocial * freshnessFactor);
      const playerPresence = Math.round(rawPlayers * freshnessFactor);
      const cityImpact = Math.round(rawCity * freshnessFactor);
      const pillarTotal = weekdayWork + socialCare + playerPresence + cityImpact;

      const negNet = acts.reduce((acc, a) => acc + Math.min(0, Number(a.deltaPoints || 0)), 0);
      const structuralScore = clamp(
        BASE_COMMUNITY_START + pillarTotal * 0.65 + negNet * 0.55 - rec.decayPoints * 0.65 - rec.brokenPromisesPenalty * 0.75,
        10,
        100
      );
      const combinedScore =
        rec.totalActions === 0
          ? clamp(Math.round(rec.fanPoints), 10, 100)
          : clamp(Math.round(rec.fanPoints * 0.65 + structuralScore * 0.35), 10, 100);

      const st = ctx.findStadiumForTeam(t);
      const lastAct = acts[0] || null;
      const lastEff = lastAct ? getEffectiveSincerity(lastAct) : null;

      return {
        teamId: t.id,
        teamName: t.name,
        city: t.city || st?.city || "",
        logo: ctx.teamLogo(t.id),
        comp: t.comp,
        compName: compMap.get(t.comp) || t.comp || "",
        stadiumName: st?.name || t.stadium || "",
        hasOwner: ctx.isClubOwned(t.id),
        score: combinedScore,
        fanPoints: +Number(rec.fanPoints || BASE_COMMUNITY_START).toFixed(1),
        trend: rec.trend,
        trendLabel: rec.trendLabel,
        decayNote: rec.decayNote,
        decayPoints: rec.decayPoints,
        brokenPromisesPenalty: rec.brokenPromisesPenalty,
        pillars: {
          weekdayWork,
          socialCare,
          playerPresence,
          cityImpact,
        },
        stats: {
          totalActions: rec.totalActions,
          sincereActions: rec.sincereActions,
          showoffActions: rec.showoffActions,
          avgSincerity: rec.avgSincerity,
          weekdayActions: rec.weekdayActions,
          weekendOffActions: rec.weekendOffActions,
          matchdayPrActions: rec.matchdayPrActions,
          orphanageAndHospitalActions: rec.orphanageAndHospitalActions,
          schoolAndYardActions: rec.schoolAndYardActions,
          cityAndInclusiveActions: rec.cityAndInclusiveActions,
          uniqueCategoriesCount: rec.uniqueCategories.length,
          playersParticipatedTotal: rec.playersParticipatedTotal,
          coachParticipatedCount: rec.coachParticipatedCount,
          totalAidRub: rec.totalAidRub,
          daysSinceLastAction: rec.daysSinceLastAction,
          decayPoints: rec.decayPoints,
          brokenPromisesCount: rec.brokenPromisesCount,
          activePromisesCount: rec.activePromisesCount,
          fulfilledPromisesCount: rec.fulfilledPromisesCount,
          lastActivity: lastAct
            ? {
                id: lastAct.id,
                icon: lastAct.icon,
                categoryTitle: lastAct.categoryTitle,
                venueName: lastAct.venueName,
                activityDate: lastAct.activityDate,
                weekdayShort: lastAct.weekdayShort,
                weekdayLabel: lastAct.weekdayLabel,
                dayKind: lastAct.dayKind,
                dayKindLabel: lastAct.dayKindLabel,
                participantsCount: (lastAct.participants?.length || 0) + (lastAct.includeCoach ? 1 : 0),
                deltaPoints: lastAct.deltaPoints,
                sincerityScore: lastEff?.score ?? 70,
                sincerityTier: lastEff?.tier ?? "ordinary",
                reactionText: lastAct.reactionText,
              }
            : null,
        },
        recentLogs: (rec.recentLogs || []).slice(0, 6),
      };
    });

  rows.sort(
    (a: any, b: any) =>
      b.score - a.score ||
      b.stats.sincereActions - a.stats.sincereActions ||
      b.stats.weekdayActions - a.stats.weekdayActions ||
      b.fanPoints - a.fanPoints ||
      a.teamName.localeCompare(b.teamName, "ru")
  );
  return rows;
}

export function getClubMatchdayHub(ctx: StadiumActivitiesServerContext, teamId: string) {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const curSeason = ctx.S();
  const teamObj = ctx.team(teamId);
  if (!teamObj) return null;

  const upcoming = (db.fixtures || [])
    .filter(
      (f: any) =>
        f &&
        f.status === "scheduled" &&
        !ctx.isIntraSquad(f) &&
        (f.home === teamId || f.away === teamId) &&
        (!f.season || f.season === curSeason)
    )
    .sort((a: any, b: any) => ctx.realAt(a).getTime() - ctx.realAt(b).getTime())
    .slice(0, 14)
    .map((f: any) => {
      const role: "home" | "away" = f.home === teamId ? "home" : "away";
      const plan = getOrBuildDefaultPlan(ctx, f, { persist: true });
      const forecast = previewMatchdayAttendance(ctx, f, plan);
      const lock = getFixtureEditLockInfo(ctx, f);
      const mot = ctx.getMatchOfTheTourInfo(f);
      const stId = ctx.resolveFixtureStadiumId(f);
      const stRec = stId ? ctx.findStadiumById(stId) : null;
      const oppId = role === "home" ? f.away : f.home;
      return {
        fixtureId: f.id,
        role,
        comp: f.comp,
        compName: ctx.compName(f.comp),
        label: f.label || `${f.round || ""}-й тур`,
        gameDate: f.gameDate || f.date,
        realDate: f.realDate || f.date,
        realTime: f.realTime || f.time || "",
        homeTeamId: f.home,
        awayTeamId: f.away,
        homeName: ctx.tn(f.home),
        awayName: ctx.tn(f.away),
        homeLogo: ctx.teamLogo(f.home),
        awayLogo: ctx.teamLogo(f.away),
        oppId,
        oppName: ctx.tn(oppId),
        oppLogo: ctx.teamLogo(oppId),
        stadiumName: stRec?.name || f.stadium || ctx.team(f.home)?.stadium || "Стадион",
        stadiumId: stId,
        isMatchOfTheTour: mot.isMatchOfTheTour,
        matchOfTheTourReason: mot.reason,
        locked: lock.locked,
        lockReason: lock.reason,
        plan,
        forecast,
      };
    });

  const recentSettled = (db.fixtures || [])
    .filter(
      (f: any) =>
        f &&
        f.status === "done" &&
        !ctx.isIntraSquad(f) &&
        (f.home === teamId || f.away === teamId) &&
        f.attendance
    )
    .sort((a: any, b: any) => ctx.realAt(b).getTime() - ctx.realAt(a).getTime())
    .slice(0, 8)
    .map((f: any) => ({
      fixtureId: f.id,
      compName: ctx.compName(f.comp),
      homeName: ctx.tn(f.home),
      awayName: ctx.tn(f.away),
      score: `${f.hg ?? 0}:${f.ag ?? 0}`,
      date: f.realDate || f.date,
      isHome: f.home === teamId,
      attendance: f.attendance,
    }));

  const motNeedActionCount = upcoming.filter(
    (x: any) => x.role === "home" && x.isMatchOfTheTour && !x.forecast.motCompliant && !x.locked
  ).length;

  const hScaleComp = String(teamObj.comp || "rpl").toLowerCase();
  const showCatalog = SHOW_ACTIVITY_CATALOG.map((it) => ({
    ...it,
    costRub: getActivityCostRub(it, hScaleComp, hScaleComp),
  }));
  const outreachCatalog = FAN_OUTREACH_CATALOG.map((it) => ({
    ...it,
    costRub: getActivityCostRub(it, hScaleComp, hScaleComp),
  }));

  return {
    teamId,
    teamName: teamObj.name,
    teamComp: teamObj.comp,
    budgetEur: Math.round(Number(teamObj.budget || 0)),
    rubPerEur: RUB_PER_EUR,
    fanRating: getClubFanRatingSummary(ctx, teamId),
    seasonTicket: getClubSeasonTicketState(ctx, teamId),
    upcoming,
    recentSettled,
    motNeedActionCount,
    catalog: {
      shows: showCatalog,
      outreach: outreachCatalog,
      presetArtists: PRESET_ARTISTS,
      defaultTicketPriceRub: getDefaultTicketPriceRub(hScaleComp, hScaleComp),
    },
  };
}

function addDaysIso(iso: string, days: number): string {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return dt.toISOString().slice(0, 10);
}

function generateCityRequestsForClub(ctx: StadiumActivitiesServerContext, teamObj: any, baseDate: string): CommunityCityRequestRecord[] {
  const db = ctx.getDb();
  const teamId = String(teamObj.id);
  const city = String(teamObj.city || ctx.findStadiumForTeam(teamObj)?.city || "города").trim();
  const season = String(ctx.S());
  const epochDays = Math.floor(Date.UTC(Number(baseDate.slice(0, 4)), Number(baseDate.slice(5, 7)) - 1, Number(baseDate.slice(8, 10))) / 86400000);
  const periodBucket = Math.floor(epochDays / 10);
  const completedIds = new Set<string>(
    (db.communityActivities || [])
      .filter((a: any) => a && a.teamId === teamId && a.requestId)
      .map((a: any) => String(a.requestId))
  );

  const r1 = seededRandFromStr(`creq:${teamId}:${season}:${periodBucket}:1`);
  const r2 = seededRandFromStr(`creq:${teamId}:${season}:${periodBucket}:2`);
  const numHome = 2 + Math.floor(r1 * 7);
  const numSchool = 8 + Math.floor(r2 * 24);
  const scaleComp = String(teamObj.comp || "rpl").toLowerCase();
  const scale = getCompScaleFactor(scaleComp, scaleComp);

  const poolQuiet = [
    {
      slot: "quiet_care",
      categoryId: "orphanage_visit" as CommunityCategoryId,
      title: "Тихий визит к ребятам после уроков",
      requester: `Воспитатели детского дома №${numHome}`,
      venueName: `Детский дом №${numHome} (${city})`,
      story: `Старшие ребята замкнулись и стесняются камер — просят не звать прессу, а просто приехать в обычный будний день поиграть с ними во дворе и посидеть за чаем.`,
      urgencyLabel: "Просят без камер",
      prefersQuiet: true,
      isPrTrap: false,
      recommendedAidRub: 0,
    },
    {
      slot: "quiet_care",
      categoryId: "hospital_visit" as CommunityCategoryId,
      title: "Вечерняя поддержка детского отделения",
      requester: "Детское ортопедическое отделение",
      venueName: `Детская больница №${numHome} (${city})`,
      story: `Юным пациентам тяжело даются долгие недели в палатах. Врачи просят тихо навестить ребят в будни с одним-двумя игроками и без вспышек фотоаппаратов.`,
      urgencyLabel: "Личное участие",
      prefersQuiet: true,
      isPrTrap: false,
      recommendedAidRub: Math.round((25_000 * scale) / 1000) * 1000,
    },
  ];

  const poolHands = [
    {
      slot: "hands_on",
      categoryId: "yard_clinic" as CommunityCategoryId,
      title: "Районная коробка осталась без тренера",
      requester: `Совет двора «Северный» (${city})`,
      venueName: `Дворовая коробка на ул. Спортивной (${city})`,
      story: `Местный общественный тренер заболел, а ребята из района всё равно собираются по будням в 17:00. Просят игроков лично провести полноценную тренировку и помочь с мячами.`,
      urgencyLabel: "Нужны руки и время",
      prefersQuiet: true,
      isPrTrap: false,
      recommendedAidRub: 0,
    },
    {
      slot: "hands_on",
      categoryId: "school_lesson" as CommunityCategoryId,
      title: `Урок физкультуры в обычной школе №${numSchool}`,
      requester: `Учитель физкультуры школы №${numSchool}`,
      venueName: `Средняя школа №${numSchool} (${city})`,
      story: `Обычный 6 «Б» класс мечтает потренироваться с настоящими футболистами без парадных линеек и громких речей.`,
      urgencyLabel: "Будний день",
      prefersQuiet: true,
      isPrTrap: false,
      recommendedAidRub: 0,
    },
  ];

  const poolCare = [
    {
      slot: "inclusive_or_aid",
      categoryId: "inclusive_sport" as CommunityCategoryId,
      title: "Занятие с городской адаптивной секцией",
      requester: `Центр адаптивного спорта (${city})`,
      venueName: `Спортзал адаптивного центра (${city})`,
      story: `Команда ребят с особенностями здоровья готовится к городскому турниру и ждёт спарринг-поддержки от игроков основы и тренера.`,
      urgencyLabel: "Важна регулярность",
      prefersQuiet: false,
      isPrTrap: false,
      recommendedAidRub: Math.round((35_000 * scale) / 1000) * 1000,
    },
    {
      slot: "inclusive_or_aid",
      categoryId: "charity_aid" as CommunityCategoryId,
      title: "Помощь семьям и приюту города",
      requester: `Волонтёрский штаб (${city})`,
      venueName: `Социальный пункт помощи (${city})`,
      story: `Волонтёры собирают тёплые вещи и продуктовые наборы. Важно не просто прислать машину, а приехать и помочь разгрузить вместе с жителями.`,
      urgencyLabel: "Живая помощь",
      prefersQuiet: true,
      isPrTrap: false,
      recommendedAidRub: Math.round((50_000 * scale) / 1000) * 1000,
    },
  ];

  const poolTrap = [
    {
      slot: "pr_temptation",
      categoryId: "custom_community" as CommunityCategoryId,
      title: "Глянцевый фотоколлаж в ТРЦ «Для добра»",
      requester: `Глянцевый портал и агентство (${city})`,
      venueName: `Атриум ТРЦ «Центральный» (${city})`,
      story: `Агентство зовёт игроков на 15 минут постоять у пресс-волла со слоганом и раздать флаеры: обещают «красивый охватывающий ролик без лишних хлопот».`,
      urgencyLabel: "Соблазн пиара",
      prefersQuiet: false,
      isPrTrap: true,
      recommendedAidRub: 0,
    },
  ];

  const picked = [
    poolQuiet[Math.floor(r1 * poolQuiet.length)],
    poolHands[Math.floor(r2 * poolHands.length)],
    poolCare[Math.floor(((r1 + r2) * 0.5) * poolCare.length)],
    poolTrap[0],
  ];

  return picked.map((p) => {
    const id = `req_${season}_${periodBucket}_${p.slot}`;
    return {
      id,
      categoryId: p.categoryId,
      title: p.title,
      requester: p.requester,
      venueName: p.venueName,
      story: p.story,
      urgencyLabel: p.urgencyLabel,
      prefersQuiet: p.prefersQuiet,
      isPrTrap: p.isPrTrap,
      recommendedAidRub: p.recommendedAidRub,
      completed: completedIds.has(id),
    };
  });
}

function sanitizePendingVisitForClient(v: CommunityPendingVisitRecord | null) {
  if (!v) return null;
  return {
    id: v.id,
    teamId: v.teamId,
    requestId: v.requestId || null,
    promiseIdToFulfill: v.promiseIdToFulfill || null,
    categoryId: v.categoryId,
    categoryTitle: v.categoryTitle,
    icon: v.icon,
    activityDate: v.activityDate,
    weekdayLabel: v.weekdayLabel,
    weekdayShort: v.weekdayShort,
    dayKind: v.dayKind,
    dayKindLabel: v.dayKindLabel,
    venueName: v.venueName,
    description: v.description,
    participants: v.participants,
    includeCoach: v.includeCoach,
    coachName: v.coachName,
    mediaMode: v.mediaMode,
    effortLevel: v.effortLevel,
    aidRub: v.aidRub,
    aidEur: v.aidEur,
    plannedPromiseText: v.plannedPromiseText || "",
    plannedPromiseDays: v.plannedPromiseDays || 14,
    sceneTitle: v.sceneTitle,
    sceneText: v.sceneText,
    scenePromptHint: v.scenePromptHint || "",
    sceneSource: v.sceneSource || "fallback",
    options: (v.options || []).map((o) => ({
      id: o.id,
      label: o.label,
      subtext: o.subtext,
      extraAidRub: o.extraAidRub || 0,
      promiseText: o.promiseText || null,
    })),
    createdAt: v.createdAt,
  };
}

function inferTopicFromText(venueName: string, description: string, extraText = ""): CommunityActivityCatalogItem {
  const combined = `${venueName} ${description} ${extraText}`.toLowerCase();
  const pick = (id: CommunityCategoryId) =>
    COMMUNITY_ACTIVITY_CATALOG.find((x) => x.id === id) || COMMUNITY_ACTIVITY_CATALOG[COMMUNITY_ACTIVITY_CATALOG.length - 1];

  if (/детдом|детск[а-яё]*\s+дом|интернат|сирот/.test(combined)) return pick("orphanage_visit");
  if (/больниц|госпитал|палат|клиник|реабилитац|врач|онко|педиатр|стационар/.test(combined)) return pick("hospital_visit");
  if (/школ|класс|урок|физкульт|ученик|лицей|гимназ|колледж|институт|универс/.test(combined)) return pick("school_lesson");
  if (/двор|коробк|площадк|квартал|микрорайон|мальчишк|уличн/.test(combined)) return pick("yard_clinic");
  if (/адаптив|инклюз|овз|незряч|инвалид|паралимп|коляс|слабослыш|особенн[а-яё]+\s+здоров/.test(combined)) return pick("inclusive_sport");
  if (/приют|собак|кошк|животн|ветер|пенсион|малоимущ|семь|нужда|сбор\s+вещ|продукт|корм/.test(combined)) return pick("charity_aid");
  if (/субботник|парк|сквер|дерев|уборк|эколог|мусор|алле|покрас|чист/.test(combined)) return pick("city_ecology");
  if (/донор|кров|переливан/.test(combined)) return pick("blood_donor");
  return pick("custom_community");
}

function analyzeFreeFormSignals(text: string, prevDescriptions: string[]) {
  const raw = String(text || "").replace(/\s+/g, " ").trim();
  const txt = raw.toLowerCase();

  const prMatches =
    txt.match(
      /пиар|pr\b|сми|пресса|журналист|телевид|тв\b|камер|оператор|фотограф|фотоотч|фотосесс|пресс-?вол|баннер|ролик|репортаж|тикток|reels|шортс|сторис|блогер|охваты|инфоповод|спонсор|логотип|для отч|отчитат|галочк|показух|пафос|промо|медийк|реклам|позов[а-яё]*\s+прес|снять\s+видео|красивую\s+картинк/gi
    ) || [];
  const quietMatches =
    txt.match(
      /без\s+камер|без\s+прес|без\s+сми|тихо|без\s+огласк|не\s+афишир|не\s+снима|никаких\s+фото|без\s+показух|без\s+баннер|без\s+журналист|инкогнито|молча|просто\s+помо/gi
    ) || [];
  const proxyMatches =
    txt.match(
      /курьер|доставк|через\s+охран|остави[а-яё]*\s+у\s+вход|водитель|без\s+игрок|отправ[а-яё]*\s+коробк|переда[а-яё]+\s+пакет|закину[а-яё]*\s+и\s+уе|откуп|скинуть\s+ден/gi
    ) || [];
  const rushMatches =
    txt.match(
      /на\s+(5|пять|10|десять|15|пятнадцать)\s+минут|на\s+ходу|побыстре|быстро\s+уех|мимоход|пробегом|сфоткаться\s+и\s+уй|разда[а-яё]*\s+флаер|спешим|торопим|формальн|для\s+вида/gi
    ) || [];
  const warmMatches =
    txt.match(
      /поговор|выслуш|сыгра|поигра|чай|чаепит|обня|помог|почин|натяну|научи|побега|разминк|трениров|матч\s+с\s+ребят|в\s+одной\s+команд|своими\s+рук|убер|высад|приготов|подар|совет|поддерж|душевн|искрен|от\s+всей\s+душ|по-человеч|удел[а-яё]+\s+врем|оста[а-яё]+\s+на\s+час|пообща|посид|узнал|поблагодар|договор[а-яё]+\s+вернут|регулярн|приед[а-яё]+\s+ещё/gi
    ) || [];

  const lettersOnly = txt.replace(/[^а-яёa-z]/gi, "");
  const cyrillicLetters = (txt.match(/[а-яё]/gi) || []).length;
  const words = txt.split(/[^а-яёa-z0-9]+/i).filter((w) => w.length >= 2);
  const uniqueWords = new Set(words);
  const repeatedCharRun = /(.)\1{4,}/i.test(txt);
  const isGibberish =
    raw.length < 10 ||
    lettersOnly.length < 7 ||
    words.length < 2 ||
    (words.length >= 4 && uniqueWords.size <= 2) ||
    repeatedCharRun ||
    (cyrillicLetters < 4 && lettersOnly.length < 16);

  const isDuplicate = prevDescriptions.some((prev) => {
    const p = String(prev || "").trim().toLowerCase();
    return p.length >= 14 && (p === txt || (txt.length >= 24 && (p.includes(txt.slice(0, 22)) || txt.includes(p.slice(0, 22)))));
  });

  // Only treat cameras/PR as hostile when they weren't explicitly banished by "без камер/без прессы"
  const explicitAntiPr = quietMatches.length > 0 && prMatches.length <= quietMatches.length;
  const effectivePrHits = explicitAntiPr ? 0 : prMatches.length;

  let inferredMedia: CommunityMediaMode = "moderate";
  if (quietMatches.length > 0 && effectivePrHits === 0) inferredMedia = "quiet";
  else if (effectivePrHits > 0) inferredMedia = "pr_cameras";
  else if (warmMatches.length >= 2) inferredMedia = "quiet";

  let inferredEffort: CommunityEffortLevel = "deep";
  if (proxyMatches.length > 0) inferredEffort = "proxy";
  else if (rushMatches.length > 0 || raw.length < 24) inferredEffort = "brief";

  return {
    prHits: effectivePrHits,
    rawPrMentions: prMatches.length,
    quietHits: quietMatches.length,
    proxyHits: proxyMatches.length,
    rushHits: rushMatches.length,
    warmHits: warmMatches.length,
    isGibberish,
    isDuplicate,
    wordCount: words.length,
    inferredMedia,
    inferredEffort,
  };
}

function classifyFreeFormDilemmaKind(params: {
  dateInfo: ReturnType<typeof classifyCommunityDate>;
  participants: CommunityActivityParticipant[];
  includeCoach: boolean;
  fulfillingPromise: CommunityPromiseRecord | null;
  signals: ReturnType<typeof analyzeFreeFormSignals>;
}): string {
  if (params.fulfillingPromise) return "promise_return";
  if (params.signals.isGibberish) return "unclear_plan";
  if (params.signals.prHits > 0) return "cameras_tension";
  if (params.signals.proxyHits > 0 || (params.participants.length === 0 && !params.includeCoach)) return "nobody_from_squad";
  if (params.dateInfo.dayKind === "matchday") return "matchday_rush";
  return "live_human_moment";
}

async function buildFreeFormVisitScene(
  ctx: StadiumActivitiesServerContext,
  params: {
    teamObj: any;
    catItem: CommunityActivityCatalogItem;
    dateInfo: ReturnType<typeof classifyCommunityDate>;
    venueName: string;
    description: string;
    participants: CommunityActivityParticipant[];
    includeCoach: boolean;
    aidRub: number;
    fulfillingPromise: CommunityPromiseRecord | null;
    plannedPromiseText: string;
    prevDescriptions: string[];
  }
): Promise<{
  dilemmaKind: string;
  sceneTitle: string;
  sceneText: string;
  scenePromptHint: string;
  source: "ai";
}> {
  const signals = analyzeFreeFormSignals(params.description, params.prevDescriptions);
  const dilemmaKind = classifyFreeFormDilemmaKind({ ...params, signals });

  if (!ctx.hasLLM?.() || !ctx.llmJSON || !ctx.aiCtxRun) {
    throw Object.assign(new Error("ИИ сейчас недоступен: не настроены ключи нейросети, сцена визита не может быть создана."), {
      status: 503,
      noLLM: true
    });
  }
  if (signals.isGibberish) {
    throw Object.assign(new Error("Опишите план визита осмысленно, чтобы ИИ мог разыграть сцену."), {
      status: 400
    });
  }

  try {
    const sys =
      "Ты автор живых текстовых сцен для футбольного симулятора в России. Пользователь сам придумал выезд клуба в городе. Опиши короткую жизненную сцену на месте события: что происходит вокруг и какая реальная ситуация возникает перед командой. Не давай готовых вариантов, не намекай на «правильный» ответ, не читай мораль и не упоминай баллы, рейтинг или критерии оценки.";
    const user = JSON.stringify({
      club: params.teamObj.name,
      city: params.teamObj.city || "",
      date: params.dateInfo.dateStr,
      weekday: params.dateInfo.weekdayLabel,
      dayKind: params.dateInfo.dayKindLabel,
      venue: params.venueName,
      userPlan: params.description,
      participants: params.participants.map((p) => p.name),
      includeCoach: params.includeCoach,
      coachName: params.includeCoach ? resolveClubCoachName(ctx, params.teamObj) : "",
      aidRub: params.aidRub,
      fulfillingPromise: params.fulfillingPromise?.title || "",
      userNewPromise: params.plannedPromiseText || "",
      instruction:
        'Верни строго JSON: {"sceneTitle": "короткий заголовок до 60 символов", "sceneText": "2–3 живых нейтральных предложения о том, что команда видит на месте и какая ситуация возникла", "promptHint": "1 короткий нейтральный вопрос до 90 символов без подсказок правильного поведения"}',
    });
    const ai = await ctx.aiCtxRun(() => ctx.llmJSON!(sys, user, { json: true, task: "community_scene", temp: 0.78, max: 520 }));
    if (ai && typeof ai === "object") {
      const sTitle = String(ai.sceneTitle || "").replace(/\s+/g, " ").trim().slice(0, 75);
      const sText = String(ai.sceneText || "").replace(/\s+/g, " ").trim().slice(0, 420);
      const sHint = String(ai.promptHint || "").replace(/\s+/g, " ").trim().slice(0, 120);
      if (sTitle.length >= 5 && sText.length >= 25 && sHint.length >= 6) {
        return {
          dilemmaKind,
          sceneTitle: sTitle,
          sceneText: sText,
          scenePromptHint: sHint,
          source: "ai",
        };
      }
    }
  } catch (err: any) {
    throw Object.assign(new Error(`ИИ сейчас недоступен: ${err?.message || "не удалось сгенерировать сцену визита"}`), {
      status: 503
    });
  }

  throw Object.assign(new Error("ИИ сейчас недоступен: не удалось получить осмысленную сцену визита."), {
    status: 503
  });
}

async function evaluateCommunityImpact(
  ctx: StadiumActivitiesServerContext,
  params: {
    teamObj: any;
    catItem: CommunityActivityCatalogItem;
    dateInfo: ReturnType<typeof classifyCommunityDate>;
    venueName: string;
    description: string;
    userResolution?: string;
    sceneText?: string;
    participants: CommunityActivityParticipant[];
    includeCoach: boolean;
    coachName: string;
    aidRub: number;
    mediaMode?: CommunityMediaMode;
    effortLevel?: CommunityEffortLevel;
    fulfillingPromise?: CommunityPromiseRecord | null;
    newPromiseText?: string;
    newPromiseDays?: number;
    recentSameWeekCount: number;
    isNewCause: boolean;
    prevDescriptions: string[];
  }
): Promise<{
  deltaPoints: number;
  sincerityScore: number;
  sincerityTier: CommunitySincerityTier;
  sinceritySummary: string;
  reactionText: string;
  inferredMedia: CommunityMediaMode;
  inferredEffort: CommunityEffortLevel;
  topicLabel: string;
  source: "ai" | "fallback";
}> {
  const {
    teamObj,
    catItem,
    dateInfo,
    venueName,
    description,
    userResolution = "",
    sceneText = "",
    participants,
    includeCoach,
    coachName,
    aidRub,
    fulfillingPromise,
    newPromiseText = "",
    recentSameWeekCount,
    isNewCause,
    prevDescriptions,
  } = params;

  const planSig = analyzeFreeFormSignals(description, prevDescriptions);
  const resSig = analyzeFreeFormSignals(userResolution, prevDescriptions);
  const fullText = `${description} ${userResolution}`.trim();
  const fullSig = analyzeFreeFormSignals(fullText, prevDescriptions);

  // Resolution overrides initial plan tone if user fixed a mistake on the spot (e.g. sent cameras away!)
  const resolvedCancelledPr = resSig.quietHits > 0 && resSig.prHits === 0;
  const effMedia: CommunityMediaMode = resolvedCancelledPr
    ? "quiet"
    : resSig.prHits > 0
      ? "pr_cameras"
      : fullSig.inferredMedia;

  const effEffort: CommunityEffortLevel =
    resSig.warmHits >= 2 && !resSig.proxyHits
      ? "deep"
      : resSig.proxyHits > 0
        ? "proxy"
        : fullSig.inferredEffort;

  // Detect if someone mentioned calling/inviting players in resolution when none were selected initially
  const broughtPlayersOnSpot = participants.length === 0 && /вызва[а-яё]*\s+игрок|привез[а-яё]*\s+состав|позва[а-яё]*\s+ребят\s+из\s+основ|подтяну[а-яё]*\s+футболист/i.test(userResolution);
  const effPartCount = broughtPlayersOnSpot ? 2 : participants.length;

  let sincerity = 56;
  const reasons: string[] = [];

  if (fullSig.isGibberish || (userResolution && resSig.isGibberish)) {
    sincerity = 14;
    reasons.push("бессмысленная или шаблонная отписка вместо реального дела");
  } else {
    if (effMedia === "quiet") {
      sincerity += 18;
      if (resolvedCancelledPr && planSig.prHits > 0) {
        sincerity += 6;
        reasons.push("отказались от камер прямо на месте ради людей");
      } else {
        reasons.push("спокойно, без камер и пиара");
      }
    } else if (effMedia === "pr_cameras") {
      sincerity -= 28;
      reasons.push("сделана ставка на камеры, отчёт и PR");
    } else {
      sincerity += 4;
    }

    if (effEffort === "deep") {
      sincerity += 12;
      if (fullSig.warmHits >= 2) reasons.push("конкретное живое участие и тепло");
    } else if (effEffort === "brief") {
      sincerity -= 8;
      reasons.push("слишком поспешный визит для галочки");
    } else {
      sincerity -= 26;
      reasons.push("формальная передача без живого присутствия");
    }

    if (dateInfo.dayKind === "ordinary_weekday") {
      sincerity += 8;
      reasons.push("обычный будний день вне поля");
    } else if (dateInfo.dayKind === "matchday") {
      sincerity -= 16;
      reasons.push("выезд в день матча сочли околофутбольным пиаром");
    }

    if (effPartCount >= 2) sincerity += 6;
    else if (effPartCount === 0 && !includeCoach) {
      sincerity -= 14;
      reasons.push("ни игроки, ни главный тренер не участвовали лично");
    }
    if (includeCoach) sincerity += 4;

    if (fullSig.prHits > 0 && !resolvedCancelledPr) {
      sincerity -= Math.min(22, fullSig.prHits * 9);
    }
    if (fullSig.warmHits > 0) {
      sincerity += Math.min(12, fullSig.warmHits * 3);
    }
    if (fullSig.wordCount >= 18 && fullSig.prHits === 0 && fullSig.proxyHits === 0) {
      sincerity += 5;
    } else if (fullSig.wordCount < 7) {
      sincerity -= 10;
      reasons.push("слишком скупое описание без живых деталей");
    }
    if (planSig.isDuplicate || resSig.isDuplicate) {
      sincerity -= 24;
      reasons.push("повторение старого шаблона слово в слово");
    }
    if (fulfillingPromise) {
      sincerity += 14;
      reasons.push("клуб вернулся и сдержал своё слово");
    }
    if (newPromiseText.trim().length >= 6) {
      sincerity += 4;
      reasons.push("взято конкретное обещание перед людьми");
    }
  }

  let sincerityScore = clamp(Math.round(sincerity), 0, 100);
  const tierFromScore = (sc: number): CommunitySincerityTier =>
    sc >= 72 ? "heartfelt" : sc >= 45 ? "ordinary" : sc >= 25 ? "formal" : "showoff";

  let sincerityTier: CommunitySincerityTier = tierFromScore(sincerityScore);
  let topicLabel = catItem.shortTitle;

  let reactionText = "";
  let sinceritySummary = "";

  // Ask Gemini to judge the user's actual free-form story + live resolution honestly!
  let source: "ai" | "fallback" = "fallback";
  if (!fullSig.isGibberish && ctx.hasLLM?.() && ctx.llmJSON && ctx.aiCtxRun) {
    try {
      const sys =
        "Ты честный, проницательный городской наблюдатель в России, оценивающий работу футбольного клуба с обществом вне поля. Пользователь САМ написал план и САМ решил своими словами, как повести себя на месте. Оцени искренность поступка (0–100): от всего сердца ли он (обычные будни, живое тепло, отказ от камер/пафоса, выполнение обещаний) или это показуха/PR/откуп деньгами/лень/отписка. Будь справедлив, не хвали за пустые слова и обязательно чувствуй разницу между красивой рекламой и живой заботой.";
      const user = JSON.stringify({
        club: teamObj.name,
        city: teamObj.city || "",
        date: dateInfo.dateStr,
        weekday: dateInfo.weekdayLabel,
        dayKind: dateInfo.dayKindLabel,
        venue: venueName,
        userPlan: description,
        scene: sceneText,
        userOnSiteResolution: userResolution,
        participants: participants.map((p) => p.name),
        includeCoach,
        coachName: includeCoach ? coachName : "",
        aidRub,
        fulfillingPromise: fulfillingPromise?.title || "",
        newPromise: newPromiseText || "",
        isDuplicateText: planSig.isDuplicate || resSig.isDuplicate,
        baselineSincerity: sincerityScore,
        instruction:
          'Верни строго JSON: {"sincerityScore": целое 0..100, "topicLabel": "короткая тема дела 2-3 слова", "sincerityReason": "1 короткая фраза до 110 симв.", "reaction": "2 живых художественных предложения на русском о том, как люди на месте отнеслись к визиту, БЕЗ цифр рейтинга, БЕЗ упоминания баллов и БЕЗ объяснения механики (не пиши слова вроде «показуха», «для рейтинга», «плюс за будний день»)"}',
      });
      const aiRes = await ctx.aiCtxRun(() => ctx.llmJSON!(sys, user, { json: true, task: "community_activity", temp: 0.65, max: 520 }));
      if (aiRes && typeof aiRes === "object") {
        const aiSin = Number(aiRes.sincerityScore);
        if (Number.isFinite(aiSin)) {
          // Blend AI judgment (60%) with structural heuristics (40%), keeping matchday & duplicate limits intact
          let blended = Math.round(clamp(aiSin, 0, 100) * 0.6 + sincerityScore * 0.4);
          if (dateInfo.dayKind === "matchday") blended = Math.min(blended, 62);
          if (planSig.isDuplicate || resSig.isDuplicate) blended = Math.min(blended, 42);
          if (fullSig.prHits > 0 && !resolvedCancelledPr) blended = Math.min(blended, 48);
          sincerityScore = clamp(blended, 0, 100);
          sincerityTier = tierFromScore(sincerityScore);
        }
        const tLbl = String(aiRes.topicLabel || "").replace(/\s+/g, " ").trim().slice(0, 42);
        if (tLbl.length >= 3) topicLabel = tLbl;
        const sReason = String(aiRes.sincerityReason || "").replace(/\s+/g, " ").trim().slice(0, 130);
        if (sReason.length >= 6) sinceritySummary = sReason;
        const txt = String(aiRes.reaction || "").replace(/\s+/g, " ").trim().slice(0, 340);
        if (txt.length >= 16 && sReason.length >= 6) {
          reactionText = txt;
          source = "ai";
        }
      }
    } catch (err: any) {
      throw Object.assign(new Error(`ИИ сейчас недоступен: ${err?.message || "не удалось оценить визит"}`), {
        status: 503
      });
    }
  } else {
    throw Object.assign(new Error("ИИ сейчас недоступен: не настроены ключи нейросети или описание некорректно."), {
      status: 503,
      noLLM: true
    });
  }
  if (source !== "ai") {
    throw Object.assign(new Error("ИИ сейчас недоступен: не удалось получить оценку визита."), {
      status: 503
    });
  }

  // Final deltaPoints calculation from calibrated sincerityScore + weekday + promises + effort
  const spamDamp = recentSameWeekCount === 0 ? 1.0 : recentSameWeekCount === 1 ? 0.85 : recentSameWeekCount === 2 ? 0.6 : 0.35;
  const diversityBonus = isNewCause ? 1.12 : 0.96;
  const coachFactor = includeCoach ? 1.12 : 1.0;
  const playerFactor = effPartCount === 0 ? (includeCoach ? 0.82 : 0.65) : clamp(0.95 + Math.min(4, effPartCount) * 0.1, 0.95, 1.35);
  const aidGentleBonus = sincerityScore >= 50 && aidRub > 0 ? clamp(aidRub / 160_000, 0.1, 0.9) : 0;

  let deltaPoints = 0;
  if (sincerityTier === "heartfelt") {
    const sinFactor = 0.72 + (sincerityScore - 72) * 0.015;
    const raw =
      catItem.baseWeight *
        0.8 *
        dateInfo.dayMultiplier *
        sinFactor *
        playerFactor *
        coachFactor *
        diversityBonus *
        spamDamp +
      aidGentleBonus +
      (fulfillingPromise ? 2.4 : 0);
    deltaPoints = +clamp(raw, 2.2, 8.5).toFixed(1);
  } else if (sincerityTier === "ordinary") {
    const sinFactor = 0.25 + (sincerityScore - 45) * 0.015;
    const raw =
      catItem.baseWeight * 0.56 * dateInfo.dayMultiplier * sinFactor * spamDamp +
      aidGentleBonus * 0.5 +
      (fulfillingPromise ? 1.4 : 0);
    deltaPoints = +clamp(raw, 0.4, 2.6).toFixed(1);
  } else if (sincerityTier === "formal") {
    deltaPoints = +(sincerityScore < 34 ? -0.9 : 0.2).toFixed(1);
  } else {
    const penaltyMag = 1.4 + ((25 - sincerityScore) / 25) * 3.0 + (aidRub > 40_000 ? 0.4 : 0);
    deltaPoints = +-clamp(penaltyMag, 1.2, 4.8).toFixed(1);
  }

  return {
    deltaPoints,
    sincerityScore,
    sincerityTier,
    sinceritySummary,
    reactionText,
    inferredMedia: effMedia,
    inferredEffort: effEffort,
    topicLabel,
    source,
  };
}

export function getClubCommunityHub(ctx: StadiumActivitiesServerContext, teamId: string) {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const teamObj = ctx.team(teamId);
  if (!teamObj) return null;

  const baseDate = getEffectiveCommunityDate(ctx);
  const fanSummary = getClubFanRatingSummary(ctx, teamId);

  const clubActs: CommunityActivityRecord[] = (db.communityActivities || [])
    .filter((a: any) => a && a.teamId === teamId)
    .sort(
      (a: any, b: any) =>
        String(b.activityDate || "").localeCompare(String(a.activityDate || "")) ||
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );

  const loggedDates = new Set(clubActs.map((a) => a.activityDate));
  const suggestedDates: any[] = [];
  for (let offset = -2; offset <= 7; offset++) {
    const dStr = addDaysIso(baseDate, offset);
    const info = classifyCommunityDate(ctx, teamId, dStr);
    suggestedDates.push({
      ...info,
      alreadyLogged: loggedDates.has(dStr),
    });
  }

  const rawPlayers = ctx.playersOfTeam
    ? ctx.playersOfTeam(teamId)
    : (db.players || []).filter((p: any) => p && p.teamId === teamId);
  const roster = rawPlayers
    .slice()
    .sort((a: any, b: any) => Number(b.rating || b.ovr || 0) - Number(a.rating || a.ovr || 0))
    .slice(0, 28)
    .map((p: any) => ({
      id: p.id,
      name: p.name,
      pos: p.pos || "",
      age: p.age || null,
    }));

  const promises = (db.communityPromises || [])
    .filter((p: any) => p && p.teamId === teamId)
    .sort((a: any, b: any) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .slice(0, 15)
    .map((p: CommunityPromiseRecord) => ({
      ...p,
      daysLeft: p.status === "active" ? diffDaysIso(p.dueDate, baseDate) : 0,
    }));

  const pendingVisit = sanitizePendingVisitForClient(db.communityPendingVisits?.[teamId] || null);

  return {
    teamId,
    teamName: teamObj.name,
    city: teamObj.city || "",
    teamComp: teamObj.comp,
    coachName: resolveClubCoachName(ctx, teamObj),
    budgetEur: Math.round(Number(teamObj.budget || 0)),
    rubPerEur: RUB_PER_EUR,
    currentGameDate: baseDate,
    maxAllowedDate: addDaysIso(baseDate, 7),
    minAllowedDate: addDaysIso(baseDate, -14),
    fanRating: fanSummary,
    promises,
    pendingVisit,
    taskQuota: getCommunityTaskQuotaSummary(db, teamId),
    roster,
    suggestedDates,
    activities: clubActs.slice(0, 30),
  };
}

function finalizeCommunityVisitCommit(
  ctx: StadiumActivitiesServerContext,
  params: {
    tObj: any;
    teamId: string;
    dateInfo: ReturnType<typeof classifyCommunityDate>;
    catItem: CommunityActivityCatalogItem;
    venueName: string;
    description: string;
    userResolution?: string;
    sceneText?: string;
    participants: CommunityActivityParticipant[];
    includeCoach: boolean;
    coachName: string;
    mediaMode?: CommunityMediaMode;
    effortLevel?: CommunityEffortLevel;
    aidRub: number;
    requestId?: string | null;
    fulfillingPromise: CommunityPromiseRecord | null;
    newPromiseText?: string;
    newPromiseDays?: number;
  }
) {
  return (async () => {
    const db = ctx.getDb();
    const {
      tObj,
      teamId,
      dateInfo,
      catItem,
      venueName,
      description,
      userResolution = "",
      sceneText = "",
      participants,
      includeCoach,
      coachName,
      aidRub,
      requestId,
      fulfillingPromise,
      newPromiseText = "",
      newPromiseDays = 14,
    } = params;

    const weekStart = addDaysIso(dateInfo.dateStr, -6);
    const weekEnd = addDaysIso(dateInfo.dateStr, 6);
    const existingClubActs: CommunityActivityRecord[] = (db.communityActivities || []).filter(
      (a: any) => a && a.teamId === teamId
    );
    const recentSameWeekCount = existingClubActs.filter(
      (a) => a.activityDate >= weekStart && a.activityDate <= weekEnd
    ).length;
    const isNewCause = !existingClubActs.some((a) => a.categoryId === catItem.id);
    const prevDescriptions = existingClubActs.slice(0, 6).map((a) => a.description);

    const evalRes = await evaluateCommunityImpact(ctx, {
      teamObj: tObj,
      catItem,
      dateInfo,
      venueName,
      description,
      userResolution,
      sceneText,
      participants,
      includeCoach,
      coachName,
      aidRub,
      fulfillingPromise,
      newPromiseText,
      newPromiseDays,
      recentSameWeekCount,
      isNewCause,
      prevDescriptions,
    });

    const consumeRes = consumeCommunityTaskCredit(db, teamId);
    if (!consumeRes.ok) {
      throw new Error(consumeRes.error);
    }

    const createdAt = new Date().toISOString();
    const actId = ctx.uid();
    let promiseIdCreated: string | null = null;
    let promiseCreated: CommunityPromiseRecord | null = null;
    let promiseFulfilled: CommunityPromiseRecord | null = null;

    if (fulfillingPromise) {
      fulfillingPromise.status = "fulfilled";
      fulfillingPromise.fulfilledActivityId = actId;
      fulfillingPromise.fulfilledDate = dateInfo.dateStr;
      promiseFulfilled = fulfillingPromise;
    }

    const cleanPromise = String(newPromiseText || "").replace(/\s+/g, " ").trim().slice(0, 140);
    if (cleanPromise.length >= 6) {
      const pDays = clamp(Math.round(Number(newPromiseDays || 14)), 3, 30);
      const pRec: CommunityPromiseRecord = {
        id: ctx.uid(),
        teamId,
        venueName,
        categoryId: catItem.id,
        categoryTitle: evalRes.topicLabel || catItem.shortTitle,
        title: cleanPromise,
        createdDate: dateInfo.dateStr,
        dueDate: addDaysIso(dateInfo.dateStr, pDays),
        status: "active",
        penaltyPoints: 4.8,
        createdAt,
      };
      db.communityPromises.unshift(pRec);
      promiseIdCreated = pRec.id;
      promiseCreated = pRec;
    }

    const aidEur = rubToEur(aidRub);
    const broughtPlayersOnSpot =
      participants.length === 0 &&
      /вызва[а-яё]*\s+игрок|привез[а-яё]*\s+состав|позва[а-яё]*\s+ребят\s+из\s+основ|подтяну[а-яё]*\s+футболист/i.test(userResolution);

    const record: CommunityActivityRecord = {
      id: actId,
      teamId,
      season: String(ctx.S()),
      requestId: requestId || null,
      promiseIdFulfilled: promiseFulfilled?.id || null,
      promiseIdCreated,
      categoryId: catItem.id,
      categoryTitle: evalRes.topicLabel || catItem.shortTitle,
      icon: catItem.icon,
      activityDate: dateInfo.dateStr,
      weekdayIndex: dateInfo.weekdayIndex,
      weekdayLabel: dateInfo.weekdayLabel,
      weekdayShort: dateInfo.weekdayShort,
      dayKind: dateInfo.dayKind,
      dayKindLabel: dateInfo.dayKindLabel,
      dayMultiplier: dateInfo.dayMultiplier,
      venueName,
      description,
      userResolution: userResolution || undefined,
      participants:
        broughtPlayersOnSpot && participants.length === 0
          ? [{ id: "squad_urgent", name: "Игроки основы" }]
          : participants,
      includeCoach,
      coachName: includeCoach ? coachName : "",
      mediaMode: evalRes.inferredMedia,
      effortLevel: evalRes.inferredEffort,
      sincerityScore: evalRes.sincerityScore,
      sincerityTier: evalRes.sincerityTier,
      sinceritySummary: evalRes.sinceritySummary,
      dilemmaChoiceLabel: userResolution || "",
      aidRub,
      aidEur,
      deltaPoints: evalRes.deltaPoints,
      reactionText: evalRes.reactionText,
      evalSource: evalRes.source,
      createdAt,
    };

    db.communityActivities.unshift(record);

    if (aidEur > 0) {
      const curBudget = Math.round(Number(tObj.budget || 0));
      const newBudget = curBudget - aidEur;
      tObj.budget = newBudget;
      db.budgetHistory.push({
        id: ctx.uid(),
        teamId: tObj.id,
        type: "community_activity",
        typeLabel: "Работа с обществом вне поля",
        amount: -aidEur,
        oldBudget: curBudget,
        newBudget,
        description: `${catItem.icon} ${record.categoryTitle} («${venueName}», ${dateInfo.weekdayShort} ${dateInfo.dateStr}): помощь/инвентарь ${fmtRub(aidRub)}`,
        date: dateInfo.dateStr,
        timestamp: createdAt,
        season: String(ctx.S()),
      });
    }

    if (db.communityPendingVisits && db.communityPendingVisits[teamId]) {
      delete db.communityPendingVisits[teamId];
    }

    ensureClubFanRating(ctx, teamId);
    ctx.save();

    return {
      activity: record,
      promiseCreated,
      promiseFulfilled,
    };
  })();
}

function validateAndBuildVisitInput(ctx: StadiumActivitiesServerContext, teamId: string, b: any, isAdmin = false) {
  const db = ctx.getDb();
  ensureStadiumActivitiesDb(db);
  const tObj = ctx.team(teamId);
  if (!tObj) return { ok: false as const, error: "Клуб не найден", status: 404 };

  const rawDate = String(b.activityDate || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return { ok: false as const, error: "Укажите дату выезда в формате ГГГГ-ММ-ДД", status: 400 };
  }

  const baseDate = getEffectiveCommunityDate(ctx);
  const maxDate = addDaysIso(baseDate, 7);
  const minDate = addDaysIso(baseDate, -14);
  if (rawDate > maxDate) {
    return { ok: false as const, error: `Нельзя планировать выезд дальше чем на 7 дней вперёд от игровой даты (${maxDate})`, status: 400 };
  }
  if (rawDate < minDate) {
    return { ok: false as const, error: `Выбранная дата слишком далеко в прошлом (${minDate} — ${maxDate})`, status: 400 };
  }

  const dateInfo = classifyCommunityDate(ctx, teamId, rawDate);
  const sameDayExists = (db.communityActivities || []).some(
    (a: any) => a && a.teamId === teamId && a.activityDate === dateInfo.dateStr
  );
  if (sameDayExists) {
    return {
      ok: false as const,
      error: `На ${dateInfo.dateStr} (${dateInfo.weekdayLabel}) клуб уже провёл общественную акцию. Выберите другой день.`,
      status: 400,
    };
  }

  const venueName = String(b.venueName || "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (venueName.length < 2) {
    return { ok: false as const, error: "Напишите, куда именно отправляется клуб (например, школа, двор или больница)", status: 400 };
  }

  const description = String(b.description || "").replace(/\s+/g, " ").trim().slice(0, 420);
  if (description.length < 12) {
    return { ok: false as const, error: "Опишите своими словами, что именно и как сделает команда (минимум 12 символов)", status: 400 };
  }

  const catItem = b.categoryId
    ? COMMUNITY_ACTIVITY_CATALOG.find((x) => x.id === String(b.categoryId)) || inferTopicFromText(venueName, description)
    : inferTopicFromText(venueName, description);

  const signals = analyzeFreeFormSignals(description, []);
  const aidRub = clamp(Math.round(Number(b.aidRub || 0)), 0, 1_000_000);
  const aidEur = rubToEur(aidRub);
  if (aidEur > 0 && !isAdmin) {
    const limCheck = checkBankSpendingLimit(db, teamId, "stadium", aidEur);
    if (!limCheck.ok) {
      return { ok: false as const, error: limCheck.error, status: 400 };
    }
  }
  const curBudget = Math.round(Number(tObj.budget || 0));
  if (aidEur > 0 && aidEur > Math.max(0, curBudget) + 25_000) {
    return {
      ok: false as const,
      error: `Недостаточно бюджета клуба для материальной помощи (нужно ≈ €${fmtNumRu(aidEur)}, доступно €${fmtNumRu(curBudget)})`,
      status: 400,
    };
  }

  const rawPidList: string[] = Array.isArray(b.playerIds) ? b.playerIds.map(String) : [];
  const rosterAll = ctx.playersOfTeam
    ? ctx.playersOfTeam(teamId)
    : (db.players || []).filter((p: any) => p && p.teamId === teamId);
  const byId = new Map<string, any>(rosterAll.map((p: any) => [String(p.id), p]));
  const participants: CommunityActivityParticipant[] = [];
  for (const pid of [...new Set(rawPidList)].slice(0, 5)) {
    const p = byId.get(pid);
    if (p) participants.push({ id: String(p.id), name: String(p.name || "Игрок"), pos: p.pos || "" });
  }
  const includeCoach = !!b.includeCoach;
  const coachName = resolveClubCoachName(ctx, tObj);

  const plannedPromiseText = String(b.promiseText || "").replace(/\s+/g, " ").trim().slice(0, 140);
  const plannedPromiseDays = clamp(Math.round(Number(b.promiseDays || 14)), 3, 30);

  const activePromises: CommunityPromiseRecord[] = (db.communityPromises || []).filter(
    (p: any) => p && p.teamId === teamId && p.status === "active"
  );
  let fulfillingPromise: CommunityPromiseRecord | null = null;
  if (b.promiseIdToFulfill) {
    fulfillingPromise = activePromises.find((p) => p.id === String(b.promiseIdToFulfill)) || null;
  }
  if (!fulfillingPromise) {
    const vLow = venueName.toLowerCase();
    fulfillingPromise =
      activePromises.find((p) => {
        const pv = p.venueName.toLowerCase();
        return pv === vLow || (pv.length >= 4 && vLow.includes(pv)) || (vLow.length >= 4 && pv.includes(vLow));
      }) || null;
  }

  return {
    ok: true as const,
    tObj,
    catItem,
    dateInfo,
    venueName,
    description,
    participants,
    includeCoach,
    coachName,
    mediaMode: signals.inferredMedia,
    effortLevel: signals.inferredEffort,
    aidRub,
    aidEur,
    plannedPromiseText,
    plannedPromiseDays,
    fulfillingPromise,
  };
}

export function registerStadiumActivitiesRoutes(app: Express, ctx: StadiumActivitiesServerContext) {
  // Public People's Rating Leaderboard ("Народный рейтинг" — off-field community work!)
  app.get("/api/stadium/peoples-rating", (req: Request, res: Response) => {
    try {
      const comp = String(req.query.comp || "").trim().toLowerCase();
      let list = getPeoplesRatingLeaderboard(ctx);
      if (comp) {
        list = list.filter((x: any) => String(x.comp || "").toLowerCase() === comp);
      }
      res.json({
        leaderboard: list,
        rubPerEur: RUB_PER_EUR,
        updatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки народного рейтинга", 500);
    }
  });

  // Club Off-Field Community Hub ("Работа с обществом вне поля")
  app.get("/api/club/community-hub", ctx.needClub, (req: any, res: Response) => {
    try {
      const hub = getClubCommunityHub(ctx, req.tid);
      if (!hub) return ctx.fail(res, "Клуб не найден", 404);
      res.json(hub);
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки раздела работы с обществом", 500);
    }
  });

  // Credit 1 watched + clicked ad (long or short) toward the current community task (max 5 tasks / 24h)
  app.post("/api/club/community/ad-credit", ctx.needClub, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const tObj = ctx.team(req.tid);
      if (!tObj) return ctx.fail(res, "Клуб не найден", 404);
      const blockKey = String(req.body?.blockKey || "").trim();
      const actor = resolveActor(req);
      const credited = creditCommunityTaskAd(db, req.tid, blockKey, actor.actorKey, req.body?.adProof);
      if (!credited.ok) return ctx.fail(res, credited.error, 400);
      ctx.save();
      res.json({
        ok: 1,
        taskQuota: credited.quota,
        hub: getClubCommunityHub(ctx, req.tid),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка подтверждения рекламы", 500);
    }
  });

  // Step 1 of interactive visit: User's free-form plan -> spawns live dynamic scene at venue
  app.post("/api/club/community/start", ctx.needClub, async (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const quotaCheck = checkCommunityTaskReadyToExecute(db, req.tid);
      if (!quotaCheck.ok) return ctx.fail(res, quotaCheck.error, 400);

      const v = validateAndBuildVisitInput(ctx, req.tid, req.body || {}, req.me?.role === "admin");
      if (!v.ok) return ctx.fail(res, v.error, v.status);

      const prevDescriptions: string[] = (db.communityActivities || [])
        .filter((a: any) => a && a.teamId === req.tid)
        .slice(0, 6)
        .map((a: any) => String(a.description || ""));

      const scenario = await buildFreeFormVisitScene(ctx, {
        teamObj: v.tObj,
        catItem: v.catItem,
        dateInfo: v.dateInfo,
        venueName: v.venueName,
        description: v.description,
        participants: v.participants,
        includeCoach: v.includeCoach,
        aidRub: v.aidRub,
        fulfillingPromise: v.fulfillingPromise,
        plannedPromiseText: v.plannedPromiseText,
        prevDescriptions,
      });

      const pending: CommunityPendingVisitRecord = {
        id: ctx.uid(),
        teamId: req.tid,
        season: String(ctx.S()),
        requestId: null,
        promiseIdToFulfill: v.fulfillingPromise?.id || null,
        categoryId: v.catItem.id,
        categoryTitle: v.catItem.shortTitle,
        icon: v.catItem.icon,
        activityDate: v.dateInfo.dateStr,
        weekdayIndex: v.dateInfo.weekdayIndex,
        weekdayLabel: v.dateInfo.weekdayLabel,
        weekdayShort: v.dateInfo.weekdayShort,
        dayKind: v.dateInfo.dayKind,
        dayKindLabel: v.dateInfo.dayKindLabel,
        dayMultiplier: v.dateInfo.dayMultiplier,
        venueName: v.venueName,
        description: v.description,
        participants: v.participants,
        includeCoach: v.includeCoach,
        coachName: v.coachName,
        mediaMode: v.mediaMode,
        effortLevel: v.effortLevel,
        aidRub: v.aidRub,
        aidEur: v.aidEur,
        plannedPromiseText: v.plannedPromiseText,
        plannedPromiseDays: v.plannedPromiseDays,
        dilemmaKind: scenario.dilemmaKind,
        sceneTitle: scenario.sceneTitle,
        sceneText: scenario.sceneText,
        scenePromptHint: scenario.scenePromptHint,
        sceneSource: scenario.source,
        options: [],
        createdAt: new Date().toISOString(),
      };

      db.communityPendingVisits[req.tid] = pending;
      ctx.save();

      res.json({
        ok: 1,
        pendingVisit: sanitizePendingVisitForClient(pending),
        hub: getClubCommunityHub(ctx, req.tid),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка начала выезда к обществу", 500);
    }
  });

  // Cancel / re-plan an unresolved visit
  app.post("/api/club/community/cancel", ctx.needClub, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      if (db.communityPendingVisits?.[req.tid]) {
        delete db.communityPendingVisits[req.tid];
        ctx.save();
      }
      res.json({ ok: 1, hub: getClubCommunityHub(ctx, req.tid) });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка отмены выезда", 500);
    }
  });

  // Step 2 of interactive visit: User writes own free-form resolution -> evaluate sincerity & commit!
  app.post("/api/club/community/resolve", ctx.needClub, async (req: any, res: Response) => {
    try {
      const b = req.body || {};
      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const quotaCheck = checkCommunityTaskReadyToExecute(db, req.tid);
      if (!quotaCheck.ok) return ctx.fail(res, quotaCheck.error, 400);

      const pending: CommunityPendingVisitRecord | undefined = db.communityPendingVisits?.[req.tid];
      if (!pending || (b.visitId && pending.id !== String(b.visitId))) {
        return ctx.fail(res, "Активный выезд не найден — начните оформление заново", 404);
      }

      const tObj = ctx.team(req.tid);
      if (!tObj) return ctx.fail(res, "Клуб не найден", 404);

      const userResolution = String(b.userResolution || "").replace(/\s+/g, " ").trim().slice(0, 420);
      if (userResolution.length < 8) {
        return ctx.fail(res, "Напишите своими словами, как именно клуб поведёт себя на месте (минимум 8 символов)", 400);
      }

      const extraAidRub = clamp(Math.round(Number(b.extraAidRub || 0)), 0, 1_000_000);
      const totalAidRub = clamp(Number(pending.aidRub || 0) + extraAidRub, 0, 1_500_000);
      const totalAidEur = rubToEur(totalAidRub);
      if (totalAidEur > 0 && req.me?.role !== "admin") {
        const limCheck = checkBankSpendingLimit(db, req.tid, "stadium", totalAidEur);
        if (!limCheck.ok) return ctx.fail(res, limCheck.error, 400);
      }
      const curBudget = Math.round(Number(tObj.budget || 0));
      if (totalAidEur > 0 && totalAidEur > Math.max(0, curBudget) + 25_000) {
        return ctx.fail(
          res,
          `Недостаточно бюджета клуба для указанных трат (нужно ≈ €${fmtNumRu(totalAidEur)}, доступно €${fmtNumRu(curBudget)})`,
          400
        );
      }

      const catItem = inferTopicFromText(pending.venueName, pending.description, userResolution);
      const dateInfo = classifyCommunityDate(ctx, req.tid, pending.activityDate);
      const fulfillingPromise: CommunityPromiseRecord | null = pending.promiseIdToFulfill
        ? (db.communityPromises || []).find((p: any) => p && p.id === pending.promiseIdToFulfill && p.status === "active") || null
        : null;

      const newPromiseText = String(b.promiseText !== undefined ? b.promiseText : pending.plannedPromiseText || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 140);
      const newPromiseDays = clamp(
        Math.round(Number(b.promiseDays !== undefined ? b.promiseDays : pending.plannedPromiseDays || 14)),
        3,
        30
      );

      const committed = await finalizeCommunityVisitCommit(ctx, {
        tObj,
        teamId: req.tid,
        dateInfo,
        catItem,
        venueName: pending.venueName,
        description: pending.description,
        userResolution,
        sceneText: pending.sceneText,
        participants: pending.participants,
        includeCoach: pending.includeCoach,
        coachName: pending.coachName,
        mediaMode: pending.mediaMode,
        effortLevel: pending.effortLevel,
        aidRub: totalAidRub,
        requestId: null,
        fulfillingPromise,
        newPromiseText,
        newPromiseDays,
      });

      res.json({
        ok: 1,
        activity: committed.activity,
        promiseCreated: committed.promiseCreated,
        promiseFulfilled: committed.promiseFulfilled,
        hub: getClubCommunityHub(ctx, req.tid),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка завершения визита", 500);
    }
  });

  // Direct single-step endpoint (compatible with free-form inputs)
  app.post("/api/club/community/activity", ctx.needClub, async (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const quotaCheck = checkCommunityTaskReadyToExecute(db, req.tid);
      if (!quotaCheck.ok) return ctx.fail(res, quotaCheck.error, 400);

      const b = req.body || {};
      const v = validateAndBuildVisitInput(ctx, req.tid, b, req.me?.role === "admin");
      if (!v.ok) return ctx.fail(res, v.error, v.status);

      const userResolution = String(b.userResolution || "").replace(/\s+/g, " ").trim().slice(0, 420);
      const committed = await finalizeCommunityVisitCommit(ctx, {
        tObj: v.tObj,
        teamId: req.tid,
        dateInfo: v.dateInfo,
        catItem: v.catItem,
        venueName: v.venueName,
        description: v.description,
        userResolution,
        participants: v.participants,
        includeCoach: v.includeCoach,
        coachName: v.coachName,
        mediaMode: v.mediaMode,
        effortLevel: v.effortLevel,
        aidRub: v.aidRub,
        requestId: null,
        fulfillingPromise: v.fulfillingPromise,
        newPromiseText: v.plannedPromiseText,
        newPromiseDays: v.plannedPromiseDays,
      });

      res.json({
        ok: 1,
        activity: committed.activity,
        promiseCreated: committed.promiseCreated,
        promiseFulfilled: committed.promiseFulfilled,
        hub: getClubCommunityHub(ctx, req.tid),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка проведения акции вне поля", 500);
    }
  });

  // Public Matchday Tickets/Show/Attendance snapshot for Match page
  app.get("/api/stadium/activities/fixture/:id", (req: Request, res: Response) => {
    try {
      const f = ctx.fx(String(req.params.id || ""));
      if (!f) return ctx.fail(res, "Матч не найден", 404);
      const impact = buildStadiumMatchImpact(ctx, f);
      res.json({
        fixtureId: f.id,
        status: f.status,
        attendance: f.attendance || null,
        preview: impact,
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки активности стадиона", 500);
    }
  });

  // Club Matchday Hub
  app.get("/api/club/matchday-hub", ctx.needClub, (req: any, res: Response) => {
    try {
      const hub = getClubMatchdayHub(ctx, req.tid);
      if (!hub) return ctx.fail(res, "Клуб не найден", 404);
      res.json(hub);
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки стадионов и билетов", 500);
    }
  });

  // Home Club updates Ticket Price (RUB), Friendly Away Quota (0..50%), Pre-Match Creative Show & Audience Campaign
  app.post("/api/club/stadium/plan", ctx.needClub, (req: any, res: Response) => {
    try {
      const b = req.body || {};
      const f = ctx.fx(String(b.fixtureId || ""));
      if (!f) return ctx.fail(res, "Матч не найден", 404);
      if (ctx.isIntraSquad(f)) return ctx.fail(res, "Недоступно для внутрикомандного спарринга", 400);
      if (f.home !== req.tid) return ctx.fail(res, "Только клуб-хозяин может настраивать домашние билеты и шоу", 403);

      const lock = getFixtureEditLockInfo(ctx, f);
      if (lock.locked && req.me?.role !== "admin") {
        return ctx.fail(res, lock.reason, 400);
      }

      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const plan = getOrBuildDefaultPlan(ctx, f, { persist: true });

      if (b.homeTicketPriceRub !== undefined) {
        const p = Math.round(Number(b.homeTicketPriceRub));
        if (!Number.isFinite(p) || p < 1 || p > 100_000) {
          return ctx.fail(res, "Укажите среднюю цену билета от 1 ₽ до 100 000 ₽", 400);
        }
        plan.homeTicketPriceRub = p;
        if (plan.awayResalePriceRub > p) plan.awayResalePriceRub = p;
      }

      const comp = String(f.comp || "rpl").toLowerCase();
      const isNeutral = !!(f?.neutralField || ctx.isFinalMatch(f));
      if (comp === "friendly" && !isNeutral) {
        if (b.homeQuotaChoicePct !== undefined) {
          const qp = Math.round(Number(b.homeQuotaChoicePct));
          if (!Number.isFinite(qp) || qp < 0 || qp > 50) {
            return ctx.fail(res, "Гостевая квота в товарищеском матче должна быть от 0% до 50%", 400);
          }
          plan.homeQuotaChoicePct = qp;
        }
      } else {
        plan.homeQuotaChoicePct = comp === "rpl" ? 7 : 10;
      }
      plan.awayPaymentGuarantee = false;

      if (Array.isArray(b.showActivities)) {
        const validSet = new Set<string>(SHOW_ACTIVITY_CATALOG.map((x) => x.id));
        plan.showActivities = [...new Set(b.showActivities.map(String).filter((x: string) => validSet.has(x)))] as ShowActivityId[];
      }
      if (b.starArtistName !== undefined) {
        plan.starArtistName = String(b.starArtistName || "").trim().slice(0, 90);
      }
      if (b.bannerText !== undefined) {
        plan.bannerText = String(b.bannerText || "").trim().slice(0, 110);
      }
      if (Array.isArray(b.homeOutreach)) {
        const validOut = new Set<string>(FAN_OUTREACH_CATALOG.map((x) => x.id));
        plan.homeOutreach = [...new Set(b.homeOutreach.map(String).filter((x: string) => validOut.has(x)))] as FanOutreachId[];
      }
      if (b.homeAppealText !== undefined) {
        plan.homeAppealText = String(b.homeAppealText || "").trim().slice(0, 160);
      }

      // User-authored Creative Workshop fields
      if (b.customShowTitle !== undefined) {
        plan.customShowTitle = String(b.customShowTitle || "").trim().slice(0, 80);
      }
      if (b.customShowText !== undefined) {
        plan.customShowText = String(b.customShowText || "").trim().slice(0, 500);
      }
      if (b.customShowBudgetRub !== undefined) {
        const sb = Math.round(Number(b.customShowBudgetRub));
        if (!Number.isFinite(sb) || sb < 0 || sb > 25_000_000) {
          return ctx.fail(res, "Бюджет шоу-программы должен быть от 0 ₽ до 25 000 000 ₽", 400);
        }
        plan.customShowBudgetRub = sb;
      }
      if (b.customOutreachText !== undefined) {
        plan.customOutreachText = String(b.customOutreachText || "").trim().slice(0, 450);
      }
      if (b.customOutreachBudgetRub !== undefined) {
        const ob = Math.round(Number(b.customOutreachBudgetRub));
        if (!Number.isFinite(ob) || ob < 0 || ob > 10_000_000) {
          return ctx.fail(res, "Бюджет работы с аудиторией должен быть от 0 ₽ до 10 000 000 ₽", 400);
        }
        plan.customOutreachBudgetRub = ob;
      }

      const preview = previewMatchdayAttendance(ctx, f, plan);
      if (preview.awayQuotaSeats <= 0) {
        plan.awayBuyoutPct = 0;
      }

      // Check VLF Bank spending limit and budget can reasonably cover show & audience costs
      const tObj = ctx.team(req.tid);
      const showCostEur = rubToEur(preview.homeShowCostRub + preview.homeOutreachCostRub);
      if (showCostEur > 0 && req.me?.role !== "admin") {
        const limCheck = checkBankSpendingLimit(db, req.tid, "stadium", showCostEur);
        if (!limCheck.ok) return ctx.fail(res, limCheck.error, 400);
      }
      const budgetEur = Math.round(Number(tObj?.budget || 0));
      if (showCostEur > Math.max(0, budgetEur) + 50_000) {
        return ctx.fail(
          res,
          `Недостаточно бюджета клуба для выбранного шоу (требуется ≈ €${fmtNumRu(showCostEur)}, доступно €${fmtNumRu(budgetEur)})`,
          400
        );
      }

      plan.homeConfiguredByClub = true;
      plan.homeUpdatedAt = new Date().toISOString();
      plan.autoActivatedMotShow = false;
      db.stadiumMatchPlans[f.id] = plan;

      ctx.save();
      res.json({
        ok: 1,
        plan,
        forecast: preview,
        hub: getClubMatchdayHub(ctx, req.tid),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка сохранения плана матча", 500);
    }
  });

  // Away Club buys out away tickets from active quota, sets fan resale price, creates custom away campaign
  app.post("/api/club/stadium/away-tickets", ctx.needClub, (req: any, res: Response) => {
    try {
      const b = req.body || {};
      const f = ctx.fx(String(b.fixtureId || ""));
      if (!f) return ctx.fail(res, "Матч не найден", 404);
      if (ctx.isIntraSquad(f)) return ctx.fail(res, "Недоступно для внутрикомандного спарринга", 400);
      if (f.away !== req.tid) return ctx.fail(res, "Выкупать гостевую квоту может только команда-гость", 403);

      const lock = getFixtureEditLockInfo(ctx, f);
      if (lock.locked && req.me?.role !== "admin") {
        return ctx.fail(res, lock.reason, 400);
      }

      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const plan = getOrBuildDefaultPlan(ctx, f, { persist: true });
      const curQuota = resolveFixtureQuotaRule(ctx, f, plan);
      const comp = String(f.comp || "rpl").toLowerCase();
      const isNeutral = !!(f?.neutralField || ctx.isFinalMatch(f));
      plan.awayPaymentGuarantee = false;
      if (comp !== "friendly" || isNeutral) {
        plan.homeQuotaChoicePct = comp === "rpl" ? 7 : 10;
      }

      const curCap = resolveFixtureCapacity(ctx, f);
      const curAwaySeats = isNeutral
        ? Math.floor(curCap * 0.5)
        : curQuota.effectiveAwayQuotaPct <= 0
          ? 0
          : Math.max(40, Math.round(curCap * (curQuota.effectiveAwayQuotaPct / 100)));

      if (b.awayBuyoutPct !== undefined) {
        const pct = clamp(Math.round(Number(b.awayBuyoutPct || 0)), 0, 100);
        if (pct > 0 && curAwaySeats <= 0) {
          return ctx.fail(res, "Клуб-хозяин не выделил гостевую квоту (0%) на этот товарищеский матч", 400);
        }
        plan.awayBuyoutPct = pct;
      }
      if (b.awayResalePriceRub !== undefined) {
        const rp = Math.round(Number(b.awayResalePriceRub));
        if (!Number.isFinite(rp) || rp < 0 || rp > plan.homeTicketPriceRub) {
          return ctx.fail(
            res,
            `Цена перепродажи своим болельщикам должна быть от 0 ₽ до цены хозяев (${fmtRub(plan.homeTicketPriceRub)})`,
            400
          );
        }
        plan.awayResalePriceRub = rp;
      }
      if (Array.isArray(b.awayOutreach)) {
        const validOut = new Set<string>(FAN_OUTREACH_CATALOG.map((x) => x.id));
        plan.awayOutreach = [...new Set(b.awayOutreach.map(String).filter((x: string) => validOut.has(x)))] as FanOutreachId[];
      }
      if (b.awayAppealText !== undefined) {
        plan.awayAppealText = String(b.awayAppealText || "").trim().slice(0, 160);
      }
      if (b.customAwayPlanText !== undefined) {
        plan.customAwayPlanText = String(b.customAwayPlanText || "").trim().slice(0, 450);
      }
      if (b.customAwayBudgetRub !== undefined) {
        const ab = Math.round(Number(b.customAwayBudgetRub));
        if (!Number.isFinite(ab) || ab < 0 || ab > 10_000_000) {
          return ctx.fail(res, "Бюджет выездной кампании должен быть от 0 ₽ до 10 000 000 ₽", 400);
        }
        plan.customAwayBudgetRub = ab;
      }

      const preview = previewMatchdayAttendance(ctx, f, plan);
      const aObj = ctx.team(req.tid);
      const maxOutlayEur = rubToEur(preview.awayBuyoutGrossRub + preview.awayOutreachCostRub);
      if (maxOutlayEur > 0 && req.me?.role !== "admin") {
        const limCheck = checkBankSpendingLimit(db, req.tid, "stadium", maxOutlayEur);
        if (!limCheck.ok) return ctx.fail(res, limCheck.error, 400);
      }
      const budgetEur = Math.round(Number(aObj?.budget || 0));
      if (maxOutlayEur > Math.max(0, budgetEur) + 50_000) {
        return ctx.fail(
          res,
          `Недостаточно бюджета для выкупа гостевых билетов (требуется до €${fmtNumRu(maxOutlayEur)}, доступно €${fmtNumRu(budgetEur)})`,
          400
        );
      }

      plan.awayConfiguredByClub = true;
      plan.awayUpdatedAt = new Date().toISOString();
      db.stadiumMatchPlans[f.id] = plan;

      ctx.save();
      res.json({
        ok: 1,
        plan,
        forecast: preview,
        hub: getClubMatchdayHub(ctx, req.tid),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка оформления гостевых билетов", 500);
    }
  });

  // Live Interactive AI Producer & Crowd Buzz preview for user-authored matchday ideas
  app.post("/api/club/stadium/creative-preview", ctx.needClub, async (req: any, res: Response) => {
    try {
      const b = req.body || {};
      const f = ctx.fx(String(b.fixtureId || ""));
      if (!f) return ctx.fail(res, "Матч не найден", 404);
      if (ctx.isIntraSquad(f)) return ctx.fail(res, "Недоступно для внутрикомандного спарринга", 400);

      const isHomeRole = f.home === req.tid;
      const isAwayRole = f.away === req.tid;
      if (!isHomeRole && !isAwayRole) {
        return ctx.fail(res, "Клуб не участвует в этом матче", 403);
      }

      if (!ctx.hasLLM?.() || !ctx.llmJSON || !ctx.aiCtxRun) {
        return ctx.fail(res, "Модуль ИИ сейчас не настроен — вы можете сохранить свою программу, и она всё равно сработает на матче.", 503);
      }

      const hName = ctx.tn(f.home);
      const aName = ctx.tn(f.away);
      const myTeam = ctx.team(req.tid);
      const oppName = isHomeRole ? aName : hName;
      const compName = ctx.compName(f.comp);
      const cap = resolveFixtureCapacity(ctx, f);
      const motInfo = ctx.getMatchOfTheTourInfo(f);

      let promptContext: Record<string, any> = {};
      if (isHomeRole) {
        const showTitle = String(b.customShowTitle || "").trim().slice(0, 80);
        const showText = String(b.customShowText || "").trim().slice(0, 500);
        const showBudget = clamp(Math.round(Number(b.customShowBudgetRub || 0)), 0, 25_000_000);
        const outText = String(b.customOutreachText || "").trim().slice(0, 450);
        const outBudget = clamp(Math.round(Number(b.customOutreachBudgetRub || 0)), 0, 10_000_000);
        const appeal = String(b.homeAppealText || "").trim().slice(0, 160);
        const priceRub = clamp(Math.round(Number(b.homeTicketPriceRub || 1000)), 1, 100_000);
        const quotaPct = clamp(Math.round(Number(b.homeQuotaChoicePct ?? 10)), 0, 50);

        if (!showTitle && !showText && !outText && !appeal) {
          return ctx.fail(res, "Напишите свою задумку шоу или кампании для болельщиков, чтобы продюсер и трибуны могли на неё отреагировать.", 400);
        }
        promptContext = {
          role: "хозяин матча",
          club: hName,
          opponent: oppName,
          city: myTeam?.city || "",
          comp: compName,
          isMatchOfTheTour: motInfo.isMatchOfTheTour,
          capacity: cap,
          ticketPriceRub: priceRub,
          awayQuotaPct: quotaPct,
          showTitle,
          showConcept: showText,
          showBudgetRub: showBudget,
          audienceCampaign: outText,
          audienceBudgetRub: outBudget,
          clubAppeal: appeal,
        };
      } else {
        const awayText = String(b.customAwayPlanText || "").trim().slice(0, 450);
        const awayBudget = clamp(Math.round(Number(b.customAwayBudgetRub || 0)), 0, 10_000_000);
        const appeal = String(b.awayAppealText || "").trim().slice(0, 160);
        const buyoutPct = clamp(Math.round(Number(b.awayBuyoutPct || 0)), 0, 100);
        const resaleRub = clamp(Math.round(Number(b.awayResalePriceRub || 0)), 0, 100_000);

        if (!awayText && !appeal && buyoutPct === 0) {
          return ctx.fail(res, "Опишите задумку выездной поддержки или выберите выкуп сектора, чтобы оценить отклик фанатов.", 400);
        }
        promptContext = {
          role: "команда в гостях",
          club: aName,
          opponent: oppName,
          comp: compName,
          awayBuyoutPct: buyoutPct,
          awayResalePriceRub: resaleRub,
          awayCampaign: awayText,
          awayCampaignBudgetRub: awayBudget,
          awayAppeal: appeal,
        };
      }

      const sys =
        "Ты остроумный футбольный шоу-продюсер стадиона и голос болельщиков в России. " +
        "Клуб прислал свою авторскую идею предматчевой программы, акций для болельщиков и бюджет в рублях. " +
        "Оцени живо и конкретно: насколько это цепляет живых людей на трибунах, и соразмерен ли указанный бюджет масштабу обещанного. " +
        "Если бюджет 0 ₽ под грандиозный концерт мировой звезды и тысячу дронов — иронично подколи за нехватку сметы; если же идея искренняя, локальная, тёплая или смелая и с честным бюджетом — поддержи живо! " +
        "Никаких сухих канцеляризмов и без упоминания «очков», «процентов рейтинга» или «алгоритма».";

      const userPrompt = JSON.stringify({
        ...promptContext,
        outputSchema: {
          headline: "яркий короткий заголовок задумки до 65 символов",
          verdictBadge: "короткая метка 2-4 слова (например: 'Живая идея', 'Берёт за душу', 'Мало бюджета', 'Шумный движ', 'Пока сыровато')",
          productionFitNote: "1-2 предложения о том, как идея выглядит на стадионе и хватает ли заложенного бюджета в рублях",
          fanReactions: ["реальная реплика болельщика/ультрас №1 прямо по деталям задумки", "реплика болельщика/семьи №2"],
          producerTip: "1 конкретный совет, как докрутить задумку перед матчем",
        },
      });

      const ai = await ctx.aiCtxRun(() =>
        ctx.llmJSON!(sys, userPrompt, { json: true, task: "stadium_creative_preview", temp: 0.85, max: 650 })
      );

      if (!ai || typeof ai !== "object" || (!ai.headline && !ai.productionFitNote)) {
        return ctx.fail(res, "Не удалось получить развёрнутый отклик продюсера от ИИ. Попробуйте ещё раз.", 502);
      }

      const cleanStr = (v: any, maxLen: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, maxLen);
      const previewRec: StadiumCreativePreviewRecord = {
        role: isHomeRole ? "home" : "away",
        headline: cleanStr(ai.headline, 80) || "Авторская программа на матч",
        verdictBadge: cleanStr(ai.verdictBadge, 40) || "На рассмотрении",
        productionFitNote: cleanStr(ai.productionFitNote, 260) || "",
        fanReactions: Array.isArray(ai.fanReactions)
          ? ai.fanReactions.map((x: any) => cleanStr(x, 180)).filter(Boolean).slice(0, 3)
          : [],
        producerTip: cleanStr(ai.producerTip, 200) || "",
        source: "ai",
        evaluatedAt: new Date().toISOString(),
      };

      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const plan = getOrBuildDefaultPlan(ctx, f, { persist: true });
      if (isHomeRole) plan.creativePreviewHome = previewRec;
      else plan.creativePreviewAway = previewRec;
      db.stadiumMatchPlans[f.id] = plan;
      ctx.save();

      res.json({ ok: 1, preview: previewRec });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка ИИ-оценки программы матча", 502);
    }
  });

  // Submit Season Ticket ("Абонементы") parameters — strictly 1 time per season and BEFORE first RPL match; AI evaluates total buyers once upon Admin check
  app.post("/api/club/stadium/season-tickets", ctx.needClub, async (req: any, res: Response) => {
    try {
      const b = req.body || {};
      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const tObj = ctx.team(req.tid);
      if (!tObj) return ctx.fail(res, "Клуб не найден", 404);

      const stState = getClubSeasonTicketState(ctx, req.tid);
      if (!stState) return ctx.fail(res, "Не удалось определить параметры арены клуба", 400);
      if (stState.launched) {
        return ctx.fail(res, `Сезонный абонемент можно настроить только 1 раз за сезон — заявка на сезон ${stState.season} уже подана.`, 400);
      }
      if (stState.rplWindowClosed) {
        return ctx.fail(
          res,
          stState.rplWindowReason || `Настройку сезонного абонемента можно выполнить только до начала первого матча РПЛ сезона ${stState.season}.`,
          400
        );
      }

      const priceRub = Math.round(Number(b.priceRub));
      if (!Number.isFinite(priceRub) || priceRub < 1 || priceRub > 500_000) {
        return ctx.fail(res, "Укажите цену абонемента от 1 ₽ до 500 000 ₽", 400);
      }
      const quotaPct = clamp(Math.round(Number(b.quotaPct ?? 25)), 5, stState.maxAllowedQuotaPct);
      const includeCup = b.includeCup === undefined ? true : !!b.includeCup;
      const maxQuotaSeats = Math.max(10, Math.round(stState.homeQuotaSeats * (quotaPct / 100)));

      const key = `${stState.season}:${req.tid}`;
      const nowIso = new Date().toISOString();

      const campaign: SeasonTicketCampaignRecord = {
        key,
        teamId: req.tid,
        season: stState.season,
        comp: stState.comp,
        capacity: stState.capacity,
        homeQuotaSeats: stState.homeQuotaSeats,
        quotaPct,
        maxQuotaSeats,
        priceRub,
        fairPassAnchorRub: stState.fairPassAnchorRub,
        includeCup,
        homeLeagueMatchesCount: Math.max(1, stState.remainingHomeLeagueMatches || stState.totalHomeLeagueMatches),
        soldCount: 0,
        grossRevenueRub: 0,
        grossRevenueEur: 0,
        demandSummary:
          "Заявка на сезонные абонементы принята. Перед 1-м туром администратор проверит абонементы, и нейросеть сразу посчитает число покупателей на весь сезон.",
        audienceNote: "Ожидает проверки администратора (кнопка «Проверить абонементы»).",
        status: "pending",
        freeMatchTickets: true,
        launched: true,
        launchedAt: nowIso,
      };

      db.clubSeasonTickets[key] = campaign;
      ctx.save();
      res.json({
        ok: 1,
        campaign,
        hub: getClubMatchdayHub(ctx, req.tid),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка подачи настроек абонементов", 500);
    }
  });

  // Admin: list submitted season ticket campaigns for current season
  app.get("/api/admin/stadium/season-tickets", ctx.admin, (req: any, res: Response) => {
    try {
      const season = req.query?.season ? String(req.query.season) : undefined;
      res.json(getAdminSeasonTicketsOverview(ctx, season));
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки заявок на абонементы", 500);
    }
  });

  // Admin: verify & AI-evaluate all pending season ticket campaigns once for the whole season
  app.post("/api/admin/stadium/season-tickets/evaluate", ctx.admin, async (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      ensureStadiumActivitiesDb(db);
      const b = req.body || {};
      const curSeason = String(b.season || ctx.S());
      const filterIds = Array.isArray(b.teamIds) && b.teamIds.length ? new Set(b.teamIds.map(String)) : null;

      const pendingCampaigns = Object.values(db.clubSeasonTickets || {}).filter((c: any) => {
        if (!c || !c.launched || String(c.season || "") !== curSeason) return false;
        if (isSeasonTicketEvaluated(c)) return false;
        if (filterIds && !filterIds.has(String(c.teamId))) return false;
        return true;
      }) as SeasonTicketCampaignRecord[];

      const nowIso = new Date().toISOString();
      const gameDate = ctx.getCurrentGameDate ? ctx.getCurrentGameDate() : nowIso.slice(0, 10);
      const results: any[] = [];

      for (const campaign of pendingCampaigns) {
        const tObj = ctx.team(campaign.teamId);
        if (!tObj) continue;

        const demand = await evaluateSeasonTicketDemand(ctx, campaign.teamId, {
          priceRub: campaign.priceRub,
          quotaPct: campaign.quotaPct,
          includeCup: campaign.includeCup,
          fairPassAnchorRub: campaign.fairPassAnchorRub,
          homeLeagueMatchesCount: campaign.homeLeagueMatchesCount,
        });
        if (!demand) continue;

        campaign.status = "evaluated";
        campaign.maxQuotaSeats = demand.maxQuotaSeats;
        campaign.soldCount = demand.soldCount;
        campaign.grossRevenueRub = demand.grossRevenueRub;
        campaign.grossRevenueEur = demand.grossRevenueEur;
        campaign.demandSummary = demand.demandSummary;
        campaign.audienceNote = demand.audienceNote;
        campaign.evalSource = demand.evalSource;
        campaign.freeMatchTickets = true;
        campaign.evaluatedAt = nowIso;

        const oldB = Math.round(Number(tObj.budget || 0));
        const newB = oldB + campaign.grossRevenueEur;
        tObj.budget = newB;

        db.budgetHistory.push({
          id: ctx.uid(),
          teamId: tObj.id,
          type: "stadium_season_tickets",
          typeLabel: "Сезонные абонементы",
          amount: campaign.grossRevenueEur,
          oldBudget: oldB,
          newBudget: newB,
          description: `Сезонные абонементы (${demand.evalSource === "ai" ? "подсчёт ИИ" : "расчёт"}): продано ${fmtNumRu(campaign.soldCount)} шт. из квоты ${fmtNumRu(campaign.maxQuotaSeats)} (${campaign.quotaPct}%) по ${fmtRub(campaign.priceRub)} — всего ${fmtRub(campaign.grossRevenueRub)} (вход на домашние матчи для владельцев бесплатный)`,
          date: gameDate,
          timestamp: nowIso,
          season: curSeason,
        });

        db.clubNotifications.unshift({
          id: ctx.uid(),
          teamId: tObj.id,
          type: "stadium_season_tickets",
          title: "Итоги продаж сезонных абонементов",
          message: `🎫 Администратор провёл проверку абонементов на сезон ${curSeason}. Продано: ${fmtNumRu(campaign.soldCount)} из ${fmtNumRu(campaign.maxQuotaSeats)} (${campaign.evalSource === "ai" ? "подсчитал ИИ" : "расчёт"}). На счёт клуба зачислено ${fmtRub(campaign.grossRevenueRub)} (${rubToEur(campaign.grossRevenueRub).toLocaleString("ru-RU")} €).`,
          createdAt: Date.now(),
          date: nowIso,
          read: false,
        });
        if (db.clubNotifications.length > 500) db.clubNotifications.length = 500;

        results.push({
          teamId: tObj.id,
          teamName: tObj.name,
          soldCount: campaign.soldCount,
          maxQuotaSeats: campaign.maxQuotaSeats,
          grossRevenueRub: campaign.grossRevenueRub,
          grossRevenueEur: campaign.grossRevenueEur,
          evalSource: campaign.evalSource,
          demandSummary: campaign.demandSummary,
        });
      }

      if (results.length > 0) {
        ctx.save();
      }

      res.json({
        ok: 1,
        season: curSeason,
        evaluatedNowCount: results.length,
        results,
        overview: getAdminSeasonTicketsOverview(ctx, curSeason),
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка проверки и подсчёта абонементов", 500);
    }
  });
}
