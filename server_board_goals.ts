import type { Express, Response } from "express";

export type BoardGoalCategory = "league_place" | "cup_stage" | "finance_balance" | "fair_play";
export type BonusChallengeKey =
  | "derby_unbeaten"
  | "home_fortress"
  | "clean_sheets"
  | "attack_show"
  | "big_win"
  | "comeback_spirit"
  | "away_warrior"
  | "zero_fines"
  | "community_heart"
  | "community_rating"
  | "away_logistics"
  | "motm_stars"
  | "solid_defense"
  | "win_count";

export type ClubGoalTier = "top" | "mid" | "survival";
export type BoardGoalStatus = "completed" | "on_track" | "at_risk" | "failed";

export interface BoardGoalItem {
  id: string;
  category: BoardGoalCategory;
  title: string;
  description: string;
  rewardEur: number;
  targetValue: number;
  targetExtra?: number;
  targetStage?: number;
  targetLabel: string;
  customEdited?: boolean;
}

export interface BonusChallengeItem {
  id: string;
  key: BonusChallengeKey;
  icon: string;
  title: string;
  description: string;
  rewardEur: number;
  targetValue: number;
  targetExtra?: number;
  targetLabel: string;
  customEdited?: boolean;
}

export interface BonusChallengePoolTemplate {
  key: BonusChallengeKey;
  icon: string;
  name: string;
  categoryTag: string;
  active: boolean;
  tiers: ClubGoalTier[];
  descriptionTpl: string;
}

export interface BoardGoalEvaluated extends BoardGoalItem {
  status: BoardGoalStatus;
  progressPct: number;
  currentValue: number;
  currentLabel: string;
  detail: string;
  earnedEur: number;
}

export interface BonusChallengeEvaluated extends BonusChallengeItem {
  status: BoardGoalStatus;
  progressPct: number;
  currentValue: number;
  currentLabel: string;
  detail: string;
  earnedEur: number;
}

export interface ClubSeasonGoalsRecord {
  teamId: string;
  teamName: string;
  comp: string;
  season: string;
  tier: ClubGoalTier;
  tierLabel: string;
  leagueLabel: string;
  startBudget: number;
  penaltyBaseEur: number;
  floorBudgetEur: number;
  zeroGoalsCutEur: number;
  zeroGoalsCutPct: number; // 50%
  zeroBonusCutEur: number;
  zeroBonusCutPct: number; // 15%
  goals: BoardGoalItem[];
  bonusGoals: BonusChallengeItem[];
  createdAt: string;
  updatedAt: string;
  settled?: {
    settledAt: string;
    completedCount: number;
    totalGoals: number;
    bonusCompletedCount: number;
    bonusTotalGoals: number;
    deltaEur: number;
    bonusEur: number;
    mainBonusEur: number;
    extraBonusEur: number;
    cutEur: number;
    mainCutEur: number;
    extraCutEur: number;
    penaltyBaseEur: number;
    trustScore: number;
    verdictLabel: string;
    byAdmin?: boolean;
  } | null;
}

export interface BoardGoalsContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  compName: (id: string) => string;
  table: (comp: string) => any[];
  seasonFx: () => any[];
  needClub: any;
  admin: any;
  fail: (res: Response, msg: string, code?: number) => void;
  uid: () => string;
  getFinesSummary: (tid: string) => any;
  getFanRatingSummary?: (tid: string) => any;
  getAwaySummary?: (tid: string) => any;
  getBulkSummaries?: (seasonOverride?: string) => {
    finesByTeam?: Map<string, any>;
    fanByTeam?: Map<string, any>;
    awayByTeam?: Map<string, any>;
  };
  getInitialBudgetForTeam: (t: any) => number;
  tg?: (text: string) => void;
}

export interface BoardGoalsBatchCache {
  seasonFxList: any[];
  fxByTeam: Map<string, any[]>;
  tableByComp: Map<string, any[]>;
  finesByTeam?: Map<string, any>;
  fanByTeam?: Map<string, any>;
  awayByTeam?: Map<string, any>;
  dirty?: boolean;
}

function createBoardGoalsBatchCache(ctx: BoardGoalsContext, seasonOverride?: string): BoardGoalsBatchCache {
  const seasonFxList = ctx.seasonFx() || [];
  const fxByTeam = new Map<string, any[]>();
  for (const f of seasonFxList) {
    if (!f) continue;
    if (f.home) {
      let arr = fxByTeam.get(f.home);
      if (!arr) {
        arr = [];
        fxByTeam.set(f.home, arr);
      }
      arr.push(f);
    }
    if (f.away && f.away !== f.home) {
      let arr = fxByTeam.get(f.away);
      if (!arr) {
        arr = [];
        fxByTeam.set(f.away, arr);
      }
      arr.push(f);
    }
  }
  const bulk = ctx.getBulkSummaries ? ctx.getBulkSummaries(seasonOverride) : {};
  return {
    seasonFxList,
    fxByTeam,
    tableByComp: new Map<string, any[]>(),
    finesByTeam: bulk?.finesByTeam,
    fanByTeam: bulk?.fanByTeam,
    awayByTeam: bulk?.awayByTeam,
    dirty: false,
  };
}

export const MIN_CLUB_BUDGET_FLOORS: Record<string, number> = {
  "Зенит": 45_000_000,
  "Спартак": 30_000_000,
  "Динамо Москва": 18_000_000,
  "Краснодар": 15_000_000,
  "ЦСКА": 10_500_000,
  "Рубин": 5_000_000,
  "Локомотив": 3_900_000,
  "Балтика": 3_600_000,
  "Родина": 3_000_000,
  "Ахмат": 3_000_000,
  "Ростов": 3_000_000,
  "Акрон": 2_500_000,
  "Крылья Советов": 2_000_000,
  "Оренбург": 2_000_000,
  "Динамо Махачкала": 1_700_000,
  "Факел": 1_200_000,
};

const MAIN_ZERO_CUT_PCT = 50;
const BONUS_ZERO_CUT_PCT = 15;
const BONUS_COUNT_PER_CLUB = 3;

const DEFAULT_BONUS_POOL: BonusChallengePoolTemplate[] = [
  { key: "derby_unbeaten", icon: "🔥", name: "Король дерби", categoryTag: "Матчи", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Не проиграть ни одного дерби за сезон." },
  { key: "home_fortress", icon: "🏟️", name: "Домашняя крепость", categoryTag: "Матчи", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Не допустить лишних поражений на своём поле в чемпионате." },
  { key: "clean_sheets", icon: "🧤", name: "Бетон у ворот", categoryTag: "Оборона", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Провести необходимое число сухих матчей в чемпионате." },
  { key: "attack_show", icon: "⚽", name: "Забивное шоу", categoryTag: "Атака", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Преодолеть планку результативности в чемпионате." },
  { key: "big_win", icon: "💥", name: "Разгром на табло", categoryTag: "Атака", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Одержать крупную победу с разницей в 3 и более мячей." },
  { key: "comeback_spirit", icon: "💪", name: "Железный характер", categoryTag: "Характер", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Уступая после 1-го тайма, переломить матч и не проиграть." },
  { key: "away_warrior", icon: "🚀", name: "Гроза выездов", categoryTag: "Матчи", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Стабильно набирать очки на чужих полях в чемпионате." },
  { key: "zero_fines", icon: "🕊️", name: "Ни одного скандала", categoryTag: "Дисциплина", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Провести сезон с нулём штрафов КДК." },
  { key: "community_heart", icon: "🤝", name: "Любимец города", categoryTag: "Общество", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Провести социальные активности в разделе «Общество»." },
  { key: "community_rating", icon: "🌟", name: "Народное признание", categoryTag: "Общество", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Поднять и удержать народный рейтинг клуба в «Обществе»." },
  { key: "away_logistics", icon: "✈️", name: "Образцовые выезды", categoryTag: "Организация", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Организовывать логистику на выездные матчи без срывов." },
  { key: "motm_stars", icon: "⭐", name: "Яркие лидеры", categoryTag: "Состав", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Игроки клуба должны регулярно забирать награду «Игрок матча»." },
  { key: "solid_defense", icon: "🛡️", name: "Крепкий тыл", categoryTag: "Оборона", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Удержать количество пропущенных мячей ниже заданного лимита." },
  { key: "win_count", icon: "📈", name: "Поступательный ход", categoryTag: "Матчи", active: true, tiers: ["top", "mid", "survival"], descriptionTpl: "Одержать целевое число побед в чемпионате." },
];

const CUP_STAGE_LABELS: Record<number, string> = {
  0: "Вылет до группы",
  1: "Групповой этап / ранняя стадия",
  2: "1/8 финала / плей-офф",
  3: "1/4 финала",
  4: "Полуфинал",
  5: "Финал",
  6: "Победа в Кубке",
};

function roundEurNice(v: number, step = 10_000): number {
  const n = Math.max(0, Number(v) || 0);
  if (n <= 0) return 0;
  return Math.max(step, Math.round(n / step) * step);
}

function formatEur(v: number): string {
  const abs = Math.abs(Math.round(Number(v) || 0));
  return (v < 0 ? "-€" : "€") + abs.toLocaleString("ru-RU");
}

function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function getLeagueGroup(comp: string): "rpl" | "fnl" | "2la" | "2lb" | "media" | "other" {
  const c = String(comp || "").toLowerCase();
  if (c === "rpl") return "rpl";
  if (c === "fnl") return "fnl";
  if (c === "2la_gold" || c === "2la_silver" || c.startsWith("2la")) return "2la";
  if (c.startsWith("2lb")) return "2lb";
  if (c.startsWith("media")) return "media";
  return "other";
}

function getLeagueLabel(comp: string, compNameFn: (id: string) => string): string {
  const c = String(comp || "").toLowerCase();
  if (c === "rpl") return "РПЛ";
  if (c === "fnl") return "ФНЛ (Первая лига)";
  if (c === "2la_gold") return "Вторая лига А (Золото)";
  if (c === "2la_silver") return "Вторая лига А (Серебро)";
  if (c.startsWith("2lb")) return "Вторая лига Б";
  if (c.startsWith("media")) return "Медиалига";
  return compNameFn(comp) || comp || "Лига";
}

function getFloorBudgetForTeam(t: any, getInitialBudgetForTeam: (t: any) => number): number {
  const name = String(t?.name || "").trim();
  if (MIN_CLUB_BUDGET_FLOORS[name] !== undefined) return MIN_CLUB_BUDGET_FLOORS[name];
  const init = Number(getInitialBudgetForTeam(t) || 0);
  if (init > 0) return Math.round(init);
  return String(t?.comp || "").toLowerCase() === "fnl" ? 1_000_000 : 500_000;
}

function computePenaltyBase(t: any, startBudget: number, getInitialBudgetForTeam: (t: any) => number): {
  floorBudgetEur: number;
  penaltyBaseEur: number;
  zeroGoalsCutEur: number;
  zeroBonusCutEur: number;
} {
  const floorBudgetEur = getFloorBudgetForTeam(t, getInitialBudgetForTeam);
  const penaltyBaseEur = Math.max(floorBudgetEur, Math.round(Math.max(0, startBudget)));
  const zeroGoalsCutEur = Math.round((penaltyBaseEur * MAIN_ZERO_CUT_PCT) / 100);
  const zeroBonusCutEur = Math.round((penaltyBaseEur * BONUS_ZERO_CUT_PCT) / 100);
  return { floorBudgetEur, penaltyBaseEur, zeroGoalsCutEur, zeroBonusCutEur };
}

function ensureBonusPool(db: any): BonusChallengePoolTemplate[] {
  if (!Array.isArray(db.boardGoalsPool) || db.boardGoalsPool.length === 0) {
    db.boardGoalsPool = DEFAULT_BONUS_POOL.map((x) => ({ ...x, tiers: [...x.tiers] }));
  } else {
    // Sync any newly added templates without removing admin customizations
    const have = new Set(db.boardGoalsPool.map((x: any) => x?.key));
    for (const tpl of DEFAULT_BONUS_POOL) {
      if (!have.has(tpl.key)) db.boardGoalsPool.push({ ...tpl, tiers: [...tpl.tiers] });
    }
  }
  return db.boardGoalsPool as BonusChallengePoolTemplate[];
}

function resolveClubTier(db: any, t: any, getInitialBudgetForTeam: (t: any) => number): {
  tier: ClubGoalTier;
  tierLabel: string;
  leagueGroup: ReturnType<typeof getLeagueGroup>;
  teamCount: number;
  baseBudget: number;
} {
  const comp = String(t?.comp || "rpl").toLowerCase();
  const leagueGroup = getLeagueGroup(comp);
  const peers = (Array.isArray(db.teams) ? db.teams : []).filter((x: any) => String(x?.comp || "").toLowerCase() === comp);
  const teamCount = Math.max(peers.length, leagueGroup === "fnl" ? 18 : leagueGroup === "rpl" ? 16 : 12);
  const floorBudget = getFloorBudgetForTeam(t, getInitialBudgetForTeam);
  const baseBudget = Math.max(floorBudget, Math.max(0, Number(t?.budget || 0)));

  if (leagueGroup === "rpl") {
    if (floorBudget >= 9_500_000) return { tier: "top", tierLabel: "Топ-клуб", leagueGroup, teamCount, baseBudget };
    if (floorBudget >= 2_400_000) return { tier: "mid", tierLabel: "Середняк", leagueGroup, teamCount, baseBudget };
    return { tier: "survival", tierLabel: "Борьба за выживание", leagueGroup, teamCount, baseBudget };
  }

  const sortedBudgets = peers
    .map((x: any) => Math.max(getFloorBudgetForTeam(x, getInitialBudgetForTeam), Number(x?.budget || 0)))
    .sort((a: number, b: number) => b - a);
  const myRank = sortedBudgets.findIndex((b: number) => baseBudget >= b);
  const pctRank = peers.length > 1 && myRank >= 0 ? myRank / peers.length : 0.5;

  if (peers.length >= 6) {
    if (sortedBudgets[0] === sortedBudgets[sortedBudgets.length - 1]) {
      const h = hashStr(`${t?.id || t?.name || ""}:tier`) % 100;
      if (h < 28) return { tier: "top", tierLabel: "Претендент на повышение", leagueGroup, teamCount, baseBudget };
      if (h < 72) return { tier: "mid", tierLabel: "Крепкий середняк", leagueGroup, teamCount, baseBudget };
      return { tier: "survival", tierLabel: "Сохранение прописки", leagueGroup, teamCount, baseBudget };
    }
    if (pctRank <= 0.28) return { tier: "top", tierLabel: "Претендент", leagueGroup, teamCount, baseBudget };
    if (pctRank <= 0.72) return { tier: "mid", tierLabel: "Середняк", leagueGroup, teamCount, baseBudget };
    return { tier: "survival", tierLabel: "Выживание", leagueGroup, teamCount, baseBudget };
  }

  return { tier: "mid", tierLabel: "Середняк", leagueGroup, teamCount, baseBudget };
}

function getSymbolicBonusReward(leagueGroup: ReturnType<typeof getLeagueGroup>, tier: ClubGoalTier, seed: number): number {
  const jitter = (seed % 3); // 0, 1, 2
  if (leagueGroup === "rpl") {
    if (tier === "top") return [40_000, 55_000, 70_000][jitter];
    if (tier === "mid") return [20_000, 30_000, 40_000][jitter];
    return [15_000, 20_000, 25_000][jitter];
  }
  if (leagueGroup === "fnl") {
    if (tier === "top") return [12_000, 15_000, 20_000][jitter];
    if (tier === "mid") return [8_000, 10_000, 15_000][jitter];
    return [6_000, 8_000, 10_000][jitter];
  }
  if (leagueGroup === "2la") return [4_000, 6_000, 8_000][jitter];
  return [2_000, 4_000, 5_000][jitter];
}

function buildBonusChallengeItem(
  tpl: BonusChallengePoolTemplate,
  leagueGroup: ReturnType<typeof getLeagueGroup>,
  tier: ClubGoalTier,
  teamCount: number,
  seed: number
): BonusChallengeItem {
  const expectedMatches = Math.max(12, (teamCount - 1) * 2);
  const homeMatches = Math.round(expectedMatches / 2);
  const scale = expectedMatches / 30;
  const rewardEur = getSymbolicBonusReward(leagueGroup, tier, seed);

  switch (tpl.key) {
    case "derby_unbeaten":
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Король дерби",
        description: "Не проиграть ни одного дерби в текущем сезоне.",
        rewardEur,
        targetValue: 0,
        targetLabel: "0 поражений в дерби",
      };
    case "home_fortress": {
      const maxLoss = tier === "top" ? Math.max(1, Math.round(2 * scale)) : tier === "mid" ? Math.max(2, Math.round(4 * scale)) : Math.max(3, Math.round(5 * scale));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Домашняя крепость",
        description: `Проиграть не более ${maxLoss} домашних матчей за весь чемпионат (${homeMatches} игр).`,
        rewardEur,
        targetValue: maxLoss,
        targetLabel: `≤ ${maxLoss} пор. дома`,
      };
    }
    case "clean_sheets": {
      const target = Math.max(3, Math.round((tier === "top" ? 9 : tier === "mid" ? 6 : 4) * scale));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Бетон у ворот",
        description: `Отыграть на ноль минимум в ${target} матчах чемпионата.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} сухих матчей`,
      };
    }
    case "attack_show": {
      const target = Math.max(12, Math.round((tier === "top" ? 44 : tier === "mid" ? 32 : 24) * scale));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Забивное шоу",
        description: `Забить не менее ${target} голов за чемпионат.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} голов`,
      };
    }
    case "big_win": {
      const target = tier === "top" ? 2 : 1;
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Разгром на табло",
        description: `Одержать минимум ${target} ${target === 1 ? "победу" : "победы"} с разницей в 3 и более мяча.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} разгром(а)`,
      };
    }
    case "comeback_spirit":
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Железный характер",
        description: "Хотя бы 1 раз уступать после 1-го тайма, но в итоге не проиграть матч.",
        rewardEur,
        targetValue: 1,
        targetLabel: "≥ 1 камбэк",
      };
    case "away_warrior": {
      const target = Math.max(6, Math.round((tier === "top" ? 22 : tier === "mid" ? 14 : 9) * scale));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Гроза выездов",
        description: `Набрать минимум ${target} очков в гостевых матчах чемпионата.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} очк. в гостях`,
      };
    }
    case "zero_fines":
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Ни одного скандала",
        description: "Пройти весь сезон без единого штрафа КДК.",
        rewardEur,
        targetValue: 0,
        targetLabel: "0 штрафов КДК",
      };
    case "community_heart": {
      const target = tier === "top" ? 3 : 2;
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Любимец города",
        description: `Провести минимум ${target} социальные акции в разделе «Общество».`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} акций`,
      };
    }
    case "community_rating": {
      const target = tier === "top" ? 48 : tier === "mid" ? 44 : 40;
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Народное признание",
        description: `Поднять народный рейтинг клуба в «Обществе» до ${target}+ баллов.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} баллов`,
      };
    }
    case "away_logistics": {
      const target = Math.max(3, Math.round(homeMatches * 0.6));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Образцовые выезды",
        description: `Организовать выездную логистику минимум на ${target} матчей без брошенных поездок.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} орг. выездов`,
      };
    }
    case "motm_stars": {
      const target = Math.max(3, Math.round((tier === "top" ? 10 : tier === "mid" ? 6 : 4) * scale));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Яркие лидеры",
        description: `Футболисты клуба должны получить минимум ${target} наград «Игрок матча» (MOTM).`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} MOTM`,
      };
    }
    case "solid_defense": {
      const target = Math.max(14, Math.round((tier === "top" ? 26 : tier === "mid" ? 36 : 44) * scale));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Крепкий тыл",
        description: `Пропустить не более ${target} голов за чемпионат.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≤ ${target} пропущенных`,
      };
    }
    case "win_count":
    default: {
      const target = Math.max(4, Math.round((tier === "top" ? 15 : tier === "mid" ? 10 : 7) * scale));
      return {
        id: `bonus_${tpl.key}`,
        key: tpl.key,
        icon: tpl.icon,
        title: "Поступательный ход",
        description: `Одержать минимум ${target} побед в чемпионате.`,
        rewardEur,
        targetValue: target,
        targetLabel: `≥ ${target} побед`,
      };
    }
  }
}

function pickRotatingBonusChallenges(
  db: any,
  seasonFxList: any[],
  t: any,
  season: string,
  leagueGroup: ReturnType<typeof getLeagueGroup>,
  tier: ClubGoalTier,
  teamCount: number
): BonusChallengeItem[] {
  const pool = ensureBonusPool(db).filter((tpl) => tpl.active && (!tpl.tiers?.length || tpl.tiers.includes(tier)));
  const allSeasons = db.boardGoals && typeof db.boardGoals === "object" ? db.boardGoals : {};

  // Collect keys already used by THIS club in previous seasons (avoid repeating next season!)
  const clubPrevKeys = new Set<string>();
  for (const [sKey, bucket] of Object.entries<any>(allSeasons)) {
    if (sKey === season) continue;
    const prevRec: ClubSeasonGoalsRecord | undefined = bucket?.[t.id];
    for (const bg of prevRec?.bonusGoals || []) {
      if (bg?.key) clubPrevKeys.add(bg.key);
    }
  }

  // Count how many times each key is already used across the same league THIS season (so clubs get varied challenges!)
  const leagueUsage: Record<string, number> = {};
  const curBucket = allSeasons[season] || {};
  for (const [tid, rec] of Object.entries<any>(curBucket)) {
    if (tid === t.id || String(rec?.comp || "") !== String(t.comp || "")) continue;
    for (const bg of rec?.bonusGoals || []) {
      if (bg?.key) leagueUsage[bg.key] = (leagueUsage[bg.key] || 0) + 1;
    }
  }

  // Check if club actually has any derby fixtures in the season
  const hasDerby = seasonFxList.some((f: any) => f?.derby && (f.home === t.id || f.away === t.id));
  const candidates = pool.filter((tpl) => {
    if (tpl.key === "derby_unbeaten" && !hasDerby) return false;
    return true;
  });

  // Sort deterministically by: not used by this club last season, lowest usage in league this season, deterministic hash
  const scored = candidates.map((tpl) => {
    const usedPrev = clubPrevKeys.has(tpl.key) ? 1 : 0;
    const usedLeague = leagueUsage[tpl.key] || 0;
    const rnd = hashStr(`${season}:${t.id}:${tpl.key}`) % 1000;
    return { tpl, usedPrev, usedLeague, rnd };
  });

  scored.sort((a, b) =>
    a.usedPrev - b.usedPrev ||
    a.usedLeague - b.usedLeague ||
    a.rnd - b.rnd
  );

  // Pick diverse categories first (avoid 2 from same categoryTag if possible)
  const picked: BonusChallengePoolTemplate[] = [];
  const usedTags = new Set<string>();
  for (const item of scored) {
    if (picked.length >= BONUS_COUNT_PER_CLUB) break;
    if (!usedTags.has(item.tpl.categoryTag)) {
      picked.push(item.tpl);
      usedTags.add(item.tpl.categoryTag);
    }
  }
  for (const item of scored) {
    if (picked.length >= BONUS_COUNT_PER_CLUB) break;
    if (!picked.some((p) => p.key === item.tpl.key)) picked.push(item.tpl);
  }

  return picked.map((tpl, idx) =>
    buildBonusChallengeItem(tpl, leagueGroup, tier, teamCount, hashStr(`${season}:${t.id}:${tpl.key}:${idx}`))
  );
}

function buildPresetGoals(
  db: any,
  seasonFxList: any[],
  t: any,
  season: string,
  compNameFn: (id: string) => string,
  getInitialBudgetForTeam: (t: any) => number
): ClubSeasonGoalsRecord {
  const { tier, tierLabel, leagueGroup, teamCount, baseBudget } = resolveClubTier(db, t, getInitialBudgetForTeam);
  const startBudget = Math.round(Number(t?.budget || 0));
  const { floorBudgetEur, penaltyBaseEur, zeroGoalsCutEur, zeroBonusCutEur } = computePenaltyBase(t, startBudget, getInitialBudgetForTeam);
  const refBudget = penaltyBaseEur;
  const nowIso = new Date().toISOString();

  // Calibrated modest rewards per league & club tier
  let leagueTarget = Math.min(teamCount, 8);
  let leagueReward = 150_000;
  let cupTargetStage = 2;
  let cupReward = 100_000;
  let minBudgetKeep = Math.round(refBudget * 0.85);
  let financeReward = 90_000;
  let fairPlayTarget = 86;
  let maxFines = 3;
  let fairPlayReward = 70_000;
  let roundStep = 10_000;

  if (leagueGroup === "rpl") {
    roundStep = 10_000;
    if (tier === "top") {
      leagueTarget = floorBudgetEur >= 25_000_000 ? 3 : 4;
      leagueReward = floorBudgetEur >= 25_000_000 ? 700_000 : 520_000;
      cupTargetStage = 4;
      cupReward = floorBudgetEur >= 25_000_000 ? 480_000 : 380_000;
      minBudgetKeep = Math.round(refBudget * 0.80);
      financeReward = floorBudgetEur >= 25_000_000 ? 320_000 : 250_000;
      fairPlayTarget = 88;
      maxFines = 3;
      fairPlayReward = floorBudgetEur >= 25_000_000 ? 220_000 : 180_000;
    } else if (tier === "mid") {
      leagueTarget = baseBudget >= 4_500_000 ? 7 : 9;
      leagueReward = baseBudget >= 4_500_000 ? 260_000 : 210_000;
      cupTargetStage = 3;
      cupReward = baseBudget >= 4_500_000 ? 200_000 : 160_000;
      minBudgetKeep = Math.round(refBudget * 0.85);
      financeReward = baseBudget >= 4_500_000 ? 140_000 : 110_000;
      fairPlayTarget = 86;
      maxFines = 3;
      fairPlayReward = 100_000;
    } else {
      leagueTarget = Math.min(teamCount - 2, 13);
      leagueReward = 170_000;
      cupTargetStage = 2;
      cupReward = 120_000;
      minBudgetKeep = Math.round(refBudget * 0.85);
      financeReward = 90_000;
      fairPlayTarget = 84;
      maxFines = 4;
      fairPlayReward = 70_000;
    }
  } else if (leagueGroup === "fnl") {
    roundStep = 5_000;
    if (tier === "top") {
      leagueTarget = 4;
      leagueReward = 130_000;
      cupTargetStage = 2;
      cupReward = 85_000;
      minBudgetKeep = Math.round(refBudget * 0.85);
      financeReward = 55_000;
      fairPlayTarget = 88;
      maxFines = 3;
      fairPlayReward = 45_000;
    } else if (tier === "mid") {
      leagueTarget = Math.min(teamCount, 10);
      leagueReward = 80_000;
      cupTargetStage = 1;
      cupReward = 55_000;
      minBudgetKeep = Math.round(refBudget * 0.85);
      financeReward = 40_000;
      fairPlayTarget = 86;
      maxFines = 3;
      fairPlayReward = 35_000;
    } else {
      leagueTarget = Math.max(10, teamCount - 3);
      leagueReward = 65_000;
      cupTargetStage = 1;
      cupReward = 40_000;
      minBudgetKeep = Math.round(refBudget * 0.80);
      financeReward = 30_000;
      fairPlayTarget = 84;
      maxFines = 4;
      fairPlayReward = 25_000;
    }
  } else if (leagueGroup === "2la") {
    roundStep = 5_000;
    if (tier === "top") {
      leagueTarget = 3;
      leagueReward = 55_000;
      cupTargetStage = 2;
      cupReward = 35_000;
      minBudgetKeep = Math.round(refBudget * 0.85);
      financeReward = 25_000;
      fairPlayTarget = 86;
      maxFines = 3;
      fairPlayReward = 20_000;
    } else if (tier === "mid") {
      leagueTarget = Math.min(teamCount, 6);
      leagueReward = 40_000;
      cupTargetStage = 1;
      cupReward = 25_000;
      minBudgetKeep = Math.round(refBudget * 0.85);
      financeReward = 20_000;
      fairPlayTarget = 85;
      maxFines = 3;
      fairPlayReward = 15_000;
    } else {
      leagueTarget = Math.max(6, teamCount - 2);
      leagueReward = 30_000;
      cupTargetStage = 1;
      cupReward = 20_000;
      minBudgetKeep = Math.round(refBudget * 0.80);
      financeReward = 15_000;
      fairPlayTarget = 84;
      maxFines = 4;
      fairPlayReward = 15_000;
    }
  } else {
    roundStep = 5_000;
    leagueTarget = tier === "top" ? 3 : tier === "mid" ? Math.min(teamCount, 7) : Math.max(7, teamCount - 3);
    leagueReward = tier === "top" ? 35_000 : tier === "mid" ? 25_000 : 20_000;
    cupTargetStage = 1;
    cupReward = tier === "top" ? 20_000 : 15_000;
    minBudgetKeep = Math.round(refBudget * 0.80);
    financeReward = 15_000;
    fairPlayTarget = 84;
    maxFines = 4;
    fairPlayReward = 10_000;
  }

  minBudgetKeep = Math.max(0, roundEurNice(minBudgetKeep, roundStep));

  const goals: BoardGoalItem[] = [
    {
      id: "league_place",
      category: "league_place",
      title: leagueTarget <= 3 ? `Попасть в топ-${leagueTarget}` : leagueTarget >= teamCount - 2 ? `Избежать вылета (не ниже ${leagueTarget}-го места)` : `Финишировать в топ-${leagueTarget}`,
      description: `Итоговое место в таблице лиги по завершении сезона ${season}.`,
      rewardEur: roundEurNice(leagueReward, roundStep),
      targetValue: leagueTarget,
      targetLabel: `Не ниже ${leagueTarget}-го места`,
    },
    {
      id: "cup_stage",
      category: "cup_stage",
      title: cupTargetStage === 1
        ? "Пройти старт Кубка России"
        : `Дойти до: ${CUP_STAGE_LABELS[cupTargetStage] || "Плей-офф"}`,
      description: "Минимальная стадия выступления команды в FONBET Кубке России в текущем сезоне.",
      rewardEur: roundEurNice(cupReward, roundStep),
      targetValue: cupTargetStage,
      targetStage: cupTargetStage,
      targetLabel: CUP_STAGE_LABELS[cupTargetStage] || "Плей-офф",
    },
    {
      id: "finance_balance",
      category: "finance_balance",
      title: minBudgetKeep > 0 ? `Удержать бюджет от ${formatEur(minBudgetKeep)}` : "Закончить сезон в плюсе",
      description: "Финансовая устойчивость клуба: грамотное управление трансферами, премиями и выездами.",
      rewardEur: roundEurNice(financeReward, roundStep),
      targetValue: minBudgetKeep,
      targetLabel: minBudgetKeep > 0 ? `≥ ${formatEur(minBudgetKeep)}` : "≥ €0",
    },
    {
      id: "fair_play",
      category: "fair_play",
      title: `Дисциплина: Фэйр-плэй ≥ ${fairPlayTarget}`,
      description: `Поддерживать рейтинг честной игры и не набрать больше ${maxFines} штрафов КДК за сезон.`,
      rewardEur: roundEurNice(fairPlayReward, roundStep),
      targetValue: fairPlayTarget,
      targetExtra: maxFines,
      targetLabel: `≥ ${fairPlayTarget} б. и ≤ ${maxFines} шт.`,
    },
  ];

  const bonusGoals = pickRotatingBonusChallenges(db, seasonFxList, t, season, leagueGroup, tier, teamCount);

  return {
    teamId: t.id,
    teamName: t.name,
    comp: String(t.comp || "rpl"),
    season,
    tier,
    tierLabel,
    leagueLabel: getLeagueLabel(String(t.comp || "rpl"), compNameFn),
    startBudget,
    penaltyBaseEur,
    floorBudgetEur,
    zeroGoalsCutEur,
    zeroGoalsCutPct: MAIN_ZERO_CUT_PCT,
    zeroBonusCutEur,
    zeroBonusCutPct: BONUS_ZERO_CUT_PCT,
    goals,
    bonusGoals,
    createdAt: nowIso,
    updatedAt: nowIso,
    settled: null,
  };
}

function ensureStore(db: any, season: string): Record<string, ClubSeasonGoalsRecord> {
  if (!db.boardGoals || typeof db.boardGoals !== "object") db.boardGoals = {};
  if (!db.boardGoals[season] || typeof db.boardGoals[season] !== "object") {
    db.boardGoals[season] = {};
  }
  return db.boardGoals[season];
}

function ensureClubRecord(
  ctx: BoardGoalsContext,
  teamId: string,
  seasonOverride?: string,
  cache?: BoardGoalsBatchCache
): ClubSeasonGoalsRecord | null {
  const db = ctx.getDb();
  const t = ctx.team(teamId);
  if (!t) return null;
  ensureBonusPool(db);
  const season = seasonOverride || ctx.S();
  const bucket = ensureStore(db, season);
  let rec = bucket[teamId];
  let changed = false;

  if (!rec || !Array.isArray(rec.goals) || !rec.goals.length) {
    rec = buildPresetGoals(db, cache?.seasonFxList || ctx.seasonFx() || [], t, season, ctx.compName, ctx.getInitialBudgetForTeam);
    bucket[teamId] = rec;
    changed = true;
  } else {
    // Seamless migration for records created before bonusGoals + 50%/15% floor rule
    const { floorBudgetEur, penaltyBaseEur, zeroGoalsCutEur, zeroBonusCutEur } = computePenaltyBase(
      t,
      rec.startBudget ?? Number(t.budget || 0),
      ctx.getInitialBudgetForTeam
    );
    if (!rec.floorBudgetEur || !rec.penaltyBaseEur || rec.zeroGoalsCutPct !== MAIN_ZERO_CUT_PCT || rec.zeroBonusCutPct !== BONUS_ZERO_CUT_PCT) {
      rec.floorBudgetEur = floorBudgetEur;
      rec.penaltyBaseEur = penaltyBaseEur;
      rec.zeroGoalsCutPct = MAIN_ZERO_CUT_PCT;
      rec.zeroGoalsCutEur = zeroGoalsCutEur;
      rec.zeroBonusCutPct = BONUS_ZERO_CUT_PCT;
      rec.zeroBonusCutEur = zeroBonusCutEur;
      rec.updatedAt = new Date().toISOString();
      changed = true;
    }
    if (!Array.isArray(rec.bonusGoals) || rec.bonusGoals.length === 0) {
      const { tier, leagueGroup, teamCount } = resolveClubTier(db, t, ctx.getInitialBudgetForTeam);
      rec.bonusGoals = pickRotatingBonusChallenges(db, cache?.seasonFxList || ctx.seasonFx() || [], t, season, leagueGroup, tier, teamCount);
      rec.updatedAt = new Date().toISOString();
      changed = true;
    }
  }

  if (changed) {
    if (cache) cache.dirty = true;
    else ctx.save();
  }
  return rec;
}

function detectCupStageForFixture(f: any): number {
  const cp = String(f?.cupPath || "").toLowerCase();
  const stg = String(f?.cupStage || "").toLowerCase();
  const lbl = String(f?.label || f?.stage || "").toLowerCase();
  if (cp === "superfinal" || stg === "superfinal" || /суперфинал/.test(lbl)) return 5;
  if (stg === "final" || stg === "rpl_final" || stg === "regions_final" || /(^|\s)финал(\s|$)/.test(lbl)) return 5;
  if (stg === "semi" || stg === "rpl_semi" || stg === "regions_semi" || /полуфинал|1\/2/.test(lbl)) return 4;
  if (stg === "quarter" || stg === "rpl_quarter" || stg === "regions_quarter" || /1\/4|четвертьфинал/.test(lbl)) return 3;
  if (cp === "rpl_playoff" || /1\/8/.test(lbl) || stg === "r16") return 2;
  if (cp === "rpl_group" || Number(f?.round || 0) <= 6) return 1;
  if (cp === "regions_qual" || Number(f?.qualRound || 0) >= 1) {
    const qr = Number(f?.qualRound || 0);
    if (qr >= 6) return 3;
    if (qr >= 4) return 2;
    return 1;
  }
  return 1;
}

function isClubWinnerOfFixture(f: any, teamId: string): boolean {
  if (!f || f.status !== "done") return false;
  const isHome = f.home === teamId;
  const isAway = f.away === teamId;
  if (!isHome && !isAway) return false;
  const hg = Number(f.hg ?? 0);
  const ag = Number(f.ag ?? 0);
  if (hg !== ag) return isHome ? hg > ag : ag > hg;
  if (f.pen && f.pen.hg != null && f.pen.ag != null) {
    return isHome ? Number(f.pen.hg) > Number(f.pen.ag) : Number(f.pen.ag) > Number(f.pen.hg);
  }
  return false;
}

function computeCupProgress(ctx: BoardGoalsContext, teamId: string, teamFxList?: any[]) {
  const src = teamFxList || (ctx.seasonFx() || []);
  const fxs = src.filter((f: any) =>
    f && f.comp === "cup" && (f.home === teamId || f.away === teamId)
  );
  if (!fxs.length) {
    return { highestStage: 0, hasAnyFixtures: false, hasUpcoming: false, playedCount: 0, wonFinal: false, label: "Кубок ещё не стартовал" };
  }
  let highestStage = 1;
  let wonFinal = false;
  let hasUpcoming = false;
  let playedCount = 0;

  for (const f of fxs) {
    const stg = detectCupStageForFixture(f);
    if (stg > highestStage) highestStage = stg;
    if (f.status === "done") {
      playedCount++;
      const cp = String(f.cupPath || "").toLowerCase();
      const s = String(f.cupStage || "").toLowerCase();
      const lbl = String(f.label || "").toLowerCase();
      if ((cp === "superfinal" || s === "superfinal" || /суперфинал/.test(lbl)) && isClubWinnerOfFixture(f, teamId)) {
        wonFinal = true;
        highestStage = 6;
      }
    } else if (f.status === "scheduled" || f.status === "live" || f.status === "generating") {
      hasUpcoming = true;
    }
  }

  return { highestStage, hasAnyFixtures: true, hasUpcoming, playedCount, wonFinal, label: CUP_STAGE_LABELS[highestStage] || "Групповой этап" };
}

function evaluateBonusGoal(
  g: BonusChallengeItem,
  metrics: {
    comp: string;
    leagueDone: boolean;
    played: number;
    leagueTotalExpected: number;
    myGoalsFor: number;
    myGoalsAgainst: number;
    myWins: number;
    homeLosses: number;
    homePlayed: number;
    cleanSheets: number;
    bigWins: number;
    comebacks: number;
    awayPts: number;
    awayPlayed: number;
    derbyTotal: number;
    derbyPlayed: number;
    derbyLosses: number;
    motmCount: number;
    finesCount: number;
    fanScore: number;
    fanActions: number;
    awayOrganized: number;
    awayUnplanned: number;
  }
): BonusChallengeEvaluated {
  const mk = (
    status: BoardGoalStatus,
    progressPct: number,
    currentValue: number,
    currentLabel: string,
    detail: string
  ): BonusChallengeEvaluated => ({
    ...g,
    status,
    progressPct: Math.max(0, Math.min(100, Math.round(progressPct))),
    currentValue,
    currentLabel,
    detail,
    earnedEur: status === "completed" ? g.rewardEur : 0,
  });

  switch (g.key) {
    case "derby_unbeaten": {
      if (metrics.derbyTotal === 0) {
        return mk("on_track", 0, 0, "Нет дерби в календаре", "Ждём назначения дерби или завершения сезона.");
      }
      if (metrics.derbyLosses > 0) {
        return mk("failed", 0, metrics.derbyLosses, `${metrics.derbyLosses} пор. в дерби`, `Проиграно ${metrics.derbyLosses} дерби из ${metrics.derbyPlayed} сыгранных.`);
      }
      if (metrics.derbyPlayed >= metrics.derbyTotal || metrics.leagueDone) {
        return mk("completed", 100, 0, `0 пор. (${metrics.derbyPlayed}/${metrics.derbyTotal})`, "Ни одного поражения в дерби за сезон!");
      }
      return mk("on_track", (metrics.derbyPlayed / metrics.derbyTotal) * 100, 0, `0 пор. (${metrics.derbyPlayed}/${metrics.derbyTotal})`, `Пока без поражений в дерби! Осталось ${metrics.derbyTotal - metrics.derbyPlayed}.`);
    }
    case "home_fortress": {
      const maxLoss = Math.max(0, Number(g.targetValue || 2));
      if (metrics.homeLosses > maxLoss) {
        return mk("failed", 30, metrics.homeLosses, `${metrics.homeLosses} пор. дома`, `Превышен лимит домашних поражений (${metrics.homeLosses} из ${maxLoss}).`);
      }
      if (metrics.leagueDone) {
        return mk("completed", 100, metrics.homeLosses, `${metrics.homeLosses} пор. дома`, `Крепость устояла: ${metrics.homeLosses} пор. из макс. ${maxLoss}.`);
      }
      const pct = metrics.homePlayed > 0 ? Math.min(95, (metrics.homePlayed / Math.max(1, metrics.leagueTotalExpected / 2)) * 100) : 0;
      return mk(metrics.homeLosses === maxLoss ? "at_risk" : "on_track", pct, metrics.homeLosses, `${metrics.homeLosses}/${maxLoss} пор. дома`, `Домашних игр сыграно: ${metrics.homePlayed}.`);
    }
    case "clean_sheets": {
      const target = Math.max(1, Number(g.targetValue || 5));
      const done = metrics.cleanSheets >= target;
      const pct = (metrics.cleanSheets / target) * 100;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : pct >= 40 ? "on_track" : "at_risk",
        pct,
        metrics.cleanSheets,
        `${metrics.cleanSheets} / ${target}`,
        done ? "Задача выполнена досрочно!" : `Сыграно на ноль: ${metrics.cleanSheets} из ${target}.`
      );
    }
    case "attack_show": {
      const target = Math.max(1, Number(g.targetValue || 30));
      const done = metrics.myGoalsFor >= target;
      const pct = (metrics.myGoalsFor / target) * 100;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : "on_track",
        pct,
        metrics.myGoalsFor,
        `${metrics.myGoalsFor} / ${target} голов`,
        done ? `Планка ${target} голов пробита!` : `Осталось забить ${target - metrics.myGoalsFor} голов.`
      );
    }
    case "big_win": {
      const target = Math.max(1, Number(g.targetValue || 1));
      const done = metrics.bigWins >= target;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : "at_risk",
        (metrics.bigWins / target) * 100,
        metrics.bigWins,
        `${metrics.bigWins} / ${target}`,
        done ? "Крупная победа в активе!" : `Нужна победа с разницей 3+ мяча (${metrics.bigWins}/${target}).`
      );
    }
    case "comeback_spirit": {
      const target = Math.max(1, Number(g.targetValue || 1));
      const done = metrics.comebacks >= target;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : "at_risk",
        (metrics.comebacks / target) * 100,
        metrics.comebacks,
        `${metrics.comebacks} / ${target}`,
        done ? "Команда показала железный характер!" : "Отыграться после 1-го тайма и не проиграть."
      );
    }
    case "away_warrior": {
      const target = Math.max(1, Number(g.targetValue || 12));
      const done = metrics.awayPts >= target;
      const pct = (metrics.awayPts / target) * 100;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : "on_track",
        pct,
        metrics.awayPts,
        `${metrics.awayPts} / ${target} очк.`,
        done ? `Выездная цель перевыполнена (${metrics.awayPts} очк.)!` : `Сыграно в гостях: ${metrics.awayPlayed}.`
      );
    }
    case "zero_fines": {
      if (metrics.finesCount > 0) {
        return mk("failed", 0, metrics.finesCount, `${metrics.finesCount} штраф(ов)`, "Получен штраф КДК — бонус за чистый сезон потерян.");
      }
      if (metrics.leagueDone) {
        return mk("completed", 100, 0, "0 штрафов", "Безупречный сезон без единого штрафа КДК!");
      }
      return mk("on_track", Math.max(15, (metrics.played / Math.max(1, metrics.leagueTotalExpected)) * 100), 0, "0 штрафов", "Пока чисто — держите дисциплину до конца сезона!");
    }
    case "community_heart": {
      const target = Math.max(1, Number(g.targetValue || 2));
      const done = metrics.fanActions >= target;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : metrics.fanActions > 0 ? "on_track" : "at_risk",
        (metrics.fanActions / target) * 100,
        metrics.fanActions,
        `${metrics.fanActions} / ${target} акций`,
        done ? "Клуб активно помогает городу!" : `Проведите ещё ${target - metrics.fanActions} акций в разделе «Общество».`
      );
    }
    case "community_rating": {
      const target = Math.max(10, Number(g.targetValue || 45));
      const done = metrics.fanScore >= target;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : "at_risk",
        (metrics.fanScore / target) * 100,
        metrics.fanScore,
        `${metrics.fanScore} / ${target} б.`,
        done ? `Народный рейтинг достиг цели (${metrics.fanScore})!` : `Повышайте рейтинг в разделе «Общество» (+${target - metrics.fanScore} б.).`
      );
    }
    case "away_logistics": {
      const target = Math.max(1, Number(g.targetValue || 4));
      const done = metrics.awayOrganized >= target && metrics.awayUnplanned === 0;
      if (metrics.awayOrganized >= target && metrics.awayUnplanned > 0 && metrics.leagueDone) {
        return mk("failed", 70, metrics.awayOrganized, `${metrics.awayOrganized} орг. · ${metrics.awayUnplanned} проп.`, "Есть брошенные выезды без организации.");
      }
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : metrics.awayUnplanned > 0 ? "at_risk" : "on_track",
        (metrics.awayOrganized / target) * 100,
        metrics.awayOrganized,
        `${metrics.awayOrganized} / ${target} орг.`,
        done ? "Все выезды организованы на отлично!" : `Без организации сейчас: ${metrics.awayUnplanned} выезд(ов).`
      );
    }
    case "motm_stars": {
      const target = Math.max(1, Number(g.targetValue || 5));
      const done = metrics.motmCount >= target;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : "on_track",
        (metrics.motmCount / target) * 100,
        metrics.motmCount,
        `${metrics.motmCount} / ${target} MOTM`,
        done ? "Лидеры клуба доминируют в лиге!" : `Собрано наград «Игрок матча»: ${metrics.motmCount} из ${target}.`
      );
    }
    case "solid_defense": {
      const maxGa = Math.max(1, Number(g.targetValue || 30));
      if (metrics.myGoalsAgainst > maxGa) {
        return mk("failed", 25, metrics.myGoalsAgainst, `${metrics.myGoalsAgainst} / ${maxGa} гола`, `Пропущено больше лимита (${metrics.myGoalsAgainst} > ${maxGa}).`);
      }
      if (metrics.leagueDone) {
        return mk("completed", 100, metrics.myGoalsAgainst, `${metrics.myGoalsAgainst} / ${maxGa} гола`, "Оборона справилась с задачей!");
      }
      const pct = metrics.played > 0 ? Math.min(95, (metrics.played / Math.max(1, metrics.leagueTotalExpected)) * 100) : 0;
      return mk("on_track", pct, metrics.myGoalsAgainst, `${metrics.myGoalsAgainst} / ${maxGa} гола`, `Запас прочности: ${maxGa - metrics.myGoalsAgainst} гола.`);
    }
    case "win_count":
    default: {
      const target = Math.max(1, Number(g.targetValue || 10));
      const done = metrics.myWins >= target;
      return mk(
        done ? "completed" : metrics.leagueDone ? "failed" : "on_track",
        (metrics.myWins / target) * 100,
        metrics.myWins,
        `${metrics.myWins} / ${target} побед`,
        done ? "План по победам выполнен!" : `Осталось выиграть ${target - metrics.myWins} матчей.`
      );
    }
  }
}

export function evaluateClubBoardGoals(
  ctx: BoardGoalsContext,
  teamId: string,
  seasonOverride?: string,
  cache?: BoardGoalsBatchCache
): {
  record: ClubSeasonGoalsRecord;
  goals: BoardGoalEvaluated[];
  bonusGoals: BonusChallengeEvaluated[];
  summary: {
    completedCount: number;
    onTrackCount: number;
    atRiskCount: number;
    failedCount: number;
    totalGoals: number;
    bonusCompletedCount: number;
    bonusOnTrackCount: number;
    bonusAtRiskCount: number;
    bonusFailedCount: number;
    bonusTotalGoals: number;
    trustScore: number;
    trustLabel: string;
    trustTone: "good" | "ok" | "warn" | "bad";
    projectedBonusEur: number;
    projectedMainBonusEur: number;
    projectedExtraBonusEur: number;
    maxBonusEur: number;
    maxMainBonusEur: number;
    maxExtraBonusEur: number;
    projectedMainCutEur: number;
    projectedExtraCutEur: number;
    projectedCutEur: number;
    projectedDeltaEur: number;
    penaltyBaseEur: number;
    floorBudgetEur: number;
    leaguePlayed: number;
    leagueTotalExpected: number;
    seasonProgressPct: number;
    seasonCompleted: boolean;
  };
} | null {
  const rec = ensureClubRecord(ctx, teamId, seasonOverride, cache);
  const t = ctx.team(teamId);
  if (!rec || !t) return null;

  const comp = String(t.comp || rec.comp || "rpl");
  let standings: any[];
  if (cache) {
    let cachedTbl = cache.tableByComp.get(comp);
    if (!cachedTbl) {
      cachedTbl = ctx.table(comp) || [];
      cache.tableByComp.set(comp, cachedTbl);
    }
    standings = cachedTbl;
  } else {
    standings = ctx.table(comp) || [];
  }
  const totalTeams = Math.max(standings.length, 2);
  const myIdx = standings.findIndex((r: any) => r.id === teamId);
  const myRow = myIdx >= 0 ? standings[myIdx] : null;
  const place = myIdx >= 0 ? myIdx + 1 : 0;
  const played = Number(myRow?.p || 0);
  const myGoalsFor = Number(myRow?.gf || 0);
  const myGoalsAgainst = Number(myRow?.ga || 0);
  const myWins = Number(myRow?.w || 0);

  const allTeamFx = cache ? (cache.fxByTeam.get(teamId) || []) : (ctx.seasonFx() || []);
  const leagueFixtures = allTeamFx.filter((f: any) => f && f.comp === comp && (f.home === teamId || f.away === teamId));
  const leagueTotalExpected = Math.max(leagueFixtures.length, played, (totalTeams - 1) * 2);
  const leagueDone = leagueFixtures.length > 0 && leagueFixtures.every((f: any) => f.status === "done");
  const seasonProgressPct = leagueTotalExpected > 0 ? Math.min(100, Math.round((played / leagueTotalExpected) * 100)) : 0;

  // Compute detailed metrics for bonus challenges from real fixtures
  let homeLosses = 0;
  let homePlayed = 0;
  let cleanSheets = 0;
  let bigWins = 0;
  let comebacks = 0;
  let awayPts = 0;
  let awayPlayed = 0;
  let derbyTotal = 0;
  let derbyPlayed = 0;
  let derbyLosses = 0;
  let motmCount = 0;

  for (const f of allTeamFx) {
    if (!f || (f.home !== teamId && f.away !== teamId)) continue;
    const isHome = f.home === teamId;
    const isLeague = f.comp === comp;
    if (f.derby && isLeague) derbyTotal++;
    if (f.status !== "done") continue;
    const gf = isHome ? Number(f.hg ?? 0) : Number(f.ag ?? 0);
    const ga = isHome ? Number(f.ag ?? 0) : Number(f.hg ?? 0);
    if (f.motm?.teamId === teamId) motmCount++;

    if (isLeague) {
      if (isHome) {
        homePlayed++;
        if (gf < ga) homeLosses++;
      } else {
        awayPlayed++;
        if (gf > ga) awayPts += 3;
        else if (gf === ga) awayPts += 1;
      }
      if (ga === 0) cleanSheets++;
      if (gf - ga >= 3) bigWins++;
      if (f.derby) {
        derbyPlayed++;
        if (gf < ga) derbyLosses++;
      }
      if (Array.isArray(f.ht) && f.ht.length >= 2) {
        const htMy = isHome ? Number(f.ht[0]) : Number(f.ht[1]);
        const htOpp = isHome ? Number(f.ht[1]) : Number(f.ht[0]);
        if (htMy < htOpp && gf >= ga) comebacks++;
      }
    }
  }

  const cupInfo = computeCupProgress(ctx, teamId, allTeamFx);
  const curBudget = Math.round(Number(t.budget || 0));
  const fines = (cache?.finesByTeam ? cache.finesByTeam.get(teamId) : ctx.getFinesSummary(teamId)) || { fairPlayScore: 100, finesCount: 0, totalFinedEur: 0 };
  const fpScore = Number(fines.fairPlayScore ?? 100);
  const finesCount = Number(fines.finesCount ?? 0);
  const fan = cache?.fanByTeam
    ? (cache.fanByTeam.get(teamId) || null)
    : (ctx.getFanRatingSummary ? ctx.getFanRatingSummary(teamId) : null);
  const fanScore = Number(fan?.score ?? 35);
  const fanActions = Number(fan?.stats?.totalActions ?? 0);
  const awaySum = cache?.awayByTeam
    ? (cache.awayByTeam.get(teamId) || { unplannedCount: 0, byFixtureId: {} })
    : (ctx.getAwaySummary ? ctx.getAwaySummary(teamId) : null);
  const awayUnplanned = Number(awaySum?.unplannedCount ?? 0);
  const awayOrganized = awaySum?.byFixtureId
    ? Object.values<any>(awaySum.byFixtureId).filter((x) => x && x.organized).length
    : 0;

  const evaluatedMain: BoardGoalEvaluated[] = rec.goals.map((g) => {
    if (g.category === "league_place") {
      const target = Math.max(1, Math.min(totalTeams, Number(g.targetValue || 8)));
      if (played === 0 || place === 0) {
        return { ...g, status: "on_track", progressPct: 0, currentValue: 0, currentLabel: "Сезон ещё не стартовал", detail: `Ожидается финиш не ниже ${target}-го места из ${totalTeams}.`, earnedEur: 0 };
      }
      const okNow = place <= target;
      const status: BoardGoalStatus = leagueDone ? (okNow ? "completed" : "failed") : (okNow ? "on_track" : "at_risk");
      return {
        ...g,
        status,
        progressPct: okNow ? 100 : Math.max(10, Math.min(95, Math.round((target / place) * 100))),
        currentValue: place,
        currentLabel: `${place}-е место из ${totalTeams}`,
        detail: leagueDone
          ? (okNow ? `Выполнено: итоговое ${place}-е место (${myRow?.pts || 0} очк.)` : `Не выполнено: финиш на ${place}-м месте (цель: не ниже ${target}-го)`)
          : (okNow ? `В зоне выполнения · сыграно ${played}/${leagueTotalExpected} матчей` : `Нужно подняться на ${place - target} поз. (сыграно ${played}/${leagueTotalExpected})`),
        earnedEur: status === "completed" ? g.rewardEur : 0,
      };
    }
    if (g.category === "cup_stage") {
      const targetStage = Math.max(1, Math.min(6, Number(g.targetStage ?? g.targetValue ?? 2)));
      if (!cupInfo.hasAnyFixtures) {
        return { ...g, status: "on_track", progressPct: 0, currentValue: 0, currentLabel: "Ждём старт Кубка", detail: `Цель: ${CUP_STAGE_LABELS[targetStage] || g.targetLabel}.`, earnedEur: 0 };
      }
      const reached = cupInfo.highestStage >= targetStage;
      const status: BoardGoalStatus = reached ? "completed" : (cupInfo.hasUpcoming ? (cupInfo.highestStage + 1 >= targetStage ? "on_track" : "at_risk") : "failed");
      return {
        ...g,
        status,
        progressPct: reached ? 100 : Math.min(92, Math.round((cupInfo.highestStage / Math.max(1, targetStage)) * 100)),
        currentValue: cupInfo.highestStage,
        currentLabel: cupInfo.label,
        detail: reached
          ? `Цель выполнена — команда достигла стадии «${cupInfo.label}».`
          : (cupInfo.hasUpcoming ? `В борьбе · осталось пройти ${targetStage - cupInfo.highestStage} ст.` : `Команда выбыла на стадии «${cupInfo.label}» (цель: ${CUP_STAGE_LABELS[targetStage]}).`),
        earnedEur: status === "completed" ? g.rewardEur : 0,
      };
    }
    if (g.category === "finance_balance") {
      const targetMin = Math.max(0, Number(g.targetValue || 0));
      const okNow = curBudget >= targetMin;
      const status: BoardGoalStatus = leagueDone ? (okNow ? "completed" : "failed") : (okNow ? "on_track" : "at_risk");
      const diff = curBudget - targetMin;
      return {
        ...g,
        status,
        progressPct: targetMin > 0 ? Math.max(0, Math.min(100, Math.round((Math.max(0, curBudget) / targetMin) * 100))) : (curBudget >= 0 ? 100 : 0),
        currentValue: curBudget,
        currentLabel: formatEur(curBudget),
        detail: okNow ? `Запас ${formatEur(diff)} сверх порога ${formatEur(targetMin)}` : `Не хватает ${formatEur(Math.abs(diff))} до целевого порога`,
        earnedEur: status === "completed" ? g.rewardEur : 0,
      };
    }
    // fair_play
    const targetFp = Math.max(0, Number(g.targetValue ?? 86));
    const maxFines = Math.max(0, Number(g.targetExtra ?? 3));
    const okFp = fpScore >= targetFp && finesCount <= maxFines;
    const hardFailed = finesCount > maxFines;
    const status: BoardGoalStatus = leagueDone ? (okFp ? "completed" : "failed") : (hardFailed ? "failed" : okFp ? "on_track" : "at_risk");
    const fpRatio = targetFp > 0 ? Math.min(100, Math.round((fpScore / targetFp) * 100)) : 100;
    return {
      ...g,
      status,
      progressPct: hardFailed ? Math.min(60, fpRatio) : Math.max(0, fpRatio),
      currentValue: fpScore,
      currentLabel: `${fpScore} б. · ${finesCount}/${maxFines} шт.`,
      detail: hardFailed
        ? `Превышен лимит штрафов КДК (${finesCount} из допустимых ${maxFines})`
        : okFp ? `Дисциплина в норме (${fpScore} ≥ ${targetFp}, штрафов: ${finesCount}/${maxFines})` : `Нужно подтянуть Фэйр-плэй до ${targetFp} (сейчас ${fpScore})`,
      earnedEur: status === "completed" ? g.rewardEur : 0,
    };
  });

  const bonusMetrics = {
    comp,
    leagueDone,
    played,
    leagueTotalExpected,
    myGoalsFor,
    myGoalsAgainst,
    myWins,
    homeLosses,
    homePlayed,
    cleanSheets,
    bigWins,
    comebacks,
    awayPts,
    awayPlayed,
    derbyTotal,
    derbyPlayed,
    derbyLosses,
    motmCount,
    finesCount,
    fanScore,
    fanActions,
    awayOrganized,
    awayUnplanned,
  };

  const evaluatedBonus: BonusChallengeEvaluated[] = (rec.bonusGoals || []).map((bg) => evaluateBonusGoal(bg, bonusMetrics));

  const completedCount = evaluatedMain.filter((x) => x.status === "completed").length;
  const onTrackCount = evaluatedMain.filter((x) => x.status === "on_track").length;
  const atRiskCount = evaluatedMain.filter((x) => x.status === "at_risk").length;
  const failedCount = evaluatedMain.filter((x) => x.status === "failed").length;
  const totalGoals = evaluatedMain.length || 4;

  const bonusCompletedCount = evaluatedBonus.filter((x) => x.status === "completed").length;
  const bonusOnTrackCount = evaluatedBonus.filter((x) => x.status === "on_track").length;
  const bonusAtRiskCount = evaluatedBonus.filter((x) => x.status === "at_risk").length;
  const bonusFailedCount = evaluatedBonus.filter((x) => x.status === "failed").length;
  const bonusTotalGoals = evaluatedBonus.length || 0;

  const maxMainBonusEur = evaluatedMain.reduce((s, x) => s + x.rewardEur, 0);
  const maxExtraBonusEur = evaluatedBonus.reduce((s, x) => s + x.rewardEur, 0);
  const maxBonusEur = maxMainBonusEur + maxExtraBonusEur;

  const projectedMainPassed = evaluatedMain.filter((x) => x.status === "completed" || (!leagueDone && x.status === "on_track"));
  const projectedExtraPassed = evaluatedBonus.filter((x) => x.status === "completed" || (!leagueDone && x.status === "on_track"));

  const projectedMainBonusEur = projectedMainPassed.reduce((s, x) => s + x.rewardEur, 0);
  const projectedExtraBonusEur = projectedExtraPassed.reduce((s, x) => s + x.rewardEur, 0);
  const projectedBonusEur = projectedMainBonusEur + projectedExtraBonusEur;

  // Strict penalty rules: 0 main -> -50% of penaltyBaseEur; 0 bonus -> -15% of penaltyBaseEur
  const projectedMainCutEur = projectedMainPassed.length === 0 ? rec.zeroGoalsCutEur : 0;
  const projectedExtraCutEur = bonusTotalGoals > 0 && projectedExtraPassed.length === 0 ? rec.zeroBonusCutEur : 0;
  const projectedCutEur = projectedMainCutEur + projectedExtraCutEur;
  const projectedDeltaEur = projectedBonusEur - projectedCutEur;

  const mainScore = (completedCount * 20 + onTrackCount * 14 + atRiskCount * 6) * (4 / totalGoals);
  const bonusScore = bonusTotalGoals > 0
    ? (bonusCompletedCount * 20 + bonusOnTrackCount * 13 + bonusAtRiskCount * 5) / bonusTotalGoals
    : 10;
  const trustScore = Math.max(5, Math.min(100, Math.round(mainScore + bonusScore)));
  const trustLabel =
    trustScore >= 75 ? "Высокое доверие Совета" :
    trustScore >= 52 ? "Рабочее доверие" :
    trustScore >= 30 ? "Вопросы к гендиректору" :
    "Критически — угроза урезания";
  const trustTone: "good" | "ok" | "warn" | "bad" =
    trustScore >= 75 ? "good" :
    trustScore >= 52 ? "ok" :
    trustScore >= 30 ? "warn" :
    "bad";

  return {
    record: rec,
    goals: evaluatedMain,
    bonusGoals: evaluatedBonus,
    summary: {
      completedCount,
      onTrackCount,
      atRiskCount,
      failedCount,
      totalGoals,
      bonusCompletedCount,
      bonusOnTrackCount,
      bonusAtRiskCount,
      bonusFailedCount,
      bonusTotalGoals,
      trustScore,
      trustLabel,
      trustTone,
      projectedBonusEur,
      projectedMainBonusEur,
      projectedExtraBonusEur,
      maxBonusEur,
      maxMainBonusEur,
      maxExtraBonusEur,
      projectedMainCutEur,
      projectedExtraCutEur,
      projectedCutEur,
      projectedDeltaEur,
      penaltyBaseEur: rec.penaltyBaseEur,
      floorBudgetEur: rec.floorBudgetEur,
      leaguePlayed: played,
      leagueTotalExpected,
      seasonProgressPct,
      seasonCompleted: leagueDone,
    },
  };
}

export function getClubBoardGoalsSummary(ctx: BoardGoalsContext, teamId: string) {
  const ev = evaluateClubBoardGoals(ctx, teamId);
  if (!ev) return null;
  const history = getClubBoardHistory(ctx.getDb(), teamId);
  return { ...ev, history };
}

function getClubBoardHistory(db: any, teamId: string) {
  const all = db.boardGoals && typeof db.boardGoals === "object" ? db.boardGoals : {};
  const list: any[] = [];
  for (const [season, bucket] of Object.entries<any>(all)) {
    const rec: ClubSeasonGoalsRecord | undefined = bucket?.[teamId];
    if (rec?.settled) {
      list.push({
        season,
        leagueLabel: rec.leagueLabel,
        tierLabel: rec.tierLabel,
        ...rec.settled,
      });
    }
  }
  return list.sort((a, b) => String(b.settledAt || "").localeCompare(String(a.settledAt || "")));
}

export function settleClubBoardGoals(
  ctx: BoardGoalsContext,
  teamId: string,
  opts: { season?: string; force?: boolean; byAdmin?: boolean } = {}
): { ok: boolean; alreadySettled?: boolean; message: string; result?: any } {
  const db = ctx.getDb();
  const season = opts.season || ctx.S();
  const ev = evaluateClubBoardGoals(ctx, teamId, season);
  const t = ctx.team(teamId);
  if (!ev || !t) return { ok: false, message: "Клуб не найден" };

  if (ev.record.settled && !opts.force) {
    return { ok: false, alreadySettled: true, message: `Итоги сезона ${season} для «${t.name}» уже подведены` };
  }

  const passedMain = ev.goals.filter((g) => g.status === "completed" || (!ev.summary.seasonCompleted && g.status === "on_track"));
  const passedBonus = ev.bonusGoals.filter((g) => g.status === "completed" || (!ev.summary.seasonCompleted && g.status === "on_track"));

  const completedCount = passedMain.length;
  const totalGoals = ev.goals.length;
  const bonusCompletedCount = passedBonus.length;
  const bonusTotalGoals = ev.bonusGoals.length;

  const mainBonusEur = passedMain.reduce((s, g) => s + g.rewardEur, 0);
  const extraBonusEur = passedBonus.reduce((s, g) => s + g.rewardEur, 0);
  const bonusEur = mainBonusEur + extraBonusEur;

  const mainCutEur = completedCount === 0 ? ev.record.zeroGoalsCutEur : 0;
  const extraCutEur = bonusTotalGoals > 0 && bonusCompletedCount === 0 ? ev.record.zeroBonusCutEur : 0;
  const cutEur = mainCutEur + extraCutEur;

  const deltaEur = bonusEur - cutEur;

  const prevBudget = Math.round(Number(t.budget || 0));
  t.budget = prevBudget + deltaEur;
  const nowIso = new Date().toISOString();

  if (!Array.isArray(db.budgetHistory)) db.budgetHistory = [];
  if (bonusEur > 0) {
    db.budgetHistory.push({
      id: ctx.uid(),
      teamId: t.id,
      teamName: t.name,
      amount: bonusEur,
      prevBudget,
      newBudget: prevBudget + bonusEur,
      type: "board_goals_bonus",
      typeLabel: "Премия Совета директоров",
      description: `Сезон ${season}: основные ${completedCount}/${totalGoals} (+${formatEur(mainBonusEur)}), доп. вызовы ${bonusCompletedCount}/${bonusTotalGoals} (+${formatEur(extraBonusEur)})`,
      date: nowIso,
      byAdmin: !!opts.byAdmin,
    });
  }
  if (cutEur > 0) {
    const reasons: string[] = [];
    if (mainCutEur > 0) reasons.push(`0/${totalGoals} осн. (−50% = −${formatEur(mainCutEur)})`);
    if (extraCutEur > 0) reasons.push(`0/${bonusTotalGoals} доп. (−15% = −${formatEur(extraCutEur)})`);
    db.budgetHistory.push({
      id: ctx.uid(),
      teamId: t.id,
      teamName: t.name,
      amount: -cutEur,
      prevBudget: prevBudget + bonusEur,
      newBudget: t.budget,
      type: "board_goals_cut",
      typeLabel: "Урезание бюджета Советом",
      description: `Сезон ${season} (база ${formatEur(ev.record.penaltyBaseEur)}): ${reasons.join(", ")}`,
      date: nowIso,
      byAdmin: !!opts.byAdmin,
    });
  }

  const verdictLabel =
    cutEur === 0 && completedCount === totalGoals && bonusCompletedCount === bonusTotalGoals
      ? "Идеальный сезон — выполнены все задачи и вызовы!"
      : cutEur === 0 && completedCount >= 3
        ? "Успешный сезон — Совет доволен"
        : cutEur === 0
          ? "Минимум выполнен — премии зачислены без штрафов"
          : mainCutEur > 0 && extraCutEur > 0
            ? "Полный провал: 0 основных (−50%) и 0 доп. (−15%)"
            : mainCutEur > 0
              ? "Провал основных задач (−50% от базы бюджета)"
              : "Провал доп. вызовов (−15% от базы бюджета)";

  ev.record.settled = {
    settledAt: nowIso,
    completedCount,
    totalGoals,
    bonusCompletedCount,
    bonusTotalGoals,
    deltaEur,
    bonusEur,
    mainBonusEur,
    extraBonusEur,
    cutEur,
    mainCutEur,
    extraCutEur,
    penaltyBaseEur: ev.record.penaltyBaseEur,
    trustScore: ev.summary.trustScore,
    verdictLabel,
    byAdmin: !!opts.byAdmin,
  };
  ev.record.updatedAt = nowIso;

  if (!Array.isArray(db.clubNotifications)) db.clubNotifications = [];
  db.clubNotifications.unshift({
    id: ctx.uid(),
    teamId: t.id,
    title: deltaEur >= 0 ? `💼 Итоги Совета: ${formatEur(deltaEur)}` : `⚠️ Совет урезал бюджет: ${formatEur(deltaEur)}`,
    message: `${verdictLabel}. Осн.: ${completedCount}/${totalGoals}, доп.: ${bonusCompletedCount}/${bonusTotalGoals}.`,
    date: nowIso,
    read: false,
    type: "board_goals",
  });
  if (db.clubNotifications.length > 500) db.clubNotifications = db.clubNotifications.slice(0, 500);

  ctx.save();
  return {
    ok: true,
    message: `«${t.name}»: осн. ${completedCount}/${totalGoals}, доп. ${bonusCompletedCount}/${bonusTotalGoals}, итог ${deltaEur >= 0 ? "+" : ""}${formatEur(deltaEur)}`,
    result: ev.record.settled,
  };
}

export function registerBoardGoalsRoutes(app: Express, ctx: BoardGoalsContext) {
  app.get("/api/club/board-goals", ctx.needClub, (req: any, res: Response) => {
    try {
      const data = getClubBoardGoalsSummary(ctx, req.tid);
      if (!data) return ctx.fail(res, "Клуб не найден", 404);
      res.json({ ok: 1, ...data });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки целей Совета директоров", 500);
    }
  });

  app.get("/api/admin/board-goals", ctx.admin, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const pool = ensureBonusPool(db);
      const season = String(req.query?.season || ctx.S());
      const compFilter = String(req.query?.comp || "all").toLowerCase();
      const teams = (Array.isArray(db.teams) ? db.teams : []).filter((t: any) => {
        if (compFilter === "all") return true;
        if (compFilter === "2la") return getLeagueGroup(t.comp) === "2la";
        if (compFilter === "other") return ["2lb", "media", "other"].includes(getLeagueGroup(t.comp));
        return String(t.comp || "").toLowerCase() === compFilter;
      });
      const cache = createBoardGoalsBatchCache(ctx, season);
      const rows = teams.map((t: any) => {
        const ev = evaluateClubBoardGoals(ctx, t.id, season, cache);
        if (!ev) return null;
        return {
          teamId: t.id,
          teamName: t.name,
          teamLogo: ctx.teamLogo(t.id),
          comp: t.comp,
          leagueLabel: ev.record.leagueLabel,
          tier: ev.record.tier,
          tierLabel: ev.record.tierLabel,
          budget: Math.round(Number(t.budget || 0)),
          penaltyBaseEur: ev.record.penaltyBaseEur,
          floorBudgetEur: ev.record.floorBudgetEur,
          zeroGoalsCutEur: ev.record.zeroGoalsCutEur,
          zeroGoalsCutPct: ev.record.zeroGoalsCutPct,
          zeroBonusCutEur: ev.record.zeroBonusCutEur,
          zeroBonusCutPct: ev.record.zeroBonusCutPct,
          settled: ev.record.settled,
          summary: ev.summary,
          goals: ev.goals,
          bonusGoals: ev.bonusGoals,
        };
      }).filter(Boolean);
      if (cache.dirty) ctx.save();

      res.json({ ok: 1, season, rows, pool });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка загрузки целей клубов", 500);
    }
  });

  app.post("/api/admin/board-goals/update", ctx.admin, (req: any, res: Response) => {
    try {
      const { teamId, season, zeroGoalsCutEur, zeroBonusCutEur, goals, bonusGoals } = req.body || {};
      if (!teamId) return ctx.fail(res, "Не указан клуб");
      const targetSeason = String(season || ctx.S());
      const rec = ensureClubRecord(ctx, String(teamId), targetSeason);
      if (!rec) return ctx.fail(res, "Клуб не найден", 404);

      if (zeroGoalsCutEur != null && Number.isFinite(Number(zeroGoalsCutEur))) {
        rec.zeroGoalsCutEur = Math.max(0, Math.round(Number(zeroGoalsCutEur)));
      }
      if (zeroBonusCutEur != null && Number.isFinite(Number(zeroBonusCutEur))) {
        rec.zeroBonusCutEur = Math.max(0, Math.round(Number(zeroBonusCutEur)));
      }
      if (Array.isArray(goals)) {
        for (const patch of goals) {
          const item = rec.goals.find((g) => g.id === patch?.id);
          if (!item) continue;
          if (patch.rewardEur != null && Number.isFinite(Number(patch.rewardEur))) item.rewardEur = Math.max(0, Math.round(Number(patch.rewardEur)));
          if (patch.targetValue != null && Number.isFinite(Number(patch.targetValue))) {
            item.targetValue = Math.max(0, Math.round(Number(patch.targetValue)));
            if (item.category === "cup_stage") {
              item.targetStage = Math.max(1, Math.min(6, item.targetValue));
              item.targetLabel = CUP_STAGE_LABELS[item.targetStage] || item.targetLabel;
              item.title = item.targetStage === 1 ? "Пройти старт Кубка России" : `Дойти до: ${CUP_STAGE_LABELS[item.targetStage]}`;
            } else if (item.category === "league_place") {
              item.targetLabel = `Не ниже ${item.targetValue}-го места`;
              item.title = item.targetValue <= 3 ? `Попасть в топ-${item.targetValue}` : `Финишировать в топ-${item.targetValue}`;
            } else if (item.category === "finance_balance") {
              item.targetLabel = item.targetValue > 0 ? `≥ ${formatEur(item.targetValue)}` : "≥ €0";
              item.title = item.targetValue > 0 ? `Удержать бюджет от ${formatEur(item.targetValue)}` : "Закончить сезон в плюсе";
            } else if (item.category === "fair_play") {
              item.title = `Дисциплина: Фэйр-плэй ≥ ${item.targetValue}`;
              item.targetLabel = `≥ ${item.targetValue} б. и ≤ ${item.targetExtra ?? 3} шт.`;
            }
          }
          if (item.category === "fair_play" && patch.targetExtra != null && Number.isFinite(Number(patch.targetExtra))) {
            item.targetExtra = Math.max(0, Math.round(Number(patch.targetExtra)));
            item.targetLabel = `≥ ${item.targetValue} б. и ≤ ${item.targetExtra} шт.`;
            item.description = `Поддерживать рейтинг честной игры и не набрать больше ${item.targetExtra} штрафов КДК за сезон.`;
          }
          item.customEdited = true;
        }
      }
      if (Array.isArray(bonusGoals)) {
        for (const patch of bonusGoals) {
          const item = (rec.bonusGoals || []).find((g) => g.id === patch?.id);
          if (!item) continue;
          if (patch.rewardEur != null && Number.isFinite(Number(patch.rewardEur))) item.rewardEur = Math.max(0, Math.round(Number(patch.rewardEur)));
          if (patch.targetValue != null && Number.isFinite(Number(patch.targetValue))) {
            const tv = Math.max(0, Math.round(Number(patch.targetValue)));
            item.targetValue = tv;
            const lblMap: Partial<Record<BonusChallengeKey, string>> = {
              derby_unbeaten: "0 поражений в дерби",
              home_fortress: `≤ ${tv} пор. дома`,
              clean_sheets: `≥ ${tv} сухих матчей`,
              attack_show: `≥ ${tv} голов`,
              big_win: `≥ ${tv} разгром(а)`,
              comeback_spirit: `≥ ${tv} камбэк`,
              away_warrior: `≥ ${tv} очк. в гостях`,
              zero_fines: "0 штрафов КДК",
              community_heart: `≥ ${tv} акций`,
              community_rating: `≥ ${tv} баллов`,
              away_logistics: `≥ ${tv} орг. выездов`,
              motm_stars: `≥ ${tv} MOTM`,
              solid_defense: `≤ ${tv} пропущенных`,
              win_count: `≥ ${tv} побед`,
            };
            if (lblMap[item.key]) item.targetLabel = lblMap[item.key] as string;
          }
          item.customEdited = true;
        }
      }
      rec.updatedAt = new Date().toISOString();
      ctx.save();
      res.json({ ok: 1, ...evaluateClubBoardGoals(ctx, String(teamId), targetSeason) });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка сохранения целей", 500);
    }
  });

  app.post("/api/admin/board-goals/regenerate", ctx.admin, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const { teamId, comp, season } = req.body || {};
      const targetSeason = String(season || ctx.S());
      const bucket = ensureStore(db, targetSeason);
      let count = 0;
      const list = teamId
        ? [ctx.team(String(teamId))].filter(Boolean)
        : (Array.isArray(db.teams) ? db.teams : []).filter((t: any) => {
            if (!comp || comp === "all") return true;
            if (comp === "2la") return getLeagueGroup(t.comp) === "2la";
            if (comp === "other") return ["2lb", "media", "other"].includes(getLeagueGroup(t.comp));
            return String(t.comp || "").toLowerCase() === String(comp).toLowerCase();
          });

      for (const t of list) {
        const oldSettled = bucket[t.id]?.settled || null;
        delete bucket[t.id];
        const fresh = buildPresetGoals(db, ctx.seasonFx() || [], t, targetSeason, ctx.compName, ctx.getInitialBudgetForTeam);
        fresh.settled = oldSettled;
        bucket[t.id] = fresh;
        count++;
      }
      ctx.save();
      res.json({ ok: 1, count, season: targetSeason });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка пересчёта целей", 500);
    }
  });

  app.post("/api/admin/board-goals/settle", ctx.admin, (req: any, res: Response) => {
    try {
      const db = ctx.getDb();
      const { teamId, comp, season, force } = req.body || {};
      const targetSeason = String(season || ctx.S());

      if (teamId) {
        const r = settleClubBoardGoals(ctx, String(teamId), { season: targetSeason, force: !!force, byAdmin: true });
        if (!r.ok) return ctx.fail(res, r.message, r.alreadySettled ? 409 : 400);
        return res.json(r);
      }

      const list = (Array.isArray(db.teams) ? db.teams : []).filter((t: any) => {
        if (!comp || comp === "all") return true;
        if (comp === "2la") return getLeagueGroup(t.comp) === "2la";
        if (comp === "other") return ["2lb", "media", "other"].includes(getLeagueGroup(t.comp));
        return String(t.comp || "").toLowerCase() === String(comp).toLowerCase();
      });
      let settledCount = 0;
      let totalBonus = 0;
      let totalCut = 0;
      for (const t of list) {
        const r = settleClubBoardGoals(ctx, t.id, { season: targetSeason, force: !!force, byAdmin: true });
        if (r.ok && r.result) {
          settledCount++;
          totalBonus += Number(r.result.bonusEur || 0);
          totalCut += Number(r.result.cutEur || 0);
        }
      }
      res.json({
        ok: 1,
        settledCount,
        totalBonus,
        totalCut,
        message: `Подведены итоги для ${settledCount} клубов (премии: +${formatEur(totalBonus)}, урезания: -${formatEur(totalCut)})`,
      });
    } catch (err: any) {
      return ctx.fail(res, err?.message || "Ошибка подведения итогов", 500);
    }
  });
}
