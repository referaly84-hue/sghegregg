// Club squads, lineups, tactics, staff & friendlies
// Extracted from server.ts (45 top-level declarations, 33 routes).
import type { Express } from "express";
import { checkBankSpendingLimit } from "./server_club_bank.ts";
import type { FriendlyTieBreakerMode, ServerContext } from "./server_types.ts";
import { normalizeCoachReputation } from "./scripts/cleanup_staff_officials_core.mjs";

export function registerClubOpsModule(app: Express, __srvCtx: ServerContext) {
  Object.defineProperties(__srvCtx, {
    assignFormationSlots: { enumerable: true, configurable: true, get: () => assignFormationSlots },
    cancelStaffOffersFor: { enumerable: true, configurable: true, get: () => cancelStaffOffersFor },
    coachRequestView: { enumerable: true, configurable: true, get: () => coachRequestView },
    customRolesOf: { enumerable: true, configurable: true, get: () => customRolesOf },
    enrichAiClubsLineupsAndTactics: { enumerable: true, configurable: true, get: () => enrichAiClubsLineupsAndTactics },
    ensureApprovedFriendlyFixtures: { enumerable: true, configurable: true, get: () => ensureApprovedFriendlyFixtures },
    ensureRussiaNationalSquadForSim: { enumerable: true, configurable: true, get: () => ensureRussiaNationalSquadForSim },
    evaluatePositionFit: { enumerable: true, configurable: true, get: () => evaluatePositionFit },
    executeStaffOfferIfApproved: { enumerable: true, configurable: true, get: () => executeStaffOfferIfApproved },
    expireFriendlies: { enumerable: true, configurable: true, get: () => expireFriendlies },
    fixLineup: { enumerable: true, configurable: true, get: () => fixLineup },
    formationSlots: { enumerable: true, configurable: true, get: () => formationSlots },
    generateForeignNationalSquad: { enumerable: true, configurable: true, get: () => generateForeignNationalSquad },
    getFixtureLineupLockInfo: { enumerable: true, configurable: true, get: () => getFixtureLineupLockInfo },
    getLineup: { enumerable: true, configurable: true, get: () => getLineup },
    intraSquadClubPlayers: { enumerable: true, configurable: true, get: () => intraSquadClubPlayers },
    isClosedFriendly: { enumerable: true, configurable: true, get: () => isClosedFriendly },
    isFriendlyFixture: { enumerable: true, configurable: true, get: () => isFriendlyFixture },
    isIntraSquad: { enumerable: true, configurable: true, get: () => isIntraSquad },
    isStaffRoleOccupied: { enumerable: true, configurable: true, get: () => isStaffRoleOccupied },
    normalizeFriendlyPrivacy: { enumerable: true, configurable: true, get: () => normalizeFriendlyPrivacy },
    normalizePlannedSubs: { enumerable: true, configurable: true, get: () => normalizePlannedSubs },
    parseSquads: { enumerable: true, configurable: true, get: () => parseSquads },
    pickBestTeam11: { enumerable: true, configurable: true, get: () => pickBestTeam11 },
    pruneUnavailableFromSavedLineups: { enumerable: true, configurable: true, get: () => pruneUnavailableFromSavedLineups },
    pubFriendly: { enumerable: true, configurable: true, get: () => pubFriendly },
    purgeAllClubFriendlies: { enumerable: true, configurable: true, get: () => purgeAllClubFriendlies },
    refundNtFriendlyIfNeeded: { enumerable: true, configurable: true, get: () => refundNtFriendlyIfNeeded },
    roleMetaFor: { enumerable: true, configurable: true, get: () => roleMetaFor },
    squadEditRequestView: { enumerable: true, configurable: true, get: () => squadEditRequestView },
    squadEditRequestsFor: { enumerable: true, configurable: true, get: () => squadEditRequestsFor },
    tryFinalizeFriendly: { enumerable: true, configurable: true, get: () => tryFinalizeFriendly },
    upcomingFriendlyBreaks: { enumerable: true, configurable: true, get: () => upcomingFriendlyBreaks }
  });

function evaluatePlannedSubsLegionLimit(
  subs: any[],
  starters: string[],
  limitOnPitch: number | null,
  dropViolations = false
): { ok: boolean; validSubs: any[]; starterLegion: number; maxLegion: number; error: string | null } {
  const isLegPid = (pid: string) => __srvCtx.isLegionnaire(__srvCtx.player(pid));
  const starterLegion = starters.filter(isLegPid).length;
  if (limitOnPitch == null) {
    return { ok: true, validSubs: [...subs], starterLegion, maxLegion: starterLegion, error: null };
  }
  const validSubs: any[] = [];
  let curAlwaysLeg = starterLegion;
  let extraCondLeg = 0;
  let maxLegion = starterLegion;
  const errors: string[] = [];

  let i = 0;
  while (i < subs.length) {
    const minVal = subs[i].minute;
    const condVal = subs[i].condition || "always";
    let j = i;
    while (j < subs.length && subs[j].minute === minVal && (subs[j].condition || "always") === condVal) j++;
    const batch = subs.slice(i, j);
    const batchDelta = batch.reduce((acc, ps) => acc + ((isLegPid(ps.inPid) ? 1 : 0) - (isLegPid(ps.outPid) ? 1 : 0)), 0);
    const projected = curAlwaysLeg + extraCondLeg + batchDelta;

    if (projected <= limitOnPitch) {
      if (projected > maxLegion) maxLegion = projected;
      validSubs.push(...batch);
      if (condVal === "always") curAlwaysLeg += batchDelta;
      else if (batchDelta > 0) extraCondLeg += batchDelta;
    } else if (dropViolations) {
      // Keep non-increasing subs (Leg->Rus or Rus->Rus) and drop only subs that would breach the limit
      const sortedBatch = [...batch].sort((a, b) => {
        const da = (isLegPid(a.inPid) ? 1 : 0) - (isLegPid(a.outPid) ? 1 : 0);
        const db = (isLegPid(b.inPid) ? 1 : 0) - (isLegPid(b.outPid) ? 1 : 0);
        return da - db;
      });
      let localDelta = 0;
      for (const ps of sortedBatch) {
        const d = (isLegPid(ps.inPid) ? 1 : 0) - (isLegPid(ps.outPid) ? 1 : 0);
        if (curAlwaysLeg + extraCondLeg + localDelta + d <= limitOnPitch) {
          validSubs.push(ps);
          localDelta += d;
        }
      }
      const nextProj = curAlwaysLeg + extraCondLeg + localDelta;
      if (nextProj > maxLegion) maxLegion = nextProj;
      if (condVal === "always") curAlwaysLeg += localDelta;
      else if (localDelta > 0) extraCondLeg += localDelta;
    } else {
      if (projected > maxLegion) maxLegion = projected;
      const culprit = batch.find((ps) => isLegPid(ps.inPid) && !isLegPid(ps.outPid)) || batch[0];
      const inName = __srvCtx.player(culprit.inPid)?.name || culprit.inPid;
      const outName = __srvCtx.player(culprit.outPid)?.name || culprit.outPid;
      const condNote = condVal === "always" && extraCondLeg > 0
        ? " (с учётом ранее запланированных условных замен)"
        : (condVal !== "always" ? " (при срабатывании условия замены)" : "");
      errors.push(`замена на ${minVal}' (${inName} вместо ${outName}) даёт ${projected}/${limitOnPitch} легионеров на поле${condNote}`);
      validSubs.push(...batch);
      if (condVal === "always") curAlwaysLeg += batchDelta;
      else if (batchDelta > 0) extraCondLeg += batchDelta;
    }
    i = j;
  }

  return {
    ok: errors.length === 0 && starterLegion <= limitOnPitch,
    validSubs,
    starterLegion,
    maxLegion,
    error: errors.length
      ? `Превышен лимит легионеров на поле при заменах (максимум ${limitOnPitch}): ${errors.join("; ")}. Сначала замените легионера на россиянина или игрока из ЕАЭС либо объедините встречные замены на одну минуту.`
      : null
  };
}
function parseFriendlySubFormatInput(b: any): string {
  if (!b || typeof b !== "object") return "auto";
  const rawCode = String(b.subFormat || "").trim().toLowerCase();
  if (rawCode === "custom") {
    return __srvCtx.normalizeSubFormatCode({
      maxSubs: b.subUnlimited ? null : b.customMaxSubs,
      maxWindows: b.winUnlimited ? null : b.customMaxWindows,
      subUnlimited: !!b.subUnlimited,
      winUnlimited: !!b.winUnlimited
    });
  }
  return __srvCtx.normalizeSubFormatCode(b.subFormat);
}
function parseFriendlyMatchFormatInput(b: any): string {
  if (!b || typeof b !== "object") return "auto";
  const rawCode = String(b.matchFormat || "").trim().toLowerCase();
  if (rawCode === "custom") {
    return __srvCtx.normalizeMatchFormatCode({
      periodsCount: b.customPeriods ?? b.periodsCount,
      periodMinutes: b.customPeriodMinutes ?? b.periodMinutes
    });
  }
  return __srvCtx.normalizeMatchFormatCode(b.matchFormat);
}
function parseFriendlyTieBreakerInput(b: any) {
  if (!b || typeof b !== "object") {
    return { tieBreakerMode: "auto" as FriendlyTieBreakerMode, extraFormat: "2x15", goldenGoal: false, shootoutKicks: 5 };
  }
  const mode = __srvCtx.normalizeTieBreakerMode(b.tieBreakerMode ?? b.friendlyTieBreaker);
  const ep = __srvCtx.clamp(Math.round(Number(b.extraPeriods ?? b.friendlyExtraPeriods ?? 2) || 2), 1, 2);
  const epm = __srvCtx.clamp(Math.round(Number(b.extraPeriodMinutes ?? b.friendlyExtraPeriodMinutes ?? 15) || 15), 3, 30);
  const parsedFromCode = __srvCtx.parseExtraFormatCode(b.extraFormat ?? b.friendlyExtraFormat);
  const finalEp = parsedFromCode ? parsedFromCode.periods : ep;
  const finalEpm = parsedFromCode ? parsedFromCode.periodMinutes : epm;
  const goldenGoal = !!(b.goldenGoal ?? b.friendlyGoldenGoal);
  const kicksRaw = Number(b.shootoutKicks ?? b.friendlyShootoutKicks ?? 5);
  const shootoutKicks = Number.isFinite(kicksRaw) && kicksRaw > 0 ? __srvCtx.clamp(Math.round(kicksRaw), 1, 10) : 5;
  return {
    tieBreakerMode: mode,
    extraFormat: `${finalEp}x${finalEpm}`,
    goldenGoal,
    shootoutKicks
  };
}
function normalizePlannedSubs(rawSubs: any, starters: string[], bench: string[], opts?: { legionLimitOnPitch?: number | null; maxSubs?: number | null; maxMinute?: number | null }) {
  if (!Array.isArray(rawSubs) || !starters.length || !bench.length) return [];
  const maxSubs = opts && "maxSubs" in opts ? opts.maxSubs : 5;
  if (maxSubs === 0) return [];
  const maxMin = __srvCtx.clamp(Math.round(Number(opts?.maxMinute) || 90), 5, 240);
  const defMin = Math.min(65, Math.max(1, maxMin - Math.max(1, Math.round(maxMin * 0.1))));
  const starterSet = new Set(starters);
  const benchSet = new Set(bench);
  const items = rawSubs
    .filter((x) => x && typeof x === "object")
    .map((x, idx) => ({
      idx,
      minute: __srvCtx.clamp(Math.round(Number(x.minute) || defMin), 1, maxMin),
      outPid: String(x.outPid || "").trim(),
      inPid: String(x.inPid || "").trim(),
      condition: __srvCtx.SUB_COND_LABELS[String(x.condition || "")] ? String(x.condition) : "always",
      note: String(x.note || "").replace(/[<>]/g, "").trim().slice(0, 120)
    }))
    .sort((a, b) => a.minute - b.minute || a.idx - b.idx);
  const out: any[] = [];
  const usedIn = new Set<string>();
  const usedOut = new Set<string>();
  const onPitchAfterPrior = new Set<string>(starterSet);
  for (const item of items) {
    if (maxSubs != null && out.length >= maxSubs) break;
    if (!item.outPid || !item.inPid || item.outPid === item.inPid) continue;
    if (!benchSet.has(item.inPid) || usedIn.has(item.inPid)) continue;
    if (!onPitchAfterPrior.has(item.outPid) || usedOut.has(item.outPid)) continue;
    usedIn.add(item.inPid);
    usedOut.add(item.outPid);
    onPitchAfterPrior.delete(item.outPid);
    onPitchAfterPrior.add(item.inPid);
    out.push({
      minute: item.minute,
      outPid: item.outPid,
      inPid: item.inPid,
      condition: item.condition,
      ...(item.note ? { note: item.note } : {})
    });
  }
  if (opts?.legionLimitOnPitch != null) {
    return evaluatePlannedSubsLegionLimit(out, starters, opts.legionLimitOnPitch, true).validSubs;
  }
  return out;
}
function pickBestTeam11(candidates: any[]): { formation: string; starters: any[] } {
  if (!candidates.length) return { formation: "4-3-3", starters: [] };
  const candScore = (c: any) => Number(c?.score ?? c?.rating ?? c?.avgRating ?? 0);
  const sorted = [...candidates].sort((a, b) =>
    candScore(b) - candScore(a) ||
    (b.g || 0) - (a.g || 0) ||
    (b.a || 0) - (a.a || 0) ||
    (b.sv || 0) - (a.sv || 0) ||
    (b.min || 0) - (a.min || 0)
  );
  const deduped: any[] = [];
  const seenIds = new Set<string>();
  for (const c of sorted) {
    const id = String(c.pid || c.playerId || c.name);
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    deduped.push(c);
  }
  const gkPool = deduped.filter((c) => __srvCtx.awardPosBucket(c.pos) === "gk");
  const defPool = deduped.filter((c) => __srvCtx.awardPosBucket(c.pos) === "def");
  const midPool = deduped.filter((c) => __srvCtx.awardPosBucket(c.pos) === "mid");
  const fwdPool = deduped.filter((c) => __srvCtx.awardPosBucket(c.pos) === "fwd");

  const gks = gkPool.slice(0, 1).map((c) => ({ ...c, slotPos: "ВР" }));

  // Реалистичные футбольные схемы [защитники, полузащитники, нападающие] (в сумме 10 полевых)
  // Подбираем лучших игроков под тактические слоты каждой линии (ЛЗ/ЦЗ/ПЗ, ОП/ЦП/АП, ЛВ/ЦФ/ПВ),
  // чтобы правый защитник (ПЗ) не вытеснял центрального (ЦЗ) и наоборот.
  const FORMATIONS: Array<[number, number, number]> = [
    [4, 3, 3],
    [4, 4, 2],
    [3, 5, 2],
    [3, 4, 3],
    [4, 5, 1],
    [3, 6, 1],
    [5, 3, 2],
    [5, 4, 1],
    [5, 2, 3],
    [4, 2, 4]
  ];

  let bestCombo: { formation: string; defs: any[]; mids: any[]; fwds: any[]; total: number; contrib: number } | null = null;
  for (const [d, m, f] of FORMATIONS) {
    if (defPool.length < d || midPool.length < m || fwdPool.length < f) continue;
    const { defSlots, midSlots, fwdSlots } = __srvCtx.awardLineSlots(d, m, f);
    const defs = __srvCtx.awardMatchLine(defPool, defSlots, candScore);
    const mids = __srvCtx.awardMatchLine(midPool, midSlots, candScore);
    const fwds = __srvCtx.awardMatchLine(fwdPool, fwdSlots, candScore);
    if (!defs || !mids || !fwds) continue;
    const picked = [...defs, ...mids, ...fwds];
    const total = +picked.reduce((s, c) => s + candScore(c) - __srvCtx.awardLineSlotPenalty(c, c.slotPos), 0).toFixed(4);
    const contrib = picked.reduce((s, c) => s + (c.g || 0) * 0.05 + (c.a || 0) * 0.03 + (c.min || 0) * 0.0001, 0);
    if (
      !bestCombo ||
      total > bestCombo.total + 1e-6 ||
      (Math.abs(total - bestCombo.total) <= 1e-6 && contrib > bestCombo.contrib + 1e-6)
    ) {
      bestCombo = { formation: `${d}-${m}-${f}`, defs, mids, fwds, total, contrib };
    }
  }

  if (bestCombo) {
    return {
      formation: bestCombo.formation,
      starters: [...gks, ...bestCombo.defs, ...bestCombo.mids, ...bestCombo.fwds]
    };
  }

  // Запасной вариант при неполном пуле игроков (например, в туре сыгран 1 матч и не хватает игроков одной линии)
  const used = new Set<string>(gks.map((c) => String(c.pid || c.playerId || c.name)));
  const outfield: any[] = [];
  for (const c of deduped) {
    if (outfield.length >= 10) break;
    const id = String(c.pid || c.playerId || c.name);
    if (used.has(id)) continue;
    if (__srvCtx.awardPosBucket(c.pos) === "gk" && gks.length >= 1) continue;
    used.add(id);
    outfield.push(c);
  }
  const DEF_X: Record<string, number> = { "ЛЗ": 0, "ЛФЗ": 0, "ЦЗ": 1, "ПЗ": 2, "ПФЗ": 2 };
  const MID_X: Record<string, number> = { "ЛП": 0, "ОП": 1, "ЦП": 2, "АП": 3, "ПП": 4 };
  const FWD_X: Record<string, number> = { "ЛВ": 0, "ЦФ": 1, "ПВ": 2 };
  const defs = outfield.filter((c) => __srvCtx.awardPosBucket(c.pos) === "def").sort((a, b) => (DEF_X[__srvCtx.awardNormPos(a.pos)] ?? 1) - (DEF_X[__srvCtx.awardNormPos(b.pos)] ?? 1));
  const mids = outfield.filter((c) => __srvCtx.awardPosBucket(c.pos) === "mid").sort((a, b) => (MID_X[__srvCtx.awardNormPos(a.pos)] ?? 2) - (MID_X[__srvCtx.awardNormPos(b.pos)] ?? 2));
  const fwds = outfield.filter((c) => __srvCtx.awardPosBucket(c.pos) === "fwd").sort((a, b) => (FWD_X[__srvCtx.awardNormPos(a.pos)] ?? 1) - (FWD_X[__srvCtx.awardNormPos(b.pos)] ?? 1));
  const fm = outfield.length === 10 && (defs.length + mids.length + fwds.length === 10)
    ? `${defs.length}-${mids.length}-${fwds.length}`
    : "4-3-3";
  return {
    formation: fm,
    starters: [...gks, ...defs, ...mids, ...fwds]
  };
}
function parseSquads(text: string) {
  if (!text || typeof text !== "string") return { clubs: [] };
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const clubsMap: Record<string, any[]> = {};
  let currentTeam = "\u041A\u043E\u043C\u0430\u043D\u0434\u0430";
  for (const line of lines) {
    if (line.startsWith("#") || line.startsWith("===")) {
      currentTeam = line.replace(/^[#=\s]+/, "").trim();
      continue;
    }
    const parts = line.split(/[,\t;|]+/).map((p) => p.trim());
    if (parts.length >= 2) {
      if (!clubsMap[currentTeam]) clubsMap[currentTeam] = [];
      clubsMap[currentTeam].push({
        name: parts.length > 2 ? parts[1] : parts[0],
        pos: parts[parts.length - 1] || "\u041D\u0410\u041F",
        number: parseInt(parts[2], 10) || Math.floor(Math.random() * 99) + 1
      });
    }
  }
  const clubs = Object.entries(clubsMap).map(([name, players]) => ({ name, players }));
  return { clubs };
}
function generateFullSquad(team2: any) {
  const tid = team2.id || team2;
  const tName = team2.name || "\u041A\u043B\u0443\u0431";
  const comp = team2.comp || "rpl";
  const tierMult = comp === "rpl" ? 1 : comp === "fnl" ? 0.35 : 0.14;
  const positions = [
    "\u0412\u0420",
    "\u0412\u0420",
    "\u0412\u0420",
    "\u0417\u0410\u0429",
    "\u0417\u0410\u0429",
    "\u0417\u0410\u0429",
    "\u0417\u0410\u0429",
    "\u0417\u0410\u0429",
    "\u0417\u0410\u0429",
    "\u0417\u0410\u0429",
    "\u041F\u0417",
    "\u041F\u0417",
    "\u041F\u0417",
    "\u041F\u0417",
    "\u041F\u0417",
    "\u041F\u0417",
    "\u041F\u0417",
    "\u041D\u0410\u041F",
    "\u041D\u0410\u041F",
    "\u041D\u0410\u041F",
    "\u041D\u0410\u041F"
  ];
  return positions.map((pos, idx) => {
    const fn = __srvCtx.RUSSIAN_FIRST_NAMES[Math.floor(Math.random() * __srvCtx.RUSSIAN_FIRST_NAMES.length)];
    const ln = __srvCtx.RUSSIAN_LAST_NAMES[Math.floor(Math.random() * __srvCtx.RUSSIAN_LAST_NAMES.length)];
    const num = idx + 1;
    const mvRaw = Math.round((8e5 + Math.random() * 14e5) * tierMult);
    const salRaw = Math.round((6e4 + Math.random() * 12e4) * tierMult);
    return {
      id: `p_${tid}_${idx + 1}`,
      teamId: tid,
      name: `${fn} ${ln}`,
      pos,
      num,
      age: Math.floor(19 + Math.random() * 14),
      nation: "\u0420\u043E\u0441\u0441\u0438\u044F",
      marketValue: mvRaw,
      salary: salRaw
    };
  });
}
function generateForeignNationalSquad(teamObj: any, country: string, isU21: boolean) {
  const tid = teamObj.id;
  const curYear = parseInt(String(__srvCtx.db?.settings?.season || __srvCtx.S()).slice(0, 4), 10) || 2026;
  const preset = __srvCtx.resolvePresetForeignNational(country || teamObj?.country || teamObj?.name);
  if (preset) {
    const presetPlayers = __srvCtx.buildPresetForeignPlayers(preset, tid, isU21, curYear);
    const keepIds = new Set(presetPlayers.map((p) => p.id));
    // Remove synthetic or stale players on this foreign national team
    __srvCtx.db.players = (__srvCtx.db.players || []).filter((p) => p.teamId !== tid || keepIds.has(p.id));
    const ids: string[] = [];
    for (const np of presetPlayers) {
      const existing = __srvCtx.player(np.id);
      if (existing) {
        Object.assign(existing, np);
      } else {
        __srvCtx.db.players.push(np);
      }
      ids.push(np.id);
    }
    __srvCtx.db.squads[tid] = ids;
    return ids;
  }
  const key = String(country || "").trim().toLowerCase();
  const bank = __srvCtx.FOREIGN_NT_NAME_BANKS[key] || { capital: country, stadium: `Национальный стадион (${country})`, coach: `Главный тренер (${country})`, first: __srvCtx.FOREIGN_NT_FALLBACK_FIRST, last: __srvCtx.FOREIGN_NT_FALLBACK_LAST };
  const positions = [
    "ВР", "ВР", "ВР",
    "ПЗ", "ЦЗ", "ЦЗ", "ЛЗ", "ЦЗ", "ЦЗ", "ПЗ", "ЛЗ",
    "ОП", "ЦП", "АП", "ЦП", "ОП", "ПП", "ЛП",
    "ПВ", "ЛВ", "ЦФ", "ЦФ", "ПВ"
  ];
  const ids: string[] = [];
  const usedNames = new Set<string>();
  for (let idx = 0; idx < positions.length; idx++) {
    const pos = positions[idx];
    let fullName = "";
    for (let tryN = 0; tryN < 12; tryN++) {
      const fn = bank.first[(idx * 3 + tryN) % bank.first.length];
      const ln = bank.last[(idx * 5 + tryN * 2) % bank.last.length];
      const cand = `${fn} ${ln}`;
      if (!usedNames.has(cand)) { fullName = cand; break; }
    }
    if (!fullName) fullName = `${bank.first[idx % bank.first.length]} ${bank.last[idx % bank.last.length]} ${idx + 1}`;
    usedNames.add(fullName);
    const pAge = isU21 ? (18 + (idx % 4)) : (20 + (idx % 12));
    const birthYear = curYear - pAge;
    const birthMonth = String((idx % 12) + 1).padStart(2, "0");
    const birthDay = String(((idx * 3) % 27) + 1).padStart(2, "0");
    const pid = `p_${tid}_${idx + 1}`;
    const existing = __srvCtx.player(pid);
    if (!existing) {
      __srvCtx.db.players.push({
        id: pid,
        teamId: tid,
        name: fullName,
        pos,
        altPositions: [],
        num: idx + 1,
        born: `${birthYear}-${birthMonth}-${birthDay}`,
        age: pAge,
        nation: country,
        foot: idx % 4 === 0 ? "левая" : "правая",
        playedForOtherNationalTeam: true,
        otherNationalTeam: country,
        foreignNational: true,
        style: pos === "ВР" ? "надёжный на линии и при выходах" : "сбалансированный, дисциплинированный",
        stats2y: `Игрок национальной сборной ${country}${isU21 ? " U21" : ""}`,
        form: "готовится к матчу сборной в отличном тонусе",
        character: "выдержанный, заряжен на матч сборной"
      });
    }
    ids.push(pid);
  }
  __srvCtx.db.squads[tid] = ids;
  return ids;
}
function ensureRussiaNationalSquadForSim(ntType: "main" | "u21") {
  const nt = __srvCtx.ensureNationalTeam(ntType);
  if (__srvCtx.ntActiveIds(ntType).length >= 15) return false;
  let existingExt = Array.isArray(nt.current.extended) ? nt.current.extended.filter((id: string) => !!__srvCtx.player(id)) : [];
  let pool2 = (__srvCtx.db.players || []).filter((p) => __srvCtx.isRussianNationalEligible(p, ntType) && !p.foreignNational);
  if (ntType === "u21") {
    const seniorSet = __srvCtx.getSeniorNationalCalledIds();
    if (seniorSet.size) {
      pool2 = pool2.filter((p) => !seniorSet.has(p.id));
      existingExt = existingExt.filter((id: string) => !seniorSet.has(id));
    }
  }
  const selectBest = (candidatesPool: any[], limit: number) => {
    const scored = candidatesPool
      .map((p) => ({ p, st: __srvCtx.getPlayerNationalStats(p) }))
      .sort((a, b) => ((b.st.avgRating || 0) * 10 + (b.st.goals || 0) * 2 + (b.st.matches || 0)) - ((a.st.avgRating || 0) * 10 + (a.st.goals || 0) * 2 + (a.st.matches || 0)));
    const chosen: string[] = [];
    const have = new Set<string>();
    const quotas = [
      { poses: new Set(["ВР"]), min: 3 },
      { poses: new Set(["ЦЗ", "ЛЗ", "ПЗ", "ЛФЗ", "ПФЗ"]), min: 8 },
      { poses: new Set(["ОП", "ЦП", "ПП", "ЛП", "АП"]), min: 8 },
      { poses: new Set(["ЦФ", "ПВ", "ЛВ", "СТ"]), min: 4 }
    ];
    for (const q of quotas) {
      let taken = 0;
      for (const item of scored) {
        if (taken >= q.min || chosen.length >= limit) break;
        if (!have.has(item.p.id) && q.poses.has(String(item.p.pos || ""))) {
          chosen.push(item.p.id);
          have.add(item.p.id);
          taken++;
        }
      }
    }
    for (const item of scored) {
      if (chosen.length >= limit) break;
      if (!have.has(item.p.id)) {
        chosen.push(item.p.id);
        have.add(item.p.id);
      }
    }
    return chosen;
  };
  if (existingExt.length >= 15) {
    const extSet = new Set(existingExt);
    const extPool = pool2.filter((p) => extSet.has(p.id));
    const finalChosen = selectBest(extPool.length >= 15 ? extPool : existingExt.map(__srvCtx.player).filter(Boolean), 25);
    if (!finalChosen.length) return false;
    nt.current.final = finalChosen;
    if (ntType === "main") __srvCtx.removeSeniorCalledFromU21();
    return true;
  }
  const extChosen = selectBest(pool2, 40);
  if (!extChosen.length) return false;
  nt.current.extended = extChosen.slice();
  const extSet = new Set(extChosen);
  nt.current.final = selectBest(pool2.filter((p) => extSet.has(p.id)), 25);
  if (ntType === "main") __srvCtx.removeSeniorCalledFromU21();
  return true;
}
function ensureApprovedFriendlyFixtures() {
  if (!__srvCtx.db || __srvCtx.db._wipedEmpty || !Array.isArray(__srvCtx.db.friendlyRequests)) return false;
  let ch = false;
  for (const r of __srvCtx.db.friendlyRequests) {
    if (!r) continue;
    const clubOk = !r.needOpponentApproval || r.opponentApproval === "approved";
    if (r.status === "pending" && r.adminApproval === "approved" && clubOk) {
      const res = tryFinalizeFriendly(r);
      if (res?.executed) ch = true;
      continue;
    }
    if (r.status === "approved" && (!r.fixtureId || !__srvCtx.fx(r.fixtureId))) {
      const isIntra = !!r.intraSquad;
      const A = __srvCtx.team(r.clubId);
      const B = isIntra ? A : __srvCtx.team(r.opponentId);
      if (!A || !B) continue;
      const gameDate = r.gameDate || r.date;
      const gameTime = r.gameTime || r.time || "15:00";
      const realDate = r.realDate || r.date;
      const realTime = r.realTime || r.time || "19:00";
      const place = __srvCtx.friendlyPlace(r);
      const fid = r.fixtureId || __srvCtx.uid();
      const f: any = {
        id: fid,
        season: __srvCtx.S(),
        comp: __srvCtx.FRIENDLY_COMP,
        round: 1,
        label: isIntra ? "Внутрикомандный спарринг" : "Товарищеский матч",
        note: r.conditions,
        date: gameDate,
        time: gameTime,
        gameDate,
        gameTime,
        realDate,
        realTime,
        home: place.home,
        away: place.away,
        intraSquad: isIntra || void 0,
        homeLabel: isIntra ? (r.homeLabel || "Основа") : void 0,
        awayLabel: isIntra ? (r.awayLabel || "Запас") : void 0,
        status: "scheduled",
        hg: null,
        ag: null,
        pos: 0,
        friendlyId: r.id,
        friendlyBudget: isIntra ? 0 : Math.round(Number(r.budget) || 0),
        friendlyConditions: r.conditions,
        friendlySubFormat: r.subFormat || void 0,
        friendlyMatchFormat: r.matchFormat || void 0,
        friendlyVarMode: r.varMode || void 0,
        varEnabled: __srvCtx.resolveMatchVarRule(r).enabled,
        friendlyTieBreaker: r.tieBreakerMode || void 0,
        friendlyExtraFormat: r.extraFormat || void 0,
        friendlyGoldenGoal: r.goldenGoal ? true : void 0,
        friendlyShootoutKicks: r.shootoutKicks || void 0,
        nationalType: r.nationalType || void 0,
        neutralField: place.neutral,
        stadium: place.neutral ? `${place.stadium} (нейтральное поле${place.city ? ", г. " + place.city : ""})` : place.stadium,
        city: place.city || void 0
      };
      if (!f.city) delete f.city;
      if (!f.intraSquad) {
        delete f.intraSquad;
        delete f.homeLabel;
        delete f.awayLabel;
      }
      __srvCtx.db.fixtures.push(f);
      try { __srvCtx.assignFixtureWeather(f); } catch {}
      r.fixtureId = f.id;
      ch = true;
    }
  }
  if (ch) __srvCtx.invalidateAgg();
  return ch;
}
function isFriendlyFixture(f: any) {
  if (!f) return false;
  const c = String(f.comp || "");
  return c === __srvCtx.FRIENDLY_COMP || c === "friendly" || c === "intra_squad" || !!f.intraSquad;
}
function parseFormationNums(formation: string): number[] {
  const raw = String(formation || "").trim();
  const matches = raw.match(/\d+/g);
  if (!matches || !matches.length) return [4, 3, 3];
  const nums = matches.slice(0, 14).map((x) => Math.max(0, Math.min(20, Math.round(Number(x)))));
  return nums.some((x) => x > 0) ? nums : [4, 3, 3];
}
function normalizeFormationStr(raw: any): string {
  const s = String(raw || "").replace(/[<>]/g, "").trim();
  if (!s) return "4-3-3";
  if (/^\d+(?:[-/\s.,:]+\d+)*$/.test(s)) {
    const nums = parseFormationNums(s);
    return nums.join("-").slice(0, 36) || "4-3-3";
  }
  return s.slice(0, 36) || "4-3-3";
}
function formationSlots(formation: string, targetCount = 11) {
  const nTarget = Math.max(1, Math.min(11, Math.round(Number(targetCount) || 11)));
  const nums = parseFormationNums(formation);
  const sumAll = nums.reduce((a, b) => a + b, 0);
  const hasExplicitGk = nums.length >= 2 && nums[0] === 1 && sumAll === nTarget;
  const outfield = (hasExplicitGk ? nums.slice(1) : nums).filter((x) => x > 0);
  const lines = outfield.length ? outfield : [4, 3, 3];
  const slots: string[] = ["ВР"];
  for (let i = 0; i < lines.length; i++) {
    slots.push(...__srvCtx.buildOutfieldLineSlots(lines[i], i, lines.length));
  }
  while (slots.length < nTarget) slots.push("ЦП");
  return slots.slice(0, nTarget);
}
function evaluatePositionFit(playerOrPos: any, slotPos: string) {
  const positions = __srvCtx.playerPositions(playerOrPos);
  const prim = positions[0] || "\u0426\u041F";
  const slot = __srvCtx.normPosCode(slotPos);
  if (prim === slot) {
    return { cost: 0, severity: "exact", label: "\u043D\u0430 \u0440\u043E\u0434\u043D\u043E\u0439 \u043F\u043E\u0437\u0438\u0446\u0438\u0438", note: "" };
  }
  if (positions.slice(1).includes(slot)) {
    return { cost: 0.5, severity: "exact", label: "\u043D\u0430 \u0434\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0439 \u043F\u043E\u0437\u0438\u0446\u0438\u0438", note: "" };
  }
  let best = __srvCtx.evaluateSinglePositionFit(prim, slot);
  for (const alt of positions.slice(1)) {
    const cand = __srvCtx.evaluateSinglePositionFit(alt, slot);
    if (cand.cost < best.cost) best = cand;
  }
  return best;
}
function repairSavedLineupSlotsIfCorrupted(L: any): boolean {
  if (!L || typeof L !== "object" || !Array.isArray(L.starters) || !L.starters.length) return false;
  if (!Array.isArray(L.slots) || !L.slots.length) return false;
  if (!__srvCtx.areExplicitSlotsCorrupted(L.slots, L.starters, L.formation)) return false;
  const sr = assignFormationSlots(L.formation || "4-3-3", L.starters);
  if (sr.entries.length === L.starters.length) {
    L.starters = sr.entries.map((e: any) => e.pid);
    L.slots = sr.entries.map((e: any) => ({ slot: e.slotPos, pid: e.pid }));
  } else {
    delete L.slots;
  }
  return true;
}
function assignFormationSlots(formation: string, starterIds: string[], explicitSlots?: any, posLookup?: Record<string, string>) {
  const starters = (starterIds || []).slice(0, 11);
  if (!starters.length) return { entries: [] as any[], byPid: {} as Record<string, any> };
  const slots = formationSlots(formation, starters.length);
  const validSet = new Set(starters);
  if (Array.isArray(explicitSlots) && explicitSlots.length === starters.length && !__srvCtx.areExplicitSlotsCorrupted(explicitSlots, starters, formation, posLookup)) {
    const seen = new Set<string>();
    const parsed: any[] = [];
    let ok = true;
    for (let i = 0; i < starters.length; i++) {
      const item = explicitSlots[i];
      const pid = String(typeof item === "string" ? item : item?.pid || "").trim();
      const rawSlot = typeof item === "object" && item?.slot ? __srvCtx.normPosCode(String(item.slot)) : "";
      const slotPos = __srvCtx.POSES.includes(rawSlot) ? rawSlot : (slots[i] || "ЦП");
      if (!pid || !validSet.has(pid) || seen.has(pid)) {
        ok = false;
        break;
      }
      seen.add(pid);
      const p = __srvCtx.player(pid);
      const nat = p?.pos || posLookup?.[pid] || "ЦП";
      parsed.push({ slotIndex: i, slotPos, pid, naturalPos: nat, positions: __srvCtx.playerPositions(p || nat), fit: evaluatePositionFit(p || nat, slotPos) });
    }
    if (ok && seen.size === starters.length) {
      const byPid: Record<string, any> = {};
      for (const e of parsed) byPid[e.pid] = e;
      return { entries: parsed, byPid };
    }
  }
  const n = starters.length;
  const assign = new Array(n).fill(-1);
  const usedP = new Set<number>();
  const costs = Array.from({ length: n }, (_, si) =>
    Array.from({ length: n }, (__, pi) => evaluatePositionFit(__srvCtx.player(starters[pi]) || posLookup?.[starters[pi]] || "ЦП", slots[si] || "ЦП").cost)
  );
  // Greedy pass ordered by best minimum cost, then 2-opt swap refinement to global optimum
  const slotOrder = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.min(...costs[a]) - Math.min(...costs[b]));
  for (const si of slotOrder) {
    let bestPi = -1, bestCost = Infinity;
    for (let pi = 0; pi < n; pi++) {
      if (!usedP.has(pi) && costs[si][pi] < bestCost) {
        bestCost = costs[si][pi];
        bestPi = pi;
      }
    }
    assign[si] = bestPi;
    usedP.add(bestPi);
  }
  let improved = true;
  for (let iter = 0; iter < 50 && improved; iter++) {
    improved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const cur = costs[i][assign[i]] + costs[j][assign[j]];
        const swapped = costs[i][assign[j]] + costs[j][assign[i]];
        if (swapped < cur) {
          const tmp = assign[i];
          assign[i] = assign[j];
          assign[j] = tmp;
          improved = true;
        }
      }
    }
  }
  const entries: any[] = [];
  const byPid: Record<string, any> = {};
  for (let i = 0; i < n; i++) {
    const pid = starters[assign[i]];
    const slotPos = slots[i] || "ЦП";
    const p = __srvCtx.player(pid);
    const nat = p?.pos || posLookup?.[pid] || "ЦП";
    const entry = { slotIndex: i, slotPos, pid, naturalPos: nat, positions: __srvCtx.playerPositions(p || nat), fit: evaluatePositionFit(p || nat, slotPos) };
    entries.push(entry);
    byPid[pid] = entry;
  }
  return { entries, byPid };
}
function parseFormation(f: any) {
  const raw = parseFormationNums(f || "4-3-3");
  const sumAll = raw.reduce((a, b) => a + b, 0);
  const n = (raw.length >= 2 && raw[0] === 1 && sumAll === 11 ? raw.slice(1) : raw).filter((x) => x > 0);
  if (!n.length) return { def: 4, mid: 3, fwd: 3 };
  if (n.length === 1) {
    const tot = n[0];
    const def = Math.max(1, Math.round(tot * 0.35));
    const fwd = Math.max(1, Math.round(tot * 0.25));
    return { def, mid: Math.max(0, tot - def - fwd), fwd };
  }
  const def = n[0];
  const fwd = n[n.length - 1];
  const mid = n.length >= 3 ? n.slice(1, -1).reduce((a, b) => a + b, 0) : Math.max(0, 10 - def - fwd);
  return { def, mid: Math.max(0, mid), fwd };
}
function isIntraSquad(f: any): boolean {
  return !!(f && (f.intraSquad || (f.home && f.away && f.home === f.away)));
}
function intraSquadClubPlayers(tid: string): any[] {
  const seen = new Set<string>();
  const out: any[] = [];
  for (const p of [...__srvCtx.squadOf(tid), ...__srvCtx.rosterOf(tid)]) {
    if (p?.id && !seen.has(p.id)) {
      seen.add(p.id);
      out.push(p);
    }
  }
  return out;
}
function sanitizeLineupForFixture(L: any, tid: string, f: any) {
  if (!L || typeof L !== "object" || !f) return L;
  const unrestricted = !!f.noRestrictions;
  const basePlayers = (isIntraSquad(f) || unrestricted) ? intraSquadClubPlayers(tid) : __srvCtx.squadOf(tid);
  const validPool = new Set(basePlayers.map((p) => p.id));
  const isPidMatchAvail = (id: string) => {
    if (!id || !validPool.has(id)) return false;
    if (unrestricted) return true;
    const p = __srvCtx.player(id);
    return __srvCtx.isAvail(p, f.date, f.comp, tid);
  };
  const rawStarters = Array.isArray(L.starters) ? L.starters : [];
  const rawBench = Array.isArray(L.bench) ? L.bench : [];
  const starters: string[] = [];
  const seen = new Set<string>();
  for (const id of rawStarters) {
    if (!seen.has(id) && isPidMatchAvail(id)) {
      starters.push(id);
      seen.add(id);
    }
  }
  const bench: string[] = [];
  for (const id of rawBench) {
    if (!seen.has(id) && isPidMatchAvail(id)) {
      bench.push(id);
      seen.add(id);
    }
  }
  const stSet = new Set(starters);
  const slots = Array.isArray(L.slots) ? L.slots.filter((s: any) => s && stSet.has(s.pid)) : void 0;
  const legLimit = __srvCtx.getFixtureLegionLimit(f, tid);
  const subRules = __srvCtx.resolveMatchSubRules(f);
  const matchFmt = __srvCtx.resolveMatchFormat(f);
  const plannedSubs = normalizePlannedSubs(L.plannedSubs, starters, bench, { legionLimitOnPitch: legLimit?.onPitch ?? null, maxSubs: unrestricted ? null : subRules.maxSubs, maxMinute: matchFmt.totalMinutes });
  return {
    ...L,
    starters,
    bench,
    ...(slots ? { slots } : {}),
    plannedSubs
  };
}
function pruneUnavailableFromSavedLineups(targetTid?: string) {
  let changed = false;
  if (__srvCtx.db?.tactics && typeof __srvCtx.db.tactics === "object") {
    for (const [tid, tac] of Object.entries(__srvCtx.db.tactics) as [string, any][]) {
      if (targetTid && tid !== targetTid) continue;
      if (repairSavedLineupSlotsIfCorrupted(tac)) changed = true;
    }
  }
  if (!__srvCtx.db?.lineups || typeof __srvCtx.db.lineups !== "object") return changed;
  for (const f of __srvCtx.db.fixtures || []) {
    if (f.status !== "scheduled") continue;
    for (const side of ["home", "away"] as const) {
      const tid = f[side];
      if (!tid || (targetTid && tid !== targetTid)) continue;
      const k = __srvCtx.lineupKey(f, tid, side);
      const L = __srvCtx.db.lineups[k];
      if (!L) continue;
      const slotsRepaired = repairSavedLineupSlotsIfCorrupted(L);
      const next = sanitizeLineupForFixture(L, tid, f);
      if (
        slotsRepaired ||
        next.starters.length !== (Array.isArray(L.starters) ? L.starters.length : 0) ||
        next.bench.length !== (Array.isArray(L.bench) ? L.bench.length : 0) ||
        (next.plannedSubs || []).length !== (Array.isArray(L.plannedSubs) ? L.plannedSubs.length : 0) ||
        (next.slots || []).length !== (Array.isArray(L.slots) ? L.slots.length : 0)
      ) {
        __srvCtx.db.lineups[k] = next;
        changed = true;
      }
    }
  }
  return changed;
}
function fixLineup(L: any, tid: string, f: any, allowLoan = false, excludePids?: Set<string>) {
  const intra = isIntraSquad(f);
  const unrestricted = !!f?.noRestrictions;
  const ownSq = (intra || unrestricted) ? intraSquadClubPlayers(tid) : __srvCtx.squadOf(tid);
  const ownIds = new Set<string>(ownSq.map((p) => p.id));
  const sq = ownSq;
  const ok = new Set<string>(sq.filter((p) => (unrestricted || __srvCtx.isAvail(p, f.date, f.comp, tid)) && !(excludePids && excludePids.has(p.id))).map((p) => p.id));
  const F = parseFormation(L.formation);
  const used = /* @__PURE__ */ new Set<string>();
  const starters: string[] = [];
  const limit = __srvCtx.getFixtureLegionLimit(f, tid);
  let legCount = 0;
  for (const id of L.starters || []) {
    if (ok.has(id) && !used.has(id)) {
      const p = __srvCtx.player(id);
      const isLeg = limit ? __srvCtx.isLegionnaire(p) : false;
      if (isLeg && limit?.onPitch != null && legCount >= limit.onPitch) {
        continue;
      }
      starters.push(id);
      used.add(id);
      if (isLeg) legCount++;
    }
  }
  const keepCustomPartial = unrestricted && Array.isArray(L.starters) && starters.length > 0 && (allowLoan || !!L.at);
  const selScore = (p: any) => {
    const mv = Number(p?.marketValue || 0);
    const mvMln = mv >= 1000 ? mv / 1e6 : mv;
    const rat = Number(p?.avgRating || (Number(p?.rating) > 0 && Number(p?.rating) <= 10.5 ? p.rating : 0));
    return (Number(p?.matches) || 0) * 0.4 + (Number(p?.goals) || 0) * 1.5 + (Number(p?.assists) || 0) * 1.2 + rat * 1.5 + Math.log10(1 + Math.max(0, mvMln)) * 4;
  };
  const avail = sq.filter((p) => ok.has(p.id)).sort((a, b) => selScore(b) - selScore(a));
  if (!keepCustomPartial) {
    const hasGK = starters.some((id) => __srvCtx.playerPositions(__srvCtx.player(id)).includes("\u0412\u0420"));
    if (!hasGK) {
      const g = sq.find((p) => ok.has(p.id) && p.pos === "\u0412\u0420" && !used.has(p.id)) || sq.find((p) => ok.has(p.id) && __srvCtx.playerPositions(p).includes("\u0412\u0420") && !used.has(p.id));
      if (g) {
        if (starters.length >= 11) {
          const popped = starters.pop()!;
          used.delete(popped);
          if (limit && __srvCtx.isLegionnaire(__srvCtx.player(popped))) legCount--;
        }
        starters.push(g.id);
        used.add(g.id);
        if (limit && __srvCtx.isLegionnaire(g)) legCount++;
      }
    }
    if (starters.length < 11) {
      const cnt: Record<string, number> = { gk: 0, def: 0, mid: 0, fwd: 0 };
      for (const id of starters) {
        const g = __srvCtx.GROUP[__srvCtx.player(id)?.pos || ""] || "mid";
        cnt[g] = (cnt[g] || 0) + 1;
      }
      const needAuto = {
        gk: Math.max(0, 1 - cnt.gk),
        def: Math.max(0, F.def - cnt.def),
        mid: Math.max(0, F.mid - cnt.mid),
        fwd: Math.max(0, F.fwd - cnt.fwd),
      };
      const autoPool = avail.filter((p) => !used.has(p.id) && (!limit || limit.onPitch == null || legCount < limit.onPitch || !__srvCtx.isLegionnaire(p)));
      for (const id of __srvCtx.autoPick(autoPool, needAuto, used)) {
        if (starters.length >= 11) break;
        starters.push(id);
        if (limit && __srvCtx.isLegionnaire(__srvCtx.player(id))) legCount++;
      }
    }
    // Prefer outfield players when filling remaining tactical slots before ever picking a second GK
    for (const passOutfield of [true, false]) {
      for (const p of avail) {
        if (starters.length >= 11) break;
        if (passOutfield && p.pos === "\u0412\u0420") continue;
        if (!used.has(p.id)) {
          if (limit && limit.onPitch != null && legCount >= limit.onPitch && __srvCtx.isLegionnaire(p)) continue;
          starters.push(p.id);
          used.add(p.id);
          if (limit && __srvCtx.isLegionnaire(p)) legCount++;
        }
      }
    }
  }
  const subRules = __srvCtx.resolveMatchSubRules(f);
  const bench: string[] = [];
  for (const id of L.bench || []) {
    if (ok.has(id) && !used.has(id) && !bench.includes(id)) bench.push(id);
  }
  if (!keepCustomPartial) {
    for (const p of avail) {
      if (bench.length >= subRules.autoBench) break;
      if (!used.has(p.id) && !bench.includes(p.id)) bench.push(p.id);
    }
  }
  const finalStarters = starters.slice(0, 11);
  const finalBench = bench.slice(0, unrestricted ? Math.max(subRules.maxBench, 25) : subRules.maxBench);
  const fm = L.formation || "4-3-3";
  const slotResult = assignFormationSlots(fm, finalStarters, L.slots);
  const orderedStarters = slotResult.entries.length === finalStarters.length
    ? slotResult.entries.map((e) => e.pid)
    : finalStarters;
  const allValidIds = ownIds;
  const rolesSource = (intra && !L.roles) ? {} : __srvCtx.db.tactics?.[tid]?.roles;
  const mergedRoles = { ...__srvCtx.normalizeRoles(rolesSource, allValidIds), ...__srvCtx.normalizeRoles(L.roles, allValidIds) };
  const plannedSubs = normalizePlannedSubs(L.plannedSubs, orderedStarters, finalBench, { legionLimitOnPitch: limit?.onPitch ?? null, maxSubs: unrestricted ? null : subRules.maxSubs, maxMinute: __srvCtx.resolveMatchFormat(f).totalMinutes });
  const minPlayers = __srvCtx.resolveMinMatchPlayers ? __srvCtx.resolveMinMatchPlayers(f) : (unrestricted ? 1 : 11);
  const hasRealGk = orderedStarters.some((id) => __srvCtx.playerPositions(__srvCtx.player(id)).includes("\u0412\u0420"));
  const availableGkExists = sq.some((p) => ok.has(p.id) && __srvCtx.playerPositions(p).includes("\u0412\u0420"));
  return {
    formation: fm,
    starters: orderedStarters,
    bench: finalBench,
    slots: slotResult.entries.map((e) => ({ slot: e.slotPos, pid: e.pid })),
    roles: mergedRoles,
    plannedSubs,
    tactics: String(L.tactics || "").slice(0, 10000),
    speech: String(L.speech || "").slice(0, 10000),
    training: String(L.training || "").slice(0, 7000),
    byAdmin: !!L.byAdmin,
    hasRealGk,
    missingGk: !hasRealGk,
    availableGkExists,
    insufficientPlayers: orderedStarters.length < minPlayers,
    minPlayers
  };
}
async function enrichAiClubsLineupsAndTactics(ctx: any, f: any) {
  if (!ctx || !f || isIntraSquad(f)) return;
  const minPlayers = __srvCtx.resolveMinMatchPlayers ? __srvCtx.resolveMinMatchPlayers(f) : (f?.noRestrictions ? 1 : 11);
  const targetSides: Array<"home" | "away"> = [];
  for (const s of ["home", "away"] as const) {
    const tid = f[s];
    if (!tid) continue;
    if (__srvCtx.isClubOwned(tid)) continue;
    const hasManual = Boolean(__srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, s)]);
    if (!hasManual) {
      const ownSq = __srvCtx.squadOf(tid).filter((p) => p && __srvCtx.isAvail(p, f.date, f.comp, tid) && !__srvCtx.loanBusyWith(p.id, f.date, tid));
      if (ownSq.length < minPlayers) {
        throw Object.assign(
          new Error(`Недостаточно доступных игроков в базе для клуба «${ctx.sides?.[s]?.name || __srvCtx.tn(tid)}» (${ownSq.length} из ${minPlayers}). Генерация матча невозможна.`),
          { status: 400, systemUnready: true }
        );
      }
      targetSides.push(s);
    }
  }
  if (!targetSides.length) return;
  if (!__srvCtx.provList().length || __srvCtx.areAllProvidersAuthBlocked()) {
    throw Object.assign(
      new Error("ИИ сейчас недоступен: невозможно сформировать стартовый состав и тактику для клуба без владельца."),
      { status: 503 }
    );
  }

  const sideSections: string[] = [];
  for (const s of targetSides) {
    const tid = f[s];
    const oppSide = s === "home" ? "away" : "home";
    const coach = ctx.coaches?.[s]?.coach || __srvCtx.getCoachForTeam(tid);
    const ownSq = __srvCtx.squadOf(tid).filter((p) => p && __srvCtx.isAvail(p, f.date, f.comp, tid) && !__srvCtx.loanBusyWith(p.id, f.date, tid));
    const fatCalc = __srvCtx.computePlayerFatigue(tid, f);
    const lim = __srvCtx.getFixtureLegionLimit(f, tid);
    const listText = ownSq.slice(0, 28).map((p) => {
      const en = Math.round(fatCalc.forPlayer(p.id)?.energy ?? 100);
      const leg = __srvCtx.isLegionnaire(p) ? ", ЛЕГ" : "";
      const alts = __srvCtx.normalizeAltPositions(p.altPositions, p.pos);
      const stInfo = `И:${p.matches || 0},Г:${p.goals || 0},П:${p.assists || 0}${p.style ? "," + String(p.style).slice(0, 28) : ""}`;
      return `${p.id}|${p.name}|${p.pos}${alts.length ? "/" + alts.join(",") : ""}|${stInfo}|Уст:${100 - en}%(энергия:${en}%)${leg}`;
    }).join("\n");
    sideSections.push(
`СТОРОНА "${s}" — Клуб «${ctx.sides[s].name}» (${s === "home" ? "Дома" : "В гостях"} против «${ctx.sides[oppSide].name}»)
Турнир: ${ctx.comp} · ${ctx.roundLabel || ""} · Таблица: ${ctx.tableStandings?.[s] || "нет"} (соперник: ${ctx.tableStandings?.[oppSide] || "нет"})
Тренер: ${coach?.name || "Штаб"}${coach?.styleTitle || coach?.style ? `, стиль: ${coach.styleTitle || coach.style}` : ""}${coach?.favoriteFormation ? `, любимая схема: ${coach.favoriteFormation}` : ""}
Лимит легионеров на поле: ${lim?.onPitch ?? "без лимита"}, максимум замен: ${ctx.subRules?.maxSubs ?? 5}
Доступные игроки (ID|Имя|Позиции|Статистика/Профиль|Энергия):
${listText}`
    );
  }

  const sys = `Ты — главный тренер и тактический аналитик футбольного клуба. Выбери оптимальный стартовый состав (${minPlayers} игроков с 1 вратарём на реальных позициях, если вратарь есть в заявке), скамейку запасных, схему, капитана и исполнителей стандартов, плановые замены и детальные тактические установки на матч для указанных команд без владельца. Строго используй ТОЛЬКО переданные ID игроков и соблюдай лимит легионеров и усталость (игроков с низкой энергией лучше беречь или менять во 2-м тайме). Верни ТОЛЬКО валидный JSON.`;
  const user = `${sideSections.join("\n\n---\n\n")}

Верни JSON с ключами только для запрошенных сторон (${targetSides.join(", ")}):
{
${targetSides.map((s) => `  "${s}": {
    "formation": "4-2-3-1",
    "starterIds": ["id1", "...${minPlayers} ID..."],
    "benchIds": ["id12", "...до 7-9 ID..."],
    "roles": { "captain": "id", "penalty": "id", "freekickNear": "id", "freekickFar": "id", "freekickRight": "id", "freekickLeft": "id", "cornerRight": "id", "cornerLeft": "id" },
    "plannedSubs": [{ "minute": 64, "outPid": "id_из_старта", "inPid": "id_со_скамейки", "condition": "any" }],
    "tactics": "2-4 предложения: конкретный тактический план против этого соперника с учётом схемы и лидеров",
    "speech": "1-3 предложения: мотивирующая речь главного тренера в раздевалке перед матчем",
    "training": "1-2 предложения: предыгровая тренировочная установка"
  }`).join(",\n")}
}`;

  const sideTacticsSchema = {
    type: "object",
    properties: {
      formation: { type: "string" },
      starterIds: { type: "array", items: { type: "string" } },
      benchIds: { type: "array", items: { type: "string" } },
      roles: {
        type: "object",
        properties: {
          captain: { type: "string" },
          penalty: { type: "string" },
          freekickNear: { type: "string" },
          freekickFar: { type: "string" },
          freekickRight: { type: "string" },
          freekickLeft: { type: "string" },
          cornerRight: { type: "string" },
          cornerLeft: { type: "string" }
        }
      },
      plannedSubs: {
        type: "array",
        items: {
          type: "object",
          properties: {
            minute: { type: "integer" },
            outPid: { type: "string" },
            inPid: { type: "string" },
            condition: { type: "string" }
          },
          required: ["minute", "outPid", "inPid"]
        }
      },
      tactics: { type: "string" },
      speech: { type: "string" },
      training: { type: "string" }
    },
    required: ["formation", "starterIds", "benchIds", "tactics", "speech"]
  };
  const aiTacticsSchema = {
    type: "object",
    properties: Object.fromEntries(targetSides.map((s) => [s, sideTacticsSchema])),
    required: targetSides
  };

  try {
    const raw: any = await __srvCtx.aiCtx.run({ ai: true, calls: 0, cap: 2 }, async () =>
      __srvCtx.llmJSON(sys, user, { json: true, schema: aiTacticsSchema, task: "ai_club_tactics", temp: 0.55, max: 3500 })
    );
    if (!raw || typeof raw !== "object") {
      throw Object.assign(new Error("ИИ не вернул JSON с составами команд без владельца."), { status: 503 });
    }
    for (const s of targetSides) {
      const gen = raw[s];
      if (!gen || typeof gen !== "object") {
        throw Object.assign(new Error(`ИИ не вернул состав и тактику для «${ctx.sides[s].name}».`), { status: 503 });
      }
      const tid = f[s];
      const candFm = String(gen.formation || "").trim()
        ? normalizeFormationStr(gen.formation)
        : "4-3-3";
      const ownIds = new Set(
        __srvCtx.squadOf(tid).filter((p) => p && __srvCtx.isAvail(p, f.date, f.comp, tid) && !__srvCtx.loanBusyWith(p.id, f.date, tid)).map((p) => p.id)
      );
      if (ownIds.size < minPlayers) {
        throw Object.assign(
          new Error(`Недостаточно доступных игроков для «${ctx.sides[s].name}» (${ownIds.size}/${minPlayers}).`),
          { status: 400, systemUnready: true }
        );
      }
      const llmStarters = Array.isArray(gen.starterIds)
        ? [...new Set(gen.starterIds.map((x: any) => String(x || "").trim()).filter((id: string) => ownIds.has(id)))]
        : [];
      const minRequired = minPlayers;
      if (llmStarters.length < minRequired) {
        throw Object.assign(
          new Error(`ИИ выбрал недостаточно допустимых игроков основы (${llmStarters.length}/${minRequired}) для «${ctx.sides[s].name}».`),
          { status: 503 }
        );
      }
      const llmBench = Array.isArray(gen.benchIds)
        ? [...new Set(gen.benchIds.map((x: any) => String(x || "").trim()).filter((id: string) => ownIds.has(id) && !llmStarters.includes(id)))]
        : [];
      const mergedInput = {
        formation: candFm,
        starters: llmStarters,
        bench: llmBench,
        roles: gen.roles && typeof gen.roles === "object" ? gen.roles : {},
        plannedSubs: Array.isArray(gen.plannedSubs) ? gen.plannedSubs : [],
        tactics: String(gen.tactics || "").trim(),
        speech: String(gen.speech || "").trim(),
        training: String(gen.training || "").trim()
      };
      const fixed: any = fixLineup(mergedInput, tid, f, false);
      if ((fixed.starters?.length || 0) < minPlayers) {
        throw Object.assign(
          new Error(`После проверки лимита/заявки в составе «${ctx.sides[s].name}» недостаточно игроков основы (${fixed.starters?.length || 0}/${minPlayers}).`),
          { status: 400, systemUnready: true }
        );
      }
      fixed.aiGenerated = true;
      fixed.submitted = false;
      __srvCtx.db.lineups[__srvCtx.lineupKey(f, tid, s)] = {
        ...fixed,
        aiGenerated: true,
        submitted: false,
        at: Date.now()
      };
      ctx.lineup[s] = fixed;
      ctx.roles[s] = fixed.roles || {};
      for (const pid of [...(fixed.starters || []), ...(fixed.bench || [])]) {
        const p = __srvCtx.player(pid);
        if (p) {
          ctx.names[pid] = p.name;
          ctx.pidSide[pid] = s;
          ctx.pidTeam[pid] = tid;
          ctx.pos[pid] = p.pos;
          ctx.isLeg[pid] = __srvCtx.isLegionnaire(p);
          if (!ctx.positions) ctx.positions = {};
          ctx.positions[pid] = __srvCtx.playerPositions(p);
          const lf = __srvCtx.loanFromName(tid, pid);
          if (lf) ctx.loan[pid] = lf;
        }
      }
      const slotRes = assignFormationSlots(fixed.formation, fixed.starters, fixed.slots);
      if (slotRes.entries.length === fixed.starters.length) {
        fixed.starters = slotRes.entries.map((e: any) => e.pid);
        fixed.slots = slotRes.entries.map((e: any) => ({ slot: e.slotPos, pid: e.pid }));
      }
      for (const entry of slotRes.entries) {
        ctx.slotPos[entry.pid] = entry.slotPos;
        ctx.slotFit[entry.pid] = entry.fit;
      }
      const fatCalc = __srvCtx.computePlayerFatigue(tid, f);
      ctx.fatigue[s] = {};
      for (const pid of [...(fixed.starters || []), ...(fixed.bench || [])]) {
        ctx.fatigue[s][pid] = fatCalc.forPlayer(pid);
      }
      ctx.matchBonuses[s] = __srvCtx.buildMatchBonusImpact(__srvCtx.getBonusesCtx(), f, tid, fixed);
    }
    __srvCtx.save(["fixtures", "lineups", "tactics", "matchBonuses"]);
  } catch (err: any) {
    if (err?.status) throw err;
    throw Object.assign(
      new Error(`ИИ не смог сформировать состав и тактику для клуба без владельца: ${err?.message || err}`),
      { status: 503 }
    );
  }
}
function getLineup(f: any, tid: string, side?: "home" | "away", excludePids?: Set<string>) {
  const k = __srvCtx.lineupKey(f, tid, side);
  const own = __srvCtx.db.lineups[k];
  if (own) {
    return { ...fixLineup(own, tid, f, true, excludePids), submitted: own.aiGenerated ? !!own.submitted : true, aiGenerated: !!own.aiGenerated, byAdmin: !!own.byAdmin };
  }
  if (!__srvCtx.isClubOwned(tid) && f && f.id) {
    return {
      formation: __srvCtx.getCoachForTeam(tid)?.favoriteFormation || "4-3-3",
      starters: [],
      bench: [],
      slots: [],
      roles: {},
      plannedSubs: [],
      tactics: "",
      speech: "",
      training: "",
      submitted: false,
      aiGenerated: false,
      byAdmin: false,
      pendingAiLineup: true
    };
  }
  const base = (isIntraSquad(f) && side === "away")
    ? { formation: __srvCtx.db.tactics[tid]?.formation || "4-3-3", starters: [], bench: [], tactics: "", speech: "", training: "", plannedSubs: [] }
    : (__srvCtx.db.tactics[tid]
      ? { formation: __srvCtx.db.tactics[tid].formation || "4-3-3", starters: __srvCtx.db.tactics[tid].starters || [], bench: __srvCtx.db.tactics[tid].bench || [], slots: __srvCtx.db.tactics[tid].slots, roles: __srvCtx.db.tactics[tid].roles, tactics: "", speech: "", training: "", plannedSubs: [] }
      : { formation: "4-3-3", tactics: "", speech: "", training: "", plannedSubs: [] });
  return { ...fixLineup(base, tid, f, false, excludePids), submitted: false, aiGenerated: false, byAdmin: false };
}
function normalizeFriendlyPrivacy(v: any): "open" | "closed" {
  const s = String(v || "").trim().toLowerCase();
  if (s === "closed" || s === "private" || s === "bot_only" || s === "закрытая" || s === "закрытый") return "closed";
  return "open";
}
function isClosedFriendly(obj: any): boolean {
  if (!obj) return false;
  if (normalizeFriendlyPrivacy(obj.friendlyPrivacy || obj.privacy) !== "closed") return false;
  return !obj.comp || obj.comp === __srvCtx.FRIENDLY_COMP || obj.comp === "friendly" || obj.comp === "intra_squad" || !!obj.intraSquad || !!obj.friendlyId || !!obj.clubId;
}
function purgeAllClubFriendlies() {
  if (!__srvCtx.db || !Array.isArray(__srvCtx.db.fixtures)) return 0;
  const removedIds = new Set<string>();
  for (const f of __srvCtx.db.fixtures) {
    if (f.comp === __srvCtx.FRIENDLY_COMP) removedIds.add(f.id);
  }
  if (!removedIds.size) {
    if (Array.isArray(__srvCtx.db.friendlyRequests) && __srvCtx.db.friendlyRequests.length) {
      __srvCtx.db.friendlyRequests = [];
    }
    return 0;
  }
  for (const fid of removedIds) {
    if (typeof __srvCtx.timers !== "undefined" && __srvCtx.timers && __srvCtx.timers[fid]) {
      clearTimeout(__srvCtx.timers[fid]);
      delete __srvCtx.timers[fid];
    }
    if (typeof __srvCtx.mcache !== "undefined" && __srvCtx.mcache) __srvCtx.mcache.delete(fid);
    try {
      __srvCtx.pgDeleteMatch(fid);
    } catch {
    }
    try {
      const fp = __srvCtx.path3.join(__srvCtx.MDIR, fid + ".json");
      if (__srvCtx.fs3.existsSync(fp)) __srvCtx.fs3.unlinkSync(fp);
    } catch {
    }
  }
  if (typeof __srvCtx.queue !== "undefined" && Array.isArray(__srvCtx.queue)) {
    __srvCtx.queue = __srvCtx.queue.filter((id) => !removedIds.has(id));
  }
  __srvCtx.db.fixtures = __srvCtx.db.fixtures.filter((f) => f.comp !== __srvCtx.FRIENDLY_COMP);
  if (Array.isArray(__srvCtx.db.friendlyRequests)) {
    __srvCtx.db.friendlyRequests = __srvCtx.db.friendlyRequests.filter((r) => !r?.fixtureId || !removedIds.has(r.fixtureId));
  }
  try {
    __srvCtx.invalidateAgg();
  } catch {
  }
  return removedIds.size;
}
function isTeamLineupSubmittedForFixture(f: any, tid?: string, side?: string) {
  if (!f || !tid) return false;
  if (isIntraSquad(f)) {
    if (side === "home" || side === "away") {
      return !!__srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, side)];
    }
    return !!(__srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, "home")] && __srvCtx.db.lineups?.[__srvCtx.lineupKey(f, tid, "away")]);
  }
  return !!__srvCtx.db.lineups?.[f.id + ":" + tid];
}
function getFixtureLineupLockInfo(f: any, nowMs = Date.now(), tid?: string, side?: string) {
  if (!f || f.status !== "scheduled") {
    const kMs = f ? __srvCtx.realAt(f).getTime() : NaN;
    const kickoffAt = Number.isFinite(kMs) ? kMs : null;
    const lockAt = kickoffAt !== null ? kickoffAt - __srvCtx.LINEUP_LOCK_BEFORE_MS : null;
    return { kickoffAt, lockAt, locked: true, reason: "status" as const, remainingMs: 0, exempt: false };
  }
  const exemptSecondTeam = !!(tid && __srvCtx.isSecondOrReserveTeam(tid));
  if (f.noRestrictions || exemptSecondTeam) {
    const kMs = __srvCtx.realAt(f).getTime();
    return {
      kickoffAt: Number.isFinite(kMs) ? kMs : null,
      lockAt: null as number | null,
      locked: false,
      reason: null,
      remainingMs: Infinity,
      exempt: exemptSecondTeam
    };
  }
  const hasExplicitDate = /^\d{4}-\d{2}-\d{2}$/.test(String(f.realDate || "").trim());
  const rawKickoffMs = hasExplicitDate ? __srvCtx.realAt(f).getTime() : NaN;
  const kickoffAt = Number.isFinite(rawKickoffMs) ? rawKickoffMs : null;
  const lockAt = kickoffAt !== null ? kickoffAt - __srvCtx.LINEUP_LOCK_BEFORE_MS : null;
  if (f.postponed && tid && isTeamLineupSubmittedForFixture(f, tid, side)) {
    return { kickoffAt, lockAt, locked: true, reason: "postponed_submitted" as const, remainingMs: 0, exempt: false };
  }
  if (!hasExplicitDate || kickoffAt === null || lockAt === null) {
    return { kickoffAt: null as number | null, lockAt: null as number | null, locked: false, reason: null, remainingMs: Infinity, exempt: false };
  }
  const remainingMs = Math.max(0, lockAt - nowMs);
  const locked = nowMs >= lockAt;
  return {
    kickoffAt,
    lockAt,
    locked,
    reason: locked ? ("time" as const) : null,
    remainingMs,
    exempt: false
  };
}
__srvCtx.app.get("/api/club/stats", __srvCtx.needClub, async (req, res) => {
  try {
    const stats = await __srvCtx.getTeamStats(req.tid, req.query, req.me?.role === "admin", req.me);
    if (!stats) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D", 404);
    res.json(stats);
  } catch (err: any) {
    console.error("[/api/club/stats]", err);
    return __srvCtx.fail(res, err?.message || "\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0438", 500);
  }
});
__srvCtx.app.get("/api/club", __srvCtx.needClub, async (req, res) => {
  try {
  const t = __srvCtx.team(req.tid), ro = __srvCtx.rosterOf(req.tid), sq = __srvCtx.squadOf(req.tid);
  const loanedOutPlayersRaw = (__srvCtx.db.players || []).filter((p) => p.loanFromId === req.tid && p.teamId !== req.tid);
  const statsTargetIds = [
    ...ro.filter((p) => !!(p.loanFrom || p.loanFromId || p.loanUntil || (p.loanTerm && /аренд/i.test(p.loanTerm)))).map((p) => p.id),
    ...loanedOutPlayersRaw.map((p) => p.id)
  ];
  const clubLoanStatsMap = statsTargetIds.length
    ? await __srvCtx.summarizePlayersSeasonStatsAsync(statsTargetIds)
    : new Map<string, { season: any; allTime: any; byTeam: Record<string, any> }>();
  const regSet = new Set(sq.map((p) => p.id));
  const isExtendedSquadTeam = !!(t?.comp === "europe" || t?.national || t?.nationalForeign || t?.comp === "national" || t?.comp === "national_u21");
  const squadMax = isExtendedSquadTeam ? 80 : Math.min(28, __srvCtx.db.settings.squadMax || 28);
  const registrationWindow = __srvCtx.getTransferWindowState();
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const up = __srvCtx.seasonFx().filter((f) => (f.home === req.tid || f.away === req.tid) && f.status === "scheduled").sort((a, b) => __srvCtx.realAt(a).getTime() - __srvCtx.realAt(b).getTime() || ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || ""))).slice(0, 10);
  const legionLimit = __srvCtx.getRplLegionLimit(__srvCtx.S());
  const legionSquadCount = sq.filter(__srvCtx.isLegionnaire).length;
  const incoming = (__srvCtx.db.transfers || []).filter((x) => x.from === req.tid && x.status === "pending").map((x) => ({
    ...x,
    pName: __srvCtx.player(x.pid)?.name || x.playerName,
    pos: __srvCtx.player(x.pid)?.pos || x.pos,
    exchangePName: x.exchangePid ? __srvCtx.player(x.exchangePid)?.name || x.exchangePlayerName : null,
    exchangePos: x.exchangePid ? __srvCtx.player(x.exchangePid)?.pos || x.exchangePlayerPos : null,
    fromName: __srvCtx.tn(x.from) || x.fromName,
    toName: __srvCtx.tn(x.to) || x.toName,
    toLogo: __srvCtx.teamLogo(x.to)
  }));
  const outgoing = (__srvCtx.db.transfers || []).filter((x) => x.to === req.tid && x.status === "pending").map((x) => ({
    ...x,
    pName: __srvCtx.player(x.pid)?.name || x.playerName,
    pos: __srvCtx.player(x.pid)?.pos || x.pos,
    exchangePName: x.exchangePid ? __srvCtx.player(x.exchangePid)?.name || x.exchangePlayerName : null,
    exchangePos: x.exchangePid ? __srvCtx.player(x.exchangePid)?.pos || x.exchangePlayerPos : null,
    fromName: __srvCtx.tn(x.from) || x.fromName,
    fromLogo: __srvCtx.teamLogo(x.from),
    toName: __srvCtx.tn(x.to) || x.toName
  }));
  const isAdmin = req.me?.role === "admin";
  if (!isAdmin && req.me?.role === "club" && (req.headers["x-tg-id"] || req.headers["x-tg-name"] || req.headers["x-tg-username"])) {
    __srvCtx.linkTelegramToClub(__srvCtx.getAdsCtx(), req.tid, req);
  }
  if (pruneUnavailableFromSavedLineups(req.tid)) __srvCtx.save("lineups");
  const refDate = up[0]?.date || today;
  const squadFatCalc = isAdmin ? __srvCtx.computePlayerFatigue(req.tid, { date: refDate, id: up[0]?.id }) : null;
  const clubMoraleMap = __srvCtx.buildClubMoraleMap(__srvCtx.getMoraleCtx(), req.tid);
  const clubRelSnapshot = __srvCtx.buildRelationshipsClubSnapshot(__srvCtx.getRelationshipsCtx(), req.tid);
  const clubDramaSnapshot = __srvCtx.getClubDramaSnapshot(__srvCtx.getDramaCtx(), req.tid);
  const dramaConflictsByPid = new Map<string, any[]>();
  for (const cf of clubDramaSnapshot.activeConflicts || []) {
    if (!cf?.playerId) continue;
    if (!dramaConflictsByPid.has(cf.playerId)) dramaConflictsByPid.set(cf.playerId, []);
    dramaConflictsByPid.get(cf.playerId)!.push(cf);
  }
  const clubActor = __srvCtx.resolveActor(req);
  const playerTalkCooldown = __srvCtx.getPlayerTalkCooldownSummary(__srvCtx.db, clubActor.actorKey);
  const mapClubPlayer = (p: any, fComp: string | null = null, fDate = today) => {
    const lStats = clubLoanStatsMap.get(p.id);
    return {
      ...__srvCtx.pubPlayer(p, fComp, isAdmin),
      inRegistration: regSet.has(p.id),
      available: __srvCtx.isAvail(p, fDate, fComp, req.tid),
      unavailText: __srvCtx.unavailText(p, fDate, fComp, req.tid),
      anyBanText: __srvCtx.banText(p, fDate),
      mood: clubMoraleMap[p.id] || null,
      relationships: clubRelSnapshot.byPlayerId?.[p.id] || null,
      dramaConflicts: dramaConflictsByPid.get(p.id) || [],
      ...(lStats ? {
        seasonStats: lStats.season,
        loanClubStats: lStats.byTeam?.[req.tid] || null,
        allTimeStats: lStats.allTime
      } : {}),
      ...(isAdmin && squadFatCalc ? { fatigue: squadFatCalc.forPlayer(p.id) } : {}),
      card: isAdmin ? p : __srvCtx.sanitizePlayerCardForPublic(p)
    };
  };
  const upcomingWithFatigue = up.map((f) => {
    const unrestricted = !!f.noRestrictions;
    const intra = isIntraSquad(f);
    const fFatCalc = isAdmin ? __srvCtx.computePlayerFatigue(req.tid, f) : null;
    const fatigueByPid: Record<string, any> | undefined = isAdmin ? {} : void 0;
    const availByPid: Record<string, { available: boolean; unavailText: string; ycCycle: number }> = {};
    const fCompNorm = __srvCtx.normDiscComp(f.comp);
    const clubPool = (intra || unrestricted) ? intraSquadClubPlayers(req.tid) : sq;
    for (const p of clubPool) {
      if (isAdmin && fFatCalc && fatigueByPid) fatigueByPid[p.id] = fFatCalc.forPlayer(p.id);
      availByPid[p.id] = {
        available: __srvCtx.isAvail(p, f.date, f.comp, req.tid),
        unavailText: __srvCtx.unavailText(p, f.date, f.comp, req.tid),
        ycCycle: fCompNorm ? (p.ycByComp?.[fCompNorm] || 0) % 4 : 0
      };
    }
    const extraRosterPlayers = (intra || unrestricted) ? ro.filter((p) => !regSet.has(p.id)).map((p) => mapClubPlayer(p, f.comp, f.date)) : void 0;
    const clubLockInfo = getFixtureLineupLockInfo(f, Date.now(), req.tid);
    const secondTeamExempt = __srvCtx.isSecondOrReserveTeam(req.tid);
    const lockOverrides = {
      lineupLockAt: clubLockInfo.lockAt,
      lineupLocked: clubLockInfo.locked,
      lineupLockReason: clubLockInfo.reason,
      lineupLockExempt: secondTeamExempt,
      logisticsLockExempt: secondTeamExempt,
      postponed: !!f.postponed
    };
    if (intra) {
      const homeLineup = __srvCtx.db.lineups[__srvCtx.lineupKey(f, req.tid, "home")] || null;
      const awayLineup = __srvCtx.db.lineups[__srvCtx.lineupKey(f, req.tid, "away")] || null;
      if (repairSavedLineupSlotsIfCorrupted(homeLineup)) __srvCtx.save("lineups");
      if (repairSavedLineupSlotsIfCorrupted(awayLineup)) __srvCtx.save("lineups");
      const autoHome = getLineup(f, req.tid, "home");
      const usedH = new Set<string>([...(autoHome.starters || []), ...(autoHome.bench || [])]);
      let autoAway = getLineup(f, req.tid, "away", usedH);
      if ((autoAway.starters || []).length < 11) {
        autoAway = getLineup(f, req.tid, "away", new Set<string>(autoHome.starters || []));
      }
      return {
        ...__srvCtx.pubFx(f),
        ...lockOverrides,
        intraSquad: true,
        homeLabel: f.homeLabel || "Основа",
        awayLabel: f.awayLabel || "Запас",
        homeLineup,
        awayLineup,
        lineup: (homeLineup && awayLineup) ? homeLineup : null,
        auto: autoHome,
        autoHome,
        autoAway,
        extraRosterPlayers,
        techRisk: [],
        loanPool: [],
        ...(isAdmin ? { fatigueByPid } : {}),
        availByPid,
        opp: __srvCtx.sideDisplayName(f, "away"),
        oppLogo: __srvCtx.teamLogo(req.tid)
      };
    }
    const savedClubLineup = __srvCtx.db.lineups[f.id + ":" + req.tid] || null;
    if (repairSavedLineupSlotsIfCorrupted(savedClubLineup)) __srvCtx.save("lineups");
    return {
      ...__srvCtx.pubFx(f),
      ...lockOverrides,
      lineup: savedClubLineup,
      auto: getLineup(f, req.tid),
      ...(extraRosterPlayers ? { extraRosterPlayers } : {}),
      techRisk: __srvCtx.isTechDefeatEnabledForFixture(f) ? __srvCtx.techProblems(f, req.tid).filter((x) => x !== "\u043D\u0435 \u043F\u043E\u0434\u0430\u043D \u0441\u043E\u0441\u0442\u0430\u0432 \u043D\u0430 \u043C\u0430\u0442\u0447") : [],
      loanPool: [],
      ...(isAdmin ? { fatigueByPid } : {}),
      availByPid,
      opp: __srvCtx.tn(f.home === req.tid ? f.away : f.home),
      oppLogo: __srvCtx.teamLogo(f.home === req.tid ? f.away : f.home)
    };
  });
  const refComp = up[0]?.comp || t?.comp || null;
  const intraPoolAll = intraSquadClubPlayers(req.tid);
  const intraPoolInfo = {
    total: intraPoolAll.length,
    available: intraPoolAll.filter((p) => __srvCtx.isAvail(p, refDate, __srvCtx.FRIENDLY_COMP, req.tid)).length,
    gkTotal: intraPoolAll.filter((p) => __srvCtx.playerPositions(p).includes("ВР")).length,
    gkAvailable: intraPoolAll.filter((p) => __srvCtx.playerPositions(p).includes("ВР") && __srvCtx.isAvail(p, refDate, __srvCtx.FRIENDLY_COMP, req.tid)).length
  };
  res.json({
    team: { ...__srvCtx.pubTeam(t, isAdmin), code: isAdmin ? t?.code : void 0 },
    squadMax,
    legionLimit,
    legionSquadCount,
    squadSubmitted: !!(__srvCtx.db.settings.squadSubmissions?.[req.tid]?.season === __srvCtx.S() && Array.isArray(__srvCtx.db.squads[req.tid])),
    registrationWindow,
    freeAgentsCount: (__srvCtx.db.players || []).filter((p) => !p.teamId && !p.abroadClub).length,
    freeCoachesCount: (() => {
      if (!__srvCtx.db.settings?.noAutoStaff) __srvCtx.ensureFreeAgentStaffPool?.(__srvCtx.db);
      return (__srvCtx.db.staff || []).filter((m) => !m.teamId && m.freeAgent !== false).length;
    })(),
    staffSlots: __srvCtx.staffSlots(req.tid),
    staffOffers: __srvCtx.staffOffersFor(req.tid),
    coachRequests: __srvCtx.coachRequestsFor(req.tid),
    squadEditRequests: squadEditRequestsFor(req.tid),
    coachWatchlist: __srvCtx.enrichClubCoachWatchlist(req.tid, isAdmin),
    family: __srvCtx.sisterIdsOf(req.tid).map((id) => ({ id, name: __srvCtx.tn(id), logo: __srvCtx.teamLogo(id), comp: __srvCtx.team(id)?.comp, compName: __srvCtx.compOf(__srvCtx.team(id)?.comp)?.name || __srvCtx.team(id)?.comp || "" })),
    canSwitchFamily: isAdmin || __srvCtx.isMainClubTeam(req.me?.role === "club" ? __srvCtx.team(req.me.teamId) : null),
    homeTeamId: req.me?.role === "club" ? req.me.teamId : null,
    familyTeams: (() => {
      const fIds = __srvCtx.clubFamilyOf(req.tid);
      if (fIds.length <= 1) return [];
      const posOrd: Record<string, number> = { ВР: 0, ЛЗ: 1, ЦЗ: 2, ПЗ: 3, ЛП: 4, ОП: 5, ЦП: 6, АП: 7, ПП: 8, ЛВ: 9, ЦФ: 10, ПВ: 11 };
      return fIds.map((fid, idx) => {
        const ft = __srvCtx.team(fid);
        if (!ft) return null;
        const fRo = __srvCtx.rosterOf(fid);
        const fSq = __srvCtx.squadOf(fid);
        const fSqSet = new Set(fSq.map((x) => x.id));
        const fCompObj = __srvCtx.compOf(ft.comp);
        const isMain = idx === 0 && !ft.parentTeamId && !__srvCtx.isReserveOrYouthName(ft.name);
        return {
          id: ft.id,
          name: ft.name,
          logo: __srvCtx.teamLogo(ft.id),
          comp: ft.comp,
          compName: fCompObj?.name || ft.comp || "",
          isMain,
          isCurrent: ft.id === req.tid,
          rosterCount: fRo.length,
          squadCount: fSq.length,
          squadMax,
          legionCount: fSq.filter(__srvCtx.isLegionnaire).length,
          legionLimit: (ft.comp === "rpl" || ft.comp === "fnl") ? legionLimit.inSquad : null,
          roster: [...fRo].sort((a, b) => (posOrd[a.pos || ""] ?? 9) - (posOrd[b.pos || ""] ?? 9) || String(a.name || "").localeCompare(String(b.name || ""), "ru")).map((p) => ({
            ...__srvCtx.pubPlayer(p, ft.comp || refComp, isAdmin),
            inRegistration: fSqSet.has(p.id),
            available: __srvCtx.isAvail(p, refDate, ft.comp || refComp, ft.id),
            unavailText: __srvCtx.unavailText(p, refDate, ft.comp || refComp, ft.id),
            anyBanText: __srvCtx.banText(p, refDate)
          }))
        };
      }).filter(Boolean);
    })(),
    ...(isAdmin ? { fatigueRefDate: refDate } : {}),
    roster: ro.map((p) => mapClubPlayer(p, refComp, refDate)),
    squad: sq.map((p) => mapClubPlayer(p, refComp, refDate)),
    intraPoolInfo,
    loanedOut: loanedOutPlayersRaw.map((p) => {
      const lStats = clubLoanStatsMap.get(p.id);
      const matchedFo = (p.loanIsForeign || p.abroadClub)
        ? (__srvCtx.db.foreignOffers || []).find((o: any) => (o.pid === p.id || o.playerId === p.id) && o.type === "loan" && o.status === "accepted")
        : null;
      const pubP = __srvCtx.pubPlayer(p, null, isAdmin);
      const resolvedUntil = pubP.loanUntil
        || (matchedFo ? __srvCtx.resolveForeignLoanMeta(matchedFo)?.loanUntil : null)
        || ((p.loanIsForeign || p.abroadClub) ? __srvCtx.computeLoanUntil({ transferType: "loan", baseDate: __srvCtx.getCurrentGameDate() }) : null);
      return {
        ...pubP,
        loanUntil: resolvedUntil,
        loanUntilText: resolvedUntil ? __srvCtx.ruDateStr(resolvedUntil) : null,
        loanTerm: pubP.loanTerm || matchedFo?.loanTerm || null,
        loanedTo: p.abroadClub ? `${p.abroadClub} (${p.abroadCountry || "за рубеж"})` : (p.teamId ? __srvCtx.tn(p.teamId) : null),
        loanedToId: p.teamId || null,
        seasonStats: lStats?.season || __srvCtx.makeEmptyStatSummaryBucket(),
        loanClubStats: (p.teamId && lStats?.byTeam?.[p.teamId]) ? lStats.byTeam[p.teamId] : null,
        allTimeStats: lStats?.allTime || null
      };
    }),
    tactic: __srvCtx.db.tactics[req.tid]
      ? { ...__srvCtx.db.tactics[req.tid], tactics: "", speech: "", training: "", plannedSubs: [] }
      : null,
    tacticPresets: __srvCtx.buildClubTacticPresets(req.tid),
    upcoming: upcomingWithFatigue,
    transfers: (__srvCtx.db.transfers || []).filter((x) => (x.to === req.tid || x.from === req.tid) && x.status === "approved").sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0)).slice(0, 15).map((x) => ({
      ...x,
      pName: __srvCtx.player(x.pid)?.name || x.playerName,
      pos: __srvCtx.player(x.pid)?.pos || x.pos,
      fromName: __srvCtx.tn(x.from) || x.fromName || "Свободный агент",
      toName: __srvCtx.tn(x.to) || x.toName || (x.type === "release" ? "Свободный агент" : "Клуб"),
      fromLogo: __srvCtx.teamLogo(x.from),
      toLogo: __srvCtx.teamLogo(x.to),
      comment: x.comment || ""
    })),
    incomingTransfers: incoming,
    outgoingTransfers: outgoing,
    scheduledTransfers: (__srvCtx.db.transfers || []).filter((x) => x.status === "scheduled" && (x.to === req.tid || x.from === req.tid)).map((x) => ({
      ...x,
      pName: __srvCtx.player(x.pid)?.name || x.playerName,
      pos: __srvCtx.player(x.pid)?.pos || x.pos,
      exchangePName: x.exchangePid ? __srvCtx.player(x.exchangePid)?.name || x.exchangePlayerName : null,
      exchangePos: x.exchangePid ? __srvCtx.player(x.exchangePid)?.pos || x.exchangePlayerPos : null,
      fromName: __srvCtx.tn(x.from) || x.fromName || "Свободный агент",
      toName: __srvCtx.tn(x.to) || x.toName || "Клуб",
      fromLogo: x.from ? __srvCtx.teamLogo(x.from) : "",
      toLogo: x.to ? __srvCtx.teamLogo(x.to) : ""
    })),
    scheduledForeignOffers: (__srvCtx.db.foreignOffers || []).filter((o) => o.clubId === req.tid && o.status === "scheduled").map(__srvCtx.enrichForeignOfferForClient),
    foreignOffers: (__srvCtx.db.foreignOffers || []).filter((o) => o.clubId === req.tid && o.status === "pending").map(__srvCtx.enrichForeignOfferForClient),
    foreignHistory: (__srvCtx.db.foreignOffers || []).filter((o) => o.clubId === req.tid && o.status !== "pending" && o.status !== "scheduled").slice(-10).reverse().map(__srvCtx.enrichForeignOfferForClient),
    foreignScoutDecisions: (Array.isArray(__srvCtx.db.foreignScoutDecisions) ? __srvCtx.db.foreignScoutDecisions : []).filter((d) => d.clubId === req.tid).slice(0, 12),
    foreignWatchlist: (() => {
      return Object.entries(__srvCtx.db.scoutWatchlist || {})
        .filter(([pid, w]: [string, any]) => {
          if (!w || w.status === "dropped" || __srvCtx.player(pid)?.teamId !== req.tid) return false;
          const clubs = __srvCtx.normalizeWatchClubs(w);
          return clubs.length > 0 || (w.watchedClubId && w.heat >= 30);
        })
        .map(([pid, w]: [string, any]) => {
          const pObj = __srvCtx.player(pid);
          const clubs = __srvCtx.normalizeWatchClubs(w)
            .map((wc: any) => {
              const cMeta = __srvCtx.FOREIGN_CLUBS.find((c) => c.id === wc.clubId);
              if (!cMeta) return null;
              return {
                clubId: cMeta.id,
                name: cMeta.name,
                country: cMeta.country,
                flag: cMeta.flag || "🌍",
                league: cMeta.league,
                heat: Number(wc.heat || w.heat || 35),
                watchedMatches: Number(wc.watchedMatches || 1),
                consecutivePoor: Number(wc.consecutivePoor || 0),
                focus: wc.focus || "form"
              };
            })
            .filter(Boolean);
          if (!clubs.length) return null;
          const primary = clubs[0]!;
          const maxHeat = Math.max(Number(w.heat || 0), ...clubs.map((c: any) => Number(c.heat || 0)));
          return {
            pid,
            playerName: pObj?.name || w.playerName || "Игрок",
            pos: pObj?.pos || w.pos || "ЦП",
            heat: maxHeat,
            games: w.games || 0,
            watchedMatches: primary.watchedMatches || w.watchedMatches || 1,
            consecutivePoor: primary.consecutivePoor || w.consecutivePoor || 0,
            avgRating: w.avgRating || 0,
            lastMatchRating: w.lastMatchRating || 0,
            goals: w.goals || 0,
            assists: w.assists || 0,
            cleanSheets: w.cleanSheets || 0,
            saves: w.saves || 0,
            watchedBy: { name: primary.name, country: primary.country, flag: primary.flag, league: primary.league },
            watchedClubs: clubs
          };
        })
        .filter(Boolean)
        .sort((a: any, b: any) => (b.watchedClubs?.length || 1) - (a.watchedClubs?.length || 1) || b.heat - a.heat || b.avgRating - a.avgRating)
        .slice(0, 12);
    })(),
    budget: t?.budget || 0,
    formattedBudget: (t?.budget || 0) < 0 ? "-\u20AC" + Math.abs(Math.round(t?.budget || 0)).toLocaleString("ru-RU") : "\u20AC" + Math.round(t?.budget || 0).toLocaleString("ru-RU"),
    budgetHistory: (Array.isArray(__srvCtx.db.budgetHistory) ? __srvCtx.db.budgetHistory : []).filter((h) => h.teamId === req.tid).slice(-200).reverse(),
    notifications: (Array.isArray(__srvCtx.db.clubNotifications) ? __srvCtx.db.clubNotifications : []).filter((n) => n.teamId === req.tid).slice(0, 30),
    unreadNotificationsCount: (Array.isArray(__srvCtx.db.clubNotifications) ? __srvCtx.db.clubNotifications : []).filter((n) => n.teamId === req.tid && !n.read).length,
    watchlist: __srvCtx.enrichClubWatchlist(req.tid),
    friendly: friendlyForClub(req.tid),
    transferCooldown: __srvCtx.getTransferCooldownSummary(__srvCtx.db, "club:" + req.tid),
    sponsors: __srvCtx.buildSponsorSummary(__srvCtx.getAdsCtx(), req.tid),
    ownerProfile: __srvCtx.ensureOwnerProfile(__srvCtx.getAdsCtx(), "club:" + req.tid),
    awayLogistics: __srvCtx.getClubAwayFixturesSummary(__srvCtx.getLogisticsCtx(), req.tid),
    campsTabEnabled: !!__srvCtx.db.settings?.campsTabEnabled,
    seasonBreak: __srvCtx.getSeasonBreakState(),
    campsSummary: __srvCtx.getClubCampsSummary(__srvCtx.getCampsCtx(), req.tid),
    finesSummary: __srvCtx.getClubFinesSummary(__srvCtx.getFinesCtx(), req.tid),
    matchBonuses: __srvCtx.getClubMatchBonusesSummary(__srvCtx.getBonusesCtx(), req.tid),
    stadiumMatchday: __srvCtx.getClubMatchdayHub(__srvCtx.getStadiumActCtx(), req.tid),
    fanRating: __srvCtx.getClubFanRatingSummary(__srvCtx.getStadiumActCtx(), req.tid),
    bank: __srvCtx.buildClubBankSummary(__srvCtx.getClubBankCtx(), req.tid),
    boardGoals: __srvCtx.getClubBoardGoalsSummary(__srvCtx.getBoardGoalsCtx(), req.tid),
    relationships: clubRelSnapshot,
    drama: clubDramaSnapshot,
    playerTalkCooldown,
    transferWindowId: registrationWindow.windowId,
    transferWindow: registrationWindow
  });
  } catch (err: any) {
    console.error("[GET /api/club]", err);
    return __srvCtx.fail(res, err?.message || "Ошибка загрузки клуба", 500);
  }
});
__srvCtx.app.post("/api/club/squad/add", __srvCtx.needClub, async (req, res) => {
  try {
    let p;
    if (req.body.playerId) {
      p = __srvCtx.player(req.body.playerId);
    } else {
      if (req.me?.role !== "admin") {
        return __srvCtx.fail(res, "Создавать новых игроков может только администратор. Выберите существующего игрока из базы.", 403);
      }
      [p] = await __srvCtx.createPlayers([req.body.name], null, req.body.hint);
      if (p && req.body.pos && __srvCtx.POSES.includes(req.body.pos) && !p.verified) p.pos = req.body.pos;
    }
    if (!p) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
    {
      const nat = __srvCtx.cleanNation(req.body.nation);
      if (nat && __srvCtx.canEditNation(p, req)) p.nation = nat;
    }
    if (p.teamId === req.tid) {
      let registered = __srvCtx.squadOf(req.tid).some((x) => x.id === p.id);
      if (req.body.register && !registered) {
        registered = __srvCtx.tryAutoRegisterPlayer(req.tid, p);
      }
      __srvCtx.save(["players", "squads"]);
      return res.json({ ok: 1, alreadyInRoster: true, registered, player: __srvCtx.pubPlayer(p, null, req.me?.role === "admin") });
    }
    const familyIds = __srvCtx.clubFamilyOf(req.tid);
    if (p.teamId && p.teamId !== req.tid && familyIds.includes(p.teamId)) {
      const fromTeamId = p.teamId;
      const fromTeamName = __srvCtx.tn(fromTeamId);
      const tw = __srvCtx.getTransferWindowState();
      const isAdm = req.me?.role === "admin";
      __srvCtx.removePlayerFromClubUsage(fromTeamId, p.id);
      p.teamId = req.tid;
      delete p.abroadClub;
      delete p.abroadCountry;
      delete p.formerClub;
      delete p.releasedAt;
      p.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      const registered = (req.body.register !== false && (tw.canEdit || isAdm)) ? __srvCtx.tryAutoRegisterPlayer(req.tid, p, isAdm) : false;
      if (!Array.isArray(__srvCtx.db.transfers)) __srvCtx.db.transfers = [];
      const famTrObj: any = {
        id: __srvCtx.uid(),
        pid: p.id,
        playerName: p.name,
        pos: p.pos || "ЦП",
        from: fromTeamId,
        fromName: fromTeamName,
        to: req.tid,
        toName: __srvCtx.tn(req.tid),
        fee: "Внутри клуба",
        feeAmount: 0,
        type: "internal_family",
        isInternalFamily: true,
        note: `Перевод внутри структуры клуба: ${fromTeamName} → ${__srvCtx.tn(req.tid)}`,
        status: "approved",
        clubApproval: "approved",
        adminApproval: "approved",
        date: __srvCtx.todayMsk(),
        gameDate: __srvCtx.getCurrentGameDate(),
        at: Date.now(),
        byAdmin: isAdm
      };
      __srvCtx.ensureTransferComment(famTrObj, p);
      __srvCtx.db.transfers.unshift(famTrObj);
      __srvCtx.save(["players", "squads", "transfers"]);
      return res.json({
        ok: 1,
        internalMove: true,
        registered,
        player: __srvCtx.pubPlayer(p, null, isAdm),
        message: `${p.name} переведён из «${fromTeamName}» в «${__srvCtx.tn(req.tid)}»${registered ? " и включён в заявку" : ""}`
      });
    }
    const ownerTeam = p.teamId ? __srvCtx.team(p.teamId) : undefined;
    const owner = p.teamId && p.teamId !== req.tid && ownerTeam && (ownerTeam.code || __srvCtx.squadOf(p.teamId).length || __srvCtx.rosterOf(p.teamId).length);
    if (owner && req.me?.role !== "admin") {
      const fromTeam = __srvCtx.team(p.teamId);
      const toTeam = __srvCtx.team(req.tid);
      const isRplToRpl = (fromTeam?.comp === "rpl" || fromTeam?.comp === "fnl") && (toTeam?.comp === "rpl" || toTeam?.comp === "fnl");
      const isExchange = String(req.body.transferType || req.body.type || "") === "exchange" || !!req.body.exchangePid;
      const defaultFee = isExchange ? "€0" : "€1.0M";
      const { feeStr, feeAmount: feeNum } = __srvCtx.sanitizeFeePair(req.body.fee, defaultFee);
      const isMandatoryBuyout = String(req.body.transferType || req.body.type || "").includes("mandatory") || !!req.body.mandatoryBuyout;
      const isLoan = !isExchange && (String(req.body.transferType || req.body.type || "").includes("loan") || isMandatoryBuyout);
      const buyoutFeeStr = isMandatoryBuyout ? __srvCtx.sanitizeFeePair(req.body.buyoutFee, feeNum > 0 ? feeStr : "€1.0M").feeStr : null;
      const loanCondition = isMandatoryBuyout ? String(req.body.loanCondition || req.body.buyoutCondition || "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438 \u0432 \u0420\u041F\u041B").trim() : null;
      const sellOnPct = Math.min(90, Math.max(0, Number(req.body.sellOnPercent) || 0));
      const trLim = checkBankSpendingLimit(__srvCtx.db, req.tid, "transfers", Math.round(Number(feeNum || 0) * 1e6));
      if (!trLim.ok) return __srvCtx.fail(res, (trLim as { ok: false; error: string }).error);
      let exchangeP = null;
      if (isExchange && req.body.exchangePid) {
        exchangeP = __srvCtx.player(req.body.exchangePid);
        if (!exchangeP || exchangeP.teamId !== req.tid) {
          return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u0434\u043B\u044F \u043E\u0431\u043C\u0435\u043D\u0430 \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u0438\u0437 \u0441\u043E\u0441\u0442\u0430\u0432\u0430 \u0432\u0430\u0448\u0435\u0433\u043E \u043A\u043B\u0443\u0431\u0430");
        }
      }
      const trActor = __srvCtx.resolveActor(req);
      const isMgramTr = __srvCtx.isVerifiedMgramProof(req.body?.adProof, "transfer_request", trActor.actorKey, req.me?.role);
      const vAd = __srvCtx.verifyAndConsumeAdProof(req.body?.adProof, "transfer_request", trActor.actorKey, false, req.me?.role);
      if (!vAd.ok) return __srvCtx.fail(res, vAd.error);
      const rawTransferType = String(req.body.transferType || req.body.type || "");
      const gameNow = __srvCtx.getCurrentGameDate();
      const resolvedLoanUntil = isLoan ? __srvCtx.computeLoanUntil({ transferType: rawTransferType, loanUntil: req.body.loanUntil, baseDate: gameNow }) : null;
      const loanTermTag = rawTransferType === "loan_0.5" ? "\u0410\u0440\u0435\u043D\u0434\u0430 (0.5 \u0433\u043E\u0434\u0430)" : rawTransferType === "loan_1" ? "\u0410\u0440\u0435\u043D\u0434\u0430 (1 \u0433\u043E\u0434)" : "\u0410\u0440\u0435\u043D\u0434\u0430";
      let note = String(req.body.note || (isExchange ? `\u041E\u0431\u043C\u0435\u043D \u043D\u0430 ${exchangeP?.name || "\u0438\u0433\u0440\u043E\u043A\u0430"}${feeNum > 0 ? ` + \u0434\u043E\u043F\u043B\u0430\u0442\u0430 ${feeStr}` : ""}` : isMandatoryBuyout ? `\u0410\u0440\u0435\u043D\u0434\u0430 \u0441 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u043C \u0432\u044B\u043A\u0443\u043F\u043E\u043C (${buyoutFeeStr})${resolvedLoanUntil ? ` \u0434\u043E ${__srvCtx.ruDateStr(resolvedLoanUntil)}` : ""}${loanCondition ? ` \u043F\u0440\u0438 \u0443\u0441\u043B\u043E\u0432\u0438\u0438: \xAB${loanCondition}\xBB` : ""}` : isLoan ? `${loanTermTag}${resolvedLoanUntil ? ` \u0434\u043E ${__srvCtx.ruDateStr(resolvedLoanUntil)}` : ""}` : "\u041F\u043E\u043B\u043D\u043E\u0446\u0435\u043D\u043D\u044B\u0439 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440")).slice(0, 300);
      if (sellOnPct > 0 && !note.includes("Sell-on")) {
        note += ` \xB7 Sell-on clause ${sellOnPct}% \u0441 \u0431\u0443\u0434\u0443\u0449\u0435\u0439 \u043F\u0435\u0440\u0435\u043F\u0440\u043E\u0434\u0430\u0436\u0438`;
      }
      const trObj = {
        id: __srvCtx.uid(),
        pid: p.id,
        playerName: p.name,
        pos: p.pos || "\u0426\u041F",
        from: p.teamId,
        fromName: fromTeam?.name || "\u041A\u043B\u0443\u0431",
        to: req.tid,
        toName: toTeam?.name || "\u041A\u043B\u0443\u0431",
        fee: feeStr,
        feeAmount: feeNum,
        type: isExchange ? "exchange" : isMandatoryBuyout ? "loan_mandatory_rpl" : isLoan ? "loan" : "transfer",
        transferType: rawTransferType || (isLoan ? "loan" : "transfer"),
        loanUntil: resolvedLoanUntil,
        mandatoryBuyoutOnRplRetention: isMandatoryBuyout,
        mandatoryBuyout: isMandatoryBuyout,
        buyoutFee: buyoutFeeStr,
        loanCondition,
        sellOnPercent: sellOnPct,
        exchangePid: exchangeP ? exchangeP.id : null,
        exchangePlayerName: exchangeP ? exchangeP.name : null,
        exchangePlayerPos: exchangeP ? exchangeP.pos : null,
        note,
        status: "pending",
        isRplToRpl,
        clubApproval: "pending",
        adminApproval: "pending",
        clubApprovedBy: p.teamId,
        initiator: req.tid,
        date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
        gameDate: gameNow,
        at: Date.now()
      };
      (__srvCtx.db.transfers ||= []).unshift(trObj);
      __srvCtx.tgNotifyTransferOffer(trObj);
      if (!isMgramTr && !__srvCtx.getTransferCooldownSummary(__srvCtx.db, trActor.actorKey).cooldownRemainingMs) {
        __srvCtx.recordTransferAdCooldown(__srvCtx.db, trActor.actorKey);
      }
      __srvCtx.save(["players", "squads", "transfers", "lineups"]);
      return res.json({
        pending: 1,
        isRplToRpl,
        transfer: trObj,
        transferCooldown: __srvCtx.getTransferCooldownSummary(__srvCtx.db, trActor.actorKey),
        message: isExchange ? `\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043E\u0431\u043C\u0435\u043D\u0430 (${p.name} \u21C4 ${exchangeP?.name || "\u0438\u0433\u0440\u043E\u043A"}${feeNum > 0 ? ` + ${feeStr}` : ""}) \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0443 \xAB${__srvCtx.tn(p.teamId)}\xBB \u0438 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443 \u043B\u0438\u0433\u0438.` : isRplToRpl ? `${p.name} \u0447\u0438\u0441\u043B\u0438\u0442\u0441\u044F \u0432 \xAB${__srvCtx.tn(p.teamId)}\xBB. \u0417\u0430\u043F\u0440\u043E\u0441 (${feeStr}) \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0443 \xAB${__srvCtx.tn(p.teamId)}\xBB \u0438 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443 \u043B\u0438\u0433\u0438. \u041F\u0435\u0440\u0435\u0445\u043E\u0434 \u0441\u043E\u0441\u0442\u043E\u0438\u0442\u0441\u044F \u043F\u0440\u0438 \u043E\u0431\u043E\u044E\u0434\u043D\u043E\u043C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0438.` : `${p.name} \u0447\u0438\u0441\u043B\u0438\u0442\u0441\u044F \u0432 \xAB${__srvCtx.tn(p.teamId)}\xBB. \u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0442\u0440\u0430\u043D\u0441\u0444\u0435\u0440 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443.`
      });
    }
    if (req.me?.role !== "admin" && !__srvCtx.isTransferWindowOpen()) {
      return __srvCtx.fail(res, "Трансферное окно закрыто. Переходы в клуб вступают в силу только при открытии следующего трансферного окна.");
    }
    if (req.body.fromForeignClub || req.body.transferType || req.body.mandatoryBuyout || req.body.sellOnPercent || req.body.loanUntil) {
      const isMand = !!(req.body.mandatoryBuyout || String(req.body.transferType || "").includes("mandatory"));
      const isLn = isMand || String(req.body.transferType || "").includes("loan");
      if (isLn) {
        const directUntil = __srvCtx.computeLoanUntil({ transferType: req.body.transferType, loanUntil: req.body.loanUntil, baseDate: __srvCtx.getCurrentGameDate() });
        p.loanFrom = req.body.fromForeignClub ? String(req.body.fromForeignClub).trim() : p.loanFrom || null;
        p.loanUntil = directUntil;
        const cond = String(req.body.loanCondition || req.body.buyoutCondition || "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043F\u0440\u043E\u043F\u0438\u0441\u043A\u0438 \u0432 \u0420\u041F\u041B").trim();
        p.loanTerm = isMand ? `\u0410\u0440\u0435\u043D\u0434\u0430 \u0434\u043E ${__srvCtx.ruDateStr(directUntil)} (\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0432\u044B\u043A\u0443\u043F \u0437\u0430 ${req.body.buyoutFee || "\u20AC8.0M"} \u043F\u0440\u0438 \u0443\u0441\u043B\u043E\u0432\u0438\u0438: \xAB${cond}\xBB)` : `\u0410\u0440\u0435\u043D\u0434\u0430 \u0434\u043E ${__srvCtx.ruDateStr(directUntil)}`;
        p.mandatoryBuyoutOnRplRetention = isMand;
        p.mandatoryBuyout = isMand;
        p.buyoutFee = isMand ? String(req.body.buyoutFee || "\u20AC8.0M").trim() : null;
        p.loanCondition = isMand ? cond : null;
      }
      const sellOn = Math.min(90, Math.max(0, Number(req.body.sellOnPercent) || 0));
      if (sellOn > 0) {
        p.sellOnPercent = sellOn;
        p.sellOnClubName = req.body.fromForeignClub ? String(req.body.fromForeignClub).trim() : p.sellOnClubName || "\u0411\u044B\u0432\u0448\u0438\u0439 \u043A\u043B\u0443\u0431";
      }
    }
    const prevTeamId = p.teamId;
    if (prevTeamId && prevTeamId !== req.tid) __srvCtx.removePlayerFromClubUsage(prevTeamId, p.id);
    p.teamId = req.tid;
    delete p.abroadClub;
    delete p.abroadCountry;
    delete p.formerClub;
    delete p.releasedAt;
    const registered = req.body.register ? __srvCtx.tryAutoRegisterPlayer(req.tid, p, req.me?.role === "admin") : false;
    if ((prevTeamId && prevTeamId !== req.tid) || req.body.fromForeignClub) {
      const isMand = !!(req.body.mandatoryBuyout || String(req.body.transferType || "").includes("mandatory"));
      const isLn = isMand || String(req.body.transferType || "").includes("loan");
      if (req.body.fromForeignClub) {
        if (!Array.isArray(__srvCtx.db.transfers)) __srvCtx.db.transfers = [];
        const fClubName = String(req.body.fromForeignClub).trim();
        const nowIso = (/* @__PURE__ */ new Date()).toISOString();
        __srvCtx.db.transfers.unshift({
          id: "tr_in_" + __srvCtx.uid(),
          pid: p.id,
          playerName: p.name,
          pos: p.pos || "ЦП",
          from: null,
          fromName: fClubName,
          to: req.tid,
          toName: __srvCtx.tn(req.tid),
          isForeign: true,
          foreignDirection: "inbound",
          type: isMand ? "loan_mandatory_rpl" : isLn ? "loan" : "transfer",
          fee: req.body.fee ? String(req.body.fee).trim() : "По договоренности",
          feeAmount: __srvCtx.parseFeeAmount(req.body.fee),
          loanUntil: p.loanUntil || null,
          buyoutFee: p.buyoutFee || null,
          loanCondition: p.loanCondition || null,
          sellOnPercent: Number(req.body.sellOnPercent) || 0,
          status: "approved",
          clubApproval: "approved",
          adminApproval: "approved",
          date: nowIso.slice(0, 10),
          executedAt: nowIso,
          at: Date.now()
        });
      }
      __srvCtx.tgNotifyTransfer({
        playerName: p.name,
        pos: p.pos,
        from: prevTeamId || null,
        fromName: req.body.fromForeignClub ? String(req.body.fromForeignClub).trim() : (prevTeamId ? __srvCtx.tn(prevTeamId) : "Свободный агент"),
        to: req.tid,
        toName: __srvCtx.tn(req.tid),
        isForeign: !!req.body.fromForeignClub,
        type: isMand ? "loan_mandatory_rpl" : isLn ? "loan" : (prevTeamId ? "transfer" : "free_agent"),
        fee: req.body.fee || "",
        loanUntil: p.loanUntil || null,
        buyoutFee: p.buyoutFee || null,
        loanCondition: p.loanCondition || null,
        sellOnPercent: Number(req.body.sellOnPercent) || 0
      }, p);
    }
    __srvCtx.save(["players", "squads", "transfers"]);
    res.json({ ok: 1, registered, player: __srvCtx.pubPlayer(p, null, req.me?.role === "admin") });
  } catch (e: any) {
    __srvCtx.fail(res, e?.message);
  }
});
__srvCtx.app.post("/api/club/squad/add-batch", __srvCtx.needClub, async (req, res) => {
  try {
    if (req.me?.role !== "admin") {
      return __srvCtx.fail(res, "Создавать и массово добавлять игроков списком может только администратор.", 403);
    }
    let items: any[] = [];
    if (Array.isArray(req.body.players)) {
      items = req.body.players;
    } else if (Array.isArray(req.body.names)) {
      items = req.body.names.map((n: any) => ({ name: String(n) }));
    } else if (typeof req.body.rawText === "string") {
      const lines = req.body.rawText.split("\n");
      for (const rawLine of lines) {
        let line = rawLine.trim();
        if (!line) continue;
        line = line.replace(/^[\d\.\-\*\•\)\s]+/, "").trim();
        if (!line) continue;
        const parts = line.split(/[,;\t]/).map((s: any) => s.trim()).filter(Boolean);
        let name = parts[0] || "";
        let pos = "";
        let nationPart = "";
        for (const extra of parts.slice(1)) {
          if (!pos && __srvCtx.POSES.includes(extra.toUpperCase())) pos = extra;
          else if (!nationPart) nationPart = extra;
        }
        if (!pos) {
          const words = name.split(/\s+/);
          const lastWord = words[words.length - 1]?.toUpperCase();
          if (words.length > 1 && __srvCtx.POSES.includes(lastWord)) {
            pos = lastWord;
            name = words.slice(0, -1).join(" ");
          }
        }
        if (name) items.push({ name, pos: __srvCtx.POSES.includes(pos.toUpperCase()) ? pos.toUpperCase() : void 0, nation: nationPart || void 0 });
      }
    }
    if (!items.length) {
      return __srvCtx.fail(res, "\u0421\u043F\u0438\u0441\u043E\u043A \u0438\u0433\u0440\u043E\u043A\u043E\u0432 \u043F\u0443\u0441\u0442. \u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u043D\u043E\u0433\u043E \u0438\u0433\u0440\u043E\u043A\u0430.");
    }
    const added: any[] = [];
    const registered: any[] = [];
    const pendingTransfers: any[] = [];
    const alreadyInRoster: any[] = [];
    const namesList = items.map((it: any) => it.name.trim());
    const resolvedPlayers = await __srvCtx.createPlayers(namesList, null, req.body.hint);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const p = resolvedPlayers[i];
      if (!p) continue;
      if (it.pos && __srvCtx.POSES.includes(it.pos) && !p.verified) {
        p.pos = it.pos;
      }
      {
        const nat = __srvCtx.cleanNation(it.nation);
        if (nat && __srvCtx.canEditNation(p, req)) p.nation = nat;
      }
      if (p.teamId === req.tid) {
        alreadyInRoster.push({ name: p.name, pos: p.pos });
        if (req.body.register && __srvCtx.tryAutoRegisterPlayer(req.tid, p)) {
          registered.push({ id: p.id, name: p.name });
        }
        continue;
      }
      const batchOwnerTeam = p.teamId ? __srvCtx.team(p.teamId) : undefined;
      const owner = p.teamId && p.teamId !== req.tid && batchOwnerTeam && (batchOwnerTeam.code || __srvCtx.squadOf(p.teamId).length || __srvCtx.rosterOf(p.teamId).length);
      if (owner && req.me?.role !== "admin") {
        const fromTeam = __srvCtx.team(p.teamId);
        const toTeam = __srvCtx.team(req.tid);
        const isRplToRpl = (fromTeam?.comp === "rpl" || fromTeam?.comp === "fnl") && (toTeam?.comp === "rpl" || toTeam?.comp === "fnl");
        const feeStr = "\u20AC5.0M";
        const feeNum = 5;
        const trObj = {
          id: __srvCtx.uid(),
          pid: p.id,
          playerName: p.name,
          pos: p.pos || "\u0426\u041F",
          from: p.teamId,
          fromName: fromTeam?.name || "\u041A\u043B\u0443\u0431",
          to: req.tid,
          toName: toTeam?.name || "\u041A\u043B\u0443\u0431",
          fee: feeStr,
          feeAmount: feeNum,
          type: "transfer",
          exchangePid: null,
          exchangePlayerName: null,
          exchangePlayerPos: null,
          note: "\u0417\u0430\u044F\u0432\u043A\u0430 \u0438\u0437 \u043F\u0430\u043A\u0435\u0442\u043D\u043E\u0433\u043E \u0441\u043F\u0438\u0441\u043A\u0430 \u0438\u0433\u0440\u043E\u043A\u043E\u0432",
          status: "pending",
          isRplToRpl,
          clubApproval: "pending",
          adminApproval: "pending",
          clubApprovedBy: p.teamId,
          initiator: req.tid,
          date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
          at: Date.now()
        };
        (__srvCtx.db.transfers ||= []).unshift(trObj);
        __srvCtx.tgNotifyTransferOffer(trObj);
        pendingTransfers.push({ name: p.name, from: fromTeam?.name || "\u041A\u043B\u0443\u0431" });
        continue;
      }
      const prevTidBatch = p.teamId;
      if (prevTidBatch && prevTidBatch !== req.tid) __srvCtx.removePlayerFromClubUsage(prevTidBatch, p.id);
      p.teamId = req.tid;
      delete p.abroadClub;
      delete p.abroadCountry;
      delete p.formerClub;
      delete p.releasedAt;
      if (prevTidBatch && prevTidBatch !== req.tid) {
        __srvCtx.tgNotifyTransfer({
          playerName: p.name,
          pos: p.pos,
          from: prevTidBatch,
          fromName: __srvCtx.tn(prevTidBatch),
          to: req.tid,
          toName: __srvCtx.tn(req.tid),
          type: "transfer",
          fee: ""
        }, p);
      }
      added.push({ id: p.id, name: p.name, pos: p.pos });
      if (req.body.register && __srvCtx.tryAutoRegisterPlayer(req.tid, p, req.me?.role === "admin")) {
        registered.push({ id: p.id, name: p.name });
      }
    }
    __srvCtx.save(["players", "squads", "transfers", "lineups"]);
    let msg = `Добавлено игроков в общий состав: ${added.length}`;
    if (registered.length) msg += `, включено в заявку на сезон: ${registered.length}`;
    if (pendingTransfers.length) msg += `, на согласовании трансфера: ${pendingTransfers.length}`;
    if (alreadyInRoster.length) msg += `, уже в составе клуба: ${alreadyInRoster.length}`;
    res.json({
      ok: 1,
      added,
      registered,
      pendingTransfers,
      alreadyInRoster,
      message: msg
    });
  } catch (err: any) {
    __srvCtx.fail(res, err?.message);
  }
});
function squadEditRequestView(r: any) {
  const p = __srvCtx.player(r.playerId);
  return {
    ...r,
    clubName: __srvCtx.tn(r.clubId) || r.clubName || "",
    clubLogo: __srvCtx.teamLogo(r.clubId),
    playerName: p?.name || r.playerName || "Игрок",
    currentNation: p?.nation || r.prevNation || "",
    currentPos: p?.pos || r.prevPos || "",
    currentAltPositions: p ? __srvCtx.normalizeAltPositions(p.altPositions || [], p.pos) : (Array.isArray(r.prevAltPositions) ? r.prevAltPositions : []),
    becomesLegionnaire: r.kind === "nation" ? __srvCtx.isLegionnaire({ nation: r.nextNation }) : null,
    wasLegionnaire: r.kind === "nation" ? __srvCtx.isLegionnaire({ nation: p?.nation || r.prevNation }) : null
  };
}
function squadEditRequestsFor(tid: string) {
  if (!Array.isArray(__srvCtx.db.squadEditRequests)) __srvCtx.db.squadEditRequests = [];
  const mine = __srvCtx.db.squadEditRequests.filter((r) => r && r.clubId === tid).map(squadEditRequestView);
  return {
    pending: mine.filter((r) => r.status === "pending"),
    history: mine.filter((r) => r.status !== "pending").slice(0, 15)
  };
}
__srvCtx.app.post("/api/club/squad/nation", __srvCtx.needClub, (req, res) => {
  const p = __srvCtx.player(req.body.playerId);
  if (!p) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const isAdm = req.me?.role === "admin";
  const inRoster = p.teamId === req.tid;
  const inSquad = __srvCtx.squadOf(req.tid).some((x) => x.id === p.id);
  if (!inRoster && !inSquad && !isAdm) return __srvCtx.fail(res, "Менять страну можно только у игроков вашего клуба");
  const nat = __srvCtx.cleanNation(req.body.nation);
  if (!nat) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0443");
  const prev = p.nation || "";
  if (nat === prev) return __srvCtx.fail(res, "У игрока уже указано это гражданство");
  const tm = __srvCtx.team(req.tid);
  if (!Array.isArray(__srvCtx.db.squadEditRequests)) __srvCtx.db.squadEditRequests = [];
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();

  if (isAdm) {
    const wasLeg = __srvCtx.isLegionnaire(p);
    p.nation = nat;
    if (tm && (tm.comp === "rpl" || tm.comp === "fnl") && inSquad && !wasLeg && __srvCtx.isLegionnaire(p)) {
      const limit = __srvCtx.getRplLegionLimit(__srvCtx.S());
      const legions = __srvCtx.squadOf(req.tid).filter(__srvCtx.isLegionnaire).length;
      if (legions > limit.inSquad) {
        p.nation = prev;
        return __srvCtx.fail(res, `\u0421 \u044D\u0442\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u043E\u0439 \u0438\u0433\u0440\u043E\u043A \u0441\u0442\u0430\u043D\u0435\u0442 \u043B\u0435\u0433\u0438\u043E\u043D\u0435\u0440\u043E\u043C, \u0430 \u043B\u0438\u043C\u0438\u0442 \u043B\u0435\u0433\u0438\u043E\u043D\u0435\u0440\u043E\u0432 \u0432 \u0437\u0430\u044F\u0432\u043A\u0435 ${tm.comp === "fnl" ? "\u041F\u0435\u0440\u0432\u043E\u0439 \u043B\u0438\u0433\u0438" : "\u0420\u041F\u041B"} \u2014 ${limit.inSquad} (\u043B\u0438\u043C\u0438\u0442 ${limit.label}). \u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u043E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u0442\u0435 \u043C\u0435\u0441\u0442\u043E.`);
      }
    }
    for (const oldReq of __srvCtx.db.squadEditRequests) {
      if (oldReq && oldReq.clubId === req.tid && oldReq.playerId === p.id && oldReq.kind === "nation" && oldReq.status === "pending") {
        oldReq.status = "cancelled";
        oldReq.resolvedAt = nowIso;
        oldReq.rejectReason = "Применено администратором напрямую";
      }
    }
    p.updatedAt = nowIso;
    __srvCtx.save("squadEditRequests");
    return res.json({ ok: 1, pendingApproval: false, nation: p.nation, legionStatus: __srvCtx.getLegionnaireStatus(p), squadEditRequests: squadEditRequestsFor(req.tid) });
  }

  const dup = __srvCtx.db.squadEditRequests.find(
    (r) => r && r.clubId === req.tid && r.playerId === p.id && r.kind === "nation" && r.status === "pending" && r.nextNation === nat
  );
  if (dup) {
    return __srvCtx.fail(res, "Запрос на смену гражданства на эту страну уже отправлен и ждёт решения администратора");
  }
  for (const oldReq of __srvCtx.db.squadEditRequests) {
    if (oldReq && oldReq.clubId === req.tid && oldReq.playerId === p.id && oldReq.kind === "nation" && oldReq.status === "pending") {
      oldReq.status = "cancelled";
      oldReq.resolvedAt = nowIso;
      oldReq.rejectReason = "Заменена новой заявкой клуба";
    }
  }
  const reqObj = {
    id: "sreq_" + __srvCtx.uid(),
    kind: "nation",
    clubId: req.tid,
    clubName: tm?.name || "",
    playerId: p.id,
    playerName: p.name,
    prevNation: prev,
    nextNation: nat,
    status: "pending",
    requestedBy: "club",
    createdAt: nowIso
  };
  __srvCtx.db.squadEditRequests.unshift(reqObj);
  __srvCtx.save("squadEditRequests");
  try {
    __srvCtx.tg(`🛂 <b>${__srvCtx.esc(tm?.name)}</b>: запрос на смену гражданства игрока <b>${__srvCtx.esc(p.name)}</b> (${__srvCtx.esc(prev || "—")} → <b>${__srvCtx.esc(nat)}</b>). Ожидает одобрения администратора.`);
  } catch {
  }
  res.json({
    ok: 1,
    pendingApproval: true,
    nation: p.nation,
    legionStatus: __srvCtx.getLegionnaireStatus(p),
    request: squadEditRequestView(reqObj),
    squadEditRequests: squadEditRequestsFor(req.tid),
    message: `Запрос на смену гражданства (${p.name}: ${prev || "—"} → ${nat}) отправлен администратору на одобрение`
  });
});
__srvCtx.app.post("/api/club/squad/positions", __srvCtx.needClub, (req, res) => {
  const p = __srvCtx.player(req.body.playerId);
  if (!p) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const inRoster = p.teamId === req.tid;
  const inSquad = __srvCtx.squadOf(req.tid).some((x) => x.id === p.id);
  const isAdm = req.me?.role === "admin";
  if (!inRoster && !inSquad && !isAdm) return __srvCtx.fail(res, "\u041C\u0435\u043D\u044F\u0442\u044C \u043F\u043E\u0437\u0438\u0446\u0438\u0438 \u043C\u043E\u0436\u043D\u043E \u0442\u043E\u043B\u044C\u043A\u043E \u0443 \u0438\u0433\u0440\u043E\u043A\u043E\u0432 \u0432\u0430\u0448\u0435\u0433\u043E \u043A\u043B\u0443\u0431\u0430");
  const rawPos = typeof req.body.pos === "string" ? __srvCtx.normPosCode(req.body.pos) : "";
  if (rawPos && !__srvCtx.CANON_POSES.includes(rawPos)) return __srvCtx.fail(res, "Некорректная позиция");
  const nextPos = (rawPos && __srvCtx.CANON_POSES.includes(rawPos)) ? rawPos : p.pos;
  if (!isAdm && (p.pos === "\u0412\u0420") !== (nextPos === "\u0412\u0420")) {
    return __srvCtx.fail(res, "\u041F\u0435\u0440\u0435\u0432\u043E\u0434\u0438\u0442\u044C \u0432\u0440\u0430\u0442\u0430\u0440\u044F \u0432 \u043F\u043E\u043B\u0435\u0432\u044B\u0435 \u0438 \u043D\u0430\u043E\u0431\u043E\u0440\u043E\u0442 \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440");
  }
  const prevAlts = __srvCtx.normalizeAltPositions(p.altPositions || [], p.pos);
  let nextAlts = __srvCtx.normalizeAltPositions(req.body.altPositions !== void 0 ? req.body.altPositions : p.altPositions, nextPos);
  if (!isAdm && nextPos !== "\u0412\u0420") nextAlts = nextAlts.filter((x) => x !== "\u0412\u0420");
  if (!Array.isArray(__srvCtx.db.squadEditRequests)) __srvCtx.db.squadEditRequests = [];
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();

  if (isAdm) {
    p.pos = nextPos;
    p.altPositions = nextAlts;
    for (const oldReq of __srvCtx.db.squadEditRequests) {
      if (oldReq && oldReq.clubId === req.tid && oldReq.playerId === p.id && oldReq.kind === "positions" && oldReq.status === "pending") {
        oldReq.status = "cancelled";
        oldReq.resolvedAt = nowIso;
        oldReq.rejectReason = "Применено администратором напрямую";
      }
    }
    p.updatedAt = nowIso;
    __srvCtx.save(["squadEditRequests", "players", "squads"]);
    return res.json({ ok: 1, pendingApproval: false, pos: p.pos, altPositions: p.altPositions, squadEditRequests: squadEditRequestsFor(req.tid) });
  }

  if (nextPos === p.pos && JSON.stringify(nextAlts) === JSON.stringify(prevAlts)) {
    return __srvCtx.fail(res, "Позиции игрока не изменились");
  }
  const dup = __srvCtx.db.squadEditRequests.find(
    (r) =>
      r &&
      r.clubId === req.tid &&
      r.playerId === p.id &&
      r.kind === "positions" &&
      r.status === "pending" &&
      r.nextPos === nextPos &&
      JSON.stringify(r.nextAltPositions || []) === JSON.stringify(nextAlts)
  );
  if (dup) {
    return __srvCtx.fail(res, "Запрос на эти позиции игрока уже отправлен и ждёт решения администратора");
  }
  for (const oldReq of __srvCtx.db.squadEditRequests) {
    if (oldReq && oldReq.clubId === req.tid && oldReq.playerId === p.id && oldReq.kind === "positions" && oldReq.status === "pending") {
      oldReq.status = "cancelled";
      oldReq.resolvedAt = nowIso;
      oldReq.rejectReason = "Заменена новой заявкой клуба";
    }
  }
  const tm = __srvCtx.team(req.tid);
  const reqObj = {
    id: "sreq_" + __srvCtx.uid(),
    kind: "positions",
    clubId: req.tid,
    clubName: tm?.name || "",
    playerId: p.id,
    playerName: p.name,
    prevPos: p.pos,
    prevAltPositions: prevAlts,
    nextPos,
    nextAltPositions: nextAlts,
    status: "pending",
    requestedBy: "club",
    createdAt: nowIso
  };
  __srvCtx.db.squadEditRequests.unshift(reqObj);
  __srvCtx.save("squadEditRequests");
  try {
    const prevStr = [p.pos, ...prevAlts].join("/");
    const nextStr = [nextPos, ...nextAlts].join("/");
    __srvCtx.tg(`🧭 <b>${__srvCtx.esc(tm?.name)}</b>: запрос на смену позиций игрока <b>${__srvCtx.esc(p.name)}</b> (${__srvCtx.esc(prevStr)} → <b>${__srvCtx.esc(nextStr)}</b>). Ожидает одобрения администратора.`);
  } catch {
  }
  res.json({
    ok: 1,
    pendingApproval: true,
    pos: p.pos,
    altPositions: p.altPositions || [],
    request: squadEditRequestView(reqObj),
    squadEditRequests: squadEditRequestsFor(req.tid),
    message: `Запрос на изменение позиций (${p.name}: ${[nextPos, ...nextAlts].join("/")}) отправлен администратору на одобрение`
  });
});
__srvCtx.app.post("/api/club/squad/edit-cancel", __srvCtx.needClub, (req, res) => {
  const reqId = String(req.body.requestId || "");
  if (!Array.isArray(__srvCtx.db.squadEditRequests)) __srvCtx.db.squadEditRequests = [];
  const list = __srvCtx.db.squadEditRequests.filter((r) => r && r.clubId === req.tid && r.status === "pending" && (!reqId || r.id === reqId));
  if (!list.length) return __srvCtx.fail(res, "Активный запрос не найден");
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  for (const r of list) {
    r.status = "cancelled";
    r.resolvedAt = nowIso;
    r.rejectReason = "Отозвана клубом";
  }
  __srvCtx.save("squadEditRequests");
  res.json({ ok: 1, squadEditRequests: squadEditRequestsFor(req.tid), message: "Запрос отозван" });
});
__srvCtx.app.post("/api/club/squad/remove", __srvCtx.needClub, (req, res) => {
  const tw = __srvCtx.getTransferWindowState();
  if (!tw.canEdit) return __srvCtx.fail(res, tw.reason, 403);
  const pid = String(req.body.playerId || "");
  if (!pid) return __srvCtx.fail(res, "Игрок не указан");
  __srvCtx.removePlayerFromClubUsage(req.tid, pid);
  __srvCtx.save(["players", "squads", "lineups"]);
  res.json({ ok: 1, squadCount: __srvCtx.squadOf(req.tid).length });
});
__srvCtx.app.post("/api/club/squad/submit", __srvCtx.needClub, (req, res) => {
  const tm = __srvCtx.team(req.tid);
  const isExtendedSquadTeam = !!(tm?.comp === "europe" || tm?.national || tm?.nationalForeign || tm?.comp === "national" || tm?.comp === "national_u21");
  const tw = __srvCtx.getTransferWindowState();
  if (!tw.canEdit && !isExtendedSquadTeam) return __srvCtx.fail(res, tw.reason, 403);
  const squadMax = isExtendedSquadTeam ? 80 : Math.min(28, __srvCtx.db.settings.squadMax || 28);
  const rawIds = Array.isArray(req.body.playerIds) ? req.body.playerIds : __srvCtx.squadOf(req.tid).map((p) => p.id);
  const ids = [...new Set<string>(rawIds.map(String))].filter((id) => {
    const p = __srvCtx.player(id);
    return p && p.teamId === req.tid;
  });
  if (ids.length > squadMax) {
    return __srvCtx.fail(res, `В заявке на сезон не может быть больше ${squadMax} игроков (сейчас выбрано: ${ids.length}). Уберите лишних игроков из заявки.`);
  }
  if (tm?.comp === "rpl" || tm?.comp === "fnl") {
    const limit = __srvCtx.getRplLegionLimit(__srvCtx.S());
    const legions = ids.map(__srvCtx.player).filter(Boolean).filter(__srvCtx.isLegionnaire).length;
    if (legions > limit.inSquad) {
      return __srvCtx.fail(res, `Превышен лимит легионеров в заявке ${tm.comp === "fnl" ? "Первой лиги" : "РПЛ"}: ${legions} из допустимых ${limit.inSquad} (лимит ${limit.label} на сезон ${__srvCtx.S()}).`);
    }
  }
  __srvCtx.db.squads[req.tid] = ids;
  if (!__srvCtx.db.settings.squadSubmissions || typeof __srvCtx.db.settings.squadSubmissions !== "object") {
    __srvCtx.db.settings.squadSubmissions = {};
  }
  __srvCtx.db.settings.squadSubmissions[req.tid] = { season: __srvCtx.S(), at: Date.now(), count: ids.length };
  __srvCtx.save(["squads", "settings"]);
  res.json({ ok: 1, count: ids.length, squadMax, message: `Заявка на сезон ${__srvCtx.S()} подана (${ids.length}/${squadMax} игроков)` });
});
__srvCtx.app.post("/api/club/registration/toggle", __srvCtx.needClub, (req, res) => {
  const tm = __srvCtx.team(req.tid);
  const isExtendedSquadTeam = !!(tm?.comp === "europe" || tm?.national || tm?.nationalForeign || tm?.comp === "national" || tm?.comp === "national_u21");
  const tw = __srvCtx.getTransferWindowState();
  if (!tw.canEdit && !isExtendedSquadTeam) return __srvCtx.fail(res, tw.reason, 403);
  const pid = String(req.body.playerId || "");
  const p = __srvCtx.player(pid);
  if (!p || p.teamId !== req.tid) return __srvCtx.fail(res, "Игрок не найден в общем составе клуба", 404);
  const curIds = __srvCtx.squadOf(req.tid).map((x) => x.id);
  const isCurrentlyIn = curIds.includes(pid);
  const wantIn = req.body.inRegistration !== void 0 ? !!req.body.inRegistration : !isCurrentlyIn;
  if (wantIn && !isCurrentlyIn) {
    const squadMax = isExtendedSquadTeam ? 80 : Math.min(28, __srvCtx.db.settings.squadMax || 28);
    if (curIds.length >= squadMax) {
      return __srvCtx.fail(res, `В заявке на сезон максимум ${squadMax} игроков. Сначала снимите кого-то с заявки.`);
    }
    if ((tm?.comp === "rpl" || tm?.comp === "fnl") && __srvCtx.isLegionnaire(p)) {
      const limit = __srvCtx.getRplLegionLimit(__srvCtx.S());
      const curLegions = curIds.map(__srvCtx.player).filter(Boolean).filter(__srvCtx.isLegionnaire).length;
      if (curLegions >= limit.inSquad) {
        return __srvCtx.fail(res, `Превышен лимит легионеров в заявке ${tm.comp === "fnl" ? "Первой лиги" : "РПЛ"}: максимум ${limit.inSquad} по лимиту ${limit.label} на сезон ${__srvCtx.S()} (сейчас в заявке: ${curLegions}).`);
      }
    }
    __srvCtx.db.squads[req.tid] = [...curIds, pid];
  } else if (!wantIn && isCurrentlyIn) {
    __srvCtx.removePlayerFromClubUsage(req.tid, pid);
  }
  __srvCtx.save(["players", "squads", "lineups"]);
  res.json({
    ok: 1,
    inRegistration: wantIn,
    squadCount: __srvCtx.squadOf(req.tid).length,
    message: wantIn ? `${p.name} включён в заявку на сезон` : `${p.name} снят с заявки на сезон (остаётся в общем составе клуба)`
  });
});
__srvCtx.app.post("/api/club/family/transfer", __srvCtx.needClub, (req, res) => {
  const familyIds = __srvCtx.clubFamilyOf(req.tid);
  if (familyIds.length <= 1) {
    return __srvCtx.fail(res, "У этого клуба нет дублей, молодёжных или дочерних команд для внутреннего перевода");
  }
  const toTeamId = String(req.body.toTeamId || "").trim();
  if (!toTeamId || !__srvCtx.team(toTeamId) || !familyIds.includes(toTeamId)) {
    return __srvCtx.fail(res, "Целевая команда не входит в структуру вашего клуба", 403);
  }
  const rawIds = Array.isArray(req.body.playerIds)
    ? req.body.playerIds
    : (req.body.playerId ? [req.body.playerId] : []);
  const pids = [...new Set<string>(rawIds.map((x: any) => String(x || "").trim()).filter(Boolean))];
  if (!pids.length) {
    return __srvCtx.fail(res, "Выберите хотя бы одного игрока для перевода");
  }
  const tw = __srvCtx.getTransferWindowState();
  const isAdm = req.me?.role === "admin";
  const wantRegister = req.body.register !== false;
  const toTeamName = __srvCtx.tn(toTeamId);
  const moved: any[] = [];
  const skipped: string[] = [];
  const notRegistered: string[] = [];
  let registeredCount = 0;
  if (!Array.isArray(__srvCtx.db.transfers)) __srvCtx.db.transfers = [];
  for (const pid of pids) {
    const p = __srvCtx.player(pid);
    if (!p || !p.teamId || !familyIds.includes(p.teamId)) {
      skipped.push(p?.name || pid);
      continue;
    }
    const fromTeamId = p.teamId;
    if (fromTeamId === toTeamId) {
      if (wantRegister && (tw.canEdit || isAdm) && !__srvCtx.squadOf(toTeamId).some((x) => x.id === p.id)) {
        if (__srvCtx.tryAutoRegisterPlayer(toTeamId, p)) registeredCount++;
        else notRegistered.push(p.name);
      }
      continue;
    }
    const fromTeamName = __srvCtx.tn(fromTeamId);
    __srvCtx.removePlayerFromClubUsage(fromTeamId, p.id);
    p.teamId = toTeamId;
    delete p.formerClub;
    delete p.releasedAt;
    p.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    let regOk = false;
    if (wantRegister && (tw.canEdit || isAdm)) {
      regOk = __srvCtx.tryAutoRegisterPlayer(toTeamId, p);
      if (regOk) registeredCount++;
      else notRegistered.push(p.name);
    }
    const famBatchTr: any = {
      id: __srvCtx.uid(),
      pid: p.id,
      playerName: p.name,
      pos: p.pos || "ЦП",
      from: fromTeamId,
      fromName: fromTeamName,
      to: toTeamId,
      toName: toTeamName,
      fee: "Внутри клуба",
      feeAmount: 0,
      type: "internal_family",
      isInternalFamily: true,
      note: `Перевод внутри структуры клуба: ${fromTeamName} → ${toTeamName}`,
      status: "approved",
      clubApproval: "approved",
      adminApproval: "approved",
      date: __srvCtx.todayMsk(),
      gameDate: __srvCtx.getCurrentGameDate(),
      at: Date.now(),
      byAdmin: isAdm
    };
    __srvCtx.ensureTransferComment(famBatchTr, p);
    __srvCtx.db.transfers.unshift(famBatchTr);
    moved.push({ id: p.id, name: p.name, fromTeamId, fromTeamName, registered: regOk });
  }
  if (!moved.length && !registeredCount) {
    return __srvCtx.fail(res, skipped.length ? "Игроки не принадлежат структуре вашего клуба" : "Игроки уже находятся в выбранной команде");
  }
  __srvCtx.save(["players", "squads", "transfers", "lineups"]);
  let msg = "";
  if (moved.length === 1) {
    const m = moved[0];
    msg = `${m.name} переведён из «${m.fromTeamName}» в «${toTeamName}»${m.registered ? " и включён в заявку" : ""}`;
  } else {
    msg = `Переведено игроков в «${toTeamName}»: ${moved.length}${registeredCount ? ` (в заявку: ${registeredCount})` : ""}`;
  }
  if (notRegistered.length) {
    msg += `. В общий состав без заявки (${notRegistered.length} — нет мест или лимит легионеров)`;
  }
  res.json({
    ok: 1,
    movedCount: moved.length,
    registeredCount,
    notRegistered,
    moved,
    toTeamId,
    toTeamName,
    message: msg
  });
});
__srvCtx.app.post("/api/club/contract/terminate", __srvCtx.needClub, (req, res) => {
  const pid = String(req.body.playerId || "");
  const p = __srvCtx.player(pid);
  if (!p || p.teamId !== req.tid) return __srvCtx.fail(res, "Игрок не числится в вашем клубе", 404);
  __srvCtx.ensureInitialBudgets();
  const t = __srvCtx.team(req.tid);
  const clubName = __srvCtx.tn(req.tid);
  const terminationFee = __srvCtx.CONTRACT_TERMINATION_FEE_EUR;
  const prevBudget = Number(t?.budget || 0);
  const newBudget = prevBudget - terminationFee;
  if (t) t.budget = newBudget;
  const formattedNewBudget = __srvCtx.formatBudgetEur(newBudget);

  __srvCtx.removePlayerFromClubUsage(req.tid, pid);
  for (const tr of __srvCtx.db.transfers || []) {
    if (tr.status === "pending" && tr.pid === pid && tr.from === req.tid) {
      tr.status = "rejected";
      tr.clubApproval = "rejected";
      tr.note = (tr.note ? tr.note + " · " : "") + "Контракт с игроком расторгнут";
    }
  }
  p.teamId = null;
  p.formerClub = clubName;
  p.releasedAt = __srvCtx.todayMsk();
  delete p.loanFrom;
  delete p.loanFromId;
  delete p.loanTerm;
  delete p.loanUntil;
  delete p.mandatoryBuyoutOnRplRetention;
  delete p.mandatoryBuyout;
  delete p.buyoutFee;
  delete p.loanCondition;
  if (!Array.isArray(__srvCtx.db.transfers)) __srvCtx.db.transfers = [];
  const releaseTr: any = {
    id: __srvCtx.uid(),
    pid: p.id,
    playerName: p.name,
    pos: p.pos || "ЦП",
    from: req.tid,
    fromName: clubName,
    to: null,
    toName: "Свободный агент",
    fee: "Расторжение (-€0.1M)",
    feeAmount: 0.1,
    terminationFee,
    type: "release",
    note: `Контракт расторгнут клубом «${clubName}» (списано €100 000 / €0,1 млн), игрок стал свободным агентом`,
    status: "approved",
    clubApproval: "approved",
    adminApproval: "approved",
    date: __srvCtx.todayMsk(),
    at: Date.now()
  };
  __srvCtx.ensureTransferComment(releaseTr, p);
  __srvCtx.db.transfers.unshift(releaseTr);

  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
  const budgetEntry = {
    id: __srvCtx.uid(),
    teamId: req.tid,
    teamName: clubName,
    amount: -terminationFee,
    prevBudget,
    newBudget,
    type: "contract_termination",
    typeLabel: "Расторжение контракта",
    description: `Списание за разрыв контракта с игроком ${p.name}: -€100 000 (-€0,1 млн)`,
    playerId: p.id,
    playerName: p.name,
    date: nowIso,
    byAdmin: req.me?.role === "admin"
  };
  __srvCtx.db.budgetHistory.push(budgetEntry);

  if (!Array.isArray(__srvCtx.db.clubNotifications)) __srvCtx.db.clubNotifications = [];
  const notification = {
    id: __srvCtx.uid(),
    teamId: req.tid,
    type: "budget_deduction",
    subtype: "contract_termination",
    title: "Списание €100 000 (0,1 млн €) за разрыв контракта",
    message: `Со счёта клуба «${clubName}» автоматически списано €100 000 (0,1 млн €) за разрыв контракта с игроком ${p.name}. Текущий баланс: ${formattedNewBudget}.`,
    amount: -terminationFee,
    formattedAmount: "-€100 000 (-0,1 млн €)",
    prevBudget,
    newBudget,
    formattedNewBudget,
    playerId: p.id,
    playerName: p.name,
    createdAt: Date.now(),
    date: nowIso,
    read: false
  };
  __srvCtx.db.clubNotifications.unshift(notification);
  if (__srvCtx.db.clubNotifications.length > 500) __srvCtx.db.clubNotifications.length = 500;

  __srvCtx.tgNotifyTransfer(releaseTr, p);
  __srvCtx.save(["players", "squads", "transfers", "teams", "budgetHistory", "clubNotifications"]);
  res.json({
    ok: 1,
    player: __srvCtx.pubPlayer(p, null, req.me?.role === "admin"),
    terminationFee,
    formattedFee: "€100 000 (0,1 млн €)",
    budget: newBudget,
    formattedBudget: formattedNewBudget,
    budgetEntry,
    notification,
    message: `Контракт с ${p.name} расторгнут. Со счёта списано €100 000 (0,1 млн €) — игрок переведён в свободные агенты.`
  });
});
__srvCtx.app.post("/api/club/notifications/read", __srvCtx.needClub, (req, res) => {
  if (!Array.isArray(__srvCtx.db.clubNotifications)) __srvCtx.db.clubNotifications = [];
  const targetId = req.body?.id ? String(req.body.id) : "";
  const all = !!req.body?.all;
  let updated = 0;
  for (const n of __srvCtx.db.clubNotifications) {
    if (n.teamId !== req.tid || n.read) continue;
    if (all || (targetId && n.id === targetId)) {
      n.read = true;
      n.readAt = Date.now();
      updated++;
    }
  }
  if (updated > 0) __srvCtx.save("clubNotifications");
  res.json({
    ok: 1,
    updated,
    unreadNotificationsCount: __srvCtx.db.clubNotifications.filter((n) => n.teamId === req.tid && !n.read).length
  });
});
__srvCtx.app.post("/api/club/coach/dismiss", __srvCtx.needClub, (req, res) => {
  const role = String(req.body?.role || "head").trim();
  if (!__srvCtx.roleValidFor(req.tid, role)) return __srvCtx.fail(res, "Неизвестная должность");
  const t = __srvCtx.team(req.tid);
  if (!t) return __srvCtx.fail(res, "Клуб не найден", 404);
  const clubName = t.name;
  if (!Array.isArray(__srvCtx.db.staff)) __srvCtx.db.staff = [];
  if (role === "head") __srvCtx.ensureTeamHeadStaff(req.tid);
  const m = __srvCtx.db.staff.find((x: any) => x.teamId === req.tid && x.role === role);
  if (!m) return __srvCtx.fail(res, "На этой должности сейчас никто не назначен");

  __srvCtx.ensureInitialBudgets();
  const dismissalFee = __srvCtx.CONTRACT_TERMINATION_FEE_EUR;
  const prevBudget = Number(t.budget || 0);
  const newBudget = prevBudget - dismissalFee;
  t.budget = newBudget;
  const formattedNewBudget = __srvCtx.formatBudgetEur(newBudget);

  const reason = __srvCtx.cleanStr(req.body?.reason, 200) || (role === "head" ? "Отправлен в отставку за неудовлетворительные результаты" : "Отправлен в отставку по решению клуба");
  m.formerTeamId = req.tid;
  m.formerClub = clubName;
  m.dismissedAt = __srvCtx.todayMsk();
  m.dismissedAtTs = Date.now();
  m.dismissedReason = reason;
  m.teamId = null;
  m.teamName = "";
  m.freeAgent = true;
  m.updatedAt = (/* @__PURE__ */ new Date()).toISOString();

  if (role === "head") {
    t.coachVacant = true;
    if (__srvCtx.db.coaches && !Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[req.tid]) {
      delete __srvCtx.db.coaches[req.tid];
    }
    __srvCtx.resetCoachDramaOnChange(__srvCtx.getDramaCtx(), req.tid, null);
  }
  cancelStaffOffersFor(m.id, "Специалист отправлен в отставку и стал свободным агентом");

  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
  const budgetEntry = {
    id: __srvCtx.uid(),
    teamId: req.tid,
    teamName: clubName,
    amount: -dismissalFee,
    prevBudget,
    newBudget,
    type: "coach_dismissal",
    typeLabel: role === "head" ? "Отставка главного тренера" : "Отставка специалиста",
    description: `Компенсация за отставку ${m.name} (${m.roleTitle || __srvCtx.STAFF_ROLES[role]?.title || role}): -€100 000 (-€0,1 млн)`,
    staffId: m.id,
    staffName: m.name,
    date: nowIso,
    byAdmin: req.me?.role === "admin"
  };
  __srvCtx.db.budgetHistory.push(budgetEntry);

  if (!Array.isArray(__srvCtx.db.clubNotifications)) __srvCtx.db.clubNotifications = [];
  const affectedByDismissal = role === "head"
    ? __srvCtx.handleCoachDismissalForRelationships(__srvCtx.getRelationshipsCtx(), req.tid, m)
    : [];
  const affectedNote = affectedByDismissal.length
    ? ` У игроков (${affectedByDismissal.join(", ")}) снизилось настроение из-за расставания с любимым тренером.`
    : "";
  const notification = {
    id: __srvCtx.uid(),
    teamId: req.tid,
    type: "budget_deduction",
    subtype: "coach_dismissal",
    title: role === "head" ? "Отставка главного тренера · списание €100 000 (0,1 млн €)" : "Отставка специалиста · списание €100 000 (0,1 млн €)",
    message: `${m.name} (${m.roleTitle || __srvCtx.STAFF_ROLES[role]?.title || role}) отправлен в отставку и переведён на рынок свободных тренеров. Со счёта списано €100 000 (0,1 млн €). Текущий баланс: ${formattedNewBudget}.${affectedNote}`,
    amount: -dismissalFee,
    formattedAmount: "-€100 000 (-0,1 млн €)",
    prevBudget,
    newBudget,
    formattedNewBudget,
    staffId: m.id,
    staffName: m.name,
    createdAt: Date.now(),
    date: nowIso,
    read: false
  };
  __srvCtx.db.clubNotifications.unshift(notification);
  if (__srvCtx.db.clubNotifications.length > 500) __srvCtx.db.clubNotifications.length = 500;

  __srvCtx.save(["teams", "budgetHistory", "clubNotifications"]);
  try {
    __srvCtx.tg(`🚪 <b>${__srvCtx.esc(clubName)}</b> отправил в отставку ${role === "head" ? "главного тренера" : "специалиста"} <b>${__srvCtx.esc(m.name)}</b>${reason ? ` (${__srvCtx.esc(reason)})` : ""}. Теперь специалист доступен на рынке свободных тренеров.`);
  } catch {
  }
  res.json({
    ok: 1,
    dismissed: m,
    staffSlots: __srvCtx.staffSlots(req.tid),
    budget: newBudget,
    formattedBudget: formattedNewBudget,
    budgetEntry,
    notification,
    message: `${m.name} отправлен в отставку. Списано €100 000 (0,1 млн €) — тренер вышел на рынок свободных тренеров.`
  });
});
function parseExpectedLineupVer(src: any): number | null {
  if (!src || typeof src !== "object") return null;
  const raw = src.expectedUpdatedAt !== undefined ? src.expectedUpdatedAt : src.expectedAt;
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
function lineupVerOf(obj: any): number {
  return Number(obj?.updatedAt ?? obj?.at ?? 0) || 0;
}
function cloneJsonSafe<T>(v: T): T {
  return v === undefined ? v : JSON.parse(JSON.stringify(v));
}
async function commitDictDirectOrFail(res: any, opts: {
  dictUpserts?: Array<{ table: string; key: string; value: any }>;
  dictDeletes?: Array<{ table: string; key: string }>;
  kvUpserts?: Array<{ key: string; value: any }>;
  savedAt?: number;
}, rollback: () => void): Promise<boolean> {
  if (__srvCtx.pgRequired && !__srvCtx.pgActive) {
    rollback();
    __srvCtx.fail(res, "База данных PostgreSQL временно недоступна — изменения НЕ сохранены. Повторите попытку позже.", 503);
    return false;
  }
  if (__srvCtx.pgActive && typeof __srvCtx.pgCommitDictEntries === "function") {
    try {
      await __srvCtx.pgCommitDictEntries(opts);
      return true;
    } catch (e: any) {
      rollback();
      console.error("PostgreSQL: ошибка прямой записи тактики/ролей:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL pgCommitDictEntries", e);
      __srvCtx.fail(res, "Не удалось сохранить изменения в PostgreSQL — данные не обновлены. Повторите попытку.", 503);
      return false;
    }
  }
  const localDirty: string[] = [];
  for (const u of opts.dictUpserts || []) if (u?.table) localDirty.push(u.table);
  for (const d of opts.dictDeletes || []) if (d?.table) localDirty.push(d.table);
  for (const k of opts.kvUpserts || []) if (k?.key) localDirty.push(k.key);
  __srvCtx.saveNow(false, localDirty.length ? localDirty : undefined);
  return true;
}
__srvCtx.app.post("/api/club/lineup", __srvCtx.needClub, async (req, res) => {
  if (__srvCtx.pgRequired && !__srvCtx.pgActive) {
    return __srvCtx.fail(res, "База данных PostgreSQL временно недоступна — состав НЕ сохранён. Повторите попытку позже.", 503);
  }
  const f = __srvCtx.fx(req.body.fid);
  if (!f || f.home !== req.tid && f.away !== req.tid) return __srvCtx.fail(res, "\u042D\u0442\u043E \u043D\u0435 \u043C\u0430\u0442\u0447 \u0432\u0430\u0448\u0435\u0433\u043E \u043A\u043B\u0443\u0431\u0430");
  if (f.status !== "scheduled") return __srvCtx.fail(res, "\u041C\u0430\u0442\u0447 \u0443\u0436\u0435 \u043D\u0430\u0447\u0430\u043B\u0441\u044F \u2014 \u0441\u043E\u0441\u0442\u0430\u0432 \u0437\u0430\u043A\u0440\u044B\u0442");
  const lineupSide = isIntraSquad(f) && !req.body.both ? (req.body.side === "away" ? "away" : "home") : undefined;
  const lockInfo = getFixtureLineupLockInfo(f, Date.now(), req.tid, lineupSide);
  if (lockInfo.locked) {
    return __srvCtx.fail(
      res,
      lockInfo.reason === "postponed_submitted"
        ? "Матч перенесён — состав уже был подан, поэтому менять его больше нельзя"
        : "До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя"
    );
  }
  const unrestricted = !!f.noRestrictions;
  const subRules = __srvCtx.resolveMatchSubRules(f);
  const checkMemoryConflict = (key: string, expectedVer: number | null) => {
    if (expectedVer === null) return null;
    const existing = __srvCtx.db.lineups?.[key];
    if (!existing) return null;
    const curVer = lineupVerOf(existing);
    if (curVer !== expectedVer) {
      return { key, current: existing, currentUpdatedAt: curVer };
    }
    return null;
  };
  const replyConflict = (info: { current: any; currentUpdatedAt: number }) =>
    res.status(409).json({
      error: "Состав уже был обновлён в другой вкладке или администратором. Обновите страницу перед сохранением.",
      conflict: true,
      currentUpdatedAt: info.currentUpdatedAt,
      currentAt: info.currentUpdatedAt,
      lineup: info.current
    });
  if (isIntraSquad(f)) {
    const clubPool = intraSquadClubPlayers(req.tid);
    const sq = new Set<string>(clubPool.map((p) => p.id));
    const availGkCount = unrestricted
      ? 0
      : [...sq].filter((id) => {
          const p = __srvCtx.player(id);
          return p && __srvCtx.isAvail(p, f.date, f.comp, req.tid) && __srvCtx.playerPositions(p).includes("ВР");
        }).length;
    const validateIntraSide = (payload: any, sideLbl: string, needGk: boolean) => {
      const st = (Array.isArray(payload?.starters) ? payload.starters : []).filter((id: string) => sq.has(id));
      if (new Set(st).size !== st.length) return { err: `Игрок указан дважды в команде «${sideLbl}»` };
      if (unrestricted) {
        if (st.length < 1 || st.length > 11) return { err: `В старте команды «${sideLbl}» должно быть от 1 до 11 игроков` };
      } else {
        if (st.length !== 11) return { err: `В старте команды «${sideLbl}» должно быть ровно 11 игроков` };
        if (needGk && !st.some((id: string) => __srvCtx.playerPositions(__srvCtx.player(id)).includes("ВР"))) return { err: `В старте команды «${sideLbl}» нужен вратарь` };
        const bad = st.map(__srvCtx.player).filter((p: any) => !__srvCtx.isAvail(p, f.date, f.comp, req.tid));
        if (bad.length) return { err: `Недоступны (${sideLbl}): ${bad.map((p: any) => p.name).join(", ")}` };
      }
      const benchCap = unrestricted ? Math.max(subRules.maxBench, 25) : subRules.maxBench;
      const benchIds0 = (Array.isArray(payload?.bench) ? payload.bench : []).filter((id: string) => sq.has(id) && !st.includes(id)).slice(0, benchCap);
      if (!unrestricted) {
        for (const id of [...st, ...benchIds0]) {
          const w = __srvCtx.loanBusyWith(id, f.date, req.tid);
          if (w) return { err: `${__srvCtx.player(id)?.name}: уже заявлен на матч команды «${w}» в этот же день` };
          if (!__srvCtx.isAvail(__srvCtx.player(id), f.date, f.comp, req.tid)) return { err: `${__srvCtx.player(id)?.name} недоступен (${__srvCtx.unavailText(__srvCtx.player(id), f.date, f.comp, req.tid) || "травма / дисквалификация"})` };
        }
      }
      const fm = normalizeFormationStr(payload?.formation);
      const slotRes = assignFormationSlots(fm, st, payload?.slots);
      const orderedSt = slotRes.entries.length === st.length ? slotRes.entries.map((e) => e.pid) : st;
      const roles = __srvCtx.normalizeRoles(payload?.roles, sq);
      const plannedSubs = normalizePlannedSubs(payload?.plannedSubs, orderedSt, benchIds0, { maxSubs: unrestricted ? null : subRules.maxSubs, maxMinute: __srvCtx.resolveMatchFormat(f).totalMinutes });
      const nowTs = Date.now();
      return {
        lineup: {
          formation: fm,
          starters: orderedSt,
          bench: benchIds0,
          slots: slotRes.entries.map((e) => ({ slot: e.slotPos, pid: e.pid })),
          roles,
          plannedSubs,
          tactics: String(payload?.tactics || "").slice(0, 10000),
          speech: String(payload?.speech || "").slice(0, 10000),
          training: String(payload?.training || "").slice(0, 7000),
          byAdmin: req.me?.role === "admin",
          at: nowTs,
          updatedAt: nowTs
        }
      };
    };
    const hLbl = f.homeLabel || "Основа";
    const aLbl = f.awayLabel || "Запас";
    if (req.body.both) {
      const hKey = __srvCtx.lineupKey(f, req.tid, "home");
      const aKey = __srvCtx.lineupKey(f, req.tid, "away");
      const legacyKey = f.id + ":" + req.tid;
      const expH = parseExpectedLineupVer(req.body.home);
      const expA = parseExpectedLineupVer(req.body.away);
      const conflictH = checkMemoryConflict(hKey, expH);
      if (conflictH) return replyConflict(conflictH);
      const conflictA = checkMemoryConflict(aKey, expA);
      if (conflictA) return replyConflict(conflictA);
      const hRes = validateIntraSide(req.body.home, hLbl, !unrestricted && availGkCount >= 1);
      if (hRes.err) return __srvCtx.fail(res, hRes.err);
      const aRes = validateIntraSide(req.body.away, aLbl, !unrestricted && availGkCount >= 2);
      if (aRes.err) return __srvCtx.fail(res, aRes.err);
      const Lh = hRes.lineup!, La = aRes.lineup!;
      const hUsed = new Set<string>([...Lh.starters, ...Lh.bench]);
      for (const pid of [...La.starters, ...La.bench]) {
        if (hUsed.has(pid)) {
          return __srvCtx.fail(res, `Игрок «${__srvCtx.player(pid)?.name || pid}» не может одновременно быть в обеих командах («${hLbl}» и «${aLbl}»)`);
        }
      }
      const prevLegacy = __srvCtx.db.lineups[legacyKey];
      const prevH = __srvCtx.db.lineups[hKey];
      const prevA = __srvCtx.db.lineups[aKey];
      const prevTh = cloneJsonSafe(__srvCtx.db.tacticsHistory?.[req.tid]);
      const prevActTid = cloneJsonSafe(__srvCtx.db.clubActivity?.[req.tid]);
      const meTeamId = req.me?.teamId;
      const prevActMe = meTeamId && meTeamId !== req.tid ? cloneJsonSafe(__srvCtx.db.clubActivity?.[meTeamId]) : undefined;
      const hasTh = !!(Lh.tactics?.trim() || Lh.speech?.trim() || Lh.training?.trim() || Lh.plannedSubs?.length || La.tactics?.trim() || La.speech?.trim() || La.training?.trim() || La.plannedSubs?.length);
      const actChanged = req.me?.role === "club" && __srvCtx.canManageClubId(req.me, req.tid);
      delete __srvCtx.db.lineups[legacyKey];
      __srvCtx.db.lineups[hKey] = Lh;
      __srvCtx.db.lineups[aKey] = La;
      __srvCtx.recordTacticSnapshot(req.tid, f, Lh, "home");
      __srvCtx.recordTacticSnapshot(req.tid, f, La, "away");
      if (actChanged) {
        __srvCtx.recordClubActivity(req.tid, { isLineup: true, skipSave: true });
        if (meTeamId && meTeamId !== req.tid) __srvCtx.recordClubActivity(meTeamId, { skipSave: true });
      }
      const rollbackIntraBoth = () => {
        if (prevLegacy === undefined) delete __srvCtx.db.lineups[legacyKey];
        else __srvCtx.db.lineups[legacyKey] = prevLegacy;
        if (prevH === undefined) delete __srvCtx.db.lineups[hKey];
        else __srvCtx.db.lineups[hKey] = prevH;
        if (prevA === undefined) delete __srvCtx.db.lineups[aKey];
        else __srvCtx.db.lineups[aKey] = prevA;
        if (prevTh === undefined) { if (__srvCtx.db.tacticsHistory) delete __srvCtx.db.tacticsHistory[req.tid]; }
        else { __srvCtx.db.tacticsHistory ||= {}; __srvCtx.db.tacticsHistory[req.tid] = prevTh; }
        if (actChanged) {
          if (prevActTid === undefined) { if (__srvCtx.db.clubActivity) delete __srvCtx.db.clubActivity[req.tid]; }
          else { __srvCtx.db.clubActivity ||= {}; __srvCtx.db.clubActivity[req.tid] = prevActTid; }
          if (meTeamId && meTeamId !== req.tid) {
            if (prevActMe === undefined) { if (__srvCtx.db.clubActivity) delete __srvCtx.db.clubActivity[meTeamId]; }
            else { __srvCtx.db.clubActivity ||= {}; __srvCtx.db.clubActivity[meTeamId] = prevActMe; }
          }
        }
      };
      if (__srvCtx.pgActive && typeof __srvCtx.pgCommitLineupTx === "function") {
        const kvUpserts: Array<{ key: string; value: any }> = [];
        if (hasTh && __srvCtx.db.tacticsHistory) kvUpserts.push({ key: "tacticsHistory", value: __srvCtx.db.tacticsHistory });
        if (actChanged && __srvCtx.db.clubActivity) kvUpserts.push({ key: "clubActivity", value: __srvCtx.db.clubActivity });
        try {
          const txRes = await __srvCtx.pgCommitLineupTx({
            lineupUpserts: [
              { key: hKey, value: Lh, expectedUpdatedAt: expH },
              { key: aKey, value: La, expectedUpdatedAt: expA }
            ],
            lineupDeletes: [legacyKey],
            kvUpserts,
            savedAt: Math.max(Lh.at, La.at)
          });
          if (txRes && txRes.ok === false && txRes.conflict) {
            rollbackIntraBoth();
            if (txRes.key && txRes.current) __srvCtx.db.lineups[txRes.key] = txRes.current;
            return replyConflict(txRes);
          }
        } catch (e: any) {
          rollbackIntraBoth();
          console.error("PostgreSQL: ошибка сохранения спарринг-состава:", e?.message || e);
          __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL pgCommitLineupTx(intraBoth)", e);
          return __srvCtx.fail(res, "Не удалось сохранить составы в PostgreSQL — изменения НЕ сохранены. Повторите попытку.", 503);
        }
      } else {
        __srvCtx.saveNow(false, ["lineups", "tacticsHistory", "clubActivity"]);
      }
      return res.json({ ok: 1, home: Lh, away: La, updatedAt: Math.max(Lh.updatedAt, La.updatedAt), at: Math.max(Lh.at, La.at) });
    }
    const side: "home" | "away" = req.body.side === "away" ? "away" : "home";
    const otherSide: "home" | "away" = side === "away" ? "home" : "away";
    const sKey = __srvCtx.lineupKey(f, req.tid, side);
    const expVer = parseExpectedLineupVer(req.body);
    const memConflict = checkMemoryConflict(sKey, expVer);
    if (memConflict) return replyConflict(memConflict);
    const sRes = validateIntraSide(req.body, side === "away" ? aLbl : hLbl, !unrestricted && availGkCount >= (side === "away" ? 2 : 1));
    if (sRes.err) return __srvCtx.fail(res, sRes.err);
    const L = sRes.lineup!;
    const otherL = __srvCtx.db.lineups[__srvCtx.lineupKey(f, req.tid, otherSide)];
    if (otherL) {
      const otherUsed = new Set<string>([...(otherL.starters || []), ...(otherL.bench || [])]);
      for (const pid of [...L.starters, ...L.bench]) {
        if (otherUsed.has(pid)) {
          return __srvCtx.fail(res, `Игрок «${__srvCtx.player(pid)?.name || pid}» уже выбран в команду «${otherSide === "away" ? aLbl : hLbl}»`);
        }
      }
    }
    const prevS = __srvCtx.db.lineups[sKey];
    const prevTh = cloneJsonSafe(__srvCtx.db.tacticsHistory?.[req.tid]);
    const prevActTid = cloneJsonSafe(__srvCtx.db.clubActivity?.[req.tid]);
    const meTeamId = req.me?.teamId;
    const prevActMe = meTeamId && meTeamId !== req.tid ? cloneJsonSafe(__srvCtx.db.clubActivity?.[meTeamId]) : undefined;
    const hasTh = !!(L.tactics?.trim() || L.speech?.trim() || L.training?.trim() || L.plannedSubs?.length);
    const actChanged = req.me?.role === "club" && __srvCtx.canManageClubId(req.me, req.tid);
    __srvCtx.db.lineups[sKey] = L;
    __srvCtx.recordTacticSnapshot(req.tid, f, L, side);
    if (actChanged) {
      __srvCtx.recordClubActivity(req.tid, { isLineup: true, skipSave: true });
      if (meTeamId && meTeamId !== req.tid) __srvCtx.recordClubActivity(meTeamId, { skipSave: true });
    }
    const rollbackIntraSide = () => {
      if (prevS === undefined) delete __srvCtx.db.lineups[sKey];
      else __srvCtx.db.lineups[sKey] = prevS;
      if (prevTh === undefined) { if (__srvCtx.db.tacticsHistory) delete __srvCtx.db.tacticsHistory[req.tid]; }
      else { __srvCtx.db.tacticsHistory ||= {}; __srvCtx.db.tacticsHistory[req.tid] = prevTh; }
      if (actChanged) {
        if (prevActTid === undefined) { if (__srvCtx.db.clubActivity) delete __srvCtx.db.clubActivity[req.tid]; }
        else { __srvCtx.db.clubActivity ||= {}; __srvCtx.db.clubActivity[req.tid] = prevActTid; }
        if (meTeamId && meTeamId !== req.tid) {
          if (prevActMe === undefined) { if (__srvCtx.db.clubActivity) delete __srvCtx.db.clubActivity[meTeamId]; }
          else { __srvCtx.db.clubActivity ||= {}; __srvCtx.db.clubActivity[meTeamId] = prevActMe; }
        }
      }
    };
    if (__srvCtx.pgActive && typeof __srvCtx.pgCommitLineupTx === "function") {
      const kvUpserts: Array<{ key: string; value: any }> = [];
      if (hasTh && __srvCtx.db.tacticsHistory) kvUpserts.push({ key: "tacticsHistory", value: __srvCtx.db.tacticsHistory });
      if (actChanged && __srvCtx.db.clubActivity) kvUpserts.push({ key: "clubActivity", value: __srvCtx.db.clubActivity });
      try {
        const txRes = await __srvCtx.pgCommitLineupTx({
          lineupUpserts: [{ key: sKey, value: L, expectedUpdatedAt: expVer }],
          kvUpserts,
          savedAt: L.at
        });
        if (txRes && txRes.ok === false && txRes.conflict) {
          rollbackIntraSide();
          if (txRes.key && txRes.current) __srvCtx.db.lineups[txRes.key] = txRes.current;
          return replyConflict(txRes);
        }
      } catch (e: any) {
        rollbackIntraSide();
        console.error("PostgreSQL: ошибка сохранения состава (спарринг):", e?.message || e);
        __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL pgCommitLineupTx(intraSide)", e);
        return __srvCtx.fail(res, "Не удалось сохранить состав в PostgreSQL — изменения НЕ сохранены. Повторите попытку.", 503);
      }
    } else {
      __srvCtx.saveNow(false, ["lineups", "tacticsHistory", "clubActivity"]);
    }
    return res.json({ ok: 1, side, slots: L.slots, roles: L.roles, plannedSubs: L.plannedSubs, at: L.at, updatedAt: L.updatedAt });
  }
  const lKey = f.id + ":" + req.tid;
  const expVer = parseExpectedLineupVer(req.body);
  const memConflict = checkMemoryConflict(lKey, expVer);
  if (memConflict) return replyConflict(memConflict);
  const ownIds = new Set((unrestricted ? intraSquadClubPlayers(req.tid) : __srvCtx.squadOf(req.tid)).map((p) => p.id));
  const sq = ownIds;
  const st = (req.body.starters || []).filter((id: string) => sq.has(id));
  if (new Set(st).size !== st.length) return __srvCtx.fail(res, "\u0418\u0433\u0440\u043E\u043A \u0443\u043A\u0430\u0437\u0430\u043D \u0434\u0432\u0430\u0436\u0434\u044B");
  if (unrestricted) {
    if (st.length < 1 || st.length > 11) return __srvCtx.fail(res, "Выберите хотя бы 1 игрока в стартовый состав (максимум 11)");
  } else {
    if (st.length !== 11) return __srvCtx.fail(res, "\u0412 \u0441\u0442\u0430\u0440\u0442\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u0440\u043E\u0432\u043D\u043E 11 \u0438\u0433\u0440\u043E\u043A\u043E\u0432");
    if (!st.some((id: string) => __srvCtx.playerPositions(__srvCtx.player(id)).includes("\u0412\u0420"))) return __srvCtx.fail(res, "\u0412 \u0441\u0442\u0430\u0440\u0442\u0435 \u043D\u0443\u0436\u0435\u043D \u0432\u0440\u0430\u0442\u0430\u0440\u044C");
    const bad = st.map(__srvCtx.player).filter((p: any) => !__srvCtx.isAvail(p, f.date, f.comp, req.tid));
    if (bad.length) return __srvCtx.fail(res, `\u041D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B: ${bad.map((p: any) => p.name).join(", ")}`);
  }
  const benchCap = unrestricted ? Math.max(subRules.maxBench, 25) : subRules.maxBench;
  const benchIds0 = (req.body.bench || []).filter((id: string) => sq.has(id) && !st.includes(id)).slice(0, benchCap);
  if (!unrestricted) {
    for (const id of [...st, ...benchIds0]) {
      const w = __srvCtx.loanBusyWith(id, f.date, req.tid);
      if (w) return __srvCtx.fail(res, `${__srvCtx.player(id)?.name}: \u0443\u0436\u0435 \u0437\u0430\u044F\u0432\u043B\u0435\u043D \u043D\u0430 \u043C\u0430\u0442\u0447 \u043A\u043E\u043C\u0430\u043D\u0434\u044B \xAB${w}\xBB \u0432 \u044D\u0442\u043E\u0442 \u0436\u0435 \u0434\u0435\u043D\u044C`);
      if (!__srvCtx.isAvail(__srvCtx.player(id), f.date, f.comp, req.tid)) return __srvCtx.fail(res, `${__srvCtx.player(id)?.name} недоступен (${__srvCtx.unavailText(__srvCtx.player(id), f.date, f.comp, req.tid) || "травма / дисквалификация"})`);
    }
  }
  const matchLegLimit = __srvCtx.getFixtureLegionLimit(f, req.tid);
  if (matchLegLimit && matchLegLimit.onPitch != null) {
    const legionStarters = st.map(__srvCtx.player).filter(__srvCtx.isLegionnaire);
    if (legionStarters.length > matchLegLimit.onPitch) {
      const compLabel = f.comp === "cup" ? "Кубке России" : f.comp === "supercup" ? "Суперкубке" : "РПЛ";
      return __srvCtx.fail(res, `Превышен лимит легионеров на поле в ${compLabel}: в стартовом составе ${legionStarters.length} легионеров, разрешено максимум ${matchLegLimit.onPitch} (лимит ${matchLegLimit.label} на сезон ${f.season || __srvCtx.S()})`);
    }
  }
  const fm = normalizeFormationStr(req.body.formation);
  const bench = benchIds0;
  const slotRes = assignFormationSlots(fm, st, req.body.slots);
  const orderedSt = slotRes.entries.length === st.length ? slotRes.entries.map((e) => e.pid) : st;
  const roles = __srvCtx.normalizeRoles(req.body.roles, sq);
  const plannedSubs = normalizePlannedSubs(req.body.plannedSubs, orderedSt, bench, { maxSubs: unrestricted ? null : subRules.maxSubs, maxMinute: __srvCtx.resolveMatchFormat(f).totalMinutes });
  if (matchLegLimit) {
    const subCheck = evaluatePlannedSubsLegionLimit(plannedSubs, orderedSt, matchLegLimit.onPitch ?? null, false);
    if (!subCheck.ok && subCheck.error) {
      return __srvCtx.fail(res, subCheck.error);
    }
  }
  const nowTs = Date.now();
  const L = {
    formation: fm,
    starters: orderedSt,
    bench,
    slots: slotRes.entries.map((e) => ({ slot: e.slotPos, pid: e.pid })),
    roles,
    plannedSubs,
    tactics: String(req.body.tactics || "").slice(0, 10000),
    speech: String(req.body.speech || "").slice(0, 10000),
    training: String(req.body.training || "").slice(0, 7000),
    byAdmin: req.me?.role === "admin",
    at: nowTs,
    updatedAt: nowTs
  };
  const ownStarters = L.starters.filter((id: string) => ownIds.has(id));
  const ownBench = L.bench.filter((id: string) => ownIds.has(id));
  const ownSlotEntries = L.slots.filter((s: any) => ownIds.has(s.pid));
  const nextTactics = {
    formation: L.formation,
    starters: ownStarters,
    bench: ownBench,
    slots: ownSlotEntries,
    roles: __srvCtx.normalizeRoles(roles, ownIds),
    plannedSubs: [],
    tactics: "",
    speech: "",
    training: "",
    at: L.at,
    updatedAt: L.updatedAt
  };
  const prevLineup = __srvCtx.db.lineups[lKey];
  const prevTactic = __srvCtx.db.tactics[req.tid];
  const prevTh = cloneJsonSafe(__srvCtx.db.tacticsHistory?.[req.tid]);
  const prevActTid = cloneJsonSafe(__srvCtx.db.clubActivity?.[req.tid]);
  const meTeamId = req.me?.teamId;
  const prevActMe = meTeamId && meTeamId !== req.tid ? cloneJsonSafe(__srvCtx.db.clubActivity?.[meTeamId]) : undefined;
  const bonusKey = f.id + ":" + req.tid;
  const prevBonus = req.body.matchBonuses !== undefined ? cloneJsonSafe(__srvCtx.db.matchBonuses?.[bonusKey]) : undefined;
  const hasTh = !!(L.tactics?.trim() || L.speech?.trim() || L.training?.trim() || L.plannedSubs?.length);
  const actChanged = req.me?.role === "club" && __srvCtx.canManageClubId(req.me, req.tid);
  const rollbackMain = () => {
    if (prevLineup === undefined) delete __srvCtx.db.lineups[lKey];
    else __srvCtx.db.lineups[lKey] = prevLineup;
    if (prevTactic === undefined) delete __srvCtx.db.tactics[req.tid];
    else __srvCtx.db.tactics[req.tid] = prevTactic;
    if (prevTh === undefined) { if (__srvCtx.db.tacticsHistory) delete __srvCtx.db.tacticsHistory[req.tid]; }
    else { __srvCtx.db.tacticsHistory ||= {}; __srvCtx.db.tacticsHistory[req.tid] = prevTh; }
    if (actChanged) {
      if (prevActTid === undefined) { if (__srvCtx.db.clubActivity) delete __srvCtx.db.clubActivity[req.tid]; }
      else { __srvCtx.db.clubActivity ||= {}; __srvCtx.db.clubActivity[req.tid] = prevActTid; }
      if (meTeamId && meTeamId !== req.tid) {
        if (prevActMe === undefined) { if (__srvCtx.db.clubActivity) delete __srvCtx.db.clubActivity[meTeamId]; }
        else { __srvCtx.db.clubActivity ||= {}; __srvCtx.db.clubActivity[meTeamId] = prevActMe; }
      }
    }
    if (req.body.matchBonuses !== undefined && __srvCtx.db.matchBonuses) {
      if (prevBonus === undefined) delete __srvCtx.db.matchBonuses[bonusKey];
      else __srvCtx.db.matchBonuses[bonusKey] = prevBonus;
    }
  };
  __srvCtx.db.lineups[lKey] = L;
  __srvCtx.recordTacticSnapshot(req.tid, f, L, null);
  if (actChanged) {
    __srvCtx.recordClubActivity(req.tid, { isLineup: true, skipSave: true });
    if (meTeamId && meTeamId !== req.tid) __srvCtx.recordClubActivity(meTeamId, { skipSave: true });
  }
  __srvCtx.db.tactics[req.tid] = nextTactics;
  let bonusErr = "";
  if (req.body.matchBonuses !== undefined) {
    const bonusRes = __srvCtx.saveMatchBonusRecord(__srvCtx.getBonusesCtx(), f.id, req.tid, req.body.matchBonuses, { byAdmin: req.me?.role === "admin" });
    if (!bonusRes.ok) {
      bonusErr = (bonusRes as { ok: false; error: string }).error;
    }
  }
  if (__srvCtx.pgActive && typeof __srvCtx.pgCommitLineupTx === "function") {
    const kvUpserts: Array<{ key: string; value: any }> = [];
    if (hasTh && __srvCtx.db.tacticsHistory) kvUpserts.push({ key: "tacticsHistory", value: __srvCtx.db.tacticsHistory });
    if (actChanged && __srvCtx.db.clubActivity) kvUpserts.push({ key: "clubActivity", value: __srvCtx.db.clubActivity });
    if (req.body.matchBonuses !== undefined && __srvCtx.db.matchBonuses) kvUpserts.push({ key: "matchBonuses", value: __srvCtx.db.matchBonuses });
    try {
      const txRes = await __srvCtx.pgCommitLineupTx({
        lineupUpserts: [{ key: lKey, value: L, expectedUpdatedAt: expVer }],
        tacticsUpsert: { key: req.tid, value: nextTactics },
        kvUpserts,
        savedAt: L.at
      });
      if (txRes && txRes.ok === false && txRes.conflict) {
        rollbackMain();
        if (txRes.key && txRes.current) __srvCtx.db.lineups[txRes.key] = txRes.current;
        return replyConflict(txRes);
      }
    } catch (e: any) {
      rollbackMain();
      console.error("PostgreSQL: ошибка сохранения состава:", e?.message || e);
      __srvCtx.stabilityCtrl?.recordDatabaseError("PostgreSQL pgCommitLineupTx", e);
      return __srvCtx.fail(res, "Не удалось сохранить состав в PostgreSQL — изменения НЕ сохранены. Повторите попытку.", 503);
    }
  } else {
    __srvCtx.saveNow(false, ["lineups", "tactics", "tacticsHistory", "clubActivity"]);
  }
  if (bonusErr) {
    return __srvCtx.fail(res, bonusErr);
  }
  res.json({ ok: 1, slots: L.slots, roles: L.roles, plannedSubs: L.plannedSubs, at: L.at, updatedAt: L.updatedAt });
});
__srvCtx.app.post("/api/club/roles", __srvCtx.needClub, async (req, res) => {
  const nowTs = Date.now();
  const ownIds = new Set(__srvCtx.squadOf(req.tid).map((p) => p.id));
  const roles = __srvCtx.normalizeRoles(req.body.roles, ownIds);
  const prevTactic = cloneJsonSafe(__srvCtx.db.tactics[req.tid]);
  const prevLineups: Record<string, any> = {};
  const dictUpserts: Array<{ table: string; key: string; value: any }> = [];
  const cur = __srvCtx.db.tactics[req.tid] || { formation: "4-3-3", starters: [], bench: [], tactics: "", speech: "", training: "" };
  __srvCtx.db.tactics[req.tid] = { ...cur, roles, at: nowTs, updatedAt: nowTs };
  dictUpserts.push({ table: "tactics", key: req.tid, value: __srvCtx.db.tactics[req.tid] });
  for (const f of __srvCtx.db.fixtures || []) {
    if (f.status === "scheduled" && !isIntraSquad(f) && (f.home === req.tid || f.away === req.tid)) {
      if (getFixtureLineupLockInfo(f, nowTs, req.tid).locked) continue;
      const k = f.id + ":" + req.tid;
      if (__srvCtx.db.lineups[k]) {
        prevLineups[k] = cloneJsonSafe(__srvCtx.db.lineups[k]);
        const extraIds = f.noRestrictions ? intraSquadClubPlayers(req.tid).map((p) => p.id) : [];
        const validSet = new Set([...ownIds, ...extraIds]);
        __srvCtx.db.lineups[k].roles = { ...__srvCtx.normalizeRoles(roles, validSet), ...__srvCtx.normalizeRoles(__srvCtx.db.lineups[k].roles, validSet) };
        __srvCtx.db.lineups[k].at = nowTs;
        __srvCtx.db.lineups[k].updatedAt = nowTs;
        dictUpserts.push({ table: "lineups", key: k, value: __srvCtx.db.lineups[k] });
      }
    }
  }
  const ok = await commitDictDirectOrFail(res, { dictUpserts, savedAt: nowTs }, () => {
    if (prevTactic === undefined) delete __srvCtx.db.tactics[req.tid];
    else __srvCtx.db.tactics[req.tid] = prevTactic;
    for (const [k, v] of Object.entries(prevLineups)) __srvCtx.db.lineups[k] = v;
  });
  if (!ok) return;
  res.json({ ok: 1, roles, at: nowTs, updatedAt: nowTs });
});
__srvCtx.app.post("/api/club/tactics/clear-tactics", __srvCtx.needClub, async (req, res) => {
  const now = Date.now();
  const f = req.body?.fid ? __srvCtx.fx(req.body.fid) : null;
  if (req.body?.fid) {
    if (!f || (f.home !== req.tid && f.away !== req.tid)) return __srvCtx.fail(res, "Это не матч вашего клуба");
    const lockInfo = getFixtureLineupLockInfo(f, now, req.tid, req.body?.side);
    if (lockInfo.locked) {
      return __srvCtx.fail(res, lockInfo.reason === "status"
        ? "Матч уже начался — тактика закрыта"
        : (lockInfo.reason === "postponed_submitted"
          ? "Матч перенесён — состав уже был подан, поэтому менять его больше нельзя"
          : "До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя"));
    }
  }
  const dictUpserts: Array<{ table: string; key: string; value: any }> = [];
  let prevTac: any = undefined;
  let prevLin: any = undefined;
  let linKey = "";
  if (!f && __srvCtx.db.tactics[req.tid]) {
    prevTac = cloneJsonSafe(__srvCtx.db.tactics[req.tid]);
    __srvCtx.db.tactics[req.tid].tactics = "";
    __srvCtx.db.tactics[req.tid].at = now;
    __srvCtx.db.tactics[req.tid].updatedAt = now;
    dictUpserts.push({ table: "tactics", key: req.tid, value: __srvCtx.db.tactics[req.tid] });
  }
  if (f && (f.home === req.tid || f.away === req.tid) && f.status === "scheduled") {
    linKey = __srvCtx.lineupKey(f, req.tid, req.body?.side);
    if (__srvCtx.db.lineups[linKey]) {
      prevLin = cloneJsonSafe(__srvCtx.db.lineups[linKey]);
      __srvCtx.db.lineups[linKey].tactics = "";
      __srvCtx.db.lineups[linKey].at = now;
      __srvCtx.db.lineups[linKey].updatedAt = now;
      dictUpserts.push({ table: "lineups", key: linKey, value: __srvCtx.db.lineups[linKey] });
    }
  }
  if (dictUpserts.length) {
    const ok = await commitDictDirectOrFail(res, { dictUpserts, savedAt: now }, () => {
      if (prevTac !== undefined) __srvCtx.db.tactics[req.tid] = prevTac;
      if (linKey && prevLin !== undefined) __srvCtx.db.lineups[linKey] = prevLin;
    });
    if (!ok) return;
  }
  res.json({ ok: 1, at: now, updatedAt: now });
});
__srvCtx.app.post("/api/club/tactics/clear-speech", __srvCtx.needClub, async (req, res) => {
  const now = Date.now();
  const f = req.body?.fid ? __srvCtx.fx(req.body.fid) : null;
  if (req.body?.fid) {
    if (!f || (f.home !== req.tid && f.away !== req.tid)) return __srvCtx.fail(res, "Это не матч вашего клуба");
    const lockInfo = getFixtureLineupLockInfo(f, now, req.tid, req.body?.side);
    if (lockInfo.locked) {
      return __srvCtx.fail(res, lockInfo.reason === "status"
        ? "Матч уже начался — тактика закрыта"
        : (lockInfo.reason === "postponed_submitted"
          ? "Матч перенесён — состав уже был подан, поэтому менять его больше нельзя"
          : "До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя"));
    }
  }
  const dictUpserts: Array<{ table: string; key: string; value: any }> = [];
  let prevTac: any = undefined;
  let prevLin: any = undefined;
  let linKey = "";
  if (!f && __srvCtx.db.tactics[req.tid]) {
    prevTac = cloneJsonSafe(__srvCtx.db.tactics[req.tid]);
    __srvCtx.db.tactics[req.tid].speech = "";
    __srvCtx.db.tactics[req.tid].at = now;
    __srvCtx.db.tactics[req.tid].updatedAt = now;
    dictUpserts.push({ table: "tactics", key: req.tid, value: __srvCtx.db.tactics[req.tid] });
  }
  if (f && (f.home === req.tid || f.away === req.tid) && f.status === "scheduled") {
    linKey = __srvCtx.lineupKey(f, req.tid, req.body?.side);
    if (__srvCtx.db.lineups[linKey]) {
      prevLin = cloneJsonSafe(__srvCtx.db.lineups[linKey]);
      __srvCtx.db.lineups[linKey].speech = "";
      __srvCtx.db.lineups[linKey].at = now;
      __srvCtx.db.lineups[linKey].updatedAt = now;
      dictUpserts.push({ table: "lineups", key: linKey, value: __srvCtx.db.lineups[linKey] });
    }
  }
  if (dictUpserts.length) {
    const ok = await commitDictDirectOrFail(res, { dictUpserts, savedAt: now }, () => {
      if (prevTac !== undefined) __srvCtx.db.tactics[req.tid] = prevTac;
      if (linKey && prevLin !== undefined) __srvCtx.db.lineups[linKey] = prevLin;
    });
    if (!ok) return;
  }
  res.json({ ok: 1, at: now, updatedAt: now });
});
__srvCtx.app.post("/api/club/tactics/clear-training", __srvCtx.needClub, async (req, res) => {
  const now = Date.now();
  const f = req.body?.fid ? __srvCtx.fx(req.body.fid) : null;
  if (req.body?.fid) {
    if (!f || (f.home !== req.tid && f.away !== req.tid)) return __srvCtx.fail(res, "Это не матч вашего клуба");
    const lockInfo = getFixtureLineupLockInfo(f, now, req.tid, req.body?.side);
    if (lockInfo.locked) {
      return __srvCtx.fail(res, lockInfo.reason === "status"
        ? "Матч уже начался — тактика закрыта"
        : (lockInfo.reason === "postponed_submitted"
          ? "Матч перенесён — состав уже был подан, поэтому менять его больше нельзя"
          : "До начала матча осталось менее 10 минут — вносить правки в состав и тактику уже нельзя"));
    }
  }
  const dictUpserts: Array<{ table: string; key: string; value: any }> = [];
  let prevTac: any = undefined;
  let prevLin: any = undefined;
  let linKey = "";
  if (!f && __srvCtx.db.tactics[req.tid]) {
    prevTac = cloneJsonSafe(__srvCtx.db.tactics[req.tid]);
    __srvCtx.db.tactics[req.tid].training = "";
    __srvCtx.db.tactics[req.tid].at = now;
    __srvCtx.db.tactics[req.tid].updatedAt = now;
    dictUpserts.push({ table: "tactics", key: req.tid, value: __srvCtx.db.tactics[req.tid] });
  }
  if (f && (f.home === req.tid || f.away === req.tid) && f.status === "scheduled") {
    linKey = __srvCtx.lineupKey(f, req.tid, req.body?.side);
    if (__srvCtx.db.lineups[linKey]) {
      prevLin = cloneJsonSafe(__srvCtx.db.lineups[linKey]);
      __srvCtx.db.lineups[linKey].training = "";
      __srvCtx.db.lineups[linKey].at = now;
      __srvCtx.db.lineups[linKey].updatedAt = now;
      dictUpserts.push({ table: "lineups", key: linKey, value: __srvCtx.db.lineups[linKey] });
    }
  }
  if (dictUpserts.length) {
    const ok = await commitDictDirectOrFail(res, { dictUpserts, savedAt: now }, () => {
      if (prevTac !== undefined) __srvCtx.db.tactics[req.tid] = prevTac;
      if (linKey && prevLin !== undefined) __srvCtx.db.lineups[linKey] = prevLin;
    });
    if (!ok) return;
  }
  res.json({ ok: 1, at: now, updatedAt: now });
});
__srvCtx.app.post("/api/club/tactics/preview", __srvCtx.needClub, (req, res) => {
  const isAdmin = req.me?.role === "admin";
  const coach = __srvCtx.getCoachForTeam(req.tid);
  const staff = __srvCtx.getStaffForTeam(req.tid);
  const fm = normalizeFormationStr(req.body.formation);
  const starters = Array.isArray(req.body.starters) ? req.body.starters : [];
  const slotResult = starters.length ? assignFormationSlots(fm, starters, req.body.slots) : { entries: [], byPid: {} };
  const fObjForBonus = req.body.fid ? __srvCtx.fx(req.body.fid) : null;
  const bonusImpact = fObjForBonus ? __srvCtx.buildMatchBonusImpact(__srvCtx.getBonusesCtx(), fObjForBonus, req.tid, { starters, bench: [] }) : null;
  if (!isAdmin) {
    return res.json({
      ok: 1,
      coach: __srvCtx.sanitizeCoachForPublic(coach),
      staff: staff.map(__srvCtx.sanitizeStaffForPublic),
      slots: slotResult.entries,
      fatigueWarnings: [],
      bonusImpact
    });
  }
  const fObj = req.body.fid ? __srvCtx.fx(req.body.fid) : null;
  const fatCalc = __srvCtx.computePlayerFatigue(req.tid, fObj || { date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) });
  const fatigueByPid: Record<string, any> = {};
  let sumReadiness = 0, freshCount = 0, moderateCount = 0, tiredCount = 0, exhaustedCount = 0;
  for (const pid of starters) {
    const fi = fatCalc.forPlayer(pid);
    fatigueByPid[pid] = fi;
    sumReadiness += fi.readiness ?? 100;
    if (fi.level === "exhausted") exhaustedCount++;
    else if (fi.level === "tired") tiredCount++;
    else if (fi.level === "moderate") moderateCount++;
    else freshCount++;
  }
  const fatigueWarnings = starters.map((pid: string) => {
    const p = __srvCtx.player(pid);
    const fi = fatigueByPid[pid] || fatCalc.forPlayer(pid);
    return p && (fi.level === "exhausted" || fi.level === "tired")
      ? { pid, name: p.name, level: fi.level, label: fi.label, readiness: fi.readiness, shortText: fi.shortText }
      : null;
  }).filter(Boolean);
  const readinessSummary = {
    total: starters.length,
    avgReadiness: starters.length ? Math.round(sumReadiness / starters.length) : 100,
    freshCount,
    moderateCount,
    tiredCount,
    exhaustedCount
  };
  res.json({ ok: 1, coach, staff, slots: slotResult.entries, fatigueWarnings, fatigueByPid, readinessSummary, bonusImpact });
});
function customRolesOf(tid: string) {
  return (__srvCtx.db.staffRoles || []).filter((r) => r.teamId === tid);
}
function roleMetaFor(tid: string, role: string) {
  if (__srvCtx.STAFF_ROLES[role]) return __srvCtx.STAFF_ROLES[role];
  const c = customRolesOf(tid).find((r) => r.id === role);
  return c ? { title: c.title, short: c.title, desc: c.desc || "", icon: c.icon || "\u{1F9E9}", custom: true } : null;
}
function isStaffRoleOccupied(tid: string, role: string) {
  if (!tid || !role) return { occupied: false, currentName: "", staffRow: null as any };
  const staffRow = (__srvCtx.db.staff || []).find((x) => x.teamId === tid && x.role === role) || null;
  if (role !== "head") {
    return { occupied: Boolean(staffRow), currentName: staffRow?.name || "", staffRow };
  }
  const tm = __srvCtx.team(tid);
  const curCoach = (tm && !tm.coachVacant) ? __srvCtx.getCoachForTeam(tid) : null;
  const curName = curCoach?.name && curCoach.name !== "\u041D\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D" && !curCoach.name.startsWith("Вакансия") && !String(curCoach.id || "").startsWith("none_")
    ? curCoach.name
    : "";
  const occupied = Boolean(staffRow) || Boolean(!tm?.coachVacant && curName);
  return { occupied, currentName: staffRow?.name || curName || "", staffRow };
}
function coachRequestView(r: any) {
  const role = r.role || "head";
  const meta = r.clubId ? roleMetaFor(r.clubId, role) : __srvCtx.STAFF_ROLES[role];
  const occ = r.clubId ? isStaffRoleOccupied(r.clubId, role) : { currentName: "" };
  return {
    ...r,
    role,
    roleTitle: r.roleTitle || meta?.title || "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440",
    clubName: __srvCtx.tn(r.clubId) || r.clubName || "",
    clubLogo: __srvCtx.teamLogo(r.clubId),
    currentCoachName: occ.currentName || r.prevName || ""
  };
}
__srvCtx.app.post("/api/club/staff/set", __srvCtx.needClub, (req, res) => {
  const role = String(req.body.role || "");
  if (!__srvCtx.roleValidFor(req.tid, role)) return __srvCtx.fail(res, "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C");
  const name = __srvCtx.cleanStr(req.body.name, 80);
  if (name.length < 3) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0424\u0418\u041E \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430");
  const brief = __srvCtx.cleanStr(req.body.brief, 600);
  const ageN = Number(req.body.age);
  const nat = __srvCtx.cleanNation(req.body.nationality);
  const tm = __srvCtx.team(req.tid);
  const meta = roleMetaFor(req.tid, role) || { title: role };
  if (!Array.isArray(__srvCtx.db.staff)) __srvCtx.db.staff = [];
  if (!Array.isArray(__srvCtx.db.coachRequests)) __srvCtx.db.coachRequests = [];
  const prev = __srvCtx.db.staff.find((x) => x.teamId === req.tid && x.role === role);
  const occ = isStaffRoleOccupied(req.tid, role);
  const ageVal = ageN >= 25 && ageN <= 85 ? Math.round(ageN) : void 0;
  const natVal = nat || "";
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();

  // Если специалист на должности уже есть в клубе — любая замена требует одобрения администратора.
  // Если специалист отсутствует (должность вакантна) — пользователь может сам добавить его без одобрения.
  if (occ.occupied) {
    const existingPending = __srvCtx.db.coachRequests.find((r) => r.clubId === req.tid && (r.role || "head") === role && r.status === "pending");
    if (
      existingPending &&
      existingPending.name.toLowerCase() === name.toLowerCase() &&
      (existingPending.age || void 0) === ageVal &&
      (existingPending.nationality || "") === natVal &&
      (existingPending.brief || "") === brief
    ) {
      return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u044D\u0442\u043E\u0433\u043E \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430 \u0443\u0436\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u0438 \u0436\u0434\u0451\u0442 \u0440\u0435\u0448\u0435\u043D\u0438\u044F \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430");
    }
    for (const oldReq of __srvCtx.db.coachRequests) {
      if (oldReq.clubId === req.tid && (oldReq.role || "head") === role && oldReq.status === "pending") {
        oldReq.status = "cancelled";
        oldReq.resolvedAt = nowIso;
        oldReq.rejectReason = "\u0417\u0430\u043C\u0435\u043D\u0435\u043D\u0430 \u043D\u043E\u0432\u043E\u0439 \u0437\u0430\u044F\u0432\u043A\u043E\u0439 \u043A\u043B\u0443\u0431\u0430";
      }
    }
    const roleTitle = meta.title || "\u0413\u043B\u0430\u0432\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440";
    const reqObj = {
      id: "creq_" + __srvCtx.uid(),
      clubId: req.tid,
      clubName: tm ? tm.name : "",
      role,
      roleTitle,
      prevStaffId: prev?.id || null,
      prevName: occ.currentName || "",
      name,
      age: ageVal,
      nationality: natVal,
      brief,
      status: "pending",
      requestedBy: req.me?.role === "admin" ? "admin_cabinet" : "club",
      createdAt: nowIso
    };
    __srvCtx.db.coachRequests.unshift(reqObj);
    __srvCtx.save("coachRequests");
    try {
      __srvCtx.tg(`\u{1F454} <b>${__srvCtx.esc(tm?.name)}</b>: \u0437\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0437\u0430\u043C\u0435\u043D\u0443 (${__srvCtx.esc(roleTitle)}) \u2014 <b>${__srvCtx.esc(name)}</b>${occ.currentName ? ` (\u0432\u043C\u0435\u0441\u0442\u043E ${__srvCtx.esc(occ.currentName)})` : ""}. \u041E\u0436\u0438\u0434\u0430\u0435\u0442 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0438\u044F \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430.`);
    } catch {
    }
    return res.json({
      ok: 1,
      pendingApproval: true,
      request: coachRequestView(reqObj),
      staffSlots: __srvCtx.staffSlots(req.tid),
      coachRequests: __srvCtx.coachRequestsFor(req.tid),
      message: `\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0437\u0430\u043C\u0435\u043D\u0443 (\xAB${roleTitle}\xBB) \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443. \u0414\u043E \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0438\u044F \u0442\u0435\u043A\u0443\u0449\u0438\u0439 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0432 \u043A\u043B\u0443\u0431\u0435.`
    });
  }

  // Должность отсутствует / вакантна в клубе — пользователь может добавить специалиста сам
  for (const oldReq of __srvCtx.db.coachRequests) {
    if (oldReq.clubId === req.tid && (oldReq.role || "head") === role && oldReq.status === "pending") {
      oldReq.status = "cancelled";
      oldReq.resolvedAt = nowIso;
      oldReq.rejectReason = "Специалист назначен на вакантную должность";
    }
  }
  if (role === "head" && tm) {
    delete tm.coachVacant;
    if (__srvCtx.db.coaches && !Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[req.tid]) {
      delete __srvCtx.db.coaches[req.tid];
    }
  }
  __srvCtx.db.staff = __srvCtx.db.staff.filter((x) => !(x.teamId === req.tid && x.role === role));
  const member = {
    id: "staff_" + __srvCtx.uid(),
    name,
    role,
    roleTitle: meta.title || role,
    teamId: req.tid,
    teamName: tm ? tm.name : "",
    age: ageVal,
    nationality: natVal,
    specialty: "",
    bio: "",
    brief,
    pending: true,
    verified: false,
    favoriteFormation: role === "head" ? "4-3-3" : void 0,
    style: role === "head" ? "possession" : void 0,
    styleTitle: role === "head" ? "" : void 0,
    appointedAt: nowIso,
    updatedAt: nowIso
  };
  __srvCtx.db.staff.push(member);
  if (role === "head") {
    __srvCtx.resetCoachDramaOnChange(__srvCtx.getDramaCtx(), req.tid, member);
  }
  __srvCtx.save(["coaches", "staff", "teams", "clubDrama"]);
  try {
    __srvCtx.tg(`\u{1F9D1}\u200D\u{1F3EB} <b>${__srvCtx.esc(tm?.name)}</b>: \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043D\u0430 \u0432\u0430\u043A\u0430\u043D\u0442\u043D\u0443\u044E \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C \u2014 ${__srvCtx.esc(meta.title || role)}: <b>${__srvCtx.esc(name)}</b>. \u041E\u0436\u0438\u0434\u0430\u0435\u0442 \u043F\u043E\u0440\u0442\u0440\u0435\u0442\u0430 \u0418\u0418.`);
  } catch {
  }
  res.json({
    ok: 1,
    pendingApproval: false,
    member,
    staffSlots: __srvCtx.staffSlots(req.tid),
    coachRequests: __srvCtx.coachRequestsFor(req.tid),
    message: `${meta.title || "Специалист"} добавлен — ожидает портрета от администратора`
  });
});
__srvCtx.app.post("/api/club/staff/change-cancel", __srvCtx.needClub, (req, res) => {
  const reqId = String(req.body.requestId || "");
  if (!Array.isArray(__srvCtx.db.coachRequests)) __srvCtx.db.coachRequests = [];
  const list = __srvCtx.db.coachRequests.filter((r) => r.clubId === req.tid && r.status === "pending" && (!reqId || r.id === reqId));
  if (!list.length) return __srvCtx.fail(res, "\u0410\u043A\u0442\u0438\u0432\u043D\u0430\u044F \u0437\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  const now = (/* @__PURE__ */ new Date()).toISOString();
  for (const r of list) {
    r.status = "cancelled";
    r.resolvedAt = now;
    r.rejectReason = "\u041E\u0442\u043E\u0437\u0432\u0430\u043D\u0430 \u043A\u043B\u0443\u0431\u043E\u043C";
  }
  __srvCtx.save("coachRequests");
  res.json({ ok: 1, staffSlots: __srvCtx.staffSlots(req.tid), coachRequests: __srvCtx.coachRequestsFor(req.tid), message: "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0437\u0430\u043C\u0435\u043D\u0443 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430 \u043E\u0442\u043E\u0437\u0432\u0430\u043D\u0430" });
});
__srvCtx.app.post("/api/club/staff/remove", __srvCtx.needClub, (req, res) => {
  const role = String(req.body.role || "");
  if (!__srvCtx.roleValidFor(req.tid, role)) return __srvCtx.fail(res, "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C");
  if (__srvCtx.isRoleRequired(role)) return __srvCtx.fail(res, "\u041E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u0443\u044E \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C \u043D\u0435\u043B\u044C\u0437\u044F \u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u043F\u0443\u0441\u0442\u043E\u0439 \u2014 \u043D\u0430\u0437\u043D\u0430\u0447\u044C\u0442\u0435 \u0437\u0430\u043C\u0435\u043D\u0443");
  const gone = (__srvCtx.db.staff || []).filter((x) => x.teamId === req.tid && x.role === role);
  __srvCtx.db.staff = (__srvCtx.db.staff || []).filter((x) => !(x.teamId === req.tid && x.role === role));
  gone.forEach((g) => cancelStaffOffersFor(g.id, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0432 \u043A\u043B\u0443\u0431\u0435"));
  __srvCtx.save(["staff", "staffOffers", "coaches"]);
  res.json({ ok: 1, staffSlots: __srvCtx.staffSlots(req.tid) });
});
__srvCtx.app.post("/api/club/staff/role/create", __srvCtx.needClub, (req, res) => {
  const title = __srvCtx.cleanStr(req.body.title, 50);
  if (title.length < 3) return __srvCtx.fail(res, "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438 \u2014 \u043E\u0442 3 \u0437\u043D\u0430\u043A\u043E\u0432");
  const desc = __srvCtx.cleanStr(req.body.desc, 200);
  const icon = String(req.body.icon || "").trim().slice(0, 4) || "\u{1F9E9}";
  const mine = customRolesOf(req.tid);
  if (mine.length >= __srvCtx.MAX_CUSTOM_ROLES) return __srvCtx.fail(res, `\u041C\u043E\u0436\u043D\u043E \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 ${__srvCtx.MAX_CUSTOM_ROLES} \u0441\u0432\u043E\u0438\u0445 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0435\u0439`);
  const low = title.toLowerCase();
  const dup = [...Object.values(__srvCtx.STAFF_ROLES).map((r) => String(r.title).toLowerCase()), ...mine.map((r) => r.title.toLowerCase())];
  if (dup.includes(low)) return __srvCtx.fail(res, "\u0422\u0430\u043A\u0430\u044F \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C \u0432 \u043A\u043B\u0443\u0431\u0435 \u0443\u0436\u0435 \u0435\u0441\u0442\u044C");
  const role = { id: "c_" + __srvCtx.uid(), teamId: req.tid, title, desc, icon, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
  (__srvCtx.db.staffRoles ||= []).push(role);
  __srvCtx.save("staffRoles");
  res.json({ ok: 1, role, staffSlots: __srvCtx.staffSlots(req.tid) });
});
__srvCtx.app.post("/api/club/staff/role/delete", __srvCtx.needClub, (req, res) => {
  const role = String(req.body.role || "");
  const r = customRolesOf(req.tid).find((x) => x.id === role);
  if (!r) return __srvCtx.fail(res, "\u0421\u0432\u043E\u044F \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 (\u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u044B\u0435 \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u043D\u0435\u043B\u044C\u0437\u044F)");
  const gone = (__srvCtx.db.staff || []).filter((x) => x.teamId === req.tid && x.role === role);
  __srvCtx.db.staff = (__srvCtx.db.staff || []).filter((x) => !(x.teamId === req.tid && x.role === role));
  gone.forEach((g) => cancelStaffOffersFor(g.id, "\u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C \u0432 \u043A\u043B\u0443\u0431\u0435 \u0443\u043F\u0440\u0430\u0437\u0434\u043D\u0435\u043D\u0430"));
  __srvCtx.db.staffRoles = (__srvCtx.db.staffRoles || []).filter((x) => x.id !== role);
  __srvCtx.save(["staff", "staffRoles", "staffOffers"]);
  res.json({ ok: 1, staffSlots: __srvCtx.staffSlots(req.tid) });
});
function cancelStaffOffersFor(staffId: string | undefined, reason: string) {
  if (!staffId) return;
  for (const o of __srvCtx.db.staffOffers || []) {
    if (o.staffId === staffId && o.status === "pending") {
      o.status = "rejected";
      o.rejectReason = reason;
    }
  }
}
__srvCtx.app.get("/api/club/staff/market", __srvCtx.needClub, (req, res) => {
  if (!__srvCtx.db.settings?.noAutoStaff) __srvCtx.ensureFreeAgentStaffPool?.(__srvCtx.db);
  for (const t of __srvCtx.db.teams || []) {
    if (t && !t.coachVacant) __srvCtx.ensureTeamHeadStaff(t.id);
  }
  const role = String(req.query.role || "");
  const q2 = String(req.query.q || "").trim().toLowerCase();
  const club = String(req.query.club || "");
  const status = String(req.query.status || "all").toLowerCase();
  const mineOffers = new Set((__srvCtx.db.staffOffers || []).filter((o) => o.to === req.tid && o.status === "pending").map((o) => o.staffId));
  const watchlistIds = new Set((__srvCtx.db.clubCoachWatchlist || []).filter((w: any) => w.teamId === req.tid && w.staffId).map((w: any) => w.staffId));
  let list = (__srvCtx.db.staff || []).filter((m) => {
    if (!m || m.teamId === req.tid) return false;
    const isFree = !m.teamId || m.freeAgent;
    if (status === "free" && !isFree) return false;
    if (status === "employed" && isFree) return false;
    if (m.teamId && !__srvCtx.team(m.teamId)) return false;
    if (!m.teamId && m.freeAgent === false) return false;
    return true;
  });
  if (role) list = list.filter((m) => m.role === role);
  if (club) list = list.filter((m) => m.teamId === club);
  if (q2) {
    list = list.filter((m) =>
      (m.name || "").toLowerCase().includes(q2) ||
      (m.teamId ? __srvCtx.tn(m.teamId) : "").toLowerCase().includes(q2) ||
      (m.formerClub || "").toLowerCase().includes(q2)
    );
  }
  const repScore = (m: any): number => {
    const comp = m?.teamId ? __srvCtx.team(m.teamId)?.comp : "";
    return normalizeCoachReputation(m?.reputation, comp || 50);
  };
  const total = list.length;
  list = list.sort((a, b) => {
    const af = !a.teamId ? 0 : 1;
    const bf = !b.teamId ? 0 : 1;
    return af - bf || repScore(b) - repScore(a) || String(a.name).localeCompare(String(b.name), "ru");
  }).slice(0, 120);
  const isAdmin = req.me?.role === "admin";
  res.json({
    total,
    freeCount: (__srvCtx.db.staff || []).filter((m) => (!m.teamId || m.freeAgent) && m.freeAgent !== false).length,
    roles: __srvCtx.STAFF_ROLE_LIST.map((r) => ({ role: r, title: __srvCtx.STAFF_ROLES[r]?.title || r })),
    myRoles: __srvCtx.staffSlots(req.tid).map((s: any) => ({ role: s.role, title: s.title, custom: s.custom })),
    budget: __srvCtx.team(req.tid)?.budget || 0,
    members: list.map((m) => {
      const isFree = !m.teamId || !!m.freeAgent;
      const rec = m.role === "head" ? __srvCtx.computeCoachRecord(m, false) : null;
      return {
        id: m.id,
        name: m.name,
        role: m.role,
        roleTitle: m.roleTitle || roleMetaFor(m.teamId || "", m.role || "")?.title || __srvCtx.STAFF_ROLES[m.role || ""]?.title || m.role,
        custom: String(m.role).startsWith("c_"),
        age: m.age,
        nationality: m.nationality,
        specialty: isAdmin ? (m.specialty || "") : "",
        reputation: m.role === "head" ? repScore(m) : (Number.isFinite(Number(m.reputation)) && Number(m.reputation) > 0 ? Math.round(Number(m.reputation)) : null),
        styleTitle: isAdmin ? (m.styleTitle || "") : "",
        favoriteFormation: isAdmin ? (m.favoriteFormation || "") : "",
        teamId: m.teamId || null,
        teamName: m.teamId ? __srvCtx.tn(m.teamId) : (m.formerClub ? `Свободный тренер (экс-${m.formerClub})` : "Свободный тренер"),
        teamLogo: m.teamId ? __srvCtx.teamLogo(m.teamId) : null,
        formerClub: m.formerClub || "",
        dismissedAt: m.dismissedAt || null,
        isFreeAgent: isFree,
        seasonStats: rec ? rec.season : null,
        leagueStanding: rec ? rec.leagueStanding : null,
        offered: mineOffers.has(m.id),
        onWatchlist: watchlistIds.has(m.id)
      };
    })
  });
});
__srvCtx.app.get("/api/club/staff/offers", __srvCtx.needClub, (req, res) => res.json(__srvCtx.staffOffersFor(req.tid)));
__srvCtx.app.post("/api/club/staff/offer", __srvCtx.needClub, (req, res) => {
  const m = __srvCtx.findCoachMemberById(String(req.body.staffId || ""));
  if (!m) return __srvCtx.fail(res, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  if (m.teamId === req.tid) return __srvCtx.fail(res, "\u042D\u0442\u043E \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u0432\u0430\u0448\u0435\u0433\u043E \u043A\u043B\u0443\u0431\u0430");
  const isFreeAgent = !m.teamId || !!m.freeAgent;
  const buyer = __srvCtx.team(req.tid), seller = m.teamId ? __srvCtx.team(m.teamId) : null;
  if (!buyer || (!isFreeAgent && !seller)) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  if ((__srvCtx.db.staffOffers || []).some((o2) => o2.status === "pending" && o2.staffId === m.id && o2.to === req.tid)) {
    return __srvCtx.fail(res, "\u0412\u044B \u0443\u0436\u0435 \u043F\u043E\u0434\u0430\u043B\u0438 \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \u044D\u0442\u043E\u0433\u043E \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430 \u2014 \u0434\u043E\u0436\u0434\u0438\u0442\u0435\u0441\u044C \u0440\u0435\u0448\u0435\u043D\u0438\u044F");
  }
  const { feeStr, feeAmount } = __srvCtx.sanitizeFeePair(req.body.fee, isFreeAgent ? "\u20AC0" : "\u20AC1.0M");
  if (!(feeAmount >= 0)) return __srvCtx.fail(res, "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0440\u0430\u0437\u043E\u0431\u0440\u0430\u0442\u044C \u0441\u0443\u043C\u043C\u0443 \u043A\u043E\u043C\u043F\u0435\u043D\u0441\u0430\u0446\u0438\u0438 (\u043F\u0440\u0438\u043C\u0435\u0440: \u20AC1.5M)");
  const staffFeeEur = __srvCtx.offerFeeEuros({ feeAmount });
  if (staffFeeEur > (buyer.budget || 0)) return __srvCtx.fail(res, "\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0441\u0440\u0435\u0434\u0441\u0442\u0432 \u0432 \u0431\u044E\u0434\u0436\u0435\u0442\u0435 \u043A\u043B\u0443\u0431\u0430 \u0434\u043B\u044F \u0442\u0430\u043A\u043E\u0439 \u043A\u043E\u043C\u043F\u0435\u043D\u0441\u0430\u0446\u0438\u0438");
  if (staffFeeEur > 0 && req.me?.role !== "admin") {
    const stLim = checkBankSpendingLimit(__srvCtx.db, req.tid, "transfers", staffFeeEur);
    if (!stLim.ok) return __srvCtx.fail(res, (stLim as { ok: false; error: string }).error);
  }
  let targetRole = String(req.body.targetRole || "").trim();
  const sellerCustom = String(m.role).startsWith("c_");
  if (!targetRole) targetRole = sellerCustom ? "copy" : m.role;
  if (targetRole !== "copy" && !__srvCtx.roleValidFor(req.tid, targetRole)) return __srvCtx.fail(res, "\u0422\u0430\u043A\u043E\u0439 \u0434\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u0438 \u0432 \u0432\u0430\u0448\u0435\u043C \u043A\u043B\u0443\u0431\u0435 \u043D\u0435\u0442 \u2014 \u0441\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0435\u0451 \u043D\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \xAB\u0428\u0442\u0430\u0431\xBB");
  const needClub2 = !isFreeAgent && (seller?.comp === "rpl" || seller?.comp === "fnl") && (buyer.comp === "rpl" || buyer.comp === "fnl");
  const fromNameLabel = isFreeAgent
    ? (m.formerClub ? `Свободный тренер (экс-${m.formerClub})` : "Свободный тренер")
    : seller!.name;
  const o = {
    id: "sof_" + __srvCtx.uid(),
    staffId: m.id,
    staffName: m.name,
    role: m.role,
    roleTitle: m.roleTitle || roleMetaFor(m.teamId || "", m.role)?.title || __srvCtx.STAFF_ROLES[m.role]?.title || m.role,
    targetRole,
    from: isFreeAgent ? null : m.teamId,
    fromName: fromNameLabel,
    to: req.tid,
    toName: buyer.name,
    fee: isFreeAgent && feeAmount === 0 ? "Свободный агент (€0)" : feeStr,
    feeAmount,
    isFreeAgent,
    note: __srvCtx.cleanStr(req.body.note, 300),
    status: "pending",
    needClub: needClub2,
    clubApproval: needClub2 ? "pending" : "not_required",
    adminApproval: "pending",
    initiator: req.tid,
    date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    at: Date.now()
  };
  (__srvCtx.db.staffOffers ||= []).unshift(o);
  __srvCtx.save("staffOffers");
  try {
    __srvCtx.tg(isFreeAgent
      ? `\u{1F9D1}\u200D\u{1F3EB} \u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u043E\u0433\u043E \u0442\u0440\u0435\u043D\u0435\u0440\u0430: <b>${__srvCtx.esc(buyer.name)}</b> \u043F\u0440\u0435\u0434\u043B\u0430\u0433\u0430\u0435\u0442 \u043A\u043E\u043D\u0442\u0440\u0430\u043A\u0442 <b>${__srvCtx.esc(m.name)}</b> (${__srvCtx.esc(o.roleTitle)}).`
      : `\u{1F9D1}\u200D\u{1F3EB} \u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430: <b>${__srvCtx.esc(buyer.name)}</b> \u0445\u043E\u0447\u0435\u0442 <b>${__srvCtx.esc(m.name)}</b> (${__srvCtx.esc(o.roleTitle)}) \u0438\u0437 \xAB${__srvCtx.esc(seller!.name)}\xBB \u0437\u0430 ${__srvCtx.esc(feeStr)}.`);
  } catch {
  }
  res.json({
    ok: 1,
    offer: __srvCtx.staffOfferView(o),
    message: isFreeAgent
      ? `Предложение контракта свободному тренеру ${m.name} отправлено администратору на одобрение.`
      : (needClub2 ? `\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 ${m.name} \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u043A\u043B\u0443\u0431\u0443 \xAB${seller!.name}\xBB \u0438 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443 \u043B\u0438\u0433\u0438.` : `\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 ${m.name} \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443 \u043B\u0438\u0433\u0438.`)
  });
});
function executeStaffOfferIfApproved(o: any): { executed: boolean; error?: string } {
  if (o.status === "approved") return { executed: true };
  if (o.status !== "pending") return { executed: false };
  const clubOk = !o.needClub || o.clubApproval === "approved";
  if (!(clubOk && o.adminApproval === "approved")) return { executed: false };
  const reject = (why: string): { executed: boolean; error?: string } => {
    o.status = "rejected";
    o.rejectReason = why;
    return { executed: false, error: why };
  };
  const m = (__srvCtx.db.staff || []).find((x) => x.id === o.staffId);
  if (!m) return reject("Специалист не найден");
  if (o.from && m.teamId !== o.from) return reject("\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u0443\u0436\u0435 \u043D\u0435 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0432 \u044D\u0442\u043E\u043C \u043A\u043B\u0443\u0431\u0435");
  if (!o.from && m.teamId) return reject("Специалист уже подписал контракт с другим клубом");
  const buyer = __srvCtx.team(o.to), seller = o.from ? __srvCtx.team(o.from) : null;
  if (!buyer || (o.from && !seller)) return reject("\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const euros = __srvCtx.offerFeeEuros(o);
  if (euros > (buyer.budget || 0)) return reject("\u0423 \u043A\u043B\u0443\u0431\u0430-\u043F\u043E\u043A\u0443\u043F\u0430\u0442\u0435\u043B\u044F \u043D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 \u0441\u0440\u0435\u0434\u0441\u0442\u0432 \u043D\u0430 \u043A\u043E\u043C\u043F\u0435\u043D\u0441\u0430\u0446\u0438\u044E");
  let targetRole = o.targetRole;
  if (targetRole === "copy") {
    const src = (__srvCtx.db.staffRoles || []).find((r) => r.id === o.role);
    const have = customRolesOf(o.to).find((r) => r.title.toLowerCase() === String(src?.title || o.roleTitle).toLowerCase());
    if (have) targetRole = have.id;
    else {
      const nr = { id: "c_" + __srvCtx.uid(), teamId: o.to, title: src?.title || o.roleTitle, desc: src?.desc || "", icon: src?.icon || "\u{1F9E9}", createdAt: (/* @__PURE__ */ new Date()).toISOString() };
      (__srvCtx.db.staffRoles ||= []).push(nr);
      targetRole = nr.id;
    }
  }
  if (!__srvCtx.roleValidFor(o.to, targetRole)) return reject("\u0414\u043E\u043B\u0436\u043D\u043E\u0441\u0442\u044C \u0432 \u043A\u043B\u0443\u0431\u0435-\u043F\u043E\u043A\u0443\u043F\u0430\u0442\u0435\u043B\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u0435\u0442");
  const meta = roleMetaFor(o.to, targetRole);
  const out = (__srvCtx.db.staff || []).filter((x) => x.teamId === o.to && x.role === targetRole && x.id !== m.id);
  o.replacedNames = out.map((x) => x.name);
  if (targetRole === "head") {
    for (const oldM of out) {
      oldM.teamId = null;
      oldM.teamName = "";
      oldM.freeAgent = true;
      oldM.formerTeamId = buyer.id;
      oldM.formerClub = buyer.name;
      oldM.dismissedAt = __srvCtx.todayMsk();
      oldM.dismissedAtTs = Date.now();
      oldM.dismissedReason = `Уступил место при переходе ${m.name}`;
      cancelStaffOffersFor(oldM.id, "Специалист покинул клуб и стал свободным агентом");
    }
  } else {
    out.forEach((x) => cancelStaffOffersFor(x.id, "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u0432 \u043A\u043B\u0443\u0431\u0435"));
    __srvCtx.db.staff = __srvCtx.db.staff.filter((x) => !(x.teamId === o.to && x.role === targetRole && x.id !== m.id));
  }
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  m.teamId = o.to;
  m.teamName = buyer.name;
  m.role = targetRole;
  m.roleTitle = meta.title;
  delete m.freeAgent;
  delete m.formerClub;
  delete m.formerTeamId;
  delete m.dismissedAt;
  delete m.dismissedAtTs;
  delete m.dismissedReason;
  delete m.resignedVoluntarily;
  delete m.resignationType;
  delete m.resignationShameScore;
  delete m.isInterim;
  m.appointedAt = nowIso;
  if (targetRole === "head") {
    delete buyer.coachVacant;
    if (__srvCtx.db.coaches && !Array.isArray(__srvCtx.db.coaches) && __srvCtx.db.coaches[o.to]) delete __srvCtx.db.coaches[o.to];
    __srvCtx.resetCoachDramaOnChange(__srvCtx.getDramaCtx(), o.to, m);
  }
  m.updatedAt = nowIso;
  if (euros > 0) {
    if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
    const pb = buyer.budget || 0;
    buyer.budget = pb - euros;
    __srvCtx.db.budgetHistory.push({
      id: __srvCtx.uid(),
      teamId: buyer.id,
      teamName: buyer.name,
      amount: -euros,
      prevBudget: pb,
      newBudget: buyer.budget,
      type: "staff_buy",
      typeLabel: "\u041F\u043E\u043A\u0443\u043F\u043A\u0430 \u0442\u0440\u0435\u043D\u0435\u0440\u0430/\u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430",
      description: seller
        ? `\u0428\u0442\u0430\u0431: ${m.name} (${meta.title}) \u0438\u0437 \xAB${seller.name}\xBB (-\u20AC${euros.toLocaleString("ru-RU")})`
        : `\u0428\u0442\u0430\u0431: \u043F\u043E\u0434\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u043E\u0433\u043E \u0442\u0440\u0435\u043D\u0435\u0440\u0430 ${m.name} (${meta.title}) (-\u20AC${euros.toLocaleString("ru-RU")})`,
      date: nowIso
    });
    if (seller) {
      const ps = seller.budget || 0;
      seller.budget = ps + euros;
      __srvCtx.db.budgetHistory.push({
        id: __srvCtx.uid(),
        teamId: seller.id,
        teamName: seller.name,
        amount: euros,
        prevBudget: ps,
        newBudget: seller.budget,
        type: "staff_sell",
        typeLabel: "\u041F\u0440\u043E\u0434\u0430\u0436\u0430 \u0442\u0440\u0435\u043D\u0435\u0440\u0430/\u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442\u0430",
        description: `\u0428\u0442\u0430\u0431: ${m.name} \u0443\u0448\u0451\u043B \u0432 \xAB${buyer.name}\xBB (+\u20AC${euros.toLocaleString("ru-RU")})`,
        date: nowIso
      });
    }
  }
  for (const other of __srvCtx.db.staffOffers || []) {
    if (other.id !== o.id && other.staffId === o.staffId && other.status === "pending") {
      other.status = "rejected";
      other.rejectReason = `\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043F\u0435\u0440\u0435\u0448\u0451\u043B \u0432 \xAB${buyer.name}\xBB`;
    }
  }
  o.status = "approved";
  o.executedAt = nowIso;
  try {
    __srvCtx.tg(seller
      ? `\u2705 \u0428\u0442\u0430\u0431: <b>${__srvCtx.esc(m.name)}</b> (${__srvCtx.esc(meta.title)}) \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0438\u0442 \u0438\u0437 \xAB${__srvCtx.esc(seller.name)}\xBB \u0432 \xAB${__srvCtx.esc(buyer.name)}\xBB (${__srvCtx.esc(o.fee)}).`
      : `\u2705 \u0428\u0442\u0430\u0431: \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0439 \u0442\u0440\u0435\u043D\u0435\u0440 <b>${__srvCtx.esc(m.name)}</b> (${__srvCtx.esc(meta.title)}) \u0432\u043E\u0437\u0433\u043B\u0430\u0432\u0438\u043B \xAB${__srvCtx.esc(buyer.name)}\xBB.`);
  } catch {
  }
  return { executed: true };
}
__srvCtx.app.post("/api/club/staff/offer/respond", __srvCtx.needClub, (req, res) => {
  const { offerId, action } = req.body;
  const o = (__srvCtx.db.staffOffers || []).find((x) => x.id === offerId);
  if (!o || o.status !== "pending") return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0438\u043B\u0438 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0430");
  if (action === "cancel") {
    if (o.to !== req.tid) return __srvCtx.fail(res, "\u041E\u0442\u043E\u0437\u0432\u0430\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443 \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0435\u0451 \u0430\u0432\u0442\u043E\u0440");
    o.status = "cancelled";
    o.rejectReason = "\u041E\u0442\u043E\u0437\u0432\u0430\u043D\u0430 \u043A\u043B\u0443\u0431\u043E\u043C";
    __srvCtx.save("staffOffers");
    return res.json({ ok: 1, cancelled: true, message: "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043E\u0437\u0432\u0430\u043D\u0430" });
  }
  if (o.from !== req.tid) return __srvCtx.fail(res, "\u042D\u0442\u0430 \u0437\u0430\u044F\u0432\u043A\u0430 \u0430\u0434\u0440\u0435\u0441\u043E\u0432\u0430\u043D\u0430 \u043D\u0435 \u0432\u0430\u0448\u0435\u043C\u0443 \u043A\u043B\u0443\u0431\u0443");
  if (action === "approve") {
    o.clubApproval = "approved";
    o.clubRespondedAt = (/* @__PURE__ */ new Date()).toISOString();
    const r = executeStaffOfferIfApproved(o);
    __srvCtx.save(["staffOffers", "staff", "coaches"]);
    return res.json({ ok: 1, approved: true, executed: r.executed, message: r.executed ? "\u0421\u0434\u0435\u043B\u043A\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430 \u2014 \u0441\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0441\u0442 \u043F\u0435\u0440\u0435\u0448\u0451\u043B \u0432 \u0434\u0440\u0443\u0433\u043E\u0439 \u043A\u043B\u0443\u0431. \u041D\u0435 \u0437\u0430\u0431\u0443\u0434\u044C\u0442\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u0437\u0430\u043C\u0435\u043D\u0443." : r.error ? `\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C: ${r.error}` : "\u0412\u044B \u0434\u0430\u043B\u0438 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435. \u041E\u0436\u0438\u0434\u0430\u0435\u0442\u0441\u044F \u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430 \u043B\u0438\u0433\u0438." });
  }
  o.clubApproval = "rejected";
  o.status = "rejected";
  o.rejectReason = `\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E \u043A\u043B\u0443\u0431\u043E\u043C \xAB${__srvCtx.tn(req.tid)}\xBB`;
  __srvCtx.save("staffOffers");
  res.json({ ok: 1, rejected: true, message: `\u0412\u044B \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B\u0438 \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 ${o.staffName}.` });
});
function upcomingFriendlyBreaks() {
  return __srvCtx.friendlyBreaks().sort((a, b) => a.start.localeCompare(b.start)).map((b) => ({ id: b.id, name: b.name, start: b.start, end: b.end }));
}
function refundNtFriendlyIfNeeded(r: any) {
  if (!r || !r.nationalType || r.adsRefunded || r.status === "approved") return;
  r.adsRefunded = true;
  __srvCtx.refundNtFriendlyAds(__srvCtx.db, r.clubId);
}
function expireFriendlies() {
  const today = __srvCtx.todayMsk();
  let ch = false;
  for (const r of __srvCtx.db.friendlyRequests ||= []) {
    const checkDate = r.realDate || r.date;
    if (r.status === "pending" && checkDate < today) {
      r.status = "expired";
      refundNtFriendlyIfNeeded(r);
      r.rejectReason = "\u041D\u0430\u0441\u0442\u043E\u044F\u0449\u0430\u044F \u0434\u0430\u0442\u0430 \u043C\u0430\u0442\u0447\u0430 \u043F\u0440\u043E\u0448\u043B\u0430, \u0430 \u0437\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u0431\u044B\u043B\u0430 \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D\u0430";
      r.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
      ch = true;
    }
  }
  return ch;
}
var pubFriendly = (r: any) => {
  const B = __srvCtx.team(r.opponentId);
  const place = __srvCtx.friendlyPlace(r);
  const gameDate = r.gameDate || r.date;
  const gameTime = r.gameTime || r.time || "15:00";
  const realDate = r.realDate || r.date;
  const realTime = r.realTime || r.time || "19:00";
  const isIntra = !!r.intraSquad;
  const hLbl = isIntra ? (r.homeLabel || "Основа") : "";
  const aLbl = isIntra ? (r.awayLabel || "Запас") : "";
  return {
    id: r.id,
    intraSquad: isIntra,
    homeLabel: isIntra ? hLbl : void 0,
    awayLabel: isIntra ? aLbl : void 0,
    clubId: r.clubId,
    clubName: isIntra ? `${__srvCtx.tn(r.clubId)} (${hLbl})` : __srvCtx.tn(r.clubId),
    clubLogo: __srvCtx.teamLogo(r.clubId),
    clubComp: __srvCtx.team(r.clubId)?.comp || "",
    opponentId: r.opponentId,
    opponentName: isIntra ? `${__srvCtx.tn(r.clubId)} (${aLbl})` : __srvCtx.tn(r.opponentId),
    opponentLogo: __srvCtx.teamLogo(r.opponentId),
    opponentComp: isIntra ? (__srvCtx.team(r.clubId)?.comp || "") : (B?.comp || ""),
    opponentCompName: isIntra ? "Внутрикомандный спарринг" : (__srvCtx.compOf(B?.comp)?.name || (B?.country ? `\u0417\u0430\u0440\u0443\u0431\u0435\u0436\u043D\u044B\u0439 \u043A\u043B\u0443\u0431 \xB7 ${B.country}` : "\u0414\u0440\u0443\u0433\u0430\u044F \u043B\u0438\u0433\u0430")),
    venue: r.venue,
    venueText: isIntra ? (r.venue === "neutral" ? "Нейтральное поле / сборы" : `База / стадион «${__srvCtx.tn(r.clubId)}»`) : (r.venue === "home" ? `\u0423 \u0445\u043E\u0437\u044F\u0435\u0432: ${__srvCtx.tn(r.clubId)}` : r.venue === "away" ? `\u0412 \u0433\u043E\u0441\u0442\u044F\u0445: ${__srvCtx.tn(r.opponentId)}` : `\u041D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435`),
    stadium: place.stadium,
    city: place.city,
    date: gameDate,
    time: gameTime,
    gameDate,
    gameTime,
    realDate,
    realTime,
    breakName: __srvCtx.friendlyBreakFor(gameDate)?.name || "",
    conditions: r.conditions,
    subFormat: r.subFormat || "auto",
    subRules: __srvCtx.resolveMatchSubRules(r),
    matchFormat: r.matchFormat || "auto",
    matchFormatInfo: __srvCtx.resolveMatchFormat(r),
    varMode: r.varMode || "auto",
    varInfo: __srvCtx.resolveMatchVarRule(r),
    tieBreakerMode: r.tieBreakerMode || "auto",
    extraFormat: r.extraFormat || "2x15",
    goldenGoal: !!r.goldenGoal,
    shootoutKicks: r.shootoutKicks || 5,
    tieBreakerInfo: __srvCtx.resolveMatchTieBreakerRule(r),
    friendlyPrivacy: normalizeFriendlyPrivacy(r.friendlyPrivacy),
    isClosedFriendly: normalizeFriendlyPrivacy(r.friendlyPrivacy) === "closed",
    budget: r.budget,
    formattedBudget: isIntra ? "Бесплатный спарринг" : __srvCtx.fmtEuro(r.budget),
    nationalType: r.nationalType || "",
    adsSpent: Number(r.adsSpent || 0),
    adsRefund: r.nationalType ? __srvCtx.NT_FRIENDLY_REFUND_ADS : 0,
    needOpponentApproval: !!r.needOpponentApproval,
    opponentApproval: r.opponentApproval,
    adminApproval: r.adminApproval,
    status: r.status,
    rejectReason: r.rejectReason || "",
    fixtureId: r.fixtureId || null,
    createdAt: r.createdAt,
    resolvedAt: r.resolvedAt || null
  };
};
function tryFinalizeFriendly(r: any): { executed: boolean; error?: string } {
  if (r.status === "approved") return { executed: true };
  if (r.status !== "pending") return { executed: false };
  const clubOk = !r.needOpponentApproval || r.opponentApproval === "approved";
  if (!(clubOk && r.adminApproval === "approved")) return { executed: false };
  const reject = (why: string): { executed: boolean; error?: string } => {
    r.status = "rejected";
    refundNtFriendlyIfNeeded(r);
    r.rejectReason = why;
    r.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
    return { executed: false, error: why };
  };
  const isIntra = !!r.intraSquad;
  const A = __srvCtx.team(r.clubId), B = isIntra ? A : __srvCtx.team(r.opponentId);
  if (!A || !B) return reject("\u041E\u0434\u0438\u043D \u0438\u0437 \u043A\u043B\u0443\u0431\u043E\u0432 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const gameDate = r.gameDate || r.date;
  const gameTime = r.gameTime || r.time || "15:00";
  const realDate = r.realDate || r.date;
  const realTime = r.realTime || r.time || "19:00";
  if (realDate < __srvCtx.todayMsk()) return reject("\u041D\u0430\u0441\u0442\u043E\u044F\u0449\u0430\u044F \u0434\u0430\u0442\u0430 \u043C\u0430\u0442\u0447\u0430 \u0443\u0436\u0435 \u043F\u0440\u043E\u0448\u043B\u0430");
  if (!__srvCtx.friendlyBreakFor(gameDate)) return reject("\u0418\u0433\u0440\u043E\u0432\u0430\u044F \u0434\u0430\u0442\u0430 \u043D\u0435 \u043F\u043E\u043F\u0430\u0434\u0430\u0435\u0442 \u0432 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u0443\u044E \u043F\u0430\u0443\u0437\u0443 \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435");
  const ntOfficial = r.nationalType && (__srvCtx.ntCurrent(r.nationalType)?.matches || []).some((m: any) => (m.gameDate || m.date) === gameDate);
  const clash = __srvCtx.friendlyConflict(A.id, gameDate) || (!isIntra ? __srvCtx.friendlyConflict(B.id, gameDate) : null) || (ntOfficial ? "В этот день у сборной официальный матч" : null);
  if (r.nationalType && __srvCtx.ntActiveIds(r.nationalType).length < 14) return reject("Сборная ещё не сформирована: администратор не вызвал достаточно игроков");
  if (clash) return reject(clash);
  const skipMoney = !!r.nationalType || isIntra;
  __srvCtx.ensureInitialBudgets();
  const budget = isIntra ? 0 : Math.round(Number(r.budget) || 0);
  const prevA = A.budget || 0;
  if (!skipMoney && prevA < budget) return reject(`\u0423 \u043A\u043B\u0443\u0431\u0430 \xAB${A.name}\xBB \u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0441\u0440\u0435\u0434\u0441\u0442\u0432: ${__srvCtx.fmtEuro(prevA)} \u0438\u0437 \u0442\u0440\u0435\u0431\u0443\u0435\u043C\u044B\u0445 ${__srvCtx.fmtEuro(budget)}`);
  if (!Array.isArray(__srvCtx.db.budgetHistory)) __srvCtx.db.budgetHistory = [];
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (!skipMoney) {
    A.budget = prevA - budget;
    __srvCtx.db.budgetHistory.push({
      id: __srvCtx.uid(),
      teamId: A.id,
      teamName: A.name,
      amount: -budget,
      prevBudget: prevA,
      newBudget: A.budget,
      type: "friendly_match",
      typeLabel: "\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447",
      description: `\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447 \u0441 \xAB${B.name}\xBB (\u0438\u0433\u0440\u043E\u0432\u0430\u044F \u0434\u0430\u0442\u0430: ${gameDate}, \u0440\u0435\u0430\u043B\u044C\u043D\u0430\u044F: ${realDate}): \u0431\u044E\u0434\u0436\u0435\u0442 \u043C\u0430\u0442\u0447\u0430 -${__srvCtx.fmtEuro(budget)}`,
      date: nowIso,
      byAdmin: false
    });
    if (__srvCtx.FRIENDLY_PAY_OPPONENT) {
      const prevB = B.budget || 0;
      B.budget = prevB + budget;
      __srvCtx.db.budgetHistory.push({
        id: __srvCtx.uid(),
        teamId: B.id,
        teamName: B.name,
        amount: budget,
        prevBudget: prevB,
        newBudget: B.budget,
        type: "friendly_match",
        typeLabel: "\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447",
        description: `\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447 \u0441 \xAB${A.name}\xBB (\u0438\u0433\u0440\u043E\u0432\u0430\u044F \u0434\u0430\u0442\u0430: ${gameDate}, \u0440\u0435\u0430\u043B\u044C\u043D\u0430\u044F: ${realDate}): \u043F\u043E\u043B\u0443\u0447\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442 \u043C\u0430\u0442\u0447\u0430 +${__srvCtx.fmtEuro(budget)}`,
        date: nowIso,
        byAdmin: false
      });
    }
  }
  for (const t of (isIntra ? [A] : [A, B])) {
    if (!__srvCtx.ntTypeOfTid(t.id) && __srvCtx.squadOf(t.id).length === 0) {
      try {
        const ids = [];
        for (const p of generateFullSquad(t)) {
          __srvCtx.db.players.push(p);
          ids.push(p.id);
        }
        __srvCtx.db.squads[t.id] = ids;
      } catch (err: any) {
        console.error("friendly: \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0437\u0434\u0430\u0442\u044C \u0441\u043E\u0441\u0442\u0430\u0432", t.name, err?.message);
      }
    }
  }
  const place = __srvCtx.friendlyPlace(r);
  const f: any = {
    id: __srvCtx.uid(),
    season: __srvCtx.S(),
    comp: __srvCtx.FRIENDLY_COMP,
    round: 1,
    label: isIntra ? "Внутрикомандный спарринг" : "\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447",
    note: r.conditions,
    date: gameDate,
    time: gameTime,
    gameDate,
    gameTime,
    realDate,
    realTime,
    home: place.home,
    away: place.away,
    intraSquad: isIntra || void 0,
    homeLabel: isIntra ? (r.homeLabel || "Основа") : void 0,
    awayLabel: isIntra ? (r.awayLabel || "Запас") : void 0,
    status: "scheduled",
    hg: null,
    ag: null,
    pos: 0,
    friendlyId: r.id,
    friendlyBudget: budget,
    friendlyConditions: r.conditions,
    friendlySubFormat: r.subFormat || void 0,
    friendlyMatchFormat: r.matchFormat || void 0,
    friendlyVarMode: r.varMode || void 0,
    varEnabled: __srvCtx.resolveMatchVarRule(r).enabled,
    friendlyTieBreaker: r.tieBreakerMode || void 0,
    friendlyExtraFormat: r.extraFormat || void 0,
    friendlyGoldenGoal: r.goldenGoal ? true : void 0,
    friendlyShootoutKicks: r.shootoutKicks || void 0,
    friendlyPrivacy: normalizeFriendlyPrivacy(r.friendlyPrivacy),
    nationalType: r.nationalType || void 0,
    neutralField: place.neutral,
    stadium: place.neutral ? `${place.stadium} (\u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u0435${place.city ? ", \u0433. " + place.city : ""})` : place.stadium,
    city: place.city || void 0
  };
  if (!f.city) delete f.city;
  if (!f.intraSquad) {
    delete f.intraSquad;
    delete f.homeLabel;
    delete f.awayLabel;
  }
  __srvCtx.db.fixtures.push(f);
  try {
    __srvCtx.assignFixtureWeather(f);
  } catch (err: any) {
    console.error("friendly weather:", err?.message);
  }
  r.status = "approved";
  r.fixtureId = f.id;
  r.resolvedAt = nowIso;
  __srvCtx.invalidateAgg();
  setTimeout(__srvCtx.runAutoStartTick, 50);
  try {
    const sr = __srvCtx.resolveMatchSubRules(f);
    const mf = __srvCtx.resolveMatchFormat(f);
    const vr = __srvCtx.resolveMatchVarRule(f);
    const tb = __srvCtx.resolveMatchTieBreakerRule(f);
    const fmtLine = mf.isCustom ? `\n⏱ Формат матча: <b>${__srvCtx.esc(mf.label)}</b>` : "";
    const subFmtLine = sr.isCustom ? `\n🔄 Замены: <b>${__srvCtx.esc(sr.label)}</b>` : "";
    const tbLine = tb.isCustom ? `\n⚖️ При ничьей: <b>${__srvCtx.esc(tb.label)}</b>` : "";
    const varLine = `\n📺 VAR: <b>${__srvCtx.esc(vr.shortLabel)}</b>`;
    const isClosed = isClosedFriendly(f);
    const privLine = `\n🔒 Формат трансляции: <b>${isClosed ? "Закрытый (только в боте команд)" : "Открытый (в канал)"}</b>`;
    const sendFrNotice = (msg: string) => {
      if (isClosed) __srvCtx.enqueueClubTgMessage([place.home, place.away], msg);
      else __srvCtx.tg(msg);
    };
    if (isIntra) {
      sendFrNotice(`⚽ <b>Внутрикомандный спарринг назначен</b>
«${__srvCtx.esc(__srvCtx.sideDisplayName(f, "home"))}» — «${__srvCtx.esc(__srvCtx.sideDisplayName(f, "away"))}»
🎮 Игровое: <b>${__srvCtx.esc(gameDate)} ${__srvCtx.esc(gameTime)}</b>
⏰ Настоящее: <b>${__srvCtx.esc(realDate)} ${__srvCtx.esc(realTime)} МСК</b>
🏟 ${__srvCtx.esc(place.stadium)}${privLine}${fmtLine}${subFmtLine}${tbLine}${varLine}
<i>${__srvCtx.esc(r.conditions)}</i>`);
    } else {
      sendFrNotice(`\u{1F91D} <b>\u0422\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447 \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D</b>
\xAB${__srvCtx.esc(__srvCtx.tn(place.home))}\xBB \u2014 \xAB${__srvCtx.esc(__srvCtx.tn(place.away))}\xBB
\u{1F3AE} \u0418\u0433\u0440\u043E\u0432\u043E\u0435: <b>${__srvCtx.esc(gameDate)} ${__srvCtx.esc(gameTime)}</b>
\u23F0 \u041D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u0435: <b>${__srvCtx.esc(realDate)} ${__srvCtx.esc(realTime)} \u041C\u0421\u041A</b>
\u{1F3DF} ${__srvCtx.esc(place.stadium)}
\u{1F4B6} \u0411\u044E\u0434\u0436\u0435\u0442 \u043C\u0430\u0442\u0447\u0430: <b>${__srvCtx.esc(__srvCtx.fmtEuro(budget))}</b>${privLine}${fmtLine}${subFmtLine}${tbLine}${varLine}
<i>${__srvCtx.esc(r.conditions)}</i>`);
    }
  } catch {
  }
  return { executed: true };
}
function ntFriendlyInfo(tid: string) {
  __srvCtx.ensureNtTeams();
  const teams = (["main", "u21"] as const).map((type) => {
    const t = __srvCtx.team(__srvCtx.NT_TID[type]);
    const brks = upcomingFriendlyBreaks().filter((b) => __srvCtx.ntBreakHasMatches(type, b));
    return { type, id: __srvCtx.NT_TID[type], name: t?.name || (type === "u21" ? "Сборная России U21" : "Сборная России"), logo: __srvCtx.teamLogo(__srvCtx.NT_TID[type]), squadSize: __srvCtx.ntActiveIds(type).length, breaks: brks };
  });
  return { ads: __srvCtx.getNtFriendlyAdSummary(__srvCtx.db, tid), teams, requiredAds: __srvCtx.NT_FRIENDLY_REQUIRED_ADS, refundAds: __srvCtx.NT_FRIENDLY_REFUND_ADS };
}
function friendlyForClub(tid: string) {
  expireFriendlies();
  const all = __srvCtx.db.friendlyRequests || [];
  const byNew = (a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt));
  const incoming = all.filter((r) => !r.intraSquad && r.opponentId === tid && r.needOpponentApproval && r.status === "pending" && r.opponentApproval === "pending").sort(byNew).map(pubFriendly);
  const outgoing = all.filter((r) => r.clubId === tid).sort(byNew).slice(0, 30).map(pubFriendly);
  const history = all.filter((r) => !r.intraSquad && r.opponentId === tid && !(r.status === "pending" && r.opponentApproval === "pending")).sort(byNew).slice(0, 15).map(pubFriendly);
  const frCd = __srvCtx.getFriendlyCooldownSummary(__srvCtx.db, `club:${tid}`);
  return {
    incoming,
    outgoing,
    history,
    breaks: upcomingFriendlyBreaks(),
    breakUsage: __srvCtx.getFriendlyBreakUsage(__srvCtx.db, tid),
    breakLimit: 9,
    national: ntFriendlyInfo(tid),
    adCooldownMs: frCd.cooldownMs,
    adCooldownRemainingMs: frCd.cooldownRemainingMs,
    adNextAvailableAt: frCd.nextAvailableAt
  };
}
__srvCtx.app.post("/api/club/friendly/intra/request", __srvCtx.needClub, (req, res) => {
  expireFriendlies();
  const b = req.body || {};
  const A = __srvCtx.team(req.tid);
  if (!A) return __srvCtx.fail(res, "Клуб не найден");
  const homeLabel = __srvCtx.cleanTxt(b.homeLabel || "Основа", 28) || "Основа";
  let awayLabel = __srvCtx.cleanTxt(b.awayLabel || "Запас", 28) || "Запас";
  if (homeLabel.toLowerCase() === awayLabel.toLowerCase()) awayLabel = awayLabel + " 2";
  const venue = b.venue === "neutral" ? "neutral" : "home";
  const neutralStadium = __srvCtx.cleanTxt(b.neutralStadium, 80);
  const neutralCity = __srvCtx.cleanTxt(b.neutralCity, 60);
  if (venue === "neutral" && !neutralStadium && !neutralCity) return __srvCtx.fail(res, "Для нейтрального поля укажите стадион или город");
  const gameDate = String(b.gameDate || b.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(gameDate)) return __srvCtx.fail(res, "Укажите игровую дату спарринга");
  const matchedBreak = __srvCtx.friendlyBreakFor(gameDate);
  if (!matchedBreak) {
    const w = upcomingFriendlyBreaks().map((x) => `${x.start} — ${x.end} (${x.name})`).join("; ");
    return __srvCtx.fail(res, `Игровая дата должна попадать в официальную паузу на сборные${w ? ": " + w : ""}`);
  }
  const clash = __srvCtx.friendlyConflict(A.id, gameDate);
  if (clash) return __srvCtx.fail(res, clash);
  let gameTime = String(b.gameTime || b.time || "11:30").trim();
  if (!/^\d{1,2}:\d{2}$/.test(gameTime)) return __srvCtx.fail(res, "Некорректное игровое время матча");
  if (gameTime.length === 4) gameTime = "0" + gameTime;
  const hasExplicitReal = Boolean(b.realDate || b.realTime);
  const nowPlus15Msk = new Date(Date.now() + 15 * 60 * 1000 + 3 * 3600 * 1000);
  const todayStr = __srvCtx.todayMsk();
  const defRealDate = nowPlus15Msk.getUTCFullYear() + "-" + String(nowPlus15Msk.getUTCMonth() + 1).padStart(2, "0") + "-" + String(nowPlus15Msk.getUTCDate()).padStart(2, "0");
  const defToday19 = new Date(`${todayStr}T19:00:00+03:00`).getTime();
  const safeDefDate = Date.now() + 15 * 60 * 1000 < defToday19 ? todayStr : new Date(new Date(`${todayStr}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10);
  const realDate = String(b.realDate || (hasExplicitReal ? todayStr : safeDefDate)).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(realDate)) return __srvCtx.fail(res, "Укажите настоящее (реальное) число матча");
  if (realDate < todayStr) return __srvCtx.fail(res, "Реальная дата проведения матча не может быть в прошлом");
  let realTime = String(b.realTime || "19:00").trim();
  if (!/^\d{1,2}:\d{2}$/.test(realTime)) return __srvCtx.fail(res, "Некорректное настоящее (реальное) время матча");
  if (realTime.length === 4) realTime = "0" + realTime;
  const realKickoffMs = new Date(`${realDate}T${realTime}:00+03:00`).getTime();
  if (Number.isFinite(realKickoffMs) && realKickoffMs <= Date.now()) {
    if (!b.realDate && defRealDate > todayStr) {
      return __srvCtx.fail(res, "Выбранное реальное время (МСК) уже прошло — выберите завтрашнюю дату или более позднее время");
    }
    return __srvCtx.fail(res, "Указанное реальное время проведения матча (МСК) уже прошло — выберите время в будущем");
  }
  const poolIds = new Set<string>(intraSquadClubPlayers(A.id).map((p) => p.id));
  if (poolIds.size < 22) {
    return __srvCtx.fail(res, `Для спарринга 11 на 11 нужно минимум 22 игрока в этой команде (заявка и резерв, без учёта дубля/молодёжки). Сейчас: ${poolIds.size}`);
  }
  if ((__srvCtx.db.friendlyRequests ||= []).some((r2) => r2.status === "pending" && r2.intraSquad && r2.clubId === A.id && (r2.gameDate || r2.date) === gameDate)) {
    return __srvCtx.fail(res, "Заявка на внутрикомандный спарринг на эту игровую дату уже подана и ждёт решения администратора");
  }
  const actorInfo = __srvCtx.resolveActor(req);
  const frAdCheck = __srvCtx.checkAndConsumeFriendlyRequestAd(__srvCtx.db, A.id, matchedBreak.id, actorInfo.actorKey, b.adProof);
  if (!frAdCheck.ok) return __srvCtx.fail(res, frAdCheck.error);
  const subFormat = parseFriendlySubFormatInput(b);
  const matchFormat = parseFriendlyMatchFormatInput(b);
  const varMode = __srvCtx.normalizeVarMode(b.varMode);
  const tbInput = parseFriendlyTieBreakerInput(b);
  const friendlyPrivacy = normalizeFriendlyPrivacy(b.friendlyPrivacy ?? b.privacy);
  const conditions = __srvCtx.cleanTxt(b.conditions, 500) || `Внутрикомандный спарринг: ${homeLabel} против ${awayLabel}`;
  const r = {
    id: "fr_" + __srvCtx.uid(),
    intraSquad: true,
    clubId: A.id,
    opponentId: A.id,
    homeLabel,
    awayLabel,
    venue,
    neutralStadium,
    neutralCity,
    date: gameDate,
    time: gameTime,
    gameDate,
    gameTime,
    realDate,
    realTime,
    conditions,
    subFormat,
    matchFormat,
    varMode,
    tieBreakerMode: tbInput.tieBreakerMode,
    extraFormat: tbInput.extraFormat,
    goldenGoal: tbInput.goldenGoal,
    shootoutKicks: tbInput.shootoutKicks,
    friendlyPrivacy,
    budget: 0,
    needOpponentApproval: false,
    opponentApproval: "not_required",
    adminApproval: "pending",
    status: "pending",
    fixtureId: null as string | null,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  __srvCtx.db.friendlyRequests.unshift(r);
  __srvCtx.save("friendlyRequests");
  try {
    const sr = __srvCtx.resolveMatchSubRules(r);
    const mf = __srvCtx.resolveMatchFormat(r);
    const vr = __srvCtx.resolveMatchVarRule(r);
    const tb = __srvCtx.resolveMatchTieBreakerRule(r);
    const fmtLine = mf.isCustom ? `\n⏱ Формат матча: <b>${__srvCtx.esc(mf.label)}</b>` : "";
    const subFmtLine = sr.isCustom ? `\n🔄 Замены: <b>${__srvCtx.esc(sr.label)}</b>` : "";
    const tbLine = tb.isCustom ? `\n⚖️ При ничьей: <b>${__srvCtx.esc(tb.label)}</b>` : "";
    const varLine = `\n📺 VAR: <b>${__srvCtx.esc(vr.shortLabel)}</b>`;
    const privLine = `\n${friendlyPrivacy === "closed" ? "🔒" : "🔓"} Формат: <b>${friendlyPrivacy === "closed" ? "Закрытый (только в боте команд)" : "Открытый (в канал)"}</b>`;
    const intraReqMsg = `⚽ <b>Заявка на внутрикомандный спарринг</b>
«${__srvCtx.esc(A.name)} (${__srvCtx.esc(homeLabel)})» — «${__srvCtx.esc(A.name)} (${__srvCtx.esc(awayLabel)})»
🎮 Игровое: <b>${__srvCtx.esc(gameDate)} ${__srvCtx.esc(gameTime)}</b>
⏰ Настоящее: <b>${__srvCtx.esc(realDate)} ${__srvCtx.esc(realTime)} МСК</b>
🏟 ${__srvCtx.esc(__srvCtx.friendlyPlace(r).stadium)}${privLine}${fmtLine}${subFmtLine}${tbLine}${varLine}
<i>${__srvCtx.esc(conditions)}</i>
Требуется решение администратора.`;
    if (friendlyPrivacy === "closed") __srvCtx.enqueueClubTgMessage([A.id], intraReqMsg);
    else __srvCtx.tg(intraReqMsg);
  } catch {
  }
  res.json({
    ok: 1,
    request: pubFriendly(r),
    message: "Заявка на внутрикомандный спарринг отправлена администратору. Матч появится в календаре после его одобрения."
  });
});
__srvCtx.app.post("/api/club/friendly/intra/cancel", __srvCtx.needClub, (req, res) => {
  const { fixtureId, requestId } = req.body || {};
  const f = (__srvCtx.db.fixtures || []).find((x) =>
    isIntraSquad(x) && x.home === req.tid && (
      (fixtureId && x.id === fixtureId) ||
      (requestId && x.friendlyId === requestId)
    )
  );
  if (!f) return __srvCtx.fail(res, "Запланированный спарринг не найден");
  if (f.status !== "scheduled") return __srvCtx.fail(res, "Нельзя отменить матч, который уже начался или завершён");
  if (getFixtureLineupLockInfo(f, Date.now(), req.tid).locked) {
    return __srvCtx.fail(res, "До начала матча осталось менее 10 минут — отменить спарринг уже нельзя");
  }
  __srvCtx.db.fixtures = (__srvCtx.db.fixtures || []).filter((x) => x.id !== f.id);
  if (__srvCtx.db.lineups) {
    delete __srvCtx.db.lineups[__srvCtx.lineupKey(f, req.tid, "home")];
    delete __srvCtx.db.lineups[__srvCtx.lineupKey(f, req.tid, "away")];
    delete __srvCtx.db.lineups[f.id + ":" + req.tid];
  }
  for (const r of __srvCtx.db.friendlyRequests || []) {
    if (r.intraSquad && r.clubId === req.tid && (r.fixtureId === f.id || (requestId && r.id === requestId))) {
      r.status = "cancelled";
      r.rejectReason = `Отменено клубом «${__srvCtx.tn(req.tid)}»`;
      r.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  }
  __srvCtx.invalidateAgg();
  __srvCtx.save(["fixtures", "lineups", "friendlyRequests"]);
  res.json({ ok: 1, message: "Внутрикомандный спарринг отменён" });
});
__srvCtx.app.post("/api/club/friendly/request", __srvCtx.needClub, (req, res) => {
  expireFriendlies();
  const b = req.body || {};
  const A = __srvCtx.team(req.tid);
  if (!A) return __srvCtx.fail(res, "\u041A\u043B\u0443\u0431 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D");
  const B = __srvCtx.team(String(b.opponentId || ""));
  if (!B) return __srvCtx.fail(res, "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u0443-\u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430");
  if (B.national || __srvCtx.ntTypeOfTid(B.id)) return __srvCtx.fail(res, "Матч со сборной России подаётся отдельной формой «Сборная России» (нужно набрать 100 просмотров рекламы).");
  if (B.id === A.id) return __srvCtx.fail(res, "\u041D\u0435\u043B\u044C\u0437\u044F \u043F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u044C \u043D\u0430 \u043C\u0430\u0442\u0447 \u0441\u0430\u043C\u043E\u0433\u043E \u0441\u0435\u0431\u044F");
  const venue = ["home", "away", "neutral"].includes(b.venue) ? b.venue : "";
  if (!venue) return __srvCtx.fail(res, "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043C\u0435\u0441\u0442\u043E \u043F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u044F \u043C\u0430\u0442\u0447\u0430");
  const neutralStadium = __srvCtx.cleanTxt(b.neutralStadium, 80);
  const neutralCity = __srvCtx.cleanTxt(b.neutralCity, 60);
  if (venue === "neutral" && !neutralStadium && !neutralCity) return __srvCtx.fail(res, "\u0414\u043B\u044F \u043D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u043F\u043E\u043B\u044F \u0443\u043A\u0430\u0436\u0438\u0442\u0435 \u0441\u0442\u0430\u0434\u0438\u043E\u043D \u0438\u043B\u0438 \u0433\u043E\u0440\u043E\u0434");
  const gameDate = String(b.gameDate || b.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(gameDate)) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0438\u0433\u0440\u043E\u0432\u0443\u044E \u0434\u0430\u0442\u0443 \u043C\u0430\u0442\u0447\u0430");
  const matchedBreak = __srvCtx.friendlyBreakFor(gameDate);
  if (!matchedBreak) {
    const w = upcomingFriendlyBreaks().map((x) => `${x.start} \u2014 ${x.end} (${x.name})`).join("; ");
    return __srvCtx.fail(res, `\u0418\u0433\u0440\u043E\u0432\u0430\u044F \u0434\u0430\u0442\u0430 \u0434\u043E\u043B\u0436\u043D\u0430 \u043F\u043E\u043F\u0430\u0434\u0430\u0442\u044C \u0432 \u043E\u0444\u0438\u0446\u0438\u0430\u043B\u044C\u043D\u0443\u044E \u043F\u0430\u0443\u0437\u0443 \u043D\u0430 \u0441\u0431\u043E\u0440\u043D\u044B\u0435${w ? ": " + w : ""}`);
  }
  const clash = __srvCtx.friendlyConflict(A.id, gameDate) || __srvCtx.friendlyConflict(B.id, gameDate);
  if (clash) return __srvCtx.fail(res, clash);
  const needClub2 = __srvCtx.friendlyNeedsClub(B);
  let gameTime = String(b.gameTime || b.time || "15:00").trim();
  if (!/^\d{1,2}:\d{2}$/.test(gameTime)) return __srvCtx.fail(res, "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0438\u0433\u0440\u043E\u0432\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u043C\u0430\u0442\u0447\u0430");
  if (gameTime.length === 4) gameTime = "0" + gameTime;
  const realDate = String(b.realDate || __srvCtx.todayMsk()).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(realDate)) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u0435 (\u0440\u0435\u0430\u043B\u044C\u043D\u043E\u0435) \u0447\u0438\u0441\u043B\u043E \u043C\u0430\u0442\u0447\u0430");
  if (realDate < __srvCtx.todayMsk()) return __srvCtx.fail(res, "\u0420\u0435\u0430\u043B\u044C\u043D\u0430\u044F \u0434\u0430\u0442\u0430 \u043F\u0440\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u044F \u043C\u0430\u0442\u0447\u0430 \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0432 \u043F\u0440\u043E\u0448\u043B\u043E\u043C");
  let realTime = String(b.realTime || "19:00").trim();
  if (!/^\d{1,2}:\d{2}$/.test(realTime)) return __srvCtx.fail(res, "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u0435 (\u0440\u0435\u0430\u043B\u044C\u043D\u043E\u0435) \u0432\u0440\u0435\u043C\u044F \u043C\u0430\u0442\u0447\u0430");
  if (realTime.length === 4) realTime = "0" + realTime;
  const subFormat = parseFriendlySubFormatInput(b);
  const matchFormat = parseFriendlyMatchFormatInput(b);
  const varMode = __srvCtx.normalizeVarMode(b.varMode);
  const tbInput = parseFriendlyTieBreakerInput(b);
  const friendlyPrivacy = normalizeFriendlyPrivacy(b.friendlyPrivacy ?? b.privacy);
  const conditions = __srvCtx.cleanTxt(b.conditions, 500);
  if (conditions.length < 3) return __srvCtx.fail(res, "\u041F\u0440\u043E\u043F\u0438\u0448\u0438\u0442\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F \u043C\u0430\u0442\u0447\u0430");
  const budget = Math.round(Number(b.budget));
  if (!Number.isFinite(budget) || budget <= 0) return __srvCtx.fail(res, "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0431\u044E\u0434\u0436\u0435\u0442 \u043C\u0430\u0442\u0447\u0430 \u2014 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u044B\u0445 \u043C\u0430\u0442\u0447\u0435\u0439 \u043D\u0435 \u0431\u044B\u0432\u0430\u0435\u0442");
  __srvCtx.ensureInitialBudgets();
  if ((A.budget || 0) < budget) return __srvCtx.fail(res, `\u041D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u043E \u0441\u0440\u0435\u0434\u0441\u0442\u0432: \u0432 \u0431\u044E\u0434\u0436\u0435\u0442\u0435 \u043A\u043B\u0443\u0431\u0430 ${__srvCtx.fmtEuro(A.budget || 0)}, \u0430 \u0431\u044E\u0434\u0436\u0435\u0442 \u043C\u0430\u0442\u0447\u0430 ${__srvCtx.fmtEuro(budget)}`);
  if ((__srvCtx.db.friendlyRequests ||= []).some((r2) => r2.status === "pending" && r2.clubId === A.id && r2.opponentId === B.id && (r2.gameDate || r2.date) === gameDate)) {
    return __srvCtx.fail(res, "\u0422\u0430\u043A\u0430\u044F \u0437\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u044D\u0442\u0443 \u0438\u0433\u0440\u043E\u0432\u0443\u044E \u0434\u0430\u0442\u0443 \u0443\u0436\u0435 \u043F\u043E\u0434\u0430\u043D\u0430 \u0438 \u0436\u0434\u0451\u0442 \u0440\u0435\u0448\u0435\u043D\u0438\u044F");
  }
  const actorInfo = __srvCtx.resolveActor(req);
  const frAdCheck = __srvCtx.checkAndConsumeFriendlyRequestAd(__srvCtx.db, A.id, matchedBreak.id, actorInfo.actorKey, b.adProof);
  if (!frAdCheck.ok) return __srvCtx.fail(res, frAdCheck.error);
  const r = {
    id: "fr_" + __srvCtx.uid(),
    clubId: A.id,
    opponentId: B.id,
    venue,
    neutralStadium,
    neutralCity,
    date: gameDate,
    time: gameTime,
    gameDate,
    gameTime,
    realDate,
    realTime,
    conditions,
    subFormat,
    matchFormat,
    varMode,
    tieBreakerMode: tbInput.tieBreakerMode,
    extraFormat: tbInput.extraFormat,
    goldenGoal: tbInput.goldenGoal,
    shootoutKicks: tbInput.shootoutKicks,
    friendlyPrivacy,
    budget,
    needOpponentApproval: needClub2,
    opponentApproval: needClub2 ? "pending" : "not_required",
    adminApproval: "pending",
    status: "pending",
    fixtureId: null,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  __srvCtx.db.friendlyRequests.unshift(r);
  __srvCtx.save("friendlyRequests");
  try {
    const sr = __srvCtx.resolveMatchSubRules(r);
    const mf = __srvCtx.resolveMatchFormat(r);
    const vr = __srvCtx.resolveMatchVarRule(r);
    const tb = __srvCtx.resolveMatchTieBreakerRule(r);
    const fmtLine = mf.isCustom ? `\n⏱ Формат матча: <b>${__srvCtx.esc(mf.label)}</b>` : "";
    const subFmtLine = sr.isCustom ? `\n🔄 Замены: <b>${__srvCtx.esc(sr.label)}</b>` : "";
    const tbLine = tb.isCustom ? `\n⚖️ При ничьей: <b>${__srvCtx.esc(tb.label)}</b>` : "";
    const varLine = `\n📺 VAR: <b>${__srvCtx.esc(vr.shortLabel)}</b>`;
    const privLine = `\n${friendlyPrivacy === "closed" ? "🔒" : "🔓"} Формат: <b>${friendlyPrivacy === "closed" ? "Закрытый (только в боте команд)" : "Открытый (в канал)"}</b>`;
    const frReqMsg = `\u{1F91D} <b>\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u0442\u043E\u0432\u0430\u0440\u0438\u0449\u0435\u0441\u043A\u0438\u0439 \u043C\u0430\u0442\u0447</b>
\xAB${__srvCtx.esc(A.name)}\xBB \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0430\u0435\u0442 \xAB${__srvCtx.esc(B.name)}\xBB
\u{1F3AE} \u0418\u0433\u0440\u043E\u0432\u043E\u0435: <b>${__srvCtx.esc(gameDate)} ${__srvCtx.esc(gameTime)}</b>
\u23F0 \u041D\u0430\u0441\u0442\u043E\u044F\u0449\u0435\u0435: <b>${__srvCtx.esc(realDate)} ${__srvCtx.esc(realTime)} \u041C\u0421\u041A</b>
\u{1F3DF} ${__srvCtx.esc(pubFriendly(r).venueText)}
\u{1F4B6} \u0411\u044E\u0434\u0436\u0435\u0442: <b>${__srvCtx.esc(__srvCtx.fmtEuro(budget))}</b>${privLine}${fmtLine}${subFmtLine}${tbLine}${varLine}
<i>${__srvCtx.esc(conditions)}</i>
${needClub2 ? "\u041D\u0443\u0436\u043D\u044B \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F \u043A\u043B\u0443\u0431\u0430-\u0441\u043E\u043F\u0435\u0440\u043D\u0438\u043A\u0430 \u0438 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430." : "\u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430."}`;
    if (friendlyPrivacy === "closed") __srvCtx.enqueueClubTgMessage([A.id, needClub2 ? B.id : ""], frReqMsg);
    else __srvCtx.tg(frReqMsg);
  } catch {
  }
  res.json({
    ok: 1,
    request: pubFriendly(r),
    message: needClub2 ? `\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u043A\u043B\u0443\u0431\u0443 \xAB${B.name}\xBB \u0438 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443. \u041C\u0430\u0442\u0447 \u0441\u043E\u0441\u0442\u043E\u0438\u0442\u0441\u044F, \u043A\u043E\u0433\u0434\u0430 \u0435\u0451 \u043F\u0440\u0438\u043C\u0443\u0442 \u043E\u0431\u0430.` : `\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0443 \u2014 \xAB${B.name}\xBB \u0438\u0433\u0440\u0430\u0435\u0442 \u043D\u0435 \u0432 \u0420\u041F\u041B, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0437\u0430 \u0430\u0434\u043C\u0438\u043D\u043E\u043C.`
  });
});
__srvCtx.app.post("/api/club/friendly/national/request", __srvCtx.needClub, (req, res) => {
  expireFriendlies();
  __srvCtx.ensureNtTeams();
  const b = req.body || {};
  const A = __srvCtx.team(req.tid);
  if (!A) return __srvCtx.fail(res, "Клуб не найден");
  const type = b.opponentType === "u21" ? "u21" : "main";
  const B = __srvCtx.team(__srvCtx.NT_TID[type]);
  if (!B) return __srvCtx.fail(res, "Сборная не найдена");
  const venue = ["home", "away", "neutral"].includes(b.venue) ? b.venue : "";
  if (!venue) return __srvCtx.fail(res, "Выберите место проведения матча");
  const neutralStadium = __srvCtx.cleanTxt(b.neutralStadium, 80);
  const neutralCity = __srvCtx.cleanTxt(b.neutralCity, 60);
  if (venue === "neutral" && !neutralStadium && !neutralCity) return __srvCtx.fail(res, "Для нейтрального поля укажите стадион или город");
  const gameDate = String(b.gameDate || b.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(gameDate)) return __srvCtx.fail(res, "Укажите игровую дату матча");
  const matchedBreak = __srvCtx.friendlyBreakFor(gameDate);
  if (!matchedBreak) return __srvCtx.fail(res, "Игровая дата должна попадать в официальную паузу на сборные");
  if (!__srvCtx.ntBreakHasMatches(type, matchedBreak)) {
    return __srvCtx.fail(res, `В паузу «${matchedBreak.name}» ${type === "u21" ? "молодёжная сборная" : "сборная России"} не собирается (нет назначенных матчей сборной) — выберите другую паузу.`);
  }
  if (__srvCtx.ntActiveIds(type).length < 14) return __srvCtx.fail(res, "Сборная ещё не сформирована — администратор не вызвал достаточно игроков.");
  if ((__srvCtx.ntCurrent(type)?.matches || []).some((m: any) => (m.gameDate || m.date) === gameDate)) return __srvCtx.fail(res, "В этот день у сборной официальный матч — выберите другую дату.");
  const clash = __srvCtx.friendlyConflict(A.id, gameDate) || __srvCtx.friendlyConflict(B.id, gameDate);
  if (clash) return __srvCtx.fail(res, clash);
  let gameTime = String(b.gameTime || b.time || "15:00").trim();
  if (!/^\d{1,2}:\d{2}$/.test(gameTime)) return __srvCtx.fail(res, "Некорректное игровое время матча");
  if (gameTime.length === 4) gameTime = "0" + gameTime;
  const realDate = String(b.realDate || __srvCtx.todayMsk()).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(realDate)) return __srvCtx.fail(res, "Укажите настоящее (реальное) число матча");
  if (realDate < __srvCtx.todayMsk()) return __srvCtx.fail(res, "Реальная дата проведения матча не может быть в прошлом");
  let realTime = String(b.realTime || "19:00").trim();
  if (!/^\d{1,2}:\d{2}$/.test(realTime)) return __srvCtx.fail(res, "Некорректное настоящее (реальное) время матча");
  if (realTime.length === 4) realTime = "0" + realTime;
  const subFormat = parseFriendlySubFormatInput(b);
  const matchFormat = parseFriendlyMatchFormatInput(b);
  const varMode = __srvCtx.normalizeVarMode(b.varMode);
  const tbInput = parseFriendlyTieBreakerInput(b);
  const friendlyPrivacy = normalizeFriendlyPrivacy(b.friendlyPrivacy ?? b.privacy);
  const conditions = __srvCtx.cleanTxt(b.conditions, 500) || "Товарищеский матч со сборной России";
  if ((__srvCtx.db.friendlyRequests ||= []).some((r2) => r2.status === "pending" && r2.clubId === A.id && r2.opponentId === B.id && (r2.gameDate || r2.date) === gameDate)) {
    return __srvCtx.fail(res, "Такая заявка на эту игровую дату уже подана и ждёт решения");
  }
  const spent = __srvCtx.spendNtFriendlyAds(__srvCtx.db, A.id);
  if (!spent.ok) return __srvCtx.fail(res, spent.error);
  const r = {
    id: "fr_" + __srvCtx.uid(),
    clubId: A.id,
    opponentId: B.id,
    nationalType: type,
    adsSpent: __srvCtx.NT_FRIENDLY_REQUIRED_ADS,
    venue,
    neutralStadium,
    neutralCity,
    date: gameDate,
    time: gameTime,
    gameDate,
    gameTime,
    realDate,
    realTime,
    conditions,
    subFormat,
    matchFormat,
    varMode,
    tieBreakerMode: tbInput.tieBreakerMode,
    extraFormat: tbInput.extraFormat,
    goldenGoal: tbInput.goldenGoal,
    shootoutKicks: tbInput.shootoutKicks,
    friendlyPrivacy,
    budget: 0,
    needOpponentApproval: false,
    opponentApproval: "not_required",
    adminApproval: "pending",
    status: "pending",
    fixtureId: null,
    createdAt: new Date().toISOString()
  };
  __srvCtx.db.friendlyRequests.unshift(r);
  __srvCtx.save("friendlyRequests");
  try {
    const sr = __srvCtx.resolveMatchSubRules(r);
    const mf = __srvCtx.resolveMatchFormat(r);
    const vr = __srvCtx.resolveMatchVarRule(r);
    const tb = __srvCtx.resolveMatchTieBreakerRule(r);
    const fmtLine = mf.isCustom ? `\n⏱ Формат матча: <b>${__srvCtx.esc(mf.label)}</b>` : "";
    const subFmtLine = sr.isCustom ? `\n🔄 Замены: <b>${__srvCtx.esc(sr.label)}</b>` : "";
    const tbLine = tb.isCustom ? `\n⚖️ При ничьей: <b>${__srvCtx.esc(tb.label)}</b>` : "";
    const varLine = `\n📺 VAR: <b>${__srvCtx.esc(vr.shortLabel)}</b>`;
    const privLine = `\n${friendlyPrivacy === "closed" ? "🔒" : "🔓"} Формат: <b>${friendlyPrivacy === "closed" ? "Закрытый (только в боте команд)" : "Открытый (в канал)"}</b>`;
    const ntMsg = `🇷🇺 <b>Заявка на матч со сборной</b>\n«${__srvCtx.esc(A.name)}» — «${__srvCtx.esc(B.name)}»\n🎮 Игровое: <b>${__srvCtx.esc(gameDate)} ${__srvCtx.esc(gameTime)}</b>\n⏰ Настоящее: <b>${__srvCtx.esc(realDate)} ${__srvCtx.esc(realTime)} МСК</b>\n📺 Оплачено просмотрами рекламы: ${__srvCtx.NT_FRIENDLY_REQUIRED_ADS}${privLine}${fmtLine}${subFmtLine}${tbLine}${varLine}\n<i>${__srvCtx.esc(conditions)}</i>`;
    if (friendlyPrivacy === "closed") __srvCtx.enqueueClubTgMessage([A.id], ntMsg);
    else __srvCtx.tgComp(type === "u21" ? "national_u21" : "national", ntMsg, { ruleKey: "transfersAndNews", kind: "nt_friendly" });
  } catch {
  }
  res.json({ ok: 1, request: pubFriendly(r), message: `Заявка отправлена администратору. При отказе или отклонении на счёт клуба вернутся ${__srvCtx.NT_FRIENDLY_REFUND_ADS} просмотров.`, ads: __srvCtx.getNtFriendlyAdSummary(__srvCtx.db, A.id) });
});
__srvCtx.app.post("/api/club/friendly/respond", __srvCtx.needClub, (req, res) => {
  expireFriendlies();
  const { requestId, action } = req.body || {};
  const r = (__srvCtx.db.friendlyRequests || []).find((x) => x.id === requestId);
  if (!r) return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430");
  if (r.status !== "pending") return __srvCtx.fail(res, "\u0417\u0430\u044F\u0432\u043A\u0430 \u0443\u0436\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0430");
  if (action === "cancel") {
    if (r.clubId !== req.tid) return __srvCtx.fail(res, "\u041E\u0442\u043E\u0437\u0432\u0430\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443 \u043C\u043E\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0432\u0448\u0438\u0439 \u043A\u043B\u0443\u0431");
    r.status = "cancelled";
    refundNtFriendlyIfNeeded(r);
    r.rejectReason = `\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043E\u0437\u0432\u0430\u043D\u0430 \u043A\u043B\u0443\u0431\u043E\u043C \xAB${__srvCtx.tn(r.clubId)}\xBB`;
    r.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
    __srvCtx.save("friendlyRequests");
    return res.json({ ok: 1, message: r.nationalType ? `Заявка отозвана, на счёт клуба возвращено ${__srvCtx.NT_FRIENDLY_REFUND_ADS} просмотров` : "\u0417\u0430\u044F\u0432\u043A\u0430 \u043E\u0442\u043E\u0437\u0432\u0430\u043D\u0430" });
  }
  if (r.opponentId !== req.tid || !r.needOpponentApproval) return __srvCtx.fail(res, "\u042D\u0442\u0430 \u0437\u0430\u044F\u0432\u043A\u0430 \u043D\u0435 \u0442\u0440\u0435\u0431\u0443\u0435\u0442 \u0432\u0430\u0448\u0435\u0433\u043E \u043E\u0442\u0432\u0435\u0442\u0430");
  if (r.opponentApproval !== "pending") return __srvCtx.fail(res, "\u0412\u044B \u0443\u0436\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0438 \u043D\u0430 \u044D\u0442\u0443 \u0437\u0430\u044F\u0432\u043A\u0443");
  if (action === "approve") {
    const clash = __srvCtx.friendlyConflict(r.opponentId, r.date);
    if (clash) return __srvCtx.fail(res, clash);
    const actorInfo = __srvCtx.resolveActor(req);
    const accAd = __srvCtx.checkAndConsumeFriendlyAcceptAd(__srvCtx.db, actorInfo.actorKey, req.body?.adProof);
    if (!accAd.ok) return __srvCtx.fail(res, accAd.error);
    r.opponentApproval = "approved";
    const out = tryFinalizeFriendly(r);
    __srvCtx.save("friendlyRequests");
    return res.json({
      ok: 1,
      approved: true,
      executed: out.executed,
      message: out.executed ? "\u041C\u0430\u0442\u0447 \u0441\u043E\u0433\u043B\u0430\u0441\u043E\u0432\u0430\u043D \u0432\u0441\u0435\u043C\u0438 \u0441\u0442\u043E\u0440\u043E\u043D\u0430\u043C\u0438 \u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D \u0432 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C!" : out.error ? `\u0417\u0430\u044F\u0432\u043A\u0430 \u0437\u0430\u043A\u0440\u044B\u0442\u0430: ${out.error}` : "\u0412\u044B \u043F\u0440\u0438\u043D\u044F\u043B\u0438 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435. \u0416\u0434\u0451\u043C \u0440\u0435\u0448\u0435\u043D\u0438\u044F \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u0430."
    });
  }
  if (action === "reject") {
    r.opponentApproval = "rejected";
    r.status = "rejected";
    r.rejectReason = `\u041A\u043B\u0443\u0431 \xAB${__srvCtx.tn(r.opponentId)}\xBB \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435`;
    r.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
    __srvCtx.save("friendlyRequests");
    return res.json({ ok: 1, rejected: true, message: "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E" });
  }
  return __srvCtx.fail(res, "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u043E\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435");
});
}
