import type { Express, Request, Response } from "express";
import {
  ensureRelationshipsStores,
  handleCoachDismissalForRelationships,
  makeCoachKey,
  normPersonName,
  recordCoachBond,
  recordDirectorBond,
  resolveDirectorIdentity,
  type RelationshipsContext,
} from "./server_relationships.ts";
import {
  buildClubMoraleMap,
  ensureMoraleStores,
  type PlayerMoraleContext,
} from "./server_player_morale.ts";

export interface ClubDramaContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  uid: () => string;
  todayMsk: () => string;
  getCurrentGameDate: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  player: (id: string) => any;
  rosterOf: (tid: string) => any[];
  squadOf: (tid: string) => any[];
  getCoachForTeam: (tid: string) => any;
  ensureTeamHeadStaff?: (tid: string) => any;
  cancelStaffOffersFor?: (staffId: string, reason: string) => void;
  staffSlots?: (tid: string) => any[];
  isClubOwned: (tid: string) => boolean;
  isAvail: (p: any, date?: string, comp?: string | null, tid?: string) => boolean;
  isIntraSquad?: (f: any) => boolean;
  getTableForSeason?: (comp: string, season?: string) => any[];
  ageOfPlayer?: (p: any) => number | null;
  cleanTxt: (v: any, max?: number) => string;
  compName: (id: string) => string;
  esc?: (v: any) => string;
  tg?: (msg: string) => void;
  needClub: (req: Request, res: Response, next: () => void) => void;
  fail: (res: Response, msg: string, code?: number) => void;
  getRelationshipsCtx: () => RelationshipsContext;
}

export type CoachPressureStatus = "calm" | "shaken" | "brink" | "resigned";
export type ConflictAxis = "player_coach" | "coach_director" | "player_director";
export type ConflictSeverity = "simmering" | "open" | "critical";

export type ResignReasonCategory =
  | "losing_streak"
  | "winless_slump"
  | "dressing_room"
  | "director_clash"
  | "squad_selloff"
  | "burnout"
  | "heavy_humiliation"
  | "ultimatum_failed";

export interface CoachPressureBreakdown {
  lossStreakPts: number;
  winlessPts: number;
  heavyLossPts: number;
  expectationPts: number;
  dressingRoomPts: number;
  directorTensionPts: number;
  sellOffPts: number;
  burnoutPts: number;
  pleaReliefPts: number;
  temperamentMult: number;
  temperamentLabel: string;
}

export interface CoachPressureRecord {
  teamId: string;
  coachKey: string;
  coachId: string;
  coachName: string;
  isInterim: boolean;
  shameScore: number;
  rawScore: number;
  status: CoachPressureStatus;
  lossStreak: number;
  winlessStreak: number;
  matchesManaged?: number;
  heavyLossPoints: number;
  sellOffPoints?: number;
  burnoutPoints?: number;
  recentResults: string[];
  tablePos: number | null;
  expectationPos: number | null;
  pleaUsedForStreak: boolean;
  pleaBonus: number;
  goodDirectorRelation?: boolean;
  primaryTrigger?: ResignReasonCategory | null;
  ultimatum: {
    active: boolean;
    matchesLeft: number;
    targetPoints: number;
    pointsEarned: number;
    issuedAt: string;
    note: string;
  } | null;
  factors: string[];
  breakdown: CoachPressureBreakdown;
  processedFixtureIds: string[];
  lastMatchSummary: string;
  updatedAt: string;
}

export interface CoachDirectorRelation {
  teamId: string;
  coachKey: string;
  coachId: string;
  coachName: string;
  directorKey: string;
  directorName: string;
  trust: number; // 0..100
  tension: number; // 0..100
  reasons: string[];
  lastTalkAt: string | null;
  updatedAt: string;
}

export interface ClubConflictRecord {
  id: string;
  teamId: string;
  axis: ConflictAxis;
  severity: ConflictSeverity;
  tension: number; // 0..100
  title: string;
  summary: string;
  reasonTags: string[];
  coachId?: string | null;
  coachKey?: string | null;
  coachName?: string | null;
  playerId?: string | null;
  playerName?: string | null;
  directorKey?: string | null;
  directorName?: string | null;
  status: "active" | "resolved";
  resolutionLabel?: string;
  resolutionAction?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface ClubScandalRecord {
  id: string;
  teamId: string;
  category:
    | "locker_explosion"
    | "board_rift"
    | "captain_mutiny"
    | "favorite_benched"
    | "discipline_meltdown"
    | "press_leak";
  severity: "moderate" | "major" | "explosive";
  title: string;
  summary: string;
  tags: string[];
  involvedPlayerIds: string[];
  involvedPlayerNames: string[];
  coachName: string;
  directorName: string;
  fixtureId?: string | null;
  matchLabel?: string;
  status: "active" | "resolved";
  resolutionLabel?: string;
  resolutionAction?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface CoachResignationRecord {
  id: string;
  teamId: string;
  teamName: string;
  coachId: string;
  coachKey: string;
  coachName: string;
  type: "voluntary" | "mutual" | "ultimatum_failed";
  reasonCategory?: ResignReasonCategory | "mutual";
  goodDirectorRelation?: boolean;
  directorTrustAtExit?: number;
  shameScore: number;
  lossStreak: number;
  winlessStreak: number;
  reason: string;
  factors: string[];
  date: string;
  gameDate: string;
  createdAt: number;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function isPlaceholderCoach(coach: any): boolean {
  if (!coach) return true;
  const id = String(coach.id || "");
  const nm = normPersonName(coach.name);
  if (!nm || id.startsWith("none_")) return true;
  return /ваканс|не назначен/i.test(nm);
}

function isFieryCharacter(charTxt: string): boolean {
  return /вспыльч|дерзк|упрям|горды|эмоцион|амбициоз|принцип|характер|сложн|требов|резк|неуступ|горяч/i.test(
    charTxt
  );
}

function detectCoachTemperament(coach: any): { mult: number; label: string; kind: "proud" | "strict" | "pragmatic" } {
  const txt = `${coach?.temperament || ""} ${coach?.styleTitle || ""} ${coach?.specialty || ""} ${coach?.bio || ""}`.toLowerCase();
  const rep = Number(coach?.reputation || 60);
  const repBonus = rep >= 80 ? 0.05 : rep <= 40 ? -0.04 : 0;

  if (/вспыльч|эмоцион|горяч|импульс|горды|принцип|страстн|темперамент/i.test(txt)) {
    return {
      kind: "proud",
      mult: +(1.16 + repBonus).toFixed(2),
      label: "Эмоциональный / гордый (остро переживает серии поражений)",
    };
  }
  if (/строг|требоват|жёстк|жестк|диктат|авторит|амбиц|перфекц/i.test(txt)) {
    return {
      kind: "strict",
      mult: +(1.07 + repBonus).toFixed(2),
      label: "Требовательный перфекционист (высокая планка ответственности)",
    };
  }
  if (/спокой|прагмат|уравновеш|хладнокр|выдерж|опытн|мудр|терпел/i.test(txt)) {
    return {
      kind: "pragmatic",
      mult: +(0.86 + repBonus).toFixed(2),
      label: "Спокойный прагматик (держит удар и редко рубит с плеча)",
    };
  }
  return {
    kind: "strict",
    mult: +(1.0 + repBonus).toFixed(2),
    label: "Сбалансированный характер",
  };
}

export function ensureDramaStores(db: any) {
  if (!db || typeof db !== "object") return;
  if (!db.coachPressures || typeof db.coachPressures !== "object" || Array.isArray(db.coachPressures)) {
    db.coachPressures = {};
  }
  if (!db.coachDirectorRelations || typeof db.coachDirectorRelations !== "object" || Array.isArray(db.coachDirectorRelations)) {
    db.coachDirectorRelations = {};
  }
  if (!Array.isArray(db.clubConflicts)) db.clubConflicts = [];
  if (!Array.isArray(db.clubScandals)) db.clubScandals = [];
  if (!Array.isArray(db.coachResignations)) db.coachResignations = [];
}

function resolveClubHeadCoach(ctx: ClubDramaContext, teamId: string): any | null {
  const db = ctx.getDb();
  const fromStaff = Array.isArray(db?.staff)
    ? db.staff.find((s: any) => s && s.teamId === teamId && s.role === "head")
    : null;
  const fromCtx = ctx.getCoachForTeam(teamId);
  if (fromStaff && !isPlaceholderCoach(fromStaff)) {
    const needsMeta =
      !fromStaff.temperament ||
      !fromStaff.styleTitle ||
      !(Number(fromStaff.reputation) > 0);
    if (needsMeta && fromCtx && !isPlaceholderCoach(fromCtx) && normPersonName(fromCtx.name) === normPersonName(fromStaff.name)) {
      return {
        ...fromCtx,
        ...fromStaff,
        reputation: Number(fromStaff.reputation) > 0 ? Number(fromStaff.reputation) : (Number(fromCtx.reputation) || 70),
        temperament: fromStaff.temperament || fromCtx.temperament || "",
        styleTitle: fromStaff.styleTitle || fromCtx.styleTitle || "",
        favoriteFormation: fromStaff.favoriteFormation || fromCtx.favoriteFormation || "",
      };
    }
    return fromStaff;
  }
  if (fromCtx && !isPlaceholderCoach(fromCtx)) return fromCtx;
  return null;
}

function resolveExpectationPos(ctx: ClubDramaContext, teamId: string, comp: string): {
  pos: number | null;
  expectPos: number | null;
  playedLeague: number;
  totalTeams: number;
} {
  if (!comp || !ctx.getTableForSeason) {
    return { pos: null, expectPos: null, playedLeague: 0, totalTeams: 0 };
  }
  const tbl = ctx.getTableForSeason(comp, ctx.S()) || [];
  if (!tbl.length) return { pos: null, expectPos: null, playedLeague: 0, totalTeams: 0 };
  const idx = tbl.findIndex((r: any) => r?.id === teamId || r?.teamId === teamId);
  if (idx === -1) return { pos: null, expectPos: null, playedLeague: 0, totalTeams: tbl.length };

  const db = ctx.getDb();
  const compTeams = (Array.isArray(db?.teams) ? db.teams : []).filter((t: any) => t?.comp === comp);
  const ranked = [...compTeams].sort(
    (a: any, b: any) =>
      Number(b.reputation ?? 60) - Number(a.reputation ?? 60) ||
      Number(b.budget ?? 0) - Number(a.budget ?? 0)
  );
  const expIdx = ranked.findIndex((t: any) => t.id === teamId);
  const row = tbl[idx];
  return {
    pos: idx + 1,
    expectPos: expIdx !== -1 ? expIdx + 1 : Math.ceil(tbl.length / 2),
    playedLeague: Number(row?.p || row?.played || 0),
    totalTeams: tbl.length,
  };
}

export function getOrInitCoachDirectorRelation(ctx: ClubDramaContext, teamId: string): CoachDirectorRelation {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const coach = resolveClubHeadCoach(ctx, teamId);
  const dir = resolveDirectorIdentity(ctx.getRelationshipsCtx(), teamId);
  const coachKey = coach ? makeCoachKey(coach) : "vacant";
  const cur: CoachDirectorRelation | undefined = db.coachDirectorRelations[teamId];

  if (cur && cur.coachKey === coachKey) {
    cur.coachName = coach?.name || cur.coachName || "Тренер не назначен";
    cur.coachId = coach?.id || cur.coachId || "";
    cur.directorKey = dir.directorKey;
    cur.directorName = dir.displayName;
    return cur;
  }

  const fresh: CoachDirectorRelation = {
    teamId,
    coachKey,
    coachId: coach?.id || "",
    coachName: coach?.name || "Тренер не назначен",
    directorKey: dir.directorKey,
    directorName: dir.displayName,
    trust: 66,
    tension: 14,
    reasons: coach ? ["Стартовое рабочее доверие между тренером и руководством"] : [],
    lastTalkAt: null,
    updatedAt: new Date().toISOString(),
  };
  db.coachDirectorRelations[teamId] = fresh;
  return fresh;
}

export function getOrInitCoachPressure(ctx: ClubDramaContext, teamId: string): CoachPressureRecord | null {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const coach = resolveClubHeadCoach(ctx, teamId);
  if (!coach) return null;
  const coachKey = makeCoachKey(coach);
  const cur: CoachPressureRecord | undefined = db.coachPressures[teamId];

  if (cur && cur.coachKey === coachKey && cur.status !== "resigned") {
    cur.coachName = coach.name;
    cur.coachId = coach.id;
    cur.isInterim = Boolean(coach.isInterim);
    cur.matchesManaged ??= 0;
    cur.sellOffPoints ??= 0;
    cur.burnoutPoints ??= 0;
    return cur;
  }

  const temp = detectCoachTemperament(coach);
  const fresh: CoachPressureRecord = {
    teamId,
    coachKey,
    coachId: String(coach.id || ""),
    coachName: String(coach.name || "Главный тренер"),
    isInterim: Boolean(coach.isInterim),
    shameScore: 8,
    rawScore: 8,
    status: "calm",
    lossStreak: 0,
    winlessStreak: 0,
    matchesManaged: 0,
    heavyLossPoints: 0,
    sellOffPoints: 0,
    burnoutPoints: 0,
    recentResults: [],
    tablePos: null,
    expectationPos: null,
    pleaUsedForStreak: false,
    pleaBonus: 0,
    goodDirectorRelation: true,
    primaryTrigger: null,
    ultimatum: null,
    factors: [],
    breakdown: {
      lossStreakPts: 0,
      winlessPts: 0,
      heavyLossPts: 0,
      expectationPts: 0,
      dressingRoomPts: 0,
      directorTensionPts: 0,
      sellOffPts: 0,
      burnoutPts: 0,
      pleaReliefPts: 0,
      temperamentMult: temp.mult,
      temperamentLabel: temp.label,
    },
    processedFixtureIds: [],
    lastMatchSummary: "",
    updatedAt: new Date().toISOString(),
  };
  db.coachPressures[teamId] = fresh;
  return fresh;
}

export function recomputeCoachPressure(ctx: ClubDramaContext, teamId: string): CoachPressureRecord | null {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const coach = resolveClubHeadCoach(ctx, teamId);
  if (!coach) return null;

  const rec = getOrInitCoachPressure(ctx, teamId);
  if (!rec) return null;
  const rel = getOrInitCoachDirectorRelation(ctx, teamId);
  const t = ctx.team(teamId);
  const temp = detectCoachTemperament(coach);

  // 1. Loss streak points (4 losses puts coach on brink; 5 losses is a decisive walkout threshold)
  let lossStreakPts = 0;
  if (rec.lossStreak >= 6) lossStreakPts = 82;
  else if (rec.lossStreak === 5) lossStreakPts = 66;
  else if (rec.lossStreak === 4) lossStreakPts = 44;
  else if (rec.lossStreak === 3) lossStreakPts = 24;
  else if (rec.lossStreak === 2) lossStreakPts = 10;

  // 2. Winless streak surcharge when draws keep masking slump
  let winlessPts = 0;
  if (rec.lossStreak < 2 && rec.winlessStreak >= 8) winlessPts = 36;
  else if (rec.lossStreak < 2 && rec.winlessStreak >= 6) winlessPts = 22;
  else if (rec.lossStreak < 2 && rec.winlessStreak >= 4) winlessPts = 9;
  else if (rec.winlessStreak >= 7 && rec.lossStreak >= 2 && rec.lossStreak <= 3) winlessPts = 14;

  // 3. Heavy defeats embarrassment residue
  const heavyLossPts = clamp(Math.round(rec.heavyLossPoints || 0), 0, 20);

  // 4. Expectation gap from league standings
  const standing = resolveExpectationPos(ctx, teamId, t?.comp || "");
  rec.tablePos = standing.pos;
  rec.expectationPos = standing.expectPos;
  let expectationPts = 0;
  const factors: string[] = [];

  if (rec.lossStreak >= 5) {
    factors.push(`Тяжёлая серия из ${rec.lossStreak} поражений подряд — тренеру стыдно перед раздевалкой и болельщиками`);
  } else if (rec.lossStreak >= 3) {
    factors.push(`Серия из ${rec.lossStreak} поражений подряд усиливает давление`);
  } else if (rec.lossStreak === 2) {
    factors.push(`Два поражения подряд настораживают штаб`);
  } else if (rec.winlessStreak >= 4) {
    factors.push(`Команда не побеждает уже ${rec.winlessStreak} матчей подряд`);
  }

  if (heavyLossPts >= 10) {
    factors.push("Болезненные крупные поражения бьют по профессиональному самолюбию тренера");
  }

  if (standing.playedLeague >= 3 && standing.pos !== null && standing.expectPos !== null) {
    const gap = standing.pos - standing.expectPos;
    if (gap >= 7 || (standing.expectPos <= 5 && standing.pos >= Math.max(11, standing.totalTeams - 4))) {
      expectationPts = 16;
      factors.push(`Провал относительно ожиданий: ${standing.pos}-е место при амбициях на топ-${standing.expectPos}`);
    } else if (gap >= 5) {
      expectationPts = 11;
      factors.push(`Отставание от ожиданий совета (${standing.pos}-е место вместо ~${standing.expectPos}-го)`);
    } else if (gap >= 3) {
      expectationPts = 6;
      factors.push(`Позиция ниже ожидаемой (${standing.pos}-е место)`);
    } else if (gap <= -3) {
      expectationPts = -10;
      factors.push(`Команда идёт выше прогнозов (${standing.pos}-е место), что даёт тренеру кредит доверия`);
    }
  }

  // 5. Dressing-room & player conflicts (can force resignation on full mutiny even without losing streak)
  const activeConflicts = (db.clubConflicts || []).filter((c: any) => c?.teamId === teamId && c.status === "active");
  const activeScandals = (db.clubScandals || []).filter((s: any) => s?.teamId === teamId && s.status === "active");
  const playerCoachList = activeConflicts.filter((cf: any) => cf.axis === "player_coach");
  const criticalPlayerCoachCount = playerCoachList.filter((cf: any) => cf.severity === "critical").length;
  const isDressingRoomMutiny =
    (playerCoachList.length >= 3 && (criticalPlayerCoachCount >= 1 || rec.lossStreak === 0)) ||
    (activeScandals.length >= 2 && rec.lossStreak === 0);

  let dressingRoomPts = 0;
  if (isDressingRoomMutiny) {
    for (const cf of playerCoachList) {
      dressingRoomPts += cf.severity === "critical" ? 18 : 12;
    }
    for (const sc of activeScandals) {
      dressingRoomPts += sc.severity === "explosive" ? 18 : sc.severity === "major" ? 14 : 10;
    }
    dressingRoomPts = clamp(dressingRoomPts, 0, 66);
  } else {
    for (const cf of playerCoachList) {
      dressingRoomPts += cf.severity === "critical" ? 7 : 4;
    }
    for (const sc of activeScandals) {
      dressingRoomPts += sc.severity === "explosive" ? 8 : sc.severity === "major" ? 6 : 4;
    }
    dressingRoomPts = clamp(dressingRoomPts, 0, 12);
  }
  if (isDressingRoomMutiny) {
    factors.push("Тренер фактически потерял контроль над раздевалкой — игроки настроены против штаба");
  } else if (dressingRoomPts >= 8) {
    factors.push("Напряжённая атмосфера и конфликты в раздевалке подтачивают авторитет тренера");
  }

  // 6. Coach <-> Director tension (can spark regardless of results)
  const cdConflicts = activeConflicts.filter((cf: any) => cf.axis === "coach_director");
  const hasCriticalDirectorClash = cdConflicts.some((cf: any) => cf.severity === "critical" || Number(cf.tension || 0) >= 78);
  let directorTensionPts = 0;
  if (rel.trust < 44) {
    directorTensionPts += Math.round((45 - rel.trust) * 0.45);
  }
  if (cdConflicts.length > 0) {
    directorTensionPts += hasCriticalDirectorClash ? 18 : 7;
  }
  directorTensionPts = clamp(directorTensionPts, 0, rel.trust <= 24 || hasCriticalDirectorClash ? 36 : 12);
  if (directorTensionPts >= 18) {
    factors.push("Непримиримые разногласия с генеральным директором делают работу невозможной");
  } else if (directorTensionPts >= 7) {
    factors.push("Трещина в доверии с генеральным директором усиливает желание уйти самому");
  }

  // 7. Squad sell-off / loss of key leaders without reinforcement
  const sellOffPts = clamp(Math.round(rec.sellOffPoints || 0), 0, 32);
  if (sellOffPts >= 18) {
    factors.push("Распродажа ключевых игроков состава лишила тренера опоры на поле");
  } else if (sellOffPts >= 10) {
    factors.push("Уход важных футболистов без равноценной замены тревожит тренерский штаб");
  }

  // 8. Emotional burnout / fatigue over long tenure or intense stress (can happen even with great GM trust)
  const burnoutPts = clamp(Math.round(rec.burnoutPoints || 0), 0, 30);
  if (burnoutPts >= 16) {
    factors.push("Накопилось эмоциональное выгорание и моральная усталость — тренер задумывается о паузе");
  }

  const goodDirectorRelation = rel.trust >= 65 && cdConflicts.length === 0;
  rec.goodDirectorRelation = goodDirectorRelation;

  const interimFactor = rec.isInterim ? 0.65 : 1.0;
  const rawScore =
    lossStreakPts +
    winlessPts +
    heavyLossPts +
    expectationPts +
    dressingRoomPts +
    directorTensionPts +
    sellOffPts +
    burnoutPts;
  const pleaReliefPts = clamp(Math.round(rec.pleaBonus || 0), 0, 35);
  const shameScore = clamp(
    Math.round(Math.max(0, rawScore * temp.mult * interimFactor - pleaReliefPts)),
    0,
    100
  );

  // Identify the strongest concrete driver for exit / brink messaging
  const driverCandidates: Array<{ key: ResignReasonCategory; score: number }> = [
    { key: "losing_streak", score: lossStreakPts },
    { key: "winless_slump", score: winlessPts },
    { key: "heavy_humiliation", score: heavyLossPts },
    { key: "dressing_room", score: isDressingRoomMutiny ? Math.max(dressingRoomPts, 30) : dressingRoomPts },
    { key: "director_clash", score: directorTensionPts },
    { key: "squad_selloff", score: sellOffPts },
    { key: "burnout", score: burnoutPts },
  ];
  driverCandidates.sort((a, b) => b.score - a.score);
  const topDriver = driverCandidates[0] && driverCandidates[0].score > 0 ? driverCandidates[0].key : null;
  rec.primaryTrigger = topDriver;

  if (goodDirectorRelation && shameScore >= 45) {
    factors.push(`С гендиректором сохраняются отличные отношения (${rel.trust}/100) — вопрос ухода не связан с конфликтом с руководством`);
  }

  rec.rawScore = Math.round(rawScore);
  rec.shameScore = shameScore;
  rec.factors = factors.slice(0, 6);
  rec.breakdown = {
    lossStreakPts,
    winlessPts,
    heavyLossPts,
    expectationPts,
    dressingRoomPts,
    directorTensionPts,
    sellOffPts,
    burnoutPts,
    pleaReliefPts,
    temperamentMult: temp.mult,
    temperamentLabel: temp.label,
  };

  if (rec.status !== "resigned") {
    if (shameScore >= 70) rec.status = "brink";
    else if (shameScore >= 45) rec.status = "shaken";
    else rec.status = "calm";
  }
  rec.updatedAt = new Date().toISOString();
  return rec;
}

function adjustCoachDirectorTrust(
  ctx: ClubDramaContext,
  teamId: string,
  trustDelta: number,
  tensionDelta: number,
  reason: string
): CoachDirectorRelation {
  const rel = getOrInitCoachDirectorRelation(ctx, teamId);
  rel.trust = clamp(Math.round(rel.trust + trustDelta), 0, 100);
  rel.tension = clamp(Math.round(rel.tension + tensionDelta), 0, 100);
  if (reason) {
    rel.reasons = [reason, ...(rel.reasons || []).filter((x) => x !== reason)].slice(0, 4);
  }
  rel.updatedAt = new Date().toISOString();
  return rel;
}

function pushNotification(db: any, uid: () => string, payload: any) {
  if (!Array.isArray(db.clubNotifications)) db.clubNotifications = [];
  db.clubNotifications.unshift({
    id: uid(),
    createdAt: Date.now(),
    date: new Date().toISOString(),
    read: false,
    ...payload,
  });
  if (db.clubNotifications.length > 500) db.clubNotifications.length = 500;
}

function upsertConflict(
  ctx: ClubDramaContext,
  params: {
    teamId: string;
    axis: ConflictAxis;
    playerId?: string | null;
    playerName?: string | null;
    coach?: any;
    director?: { directorKey: string; displayName: string };
    tensionDelta: number;
    minTensionToOpen?: number;
    title: string;
    summary: string;
    reasonTag: string;
  }
): { conflict: ClubConflictRecord | null; openedNow: boolean; escalatedNow: boolean } {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const nowIso = new Date().toISOString();
  const minOpen = params.minTensionToOpen ?? 48;

  const existing = (db.clubConflicts as ClubConflictRecord[]).find((c) => {
    if (c.teamId !== params.teamId || c.status !== "active" || c.axis !== params.axis) return false;
    if (params.axis === "coach_director") return true;
    return Boolean(params.playerId && c.playerId === params.playerId);
  });

  if (existing) {
    const prevSev = existing.severity;
    existing.tension = clamp(Math.round(existing.tension + params.tensionDelta), 10, 100);
    existing.severity = existing.tension >= 76 ? "critical" : existing.tension >= 56 ? "open" : "simmering";
    existing.title = params.title || existing.title;
    existing.summary = params.summary || existing.summary;
    if (params.reasonTag && !existing.reasonTags.includes(params.reasonTag)) {
      existing.reasonTags = [params.reasonTag, ...existing.reasonTags].slice(0, 4);
    }
    existing.updatedAt = nowIso;
    return {
      conflict: existing,
      openedNow: false,
      escalatedNow: prevSev !== existing.severity && existing.severity === "critical",
    };
  }

  const startTension = clamp(Math.round(40 + params.tensionDelta), 15, 95);
  if (startTension < minOpen) {
    return { conflict: null, openedNow: false, escalatedNow: false };
  }

  const rec: ClubConflictRecord = {
    id: "cfl_" + ctx.uid(),
    teamId: params.teamId,
    axis: params.axis,
    severity: startTension >= 76 ? "critical" : startTension >= 56 ? "open" : "simmering",
    tension: startTension,
    title: params.title,
    summary: params.summary,
    reasonTags: params.reasonTag ? [params.reasonTag] : [],
    coachId: params.coach?.id || null,
    coachKey: params.coach ? makeCoachKey(params.coach) : null,
    coachName: params.coach?.name || null,
    playerId: params.playerId || null,
    playerName: params.playerName || null,
    directorKey: params.director?.directorKey || null,
    directorName: params.director?.displayName || null,
    status: "active",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  db.clubConflicts.unshift(rec);
  if (db.clubConflicts.length > 400) db.clubConflicts.length = 400;

  return { conflict: rec, openedNow: true, escalatedNow: false };
}

function createScandalIfNeeded(
  ctx: ClubDramaContext,
  params: {
    teamId: string;
    category: ClubScandalRecord["category"];
    severity: ClubScandalRecord["severity"];
    title: string;
    summary: string;
    tags: string[];
    involvedPlayers: any[];
    coachName: string;
    directorName: string;
    fixtureId?: string;
    matchLabel?: string;
  }
): ClubScandalRecord | null {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const activeForClub = (db.clubScandals as ClubScandalRecord[]).filter(
    (s) => s.teamId === params.teamId && s.status === "active"
  );
  if (activeForClub.length >= 2) return null;
  if (activeForClub.some((s) => s.category === params.category)) return null;

  const nowIso = new Date().toISOString();
  const sc: ClubScandalRecord = {
    id: "scn_" + ctx.uid(),
    teamId: params.teamId,
    category: params.category,
    severity: params.severity,
    title: params.title,
    summary: params.summary,
    tags: params.tags.slice(0, 4),
    involvedPlayerIds: params.involvedPlayers.map((p) => p.id).filter(Boolean),
    involvedPlayerNames: params.involvedPlayers.map((p) => p.name).filter(Boolean),
    coachName: params.coachName,
    directorName: params.directorName,
    fixtureId: params.fixtureId || null,
    matchLabel: params.matchLabel || "",
    status: "active",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  db.clubScandals.unshift(sc);
  if (db.clubScandals.length > 250) db.clubScandals.length = 250;

  pushNotification(db, ctx.uid, {
    teamId: params.teamId,
    type: "club_scandal",
    subtype: sc.category,
    scandalId: sc.id,
    title: `🔥 Скандал в раздевалке: ${sc.title}`,
    message: sc.summary,
  });

  // Gentle realistic hit to fan mood if explosive public leak
  if (sc.severity === "explosive" && db.clubFanRatings?.[params.teamId]) {
    const fr = db.clubFanRatings[params.teamId];
    if (typeof fr.fanPoints === "number") {
      fr.fanPoints = Math.max(0, +(fr.fanPoints - 1).toFixed(1));
    }
  }

  return sc;
}

export function executeVoluntaryCoachResignation(
  ctx: ClubDramaContext,
  teamId: string,
  opts: {
    type?: "voluntary" | "mutual" | "ultimatum_failed";
    reasonCategory?: ResignReasonCategory | "mutual";
    reason?: string;
  } = {}
): { ok: boolean; error?: string; resignation?: CoachResignationRecord; coach?: any } {
  const db = ctx.getDb();
  ensureDramaStores(db);
  ensureRelationshipsStores(db);
  const t = ctx.team(teamId);
  if (!t) return { ok: false, error: "Клуб не найден" };

  if (!Array.isArray(db.staff)) db.staff = [];
  if (ctx.ensureTeamHeadStaff) ctx.ensureTeamHeadStaff(teamId);
  const m = db.staff.find((x: any) => x.teamId === teamId && x.role === "head");
  if (!m || isPlaceholderCoach(m)) {
    return { ok: false, error: "В клубе сейчас нет назначенного главного тренера" };
  }

  const pr = recomputeCoachPressure(ctx, teamId);
  const cdRel = getOrInitCoachDirectorRelation(ctx, teamId);
  const lossStreak = pr?.lossStreak || 0;
  const winlessStreak = pr?.winlessStreak || 0;
  const shameScore = pr?.shameScore || 0;
  const type = opts.type || "voluntary";
  const reasonCategory: ResignReasonCategory | "mutual" =
    opts.reasonCategory ||
    (type === "ultimatum_failed"
      ? "ultimatum_failed"
      : type === "mutual"
        ? "mutual"
        : (pr?.primaryTrigger || (lossStreak >= 5 ? "losing_streak" : "burnout")));
  const goodDirNote = cdRel.trust >= 65;

  const baseReasonByCat = () => {
    if (type === "ultimatum_failed") {
      return `Покинул клуб после невыполнения ультиматума руководства (индекс готовности ${shameScore}/100)`;
    }
    if (type === "mutual") {
      return `Подал в отставку по взаимному соглашению с руководством без компенсации (€0)`;
    }
    if (reasonCategory === "dressing_room") {
      return goodDirNote
        ? `Потерял контроль над раздевалкой и сам подал в отставку, несмотря на отличные отношения с гендиректором (${cdRel.trust}/100)`
        : `Потерял контакт с раздевалкой: серия конфликтов и скандалов вынудила тренера уйти самому`;
    }
    if (reasonCategory === "squad_selloff") {
      return `Подал в отставку из-за распродажи ключевых игроков и кадровой политики клуба`;
    }
    if (reasonCategory === "director_clash") {
      return `Подал в отставку из-за непримиримых разногласий и потери доверия с генеральным директором`;
    }
    if (reasonCategory === "burnout") {
      return goodDirNote
        ? `Ушёл в отставку из-за эмоционального выгорания, поблагодарив гендиректора за доверие (${cdRel.trust}/100)`
        : `Подал в отставку из-за накопившейся усталости и эмоционального выгорания`;
    }
    if (reasonCategory === "winless_slump") {
      return `Подал в отставку после ${winlessStreak} матчей без побед`;
    }
    if (lossStreak >= 5) {
      return goodDirNote
        ? `Подал в отставку сам после ${lossStreak} поражений подряд — стыдно перед командой и болельщиками (с гендиректором сохранил хорошие отношения)`
        : `Подал в отставку сам после ${lossStreak} поражений подряд — тренеру стыдно за серию неудач`;
    }
    return `Подал в отставку по собственному желанию (индекс ${shameScore}/100)`;
  };

  const reason = ctx.cleanTxt(opts.reason || baseReasonByCat(), 240);

  m.formerTeamId = teamId;
  m.formerClub = t.name;
  m.dismissedAt = ctx.todayMsk();
  m.dismissedAtTs = Date.now();
  m.dismissedReason = reason;
  m.resignedVoluntarily = true;
  m.resignationType = type;
  m.resignationCategory = reasonCategory;
  m.resignationShameScore = shameScore;
  m.teamId = null;
  m.teamName = "";
  m.freeAgent = true;
  delete m.isInterim;
  m.updatedAt = new Date().toISOString();

  t.coachVacant = true;
  if (db.coaches && !Array.isArray(db.coaches) && db.coaches[teamId]) {
    delete db.coaches[teamId];
  }
  ctx.cancelStaffOffersFor?.(m.id, "Тренер сам подал в отставку и стал свободным агентом");

  // Resolve any active coach_director conflict upon exit
  const nowIso = new Date().toISOString();
  for (const cf of db.clubConflicts as ClubConflictRecord[]) {
    if (cf.teamId === teamId && cf.status === "active" && cf.axis === "coach_director") {
      cf.status = "resolved";
      cf.resolutionAction = "coach_resigned";
      cf.resolutionLabel = `${m.name} покинул пост главного тренера`;
      cf.resolvedAt = nowIso;
      cf.updatedAt = nowIso;
    }
  }

  const affected = handleCoachDismissalForRelationships(ctx.getRelationshipsCtx(), teamId, m);
  const logRec: CoachResignationRecord = {
    id: "resig_" + ctx.uid(),
    teamId,
    teamName: t.name,
    coachId: String(m.id || ""),
    coachKey: makeCoachKey(m),
    coachName: String(m.name || "Главный тренер"),
    type,
    reasonCategory,
    goodDirectorRelation: goodDirNote,
    directorTrustAtExit: cdRel.trust,
    shameScore,
    lossStreak,
    winlessStreak,
    reason,
    factors: pr?.factors ? [...pr.factors] : [],
    date: ctx.todayMsk(),
    gameDate: ctx.getCurrentGameDate(),
    createdAt: Date.now(),
  };
  db.coachResignations.unshift(logRec);
  if (db.coachResignations.length > 250) db.coachResignations.length = 250;

  if (pr) {
    pr.status = "resigned";
    pr.ultimatum = null;
    pr.updatedAt = nowIso;
  }

  const affectedNote = affected.length
    ? ` У его любимчиков (${affected.join(", ")}) испортилось настроение.`
    : "";
  const canPromoteInterim = db.staff.some((s: any) => s.teamId === teamId && s.role === "assistant");
  pushNotification(db, ctx.uid, {
    teamId,
    type: "coach_resignation",
    subtype: type,
    staffId: m.id,
    staffName: m.name,
    title:
      type === "mutual"
        ? `🤝 Главный тренер ${m.name} ушёл по соглашению сторон (€0)`
        : `🚪 Главный тренер ${m.name} сам подал в отставку (€0)`,
    message: `${reason}. Компенсация не выплачивалась (€0). Пост главного тренера «${t.name}» вакантен — ${canPromoteInterim ? "можно временно назначить и.о. ассистента или пригласить нового наставника на «Рынке тренеров»" : "пригласите нового специалиста в разделе «Штаб» или на «Рынке тренеров»"}, чтобы избежать ТП 0:3 перед матчем.${affectedNote}`,
  });

  try {
    ctx.tg?.(
      `🚪 <b>${ctx.esc ? ctx.esc(t.name) : t.name}</b>: главный тренер <b>${ctx.esc ? ctx.esc(m.name) : m.name}</b> сам подал в отставку (${ctx.esc ? ctx.esc(reason) : reason}). Компенсация: €0.`
    );
  } catch {}

  return { ok: true, resignation: logRec, coach: m };
}

export function resetCoachDramaOnChange(ctx: ClubDramaContext, teamId: string, coach?: any) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  if (db.coachPressures?.[teamId]) delete db.coachPressures[teamId];
  if (db.coachDirectorRelations?.[teamId]) delete db.coachDirectorRelations[teamId];
  const nowIso = new Date().toISOString();
  for (const cf of db.clubConflicts as ClubConflictRecord[]) {
    if (cf.teamId === teamId && cf.status === "active" && cf.axis === "coach_director") {
      cf.status = "resolved";
      cf.resolutionAction = "coach_changed";
      cf.resolutionLabel = coach?.name ? `Назначен новый тренер (${coach.name})` : "Смена главного тренера";
      cf.resolvedAt = nowIso;
      cf.updatedAt = nowIso;
    }
  }
  if (coach && !isPlaceholderCoach(coach)) {
    getOrInitCoachDirectorRelation(ctx, teamId);
    recomputeCoachPressure(ctx, teamId);
  }
}

export function promoteAssistantToInterimCoach(
  ctx: ClubDramaContext,
  teamId: string
): { ok: boolean; error?: string; member?: any } {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const t = ctx.team(teamId);
  if (!t) return { ok: false, error: "Клуб не найден" };
  if (!Array.isArray(db.staff)) db.staff = [];
  const curHead = db.staff.find((s: any) => s.teamId === teamId && s.role === "head");
  if (curHead && !isPlaceholderCoach(curHead)) {
    return { ok: false, error: "Пост главного тренера не вакантен" };
  }
  const assistant = db.staff.find((s: any) => s.teamId === teamId && s.role === "assistant");
  if (!assistant) {
    return { ok: false, error: "В штабе нет ассистента главного тренера для временного назначения" };
  }

  db.staff = db.staff.filter((s: any) => !(s.teamId === teamId && s.role === "head"));
  const nowIso = new Date().toISOString();
  assistant.role = "head";
  assistant.roleTitle = "И.о. главного тренера";
  assistant.isInterim = true;
  assistant.interimFromRole = "assistant";
  assistant.updatedAt = nowIso;
  delete t.coachVacant;
  if (db.coaches && !Array.isArray(db.coaches) && db.coaches[teamId]) {
    delete db.coaches[teamId];
  }

  resetCoachDramaOnChange(ctx, teamId, assistant);

  pushNotification(db, ctx.uid, {
    teamId,
    type: "interim_coach_appointed",
    staffId: assistant.id,
    staffName: assistant.name,
    title: `📋 И.о. главного тренера: ${assistant.name}`,
    message: `Ассистент ${assistant.name} временно возглавил «${t.name}» в качестве и.о. главного тренера (€0). Не забудьте при необходимости закрыть освободившуюся позицию ассистента в разделе «Штаб».`,
  });

  ctx.save();
  return { ok: true, member: assistant };
}

export function evaluateClubDramaAfterMatch(ctx: ClubDramaContext, f: any, m: any) {
  if (!f || !m) return;
  if (ctx.isIntraSquad?.(f)) return;
  const comp = String(f.comp || "");
  if (comp === "friendly" || comp === "national" || comp === "national_u21") return;

  const db = ctx.getDb();
  ensureDramaStores(db);
  ensureRelationshipsStores(db);
  ensureMoraleStores(db);

  const hg = Number(f.hg ?? m.score?.[0] ?? 0);
  const ag = Number(f.ag ?? m.score?.[1] ?? 0);

  for (const side of ["home", "away"] as const) {
    const tid = String(f[side] || "");
    if (!tid) continue;
    const t = ctx.team(tid);
    if (!t) continue;

    const coach = resolveClubHeadCoach(ctx, tid);
    if (!coach) continue; // vacant clubs don't evaluate coach resignation

    const pr = getOrInitCoachPressure(ctx, tid);
    if (!pr) continue;
    if (f.id && pr.processedFixtureIds.includes(f.id)) continue;
    if (f.id) {
      pr.processedFixtureIds.push(f.id);
      if (pr.processedFixtureIds.length > 40) pr.processedFixtureIds.shift();
    }

    const gf = side === "home" ? hg : ag;
    const ga = side === "home" ? ag : hg;
    const gd = gf - ga;
    const resultChar: "W" | "D" | "L" = gf > ga ? "W" : gf === ga ? "D" : "L";
    const oppId = side === "home" ? f.away : f.home;
    const oppName = ctx.tn(oppId);
    const matchLabel = `${ctx.tn(f.home)} ${hg}:${ag} ${ctx.tn(f.away)}`;

    pr.recentResults.unshift(resultChar);
    if (pr.recentResults.length > 10) pr.recentResults.length = 10;
    pr.matchesManaged = Number(pr.matchesManaged || 0) + 1;
    const activeConflictsBefore = (db.clubConflicts as ClubConflictRecord[]).filter(
      (c) => c.teamId === tid && c.status === "active"
    ).length;
    const activeScandalsBefore = (db.clubScandals as ClubScandalRecord[]).filter(
      (s) => s.teamId === tid && s.status === "active"
    ).length;
    // Gradual emotional fatigue on longer tenures (8+ matches), accelerated by club stress
    if (pr.matchesManaged >= 8) {
      const fatigueAdd =
        (pr.matchesManaged >= 15 ? 2.2 : pr.matchesManaged >= 12 ? 1.5 : 1.0) +
        activeScandalsBefore * 2.5 +
        activeConflictsBefore * 1.1;
      pr.burnoutPoints = clamp(Number(pr.burnoutPoints || 0) + fatigueAdd, 0, 30);
    }

    // 1. Update coach result streaks & heavy-loss shame residue
    if (resultChar === "W") {
      pr.lossStreak = 0;
      pr.winlessStreak = 0;
      pr.heavyLossPoints = Math.max(0, (pr.heavyLossPoints || 0) * 0.4 - 6);
      pr.sellOffPoints = Math.max(0, Number(pr.sellOffPoints || 0) - 2);
      pr.pleaUsedForStreak = false;
      pr.pleaBonus = Math.max(0, (pr.pleaBonus || 0) - 10);
      pr.lastMatchSummary = `Победа над «${oppName}» (${gf}:${ga}) снизила давление на тренера.`;
      adjustCoachDirectorTrust(
        ctx,
        tid,
        gd >= 2 ? 7 : 4,
        gd >= 2 ? -10 : -6,
        `Победа над «${oppName}» (${gf}:${ga})`
      );
      // Cool active player_coach conflicts slightly on wins
      for (const cf of db.clubConflicts as ClubConflictRecord[]) {
        if (cf.teamId === tid && cf.status === "active") {
          cf.tension = clamp(cf.tension - 8, 10, 100);
          cf.severity = cf.tension >= 76 ? "critical" : cf.tension >= 56 ? "open" : "simmering";
          cf.updatedAt = new Date().toISOString();
        }
      }
    } else if (resultChar === "D") {
      pr.lossStreak = 0;
      pr.winlessStreak += 1;
      pr.heavyLossPoints = Math.max(0, (pr.heavyLossPoints || 0) * 0.65);
      pr.lastMatchSummary = `Ничья с «${oppName}» (${gf}:${ga}) прервала серию поражений.`;
      adjustCoachDirectorTrust(ctx, tid, 1, -2, `Ничья с «${oppName}» (${gf}:${ga})`);
    } else {
      pr.lossStreak += 1;
      pr.winlessStreak += 1;
      let addedHeavy = 0;
      if (gd <= -5) addedHeavy = 14;
      else if (gd <= -3) addedHeavy = 9;
      else if (gd <= -2) addedHeavy = 2;
      pr.heavyLossPoints = clamp((pr.heavyLossPoints || 0) * 0.75 + addedHeavy, 0, 20);
      if (pr.pleaBonus > 0) {
        pr.pleaBonus = Math.max(0, pr.pleaBonus - 7);
      }
      pr.lastMatchSummary = `Поражение от «${oppName}» (${gf}:${ga}) — ${pr.lossStreak}-е подряд.`;
      adjustCoachDirectorTrust(
        ctx,
        tid,
        gd <= -3 ? -7 : -4,
        gd <= -3 ? 10 : 5,
        `Поражение от «${oppName}» (${gf}:${ga})`
      );
    }

    // Track ultimatum progress if active
    let ultimatumFailed = false;
    let ultimatumPassed = false;
    if (pr.ultimatum?.active) {
      const earned = resultChar === "W" ? 3 : resultChar === "D" ? 1 : 0;
      pr.ultimatum.pointsEarned += earned;
      pr.ultimatum.matchesLeft = Math.max(0, pr.ultimatum.matchesLeft - 1);
      if (pr.ultimatum.pointsEarned >= pr.ultimatum.targetPoints) {
        ultimatumPassed = true;
        pr.ultimatum = null;
        pr.pleaBonus = Math.max(pr.pleaBonus, 18);
        adjustCoachDirectorTrust(ctx, tid, 8, -10, "Тренер выполнил условия ультиматума");
        pushNotification(db, ctx.uid, {
          teamId: tid,
          type: "coach_ultimatum_passed",
          title: `✅ ${coach.name} спасся от отставки`,
          message: `Главный тренер выполнил задачу руководства по ультиматуму и сохраняет пост в «${t.name}».`,
        });
      } else if (pr.ultimatum.matchesLeft === 0) {
        ultimatumFailed = true;
      }
    }

    // 2. Analyze match lineups & events for conflict triggers
    const dir = resolveDirectorIdentity(ctx.getRelationshipsCtx(), tid);
    const lineup = m.ctx?.lineup?.[side] || { starters: [], bench: [] };
    const starters = new Set<string>(Array.isArray(lineup.starters) ? lineup.starters : []);
    const bench = new Set<string>(Array.isArray(lineup.bench) ? lineup.bench : []);
    const usedIds = new Set<string>([...starters]);
    const redCardPids = new Set<string>();
    for (const ev of Array.isArray(m.events) ? m.events : []) {
      if (ev?.team !== side) continue;
      const evPid = String(ev.pids?.[0] || ev.pId || ev.pid || ev.playerId || "").trim();
      if (!evPid) continue;
      if (ev.type === "sub") usedIds.add(evPid);
      if (ev.type === "red") redCardPids.add(evPid);
    }

    const ratingsArr: any[] = Array.isArray(m.ratings) ? m.ratings : [];
    const ratingByPid = new Map<string, number>();
    for (const r of ratingsArr) {
      const rPid = String(r?.playerId || r?.id || "");
      if (rPid && Number.isFinite(Number(r.rating))) ratingByPid.set(rPid, Number(r.rating));
    }

    const squad = ctx.squadOf(tid);
    const favoriteEntries: any[] = Array.isArray(db.clubFavoritePlayers?.[tid])
      ? db.clubFavoritePlayers[tid]
      : db.clubFavoritePlayers?.[tid]?.playerId
        ? [db.clubFavoritePlayers[tid]]
        : [];
    const favPidSet = new Set(favoriteEntries.map((x) => x.playerId));

    const coachTemp = detectCoachTemperament(coach);
    const coachKeyForRel = makeCoachKey(coach);
    const maxUnusedBenchOvr = squad
      .filter((bp: any) => bp?.id && bench.has(bp.id) && !usedIds.has(bp.id))
      .reduce((mx: number, bp: any) => Math.max(mx, Number(bp.ovr || bp.rating || 0)), 0);

    const conflictPlayersInvolved: any[] = [];
    let openedNewPlayerCoach = false;
    let openedNewPlayerDirector = false;

    for (const p of squad) {
      if (!p?.id) continue;
      const fiery = isFieryCharacter(String(p.character || ""));
      const pMor = (db.playerMorale[p.id] ||= { coachFriction: 0 });
      const friction = Number(pMor.coachFriction || 0);
      const isFav = favPidSet.has(p.id);
      const favEntry = favoriteEntries.find((x) => x.playerId === p.id);
      const benchStreak = Number(favEntry?.benchStreak || 0);
      const pRat = ratingByPid.get(p.id);
      const pOvr = Number(p.ovr || p.rating || 0);
      const coachBond = Number(db.playerRelationships?.[p.id]?.coachBonds?.[coachKeyForRel]?.score ?? 50);

      // A) Player <-> Coach trigger: unused sub during match, red card in defeat, or training/tactical friction in slump
      // (Note: the GM picks the starting XI, while the head coach runs substitutions, tactics, training & discipline.)
      const unusedStarterOnBench = bench.has(p.id) && !usedIds.has(p.id) && (p.starter || fiery || pOvr >= 72);
      const gotRedInLoss = redCardPids.has(p.id) && resultChar === "L";
      const poorSlumpDay = resultChar === "L" && (pr.lossStreak >= 3 || gd <= -3) && (fiery || friction >= 38);

      if (gotRedInLoss || (unusedStarterOnBench && resultChar === "L") || (poorSlumpDay && starters.has(p.id) && (pRat == null || pRat < 6.4))) {
        const frDelta = gotRedInLoss ? 14 : unusedStarterOnBench ? (fiery ? 14 : 10) : 7;
        pMor.coachFriction = clamp(friction + frDelta, 0, 100);
        if (pMor.coachFriction >= 45 || gotRedInLoss || (unusedStarterOnBench && (pr.lossStreak >= 2 || (fiery && gd <= -3)))) {
          const reasonTag = gotRedInLoss
            ? `Удаление в проигранном матче (${matchLabel})`
            : unusedStarterOnBench
              ? `Не вышел на замену при поражении от «${oppName}»`
              : `Недоволен тренировками и тактикой (${pr.lossStreak} пор.)`;
          const res = upsertConflict(ctx, {
            teamId: tid,
            axis: "player_coach",
            playerId: p.id,
            playerName: p.name,
            coach,
            tensionDelta: gotRedInLoss ? 22 : unusedStarterOnBench ? 18 : 14,
            minTensionToOpen: 50,
            title: `${p.name} ↔ ${coach.name}`,
            summary: gotRedInLoss
              ? `После удаления в матче ${matchLabel} главный тренер устроил жёсткий разбор — ${p.name} огрызнулся в ответ.`
              : unusedStarterOnBench
                ? `Команда уступила «${oppName}», а ${coach.name} так и не выпустил ${p.name} на замену — игрок недоволен тренерскими заменами и работой на тренировках.`
                : `${p.name} открыто ставит под сомнение тренировки и тактический план ${coach.name} на фоне серии поражений.`,
            reasonTag,
          });
          if (res.conflict) conflictPlayersInvolved.push(p);
          if (res.openedNow) openedNewPlayerCoach = true;
        }
      }

      // B1) Player <-> Director: GM chose this player as club favorite yet left them out of the starting XI repeatedly
      if (isFav && ((benchStreak >= 2 && resultChar !== "W") || benchStreak >= 3)) {
        recordDirectorBond(
          ctx.getRelationshipsCtx(),
          tid,
          p.id,
          -8,
          "Гендиректор назначил любимчиком клуба, но не ставит в стартовый состав"
        );
        const pDirRes = upsertConflict(ctx, {
          teamId: tid,
          axis: "player_director",
          playerId: p.id,
          playerName: p.name,
          director: { directorKey: dir.directorKey, displayName: dir.displayName },
          tensionDelta: benchStreak >= 3 ? 18 : 14,
          minTensionToOpen: 52,
          title: `${p.name} ↔ ${dir.displayName}`,
          summary: `${p.name} разочарован: вы сами выбрали его любимчиком клуба, но уже ${benchStreak} м. подряд оставляете вне стартового состава.`,
          reasonTag: `Любимчик вне старта (${benchStreak} м.)`,
        });
        if (pDirRes.openedNow) openedNewPlayerDirector = true;
      }

      // B2) Coach <-> Director: GM interferes with sporting merit in the starting XI (works even on WINS!)
      // - Case 1: GM starts a lower-rated favorite ahead of a noticeably stronger unused bench player (+3 OVR)
      // - Case 2: GM keeps coach's trusted leader (coachBond >= 62) or drops a top starter (OVR >= 77) before a heavy defeat
      const forcedWeakerFavIntoXI =
        isFav &&
        starters.has(p.id) &&
        maxUnusedBenchOvr >= pOvr + 3;
      const sidelinedCoachLeader =
        bench.has(p.id) &&
        !isFav &&
        (coachBond >= 62 || (coachTemp.kind !== "pragmatic" && p.starter && pOvr >= 77 && resultChar === "L" && gd <= -3));

      if (forcedWeakerFavIntoXI || sidelinedCoachLeader) {
        adjustCoachDirectorTrust(
          ctx,
          tid,
          forcedWeakerFavIntoXI ? -8 : -7,
          forcedWeakerFavIntoXI ? 16 : 14,
          forcedWeakerFavIntoXI
            ? `Гендиректор поставил в старт любимчика ${p.name} вместо более сильного игрока`
            : `Гендиректор оставил ключевого игрока ${p.name} вне стартового состава`
        );
        upsertConflict(ctx, {
          teamId: tid,
          axis: "coach_director",
          coach,
          director: { directorKey: dir.directorKey, displayName: dir.displayName },
          tensionDelta: forcedWeakerFavIntoXI ? 22 : 18,
          minTensionToOpen: 52,
          title: `${coach.name} ↔ ${dir.displayName}`,
          summary: forcedWeakerFavIntoXI
            ? `Вы поставили в стартовый состав своего любимчика (${p.name}), оставив в запасе более сильного футболиста — ${coach.name} возмущён вмешательством в спортивный выбор${resultChar === "W" ? ", даже несмотря на победу" : ""}.`
            : `Гендиректор оставил важного игрока (${p.name}) вне стартового состава — ${coach.name} считает, что такое кадровое решение бьёт по игровой модели команды.`,
          reasonTag: forcedWeakerFavIntoXI
            ? `Любимчик в старте (${p.name})`
            : `Лидер ${p.name} вне основы`,
        });
      }

      // C) Existing very low director bond + losing crisis triggers Player <-> Director tension
      const curDirScore = Number(db.playerRelationships?.[p.id]?.directorBonds?.[dir.directorKey]?.score ?? 50);
      if (curDirScore <= 36 && resultChar === "L" && pr.lossStreak >= 2) {
        const pDirRes = upsertConflict(ctx, {
          teamId: tid,
          axis: "player_director",
          playerId: p.id,
          playerName: p.name,
          director: { directorKey: dir.directorKey, displayName: dir.displayName },
          tensionDelta: 14,
          minTensionToOpen: 50,
          title: `${p.name} ↔ ${dir.displayName}`,
          summary: `Холодные отношения с руководством обострились на фоне спада команды — ${p.name} требует гарантий и диалога с гендиректором.`,
          reasonTag: `Низкое доверие к гендиру (${curDirScore}/100)`,
        });
        if (pDirRes.openedNow) openedNewPlayerDirector = true;
      }
    }

    // 2b. Non-results policy clash: thin squad / budget strain can spark Coach <-> Director friction even on wins!
    const shortBenchOrAusterity = Number(t.budget || 0) < 0 || (squad.length >= 11 && squad.length <= 15);
    if (resultChar === "W" && shortBenchOrAusterity && coachTemp.kind !== "pragmatic") {
      adjustCoachDirectorTrust(
        ctx,
        tid,
        -6,
        14,
        Number(t.budget || 0) < 0
          ? "Разногласия по ресурсам и бюджету клуба даже после победы"
          : "Тренер требует усиления короткой скамейки несмотря на победы"
      );
    }

    // 3. Evaluate Coach <-> Director conflict when trust drops or tension spikes (regardless of W/D/L)
    const cdRel = getOrInitCoachDirectorRelation(ctx, tid);
    if (cdRel.trust <= 44 || cdRel.tension >= 56) {
      upsertConflict(ctx, {
        teamId: tid,
        axis: "coach_director",
        coach,
        director: { directorKey: dir.directorKey, displayName: dir.displayName },
        tensionDelta: resultChar === "L" ? 16 : 12,
        minTensionToOpen: 50,
        title: `${coach.name} ↔ ${dir.displayName}`,
        summary: resultChar === "W"
          ? `Несмотря на победу (${gf}:${ga}), между тренером и гендиректором сохраняются острые разногласия (доверие ${cdRel.trust}/100).`
          : `Доверие между тренером и генеральным директором опустилось до ${cdRel.trust}/100. Нарастают разногласия по управлению командой.`,
        reasonTag: `Доверие ${cdRel.trust}/100`,
      });
    }

    // 4. Check for Dressing-Room Scandals when crisis conditions converge (also on tense draws / red-card wins / board rifts)
    const activeConflictsNow = (db.clubConflicts as ClubConflictRecord[]).filter(
      (c) => c.teamId === tid && c.status === "active"
    );
    const hasRedCardLoss = redCardPids.size > 0 && resultChar === "L";
    const criticalBoardClash = activeConflictsNow.find(
      (c) => c.axis === "coach_director" && (c.severity === "critical" || c.tension >= 78)
    );

    if (criticalBoardClash) {
      createScandalIfNeeded(ctx, {
        teamId: tid,
        category: "board_rift",
        severity: "major",
        title: "Открытый конфликт между тренером и гендиректором",
        summary: `В прессу просочились детали разногласий ${coach.name} и гендиректора ${dir.displayName} вокруг кадровой и игровой политики клуба.`,
        tags: ["Тренер ↔ Гендир", `Доверие ${cdRel.trust}/100`],
        involvedPlayers: [],
        coachName: coach.name,
        directorName: dir.displayName,
        fixtureId: f.id,
        matchLabel,
      });
    }

    if (resultChar === "L") {
      if (hasRedCardLoss && gd <= -2) {
        const offenderIds = [...redCardPids];
        const offenders = offenderIds.map((pid) => ctx.player(pid)).filter(Boolean);
        createScandalIfNeeded(ctx, {
          teamId: tid,
          category: "discipline_meltdown",
          severity: gd <= -3 ? "explosive" : "major",
          title: "Срыв и разборки после удаления и поражения",
          summary: `После поражения в матче ${matchLabel} с удалением в раздевалке вспыхнула перепалка: ${coach.name} обвинил удалённых игроков в подставе команды.`,
          tags: ["Красная карточка", `Счёт ${hg}:${ag}`],
          involvedPlayers: offenders,
          coachName: coach.name,
          directorName: dir.displayName,
          fixtureId: f.id,
          matchLabel,
        });
      } else if (pr.lossStreak >= 3 && (activeConflictsNow.length >= 1 || gd <= -3)) {
        const involved = conflictPlayersInvolved.length
          ? conflictPlayersInvolved.slice(0, 2)
          : squad.filter((p: any) => starters.has(p.id)).slice(0, 2);
        createScandalIfNeeded(ctx, {
          teamId: tid,
          category: pr.lossStreak >= 4 ? "locker_explosion" : "captain_mutiny",
          severity: pr.lossStreak >= 4 || gd <= -3 ? "explosive" : "major",
          title: pr.lossStreak >= 4
            ? `Взрыв в раздевалке после ${pr.lossStreak} поражений подряд`
            : "Раскол в раздевалке после очередного поражения",
          summary: `Поражение от «${oppName}» (${gf}:${ga}) переполнило чашу терпения. В раздевалке разгорелся конфликт между группой игроков и штабом ${coach.name}.`,
          tags: [`Серия: ${pr.lossStreak} пор.`, `Конфликты: ${activeConflictsNow.length}`],
          involvedPlayers: involved,
          coachName: coach.name,
          directorName: dir.displayName,
          fixtureId: f.id,
          matchLabel,
        });
      } else if (openedNewPlayerDirector && pr.lossStreak >= 2) {
        const dirTargets = activeConflictsNow
          .filter((c) => c.axis === "player_director" && c.playerId)
          .map((c) => ctx.player(c.playerId!))
          .filter(Boolean);
        createScandalIfNeeded(ctx, {
          teamId: tid,
          category: "press_leak",
          severity: "moderate",
          title: "Утечка недовольства политикой руководства",
          summary: `Источники вокруг «${t.name}» сообщают о напряжённых отношениях между игроками и генеральным директором ${dir.displayName}.`,
          tags: ["Игрок ↔ Гендир", matchLabel],
          involvedPlayers: dirTargets,
          coachName: coach.name,
          directorName: dir.displayName,
          fixtureId: f.id,
          matchLabel,
        });
      } else if (openedNewPlayerCoach && activeConflictsNow.filter((c) => c.axis === "player_coach").length >= 2) {
        const pcPlayers = activeConflictsNow
          .filter((c) => c.axis === "player_coach" && c.playerId)
          .map((c) => ctx.player(c.playerId!))
          .filter(Boolean)
          .slice(0, 3);
        createScandalIfNeeded(ctx, {
          teamId: tid,
          category: "locker_explosion",
          severity: "major",
          title: "Стычка в раздевалке с тренерским штабом",
          summary: `Несколько футболистов недовольны требованиями ${coach.name} — после матча ${matchLabel} разговор перешёл на повышенные тона.`,
          tags: ["Игрок ↔ Тренер", `${pcPlayers.length} конфликта`],
          involvedPlayers: pcPlayers,
          coachName: coach.name,
          directorName: dir.displayName,
          fixtureId: f.id,
          matchLabel,
        });
      }
    }

    // 5. Recompute exit readiness index and evaluate Resignation Brink / Voluntary Exit
    evaluateCoachExitOrBrink(ctx, tid, { ultimatumFailed, prevStatus: pr.status });
  }
}

export function evaluateCoachExitOrBrink(
  ctx: ClubDramaContext,
  teamId: string,
  opts: { ultimatumFailed?: boolean; prevStatus?: CoachPressureStatus } = {}
) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const t = ctx.team(teamId);
  const coach = resolveClubHeadCoach(ctx, teamId);
  if (!t || !coach) return;

  const pr = recomputeCoachPressure(ctx, teamId);
  if (!pr || pr.status === "resigned") return;
  const cdRel = getOrInitCoachDirectorRelation(ctx, teamId);
  const prevStatus = opts.prevStatus ?? pr.status;

  const activeConflicts = (db.clubConflicts as ClubConflictRecord[]).filter(
    (c) => c.teamId === teamId && c.status === "active"
  );
  const activeScandals = (db.clubScandals as ClubScandalRecord[]).filter(
    (s) => s.teamId === teamId && s.status === "active"
  );
  const playerCoachList = activeConflicts.filter((c) => c.axis === "player_coach");
  const criticalPlayerCoachCount = playerCoachList.filter((c) => c.severity === "critical").length;
  const isDressingRoomCollapse =
    ((playerCoachList.length >= 3 && (criticalPlayerCoachCount >= 1 || pr.lossStreak === 0)) ||
      (activeScandals.length >= 2 && pr.lossStreak === 0)) &&
    pr.shameScore >= 72 &&
    pr.pleaBonus <= 0;

  const isSquadSellOffWalkout =
    Number(pr.sellOffPoints || 0) >= 24 &&
    pr.shameScore >= 74 &&
    pr.pleaBonus <= 0;

  const hasCriticalDirectorClash = activeConflicts.some(
    (c) => c.axis === "coach_director" && (c.severity === "critical" || c.tension >= 78)
  );
  const isDirectorClashWalkout =
    cdRel.trust <= 22 &&
    hasCriticalDirectorClash &&
    pr.shameScore >= 72 &&
    pr.pleaBonus <= 0;

  const isBurnoutWalkout =
    Number(pr.burnoutPoints || 0) >= 20 &&
    pr.shameScore >= 78 &&
    pr.pleaBonus <= 0;

  const isLongWinlessWalkout =
    pr.winlessStreak >= 8 &&
    pr.shameScore >= 74 &&
    pr.pleaBonus <= 0;

  const isGuaranteedResignByScore = pr.shameScore >= 94;
  const isClassicFiveLossWalkout = pr.lossStreak >= 5 && pr.shameScore >= 74 && pr.pleaBonus <= 0;

  const nonUltimatumTrigger =
    isClassicFiveLossWalkout ||
    isDressingRoomCollapse ||
    isSquadSellOffWalkout ||
    isDirectorClashWalkout ||
    isBurnoutWalkout ||
    isLongWinlessWalkout ||
    isGuaranteedResignByScore;

  if (opts.ultimatumFailed || (!pr.ultimatum?.active && nonUltimatumTrigger)) {
    const reasonCategory: ResignReasonCategory = opts.ultimatumFailed
      ? "ultimatum_failed"
      : isClassicFiveLossWalkout
        ? "losing_streak"
        : isDressingRoomCollapse
          ? "dressing_room"
          : isSquadSellOffWalkout
            ? "squad_selloff"
            : isDirectorClashWalkout
              ? "director_clash"
              : isBurnoutWalkout
                ? "burnout"
                : isLongWinlessWalkout
                  ? "winless_slump"
                  : (pr.primaryTrigger || "losing_streak");

    executeVoluntaryCoachResignation(ctx, teamId, {
      type: opts.ultimatumFailed ? "ultimatum_failed" : "voluntary",
      reasonCategory,
    });
  } else if (pr.status === "brink" && prevStatus !== "brink") {
    const relNote = pr.goodDirectorRelation
      ? ` При этом с гендиректором отношения отличные (${cdRel.trust}/100) — дело не в руководстве.`
      : "";
    pushNotification(db, ctx.uid, {
      teamId,
      type: "coach_resignation_brink",
      staffId: coach.id,
      staffName: coach.name,
      title: `⚠️ Тренер ${coach.name} на грани добровольной отставки (${pr.shameScore}/100)`,
      message: `${(pr.factors || [])[0] || `${coach.name} подумывает подать в отставку сам`}.${relNote} Откройте вкладку клуба «Атмосфера», чтобы обсудить будущее, поддержать тренера или расстаться по согласию сторон.`,
    });
  }
}

export function recordPlayerTalkDramaImpact(
  ctx: ClubDramaContext,
  teamId: string,
  playerId: string,
  outcomeType: string,
  topicLabel: string
) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const p = ctx.player(playerId);
  if (!p) return;
  const dir = resolveDirectorIdentity(ctx.getRelationshipsCtx(), teamId);
  const coach = resolveClubHeadCoach(ctx, teamId);

  if (outcomeType === "tense") {
    upsertConflict(ctx, {
      teamId,
      axis: "player_director",
      playerId,
      playerName: p.name,
      director: { directorKey: dir.directorKey, displayName: dir.displayName },
      tensionDelta: 24,
      minTensionToOpen: 50,
      title: `${p.name} ↔ ${dir.displayName}`,
      summary: `Личная беседа («${topicLabel}») закончилась жёсткой перепалкой — ${p.name} обижен на руководство.`,
      reasonTag: `Напряжённая беседа (${topicLabel})`,
    });
  } else if (outcomeType === "great" || outcomeType === "positive") {
    const nowIso = new Date().toISOString();
    for (const cf of db.clubConflicts as ClubConflictRecord[]) {
      if (cf.teamId === teamId && cf.status === "active" && cf.axis === "player_director" && cf.playerId === playerId) {
        cf.tension = clamp(cf.tension - (outcomeType === "great" ? 30 : 18), 0, 100);
        if (cf.tension < 32) {
          cf.status = "resolved";
          cf.resolutionAction = "player_talk";
          cf.resolutionLabel = `Сглажено в личной беседе (${topicLabel})`;
          cf.resolvedAt = nowIso;
        }
        cf.updatedAt = nowIso;
      }
      if (cf.teamId === teamId && cf.status === "active" && cf.axis === "player_coach" && cf.playerId === playerId && outcomeType === "great") {
        cf.tension = clamp(cf.tension - 15, 10, 100);
        cf.updatedAt = nowIso;
      }
    }
    if (coach) recomputeCoachPressure(ctx, teamId);
  }
}

export function recordTransferRejectionDramaImpact(ctx: ClubDramaContext, teamId: string, playerId: string) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const p = ctx.player(playerId);
  if (!p) return;
  const dir = resolveDirectorIdentity(ctx.getRelationshipsCtx(), teamId);
  recordDirectorBond(ctx.getRelationshipsCtx(), teamId, playerId, -9, "Клуб заблокировал трансферное предложение");
  upsertConflict(ctx, {
    teamId,
    axis: "player_director",
    playerId,
    playerName: p.name,
    director: { directorKey: dir.directorKey, displayName: dir.displayName },
    tensionDelta: 20,
    minTensionToOpen: 52,
    title: `${p.name} ↔ ${dir.displayName}`,
    summary: `${p.name} недоволен тем, что генеральный директор отклонил предложение о переходе.`,
    reasonTag: "Отказ по трансферу",
  });
}

export function recordKeyPlayerSaleDramaImpact(
  ctx: ClubDramaContext,
  teamId: string,
  player: any,
  opts: { isLoan?: boolean; feeEuros?: number } = {}
) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const coach = resolveClubHeadCoach(ctx, teamId);
  if (!coach || !player) return;

  const favList = Array.isArray(db.clubFavoritePlayers?.[teamId])
    ? db.clubFavoritePlayers[teamId]
    : db.clubFavoritePlayers?.[teamId]?.playerId
      ? [db.clubFavoritePlayers[teamId]]
      : [];
  const isFav = favList.some((f: any) => f?.playerId === player.id);
  const ovr = Number(player.ovr || player.rating || 0);
  const isKeyPlayer = Boolean(player.starter || ovr >= 74 || isFav);
  if (!isKeyPlayer) return;

  const dir = resolveDirectorIdentity(ctx.getRelationshipsCtx(), teamId);
  const pr = getOrInitCoachPressure(ctx, teamId);
  const prevStatus = pr?.status || "calm";
  if (pr) {
    const addSellOff = (ovr >= 78 || isFav) ? 16 : 12;
    pr.sellOffPoints = clamp(Number(pr.sellOffPoints || 0) + addSellOff, 0, 32);
  }

  adjustCoachDirectorTrust(
    ctx,
    teamId,
    -11,
    18,
    `Продажа ключевого игрока ${player.name} без учёта мнения штаба`
  );
  upsertConflict(ctx, {
    teamId,
    axis: "coach_director",
    coach,
    director: { directorKey: dir.directorKey, displayName: dir.displayName },
    tensionDelta: 18,
    minTensionToOpen: 50,
    title: `${coach.name} ↔ ${dir.displayName}`,
    summary: `Даже вне зависимости от текущих результатов тренер возмущён тем, что руководство отпустило важного игрока (${player.name}${opts.isLoan ? ", аренда" : ""}) без усиления взамен.`,
    reasonTag: `Уход лидера: ${player.name}`,
  });

  evaluateCoachExitOrBrink(ctx, teamId, { prevStatus });
}

export function recordTransferArrivalDramaCooling(
  ctx: ClubDramaContext,
  teamId: string,
  player: any
) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const coach = resolveClubHeadCoach(ctx, teamId);
  if (!coach || !player) return;

  const ovr = Number(player.ovr || player.rating || 0);
  const pr = getOrInitCoachPressure(ctx, teamId);
  if (pr && ovr >= 72) {
    pr.sellOffPoints = clamp(Number(pr.sellOffPoints || 0) - 9, 0, 32);
  }
  if (ovr >= 74) {
    adjustCoachDirectorTrust(ctx, teamId, 4, -7, `Усиление состава: подписан ${player.name}`);
  }
  recomputeCoachPressure(ctx, teamId);
}

export function getClubDramaSnapshot(ctx: ClubDramaContext, teamId: string) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const coach = resolveClubHeadCoach(ctx, teamId);
  const coachPressure = coach ? recomputeCoachPressure(ctx, teamId) : null;
  const coachDirectorRelation = getOrInitCoachDirectorRelation(ctx, teamId);

  const conflictsAll = (db.clubConflicts as ClubConflictRecord[]).filter((c) => c?.teamId === teamId);
  const activeConflicts = conflictsAll
    .filter((c) => c.status === "active")
    .sort((a, b) => b.tension - a.tension);
  const resolvedConflicts = conflictsAll
    .filter((c) => c.status === "resolved")
    .slice(0, 10);

  const scandalsAll = (db.clubScandals as ClubScandalRecord[]).filter((s) => s?.teamId === teamId);
  const activeScandals = scandalsAll.filter((s) => s.status === "active");
  const resolvedScandals = scandalsAll.filter((s) => s.status === "resolved").slice(0, 10);

  const recentResignations = (db.coachResignations as CoachResignationRecord[])
    .filter((r) => r?.teamId === teamId)
    .slice(0, 8);

  // Atmosphere stability 0..100 (100 = harmony, 0 = chaos)
  let penalty = 0;
  for (const cf of activeConflicts) {
    penalty += cf.severity === "critical" ? 16 : cf.severity === "open" ? 11 : 6;
  }
  for (const sc of activeScandals) {
    penalty += sc.severity === "explosive" ? 22 : sc.severity === "major" ? 15 : 10;
  }
  if (coachPressure?.status === "brink") penalty += 14;
  else if (coachPressure?.status === "shaken") penalty += 7;
  if (coachDirectorRelation.trust < 45) penalty += Math.round((45 - coachDirectorRelation.trust) * 0.35);

  const atmosphereScore = clamp(100 - penalty, 0, 100);
  const t = ctx.team(teamId);
  const hasAssistantForInterim = Boolean(
    t?.coachVacant &&
    Array.isArray(db.staff) &&
    db.staff.some((s: any) => s.teamId === teamId && s.role === "assistant")
  );

  const attentionCount =
    activeConflicts.length +
    activeScandals.length +
    (coachPressure?.status === "brink" ? 1 : 0);

  return {
    teamId,
    coachVacant: Boolean(t?.coachVacant || !coach),
    hasAssistantForInterim,
    atmosphereScore,
    attentionCount,
    coachPressure,
    coachDirectorRelation,
    activeConflicts,
    resolvedConflicts,
    activeScandals,
    resolvedScandals,
    recentResignations,
  };
}

export function getPlayerDramaFlags(ctx: ClubDramaContext, playerId: string) {
  const db = ctx.getDb();
  ensureDramaStores(db);
  return (db.clubConflicts as ClubConflictRecord[])
    .filter((c) => c?.status === "active" && c.playerId === playerId)
    .map((c) => ({
      id: c.id,
      axis: c.axis,
      severity: c.severity,
      tension: c.tension,
      title: c.title,
      summary: c.summary,
      reasonTags: c.reasonTags,
    }));
}

export interface TeamMatchPsychologyImpact {
  teamId: string;
  atmosphereScore: number;
  avgStarterMood: number;
  activeConflictsCount: number;
  activeScandalsCount: number;
  coachPressureStatus: CoachPressureStatus | "vacant";
  powerMod: number;
  attMod: number;
  defMod: number;
  tensionLevel: number;
  hasNotableImpact: boolean;
  starterAlertsByPid: Record<string, string[]>;
  promptSummary: string;
}

export function buildTeamMatchPsychologyImpact(
  ctx: ClubDramaContext,
  moraleCtx: PlayerMoraleContext | null,
  teamId: string,
  lineup?: { starters?: string[]; bench?: string[] }
): TeamMatchPsychologyImpact {
  const t = teamId ? ctx.team(teamId) : null;
  if (!teamId || !t || t.national || t.nationalForeign) {
    return {
      teamId: String(teamId || ""),
      atmosphereScore: 80,
      avgStarterMood: 65,
      activeConflictsCount: 0,
      activeScandalsCount: 0,
      coachPressureStatus: "calm",
      powerMod: 0,
      attMod: 0,
      defMod: 0,
      tensionLevel: 12,
      hasNotableImpact: false,
      starterAlertsByPid: {},
      promptSummary: "",
    };
  }

  const snap = getClubDramaSnapshot(ctx, teamId);
  const moraleMap = moraleCtx ? buildClubMoraleMap(moraleCtx, teamId) : {};
  const starters = Array.isArray(lineup?.starters) ? lineup!.starters : [];
  const bench = Array.isArray(lineup?.bench) ? lineup!.bench : [];

  const starterMoodScores: number[] = [];
  const starterAlertsByPid: Record<string, string[]> = {};
  const starterSet = new Set(starters);
  let conflictedStarters = 0;

  for (const pid of [...starters, ...bench]) {
    const m = moraleMap[pid];
    const alerts: string[] = [];
    if (m) {
      if (starterSet.has(pid)) starterMoodScores.push(Number(m.score ?? 62));
      if (m.code === "coach_conflict") alerts.push("конфликт с тренером");
      else if (m.code === "wants_leave" || m.wantsToLeave) alerts.push("мысли об уходе / низкий настрой");
      else if (m.code === "bad_mood") alerts.push("плохое настроение");
      else if (m.code === "ecstatic" || Number(m.score ?? 0) >= 82) alerts.push("на эмоциональном подъёме");
    }
    const pConflicts = snap.activeConflicts.filter((cf) => cf.playerId === pid);
    if (pConflicts.length) {
      if (starterSet.has(pid)) conflictedStarters++;
      for (const cf of pConflicts) {
        alerts.push(cf.axis === "player_director" ? "напряжение с руководством" : "открытый конфликт с тренером");
      }
    }
    if (alerts.length) {
      starterAlertsByPid[pid] = Array.from(new Set(alerts));
    }
  }

  const avgStarterMood = starterMoodScores.length
    ? Math.round(starterMoodScores.reduce((s, n) => s + n, 0) / starterMoodScores.length)
    : 64;

  const atmosphereDelta = (snap.atmosphereScore - 72) * 0.012;
  const moraleDelta = (avgStarterMood - 62) * 0.011;
  const scandalPenalty = Math.min(
    0.45,
    snap.activeScandals.reduce(
      (sum, sc) => sum + (sc.severity === "explosive" ? 0.24 : sc.severity === "major" ? 0.17 : 0.11),
      0
    )
  );
  const hasCoachDirConflict = snap.activeConflicts.some((cf) => cf.axis === "coach_director");
  const conflictPenalty = Math.min(0.28, conflictedStarters * 0.09 + (hasCoachDirConflict ? 0.1 : 0));
  const coachStatus: CoachPressureStatus | "vacant" = snap.coachVacant
    ? "vacant"
    : (snap.coachPressure?.status || "calm");
  const brinkPenalty = coachStatus === "brink" ? 0.22 : coachStatus === "shaken" ? 0.08 : coachStatus === "vacant" ? 0.15 : 0;

  const powerMod = +clamp(
    atmosphereDelta + moraleDelta - scandalPenalty - conflictPenalty - brinkPenalty,
    -0.85,
    0.38
  ).toFixed(2);
  const tensionLevel = clamp(
    Math.round(
      (100 - snap.atmosphereScore) * 0.85 +
      snap.activeScandals.length * 14 +
      (coachStatus === "brink" ? 20 : coachStatus === "shaken" ? 8 : coachStatus === "vacant" ? 12 : 0) +
      (avgStarterMood < 52 ? (52 - avgStarterMood) * 0.8 : 0)
    ),
    0,
    100
  );
  const attMod = +clamp(powerMod * 0.045, -0.045, 0.025).toFixed(3);
  const defExtra = snap.activeScandals.length > 0 || tensionLevel >= 65 ? -0.012 : 0;
  const defMod = +clamp(powerMod * 0.045 + defExtra, -0.055, 0.025).toFixed(3);

  const hasNotableImpact =
    Math.abs(powerMod) >= 0.12 ||
    snap.activeConflicts.length > 0 ||
    snap.activeScandals.length > 0 ||
    coachStatus === "brink" ||
    coachStatus === "vacant" ||
    avgStarterMood >= 74 ||
    avgStarterMood <= 52;

  const summaryBits: string[] = [];
  if (hasNotableImpact || tensionLevel >= 38) {
    summaryBits.push(`индекс атмосферы ${snap.atmosphereScore}/100, ср. настрой основы ${avgStarterMood}/100`);
    if (coachStatus === "vacant") summaryBits.push("главный тренер отсутствует (командой руководит штаб/и.о.)");
    else if (coachStatus === "brink") summaryBits.push("главный тренер на грани отставки — нервозность у бровки");
    else if (coachStatus === "shaken") summaryBits.push("тренерский штаб под давлением результатов");
    if (snap.activeScandals.length) {
      summaryBits.push(`активные скандалы: ${snap.activeScandals.map((s) => s.title).slice(0, 2).join("; ")}`);
    }
    if (snap.activeConflicts.length) {
      summaryBits.push(`конфликты: ${snap.activeConflicts.map((c) => c.title).slice(0, 2).join("; ")}`);
    }
    if (powerMod >= 0.18) summaryBits.push("единый сплочённый коллектив, высокая самоотдача и кураж");
    else if (powerMod <= -0.22) summaryBits.push("разлад в раздевалке бьёт по концентрации и подстраховке в ключевых эпизодах");
  }

  return {
    teamId,
    atmosphereScore: snap.atmosphereScore,
    avgStarterMood,
    activeConflictsCount: snap.activeConflicts.length,
    activeScandalsCount: snap.activeScandals.length,
    coachPressureStatus: coachStatus,
    powerMod,
    attMod,
    defMod,
    tensionLevel,
    hasNotableImpact,
    starterAlertsByPid,
    promptSummary: summaryBits.join("; "),
  };
}

export function handleCoachResignationResponse(
  ctx: ClubDramaContext,
  teamId: string,
  action: "support_stay" | "ultimatum" | "tactical_compromise" | "accept_resignation"
): { ok: boolean; error?: string; message?: string; snapshot?: any } {
  const db = ctx.getDb();
  ensureDramaStores(db);
  const coach = resolveClubHeadCoach(ctx, teamId);
  if (!coach) return { ok: false, error: "Главный тренер не назначен" };

  const pr = recomputeCoachPressure(ctx, teamId);
  if (!pr) return { ok: false, error: "Профиль давления тренера не найден" };

  if (action === "accept_resignation") {
    const res = executeVoluntaryCoachResignation(ctx, teamId, {
      type: "mutual",
      reason: `Расставание по соглашению сторон на фоне кризиса (без неустойки €0)`,
    });
    if (!res.ok) return { ok: false, error: res.error };
    ctx.save();
    return {
      ok: true,
      message: `${coach.name} покинул клуб по согласию сторон без компенсации (€0).`,
      snapshot: getClubDramaSnapshot(ctx, teamId),
    };
  }

  if (action === "support_stay") {
    if (pr.pleaUsedForStreak) {
      return {
        ok: false,
        error: "Вы уже убедили тренера остаться в текущем кризисе — теперь помогут только очки на поле или ультиматум.",
      };
    }
    pr.pleaUsedForStreak = true;
    pr.pleaBonus = clamp((pr.pleaBonus || 0) + 24, 0, 35);
    adjustCoachDirectorTrust(ctx, teamId, 11, -14, "Гендиректор публично поддержал тренера в кризис");
    recomputeCoachPressure(ctx, teamId);
    ctx.save();
    return {
      ok: true,
      message: `Вы провели откровенный разговор с ${coach.name} и убедили его не уходить. Давление временно снижено (${pr.shameScore}/100).`,
      snapshot: getClubDramaSnapshot(ctx, teamId),
    };
  }

  if (action === "ultimatum") {
    if (pr.ultimatum?.active) {
      return { ok: false, error: "Ультиматум уже поставлен и действует прямо сейчас." };
    }
    pr.ultimatum = {
      active: true,
      matchesLeft: 2,
      targetPoints: 3,
      pointsEarned: 0,
      issuedAt: new Date().toISOString(),
      note: "Набрать минимум 3 очка в ближайших 2 матчах, иначе автоматическая отставка",
    };
    pr.pleaBonus = Math.max(pr.pleaBonus || 0, 14);
    adjustCoachDirectorTrust(ctx, teamId, -4, 8, "Руководство поставило ультиматум: 2 матча на исправление");
    recomputeCoachPressure(ctx, teamId);
    ctx.save();
    return {
      ok: true,
      message: `${coach.name} принял жёсткий ультиматум: минимум 3 очка в ближайших 2 матчах, иначе уходит сам (€0).`,
      snapshot: getClubDramaSnapshot(ctx, teamId),
    };
  }

  if (action === "tactical_compromise") {
    adjustCoachDirectorTrust(ctx, teamId, 12, -20, "Компромисс руководства и тренера по игровой модели");
    // Resolve active coach_director conflict if tension drops low enough
    const nowIso = new Date().toISOString();
    for (const cf of db.clubConflicts as ClubConflictRecord[]) {
      if (cf.teamId === teamId && cf.status === "active" && cf.axis === "coach_director") {
        cf.tension = clamp(cf.tension - 28, 0, 100);
        if (cf.tension < 40) {
          cf.status = "resolved";
          cf.resolutionAction = "tactical_compromise";
          cf.resolutionLabel = "Достигнут компромисс с тренером";
          cf.resolvedAt = nowIso;
        }
        cf.updatedAt = nowIso;
      }
    }
    recomputeCoachPressure(ctx, teamId);
    ctx.save();
    return {
      ok: true,
      message: `Провели рабочую встречу с ${coach.name} — разногласия между тренером и руководством сглажены.`,
      snapshot: getClubDramaSnapshot(ctx, teamId),
    };
  }

  return { ok: false, error: "Неизвестное действие" };
}

export function resolveClubConflictOrScandal(
  ctx: ClubDramaContext,
  teamId: string,
  params: {
    targetType: "conflict" | "scandal";
    targetId: string;
    action: "support_coach" | "support_player" | "mediate" | "fine_discipline" | "tactical_compromise";
  }
): { ok: boolean; error?: string; message?: string; snapshot?: any } {
  const db = ctx.getDb();
  ensureDramaStores(db);
  ensureMoraleStores(db);
  ensureRelationshipsStores(db);

  const nowIso = new Date().toISOString();
  const coach = resolveClubHeadCoach(ctx, teamId);

  if (params.targetType === "conflict") {
    const cf = (db.clubConflicts as ClubConflictRecord[]).find(
      (c) => c.id === params.targetId && c.teamId === teamId && c.status === "active"
    );
    if (!cf) return { ok: false, error: "Активный конфликт не найден" };

    const playerObj = cf.playerId ? ctx.player(cf.playerId) : null;
    const pMor = cf.playerId ? (db.playerMorale[cf.playerId] ||= { coachFriction: 0 }) : null;

    if (params.action === "support_coach") {
      adjustCoachDirectorTrust(ctx, teamId, 14, -14, `Гендир поддержал тренера в конфликте (${cf.title})`);
      if (cf.playerId) {
        recordDirectorBond(ctx.getRelationshipsCtx(), teamId, cf.playerId, -8, "Руководство встало на сторону тренера");
      }
      if (pMor) pMor.coachFriction = Math.max(0, Number(pMor.coachFriction || 0) - 8);
      cf.status = "resolved";
      cf.resolutionAction = params.action;
      cf.resolutionLabel = "Руководство встало на сторону главного тренера";
      cf.resolvedAt = nowIso;
      cf.updatedAt = nowIso;
    } else if (params.action === "support_player") {
      if (cf.axis === "coach_director") {
        return { ok: false, error: "Для конфликта тренера и гендиректора выберите компромисс или поддержку тренера." };
      }
      const isPlayerDirector = cf.axis === "player_director";
      const cdAfter = adjustCoachDirectorTrust(
        ctx,
        teamId,
        isPlayerDirector ? -4 : -14,
        isPlayerDirector ? 5 : 18,
        isPlayerDirector
          ? `Гендир пошёл навстречу игроку ${cf.playerName || ""} в личном споре`
          : `Гендир поддержал игрока ${cf.playerName || ""} в обход тренера`
      );
      if (cf.playerId) {
        recordDirectorBond(
          ctx.getRelationshipsCtx(),
          teamId,
          cf.playerId,
          12,
          isPlayerDirector ? "Гендиректор пошёл навстречу и пообещал игроку внимание" : "Гендиректор поддержал игрока в конфликте"
        );
      }
      if (pMor) pMor.coachFriction = Math.max(0, Number(pMor.coachFriction || 0) - 18);
      cf.status = "resolved";
      cf.resolutionAction = params.action;
      cf.resolutionLabel = isPlayerDirector
        ? `Гендиректор пошёл навстречу ${playerObj?.name || "игроку"}`
        : `Руководство поддержало ${playerObj?.name || "игрока"}`;
      cf.resolvedAt = nowIso;
      cf.updatedAt = nowIso;
      if (!isPlayerDirector && coach && (cdAfter.trust <= 52 || cdAfter.tension >= 50)) {
        const dir = resolveDirectorIdentity(ctx.getRelationshipsCtx(), teamId);
        upsertConflict(ctx, {
          teamId,
          axis: "coach_director",
          coach,
          director: { directorKey: dir.directorKey, displayName: dir.displayName },
          tensionDelta: 16,
          minTensionToOpen: 50,
          title: `${coach.name} ↔ ${dir.displayName}`,
          summary: `Гендиректор публично встал на сторону игрока (${cf.playerName || "футболиста"}) в споре со штабом — авторитет тренера подорван независимо от результатов команды.`,
          reasonTag: "Поддержка игрока в обход тренера",
        });
      }
    } else if (params.action === "mediate" || params.action === "tactical_compromise") {
      adjustCoachDirectorTrust(ctx, teamId, 9, -18, `Примирение сторон (${cf.title})`);
      if (cf.playerId) {
        recordDirectorBond(ctx.getRelationshipsCtx(), teamId, cf.playerId, 7, "Примиряющая встреча с гендиректором");
        if (coach) recordCoachBond(ctx.getRelationshipsCtx(), coach, cf.playerId, 7, "Разрядили конфликт на встрече");
      }
      if (pMor) pMor.coachFriction = Math.max(0, Number(pMor.coachFriction || 0) - 22);
      cf.status = "resolved";
      cf.resolutionAction = params.action;
      cf.resolutionLabel = params.action === "tactical_compromise" ? "Достигнут компромисс" : "Урегулировано на закрытой встрече";
      cf.resolvedAt = nowIso;
      cf.updatedAt = nowIso;
    } else if (params.action === "fine_discipline") {
      adjustCoachDirectorTrust(ctx, teamId, 10, -10, `Жёсткая дисциплина (${cf.title})`);
      if (cf.playerId) {
        recordDirectorBond(ctx.getRelationshipsCtx(), teamId, cf.playerId, -10, "Дисциплинарное взыскание за конфликт");
      }
      if (pMor) pMor.coachFriction = Math.max(0, Number(pMor.coachFriction || 0) - 12);
      cf.status = "resolved";
      cf.resolutionAction = params.action;
      cf.resolutionLabel = "Назначено дисциплинарное взыскание";
      cf.resolvedAt = nowIso;
      cf.updatedAt = nowIso;
    } else {
      return { ok: false, error: "Неподдерживаемое действие" };
    }

    recomputeCoachPressure(ctx, teamId);
    ctx.save();
    return {
      ok: true,
      message: `Конфликт «${cf.title}» урегулирован: ${cf.resolutionLabel}.`,
      snapshot: getClubDramaSnapshot(ctx, teamId),
    };
  }

  // Scandal resolution
  const sc = (db.clubScandals as ClubScandalRecord[]).find(
    (s) => s.id === params.targetId && s.teamId === teamId && s.status === "active"
  );
  if (!sc) return { ok: false, error: "Активный скандал не найден" };

  if (params.action === "support_coach") {
    adjustCoachDirectorTrust(ctx, teamId, 15, -15, `Гендиректор защитил тренера при скандале «${sc.title}»`);
    for (const pid of sc.involvedPlayerIds) {
      recordDirectorBond(ctx.getRelationshipsCtx(), teamId, pid, -7, "Руководство поддержало тренера при скандале");
    }
    sc.resolutionLabel = "Руководство поддержало главного тренера";
  } else if (params.action === "support_player") {
    const cdAfter = adjustCoachDirectorTrust(
      ctx,
      teamId,
      -16,
      20,
      `Гендиректор поддержал игроков против тренера (${sc.title})`
    );
    for (const pid of sc.involvedPlayerIds) {
      recordDirectorBond(ctx.getRelationshipsCtx(), teamId, pid, 10, "Гендиректор встал на сторону раздевалки");
      const pm = (db.playerMorale[pid] ||= { coachFriction: 0 });
      pm.coachFriction = Math.max(0, Number(pm.coachFriction || 0) - 16);
    }
    if (coach && (cdAfter.trust <= 54 || cdAfter.tension >= 50)) {
      const dir = resolveDirectorIdentity(ctx.getRelationshipsCtx(), teamId);
      upsertConflict(ctx, {
        teamId,
        axis: "coach_director",
        coach,
        director: { directorKey: dir.directorKey, displayName: dir.displayName },
        tensionDelta: 18,
        minTensionToOpen: 50,
        title: `${coach.name} ↔ ${dir.displayName}`,
        summary: `В скандале «${sc.title}» руководство приняло сторону игроков — между тренером и гендиректором возник открытый разлад.`,
        reasonTag: "Поддержка раздевалки против тренера",
      });
    }
    sc.resolutionLabel = "Руководство встало на сторону игроков";
  } else if (params.action === "fine_discipline") {
    adjustCoachDirectorTrust(ctx, teamId, 8, -10, `Наведён порядок после скандала «${sc.title}»`);
    for (const pid of sc.involvedPlayerIds) {
      const pm = (db.playerMorale[pid] ||= { coachFriction: 0 });
      pm.coachFriction = Math.max(0, Number(pm.coachFriction || 0) - 10);
      recordDirectorBond(ctx.getRelationshipsCtx(), teamId, pid, -8, "Штраф за нарушение дисциплины в раздевалке");
    }
    sc.resolutionLabel = "Введены жёсткие дисциплинарные меры";
  } else {
    // mediate / tactical_compromise
    adjustCoachDirectorTrust(ctx, teamId, 10, -20, `Закрытая встреча погасила скандал «${sc.title}»`);
    for (const pid of sc.involvedPlayerIds) {
      const pm = (db.playerMorale[pid] ||= { coachFriction: 0 });
      pm.coachFriction = Math.max(0, Number(pm.coachFriction || 0) - 20);
      recordDirectorBond(ctx.getRelationshipsCtx(), teamId, pid, 6, "Разрядили обстановку в раздевалке");
      if (coach) recordCoachBond(ctx.getRelationshipsCtx(), coach, pid, 6, "Перевернули страницу после конфликта");
    }
    for (const cf of db.clubConflicts as ClubConflictRecord[]) {
      if (cf.teamId === teamId && cf.status === "active") {
        cf.tension = clamp(cf.tension - 20, 10, 100);
        if (cf.tension < 34) {
          cf.status = "resolved";
          cf.resolutionAction = "mediate";
          cf.resolutionLabel = "Потушено вместе со скандалом в раздевалке";
          cf.resolvedAt = nowIso;
        }
        cf.updatedAt = nowIso;
      }
    }
    sc.resolutionLabel = "Проведена закрытая встреча раздевалки — скандал закрыт";
  }

  sc.status = "resolved";
  sc.resolutionAction = params.action;
  sc.resolvedAt = nowIso;
  sc.updatedAt = nowIso;

  recomputeCoachPressure(ctx, teamId);
  ctx.save();
  return {
    ok: true,
    message: `Скандал «${sc.title}» урегулирован: ${sc.resolutionLabel}.`,
    snapshot: getClubDramaSnapshot(ctx, teamId),
  };
}

export function registerClubDramaRoutes(app: Express, ctx: ClubDramaContext) {
  app.get("/api/club/drama", ctx.needClub, (req: any, res: Response) => {
    const snap = getClubDramaSnapshot(ctx, req.tid);
    res.json({ ok: 1, ...snap });
  });

  app.post("/api/club/drama/coach-response", ctx.needClub, (req: any, res: Response) => {
    const action = String(req.body?.action || "").trim() as
      | "support_stay"
      | "ultimatum"
      | "tactical_compromise"
      | "accept_resignation";
    if (!["support_stay", "ultimatum", "tactical_compromise", "accept_resignation"].includes(action)) {
      return ctx.fail(res, "Неизвестное действие", 400);
    }
    const r = handleCoachResignationResponse(ctx, req.tid, action);
    if (!r.ok) return ctx.fail(res, r.error || "Ошибка", 400);
    res.json({ ok: 1, message: r.message, drama: r.snapshot });
  });

  app.post("/api/club/drama/resolve", ctx.needClub, (req: any, res: Response) => {
    const targetType = String(req.body?.targetType || "").trim() as "conflict" | "scandal";
    const targetId = String(req.body?.targetId || "").trim();
    const action = String(req.body?.action || "").trim() as
      | "support_coach"
      | "support_player"
      | "mediate"
      | "fine_discipline"
      | "tactical_compromise";
    if (!["conflict", "scandal"].includes(targetType) || !targetId) {
      return ctx.fail(res, "Не указан конфликт или скандал", 400);
    }
    const r = resolveClubConflictOrScandal(ctx, req.tid, { targetType, targetId, action });
    if (!r.ok) return ctx.fail(res, r.error || "Ошибка", 400);
    res.json({ ok: 1, message: r.message, drama: r.snapshot });
  });

  app.post("/api/club/drama/promote-interim", ctx.needClub, (req: any, res: Response) => {
    const r = promoteAssistantToInterimCoach(ctx, req.tid);
    if (!r.ok) return ctx.fail(res, r.error || "Не удалось назначить и.о.", 400);
    res.json({
      ok: 1,
      member: r.member,
      staffSlots: ctx.staffSlots ? ctx.staffSlots(req.tid) : undefined,
      drama: getClubDramaSnapshot(ctx, req.tid),
      message: `${r.member.name} временно назначен и.о. главного тренера.`,
    });
  });
}
