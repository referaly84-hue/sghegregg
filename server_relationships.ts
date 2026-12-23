import type { Express, Request, Response } from "express";

export interface RelationshipsContext {
  getDb: () => any;
  save: () => void;
  S: () => string;
  uid: () => string;
  team: (id: string) => any;
  tn: (id: string) => string;
  teamLogo: (id: string) => string;
  player: (id: string) => any;
  rosterOf: (tid: string) => any[];
  squadOf: (tid: string) => any[];
  getCoachForTeam: (tid: string) => any;
  isClubOwned: (tid: string) => boolean;
  isAvail: (p: any, date?: string, comp?: string | null, tid?: string) => boolean;
  getTransferWindowState: () => any;
  getCurrentGameDate?: () => string;
  getTableForSeason?: (comp: string, season?: string) => any[];
  isIntraSquad?: (f: any) => boolean;
  realAt?: (f: any) => Date;
  getMatch?: (id: string) => any;
  ensureOwnerProfile: (actorKey: string, hintName?: string, hintPhoto?: string) => any;
  needClub: (req: Request, res: Response, next: () => void) => void;
  fail: (res: Response, msg: string, code?: number) => void;
  cleanTxt: (v: any, max?: number) => string;
  compName: (id: string) => string;
}

export const MAX_FAVORITE_PLAYERS = 2;
export const FAVORITE_PLAYER_COOLDOWN_MONTHS = 18; // 1.5 игрового года

export interface DirectorIdentity {
  isHuman: boolean;
  directorKey: string;
  displayName: string;
  telegramUsername: string;
  telegramId: string | null;
  teamId: string;
  teamName: string;
  hasCustomName: boolean;
}

export interface FavoriteCoachInfo {
  key: string;
  id: string;
  name: string;
  teamId: string | null;
  teamName: string;
  isCurrentClubCoach: boolean;
  score: number;
  source: string;
}

export interface FavoriteDirectorInfo {
  directorKey: string;
  name: string;
  telegramUsername: string;
  teamId: string | null;
  teamName: string;
  isCurrentClubDirector: boolean;
  score: number;
  reasons: string[];
}

export interface PlayerRelationshipSummary {
  favoriteCoach: FavoriteCoachInfo | null;
  favoriteDirector: FavoriteDirectorInfo | null;
  currentDirectorBond: {
    directorKey: string;
    name: string;
    telegramUsername: string;
    score: number;
    isFavorite: boolean;
    reasons: string[];
  } | null;
  isClubFavoritePlayer: {
    teamId: string;
    teamName: string;
    directorKey: string;
    directorName: string;
    windowId: string;
    selectedAt: string;
    benchStreak: number;
  } | null;
  moraleModifiers: {
    scoreDelta: number;
    leaveBiasDelta: number;
    coachFrictionFactor: number;
    factors: string[];
  };
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

export function normPersonName(name: any): string {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ");
}

export function makeCoachKey(coach: any): string {
  const id = String(coach?.id || "").trim();
  const nm = normPersonName(coach?.name);
  if (id && !id.startsWith("none_") && !id.startsWith("coach_team_")) {
    return id;
  }
  return nm ? `cname_${nm}` : id || "unknown_coach";
}

function isPlaceholderCoach(coach: any): boolean {
  if (!coach) return true;
  const id = String(coach.id || "");
  const nm = normPersonName(coach.name);
  if (!nm || id.startsWith("none_")) return true;
  return /ваканс|не назначен|и\.о\./i.test(nm);
}

export function ensureRelationshipsStores(db: any) {
  if (!db.playerRelationships || typeof db.playerRelationships !== "object" || Array.isArray(db.playerRelationships)) {
    db.playerRelationships = {};
  }
  if (!db.clubFavoritePlayers || typeof db.clubFavoritePlayers !== "object" || Array.isArray(db.clubFavoritePlayers)) {
    db.clubFavoritePlayers = {};
  }
}

function getWindowId(ctx: RelationshipsContext): string {
  const tw = ctx.getTransferWindowState?.();
  if (tw?.windowId) return String(tw.windowId);
  const db = ctx.getDb();
  const seq = Math.max(1, Number(db?.settings?.transferWindow?.windowSeq || 1));
  return `${ctx.S()}_w${seq}`;
}

function normalizeIsoDate(raw: any): string {
  const s = String(raw || "").trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
}

function getGameDateStr(ctx: RelationshipsContext): string {
  const raw = ctx.getCurrentGameDate?.();
  const norm = normalizeIsoDate(raw);
  if (norm) return norm;
  const db = ctx.getDb();
  const fromSet = normalizeIsoDate(db?.settings?.gameDate || db?.settings?.currentGameDate);
  if (fromSet) return fromSet;
  return new Date().toISOString().slice(0, 10);
}

export function addGameMonths(isoDate: string, months: number): string {
  const norm = normalizeIsoDate(isoDate) || new Date().toISOString().slice(0, 10);
  const [y, m, d] = norm.split("-").map(Number);
  const targetIdx = (m - 1) + months;
  const ty = y + Math.floor(targetIdx / 12);
  const tm = ((targetIdx % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  const td = Math.min(d, lastDay);
  return `${String(ty).padStart(4, "0")}-${String(tm + 1).padStart(2, "0")}-${String(td).padStart(2, "0")}`;
}

function formatGameDateRu(isoDate: string): string {
  const norm = normalizeIsoDate(isoDate);
  if (!norm) return isoDate;
  const [y, m, d] = norm.split("-");
  return `${d}.${m}.${y}`;
}

function describeRemainingLock(currentIso: string, unlockIso: string): string {
  const a = new Date(`${currentIso}T00:00:00Z`).getTime();
  const b = new Date(`${unlockIso}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return "уже доступно";
  const days = Math.max(1, Math.round((b - a) / 86400000));
  if (days >= 365) {
    const yrs = Math.floor(days / 365);
    const remM = Math.round((days % 365) / 30);
    return remM > 0 ? `осталось ~${yrs} г. ${remM} мес.` : `осталось ~${yrs} г.`;
  }
  if (days >= 30) {
    return `осталось ~${Math.max(1, Math.round(days / 30))} мес.`;
  }
  return `осталось ${days} дн.`;
}

function normalizeClubFavoriteList(raw: any): any[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((x) => x && x.playerId);
  if (Array.isArray(raw.items)) return raw.items.filter((x: any) => x && x.playerId);
  if (typeof raw === "object" && raw.playerId) return [raw];
  return [];
}

function countCoachFavorites(db: any, coachKey: string, excludePlayerId?: string): number {
  let cnt = 0;
  for (const [pid, rel] of Object.entries(db?.playerRelationships || {}) as [string, any][]) {
    if (excludePlayerId && pid === excludePlayerId) continue;
    if (!rel?.favoriteCoach || rel.favoriteCoachDisabled) continue;
    const fKey = rel.favoriteCoach.key || makeCoachKey(rel.favoriteCoach);
    if (fKey === coachKey) cnt++;
  }
  return cnt;
}

function enforceCoachFavoriteCap(ctx: RelationshipsContext, coach: any, preferredPlayerId?: string) {
  if (!coach) return;
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const targetKey = makeCoachKey(coach);
  const holders: Array<{ pid: string; score: number; assignedAt: string; rec: any }> = [];
  for (const [pid, rel] of Object.entries(db.playerRelationships || {}) as [string, any][]) {
    if (!rel?.favoriteCoach || rel.favoriteCoachDisabled) continue;
    const fKey = rel.favoriteCoach.key || makeCoachKey(rel.favoriteCoach);
    if (fKey === targetKey || isSameCoach(rel.favoriteCoach, coach)) {
      holders.push({
        pid,
        score: Number(rel.favoriteCoach.score || 70),
        assignedAt: String(rel.favoriteCoach.assignedAt || ""),
        rec: rel,
      });
    }
  }
  if (holders.length <= MAX_FAVORITE_PLAYERS) return;
  holders.sort((a, b) => {
    if (preferredPlayerId) {
      if (a.pid === preferredPlayerId) return -1;
      if (b.pid === preferredPlayerId) return 1;
    }
    return b.score - a.score || b.assignedAt.localeCompare(a.assignedAt);
  });
  for (let i = MAX_FAVORITE_PLAYERS; i < holders.length; i++) {
    delete holders[i].rec.favoriteCoach;
  }
}

export function resolveDirectorIdentity(ctx: RelationshipsContext, teamId: string): DirectorIdentity {
  const db = ctx.getDb();
  const t = ctx.team(teamId);
  const teamName = t?.name || ctx.tn(teamId) || teamId;
  const isHuman = Boolean(teamId && ctx.isClubOwned(teamId));

  let prof: any = null;
  try {
    prof = db?.ownerProfiles?.[`club:${teamId}`] || (isHuman ? ctx.ensureOwnerProfile(`club:${teamId}`) : null);
  } catch {
    prof = db?.ownerProfiles?.[`club:${teamId}`] || null;
  }

  let tgId: string | null = prof?.telegramId ? String(prof.telegramId) : null;
  let tgUsername = String(prof?.telegramUsername || "").replace(/^@/, "").trim();
  if (!tgId && db?.telegramClubLinks) {
    for (const [k, tid] of Object.entries(db.telegramClubLinks)) {
      if (tid === teamId) {
        tgId = String(k).replace(/^tg_/, "");
        break;
      }
    }
  }
  const tgUser = tgId ? db?.telegramUsers?.[`tg_${tgId}`] : null;
  if (tgUser?.username && !tgUsername) {
    tgUsername = String(tgUser.username).replace(/^@/, "").trim();
  }
  const isGenericName = (s: string) =>
    !s ||
    /^(участник|владелец|зритель рпл|администратор лиги)$/i.test(s) ||
    /^владелец фк\b/i.test(s) ||
    /^user\s+\d+$/i.test(s);

  const tgFullName = String(
    [tgUser?.firstName, tgUser?.lastName].filter(Boolean).join(" ").trim() ||
    tgUser?.displayName ||
    ""
  ).trim();
  const rawName = String(prof?.displayName || "").trim();
  const hasRealTgName = !isGenericName(tgFullName) && !tgFullName.startsWith("@");

  let displayName = "";
  if (prof?.customName && !isGenericName(rawName)) {
    displayName = rawName;
  } else if (!isGenericName(rawName) && !rawName.startsWith("@")) {
    displayName = rawName;
  } else if (hasRealTgName) {
    displayName = tgFullName;
  } else if (!isGenericName(rawName)) {
    displayName = rawName;
  } else if (tgUsername) {
    displayName = `@${tgUsername}`;
  } else {
    displayName = `Гендиректор «${teamName}»`;
  }

  const directorKey = tgId ? `tg_${tgId}` : `club_${teamId}`;
  return {
    isHuman,
    directorKey,
    displayName,
    telegramUsername: tgUsername,
    telegramId: tgId,
    teamId,
    teamName,
    hasCustomName: Boolean(prof?.customName && !isGenericName(rawName)),
  };
}

interface CoachPoolItem {
  key: string;
  id: string;
  name: string;
  teamId: string | null;
  teamName: string;
  comp: string;
  nationality: string;
  style: string;
  temperament: string;
  reputation: number;
}

export function collectKnownCoaches(ctx: RelationshipsContext): CoachPoolItem[] {
  const db = ctx.getDb();
  const out: CoachPoolItem[] = [];
  const seenKey = new Set<string>();
  const seenName = new Set<string>();

  const pushCoach = (c: any, tid: string | null) => {
    if (!c || isPlaceholderCoach(c)) return;
    const nm = normPersonName(c.name);
    if (!nm) return;
    const key = makeCoachKey(c);
    if (seenKey.has(key) || seenName.has(nm)) return;
    seenKey.add(key);
    seenName.add(nm);
    const tObj = tid ? ctx.team(tid) : null;
    out.push({
      key,
      id: String(c.id || key),
      name: String(c.name).trim(),
      teamId: tid || null,
      teamName: tObj ? tObj.name : (c.formerClub ? `Свободный (экс-${c.formerClub})` : "Свободный тренер"),
      comp: String(tObj?.comp || ""),
      nationality: String(c.nationality || ""),
      style: String(c.style || c.styleTitle || ""),
      temperament: String(c.temperament || ""),
      reputation: Number(c.reputation || 65),
    });
  };

  for (const t of Array.isArray(db.teams) ? db.teams : []) {
    if (!t || t.comp === "europe" || t.national || t.nationalForeign) continue;
    const c = ctx.getCoachForTeam(t.id);
    if (c) pushCoach(c, t.id);
  }
  for (const s of Array.isArray(db.staff) ? db.staff : []) {
    if (!s || s.role !== "head") continue;
    pushCoach(s, s.teamId || null);
  }
  return out;
}

function findCoachInPool(pool: CoachPoolItem[], refId?: string, refName?: string): CoachPoolItem | null {
  const nm = normPersonName(refName);
  const id = String(refId || "").trim();
  for (const c of pool) {
    if (id && (c.id === id || c.key === id)) return c;
    if (nm && normPersonName(c.name) === nm) return c;
  }
  return null;
}

function isSameCoach(a: any, b: any): boolean {
  if (!a || !b || isPlaceholderCoach(a) || isPlaceholderCoach(b)) return false;
  const aId = String(a.id || "").trim();
  const bId = String(b.id || "").trim();
  if (aId && bId && !aId.startsWith("coach_team_") && !bId.startsWith("coach_team_") && aId === bId) return true;
  const aNm = normPersonName(a.name);
  const bNm = normPersonName(b.name);
  return Boolean(aNm && bNm && aNm === bNm);
}

export function ensurePlayerFavoriteCoach(
  ctx: RelationshipsContext,
  p: any,
  poolArg?: CoachPoolItem[]
): FavoriteCoachInfo | null {
  if (!p?.id) return null;
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const rec = (db.playerRelationships[p.id] ||= {});
  const pool = poolArg || collectKnownCoaches(ctx);
  const curTeamCoach = p.teamId ? ctx.getCoachForTeam(p.teamId) : null;

  if (rec.favoriteCoachDisabled) {
    return null;
  }

  if (rec.favoriteCoach && rec.favoriteCoach.name) {
    const matched = findCoachInPool(pool, rec.favoriteCoach.id, rec.favoriteCoach.name);
    const activeCoach = matched || rec.favoriteCoach;
    const isCur = Boolean(curTeamCoach && isSameCoach(curTeamCoach, activeCoach));
    const bondObj = rec.coachBonds?.[activeCoach.key || makeCoachKey(activeCoach)];
    const score = clamp(Number(bondObj?.score ?? rec.favoriteCoach.score ?? 74), 0, 100);
    return {
      key: activeCoach.key || makeCoachKey(activeCoach),
      id: String(activeCoach.id || rec.favoriteCoach.id || ""),
      name: String(activeCoach.name || rec.favoriteCoach.name),
      teamId: matched ? matched.teamId : (rec.favoriteCoach.teamId || null),
      teamName: matched ? matched.teamName : (rec.favoriteCoach.teamName || "Свободный тренер"),
      isCurrentClubCoach: isCur,
      score,
      source: String(rec.favoriteCoach.source || "Сложившееся доверие"),
    };
  }

  if (!pool.length) return null;

  // Deterministic spread: ~55% of players start with a favorite coach so rosters feel varied,
  // and preferences are distributed across clubs/styles rather than collapsing onto 1-2 top coaches.
  const h = stableHash(`fav_coach_${p.id}`);
  if (h % 100 >= 55) {
    return null;
  }

  const moraleSaved = db.playerMorale?.[p.id];
  const hasCoachConflict = Number(moraleSaved?.coachFriction || 0) >= 45;
  const pTeam = p.teamId ? ctx.team(p.teamId) : null;
  const pComp = String(pTeam?.comp || "");
  const pNat = normPersonName(p.nat || p.nationality || "россия");

  const scoredPool = pool
    .filter((c) => !(hasCoachConflict && curTeamCoach && isSameCoach(c, curTeamCoach)))
    .filter((c) => countCoachFavorites(db, c.key, p.id) < MAX_FAVORITE_PLAYERS)
    .map((c) => {
      let w = 10 + (stableHash(`${p.id}:${c.key}`) % 45);
      if (p.teamId && c.teamId === p.teamId) w += 28;
      if (pComp && c.comp === pComp) w += 18;
      if (pNat && normPersonName(c.nationality) === pNat) w += 10;
      if (p.style && c.style && normPersonName(p.style).includes("прессинг") && normPersonName(c.style).includes("прессинг")) w += 8;
      if (p.style && c.style && normPersonName(p.style).includes("пас") && normPersonName(c.style).includes("контрол")) w += 8;
      return { c, w };
    })
    .sort((a, b) => b.w - a.w);

  if (!scoredPool.length) return null;
  const topCandidates = scoredPool.slice(0, Math.min(4, scoredPool.length));
  const picked = topCandidates[(h >> 3) % topCandidates.length].c;
  const initScore = picked.teamId === p.teamId ? 76 : 71;
  const source =
    picked.teamId === p.teamId
      ? "Комфортная работа в штабе клуба"
      : "Тёплое впечатление от совместной работы или стиля";

  rec.favoriteCoach = {
    key: picked.key,
    id: picked.id,
    name: picked.name,
    teamId: picked.teamId,
    teamName: picked.teamName,
    score: initScore,
    source,
    assignedAt: new Date().toISOString(),
  };
  rec.coachBonds ||= {};
  rec.coachBonds[picked.key] = {
    id: picked.id,
    name: picked.name,
    score: initScore,
    lastAt: new Date().toISOString(),
  };

  return {
    key: picked.key,
    id: picked.id,
    name: picked.name,
    teamId: picked.teamId,
    teamName: picked.teamName,
    isCurrentClubCoach: Boolean(curTeamCoach && isSameCoach(curTeamCoach, picked)),
    score: initScore,
    source,
  };
}

export function getClubFavoritePlayerRecord(ctx: RelationshipsContext, teamId: string) {
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const windowId = getWindowId(ctx);
  const currentGameDate = getGameDateStr(ctx);
  const dir = resolveDirectorIdentity(ctx, teamId);
  const rawList = normalizeClubFavoriteList(db.clubFavoritePlayers[teamId]);
  const roster = teamId ? ctx.rosterOf(teamId) : [];
  const rosterSet = new Set(roster.map((p: any) => p.id));

  const items: any[] = [];
  for (const raw of rawList) {
    if (!raw?.playerId) continue;
    const pObj = ctx.player(raw.playerId);
    if (!pObj || !rosterSet.has(pObj.id)) continue;
    if (items.some((x) => x.playerId === pObj.id)) continue;
    const selGameDate =
      normalizeIsoDate(raw.selectedAtGameDate) ||
      normalizeIsoDate(raw.selectedAt) ||
      currentGameDate;
    const unlockGameDate =
      normalizeIsoDate(raw.unlockGameDate) ||
      addGameMonths(selGameDate, FAVORITE_PLAYER_COOLDOWN_MONTHS);
    const isUnlocked = currentGameDate >= unlockGameDate;
    items.push({
      ...raw,
      playerName: pObj.name,
      pos: pObj.pos,
      age: pObj.age,
      selectedAtGameDate: selGameDate,
      unlockGameDate,
      unlockDateRu: formatGameDateRu(unlockGameDate),
      isUnlocked,
      remainingText: describeRemainingLock(currentGameDate, unlockGameDate),
      benchStreak: Number(raw.benchStreak || 0),
      fanBonusGivenCount: Number(raw.fanBonusGivenCount || 0),
    });
    if (items.length >= MAX_FAVORITE_PLAYERS) break;
  }

  const hasFreeSlot = items.length < MAX_FAVORITE_PLAYERS;
  const anyUnlocked = items.some((x) => x.isUnlocked);
  const canChange = hasFreeSlot || anyUnlocked;
  let cooldownReason: string | null = null;
  if (!canChange && items.length > 0) {
    const earliest = items
      .slice()
      .sort((a, b) => a.unlockGameDate.localeCompare(b.unlockGameDate))[0];
    cooldownReason = `Выбраны все ${MAX_FAVORITE_PLAYERS}/${MAX_FAVORITE_PLAYERS} любимчиков. Сменить можно только спустя 1,5 игрового года — ближайшая дата: ${earliest.unlockDateRu} (${earliest.remainingText}).`;
  }

  return {
    teamId,
    windowId,
    currentGameDate,
    maxFavorites: MAX_FAVORITE_PLAYERS,
    cooldownMonths: FAVORITE_PLAYER_COOLDOWN_MONTHS,
    director: dir,
    items,
    current: items[0] || null,
    activeCount: items.length,
    hasFreeSlot,
    canChange,
    cooldownReason,
  };
}

export function getPlayerRelationshipsSummary(
  ctx: RelationshipsContext,
  pOrId: any,
  coachPoolArg?: CoachPoolItem[]
): PlayerRelationshipSummary {
  const p = typeof pOrId === "string" ? ctx.player(pOrId) : pOrId;
  if (!p?.id) {
    return {
      favoriteCoach: null,
      favoriteDirector: null,
      currentDirectorBond: null,
      isClubFavoritePlayer: null,
      moraleModifiers: { scoreDelta: 0, leaveBiasDelta: 0, coachFrictionFactor: 1, factors: [] },
    };
  }

  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const rec = (db.playerRelationships[p.id] ||= {});
  const favoriteCoach = ensurePlayerFavoriteCoach(ctx, p, coachPoolArg);

  const curTeamId = p.teamId ? String(p.teamId) : "";
  const curDir = curTeamId ? resolveDirectorIdentity(ctx, curTeamId) : null;

  // Resolve highest-trust human favorite director (>= 60)
  const bonds = rec.directorBonds && typeof rec.directorBonds === "object" ? rec.directorBonds : {};
  let bestDir: FavoriteDirectorInfo | null = null;
  for (const [dKey, b] of Object.entries(bonds) as [string, any][]) {
    if (!b || typeof b !== "object") continue;
    const sc = clamp(Number(b.score || 0), 0, 100);
    if (sc < 60) continue;
    // Check if this director currently runs a club so name/club are fresh
    let liveName = String(b.name || "Гендиректор");
    let liveTg = String(b.telegramUsername || "");
    let liveTeamId = b.teamId ? String(b.teamId) : null;
    let liveTeamName = String(b.teamName || (liveTeamId ? ctx.tn(liveTeamId) : ""));

    if (curDir && curDir.isHuman && curDir.directorKey === dKey) {
      liveName = curDir.displayName;
      liveTg = curDir.telegramUsername;
      liveTeamId = curDir.teamId;
      liveTeamName = curDir.teamName;
    } else if (liveTeamId && ctx.isClubOwned(liveTeamId)) {
      const resolved = resolveDirectorIdentity(ctx, liveTeamId);
      if (resolved.directorKey === dKey) {
        liveName = resolved.displayName;
        liveTg = resolved.telegramUsername;
        liveTeamName = resolved.teamName;
      }
    }

    if (!bestDir || sc > bestDir.score) {
      bestDir = {
        directorKey: dKey,
        name: liveName,
        telegramUsername: liveTg,
        teamId: liveTeamId,
        teamName: liveTeamName,
        isCurrentClubDirector: Boolean(curDir && curDir.isHuman && curDir.directorKey === dKey),
        score: sc,
        reasons: Array.isArray(b.reasons) ? b.reasons.slice(0, 4) : [],
      };
    }
  }

  let currentDirectorBond: PlayerRelationshipSummary["currentDirectorBond"] = null;
  if (curDir && curDir.isHuman) {
    const curBond = bonds[curDir.directorKey];
    const sc = clamp(Number(curBond?.score ?? 50), 0, 100);
    currentDirectorBond = {
      directorKey: curDir.directorKey,
      name: curDir.displayName,
      telegramUsername: curDir.telegramUsername,
      score: sc,
      isFavorite: Boolean(bestDir && bestDir.directorKey === curDir.directorKey),
      reasons: Array.isArray(curBond?.reasons) ? curBond.reasons.slice(0, 4) : [],
    };
  }

  let isClubFavoritePlayer: PlayerRelationshipSummary["isClubFavoritePlayer"] = null;
  if (curTeamId) {
    const favList = normalizeClubFavoriteList(db.clubFavoritePlayers?.[curTeamId]);
    const favRec = favList.find((x: any) => x.playerId === p.id);
    if (favRec) {
      const dirName = curDir?.isHuman ? curDir.displayName : String(favRec.directorName || "Гендиректор");
      isClubFavoritePlayer = {
        teamId: curTeamId,
        teamName: ctx.tn(curTeamId),
        directorKey: String(favRec.directorKey || curDir?.directorKey || ""),
        directorName: dirName,
        windowId: String(favRec.windowId || ""),
        selectedAt: String(favRec.selectedAtGameDate || favRec.selectedAt || ""),
        benchStreak: Number(favRec.benchStreak || 0),
      };
    }
  }

  let scoreDelta = 0;
  let leaveBiasDelta = 0;
  let coachFrictionFactor = 1;
  const factors: string[] = [];

  if (favoriteCoach?.isCurrentClubCoach) {
    scoreDelta += 11;
    leaveBiasDelta -= 10;
    coachFrictionFactor = 0.5;
    factors.push(`С удовольствием играет у любимого тренера (${favoriteCoach.name})`);
  }

  if (bestDir?.isCurrentClubDirector) {
    scoreDelta += 9;
    leaveBiasDelta -= 12;
    factors.push(`Высокое доверие гендиректору (${bestDir.name})`);
  } else if (currentDirectorBond && currentDirectorBond.score <= 28) {
    scoreDelta -= 7;
    leaveBiasDelta += 8;
    factors.push(`Холодные отношения с гендиректором (${currentDirectorBond.name})`);
  }

  if (isClubFavoritePlayer) {
    scoreDelta += 11;
    leaveBiasDelta -= 14;
    factors.push(`Любимый игрок гендиректора (${isClubFavoritePlayer.directorName})`);
    if (isClubFavoritePlayer.benchStreak >= 3) {
      scoreDelta -= 8;
      factors.push("Переживает, что в статусе любимчика остаётся на скамейке");
    }
  }

  return {
    favoriteCoach,
    favoriteDirector: bestDir,
    currentDirectorBond,
    isClubFavoritePlayer,
    moraleModifiers: {
      scoreDelta,
      leaveBiasDelta,
      coachFrictionFactor,
      factors,
    },
  };
}

export function recordDirectorBond(
  ctx: RelationshipsContext,
  teamId: string,
  playerId: string,
  delta: number,
  reason: string
) {
  if (!teamId || !playerId) return;
  const dir = resolveDirectorIdentity(ctx, teamId);
  if (!dir.isHuman) return;

  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const rec = (db.playerRelationships[playerId] ||= {});
  rec.directorBonds ||= {};
  const existing = rec.directorBonds[dir.directorKey] || {
    key: dir.directorKey,
    name: dir.displayName,
    telegramUsername: dir.telegramUsername,
    teamId,
    teamName: dir.teamName,
    score: 50,
    reasons: [],
  };

  existing.name = dir.displayName;
  existing.telegramUsername = dir.telegramUsername;
  existing.teamId = teamId;
  existing.teamName = dir.teamName;
  existing.score = clamp(Math.round(Number(existing.score ?? 50) + delta), 0, 100);
  existing.lastAt = new Date().toISOString();

  const cleanReason = ctx.cleanTxt(reason, 120);
  if (cleanReason) {
    const prevReasons: string[] = Array.isArray(existing.reasons) ? existing.reasons : [];
    existing.reasons = [cleanReason, ...prevReasons.filter((x) => x !== cleanReason)].slice(0, 5);
  }
  rec.directorBonds[dir.directorKey] = existing;
  rec.updatedAt = existing.lastAt;
}

export function recordCoachBond(
  ctx: RelationshipsContext,
  coach: any,
  playerId: string,
  delta: number,
  reason?: string
) {
  if (!coach || isPlaceholderCoach(coach) || !playerId) return;
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const rec = (db.playerRelationships[playerId] ||= {});
  rec.coachBonds ||= {};

  const key = makeCoachKey(coach);
  const existing = rec.coachBonds[key] || {
    id: String(coach.id || key),
    name: String(coach.name || "Главный тренер").trim(),
    score: 50,
  };
  existing.id = String(coach.id || existing.id || key);
  existing.name = String(coach.name || existing.name).trim();
  existing.score = clamp(Math.round(Number(existing.score ?? 50) + delta), 0, 100);
  existing.lastAt = new Date().toISOString();
  rec.coachBonds[key] = existing;

  if (existing.score >= 68) {
    if (!rec.favoriteCoach || existing.score >= Number(rec.favoriteCoach.score || 0)) {
      const alreadyMine = Boolean(rec.favoriteCoach && makeCoachKey(rec.favoriteCoach) === key);
      const currentCount = countCoachFavorites(db, key, playerId);
      if (alreadyMine || currentCount < MAX_FAVORITE_PLAYERS) {
        rec.favoriteCoachDisabled = false;
        rec.favoriteCoach = {
          key,
          id: existing.id,
          name: existing.name,
          teamId: coach.teamId || null,
          teamName: coach.clubName || (coach.teamId ? ctx.tn(coach.teamId) : "Клуб"),
          score: existing.score,
          source: reason || "Успешная совместная работа в команде",
          assignedAt: existing.lastAt,
        };
      }
    } else if (rec.favoriteCoach && makeCoachKey(rec.favoriteCoach) === key) {
      rec.favoriteCoach.score = existing.score;
    }
  } else if (existing.score < 36 && rec.favoriteCoach && makeCoachKey(rec.favoriteCoach) === key) {
    delete rec.favoriteCoach;
    rec.favoriteCoachDisabled = true;
  }

  rec.updatedAt = existing.lastAt;
}

export function setClubFavoritePlayer(
  ctx: RelationshipsContext,
  teamId: string,
  playerId: string,
  opts?: { isAdmin?: boolean; replacePlayerId?: string }
): { ok: true; record: any; items: any[]; message: string } | { ok: false; error: string } {
  const t = ctx.team(teamId);
  if (!t) return { ok: false, error: "Клуб не найден" };
  const roster = ctx.rosterOf(teamId);
  const p = roster.find((x: any) => x.id === playerId);
  if (!p) return { ok: false, error: "Можно выбрать только игрока из текущего состава клуба" };

  const state = getClubFavoritePlayerRecord(ctx, teamId);
  const existingItem = state.items.find((x: any) => x.playerId === playerId);
  if (existingItem) {
    return {
      ok: true,
      record: existingItem,
      items: state.items,
      message: `${p.name} уже входит в список ваших любимых игроков (${state.activeCount}/${MAX_FAVORITE_PLAYERS}).`,
    };
  }

  const db = ctx.getDb();
  ensureRelationshipsStores(db);

  const nextItems = state.items.map((x: any) => ({ ...x }));
  let replacedItem: any = null;

  if (nextItems.length >= MAX_FAVORITE_PLAYERS) {
    const reqReplaceId = String(opts?.replacePlayerId || "").trim();
    if (reqReplaceId) {
      const idx = nextItems.findIndex((x: any) => x.playerId === reqReplaceId);
      if (idx === -1) {
        return { ok: false, error: "Указанный для замены любимчик не найден в списке клуба" };
      }
      if (!opts?.isAdmin && !nextItems[idx].isUnlocked) {
        return {
          ok: false,
          error: `Сменить любимого игрока «${nextItems[idx].playerName}» можно только спустя 1,5 игрового года — с ${nextItems[idx].unlockDateRu} (${nextItems[idx].remainingText}).`,
        };
      }
      replacedItem = nextItems[idx];
      nextItems.splice(idx, 1);
    } else {
      const unlockedIdx = nextItems.findIndex((x: any) => x.isUnlocked);
      if (unlockedIdx !== -1) {
        replacedItem = nextItems[unlockedIdx];
        nextItems.splice(unlockedIdx, 1);
      } else if (opts?.isAdmin) {
        replacedItem = nextItems[0];
        nextItems.splice(0, 1);
      } else {
        return {
          ok: false,
          error:
            state.cooldownReason ||
            `У клуба уже выбрано максимум ${MAX_FAVORITE_PLAYERS} любимых игрока. Сменить любимчика можно только спустя 1,5 игрового года.`,
        };
      }
    }
  }

  if (replacedItem?.playerId) {
    const prevP = roster.find((x: any) => x.id === replacedItem.playerId);
    if (prevP) {
      recordDirectorBond(ctx, teamId, prevP.id, -8, "Гендиректор передал статус любимчика другому игроку");
    }
  }

  const nowIso = new Date().toISOString();
  const selGameDate = state.currentGameDate;
  const unlockGameDate = addGameMonths(selGameDate, FAVORITE_PLAYER_COOLDOWN_MONTHS);
  const dir = state.director;
  const newRec = {
    teamId,
    playerId: p.id,
    playerName: p.name,
    directorKey: dir.directorKey,
    directorName: dir.displayName,
    windowId: state.windowId,
    season: ctx.S(),
    selectedAtGameDate: selGameDate,
    unlockGameDate,
    selectedAt: nowIso,
    updatedAt: nowIso,
    benchStreak: 0,
    fanBonusGivenCount: 0,
  };
  nextItems.push(newRec);
  db.clubFavoritePlayers[teamId] = { items: nextItems.slice(0, MAX_FAVORITE_PLAYERS) };

  recordDirectorBond(ctx, teamId, p.id, 22, `Выбран любимым игроком гендиректора (${dir.displayName})`);

  if (!Array.isArray(db.clubNotifications)) db.clubNotifications = [];
  db.clubNotifications.unshift({
    id: ctx.uid(),
    teamId,
    type: "club_favorite_player",
    title: `⭐ Любимый игрок клуба (${nextItems.length}/${MAX_FAVORITE_PLAYERS}): ${p.name}`,
    message: `${dir.displayName} добавил ${p.name} в число любимых игроков руководства (смена возможна через 1,5 игрового года — с ${formatGameDateRu(unlockGameDate)}). Это укрепляет лояльность футболиста и подогревает интерес болельщиков при его яркой игре.`,
    playerId: p.id,
    playerName: p.name,
    createdAt: Date.now(),
    date: nowIso,
    read: false,
  });
  if (db.clubNotifications.length > 500) db.clubNotifications.length = 500;

  ctx.save();
  return {
    ok: true,
    record: newRec,
    items: db.clubFavoritePlayers[teamId].items,
    message: replacedItem
      ? `⭐ ${p.name} заменил ${replacedItem.playerName} в списке любимых игроков (следующая смена — через 1,5 игрового года, с ${formatGameDateRu(unlockGameDate)}).`
      : `⭐ ${p.name} добавлен в любимчики гендиректора (${nextItems.length}/${MAX_FAVORITE_PLAYERS})! Следующая смена этого слота — с ${formatGameDateRu(unlockGameDate)}.`,
  };
}

export function handleCoachDismissalForRelationships(ctx: RelationshipsContext, teamId: string, coach: any): string[] {
  if (!teamId || !coach || isPlaceholderCoach(coach)) return [];
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  if (!db.playerMorale || typeof db.playerMorale !== "object") db.playerMorale = {};

  const affected: string[] = [];
  const roster = ctx.rosterOf(teamId);
  const pool = collectKnownCoaches(ctx);
  for (const p of roster) {
    const fav = ensurePlayerFavoriteCoach(ctx, p, pool);
    if (fav && isSameCoach(fav, coach)) {
      affected.push(p.name);
      const mor = (db.playerMorale[p.id] ||= {});
      mor.talkDelta = clamp(Number(mor.talkDelta || 0) - 10, -35, 35);
      mor.leaveBias = clamp(Number(mor.leaveBias || 0) + 8, -35, 45);
      mor.customNote = `Расстроен отставкой любимого тренера (${coach.name}).`;
    }
  }
  return affected;
}

export function getCoachAdmirers(ctx: RelationshipsContext, coach: any) {
  if (!coach || isPlaceholderCoach(coach)) return [];
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const pool = collectKnownCoaches(ctx);
  const out: Array<{
    id: string;
    name: string;
    pos: string;
    teamId: string | null;
    teamName: string;
    isCurrentClub: boolean;
    score: number;
  }> = [];

  for (const p of Array.isArray(db.players) ? db.players : []) {
    if (!p?.id) continue;
    const fav = ensurePlayerFavoriteCoach(ctx, p, pool);
    if (!fav || !isSameCoach(fav, coach)) continue;
    out.push({
      id: p.id,
      name: p.name,
      pos: p.pos || "ЦП",
      teamId: p.teamId || null,
      teamName: p.teamId ? ctx.tn(p.teamId) : (p.abroadClub || "Свободный агент"),
      isCurrentClub: Boolean(coach.teamId && p.teamId === coach.teamId),
      score: fav.score,
    });
  }

  return out
    .sort((a, b) => Number(b.isCurrentClub) - Number(a.isCurrentClub) || b.score - a.score)
    .slice(0, MAX_FAVORITE_PLAYERS);
}

export function updateRelationshipsAfterMatch(ctx: RelationshipsContext, f: any, m: any) {
  if (!f || ["friendly", "friendly_match", "national", "national_u21", "intra"].includes(String(f.comp || ""))) return;
  const db = ctx.getDb();
  ensureRelationshipsStores(db);

  const stPlayers = f.st?.players || {};
  const ratingsMap = new Map<string, number>();
  for (const r of Array.isArray(m?.ratings) ? m.ratings : []) {
    const rpid = r?.playerId || r?.id;
    if (rpid && Number.isFinite(Number(r.rating))) ratingsMap.set(rpid, Number(r.rating));
  }
  const motmPid = f.motm?.pid || m?.motm?.pid || m?.motm?.playerId || null;

  for (const side of ["home", "away"] as const) {
    const tid = f[side];
    if (!tid) continue;
    const oppGoals = Number(side === "home" ? f.ag : f.hg) || 0;
    const ownGoals = Number(side === "home" ? f.hg : f.ag) || 0;
    const won = ownGoals > oppGoals;
    const lost = ownGoals < oppGoals;

    const coach = ctx.getCoachForTeam(tid);
    const coachValid = coach && !isPlaceholderCoach(coach);
    const dir = resolveDirectorIdentity(ctx, tid);
    const favList = normalizeClubFavoriteList(db.clubFavoritePlayers?.[tid]);
    const starters = new Set<string>(m?.ctx?.lineup?.[side]?.starters || []);
    const bench = new Set<string>(m?.ctx?.lineup?.[side]?.bench || []);

    for (const p of ctx.squadOf(tid)) {
      const ps = stPlayers[p.id];
      const min = Number(ps?.min || 0);
      const started = starters.has(p.id) || ps?.started === true;
      const onBench = bench.has(p.id);
      const rat = ratingsMap.get(p.id);
      const ga = Number(ps?.g || 0) + Number(ps?.a || 0);
      const morFriction = Number(db.playerMorale?.[p.id]?.coachFriction || 0);

      // 1. Coach bond update
      if (coachValid) {
        if (morFriction >= 60) {
          recordCoachBond(ctx, coach, p.id, -5);
        } else if (started || min >= 45) {
          if (won && ((rat !== undefined && rat >= 7.1) || ga >= 1)) {
            recordCoachBond(ctx, coach, p.id, 4, `Сильная игра под руководством ${coach.name}`);
          } else if (won) {
            recordCoachBond(ctx, coach, p.id, 2, `Победная серия с ${coach.name}`);
          } else if (lost && morFriction >= 40) {
            recordCoachBond(ctx, coach, p.id, -2);
          }
        }
      }

      // 2. Director bond update
      if (dir.isHuman) {
        if (won && (started || min >= 30)) {
          recordDirectorBond(ctx, tid, p.id, 2, `Победы клуба при ${dir.displayName}`);
        }
      }

      // 3. Favorite player special match effects (up to 2 favorite players per club)
      const favRec = favList.find((x: any) => x.playerId === p.id);
      if (favRec) {
        const isStarPerf = (rat !== undefined && rat >= 7.4) || ga >= 1 || motmPid === p.id;
        if ((started || min > 0) && isStarPerf && !lost) {
          favRec.benchStreak = 0;
          recordDirectorBond(ctx, tid, p.id, 4, "Яркий матч в статусе любимчика гендиректора");

          // Subtle Peoples Rating boost (capped at 4 triggers per season per favorite slot)
          const fanCount = Number(favRec.fanBonusGivenCount || 0);
          if (fanCount < 4 && db.clubFanRatings?.[tid]) {
            const boost = motmPid === p.id ? 1.4 : 0.9;
            const fr = db.clubFanRatings[tid];
            fr.fanPoints = +clamp(Number(fr.fanPoints || 35) + boost, 10, 100).toFixed(1);
            favRec.fanBonusGivenCount = fanCount + 1;
            if (!Array.isArray(db.clubNotifications)) db.clubNotifications = [];
            db.clubNotifications.unshift({
              id: ctx.uid(),
              teamId: tid,
              type: "favorite_player_spark",
              title: `⭐ Любимчик клуба зажёг трибуны (${p.name})`,
              message: `${p.name} блеснул в матче${rat ? ` (оценка ★ ${rat.toFixed(2)})` : ""} — болельщики оценили выбор гендиректора (+${boost.toFixed(1)} к Народному рейтингу).`,
              playerId: p.id,
              createdAt: Date.now(),
              date: new Date().toISOString(),
              read: false,
            });
          }
        } else if (!started && min === 0 && onBench && ctx.isAvail(p, f.date, f.comp, tid)) {
          favRec.benchStreak = Number(favRec.benchStreak || 0) + 1;
          if (favRec.benchStreak >= 3) {
            recordDirectorBond(ctx, tid, p.id, -6, "Засиделся на скамейке, будучи любимчиком руководства");
          }
        } else if (min > 0) {
          favRec.benchStreak = 0;
        }
      }
    }
  }
}

export function buildRelationshipsClubSnapshot(ctx: RelationshipsContext, teamId: string) {
  const favState = getClubFavoritePlayerRecord(ctx, teamId);
  const coach = ctx.getCoachForTeam(teamId);
  const pool = collectKnownCoaches(ctx);
  const roster = ctx.rosterOf(teamId);

  const playersCoachMatch: Array<{ id: string; name: string; pos: string; score: number }> = [];
  const playersDirectorMatch: Array<{ id: string; name: string; pos: string; score: number }> = [];
  const byPlayerId: Record<string, PlayerRelationshipSummary> = {};

  for (const p of roster) {
    const rel = getPlayerRelationshipsSummary(ctx, p, pool);
    byPlayerId[p.id] = rel;
    if (rel.favoriteCoach?.isCurrentClubCoach) {
      playersCoachMatch.push({ id: p.id, name: p.name, pos: p.pos, score: rel.favoriteCoach.score });
    }
    if (rel.favoriteDirector?.isCurrentClubDirector) {
      playersDirectorMatch.push({ id: p.id, name: p.name, pos: p.pos, score: rel.favoriteDirector.score });
    }
  }

  return {
    ...favState,
    coachName: coach && !isPlaceholderCoach(coach) ? coach.name : null,
    playersLovingCurrentCoachCount: playersCoachMatch.length,
    playersLovingCurrentCoach: playersCoachMatch.slice(0, 8),
    playersLovingCurrentDirectorCount: playersDirectorMatch.length,
    playersLovingCurrentDirector: playersDirectorMatch.slice(0, 8),
    byPlayerId,
  };
}

export function getPublicClubDirectorSummary(ctx: RelationshipsContext, teamId: string) {
  const favState = getClubFavoritePlayerRecord(ctx, teamId);
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const roster = teamId ? ctx.rosterOf(teamId) : [];
  let admirersCount = 0;
  for (const p of roster) {
    const rel = getPlayerRelationshipsSummary(ctx, p);
    if (rel.favoriteDirector?.isCurrentClubDirector) admirersCount++;
  }
  return {
    director: favState.director,
    favoritePlayers: favState.items.map((x: any) => ({
      id: x.playerId,
      name: x.playerName,
      pos: x.pos,
      age: x.age || null,
      selectedAtGameDate: x.selectedAtGameDate,
      unlockDateRu: x.unlockDateRu,
      isUnlocked: x.isUnlocked,
      benchStreak: x.benchStreak,
    })),
    maxFavorites: favState.maxFavorites,
    admirersCount,
  };
}

interface DirectorRecordEntry {
  directorKey: string;
  displayName: string;
  telegramUsername: string;
  telegramId: string | null;
  photoUrl: string;
  isHuman: boolean;
  managedTeamIds: string[];
  primaryTeamId: string | null;
}

function collectDirectorRegistry(ctx: RelationshipsContext): Map<string, DirectorRecordEntry> {
  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const map = new Map<string, DirectorRecordEntry>();

  const ensureEntry = (key: string, patch: Partial<DirectorRecordEntry>): DirectorRecordEntry => {
    let cur = map.get(key);
    if (!cur) {
      cur = {
        directorKey: key,
        displayName: patch.displayName || "Гендиректор клуба",
        telegramUsername: patch.telegramUsername || "",
        telegramId: patch.telegramId || null,
        photoUrl: patch.photoUrl || "",
        isHuman: Boolean(patch.isHuman),
        managedTeamIds: [],
        primaryTeamId: patch.primaryTeamId || null,
      };
      map.set(key, cur);
    } else {
      if (patch.displayName && (cur.displayName === "Гендиректор клуба" || patch.isHuman)) {
        cur.displayName = patch.displayName;
      }
      if (patch.telegramUsername && !cur.telegramUsername) cur.telegramUsername = patch.telegramUsername;
      if (patch.telegramId && !cur.telegramId) cur.telegramId = patch.telegramId;
      if (patch.photoUrl && !cur.photoUrl) cur.photoUrl = patch.photoUrl;
      if (patch.isHuman) cur.isHuman = true;
      if (!cur.primaryTeamId && patch.primaryTeamId) cur.primaryTeamId = patch.primaryTeamId;
    }
    return cur;
  };

  for (const t of Array.isArray(db.teams) ? db.teams : []) {
    if (!t || t.comp === "europe" || t.national || t.nationalForeign) continue;
    const isOwned = ctx.isClubOwned(t.id);
    const hasCustomProf = Boolean(db.ownerProfiles?.[`club:${t.id}`]?.customName);
    const hasFavs = normalizeClubFavoriteList(db.clubFavoritePlayers?.[t.id]).length > 0;
    if (!isOwned && !hasCustomProf && !hasFavs) continue;

    const dir = resolveDirectorIdentity(ctx, t.id);
    const prof = db.ownerProfiles?.[`club:${t.id}`] || {};
    const entry = ensureEntry(dir.directorKey, {
      displayName: dir.displayName,
      telegramUsername: dir.telegramUsername,
      telegramId: dir.telegramId,
      photoUrl: String(prof.photoUrl || ""),
      isHuman: dir.isHuman,
      primaryTeamId: t.id,
    });
    if (!entry.managedTeamIds.includes(t.id)) {
      entry.managedTeamIds.push(t.id);
    }
    if (!entry.primaryTeamId || isOwned) {
      entry.primaryTeamId = t.id;
    }
  }

  for (const rel of Object.values(db.playerRelationships || {}) as any[]) {
    for (const [dKey, b] of Object.entries(rel?.directorBonds || {}) as [string, any][]) {
      if (!b || typeof b !== "object") continue;
      if (map.has(dKey)) continue;
      const tid = b.teamId ? String(b.teamId) : null;
      ensureEntry(dKey, {
        displayName: String(b.name || "Гендиректор"),
        telegramUsername: String(b.telegramUsername || ""),
        telegramId: dKey.startsWith("tg_") ? dKey.slice(3) : null,
        isHuman: true,
        primaryTeamId: tid,
      });
    }
  }

  return map;
}

function makeEmptyDirectorBucket() {
  return {
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    points: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    cleanSheets: 0,
    ppg: 0,
    winRate: 0,
  };
}

function finalizeDirectorBucket(b: any) {
  b.ppg = b.games > 0 ? +(b.points / b.games).toFixed(2) : 0;
  b.winRate = b.games > 0 ? Math.round((b.wins / b.games) * 100) : 0;
  return b;
}

function resolveDirectorEntryByKeyOrTeam(
  ctx: RelationshipsContext,
  keyOrTeam: string
): DirectorRecordEntry | null {
  const clean = String(keyOrTeam || "").trim();
  if (!clean) return null;
  const registry = collectDirectorRegistry(ctx);
  if (registry.has(clean)) return registry.get(clean)!;
  if (clean.startsWith("club_")) {
    const tid = clean.slice(5);
    const dir = resolveDirectorIdentity(ctx, tid);
    if (registry.has(dir.directorKey)) return registry.get(dir.directorKey)!;
    if (ctx.team(tid)) {
      return {
        directorKey: dir.directorKey,
        displayName: dir.displayName,
        telegramUsername: dir.telegramUsername,
        telegramId: dir.telegramId,
        photoUrl: "",
        isHuman: dir.isHuman,
        managedTeamIds: [tid],
        primaryTeamId: tid,
      };
    }
  }
  if (ctx.team(clean)) {
    const dir = resolveDirectorIdentity(ctx, clean);
    return (
      registry.get(dir.directorKey) || {
        directorKey: dir.directorKey,
        displayName: dir.displayName,
        telegramUsername: dir.telegramUsername,
        telegramId: dir.telegramId,
        photoUrl: "",
        isHuman: dir.isHuman,
        managedTeamIds: [clean],
        primaryTeamId: clean,
      }
    );
  }
  return null;
}

export function buildDirectorStats(ctx: RelationshipsContext, keyOrTeam: string, includeMatches = true) {
  const entry = resolveDirectorEntryByKeyOrTeam(ctx, keyOrTeam);
  if (!entry) return null;

  const db = ctx.getDb();
  ensureRelationshipsStores(db);
  const curS = ctx.S();
  const teamSet = new Set(entry.managedTeamIds);

  const season = makeEmptyDirectorBucket();
  const allTime = makeEmptyDirectorBucket();
  const byCompMap = new Map<string, any>();
  const recentMatches: any[] = [];

  const doneFixtures = (Array.isArray(db.fixtures) ? db.fixtures : [])
    .filter((f: any) => f && f.status === "done" && !f.err && !(ctx.isIntraSquad?.(f)))
    .sort((a: any, b: any) => {
      const ta = ctx.realAt ? ctx.realAt(a).getTime() : 0;
      const tb = ctx.realAt ? ctx.realAt(b).getTime() : 0;
      return tb - ta || String(b.date || "").localeCompare(String(a.date || ""));
    });

  for (const f of doneFixtures) {
    let matchedSide: "home" | "away" | null = null;
    for (const side of ["home", "away"] as const) {
      const tid = f[side];
      if (!tid) continue;
      const mObj = ctx.getMatch ? ctx.getMatch(f.id) : null;
      const stampedDir = mObj?.ctx?.directors?.[side]?.directorKey;
      if (stampedDir) {
        if (stampedDir === entry.directorKey) {
          matchedSide = side;
          break;
        }
      } else if (teamSet.has(tid)) {
        matchedSide = side;
        break;
      }
    }
    if (!matchedSide) continue;

    const hg = typeof f.hg === "number" ? f.hg : (typeof f.homeScore === "number" ? f.homeScore : Number(f.st?.teams?.home?.g || 0));
    const ag = typeof f.ag === "number" ? f.ag : (typeof f.awayScore === "number" ? f.awayScore : Number(f.st?.teams?.away?.g || 0));
    const gf = matchedSide === "home" ? hg : ag;
    const ga = matchedSide === "home" ? ag : hg;
    const win = gf > ga ? 1 : 0;
    const draw = gf === ga ? 1 : 0;
    const loss = gf < ga ? 1 : 0;
    const cs = ga === 0 ? 1 : 0;

    const apply = (b: any) => {
      b.games += 1;
      b.wins += win;
      b.draws += draw;
      b.losses += loss;
      b.points += win * 3 + draw;
      b.gf += gf;
      b.ga += ga;
      b.gd = b.gf - b.ga;
      b.cleanSheets += cs;
    };
    apply(allTime);

    if ((f.season || curS) === curS) {
      apply(season);
      if (includeMatches) {
        const compId = String(f.comp || "other");
        if (!byCompMap.has(compId)) {
          byCompMap.set(compId, {
            comp: compId,
            compName: ctx.compName(compId) || compId.toUpperCase(),
            ...makeEmptyDirectorBucket(),
          });
        }
        apply(byCompMap.get(compId));
        if (recentMatches.length < 25) {
          recentMatches.push({
            fid: f.id,
            date: f.date || "",
            comp: compId,
            compName: ctx.compName(compId) || compId.toUpperCase(),
            label: f.label || (f.round ? `${f.round} тур` : ""),
            side: matchedSide,
            homeId: f.home,
            awayId: f.away,
            homeName: ctx.tn(f.home),
            awayName: ctx.tn(f.away),
            hg,
            ag,
            result: win ? "W" : draw ? "D" : "L",
          });
        }
      }
    }
  }

  finalizeDirectorBucket(season);
  finalizeDirectorBucket(allTime);
  const byComp = [...byCompMap.values()]
    .map(finalizeDirectorBucket)
    .sort((a, b) => b.games - a.games || b.points - a.points);

  // Favorite players of this director across managed teams
  const favoritePlayers: any[] = [];
  const seenFavPid = new Set<string>();
  for (const tid of entry.managedTeamIds) {
    const rec = getClubFavoritePlayerRecord(ctx, tid);
    for (const fv of rec.items) {
      if (seenFavPid.has(fv.playerId)) continue;
      seenFavPid.add(fv.playerId);
      favoritePlayers.push({
        id: fv.playerId,
        name: fv.playerName,
        pos: fv.pos || "ЦП",
        age: fv.age || null,
        teamId: tid,
        teamName: ctx.tn(tid),
        selectedAtGameDate: fv.selectedAtGameDate,
        unlockGameDate: fv.unlockGameDate,
        unlockDateRu: fv.unlockDateRu,
        isUnlocked: fv.isUnlocked,
        remainingText: fv.remainingText,
        benchStreak: fv.benchStreak,
        fanBonusGivenCount: fv.fanBonusGivenCount,
      });
    }
  }

  // Players across the league whose favorite director is this GM (score >= 60)
  const admirers: any[] = [];
  let talksAndBondsCount = 0;
  for (const p of Array.isArray(db.players) ? db.players : []) {
    if (!p?.id) continue;
    const rel = db.playerRelationships?.[p.id];
    const b = rel?.directorBonds?.[entry.directorKey];
    if (b && (Number(b.score || 50) !== 50 || (Array.isArray(b.reasons) && b.reasons.length > 0))) {
      talksAndBondsCount++;
    }
    const sc = Number(b?.score || 0);
    if (sc >= 60) {
      admirers.push({
        id: p.id,
        name: p.name,
        pos: p.pos || "ЦП",
        teamId: p.teamId || null,
        teamName: p.teamId ? ctx.tn(p.teamId) : (p.abroadClub || "Свободный агент"),
        isCurrentClub: Boolean(p.teamId && teamSet.has(p.teamId)),
        score: sc,
        reasons: Array.isArray(b.reasons) ? b.reasons.slice(0, 2) : [],
      });
    }
  }
  admirers.sort((a, b) => Number(b.isCurrentClub) - Number(a.isCurrentClub) || b.score - a.score);

  // Approved transfers count involving managed clubs
  let transfersIn = 0;
  let transfersOut = 0;
  for (const tr of Array.isArray(db.transfers) ? db.transfers : []) {
    if (!tr || tr.status !== "approved") continue;
    if (tr.to && teamSet.has(tr.to)) transfersIn++;
    if (tr.from && teamSet.has(tr.from)) transfersOut++;
  }

  const primaryTeam = entry.primaryTeamId ? ctx.team(entry.primaryTeamId) : null;
  let leagueStanding: { pos: number; pts: number; comp: string; compName: string } | null = null;
  if (primaryTeam && primaryTeam.comp && ctx.getTableForSeason) {
    const tbl = ctx.getTableForSeason(primaryTeam.comp, curS) || [];
    const idx = tbl.findIndex((r: any) => r?.id === primaryTeam.id || r?.teamId === primaryTeam.id);
    if (idx !== -1) {
      leagueStanding = {
        pos: idx + 1,
        pts: Number(tbl[idx]?.pts || 0),
        comp: primaryTeam.comp,
        compName: ctx.compName(primaryTeam.comp),
      };
    }
  }

  const fanPts = primaryTeam && db.clubFanRatings?.[primaryTeam.id]?.fanPoints != null
    ? Math.round(Number(db.clubFanRatings[primaryTeam.id].fanPoints))
    : null;

  return {
    season: curS,
    director: {
      directorKey: entry.directorKey,
      displayName: entry.displayName,
      telegramUsername: entry.telegramUsername,
      telegramId: entry.telegramId,
      telegramDefaultName: (() => {
        const u = entry.telegramId ? db.telegramUsers?.[`tg_${entry.telegramId}`] : null;
        const nm = String([u?.firstName, u?.lastName].filter(Boolean).join(" ").trim() || u?.displayName || "").trim();
        return nm && !/^(участник|владелец|зритель рпл|администратор лиги)$/i.test(nm) && !/^user\s+\d+$/i.test(nm)
          ? nm
          : (entry.telegramUsername ? `@${entry.telegramUsername}` : "");
      })(),
      photoUrl: entry.photoUrl,
      isHuman: entry.isHuman,
      currentTeamId: primaryTeam?.id || null,
      currentTeamName: primaryTeam?.name || "Без активного клуба",
      currentTeamLogo: primaryTeam ? ctx.teamLogo(primaryTeam.id) : null,
      currentCompName: primaryTeam ? ctx.compName(primaryTeam.comp) : "",
      clubReputation: primaryTeam ? Number(primaryTeam.reputation ?? 60) : null,
      fanPoints: fanPts,
      managedTeams: entry.managedTeamIds
        .map((tid) => ctx.team(tid))
        .filter(Boolean)
        .map((t: any) => ({
          id: t.id,
          name: t.name,
          logo: ctx.teamLogo(t.id),
          comp: t.comp,
          compName: ctx.compName(t.comp),
        })),
    },
    leagueStanding,
    favoritePlayers,
    maxFavorites: MAX_FAVORITE_PLAYERS,
    admirers: admirers.slice(0, 24),
    admirersTotal: admirers.length,
    totals: season,
    allTimeTotals: allTime,
    byComp,
    recentMatches,
    management: {
      transfersTotal: transfersIn + transfersOut,
      transfersIn,
      transfersOut,
      admirersCount: admirers.length,
      favoritePlayersCount: favoritePlayers.length,
      talksAndBondsCount,
    },
    dramaSummary: (() => {
      const cd = primaryTeam ? db.coachDirectorRelations?.[primaryTeam.id] : null;
      const activeConflicts = (Array.isArray(db.clubConflicts) ? db.clubConflicts : [])
        .filter((c: any) => c?.status === "active" && c.teamId && teamSet.has(c.teamId));
      const activeScandals = (Array.isArray(db.clubScandals) ? db.clubScandals : [])
        .filter((s: any) => s?.status === "active" && s.teamId && teamSet.has(s.teamId));
      const resignationsCount = (Array.isArray(db.coachResignations) ? db.coachResignations : [])
        .filter((r: any) => r?.teamId && teamSet.has(r.teamId)).length;
      return {
        coachTrust: cd ? Number(cd.trust ?? 66) : null,
        coachTension: cd ? Number(cd.tension ?? 14) : null,
        coachName: cd?.coachName || null,
        activeConflictsCount: activeConflicts.length,
        activeScandalsCount: activeScandals.length,
        coachResignationsCount: resignationsCount,
        conflictsPreview: activeConflicts.slice(0, 4).map((c: any) => ({
          id: c.id,
          axis: c.axis,
          severity: c.severity,
          title: c.title,
          tension: c.tension,
        })),
      };
    })(),
  };
}

export function listAllDirectorsStats(ctx: RelationshipsContext) {
  const registry = collectDirectorRegistry(ctx);
  const list: any[] = [];
  for (const key of registry.keys()) {
    const st = buildDirectorStats(ctx, key, false);
    if (!st) continue;
    list.push({
      director: st.director,
      leagueStanding: st.leagueStanding,
      favoritePlayers: st.favoritePlayers,
      maxFavorites: st.maxFavorites,
      admirersTotal: st.admirersTotal,
      totals: st.totals,
      allTimeTotals: st.allTimeTotals,
      management: st.management,
    });
  }
  list.sort(
    (a, b) =>
      Number(b.director.isHuman) - Number(a.director.isHuman) ||
      b.totals.points - a.totals.points ||
      b.totals.winRate - a.totals.winRate ||
      b.admirersTotal - a.admirersTotal ||
      String(a.director.displayName).localeCompare(String(b.director.displayName), "ru")
  );
  return {
    season: ctx.S(),
    directors: list,
  };
}

export function registerRelationshipsRoutes(app: Express, ctx: RelationshipsContext) {
  app.get("/api/directors", (_req: any, res: Response) => {
    res.json(listAllDirectorsStats(ctx));
  });

  app.get("/api/director/:key/stats", (req: any, res: Response) => {
    const key = decodeURIComponent(String(req.params.key || "")).trim();
    const st = buildDirectorStats(ctx, key, true);
    if (!st) return ctx.fail(res, "Генеральный директор не найден", 404);
    res.json(st);
  });

  app.get("/api/club/relationships", ctx.needClub, (req: any, res: Response) => {
    const snap = buildRelationshipsClubSnapshot(ctx, req.tid);
    res.json({ ok: 1, ...snap });
  });

  app.post("/api/club/favorite-player", ctx.needClub, (req: any, res: Response) => {
    const pid = String(req.body?.playerId || "").trim();
    const replacePid = String(req.body?.replacePlayerId || "").trim();
    if (!pid) return ctx.fail(res, "Не указан игрок", 400);
    const result = setClubFavoritePlayer(ctx, req.tid, pid, {
      isAdmin: req.me?.role === "admin",
      replacePlayerId: replacePid || undefined,
    });
    if (!result.ok) return ctx.fail(res, result.error, 400);
    const snap = buildRelationshipsClubSnapshot(ctx, req.tid);
    res.json({
      ok: 1,
      message: result.message,
      favoritePlayer: result.record,
      favoritePlayers: result.items,
      relationships: snap,
    });
  });

  app.post("/api/club/director-name", ctx.needClub, (req: any, res: Response) => {
    const db = ctx.getDb();
    ensureRelationshipsStores(db);
    const resetToTg = Boolean(req.body?.resetToTelegram);
    let name = ctx.cleanTxt(req.body?.displayName, 60);

    const prof = ctx.ensureOwnerProfile(`club:${req.tid}`, resetToTg ? undefined : name);
    const prevName = prof.displayName;
    if (resetToTg) {
      prof.customName = false;
      prof.displayName = "";
      const resolved = resolveDirectorIdentity(ctx, req.tid);
      name = resolved.displayName;
      prof.displayName = name;
    } else {
      if (name.length < 2) return ctx.fail(res, "Укажите имя гендиректора (минимум 2 символа)", 400);
      prof.displayName = name;
      prof.customName = true;
    }
    prof.updatedAt = new Date().toISOString();

    // Refresh existing director bonds name so UI stays consistent
    const dir = resolveDirectorIdentity(ctx, req.tid);
    for (const rel of Object.values(db.playerRelationships || {}) as any[]) {
      if (rel?.directorBonds?.[dir.directorKey]) {
        rel.directorBonds[dir.directorKey].name = dir.displayName;
      }
    }
    for (const fav of normalizeClubFavoriteList(db.clubFavoritePlayers?.[req.tid])) {
      if (fav.directorKey === dir.directorKey) {
        fav.directorName = dir.displayName;
      }
    }

    ctx.save();
    res.json({
      ok: 1,
      displayName: dir.displayName,
      prevName,
      director: dir,
      message: resetToTg
        ? `Восстановлено имя из Telegram: ${dir.displayName}`
        : `Имя гендиректора обновлено: ${dir.displayName}`,
    });
  });

  app.post("/api/admin/player/:id/relationships", (req: any, res: Response) => {
    if (req.me?.role !== "admin") return ctx.fail(res, "Только администратор", 403);
    const pid = String(req.params.id || "").trim();
    const p = ctx.player(pid);
    if (!p) return ctx.fail(res, "Игрок не найден", 404);

    const db = ctx.getDb();
    ensureRelationshipsStores(db);
    const rec = (db.playerRelationships[pid] ||= {});

    if (req.body?.clearFavoriteCoach) {
      delete rec.favoriteCoach;
      rec.favoriteCoachDisabled = true;
    } else if (req.body?.favoriteCoachName || req.body?.favoriteCoachTeamId) {
      const pool = collectKnownCoaches(ctx);
      let picked = findCoachInPool(pool, req.body?.favoriteCoachId, req.body?.favoriteCoachName);
      if (!picked && req.body?.favoriteCoachTeamId) {
        const tc = ctx.getCoachForTeam(String(req.body.favoriteCoachTeamId));
        if (tc && !isPlaceholderCoach(tc)) {
          picked = findCoachInPool(pool, tc.id, tc.name);
        }
      }
      if (!picked) return ctx.fail(res, "Тренер не найден в базе лиги", 404);
      rec.favoriteCoachDisabled = false;
      rec.favoriteCoach = {
        key: picked.key,
        id: picked.id,
        name: picked.name,
        teamId: picked.teamId,
        teamName: picked.teamName,
        score: 80,
        source: ctx.cleanTxt(req.body?.source || "Назначено администратором", 100),
        assignedAt: new Date().toISOString(),
      };
      rec.coachBonds ||= {};
      rec.coachBonds[picked.key] = { id: picked.id, name: picked.name, score: 80, lastAt: new Date().toISOString() };
      enforceCoachFavoriteCap(ctx, picked, pid);
    }

    ctx.save();
    res.json({ ok: 1, relationships: getPlayerRelationshipsSummary(ctx, p) });
  });
}
