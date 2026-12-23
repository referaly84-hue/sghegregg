import type { Express, Request, Response } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

export interface MatchTvExpertProfile {
  id: string;
  name: string;
  shortName: string;
  isHost?: boolean;
  poolKind?: "core" | "veteran_random" | "referee";
  roleTitle: string;
  badge: string;
  specialty: string;
  speechStyle: string;
  bio: string;
  avatarUrl: string;
  accent: string;
  initials: string;
  forecastStyle: string;
}

export interface MatchTvShowLine {
  id: string;
  index: number;
  actIndex: number;
  actTitle: string;
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  speakerBadge: string;
  accent: string;
  text: string;
  topicTag: string;
  focusComp?: string;
  focusTeamId?: string;
  focusTeamName?: string;
  focusPlayerId?: string;
  focusPlayerName?: string;
  focusFixtureId?: string;
  predictionId?: string;
  durationSec: number;
  startSec: number;
  endSec: number;
}

export interface MatchTvShowAct {
  actIndex: number;
  title: string;
  subtitle: string;
  startSec: number;
  endSec: number;
  replicaCount: number;
}

export interface MatchTvExpertPrediction {
  id: string;
  episodeId: string;
  dateStr: string;
  expertId: string;
  expertName: string;
  expertAccent: string;
  fixtureId: string;
  comp: string;
  compLabel: string;
  homeId: string;
  awayId: string;
  homeName: string;
  awayName: string;
  matchDate: string;
  matchTime: string;
  predHomeGoals: number;
  predAwayGoals: number;
  predictedScore: string;
  predictedOutcome: "1" | "X" | "2";
  scenarioTitle: string;
  scenarioText: string;
  status: "pending" | "exact" | "outcome" | "missed" | "void";
  resultScore?: string;
  pointsEarned: number;
  settledAt?: number;
}

export interface MatchTvThemeSpec {
  id: string;
  dedicationTitle: string;
  dedicationSubtitle: string;
  tagline: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  accentPrimary: string;
  accentSecondary: string;
  badgeBg: string;
}

export interface MatchTvPlayedRoundMeta {
  roundKey: string;
  comp: string;
  compLabel: string;
  roundLabel: string;
  displayTitle: string;
  playedCount: number;
  totalInRound: number;
  isComplete: boolean;
  latestDate: string;
  matchPairs: Array<{
    fixtureId: string;
    homeId?: string;
    awayId?: string;
    homeName: string;
    awayName: string;
    compLabel: string;
    round: string;
    derby?: boolean;
    isMatchOfTheTour?: boolean;
    matchOfTheTourReason?: string;
  }>;
}

export type MatchTvProgramId = "midnight" | "daytime" | "night_forecast";

export interface MatchTvProgramConfig {
  id: MatchTvProgramId;
  enabled: boolean;
  title: string;
  triggerMode: "daily_time" | "auto_on_round_or_time" | "fixed_time" | "disabled";
  scheduleTime: string; // HH:MM MSK
  posterLeadMinutes: number;
  publishTelegram: boolean;
  aiNote: string;
}

export interface MatchTvScheduleConfig {
  secondSlotMode: "auto_on_round_or_time" | "fixed_time" | "disabled";
  secondSlotTime: string; // HH:MM MSK
  posterLeadMinutes: number;
}

export interface MatchTvEpisode {
  id: string;
  episodeNumber: number;
  dateStr: string;
  dateLabelRu: string;
  season: string;
  slotType?: MatchTvProgramId;
  showBrand?: string;
  posterTimeLabel?: string;
  plannedAirAt?: number;
  artworkUrl?: string;
  title: string;
  subtitle: string;
  theme: MatchTvThemeSpec;
  posterHeadline: string;
  posterPreviewText: string;
  posterAgenda: string[];
  posterPublishedAt: number;
  scheduledStartLabel: string;
  createdAt: number;
  airStartedAt: number;
  durationSec: number;
  replicaCount: number;
  avgSecPerReplica: number;
  generatedBy: "ai" | "hybrid" | "engine";
  focusedRound?: MatchTvPlayedRoundMeta;
  upcomingRoundTitle?: string;
  hostId: string;
  panelIds: string[];
  cast: MatchTvExpertProfile[];
  acts: MatchTvShowAct[];
  lines: MatchTvShowLine[];
  predictions: MatchTvExpertPrediction[];
  settledPrevSummary: Array<{
    expertName: string;
    matchTitle: string;
    predictedScore: string;
    resultScore: string;
    status: "exact" | "outcome" | "missed" | "void";
    pointsEarned: number;
  }>;
  highlights: string[];
  todayMatchesPreview: Array<{
    id: string;
    compLabel: string;
    pair: string;
    time: string;
    round: string;
  }>;
  playedMomentsPreview: Array<{
    fixtureId: string;
    compLabel?: string;
    round?: string;
    pair: string;
    score: string;
    keyMoments: string[];
    turningPoint?: string;
    motm?: string;
  }>;
  snapshotMeta: {
    doneMatchesCount: number;
    todayMatchesCount: number;
    upcomingMatchesCount: number;
    transfersCount: number;
    rplLeader?: string;
    fnlLeader?: string;
    topScorer?: string;
    focusedRoundTitle?: string;
  };
}

export interface MatchTvShowContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  admin: any;
  fail: (res: Response, msg: string, code?: number) => void;
  uid: () => string;
  esc: (s: any) => string;
  tn: (id: string) => string;
  team: (id: string) => any;
  pubTeam: (t: any) => any;
  compName: (f: any) => string;
  roundLabel: (f: any) => string;
  seasonFx: () => any[];
  table: (comp: string) => any[];
  getMatch: (id: string) => any;
  player: (id: string) => any;
  rosterOf: (tid: string) => any[];
  getCoachForTeam: (tid: string) => any;
  ensureNationalTeam: (teamType?: "main" | "u21") => any;
  enrichNationalBreak: (brk: any, teamType?: "main" | "u21") => any;
  nowMskParts: () => { dateStr: string; hour: number; minute: number };
  ruDateStr: (dateStr: string) => string;
  getMatchOfTheTourInfo?: (f: any) => { isMatchOfTheTour: boolean; reason: string; manual: boolean | null };
  hasLlmKeys: () => boolean;
  llmJSON: (sys: string, user: string, opts?: any) => Promise<any>;
  runWithAiCtx: <T>(cap: number, fn: () => Promise<T>) => Promise<T>;
  renderSvgToPngBuffer?: (svg: string, width?: number) => Promise<Buffer>;
  resolveTeamLogoUri?: (teamIdOrName: string) => Promise<string | undefined>;
  getTeamColors?: (teamName: string) => { primary: string; secondary: string };
  deliverShowToTelegram?: (payload: {
    episode: MatchTvEpisode;
    posterBuffer?: Buffer;
    actIndex?: number;
    textHtml: string;
    captionHtml?: string;
    kind: string;
  }) => Promise<boolean>;
  isTelegramNightlyShowEnabled?: () => boolean;
}

export const MATCHTV_EXPERTS: MatchTvExpertProfile[] = [
  {
    id: "cherdantsev",
    name: "Георгий Черданцев",
    shortName: "Черданцев",
    poolKind: "core",
    roleTitle: "Участник студии · драматургия и нерв игры",
    badge: "Студия ТВ",
    accent: "#b91c1c",
    initials: "ГЧ",
    avatarUrl: "/assets/aistudio/Georgiy_Cherdantsev_9f2150de.jpg",
    specialty: "Главные вывески тура, эмоции, переломные минуты и живые споры",
    speechStyle:
      "Говорит живо, образно и с нервом, сразу ловит драму момента и задаёт острые вопросы коллегам; может эмоционально вспыхнуть из-за концовки или спорного гола, но мгновенно подхватывает чужую мысль и перекидывает мостик к следующему матчу.",
    bio: "Открывает дискуссию, задаёт темп разговора в студии и сам активно вступает в споры о тактике, характере команд и исходах матчей.",
    forecastStyle: "Ждёт ярких сценариев, волевых побед и драматичных концовок (2:1, 3:2).",
  },
  {
    id: "shnyakin",
    name: "Дмитрий Шнякин",
    shortName: "Шнякин",
    poolKind: "core",
    roleTitle: "Участник студии · сюжеты, детали и статистика",
    badge: "Студия ТВ",
    accent: "#7c3aed",
    initials: "ДШ",
    avatarUrl: "/assets/aistudio/2e8ebf1efb61bb6b68f0347d1d691dfe65fe9d61c5cb7404726367_7dd85998.jpg",
    specialty: "Детали игроков, психология раздевалки, серии и точная фактура",
    speechStyle:
      "Быстрый, ироничный и наблюдательный: цепляется за язык тела футболистов, скрытые статистические серии, реакции тренеров на бровке и удачные/неудачные замены; органично продолжает тезис собеседника живым примером.",
    bio: "Собирает человеческие истории, тонкие игровые наблюдения и точные факты сезона, связывая цифры таблицы с происходящим на поле.",
    forecastStyle: "Ищет баланс между игровой формой лидеров и скрытой статистикой (2:1, 1:1, 2:2).",
  },
  {
    id: "pisarev",
    name: "Николай Писарев",
    shortName: "Писарев",
    poolKind: "core",
    roleTitle: "Тренерский взгляд · схемы, структура и замены",
    badge: "Тренерский взгляд",
    accent: "#0f766e",
    initials: "НП",
    avatarUrl: "/assets/aistudio/otmazatsya-prosche-pisarev-s_318758e4.jpg",
    specialty: "Построение линий, прессинг, перестроения и работа тренерских штабов",
    speechStyle:
      "Взвешенный, обстоятельный, с интонацией практикующего тренера: раскладывает эпизод через расстояния между линиями, выбор позиции опорников, ширину атаки и своевременность замен. Не кричит, а аргументирует по делу.",
    bio: "Даёт студии спокойный тренерский фундамент: объясняет, почему сломалась структура игры, кто проиграл центр поля и что изменил перерыв.",
    forecastStyle: "Опирается на организацию обороны и класс состава (1:0, 2:0, 1:1).",
  },
  {
    id: "shirokov",
    name: "Роман Широков",
    shortName: "Широков",
    poolKind: "core",
    roleTitle: "Экс-капитан сборной · жёсткая прямота и футбольный ум",
    badge: "Бывший капитан",
    accent: "#2563eb",
    initials: "РШ",
    avatarUrl: "/assets/aistudio/roman-shirokov-ne-skazal-by-_8b98b888.jpg",
    specialty: "Качество решений с мячом, самоотдача звёзд и разбор ошибок без скидок",
    speechStyle:
      "Прямолинейный, колючий, с лёгким сарказмом: не сглаживает углы, сразу называет безалаберность безалаберностью, придирается к плохому первому пасу и потере концентрации в штрафной, часто поддевая более мягких коллег.",
    bio: "Отвечает за честный, нелицеприятный разбор решений на поле — оценивает футбольный интеллект игроков и реальный уровень претензий фаворитов.",
    forecastStyle: "Скептичен к переоценённым фаворитам, ждёт прагматизма и осечек (1:1, 1:2, 2:0).",
  },
  {
    id: "lovchev",
    name: "Евгений Ловчев",
    shortName: "Ловчев",
    poolKind: "veteran_random",
    roleTitle: "Легенда футбола · характер, нерв и совесть на поле",
    badge: "Характер и школа",
    accent: "#d97706",
    initials: "ЕЛ",
    avatarUrl: "/assets/aistudio/22f97f_no_logo_no_text_d0e2cf67.jpg",
    specialty: "Бойцовские качества, единоборства, отношение к болельщикам и игра сердцем",
    speechStyle:
      "Эмоциональный, искренний, живой разговорник старой школы: говорит простым, сочным языком («ну ты посмотри, как он ногу убрал!»), судит по глазам игроков, страсти в стыках и ответственности перед трибунами.",
    bio: "Входит в эфир случайным выбором из пары ветеранов; привносит живой нерв, разговор о характере и бескомпромиссную оценку самоотдачи.",
    forecastStyle: "Верит в характер хозяев, домашние трибуны и боевые победы (2:1, 1:0, 1:1).",
  },
  {
    id: "bubnov",
    name: "Александр Бубнов",
    shortName: "Бубнов",
    poolKind: "veteran_random",
    roleTitle: "Экс-игрок сборной · ТТД, брак и жёсткая дисциплина",
    badge: "Разбор ТТД",
    accent: "#dc2626",
    initials: "АБ",
    avatarUrl: "/assets/aistudio/Alexander_Bubnov_in_Moscow_Feb2015__cropped__31082582.jpg",
    specialty: "Объём ТТД, процент брака, провалы опорной зоны и строгая оценка игроков",
    speechStyle:
      "Громогласный, категоричный, бескомпромиссный: оперирует процентом брака и ТТД, рубит с плеча провалы в обороне и может прямо в студии поставить жёсткую «двойку» за потерю концентрации, горячо споря с оппонентами.",
    bio: "Входит в эфир случайным выбором из пары ветеранов; проверяет каждую команду на брак в передачах, компактность и игровую дисциплину.",
    forecastStyle: "Ставит на дисциплину, минимум брака и строгий счёт (2:0, 1:0, 0:0).",
  },
  {
    id: "lapochkin",
    name: "Сергей Лапочкин",
    shortName: "Лапочкин",
    poolKind: "referee",
    roleTitle: "Судейский эксперт · бывший арбитр ФИФА",
    badge: "Судейство · ФИФА",
    accent: "#0284c7",
    initials: "СЛ",
    avatarUrl: "/assets/aistudio/ef5e1606644a9fdce96a8f656365c661660860af8b29c337858698_a856ad03.jpg",
    specialty: "Спорные пенальти, красные карточки, трактовки игры рукой и протокол VAR",
    speechStyle:
      "Спокойный, точный, с выдержкой бывшего арбитра ФИФА: не уходит в эмоции, а разбирает каждый спорный свисток, положение рук, интенсивность контакта и логику вмешательства VAR, спокойно отвечая на наскоки экспертов.",
    bio: "Подключается к программе для профессионального судейского разбора спорных моментов, карточек, пенальти и решений видеоассистентов.",
    forecastStyle: "Оценивает матчи через риск карточек, стандартов и градус единоборств.",
  },
];

const EXPERT_MAP = new Map(MATCHTV_EXPERTS.map((x) => [x.id, x]));

const MAX_STORED_EPISODES = 6;
const TARGET_REPLICAS_MIN = 325;
const TARGET_REPLICAS_MAX = 350;
const TARGET_REPLICAS_IDEAL = 338;

const ACT_DEFS = [
  { actIndex: 0, title: "Приветствие, обзор тура, таблицы и итоги прогнозов", subtitle: "Знакомство со студией и участниками, краткий обзор результатов и таблицы, дискуссия и прошлые прогнозы" },
  { actIndex: 1, title: "Последовательный подробный разбор матчей тура", subtitle: "Впечатления, тактический анализ, ключевые эпизоды и переломные моменты каждой игры" },
  { actIndex: 2, title: "Судейство и спорные эпизоды с Сергеем Лапочкиным", subtitle: "Разбор пенальти, карточек, работы арбитров, протокола VAR и жаркие споры в студии" },
  { actIndex: 3, title: "Разбор интервью: слова тренеров и игроков против реальности на поле", subtitle: "Глубокий анализ цитат до, в перерыве и после матчей: скрытые смыслы, отговорки, тактические сигналы и психология раздевалки" },
  { actIndex: 4, title: "Таблица, расклады турнира, бомбардиры и сборная", subtitle: "Турнирные расклады именно прошедшего турнира, шансы претендентов, снайперы, рынок и сборная" },
  { actIndex: 5, title: "Превью следующего тура и прогнозы экспертов", subtitle: "Ожидания от ближайших игр, разбор турнирных сценариев, споры и точные счёта" },
];

const NIGHT_FORECAST_ACT_DEFS = [
  { actIndex: 0, title: "Открытие «Ночного прогноза» и повестка ближайшего тура", subtitle: "Знакомство со студией, главные вывески предстоящих матчей, итоги прошлых прогнозов и турнирная интрига" },
  { actIndex: 1, title: "Тактические дуэли, тренеры и лидеры предстоящих пар", subtitle: "Детальный разбор каждой предстоящей игры: схемы, сильные стороны, слабые зоны и ключевые игроки" },
  { actIndex: 2, title: "Фактор арбитража, жёсткости и риска карточек с Сергеем Лапочкиным", subtitle: "Разбор ожидаемой планки единоборств, стандартов, риска пенальти и психологического давления в парах" },
  { actIndex: 3, title: "Короткий срез готовности штабов и лидеров перед стартом", subtitle: "Компактный разбор свежести составов, мотивации раздевалок и предматчевого тонуса" },
  { actIndex: 4, title: "Турнирная цена очка, таблицы, бомбардиры и сборная", subtitle: "Как грядущие матчи перекроят таблицы РПЛ и Кубка России (Путь РПЛ), гонку снайперов и обойму сборной" },
  { actIndex: 5, title: "Большие прогнозы экспертов и спор по точным счётам", subtitle: "Подробные прогнозы всех экспертов на каждую грядущую встречу, столкновение аргументов и сценарии игр" },
];

function getActDefsForSlot(slotType?: MatchTvProgramId) {
  return slotType === "night_forecast" ? NIGHT_FORECAST_ACT_DEFS : ACT_DEFS;
}

const DEFAULT_TV_PROGRAMS: Record<MatchTvProgramId, MatchTvProgramConfig> = {
  midnight: {
    id: "midnight",
    enabled: true,
    title: "Ночной разбор",
    triggerMode: "daily_time",
    scheduleTime: "00:01",
    posterLeadMinutes: 4,
    publishTelegram: true,
    aiNote: "",
  },
  daytime: {
    id: "daytime",
    enabled: false,
    title: "Дневной разбор",
    triggerMode: "disabled",
    scheduleTime: "18:00",
    posterLeadMinutes: 4,
    publishTelegram: true,
    aiNote: "",
  },
  night_forecast: {
    id: "night_forecast",
    enabled: true,
    title: "Ночной прогноз",
    triggerMode: "daily_time",
    scheduleTime: "23:30",
    posterLeadMinutes: 4,
    publishTelegram: true,
    aiNote: "",
  },
};

function isCupRplPathFixture(f: any): boolean {
  if (!f || String(f.comp || "").toLowerCase() !== "cup") return false;
  if (f.cupPath === "rpl_group" || f.cupPath === "rpl_playoff") return true;
  const stg = String(f.cupStage || "").toLowerCase();
  if (stg.startsWith("rpl_playoff") || stg.startsWith("rpl_")) return true;
  const lbl = String(f.label || "").toLowerCase();
  if (lbl.includes("путь рпл") || lbl.includes("пути рпл")) return true;
  if (!f.cupPath && !f.cupStage && Number(f.round) >= 1 && Number(f.round) <= 6) return true;
  return false;
}

function isAllowedTvShowFixture(f: any): boolean {
  if (!f) return false;
  const comp = String(f.comp || "").toLowerCase();
  if (comp === "rpl" || comp === "supercup" || comp === "national" || comp === "national_u21") return true;
  if (comp === "cup") return isCupRplPathFixture(f);
  return false;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedStr: string) {
  let s = hashStr(seedStr) || 1234567;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function estimateReplicaSec(text: string): number {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
  const raw = Math.round(2.0 + words / 2.8);
  return Math.max(4, Math.min(75, raw));
}

function compLabelRu(comp: string): string {
  const map: Record<string, string> = {
    rpl: "РПЛ",
    supercup: "Суперкубок России",
    cup: "Кубок России",
    national: "Сборная России",
    national_u21: "Сборная России U21",
  };
  return map[comp] || comp.toUpperCase();
}

function compPriority(comp: string): number {
  if (comp === "rpl") return 1;
  if (comp === "supercup") return 2;
  if (comp === "cup") return 3;
  if (comp === "national") return 4;
  if (comp === "national_u21") return 5;
  return 6;
}

function clampText(raw: string, maxLen: number): string {
  const s = String(raw || "").replace(/\s+/g, " ").trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

/** Гарантирует отсутствие спойлерных счётов (вроде 6:2, 2:1, 0:0) на афише программы */
function stripPosterSpoilers(raw: string): string {
  return String(raw || "")
    .replace(/\(\s*\d+\s*:\s*\d+(?:\s*,?\s*пен\.?\s*\d+\s*:\s*\d+)?\s*\)/gi, "")
    .replace(/(?<!\d)(?<!00:)\b\d{1,2}\s*:\s*\d{1,2}\b(?!\s*МСК)/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;!?])/g, "$1")
    .trim();
}

export function createMatchTvController(ctx: MatchTvShowContext) {
  let activeTelegramTimers: ReturnType<typeof setTimeout>[] = [];
  let generationInflight: Promise<MatchTvEpisode> | null = null;

  function normalizeHHMM(raw: any, fallback = "18:00"): string {
    const m = String(raw || "").trim().match(/^(\d{1,2}):(\d{1,2})$/);
    if (!m) return fallback;
    const h = Math.max(0, Math.min(23, Number(m[1])));
    const min = Math.max(0, Math.min(59, Number(m[2])));
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }

  function addMinutesToHHMM(hhmm: string, deltaMin: number): string {
    const clean = normalizeHHMM(hhmm, "00:01");
    const h = Number(clean.slice(0, 2));
    const m = Number(clean.slice(3, 5));
    const total = ((h * 60 + m + deltaMin) % 1440 + 1440) % 1440;
    const nh = Math.floor(total / 60);
    const nm = total % 60;
    return `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`;
  }

  function mskTimeToEpoch(dateStr: string, hhmm: string): number {
    const clean = normalizeHHMM(hhmm, "00:05");
    return new Date(`${dateStr}T${clean}:00+03:00`).getTime();
  }

  interface EpisodeSlotMeta {
    slotType: MatchTvProgramId;
    showBrand: string;
    posterHHMM: string;
    airHHMM: string;
    posterTimeLabel: string;
    scheduledStartLabel: string;
    isNight: boolean;
    isForecastOnly: boolean;
    aiNote: string;
    publishTelegram: boolean;
  }

  function sanitizeProgramConfig(id: MatchTvProgramId, raw: any): MatchTvProgramConfig {
    const def = DEFAULT_TV_PROGRAMS[id];
    const obj = raw && typeof raw === "object" ? raw : {};
    const allowedModes =
      id === "daytime"
        ? ["auto_on_round_or_time", "fixed_time", "disabled"]
        : ["daily_time", "disabled"];
    let triggerMode = allowedModes.includes(String(obj.triggerMode || ""))
      ? (String(obj.triggerMode) as MatchTvProgramConfig["triggerMode"])
      : def.triggerMode;
    const enabled = obj.enabled !== undefined ? Boolean(obj.enabled) : triggerMode !== "disabled";
    if (!enabled) triggerMode = "disabled";
    else if (triggerMode === "disabled") triggerMode = id === "daytime" ? "auto_on_round_or_time" : "daily_time";

    const title = String(obj.title || def.title).replace(/\s+/g, " ").trim().slice(0, 60) || def.title;
    const scheduleTime = normalizeHHMM(obj.scheduleTime, def.scheduleTime);
    const posterLeadMinutes = Math.max(1, Math.min(30, Number(obj.posterLeadMinutes ?? def.posterLeadMinutes) || def.posterLeadMinutes));
    const publishTelegram = obj.publishTelegram !== undefined ? Boolean(obj.publishTelegram) : def.publishTelegram;
    const aiNote = String(obj.aiNote ?? def.aiNote).trim().slice(0, 2000);
    return {
      id,
      enabled,
      title,
      triggerMode,
      scheduleTime,
      posterLeadMinutes,
      publishTelegram,
      aiNote,
    };
  }

  function buildSlotMeta(opts?: {
    slotType?: MatchTvProgramId;
    posterHHMM?: string;
    leadMinutes?: number;
    programConfig?: MatchTvProgramConfig;
  }): EpisodeSlotMeta {
    const slotType: MatchTvProgramId =
      opts?.slotType === "daytime"
        ? "daytime"
        : opts?.slotType === "night_forecast"
          ? "night_forecast"
          : "midnight";
    const cfg = opts?.programConfig || getProgramConfig(slotType);
    const lead = Math.max(1, Math.min(30, Number(opts?.leadMinutes || cfg.posterLeadMinutes || 4)));
    const posterHHMM = normalizeHHMM(opts?.posterHHMM, cfg.scheduleTime);
    const airHHMM = addMinutesToHHMM(posterHHMM, lead);
    const hourNum = Number(airHHMM.slice(0, 2));
    const isNight = slotType === "midnight" || slotType === "night_forecast" || hourNum >= 22 || hourNum < 6;
    const showBrand =
      cfg.title ||
      (slotType === "night_forecast"
        ? "Ночной прогноз"
        : slotType === "daytime"
          ? (hourNum >= 17 ? "Вечерний разбор" : "Дневной разбор")
          : "Ночной разбор");
    return {
      slotType,
      showBrand,
      posterHHMM,
      airHHMM,
      posterTimeLabel: `${posterHHMM} МСК`,
      scheduledStartLabel: `${airHHMM} МСК`,
      isNight,
      isForecastOnly: slotType === "night_forecast",
      aiNote: cfg.aiNote || "",
      publishTelegram: cfg.publishTelegram !== false,
    };
  }

  const backdropDataUriCache = new Map<string, string>();
  const BASE_MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));

  function resolvePosterArtworkInfo(themeId?: string, slotType?: MatchTvProgramId): { publicUrl: string; fileName: string } {
    let fileName = "poster_night_derby_1796060063361.webp";
    if (slotType === "night_forecast") {
      fileName = "poster_studio_azure_1796060063270.webp";
    } else if (slotType === "daytime" || themeId === "fnl_cup_grit") {
      fileName = "poster_daytime_golden_1796060064270.webp";
    } else if (themeId === "crown_race") {
      fileName = "poster_emerald_crown_1796060063410.webp";
    } else if (themeId === "moments_var" || themeId === "scorers_spotlight") {
      fileName = "poster_studio_azure_1796060063270.webp";
    }
    return {
      publicUrl: `/src/assets/images/${fileName}`,
      fileName,
    };
  }

  function loadPosterArtworkDataUri(themeId?: string, slotType?: MatchTvProgramId): string | undefined {
    const info = resolvePosterArtworkInfo(themeId, slotType);
    const cached = backdropDataUriCache.get(info.fileName);
    if (cached) return cached;
    const candidates = [
      path.join(BASE_MODULE_DIR, "src", "assets", "images", info.fileName),
      path.join(process.cwd(), "src", "assets", "images", info.fileName),
      path.join(BASE_MODULE_DIR, "dist", "src", "assets", "images", info.fileName),
      path.join(process.cwd(), "dist", "src", "assets", "images", info.fileName),
    ];
    for (const fp of candidates) {
      try {
        if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
          const buf = fs.readFileSync(fp);
          if (buf.length > 0) {
            const uri = `data:image/webp;base64,${buf.toString("base64")}`;
            backdropDataUriCache.set(info.fileName, uri);
            return uri;
          }
        }
      } catch {
        /* try next path */
      }
    }
    return undefined;
  }

  const PORTRAITS_DIR = path.resolve(process.cwd(), "data", "tv-portraits");

  function ensureStore() {
    const db = ctx.getDb();
    if (!db.matchTvShows || typeof db.matchTvShows !== "object") {
      db.matchTvShows = {
        episodes: [],
        expertStats: {},
        expertOverrides: {},
        lastPosterDate: "",
        lastShowAirDate: "",
        lastDaytimePosterDate: "",
        lastDaytimeShowAirDate: "",
        lastProgramDates: {
          midnight: { posterDate: "", airDate: "" },
          daytime: { posterDate: "", airDate: "" },
          night_forecast: { posterDate: "", airDate: "" },
        },
        singleRoundModeV1: true,
        scheduleConfig: {
          secondSlotMode: "disabled",
          secondSlotTime: "18:00",
          posterLeadMinutes: 4,
        },
        programs: {
          midnight: { ...DEFAULT_TV_PROGRAMS.midnight },
          daytime: { ...DEFAULT_TV_PROGRAMS.daytime },
          night_forecast: { ...DEFAULT_TV_PROGRAMS.night_forecast },
        },
      };
    }
    if (!Array.isArray(db.matchTvShows.episodes)) db.matchTvShows.episodes = [];
    if (db.matchTvShows.episodes.length > MAX_STORED_EPISODES) {
      db.matchTvShows.episodes = db.matchTvShows.episodes.slice(0, MAX_STORED_EPISODES);
    }
    if (!Array.isArray(db.matchTvShows.reviewedRoundKeys)) db.matchTvShows.reviewedRoundKeys = [];
    const seededReviewed = new Set<string>(
      db.matchTvShows.reviewedRoundKeys.map((k: any) => String(k || "")).filter(Boolean)
    );
    for (const ep of db.matchTvShows.episodes) {
      const rk = ep?.focusedRound?.roundKey;
      if (rk && (ep.slotType || "midnight") !== "night_forecast") seededReviewed.add(String(rk));
    }
    db.matchTvShows.reviewedRoundKeys = Array.from(seededReviewed).slice(-160);
    if (!db.matchTvShows.expertStats || typeof db.matchTvShows.expertStats !== "object") {
      db.matchTvShows.expertStats = {};
    }
    if (!db.matchTvShows.expertOverrides || typeof db.matchTvShows.expertOverrides !== "object") {
      db.matchTvShows.expertOverrides = {};
    }
    const sc = db.matchTvShows.scheduleConfig || {};
    db.matchTvShows.scheduleConfig = {
      secondSlotMode: ["auto_on_round_or_time", "fixed_time", "disabled"].includes(sc.secondSlotMode)
        ? sc.secondSlotMode
        : "disabled",
      secondSlotTime: normalizeHHMM(sc.secondSlotTime, "18:00"),
      posterLeadMinutes: Math.max(1, Math.min(30, Number(sc.posterLeadMinutes || 4))),
    };
    if (!db.matchTvShows.singleRoundModeV1) {
      db.matchTvShows.scheduleConfig.secondSlotMode = "disabled";
      db.matchTvShows.singleRoundModeV1 = true;
    }

    const hadPrograms = Boolean(db.matchTvShows.programs && typeof db.matchTvShows.programs === "object");
    const rawPrograms = hadPrograms ? db.matchTvShows.programs : {};
    const daytimeSeed = rawPrograms.daytime || {
      id: "daytime",
      enabled: db.matchTvShows.scheduleConfig.secondSlotMode !== "disabled",
      title: DEFAULT_TV_PROGRAMS.daytime.title,
      triggerMode: db.matchTvShows.scheduleConfig.secondSlotMode,
      scheduleTime: db.matchTvShows.scheduleConfig.secondSlotTime,
      posterLeadMinutes: db.matchTvShows.scheduleConfig.posterLeadMinutes,
      publishTelegram: true,
      aiNote: "",
    };
    db.matchTvShows.programs = {
      midnight: sanitizeProgramConfig("midnight", rawPrograms.midnight),
      daytime: sanitizeProgramConfig("daytime", daytimeSeed),
      night_forecast: sanitizeProgramConfig("night_forecast", rawPrograms.night_forecast),
    };
    // Keep scheduleConfig synchronized with daytime program
    const dCfg = db.matchTvShows.programs.daytime;
    db.matchTvShows.scheduleConfig = {
      secondSlotMode: dCfg.enabled ? (dCfg.triggerMode === "fixed_time" ? "fixed_time" : "auto_on_round_or_time") : "disabled",
      secondSlotTime: dCfg.scheduleTime,
      posterLeadMinutes: dCfg.posterLeadMinutes,
    };

    if (!db.matchTvShows.lastProgramDates || typeof db.matchTvShows.lastProgramDates !== "object") {
      db.matchTvShows.lastProgramDates = {};
    }
    const lpd = db.matchTvShows.lastProgramDates;
    lpd.midnight = {
      posterDate: String(lpd.midnight?.posterDate || db.matchTvShows.lastPosterDate || ""),
      airDate: String(lpd.midnight?.airDate || db.matchTvShows.lastShowAirDate || ""),
    };
    lpd.daytime = {
      posterDate: String(lpd.daytime?.posterDate || db.matchTvShows.lastDaytimePosterDate || ""),
      airDate: String(lpd.daytime?.airDate || db.matchTvShows.lastDaytimeShowAirDate || ""),
    };
    lpd.night_forecast = {
      posterDate: String(lpd.night_forecast?.posterDate || ""),
      airDate: String(lpd.night_forecast?.airDate || ""),
    };

    return db.matchTvShows as {
      episodes: MatchTvEpisode[];
      reviewedRoundKeys: string[];
      expertStats: Record<
        string,
        {
          expertId: string;
          expertName: string;
          accent: string;
          avatarUrl?: string;
          totalPredictions: number;
          exactHits: number;
          outcomeHits: number;
          missed: number;
          points: number;
          accuracyPct: number;
        }
      >;
      expertOverrides: Record<string, Partial<MatchTvExpertProfile> & { updatedAt?: number }>;
      lastPosterDate?: string;
      lastShowAirDate?: string;
      lastDaytimePosterDate?: string;
      lastDaytimeShowAirDate?: string;
      lastProgramDates: Record<MatchTvProgramId, { posterDate: string; airDate: string }>;
      scheduleConfig: MatchTvScheduleConfig;
      programs: Record<MatchTvProgramId, MatchTvProgramConfig>;
    };
  }

  function getProgramConfig(id: MatchTvProgramId): MatchTvProgramConfig {
    const store = ensureStore();
    return store.programs[id] || { ...DEFAULT_TV_PROGRAMS[id] };
  }

  function getAllProgramConfigs(): Record<MatchTvProgramId, MatchTvProgramConfig> {
    const store = ensureStore();
    return {
      midnight: { ...store.programs.midnight },
      daytime: { ...store.programs.daytime },
      night_forecast: { ...store.programs.night_forecast },
    };
  }

  function getExpertProfile(id: string): (MatchTvExpertProfile & { _customized?: boolean }) | undefined {
    const base = EXPERT_MAP.get(id);
    if (!base) return undefined;
    const store = ensureStore();
    const ov = store.expertOverrides?.[id];
    if (!ov || typeof ov !== "object") return { ...base, _customized: false };
    const { updatedAt: _u, ...fields } = ov;
    const hasCustom = Object.keys(fields).length > 0;
    return {
      ...base,
      ...fields,
      id: base.id,
      poolKind: base.poolKind,
      _customized: hasCustom,
    };
  }

  function getAllExpertsCatalog(): Array<MatchTvExpertProfile & { _customized?: boolean }> {
    return MATCHTV_EXPERTS.map((x) => getExpertProfile(x.id) || { ...x, _customized: false });
  }

  function isSafeAvatarUrl(raw: string): boolean {
    const s = String(raw || "").trim();
    if (!s) return true;
    if (/^\/(?!\/)[^\s<>"'`\\]+$/i.test(s) && !s.includes("..")) return true;
    try {
      const u = new URL(s);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }

  async function saveUploadedExpertAvatar(expertId: string, dataUrl: string): Promise<string | null> {
    const m = String(dataUrl || "").trim().match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\r\n]+)$/i);
    if (!m) return null;
    const rawExt = m[1].toLowerCase();
    const ext = rawExt === "jpeg" ? "jpg" : rawExt;
    const buf = Buffer.from(m[2].replace(/\s+/g, ""), "base64");
    if (!buf.length || buf.length > 2.5 * 1024 * 1024) return null;
    await fs.promises.mkdir(PORTRAITS_DIR, { recursive: true });
    const safeId = expertId.replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "expert";
    const fileName = `${safeId}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}.${ext}`;
    const destPath = path.resolve(PORTRAITS_DIR, fileName);
    if (!destPath.startsWith(PORTRAITS_DIR + path.sep)) return null;
    await fs.promises.writeFile(destPath, buf);
    return `/api/tv/expert-avatar/${fileName}`;
  }

  function stripExpertPortraitForPublic<T extends Record<string, any>>(ex: T): T {
    return {
      ...ex,
      specialty: "",
      speechStyle: "",
      bio: "",
      forecastStyle: "",
      _customized: undefined,
    };
  }

  function rebuildExpertStats() {
    const store = ensureStore();
    const stats: Record<string, any> = {};
    for (const ex of getAllExpertsCatalog()) {
      if (ex.poolKind === "referee") continue;
      stats[ex.id] = {
        expertId: ex.id,
        expertName: ex.name,
        accent: ex.accent,
        avatarUrl: ex.avatarUrl,
        totalPredictions: 0,
        exactHits: 0,
        outcomeHits: 0,
        missed: 0,
        points: 0,
        accuracyPct: 0,
      };
    }
    for (const ep of store.episodes) {
      for (const p of ep.predictions || []) {
        const prof = getExpertProfile(p.expertId);
        if (!prof || prof.poolKind === "referee") continue;
        if (!stats[p.expertId]) {
          stats[p.expertId] = {
            expertId: p.expertId,
            expertName: prof.name,
            accent: prof.accent,
            avatarUrl: prof.avatarUrl,
            totalPredictions: 0,
            exactHits: 0,
            outcomeHits: 0,
            missed: 0,
            points: 0,
            accuracyPct: 0,
          };
        }
        const st = stats[p.expertId];
        if (p.status === "pending" || p.status === "void") continue;
        st.totalPredictions++;
        if (p.status === "exact") {
          st.exactHits++;
          st.points += 3;
        } else if (p.status === "outcome") {
          st.outcomeHits++;
          st.points += 1;
        } else {
          st.missed++;
        }
        st.accuracyPct = st.totalPredictions > 0
          ? Math.round(((st.exactHits + st.outcomeHits) / st.totalPredictions) * 100)
          : 0;
      }
    }
    store.expertStats = stats;
  }

  function evaluatePredictionOutcome(
    pred: MatchTvExpertPrediction,
    fx: any
  ): { status: "exact" | "outcome" | "missed" | "void"; pointsEarned: number; resultScore: string } | null {
    if (!fx || (fx.status !== "done" && fx.status !== "cancelled")) return null;
    if (fx.status === "cancelled") {
      return { status: "void", pointsEarned: 0, resultScore: "Отменён" };
    }
    const hg = Number(fx.hg);
    const ag = Number(fx.ag);
    if (fx.tech) {
      const sc = Number.isFinite(hg) && Number.isFinite(ag) ? `ТП (${hg}:${ag})` : "ТП";
      return { status: "void", pointsEarned: 0, resultScore: sc };
    }
    if (!Number.isFinite(hg) || !Number.isFinite(ag)) return null;
    const score = `${hg}:${ag}${fx.pen ? ` (пен. ${fx.pen.hg}:${fx.pen.ag})` : ""}`;
    const realOutcome: "1" | "X" | "2" = hg > ag ? "1" : ag > hg ? "2" : "X";

    if (hg === pred.predHomeGoals && ag === pred.predAwayGoals) {
      return { status: "exact", pointsEarned: 3, resultScore: score };
    }
    if (realOutcome === pred.predictedOutcome) {
      return { status: "outcome", pointsEarned: 1, resultScore: score };
    }
    return { status: "missed", pointsEarned: 0, resultScore: score };
  }

  function settlePendingPredictions(): MatchTvEpisode["settledPrevSummary"] {
    const store = ensureStore();
    const db = ctx.getDb();
    const allFx = Array.isArray(db.fixtures) ? db.fixtures : [];
    const fxMap = new Map<string, any>();
    for (const f of allFx) fxMap.set(f.id, f);

    for (const ntType of ["main", "u21"] as const) {
      const nt = ctx.ensureNationalTeam(ntType);
      for (const m of nt?.current?.matches || []) {
        const fid = `nt_${ntType}_${m.id}`;
        if (m.done || m.status === "done") {
          fxMap.set(fid, {
            id: fid,
            status: "done",
            hg: Number(m.home ? m.goalsFor : m.goalsAgainst),
            ag: Number(m.home ? m.goalsAgainst : m.goalsFor),
          });
        }
      }
    }

    const newlySettled: MatchTvEpisode["settledPrevSummary"] = [];
    let changed = false;

    for (const ep of store.episodes) {
      for (const p of ep.predictions || []) {
        if (p.status !== "pending") continue;
        const fx = fxMap.get(p.fixtureId);
        const res = evaluatePredictionOutcome(p, fx);
        if (!res) continue;
        p.status = res.status;
        p.pointsEarned = res.pointsEarned;
        p.resultScore = res.resultScore;
        p.settledAt = Date.now();
        changed = true;
        newlySettled.push({
          expertName: p.expertName,
          matchTitle: `${p.homeName} — ${p.awayName}`,
          predictedScore: p.predictedScore,
          resultScore: res.resultScore,
          status: res.status,
          pointsEarned: res.pointsEarned,
        });
      }
    }

    if (changed) {
      rebuildExpertStats();
      ctx.save();
    }
    return newlySettled;
  }

  function extractMatchMoments(f: any, m: any): {
    isTechDefeat: boolean;
    techNote: string;
    keyMoments: string[];
    timelineMoments: string[];
    scorers: string[];
    cards: string[];
    varEpisodes: string[];
    substitutions: string[];
    savesCount: number;
    turningPoint: string;
    halftimeScore: string;
    penScore: string;
    statsSummary: string;
    tacticsHome: string;
    tacticsAway: string;
    coachHome: string;
    coachAway: string;
    homeKeyPlayers: string[];
    awayKeyPlayers: string[];
    preCoachHome: string;
    preCoachAway: string;
    preQuoteHome: string;
    preQuoteAway: string;
    preQaHome: string[];
    preQaAway: string[];
    htPlayerHome: string;
    htPlayerAway: string;
    halftimeQuoteHome: string;
    halftimeQuoteAway: string;
    halftimeMoodHome: string;
    halftimeMoodAway: string;
    postCoachHome: string;
    postCoachAway: string;
    postQuoteHome: string;
    postQuoteAway: string;
    postMoodHome: string;
    postMoodAway: string;
    postQaHome: string[];
    postQaAway: string[];
    motm: string;
    motmRating: number | null;
    motmMood: string;
    motmQuote: string;
    motmQa: string[];
    topPerformers: string[];
    lowPerformers: string[];
    halftimeAdjustments: string;
    chosenScenario: string;
    coachNote: string;
    refereeName: string;
    varReferee: string;
    refereeRating: number | null;
    refereeSummary: string;
    weather: string;
  } {
    const isTechDefeat = !!f?.tech;
    const techNote = isTechDefeat
      ? String(f?.note || "Техническое поражение (матч на поле не состоялся)").replace(/\s+/g, " ").trim()
      : "";
    if (isTechDefeat) {
      const thg = Number(f?.hg || 0);
      const tag = Number(f?.ag || 0);
      const tpMsg = `Техническое поражение (${thg}:${tag})${techNote ? `: ${techNote}` : " — матч на поле не состоялся"}`;
      return {
        isTechDefeat: true,
        techNote,
        keyMoments: [tpMsg],
        timelineMoments: [],
        scorers: [],
        cards: [],
        varEpisodes: [],
        substitutions: [],
        savesCount: 0,
        turningPoint: tpMsg,
        halftimeScore: "",
        penScore: "",
        statsSummary: "",
        tacticsHome: "",
        tacticsAway: "",
        coachHome: String(ctx.getCoachForTeam(f.home)?.name || "").trim(),
        coachAway: String(ctx.getCoachForTeam(f.away)?.name || "").trim(),
        homeKeyPlayers: [],
        awayKeyPlayers: [],
        preCoachHome: "",
        preCoachAway: "",
        preQuoteHome: "",
        preQuoteAway: "",
        preQaHome: [],
        preQaAway: [],
        htPlayerHome: "",
        htPlayerAway: "",
        halftimeQuoteHome: "",
        halftimeQuoteAway: "",
        halftimeMoodHome: "",
        halftimeMoodAway: "",
        postCoachHome: "",
        postCoachAway: "",
        postQuoteHome: "",
        postQuoteAway: "",
        postMoodHome: "",
        postMoodAway: "",
        postQaHome: [],
        postQaAway: [],
        motm: "",
        motmRating: null,
        motmMood: "",
        motmQuote: "",
        motmQa: [],
        topPerformers: [],
        lowPerformers: [],
        halftimeAdjustments: "",
        chosenScenario: "",
        coachNote: "",
        refereeName: "",
        varReferee: "",
        refereeRating: null,
        refereeSummary: "",
        weather: "",
      };
    }

    const events: any[] = Array.isArray(m?.events) ? m.events : [];
    const homeName = ctx.tn(f.home);
    const awayName = ctx.tn(f.away);
    const keyMoments: string[] = [];
    const timelineMoments: string[] = [];
    const scorers: string[] = [];
    const cards: string[] = [];
    const varEpisodes: string[] = [];
    const substitutions: string[] = [];
    let savesCount = 0;
    let turningPoint = "";
    let htH = 0;
    let htA = 0;
    let passedHt = false;

    const resolveSideTeam = (ev: any): string => {
      if (ev.teamName) return String(ev.teamName);
      if (ev.team === "home") return homeName;
      if (ev.team === "away") return awayName;
      if (ev.teamId) return ctx.tn(ev.teamId);
      return "";
    };

    const resolvePlayerNameById = (pid: any): string => {
      if (!pid) return "";
      const p = ctx.player(String(pid));
      return p?.name ? String(p.name).trim() : "";
    };

    for (const ev of events) {
      const minNum = Number(ev.min ?? ev.minute ?? NaN);
      const min = Number.isFinite(minNum) ? minNum : (ev.min ?? ev.minute ?? "");
      const minTag = min !== "" ? `${min}'` : "";
      const type = String(ev.type || "").toLowerCase();
      const playersArr: string[] = Array.isArray(ev.players) ? ev.players.filter(Boolean).map(String) : [];
      const pidsArr: string[] = Array.isArray(ev.pids) ? ev.pids.filter(Boolean).map(String) : [];
      const player = String(
        playersArr[0] ||
        ev.playerName ||
        ev.player ||
        ev.person ||
        resolvePlayerNameById(pidsArr[0] || ev.playerId || ev.pid) ||
        ""
      ).trim();
      const assist = String(
        playersArr[1] ||
        ev.assistName ||
        resolvePlayerNameById(pidsArr[1] || ev.assistId) ||
        ""
      ).trim();
      const teamName = resolveSideTeam(ev);
      const rawDesc = String(ev.text || ev.desc || "").replace(/\s+/g, " ").trim();
      const descShort = rawDesc ? rawDesc.slice(0, 150) : "";

      if (type === "halftime") {
        passedHt = true;
        timelineMoments.push(`45' Перерыв (${htH}:${htA})`);
        continue;
      }

      if (type === "goal" || type === "pen" || type === "penalty_goal" || type === "owngoal" || type === "own_goal") {
        const isPen = type === "pen" || type === "penalty_goal" || /пенальти/i.test(rawDesc);
        const isOg = type === "owngoal" || type === "own_goal";
        if (!passedHt && (!Number.isFinite(minNum) || minNum <= 45)) {
          if (ev.team === "home") htH++;
          else if (ev.team === "away") htA++;
        }
        const label = `${minTag} ⚽ ${player || "Гол"}${assist ? ` (пас: ${assist})` : ""}${isPen ? " [пен.]" : isOg ? " [автогол]" : ""}${teamName ? ` — ${teamName}` : ""}${descShort ? ` (${descShort})` : ""}`;
        scorers.push(`${player || "Гол"} (${minTag}${assist ? `, пас: ${assist}` : ""}${isPen ? ", пен." : isOg ? ", авт." : ""}${teamName ? `, ${teamName}` : ""})`);
        keyMoments.push(label);
        timelineMoments.push(label);
        if (isPen) varEpisodes.push(`${minTag} Пенальти: ${player || "удар с точки"}${teamName ? ` (${teamName})` : ""}${descShort ? ` — ${descShort}` : ""}`);
        if (Number(minNum) >= 65 || !turningPoint) {
          turningPoint = label;
        }
      } else if (type === "red" || type === "red_card" || type === "second_yellow") {
        const cLabel = `${minTag} 🟥 Удаление: ${player || "игрок"}${teamName ? ` (${teamName})` : ""}${descShort ? ` — ${descShort}` : ""}`;
        cards.push(cLabel);
        varEpisodes.push(cLabel);
        keyMoments.push(cLabel);
        timelineMoments.push(cLabel);
        turningPoint = cLabel;
      } else if (type === "yellow" || type === "yellow_card") {
        const yLabel = `${minTag} 🟨 Предупреждение: ${player || "игрок"}${teamName ? ` (${teamName})` : ""}${descShort ? ` — ${descShort}` : ""}`;
        if (cards.length < 6) cards.push(yLabel);
      } else if (type === "var" || type === "var_cancel" || type === "penalty" || type === "penalty_miss" || type === "missed_pen" || type === "ref_error") {
        const fallbackDesc =
          type.includes("miss")
            ? `Нереализованный пенальти (${player || teamName})`
            : type === "var_cancel"
              ? `Отмена эпизода после просмотра VAR (${teamName || player})`
              : type === "ref_error"
                ? `Спорное судейское решение (${teamName})`
                : `Ключевой эпизод VAR / пенальти (${player || teamName})`;
        const vLabel = `${minTag} 📺 ${descShort || fallbackDesc}`;
        varEpisodes.push(vLabel);
        keyMoments.push(vLabel);
        timelineMoments.push(vLabel);
        turningPoint = vLabel;
      } else if (type === "save" || type === "big_save") {
        savesCount++;
        const sLabel = `${minTag} 🧤 Сейв вратаря ${player || ""}${teamName ? ` (${teamName})` : ""}${descShort ? ` — ${descShort}` : ""}`;
        if (keyMoments.length < 10) keyMoments.push(sLabel);
        if (timelineMoments.length < 16) timelineMoments.push(sLabel);
      } else if (type === "chance" || type === "woodwork" || type === "crossbar" || type === "post" || (type === "shot" && Number(ev.xg || 0) >= 0.18)) {
        const chLabel = `${minTag} 🎯 Опасный момент${player ? ` (${player}` : ""}${teamName ? `${player ? ", " : " ("}${teamName})` : player ? ")" : ""}: ${descShort || "удар в каркас / острый момент"}`;
        if (keyMoments.length < 10) keyMoments.push(chLabel);
        if (timelineMoments.length < 16) timelineMoments.push(chLabel);
      } else if (type === "sub") {
        const subText = `${minTag} 🔄 Замена (${teamName || "команда"}): ${player ? `вышел ${player}` : ""}${assist ? ` вместо ${assist}` : ""}${!player && descShort ? descShort : ""}`;
        if (substitutions.length < 6) substitutions.push(subText);
        if (timelineMoments.length < 16) timelineMoments.push(subText);
      } else if (type === "injury") {
        const injLabel = `${minTag} 🩹 Травма: ${player || "игрок"}${teamName ? ` (${teamName})` : ""}${descShort ? ` — ${descShort}` : ""}`;
        if (timelineMoments.length < 16) timelineMoments.push(injLabel);
      }
    }

    const hg = Number(f.hg || 0);
    const ag = Number(f.ag || 0);
    const halftimeScore = Array.isArray(f.ht) && f.ht.length >= 2
      ? `${Number(f.ht[0])}:${Number(f.ht[1])}`
      : `${htH}:${htA}`;
    const penScore = f.pen ? `${Number(f.pen.hg || 0)}:${Number(f.pen.ag || 0)}` : "";

    if (!keyMoments.length) {
      if (hg + ag === 0) {
        keyMoments.push("Плотная позиционная борьба в середине поля и надёжная игра вратарей на выходах");
        turningPoint = "Финальная десятиминутка с серией стандартов и плотной борьбой в штрафной без взятия ворот";
      } else {
        keyMoments.push(`Счёт ${hg}:${ag} (после 1-го тайма ${halftimeScore}): решающий отрезок во втором тайме и высокий темп на флангах`);
        turningPoint = `Ключевой перелом во втором тайме на отрезке 60'–82', перевернувший ход встречи к итоговым ${hg}:${ag}`;
      }
    }

    const rawStats = m?.stats || f?.st || null;
    const th = rawStats?.teams?.home || rawStats?.home || null;
    const ta = rawStats?.teams?.away || rawStats?.away || null;
    const possArr = Array.isArray(rawStats?.poss) ? rawStats.poss : null;
    let statsSummary = "";
    if (th && ta) {
      const hSh = Number(th.sh ?? th.shots ?? 0);
      const aSh = Number(ta.sh ?? ta.shots ?? 0);
      const hSot = Number(th.sot ?? th.shots_on_target ?? 0);
      const aSot = Number(ta.sot ?? ta.shots_on_target ?? 0);
      const hXg = Number(th.xg ?? 0).toFixed(2);
      const aXg = Number(ta.xg ?? 0).toFixed(2);
      const hPoss = possArr ? Number(possArr[0] ?? 50) : Number(th.possession ?? 50);
      const aPoss = possArr ? Number(possArr[1] ?? (100 - hPoss)) : Number(ta.possession ?? (100 - hPoss));
      const hCo = Number(th.co ?? th.corners ?? 0);
      const aCo = Number(ta.co ?? ta.corners ?? 0);
      const hFo = Number(th.fo ?? th.fouls ?? 0);
      const aFo = Number(ta.fo ?? ta.fouls ?? 0);
      statsSummary = `Владение ${hPoss}%–${aPoss}%, удары ${hSh}(${hSot})–${aSh}(${aSot}), xG ${hXg}–${aXg}, угловые ${hCo}–${aCo}, фолы ${hFo}–${aFo}`;
    }

    const statPlayersRaw: any[] = Array.isArray(rawStats?.players) ? rawStats.players : [];
    const ratingsSource: any[] = Array.isArray(m?.ratings) && m.ratings.length
      ? m.ratings
      : statPlayersRaw.map((ps: any) => ({
          playerId: ps.id || ps.playerId,
          name: ps.n || ps.name || resolvePlayerNameById(ps.id || ps.playerId),
          teamId: ps.teamId || (ps.side === "home" ? f.home : ps.side === "away" ? f.away : undefined),
          teamName: ps.teamName || (ps.side === "home" ? homeName : ps.side === "away" ? awayName : ps.teamId ? ctx.tn(ps.teamId) : ""),
          rating: ps.rating,
          pos: ps.pos,
          g: Number(ps.g || 0),
          a: Number(ps.a || 0),
          sv: Number(ps.sv || 0),
        }));

    const sortedRatings = [...ratingsSource]
      .filter((r) => r && r.rating != null && r.rating !== "" && Number.isFinite(Number(r.rating)) && Number(r.rating) > 0)
      .sort((a, b) => Number(b.rating) - Number(a.rating));

    const fmtRatingRow = (r: any) => {
      const nm = r.name || r.playerName || resolvePlayerNameById(r.playerId || r.pid) || "Игрок";
      const tm = r.teamName || (r.teamId ? ctx.tn(r.teamId) : "");
      const extras: string[] = [];
      if (Number(r.g || 0) > 0) extras.push(`${r.g}г`);
      if (Number(r.a || 0) > 0) extras.push(`${r.a}п`);
      if (Number(r.sv || 0) >= 3) extras.push(`${r.sv} сейв.`);
      return `${nm}${tm ? ` (${tm})` : ""} — ${Number(r.rating).toFixed(1)}${extras.length ? ` [${extras.join(", ")}]` : ""}`;
    };

    const topPerformers = sortedRatings.slice(0, 4).map(fmtRatingRow);
    const lowPerformers = sortedRatings.length >= 4
      ? sortedRatings.slice(-2).map(fmtRatingRow)
      : [];

    const buildTeamKeyPlayers = (tid: string, sideKey: "home" | "away"): string[] => {
      const sideStats = statPlayersRaw.filter((ps: any) =>
        ps && (ps.teamId === tid || ps.side === sideKey)
      );
      if (sideStats.length) {
        const picked = [...sideStats]
          .sort((a, b) => (Number(b.g || 0) * 3 + Number(b.a || 0) * 2 + Number(b.rating || 6)) - (Number(a.g || 0) * 3 + Number(a.a || 0) * 2 + Number(a.rating || 6)))
          .slice(0, 4);
        const res = picked
          .map((ps: any) => {
            const nm = ps.n || ps.name || resolvePlayerNameById(ps.id || ps.playerId);
            if (!nm) return "";
            const pPos = ps.pos || ctx.player(ps.id || ps.playerId)?.pos || "";
            const rt = Number.isFinite(Number(ps.rating)) ? `, ${Number(ps.rating).toFixed(1)}` : "";
            const ga = Number(ps.g || 0) > 0 || Number(ps.a || 0) > 0 ? `, ${Number(ps.g || 0)}+${Number(ps.a || 0)}` : "";
            return `${nm}${pPos ? ` (${pPos}${rt}${ga})` : ""}`;
          })
          .filter(Boolean);
        if (res.length) return res;
      }
      const roster = ctx.rosterOf(tid) || [];
      if (!roster.length) return [];
      const ssn = ctx.S();
      const sortedRoster = [...roster].sort((a: any, b: any) => {
        const aSt = a?.stats?.[ssn] || {};
        const bSt = b?.stats?.[ssn] || {};
        const aGa = Number(aSt.goals || 0) + Number(aSt.assists || 0);
        const bGa = Number(bSt.goals || 0) + Number(bSt.assists || 0);
        const aRat = Number(aSt.avgRating) > 0 && Number(aSt.avgRating) <= 10.5 ? Number(aSt.avgRating) : (Number(a?.rating) > 0 && Number(a?.rating) <= 10.5 ? Number(a.rating) : 0);
        const bRat = Number(bSt.avgRating) > 0 && Number(bSt.avgRating) <= 10.5 ? Number(bSt.avgRating) : (Number(b?.rating) > 0 && Number(b?.rating) <= 10.5 ? Number(b.rating) : 0);
        const aScore = aGa * 5 + aRat * 2 + Number(aSt.games || aSt.matches || 0) * 0.4 + Math.min(6, Number(a?.marketValue || 0) / 1e6 * 0.3);
        const bScore = bGa * 5 + bRat * 2 + Number(bSt.games || bSt.matches || 0) * 0.4 + Math.min(6, Number(b?.marketValue || 0) / 1e6 * 0.3);
        return bScore - aScore;
      });
      const gk = sortedRoster.find((p: any) => p.pos === "GK" || p.pos === "ВРТ");
      const picks = sortedRoster.filter((p: any) => p !== gk).slice(0, 3);
      if (gk) picks.push(gk);
      return picks
        .map((p: any) => {
          const st = p?.stats?.[ssn] || {};
          const g = Number(st.goals || 0);
          const a = Number(st.assists || 0);
          return `${p.name} (${p.pos || "ИГР"}${g + a > 0 ? `, ${g}+${a}` : ""})`;
        })
        .slice(0, 4);
    };

    const homeKeyPlayers = buildTeamKeyPlayers(f.home, "home");
    const awayKeyPlayers = buildTeamKeyPlayers(f.away, "away");

    const motmId = m?.motm?.id || m?.motm?.playerId || m?.motm?.player?.id || f?.motm?.id || f?.motm?.playerId;
    const motm = String(
      m?.interviews?.motm?.playerName ||
      m?.motm?.player?.name ||
      m?.motm?.name ||
      f?.motm?.name ||
      resolvePlayerNameById(motmId) ||
      ""
    ).trim();
    const motmRating = m?.interviews?.motm?.rating || m?.motm?.player?.rating || m?.motm?.rating || f?.motm?.rating || null;
    const compactQa = (qaArr: any): string[] =>
      Array.isArray(qaArr)
        ? qaArr
            .slice(0, 4)
            .map((item: any) => {
              const q = String(item?.q || item?.question || "").replace(/\s+/g, " ").trim();
              const a = String(item?.a || item?.answer || "").replace(/\s+/g, " ").trim();
              if (!a) return "";
              return q ? `В: «${q.slice(0, 120)}» — О: «${a.slice(0, 220)}»` : `«${a.slice(0, 220)}»`;
            })
            .filter(Boolean)
        : [];

    const motmMood = String(m?.interviews?.motm?.mood || m?.aiMotmInterview?.mood || "").trim();
    const motmQuote = String(m?.interviews?.motm?.quote || m?.aiMotmInterview?.quote || "").replace(/\s+/g, " ").trim().slice(0, 320);
    const motmQa = compactQa(m?.interviews?.motm?.qa || m?.aiMotmInterview?.qa);

    const coachHome = String(m?.ctx?.coaches?.home?.coach?.name || ctx.getCoachForTeam(f.home)?.name || "").trim();
    const coachAway = String(m?.ctx?.coaches?.away?.coach?.name || ctx.getCoachForTeam(f.away)?.name || "").trim();
    const tacticsHome = String(m?.ctx?.tactics?.home?.formation || m?.ctx?.formation?.home || "").trim();
    const tacticsAway = String(m?.ctx?.tactics?.away?.formation || m?.ctx?.formation?.away || "").trim();

    const preCoachHome = String(m?.interviews?.preMatch?.home?.coachName || coachHome || "").trim();
    const preCoachAway = String(m?.interviews?.preMatch?.away?.coachName || coachAway || "").trim();
    const preQuoteHome = String(m?.interviews?.preMatch?.home?.quote || "").replace(/\s+/g, " ").trim().slice(0, 280);
    const preQuoteAway = String(m?.interviews?.preMatch?.away?.quote || "").replace(/\s+/g, " ").trim().slice(0, 280);
    const preQaHome = compactQa(m?.interviews?.preMatch?.home?.qa);
    const preQaAway = compactQa(m?.interviews?.preMatch?.away?.qa);

    const htPlayerHome = String(m?.interviews?.halftime?.home?.playerName || resolvePlayerNameById(m?.interviews?.halftime?.home?.playerId) || "").trim();
    const htPlayerAway = String(m?.interviews?.halftime?.away?.playerName || resolvePlayerNameById(m?.interviews?.halftime?.away?.playerId) || "").trim();
    const halftimeQuoteHome = String(m?.interviews?.halftime?.home?.quote || "").replace(/\s+/g, " ").trim().slice(0, 280);
    const halftimeQuoteAway = String(m?.interviews?.halftime?.away?.quote || "").replace(/\s+/g, " ").trim().slice(0, 280);
    const halftimeMoodHome = String(m?.interviews?.halftime?.home?.mood || "").trim();
    const halftimeMoodAway = String(m?.interviews?.halftime?.away?.mood || "").trim();

    const postCoachHome = String(m?.interviews?.postMatch?.home?.coachName || coachHome || "").trim();
    const postCoachAway = String(m?.interviews?.postMatch?.away?.coachName || coachAway || "").trim();
    const postQuoteHome = String(m?.interviews?.postMatch?.home?.quote || "").replace(/\s+/g, " ").trim().slice(0, 320);
    const postQuoteAway = String(m?.interviews?.postMatch?.away?.quote || "").replace(/\s+/g, " ").trim().slice(0, 320);
    const postMoodHome = String(m?.interviews?.postMatch?.home?.mood || "").trim();
    const postMoodAway = String(m?.interviews?.postMatch?.away?.mood || "").trim();
    const postQaHome = compactQa(m?.interviews?.postMatch?.home?.qa);
    const postQaAway = compactQa(m?.interviews?.postMatch?.away?.qa);

    const coachNote = postQuoteHome || postQuoteAway || halftimeQuoteHome || preQuoteHome || "";
    const halftimeAdjustments = String(m?.ctx?.halftimeAdjustments || "").replace(/\s+/g, " ").trim().slice(0, 240);
    const chosenScenario = String(m?.ctx?.chosenScenario || "").replace(/\s+/g, " ").trim().slice(0, 200);
    const weather = String(f.weatherShort || f.weather || m?.ctx?.weather?.desc || "").trim();

    const rawRefEval = m?.referee_eval || m?.state_at_end?.referee_eval || m?.refereeEval || null;
    const refereeName = String(f.refereeName || m?.refereeName || "").trim();
    const varReferee = String(f.varReferee || "").trim();
    const refereeRating = rawRefEval?.rating != null ? Number(rawRefEval.rating) : null;
    const refereeSummary = String(rawRefEval?.summary || "").trim().slice(0, 220);

    return {
      isTechDefeat: false,
      techNote: "",
      keyMoments: keyMoments.slice(0, 10),
      timelineMoments: timelineMoments.slice(0, 16),
      scorers: scorers.slice(0, 8),
      cards: cards.slice(0, 6),
      varEpisodes: varEpisodes.slice(0, 5),
      substitutions: substitutions.slice(0, 6),
      savesCount,
      turningPoint: turningPoint || keyMoments[0],
      halftimeScore,
      penScore,
      statsSummary,
      tacticsHome,
      tacticsAway,
      coachHome,
      coachAway,
      homeKeyPlayers,
      awayKeyPlayers,
      preCoachHome,
      preCoachAway,
      preQuoteHome,
      preQuoteAway,
      preQaHome,
      preQaAway,
      htPlayerHome,
      htPlayerAway,
      halftimeQuoteHome,
      halftimeQuoteAway,
      halftimeMoodHome,
      halftimeMoodAway,
      postCoachHome,
      postCoachAway,
      postQuoteHome,
      postQuoteAway,
      postMoodHome,
      postMoodAway,
      postQaHome,
      postQaAway,
      motm,
      motmRating,
      motmMood,
      motmQuote,
      motmQa,
      topPerformers,
      lowPerformers,
      halftimeAdjustments,
      chosenScenario,
      coachNote: String(coachNote || "").slice(0, 280),
      refereeName,
      varReferee,
      refereeRating,
      refereeSummary,
      weather,
    };
  }

  function prevDayStr(dateStr: string): string {
    try {
      const d = new Date(`${dateStr}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() - 1);
      return d.toISOString().slice(0, 10);
    } catch {
      return dateStr;
    }
  }

  function buildRoundKey(f: any): string {
    const comp = String(f.comp || "").toLowerCase();
    const cupPath = String(f.cupPath || f.cupStage || "");
    if (comp === "national" || comp === "national_u21") {
      const dt = String(f.realDate || f.date || f.ntMatchId || f.id || "1");
      return `${comp}::${dt}`;
    }
    if (comp === "supercup") {
      return `${comp}::supercup::${String(f.season || f.realDate || f.date || "1")}`;
    }
    const roundPart = f.round != null ? String(f.round) : String(f.stage || f.label || f.realDate || f.date || "1");
    return `${comp}::${cupPath}::${roundPart}`;
  }

  function listPlayedRounds(): Array<MatchTvPlayedRoundMeta & { rawFixtures: any[] }> {
    const allFx = ctx.seasonFx();
    const totals = new Map<string, number>();
    const doneGroups = new Map<string, any[]>();

    for (const f of allFx) {
      if (!isAllowedTvShowFixture(f)) continue;
      const rk = buildRoundKey(f);
      totals.set(rk, (totals.get(rk) || 0) + 1);
      if (f.status === "done") {
        const arr = doneGroups.get(rk) || [];
        arr.push(f);
        doneGroups.set(rk, arr);
      }
    }

    const out: Array<MatchTvPlayedRoundMeta & { rawFixtures: any[] }> = [];
    for (const [rk, rawList] of doneGroups.entries()) {
      const sorted = [...rawList].sort(
        (a, b) =>
          ((ctx.getMatchOfTheTourInfo?.(b)?.isMatchOfTheTour ? 1 : 0) - (ctx.getMatchOfTheTourInfo?.(a)?.isMatchOfTheTour ? 1 : 0)) ||
          (b.derby ? 1 : 0) - (a.derby ? 1 : 0) ||
          String(b.realDate || b.date || "").localeCompare(String(a.realDate || a.date || "")) ||
          String(a.realTime || a.time || "").localeCompare(String(b.realTime || b.time || ""))
      );
      const first = sorted[0];
      const comp = String(first.comp || "").toLowerCase();
      const compLabel = compLabelRu(comp);
      const roundLabel = ctx.roundLabel(first);
      const displayTitle = roundLabel.toLowerCase().includes(compLabel.toLowerCase())
        ? roundLabel
        : `${compLabel} · ${roundLabel}`;
      const latestDate = sorted
        .map((x) => String(x.realDate || x.date || ""))
        .filter(Boolean)
        .sort()
        .pop() || "";
      const totalInRound = totals.get(rk) || sorted.length;
      out.push({
        roundKey: rk,
        comp,
        compLabel,
        roundLabel,
        displayTitle,
        playedCount: sorted.length,
        totalInRound,
        isComplete: sorted.length >= totalInRound && totalInRound > 0,
        latestDate,
        matchPairs: sorted.map((f) => {
          const mot = ctx.getMatchOfTheTourInfo ? ctx.getMatchOfTheTourInfo(f) : null;
          return {
            fixtureId: f.id,
            homeId: f.home,
            awayId: f.away,
            homeName: ctx.tn(f.home),
            awayName: ctx.tn(f.away),
            compLabel,
            round: roundLabel,
            derby: !!f.derby,
            isMatchOfTheTour: !!mot?.isMatchOfTheTour,
            matchOfTheTourReason: mot?.isMatchOfTheTour ? mot.reason : "",
          };
        }),
        rawFixtures: sorted,
      });
    }

    out.sort((a, b) => {
      const dateCmp = String(b.latestDate || "").localeCompare(String(a.latestDate || ""));
      if (dateCmp !== 0) return dateCmp;
      const compA = a.isComplete && (a.playedCount >= 2 || a.totalInRound === 1) ? 1 : 0;
      const compB = b.isComplete && (b.playedCount >= 2 || b.totalInRound === 1) ? 1 : 0;
      if (compB !== compA) return compB - compA;
      if (b.playedCount !== a.playedCount) return b.playedCount - a.playedCount;
      return compPriority(a.comp) - compPriority(b.comp);
    });

    return out;
  }

  function daysBetweenIsoDates(newerIso: string, olderIso: string): number {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newerIso) || !/^\d{4}-\d{2}-\d{2}$/.test(olderIso)) return NaN;
    const a = Date.parse(`${newerIso}T00:00:00Z`);
    const b = Date.parse(`${olderIso}T00:00:00Z`);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
    return Math.round((a - b) / 86_400_000);
  }

  function isRoundWithinDays(roundDate: string, anchorDate: string, maxDays: number): boolean {
    if (!anchorDate || !roundDate) return true;
    const diff = daysBetweenIsoDates(anchorDate, roundDate);
    if (!Number.isFinite(diff)) return true;
    return diff >= -1 && diff <= maxDays;
  }

  function getReviewedRoundKeys(): Set<string> {
    const store = ensureStore();
    const out = new Set<string>(
      Array.isArray(store.reviewedRoundKeys) ? store.reviewedRoundKeys.map((k: any) => String(k || "")).filter(Boolean) : []
    );
    for (const ep of store.episodes || []) {
      const rk = ep?.focusedRound?.roundKey;
      if (rk && (ep.slotType || "midnight") !== "night_forecast") out.add(rk);
    }
    return out;
  }

  function recordReviewedRoundKey(rk?: string) {
    if (!rk) return;
    const store = ensureStore();
    const next = Array.isArray(store.reviewedRoundKeys)
      ? store.reviewedRoundKeys.filter((k: string) => k && k !== rk)
      : [];
    next.push(rk);
    store.reviewedRoundKeys = next.slice(-160);
  }

  function detectDoubleRoundDay(dateStr: string) {
    const allFx = ctx.seasonFx();
    const roundsByCompOnDay = new Map<string, Set<string>>();
    const allRoundsOnDay = new Set<string>();
    const topRoundsOnDay = new Set<string>();
    let hasRemainingToday = false;

    for (const f of allFx) {
      if (!isAllowedTvShowFixture(f)) continue;
      const comp = String(f.comp || "").toLowerCase();
      const d = String(f.realDate || f.date || "");
      if (d !== dateStr) continue;
      const rk = buildRoundKey(f);
      allRoundsOnDay.add(rk);
      if (!roundsByCompOnDay.has(comp)) roundsByCompOnDay.set(comp, new Set());
      roundsByCompOnDay.get(comp)!.add(rk);
      if (comp === "rpl" || comp === "cup" || comp === "supercup" || comp === "national" || comp === "national_u21") {
        topRoundsOnDay.add(rk);
      }
      if (f.status !== "done" && f.status !== "cancelled") {
        hasRemainingToday = true;
      }
    }

    const sameCompDoubleComps: string[] = [];
    for (const [comp, rks] of roundsByCompOnDay.entries()) {
      if (rks.size >= 2) sameCompDoubleComps.push(comp);
    }

    const reviewedKeys = getReviewedRoundKeys();
    const unreviewedCompleteToday = listPlayedRounds().filter(
      (r) => r.latestDate === dateStr && (r.isComplete || r.playedCount >= 2) && !reviewedKeys.has(r.roundKey)
    );

    const isDoubleRoundDay =
      sameCompDoubleComps.length > 0 ||
      topRoundsOnDay.size >= 2 ||
      unreviewedCompleteToday.length >= 2;

    return {
      isDoubleRoundDay,
      sameCompDoubleComps,
      topRoundsCount: topRoundsOnDay.size,
      totalRoundsOnDay: allRoundsOnDay.size,
      unreviewedCompleteTodayCount: unreviewedCompleteToday.length,
      hasRemainingToday,
    };
  }

  function pickTargetPlayedRound(
    rounds: Array<MatchTvPlayedRoundMeta & { rawFixtures: any[] }>,
    preferredRoundKey?: string,
    excludeRoundKeys?: Set<string>
  ) {
    if (!rounds.length) return null;
    if (preferredRoundKey) {
      const exact = rounds.find((r) => r.roundKey === preferredRoundKey);
      if (exact) return exact;
    }

    // Якорная дата — самый свежий реально сыгранный тур сезона.
    // Запрещаем откатываться на старые туры месячной/годовой давности или на другой турнир с давней датой!
    const anchorDate = rounds[0]?.latestDate || "";
    const freshRounds = anchorDate
      ? rounds.filter((r) => isRoundWithinDays(r.latestDate, anchorDate, 3))
      : rounds;
    const activePool = freshRounds.length ? freshRounds : [rounds[0]];

    const unreviewedFresh = excludeRoundKeys && excludeRoundKeys.size
      ? activePool.filter((r) => !excludeRoundKeys.has(r.roundKey))
      : activePool;

    // Если среди свежих туров (0–3 дня от последнего сыгранного) есть неразобранный — берём его.
    // Если нет — остаёмся строго на самом свежем туре (activePool[0]), НИКОГДА не прыгаем в прошлое!
    const pool = unreviewedFresh.length ? unreviewedFresh : activePool;
    const completeOrMulti = pool.find((r) => r.isComplete || r.playedCount >= 2);
    return completeOrMulti || pool[0];
  }

  function computeTournamentScenarios(db: any, allFx: any[], rplTable: any[]) {
    const openFx = allFx.filter((f) => f && f.status !== "done" && f.status !== "cancelled");
    const cupState = db?.cupState2026 || null;

    // 1. Расклады в Кубке России (групповой этап Пути РПЛ 3/2/1/0 очк. + плей-офф)
    const cupGroups: any[] = [];
    if (cupState?.rplGroups && typeof cupState.rplGroups === "object") {
      for (const gid of ["A", "B", "C", "D"]) {
        const g = cupState.rplGroups[gid];
        if (!g || !Array.isArray(g.table) || !g.table.length) continue;
        const rows = [...g.table].sort((a: any, b: any) => Number(a.pos || 99) - Number(b.pos || 99));
        const remGroupFx = openFx
          .filter(
            (f) =>
              f.comp === "cup" &&
              (f.cupPath === "rpl_group" || !f.cupPath) &&
              String(f.groupId || "").toUpperCase() === gid
          )
          .sort((a, b) => Number(a.round || 0) - Number(b.round || 0));

        const maxRounds = 6;
        const maxPlayedInGroup = Math.max(...rows.map((r: any) => Number(r.p || 0)), 0);
        const roundsLeftInGroup = Math.max(0, maxRounds - maxPlayedInGroup);
        const leader = rows[0];
        const second = rows[1] || rows[0];
        const third = rows[2] || rows[rows.length - 1];
        const fourth = rows[3] || rows[rows.length - 1];
        const rivalBestMaxFor1st = Math.max(
          ...rows.slice(1).map((r: any) => Number(r.pts || 0) + Math.max(0, maxRounds - Number(r.p || 0)) * 3),
          0
        );

        const teams = rows.map((r: any, idx: number) => {
          const p = Number(r.p || 0);
          const rem = Math.max(0, maxRounds - p);
          const pts = Number(r.pts || 0);
          const maxPts = pts + rem * 3;
          const teamFx = remGroupFx.filter((f) => f.home === r.id || f.away === r.id);
          const nextOpponents = teamFx.slice(0, 3).map((f) => {
            const oppId = f.home === r.id ? f.away : f.home;
            const isHome = f.home === r.id;
            return `${isHome ? "дома" : "в гостях"} против «${ctx.tn(oppId)}» (${f.round}-й тур)`;
          });

          const gapTo1st = Math.max(0, Number(leader.pts || 0) - pts);
          const gapToTop2 = Math.max(0, Number(second.pts || 0) - pts);
          const gapTo3rd = Math.max(0, Number(third.pts || 0) - pts);
          const canReach1st = maxPts >= Number(leader.pts || 0);
          const canReachTop2 = maxPts >= Number(second.pts || 0);
          const canReach3rd = maxPts >= Number(third.pts || 0);

          let scenario = "";
          if (rem === 0) {
            scenario = `Матчи группы завершены (${pts} очк., ${idx + 1}-е место · ${r.zoneLabel || ""}).`;
          } else if (idx === 0) {
            const clinchPts = Math.max(0, (rivalBestMaxFor1st + 1) - pts);
            if (clinchPts === 0) {
              scenario = `Уже гарантировала 1-е место в группе (${pts} очк.) за ${rem} тур(а) до конца.`;
            } else if (clinchPts <= rem * 3) {
              scenario = `Лидирует с ${pts} очк. За оставшиеся ${rem} тур(а) достаточно набрать ${clinchPts} очк. (с учётом 3 очк. за победу в основное время и 2 очк. по пенальти), чтобы гарантировать 1-е место вне зависимости от конкурентов.`;
            } else {
              const directWith2nd = teamFx.some((f) => f.home === second.id || f.away === second.id);
              scenario = `Идёт 1-й (${pts} очк., осталось ${rem} тур(а), макс. ${maxPts} очк.). Конкурент «${second.name}» (${second.pts} очк., макс. ${Number(second.pts || 0) + Math.max(0, maxRounds - Number(second.p || 0)) * 3} очк.) дышит в спину${directWith2nd ? " — многое решит очная встреча" : ""}; нужна серия побед без потерь.`;
            }
          } else {
            const directWithLeader = teamFx.some((f) => f.home === leader.id || f.away === leader.id);
            if (canReach1st) {
              scenario = `Отставание от 1-го места («${leader.name}», ${leader.pts} очк.) — ${gapTo1st} очк. При ${rem} оставшихся турах максимум — ${maxPts} очк. Чтобы занять 1-е место, нужно брать максимум очков${directWithLeader ? `, обязательно забирать очный матч с «${leader.name}»` : ""} и ждать потери очков от лидера${!canReachTop2 ? "" : idx >= 2 ? ` (и параллельно обходить «${second.name}» ради топ-2 Пути РПЛ)` : ""}.`;
            } else if (canReachTop2) {
              scenario = `До 1-го места уже не дотянуться (отставание от «${leader.name}» больше максимума), но за 2-е место («${second.name}», ${second.pts} очк.) и выход в 1/8 Пути РПЛ борьба жива — отставание ${gapToTop2} очк. при ${rem} турах.`;
            } else if (canReach3rd) {
              scenario = `Шансы на топ-2 потеряны, главная задача на ${rem} тур(а) — обойти «${third.name}» (${third.pts} очк., разрыв ${gapTo3rd} очк.) и занять 3-е место для перехода в Путь регионов вместо вылета.`;
            } else {
              scenario = `Математических шансов подняться выше 4-го места уже нет — остаётся доиграть ${rem} тур(а) ради престижа и очков в рейтинг.`;
            }
          }

          return {
            pos: idx + 1,
            id: r.id,
            name: r.name,
            p,
            pts,
            rem,
            maxPts,
            zoneLabel: r.zoneLabel || (idx < 2 ? "1/8 Пути РПЛ" : idx === 2 ? "В Путь регионов" : "Вылет"),
            canReach1st,
            canReachTop2,
            nextOpponents,
            scenario,
          };
        });

        cupGroups.push({
          groupId: gid,
          groupName: g.name || `Группа ${gid}`,
          roundsPlayed: maxPlayedInGroup,
          roundsLeft: roundsLeftInGroup,
          criticalFinish: roundsLeftInGroup > 0 && roundsLeftInGroup <= 2,
          isFinished: roundsLeftInGroup === 0,
          teams,
          summaryLine: `Группа ${gid} (${roundsLeftInGroup > 0 ? `осталось ${roundsLeftInGroup} тур(а)` : "завершена"}): ` +
            teams.map((t: any) => `${t.pos}. ${t.name} — ${t.pts} очк.`).join(", "),
        });
      }
    }

    const cupKnockoutUpcoming = openFx
      .filter((f) => isCupRplPathFixture(f) && f.cupPath !== "rpl_group")
      .slice(0, 8)
      .map((f) => ({
        fixtureId: f.id,
        stageLabel: f.label || ctx.roundLabel(f),
        pair: `${ctx.tn(f.home)} — ${ctx.tn(f.away)}`,
        date: f.realDate || f.date || "",
      }));

    // 2. Расклады РПЛ (30 туров: чемпионство, топ-3, стыки 13-14, прямой вылет 15-16)
    const RPL_TOTAL = 30;
    const rplMaxP = Math.max(...rplTable.map((r: any) => Number(r.p || 0)), 0);
    const rplRoundsLeft = Math.max(0, RPL_TOTAL - rplMaxP);
    const rplLeader = rplTable[0];
    const rplSecond = rplTable[1];
    const rplOpenFx = openFx.filter((f) => f.comp === "rpl");
    const rplTitleContenders: any[] = [];
    if (rplLeader) {
      const leaderPts = Number(rplLeader.pts || 0);
      const bestRivalMax = Math.max(
        ...rplTable.slice(1).map((r: any) => Number(r.pts || 0) + Math.max(0, RPL_TOTAL - Number(r.p || 0)) * 3),
        0
      );
      for (const r of rplTable) {
        const p = Number(r.p || 0);
        const rem = Math.max(0, RPL_TOTAL - p);
        const pts = Number(r.pts || 0);
        const maxPts = pts + rem * 3;
        if (maxPts < leaderPts) continue;
        const teamOpenFx = rplOpenFx.filter((f) => f.home === r.id || f.away === r.id);
        const rivalIds = new Set(rplTable.slice(0, 5).map((x: any) => x.id).filter((id: string) => id !== r.id));
        const directClashes = teamOpenFx
          .filter((f) => rivalIds.has(f.home === r.id ? f.away : f.home))
          .slice(0, 3)
          .map((f) => {
            const oppId = f.home === r.id ? f.away : f.home;
            return `${f.round}-й тур: ${f.home === r.id ? "дома" : "в гостях"} против «${ctx.tn(oppId)}»`;
          });
        const gap = Math.max(0, leaderPts - pts);
        let scenario = "";
        if (rem === 0) {
          scenario = Number(r.pos) === 1 ? `Финишировала 1-й с ${pts} очками — чемпионский итог!` : `Завершила сезон с ${pts} очк. (${r.pos}-е место).`;
        } else if (r.id === rplLeader.id) {
          const clinch = Math.max(0, (bestRivalMax + 1) - pts);
          scenario = clinch === 0
            ? `Досрочный чемпион РПЛ (${pts} очк.)!`
            : clinch <= rem * 3
              ? `Лидер (${pts} очк., осталось ${rem} тур(а)). Для гарантированного золота нужно набрать ${clinch} очк. из ${rem * 3} возможных${rplSecond ? ` (при «${rplSecond.name}» с ${rplSecond.pts} очк.)` : ""}.`
              : `Лидер (${pts} очк., осталось ${rem} тур(а), макс. ${maxPts} очк.), но преследователи математически рядом — нельзя терять очки в ключевых турах.`;
        } else {
          scenario = `Претендент №${r.pos} (${pts} очк., отставание ${gap} очк., осталось ${rem} матчей, потолок ${maxPts} очк.). Чтобы занять 1-е место, нужно отыграть ${gap} очк.${directClashes.length ? `, ключевые очные стыки: ${directClashes.join("; ")}` : " и ждать осечки лидера"}.`;
        }
        rplTitleContenders.push({
          pos: r.pos,
          name: r.name,
          p,
          pts,
          rem,
          maxPts,
          gapToFirst: gap,
          directClashes,
          scenario,
        });
      }
    }

    const rplSafe12 = rplTable[11];
    const rplPlayoff14 = rplTable[13];
    const rplRelegationBattle = rplTable.slice(10).map((r: any) => {
      const p = Number(r.p || 0);
      const rem = Math.max(0, RPL_TOTAL - p);
      const pts = Number(r.pts || 0);
      const maxPts = pts + rem * 3;
      const gapTo12 = rplSafe12 ? Math.max(0, Number(rplSafe12.pts || 0) - pts) : 0;
      const gapTo14 = rplPlayoff14 ? Math.max(0, Number(rplPlayoff14.pts || 0) - pts) : 0;
      return {
        pos: r.pos,
        name: r.name,
        pts,
        rem,
        maxPts,
        zone: Number(r.pos) >= 15 ? "прямой вылет" : Number(r.pos) >= 13 ? "стыковые матчи (13–14)" : "пограничная зона у стыков",
        gapToSafe12: gapTo12,
        gapToPlayoff14: gapTo14,
      };
    });

    return {
      isCupGroupCriticalStage: cupGroups.some((g) => g.criticalFinish),
      cupScoringRule: "В групповом этапе Кубка России (Путь РПЛ): победа в основное время = 3 очка, победа по пенальти = 2 очка, поражение по пенальти = 1 очко, поражение в основное время = 0 очков. 1–2 места выходят в 1/8 Пути РПЛ, 3-е — в Путь регионов, 4-е — вылетает.",
      cupGroups,
      cupKnockoutUpcoming,
      rplRoundsTotal: RPL_TOTAL,
      rplRoundsLeft,
      rplIsEndOfSeason: rplRoundsLeft > 0 && rplRoundsLeft <= 6,
      rplTitleContenders: rplTitleContenders.slice(0, 8),
      rplRelegationBattle,
    };
  }

  function collectStudioSnapshot(dateStr: string, preferredRoundKey?: string, excludeRoundKeys?: Set<string>) {
    const db = ctx.getDb();
    const ssn = ctx.S();
    const allFx = ctx.seasonFx();
    const rplTable = ctx.table("rpl") || [];
    const tournamentScenarios = computeTournamentScenarios(db, allFx, rplTable);
    const yestStr = prevDayStr(dateStr);

    const mapDone = (f: any) => {
      const m = ctx.getMatch(f.id);
      const mom = extractMatchMoments(f, m);
      const mot = ctx.getMatchOfTheTourInfo ? ctx.getMatchOfTheTourInfo(f) : null;
      return {
        id: f.id,
        comp: f.comp,
        compLabel: compLabelRu(f.comp),
        round: ctx.roundLabel(f),
        homeId: f.home,
        awayId: f.away,
        homeName: ctx.tn(f.home),
        awayName: ctx.tn(f.away),
        hg: Number(f.hg || 0),
        ag: Number(f.ag || 0),
        date: f.realDate || f.date || yestStr,
        derby: !!f.derby,
        isMatchOfTheTour: !!mot?.isMatchOfTheTour,
        matchOfTheTourReason: mot?.isMatchOfTheTour ? mot.reason : "",
        ...mom,
      };
    };

    const playedRounds = listPlayedRounds();
    const targetRound = pickTargetPlayedRound(playedRounds, preferredRoundKey, excludeRoundKeys);
    const focusedRound: MatchTvPlayedRoundMeta | undefined = targetRound
      ? {
          roundKey: targetRound.roundKey,
          comp: targetRound.comp,
          compLabel: targetRound.compLabel,
          roundLabel: targetRound.roundLabel,
          displayTitle: targetRound.displayTitle,
          playedCount: targetRound.playedCount,
          totalInRound: targetRound.totalInRound,
          isComplete: targetRound.isComplete,
          latestDate: targetRound.latestDate,
          matchPairs: targetRound.matchPairs,
        }
      : undefined;

    const allDoneFallback = allFx
      .filter((f) => f.status === "done" && isAllowedTvShowFixture(f))
      .sort((a, b) => String(b.realDate || b.date || "").localeCompare(String(a.realDate || a.date || "")))
      .slice(0, 10);

    const doneMatches = (targetRound ? targetRound.rawFixtures : allDoneFallback).map(mapDone);
    const focusedComp = String(targetRound?.comp || doneMatches[0]?.comp || "rpl").toLowerCase();
    const focusedCompLabel = compLabelRu(focusedComp);

    const otherRecentMatches = targetRound
      ? allFx
          .filter(
            (f) =>
              f.status === "done" &&
              isAllowedTvShowFixture(f) &&
              String(f.comp || "").toLowerCase() === focusedComp &&
              buildRoundKey(f) !== targetRound.roundKey &&
              isRoundWithinDays(String(f.realDate || f.date || ""), targetRound.latestDate, 10)
          )
          .sort((a, b) => String(b.realDate || b.date || "").localeCompare(String(a.realDate || a.date || "")))
          .slice(0, 4)
          .map(mapDone)
      : [];

    const getTeamKeyStars = (tid: string, limit = 3): string[] => {
      const roster = ctx.rosterOf(tid) || [];
      if (!roster.length) return [];
      const sorted = [...roster].sort((a: any, b: any) => {
        const aSt = a?.stats?.[ssn] || {};
        const bSt = b?.stats?.[ssn] || {};
        const aGa = Number(aSt.goals || 0) + Number(aSt.assists || 0);
        const bGa = Number(bSt.goals || 0) + Number(bSt.assists || 0);
        const aRat = Number(aSt.avgRating) > 0 && Number(aSt.avgRating) <= 10.5 ? Number(aSt.avgRating) : (Number(a?.rating) > 0 && Number(a?.rating) <= 10.5 ? Number(a.rating) : 0);
        const bRat = Number(bSt.avgRating) > 0 && Number(bSt.avgRating) <= 10.5 ? Number(bSt.avgRating) : (Number(b?.rating) > 0 && Number(b?.rating) <= 10.5 ? Number(b.rating) : 0);
        const aScore = aGa * 5 + aRat * 2 + Number(aSt.games || aSt.matches || 0) * 0.4 + Math.min(6, Number(a?.marketValue || 0) / 1e6 * 0.3);
        const bScore = bGa * 5 + bRat * 2 + Number(bSt.games || bSt.matches || 0) * 0.4 + Math.min(6, Number(b?.marketValue || 0) / 1e6 * 0.3);
        return bScore - aScore;
      });
      return sorted.slice(0, limit).map((p: any) => {
        const st = p?.stats?.[ssn] || {};
        const g = Number(st.goals || 0);
        const a = Number(st.assists || 0);
        return `${p.name} (${p.pos || "ИГР"}${g + a > 0 ? `, ${g}+${a}` : ""})`;
      });
    };

    const mapUpcoming = (f: any) => {
      const tHome = ctx.team(f.home);
      const tAway = ctx.team(f.away);
      const mot = ctx.getMatchOfTheTourInfo ? ctx.getMatchOfTheTourInfo(f) : null;
      return {
        id: f.id,
        comp: f.comp,
        compLabel: compLabelRu(f.comp),
        round: ctx.roundLabel(f),
        homeId: f.home,
        awayId: f.away,
        homeName: ctx.tn(f.home),
        awayName: ctx.tn(f.away),
        homeCoach: String(ctx.getCoachForTeam(f.home)?.name || "").trim(),
        awayCoach: String(ctx.getCoachForTeam(f.away)?.name || "").trim(),
        homeKeyPlayers: getTeamKeyStars(f.home, 3),
        awayKeyPlayers: getTeamKeyStars(f.away, 3),
        homeStr: Number(tHome?.strength || 70),
        awayStr: Number(tAway?.strength || 70),
        matchDate: f.realDate || f.date || dateStr,
        matchTime: String(f.realTime || f.time || "19:00").slice(0, 5),
        derby: !!f.derby,
        isMatchOfTheTour: !!mot?.isMatchOfTheTour,
        matchOfTheTourReason: mot?.isMatchOfTheTour ? mot.reason : "",
        weather: f.weatherShort || f.weather || "",
      };
    };

    const upcomingAll = allFx
      .filter((f) => (f.status === "scheduled" || f.status === "queued") && isAllowedTvShowFixture(f))
      .sort((a, b) =>
        String(a.realDate || a.date || "").localeCompare(String(b.realDate || b.date || "")) ||
        ((String(a.comp || "").toLowerCase() === focusedComp ? 0 : 1) - (String(b.comp || "").toLowerCase() === focusedComp ? 0 : 1)) ||
        ((ctx.getMatchOfTheTourInfo?.(b)?.isMatchOfTheTour ? 1 : 0) - (ctx.getMatchOfTheTourInfo?.(a)?.isMatchOfTheTour ? 1 : 0)) ||
        String(a.realTime || "").localeCompare(String(b.realTime || ""))
      );

    const todayExactRaw = upcomingAll.filter((f) => String(f.realDate || f.date || "") === dateStr);
    const todayExact = [...todayExactRaw]
      .sort((a, b) =>
        ((String(a.comp || "").toLowerCase() === focusedComp ? 0 : 1) - (String(b.comp || "").toLowerCase() === focusedComp ? 0 : 1)) ||
        ((ctx.getMatchOfTheTourInfo?.(b)?.isMatchOfTheTour ? 1 : 0) - (ctx.getMatchOfTheTourInfo?.(a)?.isMatchOfTheTour ? 1 : 0)) ||
        String(a.realTime || "").localeCompare(String(b.realTime || ""))
      )
      .map(mapUpcoming);
    const upcomingSameCompFirst = [...upcomingAll].sort((a, b) =>
      ((String(a.comp || "").toLowerCase() === focusedComp ? 0 : 1) - (String(b.comp || "").toLowerCase() === focusedComp ? 0 : 1)) ||
      String(a.realDate || a.date || "").localeCompare(String(b.realDate || b.date || "")) ||
      ((ctx.getMatchOfTheTourInfo?.(b)?.isMatchOfTheTour ? 1 : 0) - (ctx.getMatchOfTheTourInfo?.(a)?.isMatchOfTheTour ? 1 : 0)) ||
      String(a.realTime || "").localeCompare(String(b.realTime || ""))
    );
    const upcomingMatches = todayExact.length ? todayExact : upcomingSameCompFirst.slice(0, 10).map(mapUpcoming);
    const firstUp = upcomingMatches[0];
    const upcomingRoundTitle = firstUp
      ? (firstUp.round.toLowerCase().includes(firstUp.compLabel.toLowerCase())
          ? firstUp.round
          : `${firstUp.compLabel} · ${firstUp.round}`)
      : "Ближайший тур";

    const teamCompMap = new Map<string, string>();
    for (const t of db.teams || []) teamCompMap.set(t.id, String(t.comp || ""));

    const playersList = Array.isArray(db.players) ? db.players : [];
    const playerRows = playersList
      .filter((p: any) => (teamCompMap.get(p.teamId) || "") === "rpl")
      .map((p: any) => {
        const st = p.stats?.[ssn] || p.stats || {};
        const goals = Number(st.goals ?? p.goals ?? 0);
        const assists = Number(st.assists ?? p.assists ?? 0);
        const games = Number(st.games ?? st.matches ?? p.games ?? 0);
        const pRatSafe = Number(p.rating) > 0 && Number(p.rating) <= 10.5 ? Number(p.rating) : 0;
        const rating = Number(st.avgRating ?? st.rating ?? pRatSafe);
        return {
          id: p.id,
          name: p.name,
          pos: p.pos,
          age: Number(p.age || 24),
          teamId: p.teamId,
          teamName: ctx.tn(p.teamId),
          comp: teamCompMap.get(p.teamId) || "rpl",
          goals,
          assists,
          games,
          rating: Number(rating.toFixed ? rating.toFixed(2) : rating),
          ga: goals + assists,
        };
      });

    const topScorers = [...playerRows].sort((a, b) => b.goals - a.goals || b.ga - a.ga || b.rating - a.rating).slice(0, 8);
    const topFnlStars: any[] = [];

    const transfers = (Array.isArray(db.transfers) ? db.transfers : [])
      .slice(-8)
      .reverse()
      .map((tr: any) => ({
        playerName: ctx.player(tr.pid || tr.playerId)?.name || tr.playerName || "Игрок",
        fromName: ctx.tn(tr.from || tr.fromTeamId) || tr.fromName || "Клуб",
        toName: ctx.tn(tr.to || tr.toTeamId) || tr.toName || "Зарубежный клуб",
        typeLabel: tr.type === "loan" ? "Аренда" : "Полноценный трансфер",
      }));

    const foreignOffers = (Array.isArray(db.foreignOffers) ? db.foreignOffers : [])
      .slice(-6)
      .reverse()
      .map((o: any) => ({
        playerName: o.playerName || ctx.player(o.playerId)?.name || "Футболист",
        fromTeamName: o.fromTeamName || ctx.tn(o.fromTeamId),
        fromComp: teamCompMap.get(o.fromTeamId) || "rpl",
        foreignClub: o.foreignClubName || "Зарубежный клуб",
        foreignCountry: o.foreignCountry || "",
      }));

    const ntMain = ctx.enrichNationalBreak(ctx.ensureNationalTeam("main").current, "main");
    const ntU21 = ctx.enrichNationalBreak(ctx.ensureNationalTeam("u21").current, "u21");

    const focusDirective =
      focusedComp === "cup"
        ? "СТРОГИЙ ФОКУС ВЫПУСКА — ТОЛЬКО КУБОК РОССИИ (ПУТЬ РПЛ): только что завершился именно раунд Кубка России, поэтому разбирай ИСКЛЮЧИТЕЛЬНО матчи, расклады, группы/сетку плей-офф, серии пенальти и ротацию Кубка России! КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО разбирать матчи РПЛ вместо Кубка и вспоминать старые туры прошлых месяцев или прошлых сезонов!"
        : focusedComp === "supercup"
          ? "СТРОГИЙ ФОКУС ВЫПУСКА — ТОЛЬКО СУПЕРКУБОК РОССИИ: только что состоялся матч за Суперкубок России, поэтому весь разбор посвяти именно этой игре за трофей, готовности команд и тактической дуэли тренеров! КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО уходить в разбор старых матчей других турниров!"
          : (focusedComp === "national" || focusedComp === "national_u21")
            ? `СТРОГИЙ ФОКУС ВЫПУСКА — ТОЛЬКО ${focusedComp === "national_u21" ? "МОЛОДЁЖНАЯ СБОРНАЯ РОССИИ U21" : "СБОРНАЯ РОССИИ"}: только что прошёл матч национальной команды, поэтому весь разбор посвяти именно игре сборной, составу, связкам и идеям штаба! Не уходи в разбор старых клубных туров!`
            : "СТРОГИЙ ФОКУС ВЫПУСКА — ТОЛЬКО РПЛ: только что завершился именно тур Премьер-лиги, поэтому разбирай ИСКЛЮЧИТЕЛЬНО прошедший тур РПЛ, таблицу и расклады РПЛ (чемпионская гонка, топ-3, зона стыков 13–14 и вылета 15–16, бомбардиры РПЛ)! КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО разбирать Кубок России вместо РПЛ или вспоминать старые матчи прошлых месяцев и прошлых сезонов!";

    return {
      dateStr,
      yestStr,
      season: ssn,
      focusedRound,
      focusedComp,
      focusedCompLabel,
      focusDirective,
      upcomingRoundTitle,
      rplLeaders: rplTable.slice(0, 6).map((r: any) => ({
        id: r.id,
        pos: r.pos,
        name: r.name,
        p: r.p || 0,
        pts: r.pts || 0,
        gf: r.gf || 0,
        ga: r.ga || 0,
        coach: String(ctx.getCoachForTeam(r.id)?.name || "").trim(),
        keyPlayers: getTeamKeyStars(r.id, 2),
      })),
      rplStandingsBrief: rplTable.map((r: any) => ({ pos: r.pos, name: r.name, p: r.p || 0, pts: r.pts || 0, gd: (r.gf || 0) - (r.ga || 0), leader: getTeamKeyStars(r.id, 1)[0] || "" })),
      rplBottom: rplTable.slice(-4).map((r: any) => ({
        id: r.id,
        pos: r.pos,
        name: r.name,
        p: r.p || 0,
        pts: r.pts || 0,
        coach: String(ctx.getCoachForTeam(r.id)?.name || "").trim(),
        keyPlayers: getTeamKeyStars(r.id, 2),
      })),
      fnlLeaders: [] as any[],
      tournamentScenarios,
      doneMatches,
      otherRecentMatches,
      todayMatches: todayExact,
      upcomingMatches,
      topScorers,
      topFnlStars,
      transfers,
      foreignOffers,
      nationalMainTitle: ntMain?.title || "Сборная России",
      nationalMainNext: (ntMain?.matches || []).filter((m: any) => !m.done).slice(0, 2),
      nationalU21Next: (ntU21?.matches || []).filter((m: any) => !m.done).slice(0, 2),
      nationalMainCount: ntMain?.finalPlayers?.length || ntMain?.extendedPlayers?.length || 0,
      nationalU21Count: ntU21?.finalPlayers?.length || ntU21?.extendedPlayers?.length || 0,
    };
  }

  function pickPaletteAndFallbackTheme(
    dateStr: string,
    episodeNumber: number,
    snap: ReturnType<typeof collectStudioSnapshot>,
    slotMeta: EpisodeSlotMeta
  ): { theme: MatchTvThemeSpec; posterHeadline: string; posterPreviewText: string; posterAgenda: string[] } {
    const derbyToday = snap.focusedRound?.matchPairs?.some((m) => m.derby) || snap.todayMatches.find((m) => m.derby);
    const fComp = snap.focusedRound?.comp || "rpl";
    const hasCup = fComp === "cup";
    const hasSupercup = fComp === "supercup";
    const hasNational = fComp === "national" || fComp === "national_u21";
    const roundTitle = snap.focusedRound?.displayTitle || "минувшего тура";
    const matchCount = snap.focusedRound?.playedCount || snap.doneMatches.length;

    const THEMES: MatchTvThemeSpec[] = [
      {
        id: "derby_fire",
        dedicationTitle: `Большой разбор тура: ${roundTitle}`,
        dedicationSubtitle: "Тактика всех матчей тура, ключевые эпизоды, судейство и расклады на следующую игру",
        tagline: `АФИША ПРОГРАММЫ · РАЗБОР ${roundTitle.toUpperCase()}`,
        bgStart: "#12060a",
        bgMid: "#290c16",
        bgEnd: "#0c1426",
        accentPrimary: "#ef4444",
        accentSecondary: "#f59e0b",
        badgeBg: "#dc2626",
      },
      {
        id: "crown_race",
        dedicationTitle: `Итоги и нерв тура: ${roundTitle}`,
        dedicationSubtitle: "Как сыгранный тур перекроил верхнюю часть таблицы, кто добавил в темпе и что ждёт впереди",
        tagline: `АФИША ПРОГРАММЫ · ГОНКА ЗА ЛИДЕРСТВО`,
        bgStart: "#051912",
        bgMid: "#0b2e21",
        bgEnd: "#0c1526",
        accentPrimary: "#10b981",
        accentSecondary: "#fbbf24",
        badgeBg: "#059669",
      },
      {
        id: "moments_var",
        dedicationTitle: `${slotMeta.showBrand}: все сюжеты ${roundTitle}`,
        dedicationSubtitle: "Покадровая анатомия голов, сейвы вратарей, решения VAR и превью следующего тура",
        tagline: `АФИША ПРОГРАММЫ · АНАТОМИЯ ТУРА`,
        bgStart: "#071124",
        bgMid: "#0f2242",
        bgEnd: "#17142e",
        accentPrimary: "#38bdf8",
        accentSecondary: "#f472b6",
        badgeBg: "#0284c7",
      },
      {
        id: "scorers_spotlight",
        dedicationTitle: `В центре внимания: ${roundTitle} и гонка лидеров`,
        dedicationSubtitle: "Герои сыгранного тура, тренерские перестановки и прогнозы экспертов без спойлеров",
        tagline: `АФИША ПРОГРАММЫ · СТУДИЯ ТВ`,
        bgStart: "#180d29",
        bgMid: "#2b1647",
        bgEnd: "#0e1726",
        accentPrimary: "#a855f7",
        accentSecondary: "#34d399",
        badgeBg: "#7c3aed",
      },
      {
        id: "cup_rpl_grit",
        dedicationTitle: hasSupercup
          ? `Битва за трофей: разбор ${roundTitle}`
          : hasNational
            ? `Матч сборной в деталях: ${roundTitle}`
            : `Кубок (Путь РПЛ) и характер лиги: разбор ${roundTitle}`,
        dedicationSubtitle: hasSupercup
          ? "Тактическая дуэль за первый трофей, форма лидеров и превью ближайших матчей"
          : hasNational
            ? "Проверка состава, связки игроков РПЛ в сборной и разбор эпизодов без спойлеров"
            : "Полная картина тура, глубина составов, ротация и сценарии следующего дня",
        tagline: hasSupercup
          ? `АФИША ПРОГРАММЫ · СУПЕРКУБОК РОССИИ`
          : hasNational
            ? `АФИША ПРОГРАММЫ · СБОРНАЯ РОССИИ`
            : `АФИША ПРОГРАММЫ · ТУР В ДЕТАЛЯХ`,
        bgStart: "#1a1106",
        bgMid: "#2d1d0a",
        bgEnd: "#0d1726",
        accentPrimary: "#f59e0b",
        accentSecondary: "#60a5fa",
        badgeBg: "#d97706",
      },
    ];

    if (slotMeta.isForecastOnly) {
      const upList = snap.todayMatches.length ? snap.todayMatches : snap.upcomingMatches;
      const upRoundTitle = snap.upcomingRoundTitle || "ближайшего тура";
      const upCount = upList.length;
      const motUp = upList.find((m) => m.isMatchOfTheTour);
      const forecastTheme: MatchTvThemeSpec = {
        id: "moments_var",
        dedicationTitle: `${slotMeta.showBrand}: главные прогнозы на ${upRoundTitle}`,
        dedicationSubtitle: motUp
          ? `Особый фокус — матч тура «${motUp.homeName}» — «${motUp.awayName}», дуэли тренеров и счёта экспертов`
          : "Предматчевый разбор пар, тактические дуэли тренеров, судейский градус и точные счёта экспертов",
        tagline: `АФИША ПРОГРАММЫ · ${slotMeta.showBrand.toUpperCase()}`,
        bgStart: "#071124",
        bgMid: "#0f2242",
        bgEnd: "#17142e",
        accentPrimary: "#38bdf8",
        accentSecondary: "#f59e0b",
        badgeBg: "#0284c7",
      };
      const posterHeadline = `${slotMeta.showBrand.toUpperCase()} №${episodeNumber}: ${upRoundTitle.toUpperCase()}`;
      const posterPreviewText = `Большой предматчевый выпуск «${slotMeta.showBrand}»: разберём ${upCount ? `${upCount} предстоящих игр` : "ключевые пары"} ${upRoundTitle}${motUp ? `, включая главный матч тура «${motUp.homeName}» — «${motUp.awayName}»` : ""}, расстановки, таблицы и спорные прогнозы экспертов.`;
      const posterAgenda = [
        motUp ? `01. ⭐ Матч тура «${motUp.homeName}» — «${motUp.awayName}» и повестка ${upRoundTitle}` : `01. Повестка ${upRoundTitle} (${upCount || "главные"} пар в прогнозе)`,
        `02. Тактические дуэли тренеров и ключевые связки игроков`,
        `03. Градус единоборств, стандарты и арбитраж с С. Лапочкиным`,
        `04. Цена очка в таблице РПЛ и Кубка России · Путь РПЛ`,
        `05. Точные прогнозы всех экспертов и спор по сценариям`,
      ];
      return { theme: forecastTheme, posterHeadline, posterPreviewText, posterAgenda };
    }

    const motDone = snap.doneMatches.find((m) => m.isMatchOfTheTour) || snap.focusedRound?.matchPairs?.find((m) => m.isMatchOfTheTour);
    let chosenIdx = (hashStr(dateStr + roundTitle + slotMeta.slotType) + episodeNumber) % THEMES.length;
    if (derbyToday && episodeNumber % 2 === 1) chosenIdx = 0;
    else if (hasCup || hasSupercup || hasNational) chosenIdx = 4;

    const theme = THEMES[chosenIdx];
    const posterHeadline = `${slotMeta.showBrand.toUpperCase()} №${episodeNumber}: ${roundTitle.toUpperCase()}`;
    const focusScopeText = hasCup
      ? "Главный акцент выпуска — Кубок России (Путь РПЛ), расклады групп и плей-офф"
      : hasSupercup
        ? "Главный акцент выпуска — матч за Суперкубок России и битва за трофей"
        : hasNational
          ? `Главный акцент выпуска — ${fComp === "national_u21" ? "молодёжная сборная России U21" : "сборная России"} и форма вызванных игроков`
          : "Главный акцент выпуска — РПЛ, чемпионская гонка и расклады таблицы";
    const posterPreviewText = `В программе подробно разберём ${matchCount === 1 ? "матч" : `все ${matchCount} матч(а)`} ${roundTitle}${motDone ? ` с главным фокусом на матч тура «${motDone.homeName}» — «${motDone.awayName}»` : ""}. ${focusScopeText}, спорные эпизоды, интервью и прогнозы экспертов — без предварительных спойлеров.`;
    const tableAgendaLine = hasCup
      ? `03. Расклады Кубка России · Путь РПЛ (группы, плей-офф) и бомбардиры`
      : hasSupercup
        ? `03. Итоги Суперкубка и расклады перед стартом чемпионата`
        : hasNational
          ? `03. Оценки игроков сборной, резерв из РПЛ и ближайшие сборы`
          : `03. Таблица и расклады РПЛ (золото, топ-3, стыки) и бомбардиры`;
    const posterAgenda = [
      motDone
        ? `01. ⭐ Матч тура «${motDone.homeName}» — «${motDone.awayName}» и обзор ${roundTitle}`
        : `01. Полный разбор: ${roundTitle} (${matchCount} ${matchCount === 1 ? "матч" : "матчей"})`,
      `02. Ключевые моменты, судейство (VAR) и интервью`,
      tableAgendaLine,
      `04. Трансферы и кандидаты в Сборную России`,
      `05. Превью ${snap.upcomingRoundTitle} и прогнозы экспертов`,
    ];

    return { theme, posterHeadline, posterPreviewText, posterAgenda };
  }

  function buildDailyPanelCast(): {
    host: MatchTvExpertProfile;
    experts: MatchTvExpertProfile[];
    refereeExpert: MatchTvExpertProfile;
    cast: MatchTvExpertProfile[];
  } {
    const core = ["cherdantsev", "shnyakin", "pisarev", "shirokov"]
      .map((id) => getExpertProfile(id)!)
      .filter(Boolean);
    const lovchev = getExpertProfile("lovchev")!;
    const bubnov = getExpertProfile("bubnov")!;
    // Случайный выбор ветерана без принудительного чередования (возможны серии подряд)
    const veteran = Math.random() < 0.5 ? lovchev : bubnov;
    const refereeExpert = getExpertProfile("lapochkin")!;
    const experts = [...core, veteran];
    return {
      host: core[0],
      experts,
      refereeExpert,
      cast: [...experts, refereeExpert],
    };
  }

  function createSingleDeterministicPrediction(
    episodeId: string,
    dateStr: string,
    ex: MatchTvExpertProfile,
    fx: any,
    rng: () => number
  ): MatchTvExpertPrediction {
    const baseDiff = (Number(fx.homeStr || 70) + 3) - Number(fx.awayStr || 70);
    const jitter = Math.round((rng() - 0.5) * 4);
    const diff = baseDiff + jitter;

    const homeStar = Array.isArray(fx.homeKeyPlayers) && fx.homeKeyPlayers[0] ? String(fx.homeKeyPlayers[0]).replace(/\s*\(.*?\)/g, "").trim() : "";
    const awayStar = Array.isArray(fx.awayKeyPlayers) && fx.awayKeyPlayers[0] ? String(fx.awayKeyPlayers[0]).replace(/\s*\(.*?\)/g, "").trim() : "";
    const homeStarTag = homeStar ? ` во главе с ${homeStar}` : "";
    const awayStarTag = awayStar ? ` с активным ${awayStar}` : "";

    let hg = 1;
    let ag = 1;
    let scenarioTitle = "Вязкая борьба до концовки";
    let scenarioText = "";

    if (ex.id === "pisarev" || ex.id === "bubnov") {
      if (diff >= 5) {
        hg = 2; ag = 0;
        scenarioTitle = ex.id === "bubnov" ? "Дисциплина и порядок без брака" : "Контроль структуры и победа";
        scenarioText = `«${fx.homeName}»${homeStarTag} выдержит компактность между линиями, не допустит срывов в опорной зоне и доведёт встречу до сухой победы.`;
      } else if (diff <= -5) {
        hg = 0; ag = 1;
        scenarioTitle = "Строгая выездная модель";
        scenarioText = `«${fx.awayName}»${awayStarTag} перекроет фланги, минимизирует ошибки при первом пасе и поймает хозяев на переходе.`;
      } else {
        hg = diff >= 2 ? 1 : 1;
        ag = diff <= -2 ? 2 : 1;
        scenarioTitle = ag > hg ? "Плотный блок гостей" : "Равный тактический баланс";
        scenarioText = `Команды${homeStar && awayStar ? ` (дуэль ${homeStar} и ${awayStar})` : ""} сыграют осторожно, минимизируют свободные зоны и решат судьбу встречи на стандартах.`;
      }
    } else if (ex.id === "cherdantsev" || ex.id === "lovchev") {
      if (diff >= 3) {
        hg = rng() > 0.6 ? 3 : 2; ag = 1;
        scenarioTitle = ex.id === "lovchev" ? "Волевая победа на характере" : "Драма до финального свистка";
        scenarioText = `«${fx.homeName}»${homeStarTag} понесётся вперёд при поддержке трибун, пропустит острую контратаку, но дожмёт соперника во втором тайме.`;
      } else if (diff <= -3) {
        hg = 1; ag = rng() > 0.6 ? 3 : 2;
        scenarioTitle = "Горячий выездной сценарий";
        scenarioText = `Матч пойдёт на встречных курсах, и «${fx.awayName}»${awayStarTag} за счёт самоотдачи вырвет победу в концовке.`;
      } else {
        hg = 2; ag = 2;
        scenarioTitle = "Эмоциональная перестрелка";
        scenarioText = `Быстрый первый мяч разожжёт игру, и ${homeStar || "лидеры хозяев"} с ${awayStar || "атакой гостей"} подарят открытый футбол с голами в обе стороны.`;
      }
    } else if (ex.id === "shirokov") {
      const upset = rng() > 0.42;
      if (upset && diff >= 0) {
        hg = 1; ag = 1;
        scenarioTitle = "Осечка фаворита из-за самоуверенности";
        scenarioText = `«${fx.homeName}»${homeStarTag} создаст достаточно моментов, но пижонство в завершении оставит хозяевам только ничью.`;
      } else if (diff <= -3) {
        hg = 0; ag = 2;
        scenarioTitle = "Холодный расчёт гостей";
        scenarioText = `«${fx.awayName}»${awayStarTag} накажет соперника за каждую ошибку при выходе из обороны и заберёт три очка.`;
      } else {
        hg = 1; ag = 0;
        scenarioTitle = "Разница в качестве решений";
        scenarioText = `В нервной игре без лишнего блеска всё решит один точный розыгрыш — ${homeStar || "ключевой лидер хозяев"} найдёт свой момент.`;
      }
    } else {
      if (diff >= 4) {
        hg = 2; ag = 0;
        scenarioTitle = "Преимущество по темпу и xG";
        scenarioText = `«${fx.homeName}»${homeStarTag} реализует своё преимущество в движении после перерыва и заберёт рабочий матч.`;
      } else if (diff <= -4) {
        hg = 1; ag = 2;
        scenarioTitle = "Скорость на флангах гостей";
        scenarioText = `«${fx.awayName}»${awayStarTag} острее сыграет на пространстве и сумеет увезти победу.`;
      } else {
        hg = 1; ag = 1;
        scenarioTitle = "Спор до последней минуты";
        scenarioText = `Обе команды (${homeStar || fx.homeName} против ${awayStar || fx.awayName}) найдут свой шанс у чужой штрафной и разойдутся ничьей.`;
      }
    }

    const outcome: "1" | "X" | "2" = hg > ag ? "1" : ag > hg ? "2" : "X";
    return {
      id: `prd_${ctx.uid()}`,
      episodeId,
      dateStr,
      expertId: ex.id,
      expertName: ex.shortName,
      expertAccent: ex.accent,
      fixtureId: fx.id,
      comp: fx.comp,
      compLabel: fx.compLabel,
      homeId: fx.homeId,
      awayId: fx.awayId,
      homeName: fx.homeName,
      awayName: fx.awayName,
      matchDate: fx.matchDate,
      matchTime: fx.matchTime,
      predHomeGoals: hg,
      predAwayGoals: ag,
      predictedScore: `${hg}:${ag}`,
      predictedOutcome: outcome,
      scenarioTitle,
      scenarioText,
      status: "pending",
      pointsEarned: 0,
    };
  }


  function buildBlueprintContextAndInstructions(
    episodeNumber: number,
    dateStr: string,
    experts: MatchTvExpertProfile[],
    snap: ReturnType<typeof collectStudioSnapshot>,
    slotMeta: EpisodeSlotMeta
  ) {
    const poolFx = (snap.todayMatches.length ? snap.todayMatches : snap.upcomingMatches).slice(0, 8);
    const mainExperts = experts.filter((e) => e.poolKind !== "referee");
    const expectedPredCount = poolFx.length * mainExperts.length;
    const roundTitle = snap.focusedRound?.displayTitle || "Сыгранный тур";

    const blueprintRules = slotMeta.isForecastOnly
      ? `БЛОК «blueprint» — АФИША ПРОГРАММЫ «${slotMeta.showBrand}» И МАТРИЦА ПРОГНОЗОВ:
1) АФИША ПРОГРАММЫ (предматчевый анонс без выдуманных итогов):
   - Афиша — это анонс предматчевой телепередачи «${slotMeta.showBrand}» перед туром «${snap.upcomingRoundTitle}».
   - Назови конкретный грядущий тур («${snap.upcomingRoundTitle}») и главные предматчевые интриги.
2) ПОЛНАЯ МАТРИЦА ПРОГНОЗОВ ЭКСПЕРТОВ (для финального блока выпуска):
   - НА КАЖДЫЙ предстоящий матч ниже КАЖДЫЙ из ${mainExperts.length} основных экспертов (${mainExperts.map((e) => e.shortName).join(", ")}) делает свой отдельный прогноз (итого ${expectedPredCount} объектов в blueprint.predictions).
   - У экспертов должны отличаться сценарии и точный счёт в их манере (без букмекерских коэффициентов и денег).`
      : `БЛОК «blueprint» — АФИША ПРОГРАММЫ И МАТРИЦА ПРОГНОЗОВ:
1) АФИША ПРОГРАММЫ (строго БЕЗ СПОЙЛЕРОВ!):
   - Афиша — это анонс телепередачи «${slotMeta.showBrand}» без счёта сыгранных матчей, без авторов голов и без предсказанных экспертами счётов.
   - Назови конкретный разбираемый тур («${roundTitle}») и главные интриги разговора.
2) ПОЛНАЯ МАТРИЦА ПРОГНОЗОВ ЭКСПЕРТОВ (для финального блока выпуска):
   - НА КАЖДЫЙ предстоящий матч ниже КАЖДЫЙ из ${mainExperts.length} основных экспертов (${mainExperts.map((e) => e.shortName).join(", ")}) делает свой отдельный прогноз (итого ${expectedPredCount} объектов в blueprint.predictions).
   - У экспертов должны отличаться сценарии и точный счёт в их манере (без букмекерских коэффициентов и денег).`;

    const blueprintData = {
      episodeNumber,
      dateStr,
      showBrand: slotMeta.showBrand,
      focusedTour: roundTitle,
      focusedCompLabel: snap.focusedCompLabel,
      focusDirective: snap.focusDirective,
      expertsForPredictions: mainExperts.map((e) => ({
        expertId: e.id,
        name: e.name,
        specialty: e.specialty,
        forecastStyle: e.forecastStyle,
      })),
      playedMatchesSummaryForThemeOnlyNoSpoilersInPoster: snap.doneMatches.map((m) => ({
        pair: `${m.homeName} — ${m.awayName}`,
        score: `${m.hg}:${m.ag}`,
        scorers: m.scorers.slice(0, 3),
        turningPoint: m.turningPoint,
        isMatchOfTheTour: !!m.isMatchOfTheTour,
        matchOfTheTourReason: m.matchOfTheTourReason || "",
      })),
      upcomingMatchesForPredictions: poolFx.map((f) => ({
        fixtureId: f.id,
        pair: `${f.homeName} — ${f.awayName}`,
        comp: f.compLabel,
        round: f.round,
        time: `${f.matchDate} ${f.matchTime}`,
        coaches: `${f.homeCoach || "штаб хозяев"} vs ${f.awayCoach || "штаб гостей"}`,
        homeKeyPlayers: f.homeKeyPlayers || [],
        awayKeyPlayers: f.awayKeyPlayers || [],
        strength: `${f.homeStr}/${f.awayStr}`,
        derby: !!f.derby,
        isMatchOfTheTour: !!f.isMatchOfTheTour,
        matchOfTheTourReason: f.matchOfTheTourReason || "",
      })),
    };

    return { poolFx, mainExperts, expectedPredCount, roundTitle, blueprintRules, blueprintData };
  }

  function buildBlueprintFromParsed(
    parsedBlueprint: any,
    episodeId: string,
    dateStr: string,
    experts: MatchTvExpertProfile[],
    snap: ReturnType<typeof collectStudioSnapshot>,
    baseThemeSpec: { theme: MatchTvThemeSpec; posterHeadline: string; posterPreviewText: string; posterAgenda: string[] }
  ): {
    themeSpec: { theme: MatchTvThemeSpec; posterHeadline: string; posterPreviewText: string; posterAgenda: string[] };
    predictions: MatchTvExpertPrediction[];
  } {
    const poolFx = (snap.todayMatches.length ? snap.todayMatches : snap.upcomingMatches).slice(0, 8);
    const mainExperts = experts.filter((e) => e.poolKind !== "referee");
    const expectedPredCount = poolFx.length * mainExperts.length;
    const bp = parsedBlueprint && typeof parsedBlueprint === "object" ? parsedBlueprint : {};

    const cleanHeadline = stripPosterSpoilers(bp?.posterHeadline || "") || baseThemeSpec.posterHeadline;
    const cleanDedication = stripPosterSpoilers(bp?.dedicationTitle || "") || baseThemeSpec.theme.dedicationTitle;
    const cleanSubtitle = stripPosterSpoilers(bp?.dedicationSubtitle || "") || baseThemeSpec.theme.dedicationSubtitle;
    const cleanTagline = stripPosterSpoilers(bp?.tagline || "") || baseThemeSpec.theme.tagline;
    const cleanPreview = stripPosterSpoilers(bp?.posterPreviewText || "") || baseThemeSpec.posterPreviewText;

    const rawAgenda = Array.isArray(bp?.posterAgenda)
      ? bp.posterAgenda.map((x: any) => stripPosterSpoilers(String(x || ""))).filter((x: string) => x.length >= 6).slice(0, 5)
      : [];
    const posterAgenda = rawAgenda.length >= 3 ? rawAgenda : baseThemeSpec.posterAgenda;

    const themeSpec = {
      theme: {
        ...baseThemeSpec.theme,
        tagline: clampText(cleanTagline, 68),
        dedicationTitle: clampText(cleanDedication, 110),
        dedicationSubtitle: clampText(cleanSubtitle, 140),
      },
      posterHeadline: clampText(cleanHeadline, 100),
      posterPreviewText: clampText(cleanPreview, 320),
      posterAgenda,
    };

    const fxMap = new Map(poolFx.map((f) => [f.id, f]));
    const expertSet = new Map(mainExperts.map((e) => [e.id, e]));
    const rawPreds = Array.isArray(bp?.predictions) ? bp.predictions : [];
    const predictions: MatchTvExpertPrediction[] = [];
    const usedPairs = new Set<string>();

    for (let i = 0; i < rawPreds.length; i++) {
      const rp = rawPreds[i];
      if (!rp) continue;
      const ex = expertSet.get(String(rp.expertId));
      const fx = fxMap.get(String(rp.fixtureId));
      if (!ex || !fx) continue;
      const pairKey = `${ex.id}::${fx.id}`;
      if (usedPairs.has(pairKey)) continue;
      usedPairs.add(pairKey);

      const hg = Math.max(0, Math.min(6, Math.round(Number(rp.predHomeGoals ?? 1))));
      const ag = Math.max(0, Math.min(6, Math.round(Number(rp.predAwayGoals ?? 1))));
      const outcome: "1" | "X" | "2" = hg > ag ? "1" : ag > hg ? "2" : "X";

      predictions.push({
        id: `prd_${ctx.uid()}`,
        episodeId,
        dateStr,
        expertId: ex.id,
        expertName: ex.shortName,
        expertAccent: ex.accent,
        fixtureId: fx.id,
        comp: fx.comp,
        compLabel: fx.compLabel,
        homeId: fx.homeId,
        awayId: fx.awayId,
        homeName: fx.homeName,
        awayName: fx.awayName,
        matchDate: fx.matchDate,
        matchTime: fx.matchTime,
        predHomeGoals: hg,
        predAwayGoals: ag,
        predictedScore: `${hg}:${ag}`,
        predictedOutcome: outcome,
        scenarioTitle: clampText(String(rp.scenarioTitle || "Тактический сценарий"), 70),
        scenarioText: clampText(String(rp.scenarioText || `«${fx.homeName}» и «${fx.awayName}» проведут напряжённую встречу с борьбой за инициативу.`), 240),
        status: "pending",
        pointsEarned: 0,
      });
    }

    if (poolFx.length > 0 && predictions.length === 0) {
      throw new Error("ИИ не сформировал прогнозы экспертов для программы.");
    }


    const fxOrder = new Map(poolFx.map((f, idx) => [f.id, idx]));
    const exOrder = new Map(mainExperts.map((e, idx) => [e.id, idx]));
    predictions.sort(
      (a, b) =>
        ((fxOrder.get(a.fixtureId) ?? 99) - (fxOrder.get(b.fixtureId) ?? 99)) ||
        ((exOrder.get(a.expertId) ?? 99) - (exOrder.get(b.expertId) ?? 99))
    );

    return { themeSpec, predictions };
  }

  function computeActTargetQuotas(doneMatchesCount: number, isForecastOnly = false): number[] {
    if (isForecastOnly) {
      return [48, 124, 42, 10, 52, 62]; // = 338
    }
    // 6 разделов: actIndex 3 («Разбор интервью») — полноценный аналитический разбор слов против игры (14–18 реплик), суммарный ориентир ~338
    if (doneMatchesCount <= 0) {
      return [52, 68, 56, 14, 74, 74]; // = 338
    }
    if (doneMatchesCount === 1) {
      return [46, 100, 50, 16, 63, 63]; // = 338
    }
    if (doneMatchesCount === 2) {
      return [38, 126, 46, 18, 55, 55]; // = 338
    }
    if (doneMatchesCount <= 4) {
      return [34, 150, 42, 18, 47, 47]; // = 338
    }
    return [30, 166, 40, 18, 42, 42]; // = 338
  }


  function calibrateAndAssembleShow(
    rawActsLines: any[][],
    host: MatchTvExpertProfile,
    experts: MatchTvExpertProfile[],
    cast: MatchTvExpertProfile[],
    snap: ReturnType<typeof collectStudioSnapshot>,
    predictions: MatchTvExpertPrediction[],
    settledPrev: MatchTvEpisode["settledPrevSummary"],
    themeSpec: { theme: MatchTvThemeSpec; posterHeadline: string; posterPreviewText: string; posterAgenda: string[] },
    generatedBy: "ai" | "hybrid" | "engine",
    episodeId: string,
    episodeNumber: number,
    dateStr: string,
    airStartedAt: number,
    posterPublishedAt: number,
    slotMeta: EpisodeSlotMeta,
    plannedAirAt?: number
  ): MatchTvEpisode {
    const actsCopy = rawActsLines.map((arr) => [...(arr || [])]);
    const refereeExpert = cast.find((c) => c.poolKind === "referee") || getExpertProfile("lapochkin") || host;
    const validCastIds = new Set(cast.map((c) => c.id));
    const actDefs = getActDefsForSlot(slotMeta.slotType);
    const roundTitle = slotMeta.isForecastOnly
      ? (snap.upcomingRoundTitle || "Ближайший тур")
      : (snap.focusedRound?.displayTitle || "сыгранного тура");

    // Жёсткая межактовая очистка от дублей и повторяющихся фраз перед сборкой выпуска
    const seenAcrossEpisode: any[] = [];
    for (let a = 0; a < actsCopy.length; a++) {
      actsCopy[a] = dedupeDialogueLines(actsCopy[a], seenAcrossEpisode);
      seenAcrossEpisode.push(...actsCopy[a]);
    }

    const totalCount = () => actsCopy.reduce((sum, arr) => sum + arr.length, 0);
    const quotas = computeActTargetQuotas(snap.doneMatches.length, slotMeta.isForecastOnly);

    // 2. Если реплик больше лимита — сначала аккуратно объединяем соседние короткие реплики ОДНОГО спикера (сохраняя смысл!),
    //    а при необходимости мягко ужимаем самый перегруженный раздел.
    const effectiveMax = Math.max(TARGET_REPLICAS_MAX, 315 + predictions.length);
    let trimGuard = 0;
    while (totalCount() > effectiveMax && trimGuard < 400) {
      // Находим раздел с наибольшим перебором относительно квоты (акт 3 интервью на 50–70 слов не трогаем)
      let overAct = 1;
      let maxOver = -999;
      for (let a = 0; a < actDefs.length; a++) {
        if (a === 3) continue;
        const over = actsCopy[a].length - (quotas[a] || 40);
        if (over > maxOver && actsCopy[a].length > 10) {
          maxOver = over;
          overAct = a;
        }
      }
      const arr = actsCopy[overAct];
      let merged = false;
      for (let i = 0; i < arr.length - 1; i++) {
        const cur = arr[i];
        const nxt = arr[i + 1];
        if (
          cur.speakerId === nxt.speakerId &&
          !nxt.predictionId &&
          (!cur.focusFixtureId || !nxt.focusFixtureId || cur.focusFixtureId === nxt.focusFixtureId) &&
          (String(cur.text || "").length + String(nxt.text || "").length <= 900)
        ) {
          cur.text = `${String(cur.text || "").trim()} ${String(nxt.text || "").trim()}`.trim();
          arr.splice(i + 1, 1);
          merged = true;
          break;
        }
      }
      if (!merged) {
        // Объединяем несмежные некритичные короткие вставки или удаляем самую короткую без привязки к прогнозу
        let dropIdx = -1;
        let shortestLen = Infinity;
        for (let i = 1; i < arr.length - 1; i++) {
          const ln = arr[i];
          if (ln.predictionId) continue;
          const len = String(ln.text || "").length;
          if (len < shortestLen) {
            shortestLen = len;
            dropIdx = i;
          }
        }
        if (dropIdx >= 0) arr.splice(dropIdx, 1);
        else if (arr.length > 1) arr.pop();
        else break;
      }
      trimGuard++;
    }

    // Финальная сквозная очистка от любых дублей после сжатия/слияний
    const finalSeen: any[] = [];
    for (let a = 0; a < actDefs.length; a++) {
      actsCopy[a] = dedupeDialogueLines(actsCopy[a] || [], finalSeen);
      finalSeen.push(...actsCopy[a]);
    }

    const flatLines: MatchTvShowLine[] = [];
    const actsMeta: MatchTvShowAct[] = [];
    let cursorSec = 0;
    let lineIdx = 0;

    for (let aIdx = 0; aIdx < actDefs.length; aIdx++) {
      const aDef = actDefs[aIdx];
      const actStart = cursorSec;
      const arr = actsCopy[aIdx] || [];
      for (const raw of arr) {
        const spId = validCastIds.has(raw.speakerId) ? raw.speakerId : cast[lineIdx % cast.length].id;
        const prof = getExpertProfile(spId) || host;
        const dur = estimateReplicaSec(raw.text);
        flatLines.push({
          id: `tvl_${episodeId}_${lineIdx}`,
          index: lineIdx,
          actIndex: aIdx,
          actTitle: aDef.title,
          speakerId: prof.id,
          speakerName: prof.name,
          speakerRole: prof.roleTitle,
          speakerBadge: prof.badge,
          accent: prof.accent,
          text: String(raw.text || "").trim(),
          topicTag: String(raw.topicTag || aDef.title),
          focusComp: raw.focusComp,
          focusTeamId: raw.focusTeamId,
          focusTeamName: raw.focusTeamName,
          focusPlayerId: raw.focusPlayerId,
          focusPlayerName: raw.focusPlayerName,
          focusFixtureId: raw.focusFixtureId,
          predictionId: raw.predictionId,
          durationSec: dur,
          startSec: cursorSec,
          endSec: cursorSec + dur,
        });
        cursorSec += dur;
        lineIdx++;
      }
      actsMeta.push({
        actIndex: aIdx,
        title: aDef.title,
        subtitle: aDef.subtitle,
        startSec: actStart,
        endSec: cursorSec,
        replicaCount: arr.length,
      });
    }

    const predMatchesCount = new Set(predictions.map((p) => p.fixtureId)).size;
    // Хайлайты для афиши — строго БЕЗ спойлеров счёта!
    const highlights: string[] = slotMeta.isForecastOnly
      ? [
          `Ближайший тур: ${snap.upcomingRoundTitle}`,
          `Предматчевый разбор тактики, судейских трендов и раскладов`,
          `Прогнозы всех экспертов: ${predMatchesCount} матч(ей), ${predictions.length} прогнозов в программе`,
        ]
      : [
          `Тур в разборе: ${roundTitle} (${snap.doneMatches.length} матчей)`,
          `Анализ моментов, голов, сейвов вратарей и решений VAR`,
          `Следующий тур: ${snap.upcomingRoundTitle}`,
          `Прогнозы всех экспертов: ${predMatchesCount} матч(ей), ${predictions.length} прогнозов в программе`,
        ];

    const todayMatchesPreview = (snap.todayMatches.length ? snap.todayMatches : snap.upcomingMatches)
      .slice(0, 8)
      .map((m) => ({
        id: m.id,
        compLabel: m.compLabel,
        pair: `${m.homeName} — ${m.awayName}`,
        time: `${m.matchDate} ${m.matchTime}`,
        round: m.round,
      }));

    // В разборе тура сохраняем ВСЕ матчи конкретного выбранного тура
    const playedMomentsPreview = snap.doneMatches.map((m) => ({
      fixtureId: m.id,
      compLabel: m.compLabel,
      round: m.round,
      pair: `${m.homeName} — ${m.awayName}`,
      score: m.isTechDefeat ? `ТП ${m.hg}:${m.ag}` : `${m.hg}:${m.ag}`,
      isTechDefeat: !!m.isTechDefeat,
      keyMoments: m.keyMoments.slice(0, 6),
      turningPoint: m.turningPoint,
      motm: !m.isTechDefeat && m.motm ? `${m.motm}${m.motmRating ? ` (${m.motmRating})` : ""}` : undefined,
    }));

    return {
      id: episodeId,
      episodeNumber,
      dateStr,
      dateLabelRu: ctx.ruDateStr(dateStr),
      season: snap.season,
      slotType: slotMeta.slotType,
      showBrand: slotMeta.showBrand,
      posterTimeLabel: slotMeta.posterTimeLabel,
      plannedAirAt: plannedAirAt || 0,
      title: `«${slotMeta.showBrand}» · ${roundTitle} (Выпуск №${episodeNumber})`,
      subtitle: themeSpec.theme.dedicationTitle,
      theme: themeSpec.theme,
      posterHeadline: themeSpec.posterHeadline,
      posterPreviewText: themeSpec.posterPreviewText,
      posterAgenda: themeSpec.posterAgenda,
      posterPublishedAt,
      scheduledStartLabel: slotMeta.scheduledStartLabel,
      createdAt: Date.now(),
      airStartedAt,
      durationSec: cursorSec,
      replicaCount: flatLines.length,
      avgSecPerReplica: Math.round((cursorSec / Math.max(1, flatLines.length)) * 10) / 10,
      generatedBy,
      focusedRound: snap.focusedRound,
      upcomingRoundTitle: snap.upcomingRoundTitle,
      hostId: host.id,
      panelIds: experts.map((x) => x.id),
      cast,
      acts: actsMeta,
      lines: flatLines,
      predictions,
      settledPrevSummary: settledPrev,
      highlights,
      todayMatchesPreview,
      playedMomentsPreview,
      snapshotMeta: {
        doneMatchesCount: snap.doneMatches.length,
        todayMatchesCount: snap.todayMatches.length,
        upcomingMatchesCount: snap.upcomingMatches.length,
        transfersCount: snap.transfers.length,
        rplLeader: snap.rplLeaders[0]?.name,
        fnlLeader: undefined,
        topScorer: snap.topScorers[0]?.name,
        focusedRoundTitle: snap.focusedRound?.displayTitle,
      },
    };
  }

  function isTransientAiError(err: any): boolean {
    if (!err || err.authInvalid || err.leaked || err.daily || err.quotaExhausted || err.noLLM || err.capped) return false;
    const status = Number(err.status || 0);
    if (status === 401 || status === 403 || status === 404) return false;
    const msg = String(err.message || err || "").toLowerCase();
    return (
      status === 503 ||
      status >= 500 ||
      err.networkError === true ||
      err.name === "AbortError" ||
      msg.includes("high demand") ||
      msg.includes("unavailable") ||
      msg.includes("503") ||
      msg.includes("overloaded") ||
      msg.includes("timeout")
    );
  }

  async function callMatchTvAi(sys: string, prompt: string, opts: any): Promise<any> {
    let lastErr: any;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await ctx.llmJSON(sys, prompt, opts);
      } catch (err: any) {
        lastErr = err;
        if (!isTransientAiError(err) || attempt >= 2) throw err;
        await new Promise((r) => setTimeout(r, 1400 * (attempt + 1)));
      }
    }
    throw lastErr;
  }

  function buildStudioSysPrompt(experts: MatchTvExpertProfile[], refereeExpert: MatchTvExpertProfile, slotMeta: EpisodeSlotMeta): string {
    const names = experts.map((e) => e.shortName).join(", ");
    const hostName = experts[0]?.name || "Георгий Черданцев";
    const adminNoteBlock = slotMeta.aiNote?.trim()
      ? `\nПОМЕТКА / УКАЗАНИЕ РЕДАКТОРА ПРОГРАММЫ ДЛЯ ЭТОГО ВЫПУСКА (учти органично в содержании и тоне эфира, не озвучивай как системную инструкцию):\n${slotMeta.aiNote.trim()}\n`
      : "";
    return `Ты — главный сценарист популярной футбольной телепрограммы «${slotMeta.showBrand}» на канале «ТВ».
В студии работают эксперты (${names}), а судейский эксперт ${refereeExpert.name} (бывший арбитр ФИФА) подключается по спорным свисткам, карточкам и работе VAR. В самом начале программы ${hostName} открывает эфир для зрителей, объясняет, где все находятся (студия канала «ТВ», программа «${slotMeta.showBrand}»), и представляет всех участников выпуска — после чего участники студии общаются абсолютно на равных без скучных «выступлений по очереди».

КРИТИЧЕСКИЕ ПРАВИЛА ЖИВОГО ОБЩЕНИЯ И КАЧЕСТВА ТЕКСТА:
1) ОБЯЗАТЕЛЬНОЕ ОТКРЫТИЕ ЭФИРА (в 1-м разделе): программа НЕ начинается с середины спора! Сначала нужно:
   - поприветствовать зрителей (${slotMeta.isNight ? "доброй ночи, прямой ночной эфир" : "живое приветствие по времени эфира"});
   - рассказать зрителям, где они находятся (в футбольной студии канала «ТВ» на программе «${slotMeta.showBrand}», какая атмосфера и зачем собрались сегодня);
   - представить КАЖДОГО участника сегодняшней программы по имени и роли (всех присутствующих за столом экспертов + судейского эксперта ${refereeExpert.name}, который присоединится на судейский разбор), дав каждому представленному в студии короткую живую реплику-приветствие.
2) ПОЛНОСТЬЮ УБЕЙ КАНЦЕЛЯРИТ И ШАБЛОНЫ! Запрещены фразы вроде «Переходим к матчу...», «Соглашусь с вами обоими, но зафиксируем главное...», «Спасибо Сергею за чёткий судейский разбор», «Теперь перенесём внимание...», «Зато жизнь поправила наш прогноз». Переходы между мыслями и матчами обязаны рождаться естественно из реплик — через спор, сравнение, иронию, параллель с другим эпизодом или подкол коллеги!
3) РЕПЛИКИ МОГУТ ИДТИ НЕ ПО ОЧЕРЕДИ — ОДИН СПИКЕР МОЖЕТ ГОВОРИТЬ 2 (И ДАЖЕ 3) РЕПЛИКИ ПОДРЯД! Например: сначала короткая эмоциональная реакция («Да подожди ты, Коль, ты серьёзно?!»), а следующей репликой — подробный тактический разбор эпизода; или закончил мысль по одной игре и следующей репликой сам перебросил мостик дальше. Никакого механического чередования по кругу!
4) РАЗНАЯ И СВОБОДНАЯ ДЛИНА РЕПЛИК: одна реплика — это не обязательно 1 предложение! Чередуй острые короткие выкрики/перебивки (1 предложение), живой обмен мнениями (2–3 предложения) и глубокие развёрнутые монологи-разборы на 4–8 предложений, когда эксперт по полочкам разбирает тактику, расстановку, ошибку защитника или переломный момент.
5) ЖИВАЯ РАЗГОВОРНАЯ РЕЧЬ И ХАРАКТЕР КАЖДОГО:
   - Обращения по именам и по-свойски («Жор», «Дим», «Коль», «Ром», «Серёж», «Александр Викторович» / «Евгений Серафимович»), перебивания, несогласие, ирония, риторические вопросы, настоящий футбольный язык (подбор, обрез, привоз, полуфланг, низкий блок, второй темп, стандарт, разрыв между линиями, навал, контрпрессинг, сушить игру).
   - У каждого свой темперамент: Черданцев заводится от драмы и концовок, Шнякин бьёт цифрами, микродеталями и реакциями бровки, Писарев раскладывает тренерские схемы и замены, Широков язвит и рубит правду без скидок на имена, Ловчев болеет сердцем и требует характера, Бубнов громит за процент брака, ТТД и провалы опорной зоны, Лапочкин держит ледяное спокойствие и разбирает трактовки правил.
6) НИКОГДА не упоминай количество реплик, хронометраж, «Матч ТВ», ставки, коэффициенты и деньги. Отвечай строго валидным JSON.
7) ЗАПРЕТ НА ПОВТОРЫ И ДУБЛИ: категорически нельзя повторять одни и те же фразы, вводные штампы, пересказывать уже озвученный счёт по второму кругу или дублировать чужую мысль другими словами! Никакого «договорить то же самое другими словами» — каждая реплика обязана нести абсолютно новую мысль, деталь или расклад.
8) КОНКРЕТНЫЕ ФАМИЛИИ ИГРОКОВ, ТРЕНЕРОВ И КЛУБОВ: обязательно называй в разборе реальные имена и фамилии футболистов (бомбардиров, распасовщиков, защитников, вратарей, лучших и провалившихся игроков матча), главных тренеров и названия клубов из переданных фактов (scorers, topPerformers, lowPerformers, homeKeyPlayers, awayKeyPlayers, coaches, motm, keyPlayers). Категорически избегай обезличенных фраз вроде «нападающий хозяев» или «вратарь гостей», когда фамилия игрока есть в данных!
9) ТУРНИРНЫЙ АКЦЕНТ ВЫПУСКА: программа «${slotMeta.showBrand}» посвящена ИСКЛЮЧИТЕЛЬНО РПЛ и Кубку России (Путь РПЛ), Суперкубку и матчам сборной! ${slotMeta.isForecastOnly ? "Этот выпуск — предматчевый («Ночной прогноз»): фокусируйся на грядущих матчах, готовности команд, турнирных ставках и прогнозах экспертов, не выдумывай несуществующих итоговых счётов предстоящих игр!" : "Главный приоритет программы всегда принадлежит тому турниру, чей тур только что завершился: если завершился тур РПЛ — 80–85% аналитики, таблицы и раскладов про РПЛ; если завершился тур Кубка России (Путь РПЛ) — 80–85% внимания про Кубок России · Путь РПЛ (группы A–D, очки 3/2/1/0, серии пенальти, плей-офф Пути РПЛ), без увода эфира в чужие таблицы и другие лиги."}${adminNoteBlock}`;
  }

  function normalizeLineForDedupe(text: string): string {
    return String(text || "")
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/[«»"'`.,!?;:()—–\-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenizeForSimilarity(normText: string): string[] {
    return normText
      .split(" ")
      .filter((w) => w.length >= 4 || /^\d+$/.test(w));
  }

  function extractBigrams(toks: string[]): Set<string> {
    const out = new Set<string>();
    for (let i = 0; i < toks.length - 1; i++) {
      out.add(`${toks[i]}_${toks[i + 1]}`);
    }
    return out;
  }

  function isTooSimilarLine(
    normA: string,
    toksA: string[],
    normB: string,
    toksB: string[],
    bigramsA?: Set<string>,
    bigramsB?: Set<string>
  ): boolean {
    if (!normA || !normB) return false;
    if (normA === normB) return true;
    const minLen = Math.min(normA.length, normB.length);
    if (minLen >= 24) {
      if (normA.includes(normB) || normB.includes(normA)) return true;
      if (minLen >= 28 && normA.slice(0, 28) === normB.slice(0, 28)) return true;
    }
    if (toksA.length >= 5 && toksB.length >= 5) {
      const setB = new Set(toksB);
      let common = 0;
      for (const w of toksA) {
        if (setB.has(w)) common++;
      }
      const overlap = common / Math.min(toksA.length, toksB.length);
      if (overlap >= 0.50) return true;
    }
    const bgA = bigramsA || extractBigrams(toksA);
    const bgB = bigramsB || extractBigrams(toksB);
    if (bgA.size >= 4 && bgB.size >= 4) {
      let commonBg = 0;
      for (const g of bgA) {
        if (bgB.has(g)) commonBg++;
      }
      if (commonBg / Math.min(bgA.size, bgB.size) >= 0.38) return true;
    }
    return false;
  }

  function splitIntoSentencesForDedupe(text: string): string[] {
    return String(text || "")
      .split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z«"0-9])/u)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function dedupeSentencesWithinLine(
    text: string,
    seenSentences: Array<{ norm: string; toks: string[]; bg: Set<string> }>,
    allowSharedLead = false
  ): string {
    const sents = splitIntoSentencesForDedupe(text);
    if (sents.length <= 1) return text;
    const keptSents: string[] = [];
    for (const s of sents) {
      const n = normalizeLineForDedupe(s);
      if (!n) continue;
      const t = tokenizeForSimilarity(n);
      const b = extractBigrams(t);
      let dupSent = false;
      for (const prev of seenSentences) {
        if (allowSharedLead) {
          if (n === prev.norm) {
            dupSent = true;
            break;
          }
        } else if (isTooSimilarLine(n, t, prev.norm, prev.toks, b, prev.bg)) {
          dupSent = true;
          break;
        }
      }
      if (!dupSent) {
        keptSents.push(s);
        if (t.length >= 4) seenSentences.push({ norm: n, toks: t, bg: b });
      }
    }
    return keptSents.length ? keptSents.join(" ").trim() : "";
  }

  function dedupeDialogueLines(lines: any[], priorLines: any[] = []): any[] {
    const history: Array<{ norm: string; toks: string[]; bg: Set<string>; predId?: string }> = [];
    const seenSentences: Array<{ norm: string; toks: string[]; bg: Set<string> }> = [];
    const seenPredIds = new Set<string>();

    const recordSentenceEntries = (rawText: string) => {
      for (const s of splitIntoSentencesForDedupe(rawText)) {
        const sn = normalizeLineForDedupe(s);
        const st = tokenizeForSimilarity(sn);
        if (st.length >= 4) {
          seenSentences.push({ norm: sn, toks: st, bg: extractBigrams(st) });
        }
      }
    };

    for (const p of priorLines || []) {
      const norm = normalizeLineForDedupe(p?.text || "");
      if (!norm) continue;
      if (p?.predictionId) seenPredIds.add(String(p.predictionId));
      const toks = tokenizeForSimilarity(norm);
      history.push({ norm, toks, bg: extractBigrams(toks), predId: p?.predictionId ? String(p.predictionId) : undefined });
      recordSentenceEntries(p?.text || "");
    }

    const kept: any[] = [];
    for (const item of lines || []) {
      const rawTxt = String(item?.text || "").replace(/\s+/g, " ").trim();
      if (!rawTxt) continue;
      const predId = item?.predictionId ? String(item.predictionId) : undefined;
      const isUniquePredAnchor = !!(predId && !seenPredIds.has(predId));

      const txt = isUniquePredAnchor ? rawTxt : dedupeSentencesWithinLine(rawTxt, seenSentences, false);
      if (!txt || txt.length < 8) continue;

      const norm = normalizeLineForDedupe(txt);
      const toks = tokenizeForSimilarity(norm);
      const bg = extractBigrams(toks);
      let dup = false;
      for (const prev of history) {
        if (isUniquePredAnchor) {
          if (norm === prev.norm) {
            dup = true;
            break;
          }
          if (toks.length >= 8 && prev.toks.length >= 8) {
            const setB = new Set(prev.toks);
            let common = 0;
            for (const w of toks) if (setB.has(w)) common++;
            if (common / Math.min(toks.length, prev.toks.length) >= 0.78) {
              dup = true;
              break;
            }
          }
        } else if (isTooSimilarLine(norm, toks, prev.norm, prev.toks, bg, prev.bg)) {
          dup = true;
          break;
        }
      }
      if (dup) continue;
      if (predId) seenPredIds.add(predId);
      history.push({ norm, toks, bg, predId });
      recordSentenceEntries(txt);
      kept.push({ ...item, text: txt });
    }
    return kept;
  }

  function mapAiLines(
    rawLines: any[],
    allCast: MatchTvExpertProfile[],
    fallbackPool: MatchTvExpertProfile[],
    defaultTag: string
  ) {
    const validIds = new Set(allCast.map((e) => e.id));
    const mapped = (Array.isArray(rawLines) ? rawLines : [])
      .filter((l: any) => l && typeof l.text === "string" && l.text.trim().length > 6)
      .map((l: any, idx: number) => ({
        speakerId: validIds.has(String(l.speakerId)) ? String(l.speakerId) : fallbackPool[idx % fallbackPool.length].id,
        text: String(l.text).trim(),
        topicTag: String(l.topicTag || defaultTag).slice(0, 65),
        focusFixtureId: l.focusFixtureId ? String(l.focusFixtureId) : undefined,
        predictionId: l.predictionId ? String(l.predictionId) : undefined,
      }));
    return dedupeDialogueLines(mapped);
  }

  function serializeDoneMatchForPrompt(m: any) {
    if (m.isTechDefeat) {
      return {
        fixtureId: m.id,
        pair: `${m.homeName} — ${m.awayName}`,
        finalScore: `ТП ${m.hg}:${m.ag}`,
        isTechDefeat: true,
        techNote: m.techNote || "Техническое поражение — матч на поле не состоялся",
        comp: m.compLabel,
        round: m.round,
        noPitchPlayWarning: "ИГРЫ НА ПОЛЕ НЕ БЫЛО! Категорически запрещено выдумывать голы, тактику, интервью, MOTM или говорить, что проигравшая команда хорошо играла/не повезло.",
      };
    }
    return {
      fixtureId: m.id,
      pair: `${m.homeName} — ${m.awayName}`,
      finalScore: `${m.hg}:${m.ag}${m.penScore ? ` (пен. ${m.penScore})` : ""}`,
      halftimeScore: m.halftimeScore || "",
      comp: m.compLabel,
      round: m.round,
      derby: m.derby,
      coaches: [m.coachHome ? `${m.homeName}: ${m.coachHome}` : "", m.coachAway ? `${m.awayName}: ${m.coachAway}` : ""].filter(Boolean).join("; "),
      homeKeyPlayers: m.homeKeyPlayers,
      awayKeyPlayers: m.awayKeyPlayers,
      tactics: [m.tacticsHome ? `${m.homeName}: ${m.tacticsHome}` : "", m.tacticsAway ? `${m.awayName}: ${m.tacticsAway}` : ""].filter(Boolean).join("; "),
      weather: m.weather || "",
      statsSummary: m.statsSummary || "",
      scorers: m.scorers,
      substitutions: m.substitutions,
      timelineMoments: m.timelineMoments,
      turningPoint: m.turningPoint,
      cards: m.cards,
      varEpisodes: m.varEpisodes,
      savesCount: m.savesCount,
      motm: m.motm ? `${m.motm}${m.motmRating ? ` (${m.motmRating})` : ""}` : "",
      motmQuote: m.motmQuote || "",
      topPerformers: m.topPerformers,
      lowPerformers: m.lowPerformers,
      halftimeAdjustments: m.halftimeAdjustments || "",
      postQuotes: [m.postQuoteHome ? `${m.homeName}: «${m.postQuoteHome}»` : "", m.postQuoteAway ? `${m.awayName}: «${m.postQuoteAway}»` : ""].filter(Boolean).join(" | "),
    };
  }

  function enforceWordRangeOnLines(lines: any[], maxWords = 70): any[] {
    const countWords = (txt: string) => String(txt || "").trim().split(/\s+/).filter(Boolean).length;
    const totalWords = () => lines.reduce((s, l) => s + countWords(l.text), 0);
    if (totalWords() <= maxWords + 2) return lines;
    const out = lines.map((l) => ({ ...l }));
    while (out.length > 3 && totalWords() > maxWords) {
      out.pop();
    }
    if (totalWords() > maxWords + 2) {
      const perCap = Math.max(12, Math.floor(maxWords / Math.max(1, out.length)));
      for (const item of out) {
        const words = String(item.text || "").trim().split(/\s+/).filter(Boolean);
        if (words.length > perCap) {
          let cut = words.slice(0, perCap).join(" ").replace(/[,;:\-–—]+$/g, "");
          if (!/[.!?]$/.test(cut)) cut += ".";
          item.text = cut;
        }
      }
    }
    return out;
  }

  function buildActPromptSpec(
    actIndex: number,
    experts: MatchTvExpertProfile[],
    refereeExpert: MatchTvExpertProfile,
    snap: ReturnType<typeof collectStudioSnapshot>,
    predictions: MatchTvExpertPrediction[],
    settledPrev: MatchTvEpisode["settledPrevSummary"],
    theme: MatchTvThemeSpec,
    targetLines: number,
    slotMeta: EpisodeSlotMeta
  ) {
    const actDefs = getActDefsForSlot(slotMeta.slotType);
    const aDef = actDefs[actIndex];
    const roundTitle = slotMeta.isForecastOnly
      ? (snap.upcomingRoundTitle || "ближайший тур")
      : (snap.focusedRound?.displayTitle || "сыгранного тура");
    const upFxForSpec = (snap.todayMatches.length ? snap.todayMatches : snap.upcomingMatches).slice(0, 8);
    const fComp = slotMeta.isForecastOnly
      ? String(upFxForSpec[0]?.comp || snap.focusedComp || "rpl").toLowerCase()
      : (snap.focusedComp || "rpl");
    const isCupFocus = fComp === "cup";
    let contextObj: any;
    if (actIndex === 0) {
      const scen = snap.tournamentScenarios;
      contextObj = slotMeta.isForecastOnly
        ? {
            showBrand: slotMeta.showBrand,
            channelName: "ТВ",
            studioLocation: `Футбольная студия канала «ТВ», программа «${slotMeta.showBrand}» (прямой предматчевый эфир)`,
            airTimeLabel: slotMeta.scheduledStartLabel,
            hostSpeakerId: experts[0]?.id || "cherdantsev",
            hostName: experts[0]?.name || "Георгий Черданцев",
            participantsToIntroduce: [...experts, refereeExpert].map((p) => ({
              id: p.id,
              name: p.name,
              shortName: p.shortName,
              roleTitle: p.roleTitle,
              specialty: p.specialty,
              isRefereeGuest: p.poolKind === "referee",
            })),
            dateStr: snap.dateStr,
            upcomingTour: snap.upcomingRoundTitle,
            upcomingFixturesAgenda: upFxForSpec.map((m) => ({
              fixtureId: m.id,
              pair: `${m.homeName} — ${m.awayName}`,
              comp: m.compLabel,
              time: `${m.matchDate} ${m.matchTime}`,
              derby: !!m.derby,
              coaches: [m.homeCoach, m.awayCoach].filter(Boolean),
              homeKeyPlayers: (m.homeKeyPlayers || []).slice(0, 2),
              awayKeyPlayers: (m.awayKeyPlayers || []).slice(0, 2),
            })),
            rplStandingsOverview: snap.rplStandingsBrief.slice(0, 8),
            cupGroupsOverview: scen.cupGroups.map((g: any) => g.summaryLine),
            theme: theme.dedicationTitle,
            settledPrevPredictions: settledPrev.slice(0, 14),
          }
        : {
            showBrand: slotMeta.showBrand,
            channelName: "ТВ",
            studioLocation: slotMeta.isNight
              ? `Ночная футбольная студия канала «ТВ», программа «${slotMeta.showBrand}» (прямой ночной эфир)`
              : `Футбольная студия канала «ТВ», программа «${slotMeta.showBrand}» (прямой эфир)`,
            airTimeLabel: slotMeta.scheduledStartLabel,
            hostSpeakerId: experts[0]?.id || "cherdantsev",
            hostName: experts[0]?.name || "Георгий Черданцев",
            participantsToIntroduce: [...experts, refereeExpert].map((p) => ({
              id: p.id,
              name: p.name,
              shortName: p.shortName,
              roleTitle: p.roleTitle,
              specialty: p.specialty,
              isRefereeGuest: p.poolKind === "referee",
            })),
            dateStr: snap.dateStr,
            focusedTour: roundTitle,
            focusedComp: fComp,
            focusedCompLabel: snap.focusedCompLabel,
            tournamentFocusDirective: snap.focusDirective,
            playedMatchesInTourCount: snap.doneMatches.length,
            roundMatchResults: snap.doneMatches.map((m) =>
              m.isTechDefeat
                ? {
                    fixtureId: m.id,
                    pair: `${m.homeName} — ${m.awayName}`,
                    score: `ТП ${m.hg}:${m.ag}`,
                    isTechDefeat: true,
                    techNote: m.techNote || "Техническое поражение (матч не состоялся)",
                    comp: m.compLabel,
                    derby: !!m.derby,
                    coaches: [],
                    scorers: [],
                    topPerformers: [],
                    homeKeyPlayers: [],
                    awayKeyPlayers: [],
                  }
                : {
                    fixtureId: m.id,
                    pair: `${m.homeName} — ${m.awayName}`,
                    score: `${m.hg}:${m.ag}${m.penScore ? ` (пен. ${m.penScore})` : ""}`,
                    isTechDefeat: false,
                    comp: m.compLabel,
                    derby: !!m.derby,
                    coaches: [m.coachHome, m.coachAway].filter(Boolean),
                    scorers: m.scorers.slice(0, 4),
                    topPerformers: m.topPerformers.slice(0, 2),
                    homeKeyPlayers: m.homeKeyPlayers.slice(0, 2),
                    awayKeyPlayers: m.awayKeyPlayers.slice(0, 2),
                  }
            ),
            ...(isCupFocus
              ? { cupGroupsOverview: scen.cupGroups.map((g: any) => g.summaryLine) }
              : { rplStandingsOverview: snap.rplStandingsBrief.slice(0, 8), rplBottomOverview: snap.rplStandingsBrief.slice(-4) }),
            upcomingTour: snap.upcomingRoundTitle,
            theme: theme.dedicationTitle,
            settledPrevPredictions: settledPrev.slice(0, 14),
          };
    } else if (actIndex === 1) {
      contextObj = slotMeta.isForecastOnly
        ? {
            upcomingTour: snap.upcomingRoundTitle,
            focusedComp: fComp,
            upcomingMatchesToPreview: upFxForSpec.map((m) => ({
              fixtureId: m.id,
              pair: `${m.homeName} — ${m.awayName}`,
              comp: m.compLabel,
              round: m.round,
              dateTime: `${m.matchDate} ${m.matchTime}`,
              derby: m.derby,
              weather: m.weather,
              homeCoach: m.homeCoach,
              awayCoach: m.awayCoach,
              homeKeyPlayers: m.homeKeyPlayers,
              awayKeyPlayers: m.awayKeyPlayers,
              strength: `${m.homeStr} vs ${m.awayStr}`,
            })),
          }
        : {
            focusedTour: roundTitle,
            focusedComp: fComp,
            tournamentFocusDirective: snap.focusDirective,
            isCompleteTour: snap.focusedRound?.isComplete ?? true,
            playedRoundMatches: snap.doneMatches.map(serializeDoneMatchForPrompt),
          };
    } else if (actIndex === 2) {
      contextObj = slotMeta.isForecastOnly
        ? {
            upcomingTour: snap.upcomingRoundTitle,
            refereeExpertId: refereeExpert.id,
            refereeExpertName: refereeExpert.name,
            upcomingMatchupsForOfficiatingOutlook: upFxForSpec.map((m) => ({
              fixtureId: m.id,
              pair: `${m.homeName} — ${m.awayName}`,
              comp: m.compLabel,
              derby: !!m.derby,
              weather: m.weather || "",
              involvedStars: [...(m.homeKeyPlayers || []).slice(0, 2), ...(m.awayKeyPlayers || []).slice(0, 2)],
            })),
          }
        : {
            focusedTour: roundTitle,
            focusedComp: fComp,
            refereeExpertId: refereeExpert.id,
            refereeExpertName: refereeExpert.name,
            officiatingCases: snap.doneMatches
              .filter((m) => !m.isTechDefeat)
              .map((m) => ({
                fixtureId: m.id,
                pair: `${m.homeName} — ${m.awayName}`,
                score: `${m.hg}:${m.ag}`,
                refereeName: m.refereeName || "главный арбитр встречи",
                varReferee: m.varReferee || "",
                refereeRating: m.refereeRating,
                refereeSummary: m.refereeSummary,
                cards: m.cards,
                varEpisodes: m.varEpisodes,
                turningPoint: m.turningPoint,
                involvedPlayers: [...m.homeKeyPlayers.slice(0, 2), ...m.awayKeyPlayers.slice(0, 2)],
              })),
            technicalDefeatsExcludedNote: snap.doneMatches.some((m) => m.isTechDefeat)
              ? "Матчи с техническим поражением исключены — судейство по ним не оценивается и не разбирается."
              : undefined,
          };
    } else if (actIndex === 3) {
      const playedForIvSpec = snap.doneMatches.filter((m) => !m.isTechDefeat);
      contextObj = slotMeta.isForecastOnly
        ? {
            upcomingTour: snap.upcomingRoundTitle,
            preMatchTeamsCondition: upFxForSpec.slice(0, 5).map((m) => ({
              fixtureId: m.id,
              pair: `${m.homeName} — ${m.awayName}`,
              homeCoach: m.homeCoach,
              awayCoach: m.awayCoach,
              keyPlayers: [...(m.homeKeyPlayers || []).slice(0, 2), ...(m.awayKeyPlayers || []).slice(0, 2)],
            })),
          }
        : {
            focusedTour: roundTitle,
            focusedComp: fComp,
            focusedCompLabel: snap.focusedCompLabel,
            noPlayedInterviewsNotice: !playedForIvSpec.length
              ? "В этом туре все матчи завершились техническими поражениями без игры — интервью не проводились."
              : undefined,
            matchInterviewsDigest: playedForIvSpec.slice(0, 6).map((m) => ({
              fixtureId: m.id,
              pair: `${m.homeName} — ${m.awayName}`,
              finalScore: `${m.hg}:${m.ag}${m.penScore ? ` (пен. ${m.penScore})` : ""}`,
              halftimeScore: m.halftimeScore,
              statsSummary: m.statsSummary || "",
              turningPoint: m.turningPoint || "",
              halftimeAdjustments: m.halftimeAdjustments || "",
              scorers: m.scorers.slice(0, 4),
              substitutions: m.substitutions.slice(0, 4),
              topPerformers: m.topPerformers.slice(0, 3),
              lowPerformers: m.lowPerformers.slice(0, 2),
              preMatch: {
                home: m.preQuoteHome ? `${m.preCoachHome || m.coachHome || m.homeName}: «${m.preQuoteHome}»` : m.preCoachHome || m.coachHome,
                homeQa: m.preQaHome,
                away: m.preQuoteAway ? `${m.preCoachAway || m.coachAway || m.awayName}: «${m.preQuoteAway}»` : m.preCoachAway || m.coachAway,
                awayQa: m.preQaAway,
              },
              halftimePlayers: {
                home: m.halftimeQuoteHome ? `${m.htPlayerHome || m.homeKeyPlayers[0] || m.homeName}${m.halftimeMoodHome ? ` [${m.halftimeMoodHome}]` : ""}: «${m.halftimeQuoteHome}»` : m.htPlayerHome || m.homeKeyPlayers[0],
                away: m.halftimeQuoteAway ? `${m.htPlayerAway || m.awayKeyPlayers[0] || m.awayName}${m.halftimeMoodAway ? ` [${m.halftimeMoodAway}]` : ""}: «${m.halftimeQuoteAway}»` : m.htPlayerAway || m.awayKeyPlayers[0],
              },
              postMatch: {
                home: m.postQuoteHome ? `${m.postCoachHome || m.coachHome || m.homeName}${m.postMoodHome ? ` [${m.postMoodHome}]` : ""}: «${m.postQuoteHome}»` : m.postCoachHome || m.coachHome,
                homeQa: m.postQaHome,
                away: m.postQuoteAway ? `${m.postCoachAway || m.coachAway || m.awayName}${m.postMoodAway ? ` [${m.postMoodAway}]` : ""}: «${m.postQuoteAway}»` : m.postCoachAway || m.coachAway,
                awayQa: m.postQaAway,
                motm: m.motm ? `${m.motm}${m.motmMood ? ` (настрой: ${m.motmMood})` : ""}${m.motmQuote ? `: «${m.motmQuote}»` : ""}` : "",
                motmQa: m.motmQa,
              },
              keyPlayersState: [...m.homeKeyPlayers.slice(0, 2), ...m.awayKeyPlayers.slice(0, 2)],
            })),
          };
    } else if (actIndex === 4) {
      contextObj = {
        focusedTour: roundTitle,
        focusedComp: fComp,
        focusedCompLabel: snap.focusedCompLabel,
        tournamentFocusDirective: snap.focusDirective,
        ...(isCupFocus
          ? {
              cupScoringRule: snap.tournamentScenarios.cupScoringRule,
              cupGroups: snap.tournamentScenarios.cupGroups,
              cupKnockoutUpcoming: snap.tournamentScenarios.cupKnockoutUpcoming,
            }
          : {
              rplTop: snap.rplLeaders,
              rplBottom: snap.rplBottom,
              rplRoundsLeft: snap.tournamentScenarios.rplRoundsLeft,
              rplIsEndOfSeason: snap.tournamentScenarios.rplIsEndOfSeason,
              rplTitleContenders: snap.tournamentScenarios.rplTitleContenders,
              rplRelegationBattle: snap.tournamentScenarios.rplRelegationBattle,
            }),
        topScorers: snap.topScorers,
        transfers: snap.transfers,
        foreignOffers: snap.foreignOffers,
        nationalMainNext: snap.nationalMainNext,
        nationalU21Next: snap.nationalU21Next,
      };
    } else {
      const upFxList = (snap.todayMatches.length ? snap.todayMatches : snap.upcomingMatches).slice(0, 8);
      const upMap = new Map(upFxList.map((m) => [m.id, m]));
      const groupedForecasts: any[] = [];
      const fxForecastMap = new Map<string, any>();
      for (const p of predictions) {
        if (!fxForecastMap.has(p.fixtureId)) {
          const upMeta = upMap.get(p.fixtureId);
          const grp = {
            fixtureId: p.fixtureId,
            match: `${p.homeName} — ${p.awayName}`,
            comp: p.compLabel,
            date: p.matchDate,
            time: p.matchTime,
            coaches: upMeta ? `${upMeta.homeCoach || p.homeName} vs ${upMeta.awayCoach || p.awayName}` : "",
            homeKeyPlayers: upMeta?.homeKeyPlayers || [],
            awayKeyPlayers: upMeta?.awayKeyPlayers || [],
            forecasts: [] as any[],
          };
          fxForecastMap.set(p.fixtureId, grp);
          groupedForecasts.push(grp);
        }
        fxForecastMap.get(p.fixtureId).forecasts.push({
          id: p.id,
          expertId: p.expertId,
          expertName: p.expertName,
          predictedScore: p.predictedScore,
          scenarioTitle: p.scenarioTitle,
          scenarioText: p.scenarioText,
        });
      }
      contextObj = {
        focusedTour: roundTitle,
        focusedComp: fComp,
        tournamentFocusDirective: snap.focusDirective,
        upcomingTour: snap.upcomingRoundTitle,
        keyStakesForNextRound: isCupFocus
          ? { cupGroupsCritical: snap.tournamentScenarios.cupGroups.filter((g: any) => !g.isFinished).slice(0, 4).map((g: any) => g.summaryLine), cupKnockoutUpcoming: snap.tournamentScenarios.cupKnockoutUpcoming }
          : { rplRoundsLeft: snap.tournamentScenarios.rplRoundsLeft, rplTitleContenders: snap.tournamentScenarios.rplTitleContenders.slice(0, 5) },
        todayFixtures: upFxList.map((m) => ({
          fixtureId: m.id,
          pair: `${m.homeName} — ${m.awayName}`,
          comp: m.compLabel,
          round: m.round,
          date: m.matchDate,
          time: m.matchTime,
          derby: m.derby,
          weather: m.weather,
          homeCoach: m.homeCoach,
          awayCoach: m.awayCoach,
          homeKeyPlayers: m.homeKeyPlayers,
          awayKeyPlayers: m.awayKeyPlayers,
        })),
        upcomingFixturesForecasts: groupedForecasts,
      };
    }

    const panelNames = experts.map((e) => e.shortName).join(", ");
    const allParticipantNames = [...experts, refereeExpert].map((e) => e.name).join(", ");
    const minL = actIndex === 3 ? (slotMeta.isForecastOnly ? 6 : 12) : Math.max(24, targetLines - 4);
    const maxL = actIndex === 3 ? (slotMeta.isForecastOnly ? 12 : 24) : Math.max(targetLines + 6, actIndex === 5 ? predictions.length + 14 : targetLines + 4);
    const isSupercupFocus = fComp === "supercup";
    const isNationalFocus = fComp === "national" || fComp === "national_u21";
    const act4TournamentInstruction = isCupFocus
      ? `- СТРОГИЙ ПРИОРИТЕТ: этот раздел посвящён ТОЛЬКО КУБКУ РОССИИ (ПУТЬ РПЛ)! 100% турнирных раскладов — именно по Кубку России · Путь РПЛ (cupGroups A–D, правила 3/2/1/0 очк., шансы на плей-офф + cupKnockoutUpcoming). Не переключайся на разбор таблицы РПЛ!`
      : isSupercupFocus
        ? `- СТРОГИЙ ПРИОРИТЕТ: в центре внимания ТОЛЬКО СУПЕРКУБОК РОССИИ! Разбери, что этот трофей и матч означают для баланса сил и готовности фаворитов (rplTop, rplTitleContenders) к старту сезона.`
        : isNationalFocus
          ? `- СТРОГИЙ ПРИОРИТЕТ: в фокусе ТОЛЬКО ${snap.focusedCompLabel}! Оцени обойму сборной, форму вызванных игроков, ближайшие матчи (nationalMainNext / nationalU21Next) и кандидатов из списка бомбардиров (topScorers).`
          : `- СТРОГИЙ ПРИОРИТЕТ: этот раздел посвящён ТОЛЬКО РПЛ! 100% турнирных раскладов — именно по таблице РПЛ (rplTitleContenders — борьба за чемпионство и топ-3, rplRelegationBattle — зона стыков 13–14 и вылета 15–16, ключевые игроки и тренеры клубов РПЛ). НЕ переключайся на разбор Кубка России!`;

    const tourInstruction = slotMeta.isForecastOnly
      ? (actIndex === 0
          ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик для предматчевой программы «${slotMeta.showBrand}». ОБЯЗАТЕЛЬНАЯ ПОСЛЕДОВАТЕЛЬНОСТЬ ОТКРЫТИЯ:
(1) ПРИВЕТСТВИЕ И СТУДИЯ: ${experts[0]?.name || "Георгий Черданцев"} (speakerId: "${experts[0]?.id || "cherdantsev"}") приветствует зрителей в студии канала «ТВ» на программе «${slotMeta.showBrand}» перед туром «${snap.upcomingRoundTitle}»;
(2) ПРЕДСТАВЛЕНИЕ ВСЕХ УЧАСТНИКОВ: ведущий называет каждого из participantsToIntroduce (${allParticipantNames}) включая судейского эксперта ${refereeExpert.name}, каждый участник за столом (${panelNames}) даёт короткое живое приветствие;
(3) АНОНС ПРЕДСТОЯЩЕГО ТУРА И ТАБЛИЦЫ: краткий обзор пар из upcomingFixturesAgenda и турнирной интриги (${isCupFocus ? "cupGroupsOverview" : "rplStandingsOverview"}) БЕЗ выдуманных счётов;
(4) ПРОШЛЫЕ ПРОГНОЗЫ И ЗАТРАВКА: проверьте settledPrevPredictions и запустите дискуссию, кто из лидеров может оступиться в ближайшем туре.`
          : actIndex === 1
            ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик. Разбери ПОСЛЕДОВАТЕЛЬНО, матч за матчем, каждую предстоящую встречу из upcomingMatchesToPreview («${snap.upcomingRoundTitle}», всегда указывай focusFixtureId). Сравни тренерские подходы (homeCoach vs awayCoach), сильные зоны команд, конкретных лидеров (homeKeyPlayers/awayKeyPlayers), влияние дерби и погоды, вероятные ключевые дуэли на поле.`
            : actIndex === 2
              ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик. Подключается бывший арбитр ФИФА ${refereeExpert.name} (speakerId: "${refereeExpert.id}"). Разберите с ним upcomingMatchupsForOfficiatingOutlook — какие предстоящие пары обещают максимальный градус единоборств, риск жёлтых/красных карточек, стандарты, провокации и работу VAR.`
              : actIndex === 3
                ? `Сгенерируй от ${minL} до ${maxL} содержательных аналитических реплик! Не перечисляй банальности: разбери, о чём говорит предматчевая риторика штабов из preMatchTeamsCondition, какие тактические акценты и страхи они прячут за дипломатичными фразами и на кого ляжет основное давление.`
                : actIndex === 4
                  ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик. Подробный разговор о том, как предстоящий тур повлияет на таблицы и расклады:
${act4TournamentInstruction}
- Затем перейди к гонке бомбардиров (topScorers), трансферам и обойме сборной России.`
                  : `Сгенерируй от ${minL} до ${maxL} уникальных реплик. Развёрнутая кульминация программы «${slotMeta.showBrand}»: ПО КАЖДОМУ МАТЧУ из upcomingFixturesForecasts КАЖДЫЙ ИЗ ${experts.length} ЭКСПЕРТОВ озвучивает свой прогноз (обязательно указывай predictionId конкретного прогноза этого эксперта и focusFixtureId): острые споры о счётах, аргументы по игрокам и финальное прощание со зрителями перед стартовыми свистками.`)
      : (actIndex === 0
          ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик (${snap.focusDirective}). ОБЯЗАТЕЛЬНАЯ ПОСЛЕДОВАТЕЛЬНОСТЬ ОТКРЫТИЯ ПРОГРАММЫ «${slotMeta.showBrand}» (без единого повтора мыслей или фраз!):
(1) ПРИВЕТСТВИЕ И МЕСТО ДЕЙСТВИЯ: ${experts[0]?.name || "Георгий Черданцев"} (speakerId: "${experts[0]?.id || "cherdantsev"}") тепло приветствует зрителей (${slotMeta.isNight ? "прямой ночной эфир" : "живой эфир"}) и рассказывает, где все находятся (футбольная студия канала «ТВ», программа «${slotMeta.showBrand}»);
(2) ПРЕДСТАВЛЕНИЕ ВСЕХ УЧАСТНИКОВ: далее ведущий называет себя и поимённо представляет КАЖДОГО участника из participantsToIntroduce (${allParticipantNames}) — включая судейского эксперта ${refereeExpert.name}, который подключится позже, — а каждый эксперт за столом (${panelNames}) отвечает короткой живой репликой в своём характере (topicTag «Приветствие и студия» / «Представление участников»);
(3) КОРОТКИЙ ОБЗОР ТУРА И ТАБЛИЦЫ ПЕРЕД ДИСКУССИЕЙ (ОБЯЗАТЕЛЬНО ДО АНАЛИЗА И СПОРОВ!): в 2–4 ёмких живых репликах (topicTag «Обзор тура и таблицы») ведущий или Дмитрий Шнякин кратко подводит черту под ${roundTitle}: что ${isSupercupFocus || isNationalFocus ? `матч «${snap.focusedCompLabel}» завершился` : `тур ${snap.focusedCompLabel} завершился`}, коротко и чётко озвучивает результаты сыгранных игр (с фамилиями авторов голов и героев из scorers / topPerformers) и актуальный турнирный контекст (${isCupFocus ? "cupGroupsOverview" : "rplStandingsOverview"}) — главное НЕ повторять эту сводку позже! Если в roundMatchResults у матча стоит isTechDefeat: true — чётко назови его техническим поражением (игры на поле не было) и НЕ приписывай ему голов или игровой борьбы!
(4) ДИСКУССИЯ И ПРОШЛЫЕ ПРОГНОЗЫ: и только ПОСЛЕ этого обзора студия идёт в эмоциональную дискуссию строго по ${snap.focusedCompLabel} с фамилиями игроков и тренеров, разбор прошлых прогнозов (если статус "void" — скажи, что прогноз аннулирован из-за отсутствия игры, не придумывай борьбу) и мостик к первому матчу.`
          : actIndex === 1
            ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик (${snap.focusDirective}). Разбери ПОСЛЕДОВАТЕЛЬНО, матч за матчем, каждую игру из playedRoundMatches («${roundTitle}», всегда указывай focusFixtureId). КРИТИЧЕСКИ ВАЖНО: если у матча указано isTechDefeat: true — скажи честно за 1–2 реплики, что матч на поле НЕ СОСТОЯЛСЯ (техническое поражение, укажи techNote и очки в таблицу), и КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО придумывать тактику, голы, составы, борьбу или говорить, что команда «хорошо играла, но проиграла»! Для реально сыгранных матчей акцентируй внимание на КОНКРЕТНЫХ футболистах и тренерах из scorers, topPerformers, lowPerformers, substitutions, homeKeyPlayers, awayKeyPlayers, coaches, motm!${isCupFocus ? " Подчеркни кубковую специфику (ротация, цена ошибки в группе/плей-офф, очки 3/2/1/0, серии пенальти)." : isSupercupFocus ? " Подчеркни статус матча за трофей (цена единственной ошибки, нерв финала, готовность лидеров)." : isNationalFocus ? " Подчеркни специфику матча сборной (связки игроков из разных клубов, проверка новичков, тренерский штаб сборной)." : ""} ПО КАЖДОМУ СЫГРАННОМУ МАТЧУ ОБЯЗАТЕЛЬНЫ ВСЕ 4 ЭТАПА (глубоко, БЕЗ ПОВТОРОВ фраз и без пересказа счёта по второму кругу!): (1) впечатления и нерв матча; (2) тактический анализ, замены и персоналии; (3) ключевые и переломные эпизоды; (4) выводы и плавная связка к следующему матчу (в конце — мостик к судейству).`
            : actIndex === 2
              ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик. Полноценное включение судейского эксперта Сергея Лапочкина (speakerId: "${refereeExpert.id}"). Участники студии жестко и эмоционально разбирают с ним конкретные карточки, пенальти, VAR и оценки арбитров ТОЛЬКО из officiatingCases (технические поражения уже исключены и НИКОГДА не оцениваются судьями!). Если officiatingCases пуст — Лапочкин коротко поясняет, что несостоявшиеся матчи не судятся и не оцениваются. Без повторов уже сказанных тезисов! Заверши переходом к глубокому разбору интервью тренеров и футболистов.`
              : actIndex === 3
                ? `Сгенерируй от ${minL} до ${maxL} ГЛУБОКИХ АНАЛИТИЧЕСКИХ реплик (НЕ пересказ, а именно разбор слов!). Используй ТОЛЬКО реальные цитаты, QA-ответы и факты из matchInterviewsDigest (матчи с ТП исключены — если matchInterviewsDigest пуст, честно скажи, что интервью после технических поражений не проводились!). КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО просто пересказывать «тренер сказал X, игрок сказал Y»! Для каждого разбираемого матча в студии ОБЯЗАТЕЛЬНО разберите слова по 4 углам:
(1) СЛОВА ПРОТИВ РЕАЛЬНОСТИ НА ПОЛЕ: сопоставь цитаты тренеров до игры (preMatch), игроков в перерыве (halftimePlayers) и после матча (postMatch / motm, включая qa) со статистикой (statsSummary, xG, удары), счётом перерыва (halftimeScore), заменами (substitutions), переломом (turningPoint) и худшими игроками (lowPerformers) — совпало ли сказанное с реальной игрой или статистика прямо опровергает слова?
(2) ПОДТЕКСТ И ПСИХОЛОГИЯ: где в словах скрыты отговорки, перекладывание вины (на судей, график, невезение), нерв, конфликт, самоуверенность или честное признание собственных ошибок?
(3) ТАКТИЧЕСКИЙ СИГНАЛ: что именно выдаёт формулировка тренера о реальных проблемах команды (опорная зона, усталость, слабые фланги, неудачные замены, давление на лидеров)?
(4) ЖИВОЙ СПОР ЭКСПЕРТОВ: столкни разные взгляды — например, Писарев объясняет тренерскую дипломатию, Широков/Бубнов жёстко вскрывают самооправдания, Шнякин ловит противоречие между предматчевым обещанием и словами после свистка, Ловчев оценивает честность перед болельщиками.`
                : actIndex === 4
                  ? `Сгенерируй от ${minL} до ${maxL} уникальных реплик (${snap.focusDirective}). Подробный разговор о таблицах и КОНКРЕТНЫХ РАСКЛАДАХ (используй точные цифры и фамилии лидеров, не выдумывай очки!):
${act4TournamentInstruction}
- Затем органично перейди к гонке бомбардиров (фамилии из topScorers), трансферам/зарубежным предложениям и сборной России (U21). Никаких повторов уже звучавших фраз и мыслей!`
                  : `Сгенерируй от ${minL} до ${maxL} уникальных реплик (${snap.focusDirective}). Развёрнутое обсуждение афиши ${snap.upcomingRoundTitle} (турнирные расклады из keyStakesForNextRound, дерби, погода, тренеры и лидеры клубов из homeKeyPlayers/awayKeyPlayers), затем ПО КАЖДОМУ МАТЧУ из upcomingFixturesForecasts КАЖДЫЙ ИЗ ${experts.length} ЭКСПЕРТОВ озвучивает свой прогноз (обязательно указывай predictionId конкретного прогноза этого эксперта и focusFixtureId): эксперты спорят о счётах друг друга, упоминают конкретных футболистов (кто забьёт, кто закроет фланг, вратарей), защищают свой сценарий и реагируют на коллег! Никаких шаблонных повторов между матчами и без упоминания ставок/денег. Заверши живым финалом программы.`);

    return { aDef, contextObj, tourInstruction, minL, maxL };
  }

  function buildPriorDigestNote(
    priorTailLines: Array<{ speakerName: string; text: string }>,
    priorEpisodeLines: any[]
  ): string {
    const continuityNote = priorTailLines.length
      ? `\nПРЕДЫДУЩИЕ РЕПЛИКИ В СТУДИИ (обязательно подхвати разговор прямо отсюда, без обрыва и казённого вступления):\n${priorTailLines.map((x) => `${x.speakerName}: «${x.text}»`).join("\n")}\n`
      : "";

    const priorTopicsDigest = priorEpisodeLines.length
      ? priorEpisodeLines
          .filter((_, idx) => idx % Math.max(1, Math.floor(priorEpisodeLines.length / 18)) === 0)
          .slice(-18)
          .map((l) => clampText(String(l.text || ""), 85))
      : [];
    const antiRepeatNote = priorTopicsDigest.length
      ? `\nУЖЕ СКАЗАНО В ПРЕДЫДУЩИХ РАЗДЕЛАХ (НЕ ПОВТОРЯЙ ЭТИ ФРАЗЫ, ТЕЗИСЫ И СВОДКИ):\n- ${priorTopicsDigest.join("\n- ")}\n`
      : "";

    return `${continuityNote}${antiRepeatNote}`;
  }

  function extractActArrayFromParsed(parsed: any, actIndex: number, ...keys: string[]): any[] {
    if (!parsed || typeof parsed !== "object") return [];
    for (const k of keys) {
      if (Array.isArray(parsed[k])) return parsed[k];
    }
    if (parsed.acts && typeof parsed.acts === "object") {
      if (Array.isArray(parsed.acts[String(actIndex)])) return parsed.acts[String(actIndex)];
      for (const k of keys) {
        if (Array.isArray(parsed.acts[k])) return parsed.acts[k];
      }
    }
    return [];
  }

  /**
   * ЗАХОД 1 (3 блока):
   * Блок 1 — Афиша без спойлеров + полная матрица прогнозов экспертов (blueprint)
   * Блок 2 — Раздел 1/6: Приветствие, представление участников, обзор тура, таблицы и итоги прошлых прогнозов (act0)
   * Блок 3 — Раздел 2/6: Последовательный подробный разбор всех матчей тура (act1)
   */
  async function generateBatch1BlueprintAct0AndAct1WithAi(
    episodeId: string,
    episodeNumber: number,
    dateStr: string,
    _host: MatchTvExpertProfile,
    experts: MatchTvExpertProfile[],
    refereeExpert: MatchTvExpertProfile,
    snap: ReturnType<typeof collectStudioSnapshot>,
    baseThemeSpec: { theme: MatchTvThemeSpec; posterHeadline: string; posterPreviewText: string; posterAgenda: string[] },
    settledPrev: MatchTvEpisode["settledPrevSummary"],
    slotMeta: EpisodeSlotMeta
  ): Promise<{
    themeSpec: { theme: MatchTvThemeSpec; posterHeadline: string; posterPreviewText: string; posterAgenda: string[] };
    predictions: MatchTvExpertPrediction[];
    act0Lines: any[];
    act1Lines: any[];
  }> {
    const allCast = [...experts, refereeExpert];
    const castProfiles = allCast
      .map((p) => `- ${p.id} (${p.name}): ${p.specialty}. Манера речи и характер: ${p.speechStyle}`)
      .join("\n");
    const bpInfo = buildBlueprintContextAndInstructions(episodeNumber, dateStr, experts, snap, slotMeta);
    const actDefs = getActDefsForSlot(slotMeta.slotType);
    const quotas = computeActTargetQuotas(snap.doneMatches.length, slotMeta.isForecastOnly);
    const doneCount = snap.doneMatches.length;
    const upCount = (snap.todayMatches.length ? snap.todayMatches : snap.upcomingMatches).length;
    const act0Target = Math.min(38, quotas[0] || 32);
    const act1Target = slotMeta.isForecastOnly
      ? Math.min(108, Math.max(52, upCount * 14 || quotas[1]))
      : doneCount <= 0
        ? quotas[1]
        : Math.min(108, Math.max(52, doneCount * (doneCount <= 2 ? 22 : doneCount <= 4 ? 16 : 13)));

    const spec0 = buildActPromptSpec(
      0,
      experts,
      refereeExpert,
      snap,
      [],
      settledPrev,
      baseThemeSpec.theme,
      act0Target,
      slotMeta
    );
    const spec1 = buildActPromptSpec(
      1,
      experts,
      refereeExpert,
      snap,
      [],
      settledPrev,
      baseThemeSpec.theme,
      act1Target,
      slotMeta
    );

    const sys = `${buildStudioSysPrompt(experts, refereeExpert, slotMeta)}

РЕЖИМ ПАКЕТНОЙ ГЕНЕРАЦИИ №1 ИЗ 2 (3 БЛОКА В ОДНОМ JSON-ОТВЕТЕ):
Ты формируешь сразу первую половину выпуска №${episodeNumber}:
1) "blueprint" — афиша программы (СТРОГО без спойлеров счёта!) и полная матрица прогнозов экспертов.
2) "act0" — Раздел 1/${actDefs.length}: «${spec0.aDef.title}».
3) "act1" — Раздел 2/${actDefs.length}: «${spec1.aDef.title}».
НИКАКИХ повторов между act0 и act1!`;

    const prompt = `Сгенерируй ЗАХОД 1 (3 блока) выпуска №${episodeNumber} (${dateStr}, «${slotMeta.showBrand}»):

=== БЛОК 1: blueprint (афиша + прогнозы) ===
${bpInfo.blueprintRules}
Данные для blueprint:
${JSON.stringify(bpInfo.blueprintData)}

Участники студии для реплик act0 и act1 (используй ТОЛЬКО их speakerId, КРОМЕ ${refereeExpert.id} — в act0 ведущий лишь представляет его как гостя, а подключается он только в следующем заходе в судейском разделе act2!):
${castProfiles}

=== БЛОК 2: act0 (Раздел 1/${actDefs.length}: «${spec0.aDef.title}») ===
ЦЕЛЕВОЙ ОБЪЁМ act0: от ${spec0.minL} до ${spec0.maxL} абсолютно УНИКАЛЬНЫХ реплик.
Задача для act0:
- ${spec0.tourInstruction}
- В конце act0 сделай живой мостик к ${slotMeta.isForecastOnly ? "разбору предстоящих пар в act1" : "подробному разбору первого матча тура в act1"}.
Данные для act0:
${JSON.stringify(spec0.contextObj)}

=== БЛОК 3: act1 (Раздел 2/${actDefs.length}: «${spec1.aDef.title}») ===
ЦЕЛЕВОЙ ОБЪЁМ act1: от ${spec1.minL} до ${spec1.maxL} абсолютно УНИКАЛЬНЫХ реплик.
ВАЖНО для act1: плавно продолжай эфир сразу после act0 (без повторного приветствия и без пересказа общих цифр из act0!), общаются только студийные эксперты (${experts.map((e) => e.id).join(", ")}), БЕЗ ${refereeExpert.id}.
${slotMeta.isForecastOnly
  ? `Разбери ПОСЛЕДОВАТЕЛЬНО КАЖДУЮ предстоящую игру из upcomingMatchesToPreview (все ${upCount} встреч, обязательно указывай focusFixtureId и topicTag с парой команд). Сравни тренеров, лидеров и тактические сценарии. В конце act1 — плавный переход к ожиданию жёсткой борьбы и подключению ${refereeExpert.name}.`
  : `Разбери ПОСЛЕДОВАТЕЛЬНО КАЖДЫЙ матч из playedRoundMatches (все ${doneCount} встреч, обязательно указывай focusFixtureId и topicTag с парой команд). Если у матча isTechDefeat: true — отметь за 1–2 реплики факт технического поражения и очки в таблицу, НЕ придумывай игру на поле, тактику, интервью или "команда хорошо играла"! Для сыгранных матчей выдерживай 4 шага: (1) живые впечатления, (2) тактика/статистика/замены/персоналии с реальными фамилиями, (3) переломный момент (turningPoint) и ключевые эпизоды, (4) вывод и плавный мостик. В конце act1 — естественный переход к спорным судейским решениям и подключению ${refereeExpert.name}.`}
Данные для act1:
${JSON.stringify(spec1.contextObj)}

Верни строго ОДИН валидный JSON-объект вида:
{
  "blueprint": {
    "tagline": "короткая строка рубрики афиши заглавными, без счёта",
    "dedicationTitle": "выразительный заголовок темы выпуска о ${bpInfo.roundTitle}, без счёта",
    "dedicationSubtitle": "1 предложение — о чём спорят в студии по итогам тура, без спойлеров",
    "posterHeadline": "яркий заголовок афиши программы про ${bpInfo.roundTitle}, без счёта",
    "posterPreviewText": "2 живых предложения анонса выпуска для читателей, без счётов и спойлеров",
    "posterAgenda": ["01. ...", "02. ...", "03. ...", "04. ...", "05. ..."],
    "predictions": [
      {
        "expertId": "id каждого эксперта",
        "fixtureId": "id каждого матча из upcomingMatchesForPredictions",
        "predHomeGoals": 2,
        "predAwayGoals": 1,
        "scenarioTitle": "короткое уникальное название сценария (3-6 слов)",
        "scenarioText": "1-2 предложения тактического обоснования счёта в стиле этого эксперта"
      }
    ]
  },
  "act0": [
    { "speakerId": "...", "text": "...", "topicTag": "...", "focusFixtureId": "..." }
  ],
  "act1": [
    { "speakerId": "...", "text": "...", "topicTag": "...", "focusFixtureId": "..." }
  ]
}`;

    const parsed = await callMatchTvAi(sys, prompt, {
      json: true,
      task: "matchtv_show_batch_1_blueprint_act0_act1",
      max: 32000,
      timeoutMs: 165000,
    });

    const parsedBlueprint = parsed?.blueprint && typeof parsed.blueprint === "object" ? parsed.blueprint : parsed;
    const { themeSpec, predictions } = buildBlueprintFromParsed(
      parsedBlueprint,
      episodeId,
      dateStr,
      experts,
      snap,
      baseThemeSpec
    );

    const nonRefCast = allCast.filter((e) => e.poolKind !== "referee");
    const rawAct0 = extractActArrayFromParsed(parsed, 0, "act0", "act_0", "lines");
    const act0Lines = dedupeDialogueLines(
      mapAiLines(rawAct0, nonRefCast, experts, spec0.aDef.title)
    );

    const rawAct1 = extractActArrayFromParsed(parsed, 1, "act1", "act_1");
    const act1Lines = dedupeDialogueLines(
      mapAiLines(rawAct1, nonRefCast, experts, spec1.aDef.title),
      act0Lines
    );

    return { themeSpec, predictions, act0Lines, act1Lines };
  }

  /**
   * ЗАХОД 2 (4 блока):
   * Блок 4 — Раздел 3/6: Судейство и спорные эпизоды с Сергеем Лапочкиным (act2)
   * Блок 5 — Раздел 4/6: Глубокий разбор интервью (act3)
   * Блок 6 — Раздел 5/6: Таблицы, расклады команд, бомбардиры, трансферы и сборная (act4)
   * Блок 7 — Раздел 6/6: Превью следующего тура и прогнозы экспертов (act5)
   */
  async function generateBatch2Acts2345WithAi(
    experts: MatchTvExpertProfile[],
    refereeExpert: MatchTvExpertProfile,
    snap: ReturnType<typeof collectStudioSnapshot>,
    predictions: MatchTvExpertPrediction[],
    settledPrev: MatchTvEpisode["settledPrevSummary"],
    theme: MatchTvThemeSpec,
    slotMeta: EpisodeSlotMeta,
    priorTailLines: Array<{ speakerName: string; text: string }>,
    priorEpisodeLines: any[]
  ): Promise<{ act2Lines: any[]; act3Lines: any[]; act4Lines: any[]; act5Lines: any[] }> {
    const allCast = [...experts, refereeExpert];
    const castProfiles = allCast
      .map((p) => `- ${p.id} (${p.name}): ${p.specialty}. Манера речи и характер: ${p.speechStyle}`)
      .join("\n");

    const actDefs = getActDefsForSlot(slotMeta.slotType);
    const quotas = computeActTargetQuotas(snap.doneMatches.length, slotMeta.isForecastOnly);
    const act2Target = Math.min(44, Math.max(30, quotas[2] || 40));
    const act3Target = Math.min(22, Math.max(10, quotas[3] || 18));
    const act4Target = Math.min(48, Math.max(32, quotas[4] || 42));
    const act5Target = Math.min(58, Math.max(34, predictions.length + 8, quotas[5] || 42));

    const spec2 = buildActPromptSpec(2, experts, refereeExpert, snap, predictions, settledPrev, theme, act2Target, slotMeta);
    const spec3 = buildActPromptSpec(3, experts, refereeExpert, snap, predictions, settledPrev, theme, act3Target, slotMeta);
    const spec4 = buildActPromptSpec(4, experts, refereeExpert, snap, predictions, settledPrev, theme, act4Target, slotMeta);
    const spec5 = buildActPromptSpec(5, experts, refereeExpert, snap, predictions, settledPrev, theme, act5Target, slotMeta);
    const continuityBlock = buildPriorDigestNote(priorTailLines, priorEpisodeLines);

    const sys = `${buildStudioSysPrompt(experts, refereeExpert, slotMeta)}

РЕЖИМ ПАКЕТНОЙ ГЕНЕРАЦИИ №2 ИЗ 2 (4 БЛОКА В ОДНОМ JSON-ОТВЕТЕ):
Ты завершаешь выпуск четырьмя последовательными разделами сразу после Раздела 2 (act1) без единого повтора уже сказанного:
1) "act2" — Раздел 3/${actDefs.length}: «${spec2.aDef.title}» (подключается ${refereeExpert.name}).
2) "act3" — Раздел 4/${actDefs.length}: «${spec3.aDef.title}» (полноценный аналитический разбор цитат против реальной игры и психологии, БЕЗ поверхностного пересказа!).
3) "act4" — Раздел 5/${actDefs.length}: «${spec4.aDef.title}».
4) "act5" — Раздел 6/${actDefs.length}: «${spec5.aDef.title}» (превью следующего тура + озвучка и обсуждение всех прогнозов с точным predictionId и focusFixtureId).`;

    const prompt = `Сгенерируй ЗАХОД 2 (4 блока) — вторую половину и финал выпуска в студии «${slotMeta.showBrand}»:

Участники студии (используй ТОЛЬКО их speakerId):
${castProfiles}
${continuityBlock}
=== БЛОК 4: act2 (Раздел 3/${actDefs.length}: «${spec2.aDef.title}») ===
ЦЕЛЕВОЙ ОБЪЁМ act2: от ${spec2.minL} до ${spec2.maxL} уникальных реплик.
Органично продолжи разговор прямо с финальной реплики act1: подключается судейский эксперт ${refereeExpert.name} (speakerId: "${refereeExpert.id}").
Задача для act2:
- ${spec2.tourInstruction}
Данные для act2:
${JSON.stringify(spec2.contextObj)}

=== БЛОК 5: act3 (Раздел 4/${actDefs.length}: «${spec3.aDef.title}») ===
ЦЕЛЕВОЙ ОБЪЁМ act3: от ${spec3.minL} до ${spec3.maxL} содержательных аналитических реплик (НЕ ограничивайся сухим пересказом!).
Задача для act3:
- ${spec3.tourInstruction}
Данные для act3:
${JSON.stringify(spec3.contextObj)}

=== БЛОК 6: act4 (Раздел 5/${actDefs.length}: «${spec4.aDef.title}») ===
ЦЕЛЕВОЙ ОБЪЁМ act4: от ${spec4.minL} до ${spec4.maxL} уникальных реплик.
Органично подхвати тему после разбора интервью и перейди к турнирным раскладам, таблице, снайперам, трансферам и сборной.
Задача для act4:
- ${spec4.tourInstruction}
Данные для act4:
${JSON.stringify(spec4.contextObj)}

=== БЛОК 7: act5 (Раздел 6/${actDefs.length}: «${spec5.aDef.title}») ===
ЦЕЛЕВОЙ ОБЪЁМ act5: от ${spec5.minL} до ${spec5.maxL} уникальных реплик.
Плавно перейди от таблиц к афише грядущего тура и спору вокруг прогнозов.
Задача для act5:
- ${spec5.tourInstruction}
Данные для act5:
${JSON.stringify(spec5.contextObj)}

Верни строго ОДИН валидный JSON-объект:
{
  "act2": [ { "speakerId": "...", "text": "...", "topicTag": "...", "focusFixtureId": "..." } ],
  "act3": [ { "speakerId": "...", "text": "...", "topicTag": "...", "focusFixtureId": "..." } ],
  "act4": [ { "speakerId": "...", "text": "...", "topicTag": "..." } ],
  "act5": [ { "speakerId": "...", "text": "...", "topicTag": "...", "focusFixtureId": "...", "predictionId": "..." } ]
}`;

    const parsed = await callMatchTvAi(sys, prompt, {
      json: true,
      task: "matchtv_show_batch_2_acts_2_3_4_5",
      max: 32000,
      timeoutMs: 165000,
    });

    const rawAct2 = extractActArrayFromParsed(parsed, 2, "act2", "act_2");
    const rawAct3 = extractActArrayFromParsed(parsed, 3, "act3", "act_3");
    const rawAct4 = extractActArrayFromParsed(parsed, 4, "act4", "act_4");
    const rawAct5 = extractActArrayFromParsed(parsed, 5, "act5", "act_5");

    const act2Lines = dedupeDialogueLines(
      mapAiLines(rawAct2, allCast, experts, spec2.aDef.title),
      priorEpisodeLines
    );

    const act3Lines = dedupeDialogueLines(
      mapAiLines(rawAct3, allCast, experts, spec3.aDef.title),
      [...priorEpisodeLines, ...act2Lines]
    );

    const act4Lines = dedupeDialogueLines(
      mapAiLines(rawAct4, allCast, experts, spec4.aDef.title),
      [...priorEpisodeLines, ...act2Lines, ...act3Lines]
    );

    const act5Lines = dedupeDialogueLines(
      mapAiLines(rawAct5, allCast, experts, spec5.aDef.title),
      [...priorEpisodeLines, ...act2Lines, ...act3Lines, ...act4Lines]
    );

    return { act2Lines, act3Lines, act4Lines, act5Lines };
  }

  /**
   * Рисует живописную и красочную АФИШУ ПРОГРАММЫ «ТВ» (строго БЕЗ спойлеров!):
   * с атмосферным артом стадиона/студии, реальными эмблемами клубов, цветами команд и световыми лучами.
   */
  async function renderShowPosterPng(episode: MatchTvEpisode): Promise<Buffer | undefined> {
    if (!ctx.renderSvgToPngBuffer) return undefined;
    const th = episode.theme;
    const isForecastOnly = episode.slotType === "night_forecast";
    const roundTitle = isForecastOnly
      ? (episode.upcomingRoundTitle || "Ближайший тур")
      : (episode.focusedRound?.displayTitle || "Минувший тур");
    const rawForecastPairs = isForecastOnly
      ? (episode.todayMatchesPreview || []).map((m) => {
          const pts = String(m.pair || "").split(/\s+[—–-]\s+/);
          return {
            fixtureId: m.id,
            homeId: "",
            awayId: "",
            homeName: pts[0] || m.pair || "Хозяева",
            awayName: pts[1] || "Гости",
            compLabel: m.compLabel,
            round: m.round,
            derby: false,
          };
        })
      : [];
    const sourcePairs = isForecastOnly && rawForecastPairs.length
      ? rawForecastPairs
      : (episode.focusedRound?.matchPairs || []);
    const matchPairs = sourcePairs.slice(0, 4);
    const extraPairsCount = Math.max(0, sourcePairs.length - matchPairs.length);
    const agenda = (episode.posterAgenda && episode.posterAgenda.length
      ? episode.posterAgenda
      : episode.acts.slice(0, 5).map((a, i) => `0${i + 1}. ${a.title}`)
    ).slice(0, 5);

    const bgArtworkUri = loadPosterArtworkDataUri(th.id, episode.slotType);
    const brandDefault =
      episode.slotType === "night_forecast"
        ? "НОЧНОЙ ПРОГНОЗ"
        : episode.slotType === "daytime"
          ? "ДНЕВНОЙ РАЗБОР"
          : "НОЧНОЙ РАЗБОР";
    const brandUpper = (episode.showBrand || brandDefault).toUpperCase();

    const pairVisuals = await Promise.all(
      matchPairs.map(async (m) => {
        const homeLogo = ctx.resolveTeamLogoUri ? await ctx.resolveTeamLogoUri(m.homeId || m.homeName).catch(() => undefined) : undefined;
        const awayLogo = ctx.resolveTeamLogoUri ? await ctx.resolveTeamLogoUri(m.awayId || m.awayName).catch(() => undefined) : undefined;
        const hCol = ctx.getTeamColors ? ctx.getTeamColors(m.homeName) : { primary: th.accentPrimary, secondary: "#ffffff" };
        const aCol = ctx.getTeamColors ? ctx.getTeamColors(m.awayName) : { primary: th.accentSecondary, secondary: "#ffffff" };
        return { homeLogo, awayLogo, hCol, aCol };
      })
    );

    const castChips = episode.cast.slice(0, 6).map((c, idx) => {
      const x = 60 + idx * 182;
      const roleShort = c.badge;
      return `
        <g>
          <rect x="${x}" y="256" width="172" height="52" rx="10" fill="rgba(8,13,26,0.84)" stroke="rgba(255,255,255,0.18)" stroke-width="1"/>
          <rect x="${x + 12}" y="256" width="148" height="3" rx="1.5" fill="${c.accent}"/>
          <circle cx="${x + 25}" cy="283" r="15" fill="${c.accent}" fill-opacity="0.22"/>
          <circle cx="${x + 25}" cy="283" r="12.5" fill="${c.accent}"/>
          <text x="${x + 25}" y="287" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800" font-family="Liberation Sans">${ctx.esc(c.initials)}</text>
          <text x="${x + 45}" y="279" fill="#ffffff" font-size="13.5" font-weight="700" font-family="Liberation Sans">${ctx.esc(clampText(c.shortName, 14))}</text>
          <text x="${x + 45}" y="295" fill="#cbd5e1" font-size="10.5" font-weight="500" font-family="Liberation Sans">${ctx.esc(clampText(roleShort, 16))}</text>
        </g>
      `;
    }).join("");

    // Левая колонка афиши: КРАСОЧНЫЕ КАРТОЧКИ МАТЧЕЙ ТУРА С ЭМБЛЕМАМИ (БЕЗ СЧЁТА И СПОЙЛЕРОВ!)
    const matchAnnouncementCards = matchPairs.map((m, i) => {
      const y = 368 + i * 48;
      const vis = pairVisuals[i];
      const hName = clampText(m.homeName, 14);
      const aName = clampText(m.awayName, 14);
      const derbyGlow = m.derby ? `stroke="${th.accentSecondary}" stroke-width="1.6"` : `stroke="rgba(255,255,255,0.16)" stroke-width="1"`;
      return `
        <g>
          <rect x="60" y="${y}" width="530" height="42" rx="10" fill="rgba(8,14,28,0.86)" ${derbyGlow}/>
          <rect x="60" y="${y + 6}" width="4" height="30" rx="2" fill="${vis.hCol.primary}"/>
          <rect x="586" y="${y + 6}" width="4" height="30" rx="2" fill="${vis.aCol.primary}"/>
          ${vis.homeLogo
            ? `<image href="${vis.homeLogo}" x="72" y="${y + 7}" width="28" height="28"/>`
            : `<circle cx="86" cy="${y + 21}" r="12" fill="${vis.hCol.primary}"/><text x="86" y="${y + 25}" text-anchor="middle" fill="#fff" font-size="10" font-weight="800" font-family="Liberation Sans">${ctx.esc(hName.slice(0, 2).toUpperCase())}</text>`
          }
          <text x="108" y="${y + 26}" fill="#ffffff" font-size="14" font-weight="700" font-family="Liberation Sans">${ctx.esc(hName)}</text>
          <rect x="299" y="${y + 10}" width="52" height="22" rx="6" fill="${m.derby ? th.accentPrimary : "rgba(255,255,255,0.10)"}"/>
          <text x="325" y="${y + 25}" text-anchor="middle" fill="${m.derby ? "#ffffff" : th.accentSecondary}" font-size="10.5" font-weight="800" font-family="JetBrains Mono">${m.derby ? "ДЕРБИ" : "VS"}</text>
          <text x="542" y="${y + 26}" text-anchor="end" fill="#ffffff" font-size="14" font-weight="700" font-family="Liberation Sans">${ctx.esc(aName)}</text>
          ${vis.awayLogo
            ? `<image href="${vis.awayLogo}" x="550" y="${y + 7}" width="28" height="28"/>`
            : `<circle cx="564" cy="${y + 21}" r="12" fill="${vis.aCol.primary}"/><text x="564" y="${y + 25}" text-anchor="middle" fill="#fff" font-size="10" font-weight="800" font-family="Liberation Sans">${ctx.esc(aName.slice(0, 2).toUpperCase())}</text>`
          }
        </g>
      `;
    }).join("");

    const extraPairsNote = extraPairsCount > 0
      ? `<text x="60" y="572" fill="#e2e8f0" font-size="12.5" font-weight="700" font-family="Liberation Sans">+ ещё ${extraPairsCount} матч(а) этого тура прозвучат в полном эфире студии</text>`
      : "";

    // Правая колонка афиши: ПРОГРАММА ВЫПУСКА (с нумерацией и цветовой полосой)
    const agendaRows = agenda.map((item, i) => {
      const y = 374 + i * 38;
      const cleanItem = clampText(stripPosterSpoilers(item).replace(/^0?\d+\.\s*/, ""), 46);
      const numLabel = `0${i + 1}`;
      return `
        <g>
          <rect x="626" y="${y}" width="500" height="32" rx="7" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.10)"/>
          <text x="640" y="${y + 21}" fill="${i % 2 === 0 ? th.accentSecondary : th.accentPrimary}" font-size="13" font-weight="800" font-family="JetBrains Mono">${numLabel}</text>
          <text x="668" y="${y + 21}" fill="#f1f5f9" font-size="13.5" font-weight="600" font-family="Liberation Sans">${ctx.esc(cleanItem)}</text>
        </g>
      `;
    }).join("");

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${th.bgStart}"/>
      <stop offset="52%" stop-color="${th.bgMid}"/>
      <stop offset="100%" stop-color="${th.bgEnd}"/>
    </linearGradient>
    <linearGradient id="scrimV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#060913" stop-opacity="0.58"/>
      <stop offset="42%" stop-color="#070d1c" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#050811" stop-opacity="0.78"/>
    </linearGradient>
    <linearGradient id="scrimH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${th.bgStart}" stop-opacity="0.62"/>
      <stop offset="52%" stop-color="${th.bgMid}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${th.bgEnd}" stop-opacity="0.46"/>
    </linearGradient>
    <linearGradient id="accentBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${th.accentPrimary}"/>
      <stop offset="55%" stop-color="${th.accentSecondary}"/>
      <stop offset="100%" stop-color="${th.accentPrimary}"/>
    </linearGradient>
    <linearGradient id="streakGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${th.accentPrimary}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${th.accentSecondary}" stop-opacity="0.02"/>
    </linearGradient>
  </defs>

  <!-- Базовый глубокий градиент -->
  <rect width="1200" height="675" fill="url(#bg)"/>

  <!-- Живописный арт стадиона / ночной студии -->
  ${bgArtworkUri ? `<image href="${bgArtworkUri}" x="0" y="0" width="1200" height="675" preserveAspectRatio="xMidYMid slice"/>` : ""}

  <!-- Атмосферная broadcast-вуаль для идеального контраста текста -->
  <rect width="1200" height="675" fill="url(#scrimV)"/>
  <rect width="1200" height="675" fill="url(#scrimH)"/>

  <!-- Динамичные диагональные лучи телеэфира и контур поля -->
  <polygon points="790,0 1200,0 1200,320 640,0" fill="url(#streakGlow)"/>
  <polygon points="940,0 1010,0 740,675 670,675" fill="${th.accentSecondary}" opacity="0.06"/>
  <circle cx="1010" cy="240" r="170" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2"/>
  <circle cx="1010" cy="240" r="8" fill="${th.accentSecondary}" opacity="0.28"/>

  <!-- Верхняя яркая световая линия -->
  <rect x="0" y="0" width="1200" height="7" fill="url(#accentBar)"/>

  <!-- Бродкаст-плашка канала + номер выпуска -->
  <rect x="60" y="30" width="240" height="36" rx="7" fill="url(#accentBar)"/>
  <text x="180" y="53" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800" font-family="Liberation Sans">ТВ · АФИША ПРОГРАММЫ</text>

  <rect x="312" y="30" width="210" height="36" rx="7" fill="rgba(8,14,28,0.82)" stroke="${th.accentSecondary}" stroke-width="1.6"/>
  <text x="417" y="53" text-anchor="middle" fill="#fde047" font-size="14" font-weight="800" font-family="Liberation Sans">${isForecastOnly ? "ПРЕДМАТЧЕВЫЙ ПРОГНОЗ" : "СТУДИЙНЫЙ ЭФИР"}</text>

  <text x="1140" y="53" text-anchor="end" fill="#f8fafc" font-size="15.5" font-weight="700" font-family="Liberation Sans">ВЫПУСК №${episode.episodeNumber} · ${ctx.esc(episode.dateLabelRu)}</text>

  <!-- Заголовок шоу с объёмной тенью -->
  <text x="60" y="98" fill="${th.accentSecondary}" font-size="13.5" font-weight="800" font-family="Liberation Sans">${ctx.esc(clampText(stripPosterSpoilers(th.tagline), 74))}</text>
  <text x="62" y="150" fill="#000000" fill-opacity="0.55" font-size="46" font-weight="800" font-family="Liberation Sans">${ctx.esc(brandUpper)}</text>
  <text x="60" y="147" fill="#ffffff" font-size="46" font-weight="800" font-family="Liberation Sans">${ctx.esc(brandUpper)}</text>

  <rect x="60" y="164" width="1080" height="2" fill="url(#accentBar)" opacity="0.65"/>
  <text x="60" y="194" fill="#fde047" font-size="21" font-weight="800" font-family="Liberation Sans">${ctx.esc(clampText(stripPosterSpoilers(th.dedicationTitle), 68))}</text>
  <text x="60" y="220" fill="#e2e8f0" font-size="15" font-weight="500" font-family="Liberation Sans">${ctx.esc(clampText(stripPosterSpoilers(th.dedicationSubtitle), 92))}</text>
  <text x="60" y="244" fill="${th.accentPrimary}" font-size="12.5" font-weight="800" font-family="Liberation Sans">СОСТАВ СТУДИИ · ${ctx.esc(roundTitle.toUpperCase())}</text>

  ${castChips}

  <!-- Левая секция: пары тура -->
  <text x="60" y="349" fill="#fde047" font-size="13.5" font-weight="800" font-family="Liberation Sans">${isForecastOnly ? "МАТЧИ В ПРОГНОЗЕ" : "МАТЧИ ТУРА В РАЗБОРЕ"} (${isForecastOnly ? sourcePairs.length : (episode.focusedRound?.playedCount || matchPairs.length)})</text>
  ${matchAnnouncementCards || `<rect x="60" y="368" width="530" height="44" rx="10" fill="rgba(8,14,28,0.84)" stroke="rgba(255,255,255,0.16)"/><text x="80" y="395" fill="#e2e8f0" font-size="14" font-weight="600" font-family="Liberation Sans">${isForecastOnly ? "Предматчевый анализ пар и прогнозы экспертов на ближайший тур" : "Большой разбор всех игр, ярких эпизодов и раскладов тура"}</text>`}
  ${extraPairsNote}

  <!-- Правая секция: стеклянная карточка программы -->
  <rect x="610" y="330" width="532" height="244" rx="12" fill="rgba(6,10,22,0.80)" stroke="${th.accentPrimary}" stroke-opacity="0.45" stroke-width="1.3"/>
  <text x="626" y="355" fill="#ffffff" font-size="13.5" font-weight="800" font-family="Liberation Sans">В ПРОГРАММЕ ВЫПУСКА · ${episode.acts.length || 5} РАЗДЕЛОВ</text>
  ${agendaRows}

  <!-- Нижний эфирный баннер -->
  <rect x="60" y="590" width="1080" height="54" rx="11" fill="rgba(6,10,22,0.92)" stroke="url(#accentBar)" stroke-width="1.5"/>
  <rect x="60" y="590" width="8" height="54" rx="4" fill="${th.accentPrimary}"/>
  <text x="86" y="623" fill="#ffffff" font-size="16" font-weight="700" font-family="Liberation Sans">${isForecastOnly ? "БОЛЬШОЙ ПРЕДМАТЧЕВЫЙ РАЗБОР · ПРОГНОЗЫ ЭКСПЕРТОВ И РАСКЛАДЫ ТУРА" : "ПОЛНЫЙ РАЗБОР ТУРА · КЛЮЧЕВЫЕ МОМЕНТЫ И ПРОГНОЗЫ ЭКСПЕРТОВ БЕЗ СПОЙЛЕРОВ"}</text>
</svg>`;

    return await ctx.renderSvgToPngBuffer(svg, 1800);
  }

  function resolveEpisodeBrandName(episode: MatchTvEpisode): string {
    if (episode.showBrand) return episode.showBrand;
    if (episode.slotType === "night_forecast") return "Ночной прогноз";
    if (episode.slotType === "daytime") return "Дневной разбор";
    return "Ночной разбор";
  }

  function buildPosterPreviewTelegramHtml(episode: MatchTvEpisode): string {
    const isForecastOnly = episode.slotType === "night_forecast";
    const roundTitle = isForecastOnly
      ? (episode.upcomingRoundTitle || "Ближайший тур")
      : (episode.focusedRound?.displayTitle || "сыгранного тура");
    const brandName = resolveEpisodeBrandName(episode);
    const lines: string[] = [
      `🎬 <b>АФИША ПРОГРАММЫ «ТВ» (Выпуск №${episode.episodeNumber})</b>`,
      `📺 <b>«${ctx.esc(brandName)}»: ${ctx.esc(stripPosterSpoilers(episode.theme.dedicationTitle))}</b>`,
      `<i>${ctx.esc(stripPosterSpoilers(episode.theme.dedicationSubtitle))}</i>`,
      "",
      isForecastOnly
        ? `📅 <b>Тур в прогнозе:</b> ${ctx.esc(roundTitle)}`
        : `🏆 <b>Тур в разборе:</b> ${ctx.esc(roundTitle)} (${episode.focusedRound?.playedCount || 0} матчей)`,
      `🎙 <b>В студии:</b> ${ctx.esc(episode.cast.map((c) => c.name).join(", "))}`,
      "",
      `📌 <b>В программе выпуска (без спойлеров):</b>`,
    ];
    for (const ag of (episode.posterAgenda || []).slice(0, 5)) {
      lines.push(`• ${ctx.esc(stripPosterSpoilers(ag))}`);
    }
    if (!isForecastOnly && episode.focusedRound?.matchPairs?.length) {
      lines.push("", `⚽ <b>Пары тура в разборе:</b>`);
      for (const mp of episode.focusedRound.matchPairs.slice(0, 6)) {
        lines.push(`• ${ctx.esc(mp.homeName)} — ${ctx.esc(mp.awayName)}`);
      }
    }
    if (episode.todayMatchesPreview.length) {
      lines.push("", `📅 <b>${isForecastOnly ? "Матчи в прогнозе" : "Анонс ближайших игр"} (${ctx.esc(episode.upcomingRoundTitle || "следующий тур")}):</b>`);
      for (const m of episode.todayMatchesPreview.slice(0, 6)) {
        lines.push(`• ${ctx.esc(m.pair)} (${ctx.esc(m.compLabel)} · ${ctx.esc(m.time)})`);
      }
    }
    const siteUrl = String(ctx.getDb()?.settings?.siteUrl || "").trim().replace(/\/+$/, "");
    if (siteUrl) {
      lines.push("", `📺 Студия «ТВ»: ${ctx.esc(siteUrl)}/#/tv`);
    }
    return lines.join("\n").trim();
  }

  function buildActTelegramHtml(episode: MatchTvEpisode, actIndex: number): string {
    const act = episode.acts[actIndex];
    const totalActs = episode.acts.length || ACT_DEFS.length;
    const lines = episode.lines.filter((l) => l.actIndex === actIndex);
    const brandUpper = resolveEpisodeBrandName(episode).toUpperCase();
    const out: string[] = [
      `📺 <b>ТВ · «${ctx.esc(brandUpper)}» (Выпуск №${episode.episodeNumber})</b>`,
      `🎬 <b>Раздел ${actIndex + 1}/${totalActs}: ${ctx.esc(act?.title || "")}</b>`,
      "",
    ];
    const step = Math.max(1, Math.ceil(lines.length / 16));
    for (let i = 0; i < lines.length; i += step) {
      const ln = lines[i];
      out.push(`🎙 <b>${ctx.esc(ln.speakerName)}:</b> «${ctx.esc(ln.text)}»`);
    }
    if (actIndex === totalActs - 1 && episode.predictions.length) {
      out.push("", `🔮 <b>Прогнозы экспертов на каждый матч:</b>`);
      const tgPredsByFx = new Map<string, MatchTvExpertPrediction[]>();
      for (const p of episode.predictions) {
        if (!tgPredsByFx.has(p.fixtureId)) tgPredsByFx.set(p.fixtureId, []);
        tgPredsByFx.get(p.fixtureId)!.push(p);
      }
      for (const fxList of tgPredsByFx.values()) {
        const firstP = fxList[0];
        if (!firstP) continue;
        const scoresLine = fxList.map((p) => `${ctx.esc(p.expertName)}: <b>${ctx.esc(p.predictedScore)}</b>`).join(" · ");
        out.push(`⚽ <b>${ctx.esc(firstP.homeName)} — ${ctx.esc(firstP.awayName)}</b>: ${scoresLine}`);
      }
    }
    const siteUrl = String(ctx.getDb()?.settings?.siteUrl || "").trim().replace(/\/+$/, "");
    if (siteUrl) {
      out.push("", `🔴 Полная стенограмма выпуска (${episode.replicaCount} реплик): ${ctx.esc(siteUrl)}/#/tv`);
    }
    return out.join("\n").trim();
  }

  async function deliverPoster0001ToTelegram(episode: MatchTvEpisode) {
    if (process.env.NODE_ENV === "test") return;
    if (ctx.isTelegramNightlyShowEnabled && !ctx.isTelegramNightlyShowEnabled()) return;
    if (!ctx.deliverShowToTelegram) return;

    const brandName = resolveEpisodeBrandName(episode);
    const poster = await renderShowPosterPng(episode).catch(() => undefined);
    const html = buildPosterPreviewTelegramHtml(episode);
    const kind =
      episode.slotType === "night_forecast"
        ? "night_forecast_poster"
        : episode.slotType === "daytime"
          ? "daytime_show_poster"
          : "nightly_show_poster_0001";
    const scopeLabel = episode.slotType === "night_forecast"
      ? (episode.upcomingRoundTitle || "Прогнозы тура")
      : (episode.focusedRound?.displayTitle || "Разбор тура");
    await ctx.deliverShowToTelegram({
      episode,
      posterBuffer: poster,
      kind,
      textHtml: html,
      captionHtml: `🎬 <b>АФИША ПРОГРАММЫ «ТВ»</b> — «${ctx.esc(brandName)}» №${episode.episodeNumber} (${ctx.esc(scopeLabel)})`,
    });
  }

  function scheduleTelegramPacedBroadcast0005(episode: MatchTvEpisode) {
    if (process.env.NODE_ENV === "test") return;
    if (ctx.isTelegramNightlyShowEnabled && !ctx.isTelegramNightlyShowEnabled()) return;
    if (!ctx.deliverShowToTelegram) return;

    for (const t of activeTelegramTimers) clearTimeout(t);
    activeTelegramTimers = [];

    const startMsg = [
      `🔴 <b>В ЭФИРЕ «ТВ» — СТАРТ ПРОГРАММЫ!</b>`,
      `📺 <b>${ctx.esc(episode.title)}</b>`,
      `✨ ${ctx.esc(episode.theme.dedicationTitle)}`,
    ].join("\n");

    const startKind =
      episode.slotType === "night_forecast"
        ? "night_forecast_start"
        : episode.slotType === "daytime"
          ? "daytime_show_start"
          : "nightly_show_start_0005";

    void ctx.deliverShowToTelegram({
      episode,
      kind: startKind,
      textHtml: startMsg,
    });

    for (let aIdx = 0; aIdx < episode.acts.length; aIdx++) {
      const act = episode.acts[aIdx];
      const delayMs = aIdx === 0 ? 10_000 : Math.max(25_000, Math.round(act.startSec * 1000));
      const timer = setTimeout(() => {
        if (ctx.isTelegramNightlyShowEnabled && !ctx.isTelegramNightlyShowEnabled()) return;
        const html = buildActTelegramHtml(episode, aIdx);
        void ctx.deliverShowToTelegram?.({
          episode,
          actIndex: aIdx,
          kind: `nightly_show_act_${aIdx + 1}`,
          textHtml: html,
        });
      }, delayMs);
      timer.unref?.();
      activeTelegramTimers.push(timer);
    }
  }

  async function generateEpisode(opts?: {
    dateStr?: string;
    roundKey?: string;
    slotType?: MatchTvProgramId;
    posterHHMM?: string;
    plannedAirAt?: number;
    force?: boolean;
    useAi?: boolean;
    requireAi?: boolean;
    airLive?: boolean;
    publishPosterTelegram?: boolean;
    publishShowTelegram?: boolean;
  }): Promise<MatchTvEpisode> {
    if (generationInflight && !opts?.force) return generationInflight;

    const task = (async () => {
      const store = ensureStore();
      const msk = ctx.nowMskParts();
      const dateStr = opts?.dateStr && /^\d{4}-\d{2}-\d{2}$/.test(opts.dateStr)
        ? opts.dateStr
        : msk.dateStr;
      const slotType: MatchTvProgramId =
        opts?.slotType === "daytime"
          ? "daytime"
          : opts?.slotType === "night_forecast"
            ? "night_forecast"
            : "midnight";
      const progCfg = getProgramConfig(slotType);
      const actDefs = getActDefsForSlot(slotType);
      const lead = progCfg.posterLeadMinutes || store.scheduleConfig.posterLeadMinutes || 4;
      const defaultDaytimePoster = `${String(msk.hour).padStart(2, "0")}:${String(msk.minute).padStart(2, "0")}`;
      const defaultPosterHHMM = slotType === "daytime" ? defaultDaytimePoster : progCfg.scheduleTime;
      const slotMeta = buildSlotMeta({
        slotType,
        posterHHMM: opts?.posterHHMM || defaultPosterHHMM,
        leadMinutes: lead,
        programConfig: progCfg,
      });

      if (!opts?.force) {
        const existing = store.episodes.find((ep) => {
          const epSlot = (ep.slotType || "midnight") as MatchTvProgramId;
          if (ep.dateStr !== dateStr || epSlot !== slotType) return false;
          if (slotType === "night_forecast") return true;
          return opts?.roundKey ? ep.focusedRound?.roundKey === opts.roundKey : true;
        });
        if (existing) return existing;
      }

      const settledPrevSummary = settlePendingPredictions();
      const excludeKeys = !opts?.roundKey && slotType !== "night_forecast" ? getReviewedRoundKeys() : undefined;
      const snap = collectStudioSnapshot(dateStr, opts?.roundKey, excludeKeys);
      const episodeNumber = (store.episodes[0]?.episodeNumber || 0) + 1;
      const episodeId = `mtv_${dateStr.replace(/-/g, "")}_${episodeNumber}`;
      const { host, experts, refereeExpert, cast } = buildDailyPanelCast();
      const baseThemeSpec = pickPaletteAndFallbackTheme(dateStr, episodeNumber, snap, slotMeta);

      const hasKeys = ctx.hasLlmKeys();
      if (!hasKeys) {
        throw new Error("ИИ сейчас недоступен: не настроены ключи нейросети, выпуск «Матч ТВ» не может быть сгенерирован.");
      }

      const useAi = true;
      let themeSpec = baseThemeSpec;
      let predictions: MatchTvExpertPrediction[] = [];
      let aiActsCount = 0;
      const actsRawLines: any[][] = [];

      if (useAi) {
        try {
          await ctx.runWithAiCtx(10, async () => {
            const buildTail = (lines: any[]) =>
              lines.slice(-8).map((ln) => ({
                speakerName: getExpertProfile(ln.speakerId)?.name || ln.speakerId,
                text: ln.text,
              }));

            // ЗАХОД 1 (3 блока): Афиша + прогнозы (Blueprint), Раздел 1 (act0) и Раздел 2 (act1)
            const batch1 = await generateBatch1BlueprintAct0AndAct1WithAi(
              episodeId,
              episodeNumber,
              dateStr,
              host,
              experts,
              refereeExpert,
              snap,
              baseThemeSpec,
              settledPrevSummary,
              slotMeta
            );
            themeSpec = batch1.themeSpec;
            predictions = batch1.predictions;

            for (const aIdx of [0, 1] as const) {
              const priorAllLines = aIdx === 0 ? [] : (actsRawLines[0] || []);
              const rawAct = aIdx === 0 ? batch1.act0Lines : batch1.act1Lines;
              const cleanedAiRes = dedupeDialogueLines(rawAct || [], priorAllLines);
              if (cleanedAiRes.length >= 4) {
                actsRawLines[aIdx] = cleanedAiRes;
                aiActsCount++;
              } else {
                throw new Error(`ИИ вернул слишком короткий сценарий для раздела ${aIdx + 1}/${actDefs.length}`);
              }
            }

            // ЗАХОД 2 (4 блока): Раздел 3 (act2), Раздел 4 (act3), Раздел 5 (act4) и Раздел 6 (act5)
            try {
              const priorForB2 = [0, 1].flatMap((idx) => actsRawLines[idx] || []);
              const lastTailSource = actsRawLines[1]?.length ? actsRawLines[1] : (actsRawLines[0] || []);
              const batch2 = await generateBatch2Acts2345WithAi(
                experts,
                refereeExpert,
                snap,
                predictions,
                settledPrevSummary,
                themeSpec.theme,
                slotMeta,
                buildTail(lastTailSource),
                priorForB2
              );
              for (const aIdx of [2, 3, 4, 5] as const) {
                const priorAllLines = actsRawLines.slice(0, aIdx).flat();
                const rawAct = aIdx === 2
                  ? batch2.act2Lines
                  : aIdx === 3
                    ? batch2.act3Lines
                    : aIdx === 4
                      ? batch2.act4Lines
                      : batch2.act5Lines;
                const cleanedAiRes = dedupeDialogueLines(rawAct || [], priorAllLines);
                const minRequiredLines = 4;
                if (cleanedAiRes.length >= minRequiredLines) {
                  actsRawLines[aIdx] = cleanedAiRes;
                  aiActsCount++;
                } else {
                  throw new Error(`ИИ вернул слишком короткий сценарий для раздела ${aIdx + 1}/${actDefs.length}`);
                }
              }
            } catch (batch2Err: any) {
              throw batch2Err;
            }
          });
        } catch (err: any) {
          throw err;
        }
      }

      if (aiActsCount !== actDefs.length) {
        throw new Error(`ИИ сгенерировал неполный сценарий выпуска (${aiActsCount}/${actDefs.length} разделов).`);
      }
      const generatedBy: MatchTvEpisode["generatedBy"] = "ai";

      const airStartedAt = opts?.airLive !== false ? Date.now() : 0;
      const posterPublishedAt = Date.now();
      const plannedAirAt = airStartedAt > 0
        ? 0
        : (opts?.plannedAirAt || (slotType === "daytime" ? posterPublishedAt + lead * 60_000 : mskTimeToEpoch(dateStr, slotMeta.posterHHMM) + lead * 60_000));
      const episode = calibrateAndAssembleShow(
        actsRawLines,
        host,
        experts,
        cast,
        snap,
        predictions,
        settledPrevSummary,
        themeSpec,
        generatedBy,
        episodeId,
        episodeNumber,
        dateStr,
        airStartedAt,
        posterPublishedAt,
        slotMeta,
        plannedAirAt
      );

      store.episodes = [
        episode,
        ...store.episodes.filter((x) => {
          if (x.id === episode.id) return false;
          const xSlot = (x.slotType || "midnight") as MatchTvProgramId;
          if (x.dateStr !== dateStr || xSlot !== slotType) return true;
          if (slotType === "night_forecast") return false;
          return x.focusedRound?.roundKey !== episode.focusedRound?.roundKey;
        }),
      ].slice(0, MAX_STORED_EPISODES);
      if (slotType !== "night_forecast" && episode.focusedRound?.roundKey) {
        recordReviewedRoundKey(episode.focusedRound.roundKey);
      }
      rebuildExpertStats();
      ctx.save();

      if (opts?.publishPosterTelegram) {
        await deliverPoster0001ToTelegram(episode);
      }
      if (opts?.publishShowTelegram && airStartedAt > 0) {
        scheduleTelegramPacedBroadcast0005(episode);
      }

      return episode;
    })();

    generationInflight = task;
    try {
      return await task;
    } finally {
      if (generationInflight === task) generationInflight = null;
    }
  }

  /**
   * Плановый запуск отложенных афиш (plannedAirAt) + настраиваемое расписание всех программ «ТВ»:
   * - «Ночной разбор» (midnight)
   * - «Дневной разбор» (daytime)
   * - «Ночной прогноз» (night_forecast)
   */
  async function runDailyMidnightSequence(
    dateStr?: string,
    force = false
  ): Promise<{
    ok: boolean;
    stage: "poster_0001" | "show_0005" | "poster_daytime" | "show_daytime" | "poster_night_forecast" | "show_night_forecast" | "idle";
    episode?: MatchTvEpisode;
  }> {
    const msk = ctx.nowMskParts();
    const targetDate = dateStr || msk.dateStr;
    const store = ensureStore();
    const nowMs = Date.now();
    const nowHHMM = `${String(msk.hour).padStart(2, "0")}:${String(msk.minute).padStart(2, "0")}`;

    // 1. Автозапуск любой ожидающей афиши, чьё время эфира (plannedAirAt) уже наступило
    for (const ep of store.episodes) {
      if (Number(ep.airStartedAt || 0) === 0 && Number(ep.plannedAirAt || 0) > 0 && nowMs >= Number(ep.plannedAirAt)) {
        const epSlot = (ep.slotType || "midnight") as MatchTvProgramId;
        ep.airStartedAt = nowMs;
        store.lastProgramDates[epSlot].airDate = ep.dateStr;
        if (epSlot === "daytime") {
          store.lastDaytimeShowAirDate = ep.dateStr;
        } else if (epSlot === "midnight") {
          store.lastShowAirDate = ep.dateStr;
        }
        ctx.save();
        if (getProgramConfig(epSlot).publishTelegram !== false) {
          scheduleTelegramPacedBroadcast0005(ep);
        }
        const stg = epSlot === "daytime" ? "show_daytime" : epSlot === "night_forecast" ? "show_night_forecast" : "show_0005";
        return { ok: true, stage: stg, episode: ep };
      }
    }

    // 2. Дневной/вечерний разбор (fixed_time или при 2 турах в день)
    const dayCfg = getProgramConfig("daytime");
    const doubleInfo = detectDoubleRoundDay(targetDate);
    const dayDue =
      dayCfg.enabled &&
      dayCfg.triggerMode !== "disabled" &&
      nowHHMM >= dayCfg.scheduleTime &&
      (dayCfg.triggerMode === "fixed_time" || doubleInfo.isDoubleRoundDay);
    if (!force && dayDue) {
      const existingDayEp = store.episodes.find((e) => e.dateStr === targetDate && e.slotType === "daytime");
      if (store.lastProgramDates.daytime.posterDate !== targetDate && store.lastDaytimePosterDate !== targetDate && !existingDayEp) {
        const reviewedKeys = getReviewedRoundKeys();
        const allPlayed = listPlayedRounds();
        const anchorDate = allPlayed[0]?.latestDate || "";
        const candidateRound = allPlayed.find(
          (r) =>
            !reviewedKeys.has(r.roundKey) &&
            (r.isComplete || r.playedCount >= 2) &&
            isRoundWithinDays(r.latestDate, anchorDate, 3)
        );
        if (candidateRound) {
          const lead = dayCfg.posterLeadMinutes || 4;
          const plannedAirAt = mskTimeToEpoch(targetDate, dayCfg.scheduleTime) + lead * 60_000;
          const shouldAirNow = nowMs >= plannedAirAt;
          const dayEp = await generateEpisode({
            dateStr: targetDate,
            roundKey: candidateRound.roundKey,
            slotType: "daytime",
            posterHHMM: dayCfg.scheduleTime,
            plannedAirAt,
            useAi: true,
            requireAi: true,
            airLive: shouldAirNow,
            publishPosterTelegram: dayCfg.publishTelegram,
            publishShowTelegram: dayCfg.publishTelegram && shouldAirNow,
          });
          store.lastDaytimePosterDate = targetDate;
          store.lastProgramDates.daytime.posterDate = targetDate;
          if (shouldAirNow) {
            store.lastDaytimeShowAirDate = targetDate;
            store.lastProgramDates.daytime.airDate = targetDate;
          }
          ctx.save();
          return { ok: true, stage: shouldAirNow ? "show_daytime" : "poster_daytime", episode: dayEp };
        }
      }
    }

    // 3. Предматчевая программа «Ночной прогноз»
    const nfCfg = getProgramConfig("night_forecast");
    if (!force && nfCfg.enabled && nfCfg.triggerMode !== "disabled" && nowHHMM >= nfCfg.scheduleTime) {
      const existingNfEp = store.episodes.find((e) => e.dateStr === targetDate && e.slotType === "night_forecast");
      if (store.lastProgramDates.night_forecast.posterDate !== targetDate && !existingNfEp) {
        const hasUpcoming = ctx.seasonFx().some(
          (f) => (f.status === "scheduled" || f.status === "queued") && isAllowedTvShowFixture(f)
        );
        if (hasUpcoming) {
          const lead = nfCfg.posterLeadMinutes || 4;
          const plannedAirAt = mskTimeToEpoch(targetDate, nfCfg.scheduleTime) + lead * 60_000;
          const shouldAirNow = nowMs >= plannedAirAt;
          const nfEp = await generateEpisode({
            dateStr: targetDate,
            slotType: "night_forecast",
            posterHHMM: nfCfg.scheduleTime,
            plannedAirAt,
            useAi: true,
            requireAi: true,
            airLive: shouldAirNow,
            publishPosterTelegram: nfCfg.publishTelegram,
            publishShowTelegram: nfCfg.publishTelegram && shouldAirNow,
          });
          store.lastProgramDates.night_forecast.posterDate = targetDate;
          if (shouldAirNow) {
            store.lastProgramDates.night_forecast.airDate = targetDate;
          }
          ctx.save();
          return { ok: true, stage: shouldAirNow ? "show_night_forecast" : "poster_night_forecast", episode: nfEp };
        }
      }
    }

    // 4. Основной выпуск «Ночной разбор» (по настраиваемому времени, по умолчанию 00:01 -> 00:05 МСК)
    const midCfg = getProgramConfig("midnight");
    if (!force && (!midCfg.enabled || midCfg.triggerMode === "disabled")) {
      return { ok: true, stage: "idle" };
    }
    const midPosterEpoch = mskTimeToEpoch(targetDate, midCfg.scheduleTime);
    const midAirEpoch = midPosterEpoch + (midCfg.posterLeadMinutes || 4) * 60_000;
    const afterMidPoster = nowHHMM >= midCfg.scheduleTime;
    const afterMidAir = nowMs >= midAirEpoch;
    if (!force && !afterMidPoster) return { ok: true, stage: "idle" };

    let ep = store.episodes.find((e) => e.dateStr === targetDate && (e.slotType || "midnight") === "midnight");
    if (force || (store.lastPosterDate !== targetDate && store.lastProgramDates.midnight.posterDate !== targetDate) || !ep) {
      ep = await generateEpisode({
        dateStr: targetDate,
        slotType: "midnight",
        posterHHMM: midCfg.scheduleTime,
        plannedAirAt: midAirEpoch,
        force,
        useAi: true,
        requireAi: true,
        airLive: false,
        publishPosterTelegram: force ? true : midCfg.publishTelegram,
        publishShowTelegram: false,
      });
      store.lastPosterDate = targetDate;
      store.lastProgramDates.midnight.posterDate = targetDate;
      ctx.save();
      if (!force && !afterMidAir) {
        return { ok: true, stage: "poster_0001", episode: ep };
      }
    }

    if ((force || afterMidAir) && ep && (force || (store.lastShowAirDate !== targetDate && store.lastProgramDates.midnight.airDate !== targetDate) || !ep.airStartedAt)) {
      store.lastShowAirDate = targetDate;
      store.lastProgramDates.midnight.airDate = targetDate;
      ep.airStartedAt = Date.now();
      ctx.save();
      if (force || midCfg.publishTelegram) {
        scheduleTelegramPacedBroadcast0005(ep);
      }
      return { ok: true, stage: "show_0005", episode: ep };
    }

    return { ok: true, stage: "idle", episode: ep };
  }

  /**
   * Вызывается сразу после завершения очередного тура:
   * если в этот игровой день 2 тура и включён авто-режим «Дневного разбора»,
   * 1-й завершившийся тур сразу получает дневной/вечерний выпуск,
   * а 2-й тур остаётся на плановый «Ночной разбор».
   */
  async function onRoundCompleted(finishedFixture: any): Promise<MatchTvEpisode | null> {
    if (process.env.NODE_ENV === "test" || !finishedFixture) return null;
    if (!isAllowedTvShowFixture(finishedFixture)) return null;

    const store = ensureStore();
    const dayCfg = getProgramConfig("daytime");
    if (!dayCfg.enabled || dayCfg.triggerMode !== "auto_on_round_or_time") return null;

    const msk = ctx.nowMskParts();
    const targetDate = msk.dateStr;
    if (store.lastDaytimePosterDate === targetDate || store.lastProgramDates.daytime.posterDate === targetDate) return null;
    if (store.episodes.some((e) => e.dateStr === targetDate && e.slotType === "daytime")) return null;

    const doubleInfo = detectDoubleRoundDay(targetDate);
    if (!doubleInfo.isDoubleRoundDay) return null;

    const rk = buildRoundKey(finishedFixture);
    const reviewed = getReviewedRoundKeys();
    if (reviewed.has(rk)) return null;

    const hasSecondTourForMidnight = doubleInfo.hasRemainingToday || doubleInfo.unreviewedCompleteTodayCount >= 2;
    if (!hasSecondTourForMidnight) return null;

    const posterHHMM = `${String(msk.hour).padStart(2, "0")}:${String(msk.minute).padStart(2, "0")}`;
    if (msk.hour === 0 && msk.minute <= 15) return null;

    const lead = dayCfg.posterLeadMinutes || 4;
    const plannedAirAt = Date.now() + lead * 60_000;
    store.lastDaytimePosterDate = targetDate;
    store.lastProgramDates.daytime.posterDate = targetDate;
    ctx.save();

    const ep = await generateEpisode({
      dateStr: targetDate,
      roundKey: rk,
      slotType: "daytime",
      posterHHMM,
      plannedAirAt,
      useAi: true,
      requireAi: true,
      airLive: false,
      publishPosterTelegram: dayCfg.publishTelegram,
      publishShowTelegram: false,
    });
    return ep;
  }

  function getLiveStateSummary() {
    const store = ensureStore();
    const latest = store.episodes[0] || null;
    if (!latest) return { active: false, posterPending: false, hasEpisode: false };

    const now = Date.now();
    const started = Number(latest.airStartedAt || 0);
    const posterPending = started === 0;
    const elapsedSec = started > 0 ? Math.max(0, Math.floor((now - started) / 1000)) : latest.durationSec;
    const isLive = started > 0 && elapsedSec < latest.durationSec;
    const curLine = isLive
      ? latest.lines.find((l) => elapsedSec >= l.startSec && elapsedSec < l.endSec) || latest.lines[latest.lines.length - 1]
      : null;
    const cfg = getProgramConfig((latest.slotType || "midnight") as MatchTvProgramId);

    return {
      active: isLive,
      posterPending,
      hasEpisode: true,
      episodeId: latest.id,
      episodeNumber: latest.episodeNumber,
      slotType: latest.slotType || "midnight",
      showBrand: resolveEpisodeBrandName(latest),
      posterTimeLabel: latest.posterTimeLabel || `${cfg.scheduleTime} МСК`,
      scheduledStartLabel: latest.scheduledStartLabel || `${addMinutesToHHMM(cfg.scheduleTime, cfg.posterLeadMinutes)} МСК`,
      title: latest.title,
      dedicationTitle: latest.theme?.dedicationTitle || "",
      focusedRoundTitle: latest.focusedRound?.displayTitle || "",
      generatedBy: latest.generatedBy,
      dateStr: latest.dateStr,
      dateLabelRu: latest.dateLabelRu,
      airStartedAt: latest.airStartedAt,
      durationSec: latest.durationSec,
      replicaCount: latest.replicaCount,
      elapsedSec: isLive ? elapsedSec : latest.durationSec,
      currentSpeaker: curLine?.speakerName || null,
      currentActTitle: curLine?.actTitle || null,
      predictionsCount: latest.predictions?.length || 0,
    };
  }

  async function buildTelegramPreviewPackage(dateStr?: string) {
    const store = ensureStore();
    const targetDate = dateStr || ctx.nowMskParts().dateStr;
    let ep = store.episodes.find((e) => e.dateStr === targetDate) || store.episodes[0];
    if (!ep) {
      ep = await generateEpisode({
        dateStr: targetDate,
        useAi: ctx.hasLlmKeys(),
        requireAi: true,
        airLive: false,
      });
    }
    const brandName = resolveEpisodeBrandName(ep);
    const photoBuffer = (await renderShowPosterPng(ep).catch(() => undefined)) || Buffer.alloc(0);
    const html = buildPosterPreviewTelegramHtml(ep);
    return {
      title: `Афиша · ${ep.title}`,
      subtitle: ep.theme.dedicationTitle,
      text: html,
      caption: `🎬 <b>АФИША ПРОГРАММЫ «ТВ»</b> — «${ctx.esc(brandName)}» №${ep.episodeNumber}`,
      photoBuffer,
      episode: ep,
    };
  }

  function nextTimesCountdown(): {
    nextPosterSec: number;
    nextShowSec: number;
    nextSlotLabel: string;
    nextPosterTimeLabel: string;
    nextShowTimeLabel: string;
    upcomingProgramSlots: Array<{
      id: MatchTvProgramId;
      title: string;
      posterTimeLabel: string;
      showTimeLabel: string;
      nextPosterSec: number;
      nextShowSec: number;
      triggerMode: MatchTvProgramConfig["triggerMode"];
    }>;
  } {
    const store = ensureStore();
    const mskNowParts = ctx.nowMskParts();
    const doubleInfo = detectDoubleRoundDay(mskNowParts.dateStr);
    const now = Date.now();
    const candidates: Array<{
      id: MatchTvProgramId;
      title: string;
      posterEpoch: number;
      airEpoch: number;
      posterTimeLabel: string;
      showTimeLabel: string;
      nextPosterSec: number;
      nextShowSec: number;
      triggerMode: MatchTvProgramConfig["triggerMode"];
    }> = [];

    for (const pid of ["midnight", "daytime", "night_forecast"] as MatchTvProgramId[]) {
      const p = getProgramConfig(pid);
      if (!p.enabled || p.triggerMode === "disabled") continue;
      if (pid === "daytime" && p.triggerMode === "auto_on_round_or_time" && !doubleInfo.isDoubleRoundDay) {
        continue;
      }
      const lead = p.posterLeadMinutes || 4;
      const showHHMM = addMinutesToHHMM(p.scheduleTime, lead);
      let posterEpoch = mskTimeToEpoch(mskNowParts.dateStr, p.scheduleTime);
      let airEpoch = posterEpoch + lead * 60_000;
      const postedToday =
        store.lastProgramDates?.[pid]?.posterDate === mskNowParts.dateStr ||
        (pid === "midnight" && store.lastPosterDate === mskNowParts.dateStr) ||
        (pid === "daytime" && store.lastDaytimePosterDate === mskNowParts.dateStr);

      if (postedToday || airEpoch <= now) {
        if (pid === "daytime" && p.triggerMode === "auto_on_round_or_time") continue;
        posterEpoch += 86400_000;
        airEpoch += 86400_000;
      }

      candidates.push({
        id: pid,
        title: p.title,
        posterEpoch,
        airEpoch,
        posterTimeLabel: `${p.scheduleTime} МСК`,
        showTimeLabel: `${showHHMM} МСК`,
        nextPosterSec: Math.max(0, Math.round((posterEpoch - now) / 1000)),
        nextShowSec: Math.max(0, Math.round((airEpoch - now) / 1000)),
        triggerMode: p.triggerMode,
      });
    }

    candidates.sort((a, b) => a.posterEpoch - b.posterEpoch || a.airEpoch - b.airEpoch);
    const best = candidates[0];
    if (!best) {
      const midCfg = getProgramConfig("midnight");
      const showHHMM = addMinutesToHHMM(midCfg.scheduleTime, midCfg.posterLeadMinutes || 4);
      let pEp = mskTimeToEpoch(mskNowParts.dateStr, midCfg.scheduleTime);
      let aEp = pEp + (midCfg.posterLeadMinutes || 4) * 60_000;
      if (aEp <= now) {
        pEp += 86400_000;
        aEp += 86400_000;
      }
      return {
        nextPosterSec: Math.max(0, Math.round((pEp - now) / 1000)),
        nextShowSec: Math.max(0, Math.round((aEp - now) / 1000)),
        nextSlotLabel: midCfg.title,
        nextPosterTimeLabel: `${midCfg.scheduleTime} МСК`,
        nextShowTimeLabel: `${showHHMM} МСК`,
        upcomingProgramSlots: [],
      };
    }

    return {
      nextPosterSec: best.nextPosterSec,
      nextShowSec: best.nextShowSec,
      nextSlotLabel: best.title,
      nextPosterTimeLabel: best.posterTimeLabel,
      nextShowTimeLabel: best.showTimeLabel,
      upcomingProgramSlots: candidates.map(({ posterEpoch: _p, airEpoch: _a, ...rest }) => rest),
    };
  }

  function getAvailablePlayedRoundsPayload() {
    return listPlayedRounds().slice(0, 25).map((r) => ({
      roundKey: r.roundKey,
      comp: r.comp,
      compLabel: r.compLabel,
      roundLabel: r.roundLabel,
      displayTitle: r.displayTitle,
      playedCount: r.playedCount,
      totalInRound: r.totalInRound,
      isComplete: r.isComplete,
      latestDate: r.latestDate,
      matchPairs: r.matchPairs,
    }));
  }

  function enrichEpisodeForClient(ep: MatchTvEpisode, includePortrait = true) {
    const enrichedCast = (ep.cast || []).map((c: any) => {
      const prof = getExpertProfile(c.id);
      const merged = prof
        ? {
            ...c,
            ...prof,
            avatarUrl: prof.avatarUrl,
            speechStyle: prof.speechStyle,
            bio: prof.bio,
            specialty: prof.specialty,
            forecastStyle: prof.forecastStyle,
            roleTitle: prof.roleTitle,
            badge: prof.badge,
            accent: prof.accent,
            initials: prof.initials,
            name: prof.name,
            shortName: prof.shortName,
            poolKind: prof.poolKind || c.poolKind,
          }
        : c;
      return includePortrait ? merged : stripExpertPortraitForPublic(merged);
    });
    return {
      ...ep,
      cast: enrichedCast,
      artworkUrl: ep.artworkUrl || resolvePosterArtworkInfo(ep.theme?.id, ep.slotType).publicUrl,
    };
  }

  function registerRoutes(app: Express) {
    app.get("/api/tv/expert-avatar/:file", (req: Request, res: Response) => {
      const file = String(req.params.file || "").trim();
      if (!/^[a-z0-9_-]{3,80}\.(png|jpe?g|webp)$/i.test(file)) {
        return res.status(404).send("Not found");
      }
      const target = path.resolve(PORTRAITS_DIR, file);
      if (!target.startsWith(PORTRAITS_DIR + path.sep) || !fs.existsSync(target)) {
        return res.status(404).send("Not found");
      }
      const lower = file.toLowerCase();
      const ct = lower.endsWith(".png") ? "image/png" : lower.endsWith(".webp") ? "image/webp" : "image/jpeg";
      res.setHeader("Content-Type", ct);
      res.setHeader("Cache-Control", "public, max-age=300");
      res.sendFile(target);
    });

    app.get("/api/tv/current", (req: Request, res: Response) => {
      settlePendingPredictions();
      const isAdmin = (req as any).me?.role === "admin";
      const store = ensureStore();
      const msk = ctx.nowMskParts();
      const latest = store.episodes[0] || null;
      const catalog = getAllExpertsCatalog();
      const archiveMeta = store.episodes.slice(0, MAX_STORED_EPISODES).map((ep) => ({
        id: ep.id,
        episodeNumber: ep.episodeNumber,
        dateStr: ep.dateStr,
        dateLabelRu: ep.dateLabelRu,
        slotType: ep.slotType || "midnight",
        showBrand: resolveEpisodeBrandName(ep),
        posterTimeLabel: ep.posterTimeLabel || "00:01 МСК",
        scheduledStartLabel: ep.scheduledStartLabel || "00:05 МСК",
        title: ep.title,
        dedicationTitle: ep.theme?.dedicationTitle || "",
        dedicationSubtitle: ep.theme?.dedicationSubtitle || "",
        posterPreviewText: ep.posterPreviewText || "",
        focusedRoundTitle: ep.focusedRound?.displayTitle || ep.upcomingRoundTitle || ep.snapshotMeta?.focusedRoundTitle || "",
        predictionsCount: ep.predictions?.length || 0,
        replicaCount: ep.replicaCount || 0,
        generatedBy: ep.generatedBy,
        airStartedAt: ep.airStartedAt,
        castNames: (ep.cast || []).map((c) => getExpertProfile(c.id)?.shortName || c.shortName),
        castProfiles: (ep.cast || []).map((c: any) => {
          const prof = getExpertProfile(c.id);
          return {
            id: c.id,
            name: prof?.name || c.name,
            shortName: prof?.shortName || c.shortName,
            avatarUrl: prof ? prof.avatarUrl : (c.avatarUrl || ""),
            accent: prof?.accent || c.accent || "#1b5c3f",
            initials: prof?.initials || c.initials || "ТВ",
            poolKind: prof?.poolKind || c.poolKind,
          };
        }),
      }));
      const leaderboard = Object.values(store.expertStats || {})
        .filter((row: any) => EXPERT_MAP.has(row.expertId))
        .map((row: any) => {
          const prof = getExpertProfile(row.expertId);
          return {
            ...row,
            expertName: prof?.name || row.expertName,
            accent: prof?.accent || row.accent,
            avatarUrl: prof ? prof.avatarUrl : (row.avatarUrl || ""),
          };
        })
        .sort(
          (a: any, b: any) => b.points - a.points || b.exactHits - a.exactHits || b.accuracyPct - a.accuracyPct
        );
      const cds = nextTimesCountdown();
      const enrichedLatest = latest ? enrichEpisodeForClient(latest, isAdmin) : null;
      res.json({
        ok: 1,
        isAdmin,
        serverNow: Date.now(),
        mskNow: msk,
        nextPosterInSec: cds.nextPosterSec,
        nextShowInSec: cds.nextShowSec,
        nextSlotLabel: cds.nextSlotLabel,
        nextPosterTimeLabel: cds.nextPosterTimeLabel,
        nextShowTimeLabel: cds.nextShowTimeLabel,
        upcomingProgramSlots: cds.upcomingProgramSlots,
        scheduleConfig: store.scheduleConfig,
        programs: getAllProgramConfigs(),
        lastProgramDates: store.lastProgramDates,
        doubleRoundInfo: detectDoubleRoundDay(msk.dateStr),
        hasAiKey: ctx.hasLlmKeys(),
        liveState: getLiveStateSummary(),
        episode: enrichedLatest,
        availablePlayedRounds: getAvailablePlayedRoundsPayload(),
        archiveMeta,
        expertLeaderboard: leaderboard,
        expertsCatalog: isAdmin ? catalog : catalog.map(stripExpertPortraitForPublic),
      });
    });

    app.post("/api/admin/tv/programs", ctx.admin, (req: Request, res: Response) => {
      const store = ensureStore();
      const validIds: MatchTvProgramId[] = ["midnight", "daytime", "night_forecast"];
      let message = "Настройки программ «ТВ» сохранены";

      if (req.body?.programs && typeof req.body.programs === "object") {
        for (const pid of validIds) {
          if (req.body.programs[pid] && typeof req.body.programs[pid] === "object") {
            store.programs[pid] = sanitizeProgramConfig(pid, {
              ...store.programs[pid],
              ...req.body.programs[pid],
            });
          }
        }
      } else {
        const pid = String(req.body?.id || "").trim() as MatchTvProgramId;
        if (!validIds.includes(pid)) {
          return ctx.fail(res, "Неизвестная программа «ТВ»", 404);
        }
        if (req.body?.reset === true) {
          store.programs[pid] = { ...DEFAULT_TV_PROGRAMS[pid] };
          message = `Настройки программы «${store.programs[pid].title}» сброшены по умолчанию`;
        } else {
          store.programs[pid] = sanitizeProgramConfig(pid, {
            ...store.programs[pid],
            ...req.body,
          });
          const p = store.programs[pid];
          message = p.enabled
            ? `Программа «${p.title}» сохранена (${p.scheduleTime} МСК, эфир +${p.posterLeadMinutes} мин)`
            : `Программа «${p.title}» сохранена (автовыпуск отключён)`;
        }
      }

      const dCfg = store.programs.daytime;
      store.scheduleConfig = {
        secondSlotMode: dCfg.enabled ? (dCfg.triggerMode === "fixed_time" ? "fixed_time" : "auto_on_round_or_time") : "disabled",
        secondSlotTime: dCfg.scheduleTime,
        posterLeadMinutes: dCfg.posterLeadMinutes,
      };
      ctx.save();
      const cds = nextTimesCountdown();
      res.json({
        ok: 1,
        programs: getAllProgramConfigs(),
        scheduleConfig: store.scheduleConfig,
        upcomingProgramSlots: cds.upcomingProgramSlots,
        message,
      });
    });

    app.post("/api/admin/tv/expert", ctx.admin, async (req: Request, res: Response) => {
      const store = ensureStore();
      const id = String(req.body?.id || "").trim();
      const base = EXPERT_MAP.get(id);
      if (!base) return ctx.fail(res, "Эксперт ТВ не найден", 404);

      if (req.body?.reset === true) {
        delete store.expertOverrides[id];
        ctx.save();
        rebuildExpertStats();
        return res.json({
          ok: 1,
          expert: getExpertProfile(id),
          expertsCatalog: getAllExpertsCatalog(),
          message: `Портрет эксперта «${base.name}» сброшен к значениям по умолчанию`,
        });
      }

      const prev = store.expertOverrides[id] || {};
      const next: Partial<MatchTvExpertProfile> & { updatedAt?: number } = { ...prev };

      const applyStr = (key: keyof MatchTvExpertProfile, maxLen: number, allowEmpty = false) => {
        if (typeof req.body?.[key] === "string") {
          const v = req.body[key].trim().slice(0, maxLen);
          if (v || allowEmpty) (next as any)[key] = v;
        }
      };

      applyStr("name", 80, false);
      applyStr("shortName", 40, false);
      applyStr("roleTitle", 120, true);
      applyStr("badge", 60, true);
      applyStr("specialty", 300, true);
      applyStr("speechStyle", 900, true);
      applyStr("bio", 900, true);
      applyStr("forecastStyle", 400, true);

      if (typeof req.body?.initials === "string") {
        const ini = req.body.initials.trim().slice(0, 3).toUpperCase();
        if (ini) next.initials = ini;
      }
      if (typeof req.body?.accent === "string") {
        const acc = req.body.accent.trim();
        if (/^#[0-9a-fA-F]{3,8}$/.test(acc)) next.accent = acc;
      }

      if (req.body?.clearAvatar === true) {
        next.avatarUrl = "";
      } else if (typeof req.body?.avatarDataUrl === "string" && req.body.avatarDataUrl.trim()) {
        const savedUrl = await saveUploadedExpertAvatar(id, req.body.avatarDataUrl);
        if (!savedUrl) {
          return ctx.fail(res, "Некорректный файл изображения (допустимы PNG, JPG, WEBP до 2.5 МБ)");
        }
        next.avatarUrl = savedUrl;
      } else if (typeof req.body?.avatarUrl === "string") {
        const urlTrimmed = req.body.avatarUrl.trim();
        if (!isSafeAvatarUrl(urlTrimmed)) {
          return ctx.fail(res, "Недопустимая ссылка на портрет (используйте http://, https:// или путь /...)");
        }
        next.avatarUrl = urlTrimmed;
      }

      next.updatedAt = Date.now();
      store.expertOverrides[id] = next;
      ctx.save();
      rebuildExpertStats();

      const updated = getExpertProfile(id)!;
      res.json({
        ok: 1,
        expert: updated,
        expertsCatalog: getAllExpertsCatalog(),
        message: `Портрет эксперта «${updated.name}» сохранён`,
      });
    });

    app.post("/api/admin/tv/schedule", ctx.admin, (req: Request, res: Response) => {
      const store = ensureStore();
      const modeRaw = String(req.body?.secondSlotMode || store.scheduleConfig.secondSlotMode);
      const secondSlotMode: MatchTvScheduleConfig["secondSlotMode"] =
        ["auto_on_round_or_time", "fixed_time", "disabled"].includes(modeRaw)
          ? (modeRaw as MatchTvScheduleConfig["secondSlotMode"])
          : "auto_on_round_or_time";
      const secondSlotTime = normalizeHHMM(req.body?.secondSlotTime, store.scheduleConfig.secondSlotTime || "18:00");
      const posterLeadMinutes = Math.max(1, Math.min(30, Number(req.body?.posterLeadMinutes ?? store.scheduleConfig.posterLeadMinutes ?? 4)));
      store.scheduleConfig = {
        secondSlotMode,
        secondSlotTime,
        posterLeadMinutes,
      };
      store.programs.daytime = sanitizeProgramConfig("daytime", {
        ...store.programs.daytime,
        enabled: secondSlotMode !== "disabled",
        triggerMode: secondSlotMode,
        scheduleTime: secondSlotTime,
        posterLeadMinutes,
      });
      ctx.save();
      const cds = nextTimesCountdown();
      res.json({
        ok: 1,
        scheduleConfig: store.scheduleConfig,
        programs: getAllProgramConfigs(),
        upcomingProgramSlots: cds.upcomingProgramSlots,
        message: secondSlotMode === "disabled"
          ? "Дополнительный слот «Дневной разбор» отключён."
          : `График «Дневного разбора» сохранён — ${secondSlotTime} МСК (${secondSlotMode === "auto_on_round_or_time" ? "или сразу после 1-го тура" : "строго по времени"}).`,
      });
    });

    app.get("/api/tv/poster/:id.png", async (req: Request, res: Response) => {
      const store = ensureStore();
      const ep = store.episodes.find((x) => x.id === req.params.id) || store.episodes[0];
      if (!ep) return res.status(404).send("Not found");
      const buf = await renderShowPosterPng(ep).catch(() => undefined);
      if (!buf || !buf.length) return res.status(404).send("Poster unavailable");
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=60");
      res.send(buf);
    });

    app.get("/api/tv/episodes/:id", (req: Request, res: Response) => {
      settlePendingPredictions();
      const isAdmin = (req as any).me?.role === "admin";
      const store = ensureStore();
      const ep = store.episodes.find((x) => x.id === req.params.id);
      if (!ep) return ctx.fail(res, "Выпуск телепрограммы не найден", 404);
      res.json({
        ok: 1,
        isAdmin,
        serverNow: Date.now(),
        episode: enrichEpisodeForClient(ep, isAdmin),
      });
    });

    app.post("/api/admin/tv/generate", ctx.admin, async (req: Request, res: Response) => {
      try {
        const store = ensureStore();
        const msk = ctx.nowMskParts();
        const mode = String(req.body?.mode || "launch");
        const useAi = req.body?.useAi !== false;
        const rawSlot = String(req.body?.slotType || "midnight");
        const slotType: MatchTvProgramId =
          rawSlot === "daytime" ? "daytime" : rawSlot === "night_forecast" ? "night_forecast" : "midnight";
        const progCfg = getProgramConfig(slotType);
        const publishTelegram = req.body?.publishTelegram !== undefined
          ? Boolean(req.body.publishTelegram)
          : progCfg.publishTelegram;
        const roundKey = typeof req.body?.roundKey === "string" && req.body.roundKey.trim()
          ? req.body.roundKey.trim()
          : undefined;
        const dateStr = typeof req.body?.dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dateStr)
          ? req.body.dateStr
          : msk.dateStr;

        const nowHHMM = `${String(msk.hour).padStart(2, "0")}:${String(msk.minute).padStart(2, "0")}`;
        const posterHHMM = slotType === "daytime"
          ? normalizeHHMM(req.body?.posterTime || nowHHMM, progCfg.scheduleTime || "18:00")
          : normalizeHHMM(req.body?.posterTime || progCfg.scheduleTime, progCfg.scheduleTime);
        const airLive = mode !== "poster_only" && req.body?.airLive !== false;
        const lead = progCfg.posterLeadMinutes || store.scheduleConfig.posterLeadMinutes || 4;
        const plannedAirAt = slotType === "daytime"
          ? Date.now() + lead * 60_000
          : mskTimeToEpoch(dateStr, posterHHMM) + lead * 60_000;

        const ep = await generateEpisode({
          dateStr,
          roundKey,
          slotType,
          posterHHMM,
          plannedAirAt,
          force: true,
          useAi,
          requireAi: useAi,
          airLive,
          publishPosterTelegram: publishTelegram,
          publishShowTelegram: publishTelegram && airLive,
        });
        if (slotType === "daytime" && mode === "poster_only") {
          store.lastDaytimePosterDate = dateStr;
          store.lastProgramDates.daytime.posterDate = dateStr;
          ctx.save();
        }
        const roundNote = ep.focusedRound?.displayTitle
          ? ` · ${ep.focusedRound.displayTitle}`
          : ep.upcomingRoundTitle
            ? ` · ${ep.upcomingRoundTitle}`
            : "";
        const brand = resolveEpisodeBrandName(ep);
        res.json({
          ok: 1,
          episode: ep,
          message: mode === "poster_only"
            ? `ИИ-афиша «${brand}» №${ep.episodeNumber}${roundNote} сформирована${publishTelegram ? " и отправлена в ТВ" : ""}! Эфир готов к запуску.`
            : `Выпуск «${brand}» №${ep.episodeNumber}${roundNote} (${ep.generatedBy === "ai" ? "ИИ" : "гибрид"}) запущен в эфир!`,
        });
      } catch (e: any) {
        ctx.fail(res, e?.message || "Ошибка генерации выпуска ТВ", Number(e?.status) || 400);
      }
    });

    app.post("/api/admin/tv/replay-live", ctx.admin, (req: Request, res: Response) => {
      const store = ensureStore();
      const targetId = String(req.body?.episodeId || "");
      const ep = targetId ? store.episodes.find((x) => x.id === targetId) : store.episodes[0];
      if (!ep) return ctx.fail(res, "Выпуск не найден", 404);
      ep.airStartedAt = Date.now();
      store.episodes = [ep, ...store.episodes.filter((x) => x.id !== ep.id)];
      ctx.save();
      if (req.body?.publishTelegram) {
        scheduleTelegramPacedBroadcast0005(ep);
      }
      res.json({
        ok: 1,
        episode: ep,
        message: `Эфир выпуска №${ep.episodeNumber} запущен!`,
      });
    });
  }

  return {
    registerRoutes,
    generateEpisode,
    runDaily0001Show: runDailyMidnightSequence,
    onRoundCompleted,
    getLiveStateSummary,
    buildTelegramPreviewPackage,
    settlePendingBets: settlePendingPredictions,
  };
}
